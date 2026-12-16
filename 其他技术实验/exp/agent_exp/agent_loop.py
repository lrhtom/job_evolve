import json
import urllib.error
import urllib.request


REQUEST_TIMEOUT_SECONDS = 120


def run_agent_loop(base_url, model, reg, history, max_steps=6, *, api_key=None):
    # 配置 API 密钥时用兼容 Chat Completions 的接口，否则使用 Ollama 原生接口。
    use_chat_completions = api_key is not None
    service = "模型 API" if use_chat_completions else "Ollama"
    chat_path = "/chat/completions" if use_chat_completions else "/api/chat"
    endpoint = base_url.rstrip("/") + chat_path
    if use_chat_completions and not endpoint.startswith("https://"):
        raise ValueError("云端模型 API 地址须以 https:// 开头，避免明文传输 API Key。")

    for step in range(1, max_steps + 1):
        payload = json.dumps({
            "model": model,
            "messages": history,
            "stream": False,
            "tools": reg.tool_defs(),
        }).encode("utf-8")
        req = urllib.request.Request(
            endpoint,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        if use_chat_completions:
            req.add_unredirected_header("Authorization", f"Bearer {api_key}")

        try:
            with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SECONDS) as resp:
                response = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")
            if api_key:
                detail = detail.replace(api_key, "[已隐藏]")
            raise RuntimeError(f"{service} 请求失败（HTTP {exc.code}）：{detail}") from None
        except TimeoutError:
            raise RuntimeError(f"{service} 等待超过 {REQUEST_TIMEOUT_SECONDS} 秒，模型：{model}") from None
        except urllib.error.URLError as exc:
            raise RuntimeError(f"{service} 连接失败：{exc.reason}") from None

        if use_chat_completions:
            choices = response.get("choices")
            if not choices:
                raise RuntimeError("模型 API 返回中缺少 choices，无法读取回复。")
            reply = choices[0]["message"]
            msg = {"role": "assistant", "content": reply.get("content")}
            # DeepSeek 思考模式下，后续工具请求也需要带回这段上下文。
            for field in ("tool_calls", "reasoning_content"):
                if reply.get(field) is not None:
                    msg[field] = reply[field]
        else:
            msg = response["message"]
        tool_calls = msg.get("tool_calls") or []
        if use_chat_completions and any(not call.get("id") for call in tool_calls):
            raise RuntimeError("模型 API 的工具调用缺少 id，无法回填执行结果。")
        history.append(msg)

        if not tool_calls:
            return msg.get("content") or "", history  # 模型停止调用工具，返回最终回答。

        for tc in tool_calls:
            fn = tc["function"]
            try:
                arguments = fn.get("arguments")
                if isinstance(arguments, str):
                    arguments = json.loads(arguments)
                elif arguments is None:
                    arguments = {}
                if not isinstance(arguments, dict):
                    raise ValueError("工具参数必须是 JSON 对象")
                out = reg.execute(fn["name"], arguments)
            except Exception as exc:
                out = f"Error: {exc}"  # 报错不崩溃，封装回填给下一轮模型自我纠正
            print(f"  [Loop step={step}] 工具={fn['name']} -> 结果={out}")
            result = {"role": "tool", "content": out}
            if use_chat_completions:
                result["tool_call_id"] = tc["id"]
            else:
                result["tool_name"] = fn["name"]
            history.append(result)

    raise RuntimeError(f"exceeded max_steps={max_steps}")

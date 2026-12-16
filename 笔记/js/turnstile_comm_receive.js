/* 通信导图的离线读取示例。只从当前报文生成文本，不连接设备。 */
(function () {
  "use strict";

  // 生成 Python 可直接粘贴的 bytes 字面量。非 ASCII 字符按 UTF-8 展开。
  function byteLiteral(bytes) {
    let text = "b'";
    for (const byte of bytes) {
      if (byte === 39 || byte === 92) {
        text += "\\" + String.fromCharCode(byte);
      } else if (byte >= 32 && byte <= 126) {
        text += String.fromCharCode(byte);
      } else {
        text += "\\x" + byte.toString(16).padStart(2, "0");
      }
    }
    return text + "'";
  }

  // 使用当前示例重新编码，保持字段和值同步。空格和换行不代表现场抓包。
  function jsonBytes(value) {
    const encoder = new TextEncoder();
    // Python 括号内相邻的字节串会自动拼接。按字段换行，便于在窄屏逐项阅读。
    const lines = JSON.stringify(value, null, 2).split("\n");
    const parts = lines.map(line => "    " + byteLiteral(encoder.encode(line.trim())));
    return "(\n" + parts.join("\n") + "\n)";
  }

  function python(text) {
    return { kind: "Python", text };
  }

  function gatePacket(packet) {
    const receiver = packet.target === 1 ? "IPC" : "主控";
    const isList = Array.isArray(packet.data);
    const lines = [
      `# TCP 18002 · ${receiver}接收 · 离线示例`,
      "# recv() 返回 bytes，可能只含半条或包含多条报文。",
      "# 这里已收齐一个 JSON 对象。",
      "import json",
      `raw = ${jsonBytes(packet)}`,
      "text = raw.decode('utf-8')  # str",
      "packet = json.loads(text)  # dict",
      `print(packet['cmd'])  # ${packet.cmd}`,
      `data = packet['data']  # ${isList ? "list" : "dict"}`,
      "print(data)"
    ];

    const first = isList ? packet.data[0] : packet.data;
    const path = isList ? "data[0]" : "data";
    // 展示当前报文中的标量字段。嵌套的证件信息只使用模拟值。
    for (const [key, value] of Object.entries(first || {})) {
      if (typeof value === "string" || Number.isInteger(value)) {
        const type = typeof value === "string" ? "str" : "int";
        lines.push(`print(${path}['${key}'])  # ${type} · ${JSON.stringify(value)}`);
      } else if (typeof value === "number") {
        lines.push(`print(${path}['${key}'])  # float · ${value}`);
      }
      if (key.endsWith("_base64")) {
        lines.push("import base64", `image = base64.b64decode(${path}['${key}'])  # bytes，仅为占位文本`);
      }
    }
    if (first?.mrz) lines.push("print(data['mrz']['line1'])  # str");
    if (packet.code !== undefined) lines.push(`print(packet['code'])  # int · ${packet.code}`);
    if (Object.keys(packet.data).length === 0) lines.push("print(packet['billno'])  # str，保留流水号原文");
    return python(lines.join("\n"));
  }

  function ticketResponse(sample) {
    if (sample.key === "redeem") {
      return python(`# 核销请求 · 票务服务收到完整请求体
import json
body = ${jsonBytes(sample.value)}
request = json.loads(body)  # dict
ticket = request['data']['redemption']
print(ticket['passcode'])     # str
print(ticket['force_entry'])  # bool`);
    }
    const token = sample.key === "token";
    const result = sample.key === "result" ? sample.value : { data: { passcode: { redeem_status: "PENDING" } } };
    const body = token ? { access_token: "DEMO", expires_in: 3600 } : result;
    const field = token ? "result['access_token']" : "result['data']['passcode']['redeem_status']";
    return python(`# IPC 读取 HTTP 响应，以下为模拟响应体
# 实际项目中 body = response.read()
import json
body = ${jsonBytes(body)}
result = json.loads(body)  # dict
print(${field})  # str`);
  }

  function tdFrame(hex) {
    const bytes = hex.split(" ");
    const literal = bytes.map(pair => "\\x" + pair.toLowerCase()).join("");
    const length = parseInt(bytes[1], 16);
    return python(`# 串口 read() 可能短读。这里使用已收齐的帧。
frame = b'${literal}'
print(frame)
print(type(frame).__name__)  # bytes
print(frame.hex(' ').upper())
print(frame[0])    # int · 126，即 0x7E
print(frame[1])    # int · 数据长度 ${length}
print(frame[2:4])  # bytes · 目的地址和源地址

# 只对数据段做异或，比较校验字节
bcc = 0
for byte in frame[2:-2]:
    bcc ^= byte
print(bcc == frame[-2])  # True`);
  }

  function readingExample(item, sample) {
    const value = sample.value;
    if (value.cmd) return gatePacket(value);
    if (item.id === "e-cloud-ipc") return ticketResponse(sample);
    if (item.id === "e-linux-td") return tdFrame(value);
    if (sample.key === "wg26") {
      return python(`# 教学用 WG26 位串，已按脉冲顺序收齐
# 这里只演示提取字段，实际位宽与校验规则待确认
bits = '${value.replaceAll(" ", "")}'
print(len(bits))  # 26
facility = int(bits[1:9], 2)
number = int(bits[9:25], 2)
print(facility, number)  # 42 4660`);
    }
    return { kind: "说明", text: item.receive.example };
  }

  window.turnstileReadingExample = readingExample;
})();

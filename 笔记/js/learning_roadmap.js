    (function () {
      "use strict";
      const STORE_KEY = "yinghu_gate_chapters_v8";

      // 8 章 × 6 件套：按最新指定顺序从上层业务一路剥到最底层比特流往返，保留全部国外高校 Lab 课。
      const CHAPTERS = [
        /* ==================== 第 01 章：HTTP 编程（REST API） ==================== */
        {
          id: "ch1", short: "01 HTTP/REST", title: "第 01 章 · HTTP 编程（REST API）", badge: "L1 接口交互", color: "#1b664f",
          subtitle: "从“餐厅点菜”秒懂 HTTP 请求/响应、REST API 风格规范、状态码与 Python FastAPI 实战接口（注：按 REST API 理解并兼顾 FastAPI 实验）",
          analogy: "把 <strong>REST API</strong> 想象成<strong>去餐厅点菜</strong>：菜单上的菜名就是 <strong>URL 资源路径</strong>（如 <code>/gates/1</code>），点菜动作就是 <strong>HTTP 方法</strong>（<code>GET</code> 看菜、<code>POST</code> 下单、<code>PUT/PATCH</code> 改单、<code>DELETE</code> 退单），后厨回你的小票就是 <strong>状态码 + JSON 数据</strong>。",
          conceptText: [
            "<strong>REST API 核心口诀（动词 + 名词）</strong>：路径里写<strong>资源名词</strong>（尽量用复数，如 <code>/gates</code>、<code>/tickets</code>），别写 <code>/getGate</code> 或 <code>/deleteGate</code>，把动作交给 <code>GET / POST / PUT / PATCH / DELETE</code>。",
            "<strong>请求与响应都是 4 段小纸条</strong>：起始行（方法 + 路径 / 状态码）→ <strong>Headers</strong>（暗号/格式，如 <code>Content-Type: application/json</code>、<code>Authorization: Bearer ...</code>）→ 空行 → <strong>Body</strong>（真正的 JSON 内容）。",
            "<strong>常见状态码大白话</strong>：<code>200/201</code> 办事成功、<code>400</code> 你参数填错了、<code>401</code> 没带有效通行证、<code>403</code> 证是真的但没权限、<code>404</code> 找错门牌、<code>422</code> 字段格式校验失败、<code>500</code> 对方后台崩了。",
            "<strong>Python 上手推荐 FastAPI</strong>：几行代码就能搭起规范的 REST API，还<strong>自动送你一份能直接点按钮测试的网页文档（<code>/docs</code>）</strong>！"
          ],
          conceptTable: {
            head: ["HTTP 方法 / 状态码", "餐厅点菜类比", "在闸机 / 票务系统里的真实用途"],
            rows: [
              ["GET /gates", "翻开菜单看看有哪些菜", "查询所有闸机列表与在线状态（只看不改）"],
              ["POST /redemptions", "递给服务员一张新订单", "提交核销二维码/新增一条设备记录"],
              ["PUT / PATCH /gates/1", "整单重填 / 只改辣度", "整体替换设备配置 / 只改其中一个参数"],
              ["DELETE /gates/1", "把某张订单退掉", "从控制台移除某台离线闸机"],
              ["200 / 201 / 204", "上菜了 / 下单成功 / 退单完毕", "请求成功、新建资源成功、删除后无内容"],
              ["400 / 401 / 404 / 500", "填错单 / 没会员卡 / 没这菜 / 厨房炸了", "参数错、未登录或令牌失效、路径错、服务端报错"]
            ]
          },
          extraHtml: `
            <div class="code-wrap" data-code-tabs>
              <div class="code-head">
                <div class="code-head-left"><span>最小接口对照（按业务常用选 Python / Go / TS，跳过 C）</span><div class="lang-tabs"><button type="button" class="lang-tab active" data-lang="py">Python (FastAPI)</button><button type="button" class="lang-tab" data-lang="go">Go (net/http)</button><button type="button" class="lang-tab" data-lang="ts">TS (axios)</button></div></div>
                <button type="button" class="copy-kw" data-copy-active>复制当前代码</button>
              </div>
              <pre class="code-box active" data-lang="py" id="ch01PyCode"><code>from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()  # 启动: uvicorn main:app --reload  文档: /docs


class OpenReq(BaseModel):
    door: int
    req_id: str


@app.get("/v1/gates/{gate_id}")
def get_gate(gate_id: int):
    if gate_id != 1:
        raise HTTPException(status_code=404, detail="gate not found")
    return {"id": gate_id, "online": True}


@app.post("/v1/gates/{gate_id}/open")
def open_gate(gate_id: int, req: OpenReq):
    return {"ok": True, "gate_id": gate_id, "door": req.door, "req_id": req.req_id}</code></pre>
              <pre class="code-box" data-lang="go" id="ch01GoCode"><code>package main

import (
	"encoding/json"
	"net/http"
)

type OpenReq struct {
	Door  int    \`json:"door"\`
	ReqID string \`json:"req_id"\`
}

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /v1/gates/{id}", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"id": r.PathValue("id"), "online": true})
	})
	mux.HandleFunc("POST /v1/gates/{id}/open", func(w http.ResponseWriter, r *http.Request) {
		var req OpenReq
		if err := json.NewDecoder(r.Body).Decode(&amp;req); err != nil {
			http.Error(w, \`{"error":"bad json"}\`, http.StatusBadRequest)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"ok": true, "door": req.Door, "req_id": req.ReqID})
	})
	_ = http.ListenAndServe(":8080", mux)
}</code></pre>
              <pre class="code-box" data-lang="ts" id="ch01TsCode"><code>import axios from "axios";

interface OpenReq {
  door: number;
  req_id: string;
}

interface OpenResp {
  ok: boolean;
  state: string;
}

async function openGate(gateId: number, token: string): Promise&lt;OpenResp&gt; {
  const body: OpenReq = { door: 1, req_id: "20261215-001" };
  try {
    const { data } = await axios.post&lt;OpenResp&gt;(
      \`http://127.0.0.1:8080/v1/gates/\${gateId}/open\`,
      body,
      { headers: { Authorization: \`Bearer \${token}\` }, timeout: 3000 }
    );
    return data;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      throw new Error(\`HTTP \${err.response?.status ?? err.message}\`);
    }
    throw err;
  }
}

void openGate;</code></pre>
            </div>`,
          svgCaption: "图 1-1：一次完整的 REST API 请求与响应往返（客户端发出“动词+名词+JSON”，服务端回“状态码+JSON”）。",
          svg: `<svg viewBox="0 0 880 156" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <marker id="ar1g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#1b664f"/></marker>
              <marker id="ar1b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#1d4ed8"/></marker>
            </defs>
            <rect x="16" y="26" width="184" height="104" rx="7" fill="#eff6ff" stroke="#2563eb" stroke-width="1.6"/>
            <text x="108" y="54" text-anchor="middle" font-size="12" font-weight="800" fill="#1d4ed8">客户端 Client</text>
            <text x="108" y="76" text-anchor="middle" font-size="10.2" fill="#334155">浏览器 / 手机 / MY_IPC</text>
            <text x="108" y="96" text-anchor="middle" font-size="9.8" font-family="Consolas,monospace" fill="#475569">fetch() / requests</text>
            <text x="108" y="114" text-anchor="middle" font-size="9.4" fill="#64748b">发起点菜请求</text>

            <line x1="200" y1="54" x2="674" y2="54" stroke="#1d4ed8" stroke-width="1.8" marker-end="url(#ar1b)"/>
            <rect x="260" y="18" width="356" height="30" rx="5" fill="#dbeafe" stroke="#60a5fa"/>
            <text x="438" y="37" text-anchor="middle" font-size="10.4" font-weight="700" font-family="Consolas,monospace" fill="#1e3a8a">POST /v1/gates/1/open · Authorization: Bearer eyJ...</text>
            <text x="438" y="70" text-anchor="middle" font-size="9.8" font-family="Consolas,monospace" fill="#475569">Body: {"door": 1, "req_id": "20261215-001"}</text>

            <line x1="678" y1="106" x2="204" y2="106" stroke="#1b664f" stroke-width="1.8" marker-end="url(#ar1g)"/>
            <rect x="280" y="114" width="316" height="30" rx="5" fill="#eef7f3" stroke="#2b7a62"/>
            <text x="438" y="133" text-anchor="middle" font-size="10.4" font-weight="700" font-family="Consolas,monospace" fill="#1b664f">200 OK · {"ok": true, "state": "DOOR1_OPEN"}</text>

            <rect x="680" y="26" width="184" height="104" rx="7" fill="#eef7f3" stroke="#2b7a62" stroke-width="1.6"/>
            <text x="772" y="54" text-anchor="middle" font-size="12" font-weight="800" fill="#1b664f">服务端 Server</text>
            <text x="772" y="76" text-anchor="middle" font-size="10.2" fill="#334155">FastAPI / Go / 票务平台</text>
            <text x="772" y="96" text-anchor="middle" font-size="9.8" font-family="Consolas,monospace" fill="#475569">:8080 / /docs</text>
            <text x="772" y="114" text-anchor="middle" font-size="9.4" fill="#64748b">校验权限并返回结果</text>
          </svg>`,
          articles: [
            { id: "c1-a1", level: "zero", label: "零基础必读", title: "阮一峰《RESTful API 设计指南》", desc: "最经典的中文 REST 指南：一篇文章讲透动词、名词复数、版本号、过滤分页与状态码。", links: [{ label: "阅读原文 ↗", href: "https://www.ruanyifeng.com/blog/2014/05/restful_api.html" }] },
            { id: "c1-a2", level: "zero", label: "官方权威", title: "MDN Web Docs《HTTP 概述（中文）》", desc: "看清 HTTP 为什么是“无状态”、请求/响应报文长啥样以及 Cookie/CORS 的作用。", links: [{ label: "打开 MDN ↗", href: "https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Overview" }] },
            { id: "c1-a3", level: "mid", label: "写接口必备", title: "FastAPI 官方中文教程 + 本地 PrioTicket API 笔记", desc: "直接照着 FastAPI 第一步跑出接口；再对比真实票务平台 V3.2 的字段与报错格式。", links: [{ label: "FastAPI 中文站 ↗", href: "https://fastapi.tiangolo.com/zh/" }, { label: "PrioTicket API 笔记 ↗", href: "../PrioTicket_Supplier_API_V3.2_笔记.html", local: true }] }
          ],
          bili: [
            { id: "c1-b1", level: "zero", label: "强烈推荐", title: "FastAPI 零基础入门（带 Swagger /docs 实操）", desc: "只需会一点 Python 基础，1 小时就能写出能查、能新增、能自动校验参数的 REST API。", kws: ["FastAPI 零基础入门教程", "HTTP协议和RESTful API 入门"] }
          ],
          univ: [
            { id: "c1-u1", level: "lab", label: "高校 Lab · 新手友好", prereq: "无门槛，Web 篇会带你从零搭起真实 HTTP 应用。", title: "Harvard CS50x（Introduction to Computer Science）", desc: "全球公认零基础神课，里面的 Flask/HTTP 单元能把请求-响应逻辑揉碎讲清。", links: [{ label: "cs50.harvard.edu/x ↗", href: "https://cs50.harvard.edu/x/" }] },
            { id: "c1-u2", level: "lab", label: "远期拔高 Lab", prereq: "前置：懂 C 语言 Socket 和 HTTP 请求头后再挑战。", title: "CMU 15-213 · Proxy Lab", desc: "用底层代码手写一个能转发并缓存 HTTP 网页请求的并发代理服务器。", links: [{ label: "CSAPP 3e Labs ↗", href: "http://csapp.cs.cmu.edu/3e/labs.html" }] }
          ],
          quizBasic: [
            { id: "c1-qb1", q: "1. 用“点菜”比喻：GET 和 POST 最大区别是什么？为什么“查询闸机列表”不该用 POST 乱删数据？", hint: "GET 像只翻菜单看状态（可安全重复刷新）；POST 会往服务端新增/修改东西（例如核销一张票，刷新一次可能扣两次）。" },
            { id: "c1-qb2", q: "2. 调用接口分别收到 `401`、`404`、`422` 和 `500`，用一句大白话说出各自是谁的问题、怎么查。", hint: "401=没登录/令牌失效；404=路径写错了；422=必填字段或类型填错；500=对方后台程序自己报错，得翻服务端日志。" }
          ],
          quizAdv: [
            { id: "c1-qa1", q: "1. 为什么 REST 风格建议写 `DELETE /v1/gates/12`，而不是 `GET /deleteGate?id=12`？", hint: "路径保持干净只描述资源；另外 GET 被浏览器预加载或爬虫误访时可能会把数据意外删掉。" },
            { id: "c1-qa2", q: "2. 调用票务核销 `POST /redemptions` 时刚好网络超时没收到回执，为什么客户端要带唯一 `req_id`（幂等键）？", hint: "防止重试时服务端以为是两次独立核销而双倍扣次；带同一个 req_id，服务端就能认出“刚才办过这单，直接把旧结果还你”。" }
          ],
          projects: [
            { tier: "基础级 · 15 分钟", cls: "", badge: "b-green", title: "浏览器 F12 抓取一次真实 HTTP/JSON", goal: "打开 MY_IPC 或任意网页，按 F12 → Network 看一次完整的请求头、状态码与响应 JSON。", checks: [["c1-p1a", "记录下 1 个请求的方法（GET/POST）、URL、状态码和 JSON"], ["c1-p1b", "区分开 Header（元信息）和 Body（业务数据）"]] },
            { tier: "中等级 · 半天", cls: "mid", badge: "b-blue", title: "用 FastAPI 搭 3 个假闸机 REST 接口", goal: "在电脑本地写 `main.py`：`GET /gates`、`GET /gates/{id}`、`POST /gates/{id}/open`。", checks: [["c1-p2a", "打开 `http://127.0.0.1:8000/docs` 直接点按钮测通 3 个接口"], ["c1-p2b", "故意传不存在的闸机号，让接口正确返回 HTTP 404"]] },
            { tier: "提高级 · 2~3 天", cls: "high", badge: "b-violet", title: "模拟票务核销 API（含防重复提交）", goal: "新增 `POST /v1/redemptions` 接口，接收 `ticket_code` 和 `req_id`，支持统一错误 JSON 格式。", checks: [["c1-p3a", "同一个 `req_id` 连续发 2 次，第 2 次不重复扣次"], ["c1-p3b", "写个 Python `requests` 脚本自动测成功 / 404 / 重复提交 3 条用例"]] }
          ]
        },

        /* ==================== 第 02 章：Linux 运维 ==================== */
        {
          id: "ch2", short: "02 Linux运维", title: "第 02 章 · Linux 运维（搞定 RK3566 板端排障）", badge: "L1 板端与排障", color: "#6d28d9",
          subtitle: "哪怕从来没碰过黑框 Linux，跟着“修车五步法”也能稳稳连上 192.168.10.86 看懂状态、查清日志、不误删东西",
          analogy: "闸机里那块小电路板（<code>RK3566</code>）就是一台<strong>没有屏幕、没有鼠标、缩小的 Linux 电脑</strong>。我们用 <code>SSH</code> 像远程发文字指令一样进去“听诊”，<strong>只看不乱改</strong>就是最安全的操作。",
          conceptText: [
            "<strong>先记住“只读不乱改”铁律</strong>：刚连上现场板子时，只用看信息命令（<code>ls</code>、<code>cat</code>、<code>ps</code>、<code>grep</code>、<code>tail</code>），千万别随便 <code>rm</code> 删除或改配置。",
            "<strong>修车五步排障法</strong>：① 网线插亮没 → ② 看 IP 和出口 → ③ <code>ping</code> 对方通不通 → ④ 看程序活没活/端口开没开 → ⑤ 翻日志找红字报错。",
            "<strong>为什么 Linux 串口叫 <code>/dev/ttyS2</code>？</strong>：Linux 把所有硬件都假装成“文件夹里的文件”，读写那个文件就是往电线上发/收字节。",
            "<strong>精简嵌入式板子也有绝招</strong>：没装 <code>netstat</code> 或 <code>python3</code> 时，直接 <code>cat /proc/net/tcp</code> 看十六进制监听端口（如 <code>0x4652 = 18002</code>）。"
          ],
          conceptTable: {
            head: ["常用命令", "人话意思", "去 10.86 上敲它的用途"],
            rows: [
              ["ssh root@192.168.10.86", "远程进黑框终端", "不拔板子直接坐工位体检"],
              ["ls / cd / cat", "看目录 / 进目录 / 看文件", "翻看 /userdata/app/gateagent/config"],
              ["ip addr / ip route", "看门牌号 / 看默认出门路由", "确认 10.86 和 1.170 双 IP"],
              ["ps / tail -n 30", "看哪些程序在跑 / 看日志最后 30 行", "看 GateAgent 活没活、有没有报错"],
              ["grep \"关键词\" 日志文件", "一键搜某句话", "秒揪 17002 拒连和异常 IP"]
            ]
          },
          svgCaption: "图 2-1：以后遇到“连不上闸机”，严格按 ①→⑤ 顺序查，十有八九 2 分钟内定位。",
          svg: `<svg viewBox="0 0 880 118" xmlns="http://www.w3.org/2000/svg">
            <g font-family="system-ui,sans-serif" font-size="11" font-weight="700">
              <rect x="14" y="22" width="148" height="72" rx="7" fill="#f8fafc" stroke="#64748b"/><text x="88" y="50" text-anchor="middle" fill="#0f172a">1. 看灯和线</text><text x="88" y="71" text-anchor="middle" font-size="9.5" font-weight="400" fill="#475569">通电没？网口闪没？</text>
              <text x="175" y="62" text-anchor="middle" fill="#64748b">→</text>
              <rect x="188" y="22" width="148" height="72" rx="7" fill="#eff6ff" stroke="#2563eb"/><text x="262" y="50" text-anchor="middle" fill="#1d4ed8">2. 看门牌 IP</text><text x="262" y="71" text-anchor="middle" font-size="9.5" font-weight="400" fill="#475569">ip addr / ip route</text>
              <text x="349" y="62" text-anchor="middle" fill="#64748b">→</text>
              <rect x="362" y="22" width="148" height="72" rx="7" fill="#fffbeb" stroke="#d97706"/><text x="436" y="50" text-anchor="middle" fill="#b45309">3. 试着喊一声</text><text x="436" y="71" text-anchor="middle" font-size="9.5" font-weight="400" fill="#475569">ping 通不通对方</text>
              <text x="523" y="62" text-anchor="middle" fill="#64748b">→</text>
              <rect x="536" y="22" width="148" height="72" rx="7" fill="#eef7f3" stroke="#2b7a62"/><text x="610" y="50" text-anchor="middle" fill="#1b664f">4. 看程序与门</text><text x="610" y="71" text-anchor="middle" font-size="9.5" font-weight="400" fill="#475569">ps / /proc/net/tcp</text>
              <text x="697" y="62" text-anchor="middle" fill="#64748b">→</text>
              <rect x="710" y="22" width="156" height="72" rx="7" fill="#f5f3ff" stroke="#7c3aed"/><text x="788" y="50" text-anchor="middle" fill="#6d28d9">5. 翻日志找错</text><text x="788" y="71" text-anchor="middle" font-size="9.5" font-weight="400" fill="#475569">tail / grep ERROR</text>
            </g>
          </svg>`,
          articles: [
            { id: "c2-a1", level: "zero", label: "零基础最强工具书", title: "MIT《计算机教育中缺失的一课》（中文官方版）", desc: "先只读第 1~2 讲（Shell 与常用命令）+ 管道与 SSH，日常排障效率翻倍！", links: [{ label: "missing-semester-cn ↗", href: "https://missing-semester-cn.github.io/" }] },
            { id: "c2-a2", level: "mid", label: "真实实战案例", title: "本地：RK3566（192.168.10.86）设备摸底笔记", desc: "直接对着看一次真实只读体检怎么记录进程、串口和报错。", links: [{ label: "打开摸底笔记 ↗", href: "../RK3566_192.168.10.86_设备摸底笔记.html", local: true }] }
          ],
          bili: [
            { id: "c2-b1", level: "zero", label: "推荐先看", title: "韩顺平《一周学会 Linux》 / 黑马程序员 Linux 入门", desc: "只学基础命令、权限、进程和网络；搭邮件/FTP 服务器那些不用看。", kws: ["韩顺平一周学会Linux", "黑马程序员新版Linux零基础快速入门到精通"] },
            { id: "c2-b2", level: "mid", label: "硬件方向选看", title: "正点原子 / 韦东山 嵌入式 Linux 入门", desc: "想往板子底层和驱动开发深造时再跟着看。", kws: ["正点原子 Linux入门", "韦东山 嵌入式Linux"] }
          ],
          univ: [
            { id: "c2-u1", level: "lab", label: "高校 Lab · 新手最友好", prereq: "无编程门槛，跟着做一遍就能熟练操控任何 Linux 服务器/板卡！", title: "MIT Missing Semester 官方站", desc: "MIT 专门为弥补“命令行/SSH/调试/Git”实践空白开的课。", links: [{ label: "missing.csail.mit.edu ↗", href: "https://missing.csail.mit.edu/" }] },
            { id: "c2-u2", level: "lab", label: "远期拔高 Lab", prereq: "前置：熟练 C 语言、指针与计算机组成原理后挑战。", title: "MIT 6.1810（Operating System Engineering）", desc: "操作系统内核级神课，吃透为什么串口是文件、进程怎么被调度。", links: [{ label: "pdos.csail.mit.edu/6.1810 ↗", href: "https://pdos.csail.mit.edu/6.1810/" }] }
          ],
          quizBasic: [
            { id: "c2-qb1", q: "1. 刚用 SSH 连上现场正在工作的闸机主板时，哪些命令可以放心敲？为什么新手绝不能随便敲 `rm`？", hint: "ls/cat/ps/grep/tail/ip addr 只看不动；Linux 下 rm 删除通常不进回收站，误删程序板子就瘫痪了。" },
            { id: "c2-qb2", q: "2. 如果连不上 192.168.10.86:8080 网页，按照“修车五步法”你最先检查哪两件事？", hint: "① 网线/Wi-Fi 和电源灯；② 自己电脑和它是不是在一个网段、ping 不 ping 得通。" }
          ],
          quizAdv: [
            { id: "c2-qa1", q: "1. 为什么在 Linux 里不能同时开两个程序去读同一个 `/dev/ttyS2` 串口？", hint: "两个程序会抢同一条数据流，甲抢走前半句、乙抢走后半句，两边都变成残缺废帧。" },
            { id: "c2-qa2", q: "2. 精简版嵌入式板子没有 netstat 也没有 python3，还能怎么看它正在监听哪些端口？", hint: "直接读系统文件 /proc/net/tcp 和 /proc/net/tcp6（状态 0A 就是正在监听，端口是十六进制，如 4652=18002）。" }
          ],
          projects: [
            { tier: "基础级 · 15 分钟", cls: "", badge: "b-green", title: "只读登录 10.86 做 4 条命令体检", goal: "敲 hostname、ip -4 addr show、ps、tail -n 10 看懂真实板子长啥样。", checks: [["c2-p1a", "成功看到双 IP（192.168.1.170 和 192.168.10.86）"], ["c2-p1b", "找到正在运行的 GateAgent 和 manage_service 进程"]] },
            { tier: "中等级 · 半天", cls: "mid", badge: "b-blue", title: "用 grep/sort/uniq 找出日志高频 IP", goal: "写一条组合管道命令，统计当天日志里哪个 IP 连得最勤。", checks: [["c2-p2a", "成功统计出 192.168.1.250 和其他客户端 IP"], ["c2-p2b", "统计出日志中 ERROR / WARNING 的条数"]] },
            { tier: "提高级 · 2~3 天", cls: "high", badge: "b-violet", title: "交叉编译出 RK3566 能跑的小探活工具", goal: "在 Windows 用 Go 编出 Linux arm64 单文件（仅演练，不乱覆盖实机业务）。", checks: [["c2-p3a", "用 GOOS=linux GOARCH=arm64 go build 成功产单文件"], ["c2-p3b", "写好带回滚步骤的 5 行部署说明文档"]] }
          ]
        },

        /* ==================== 第 03 章：鉴权安全 ==================== */
        {
          id: "ch3", short: "03 鉴权安全", title: "第 03 章 · 鉴权与 Web 安全（谁才能遥控开门）", badge: "L2 安全守卫", color: "#be123c",
          subtitle: "用“小区临时门禁条”和“防伪印章纸”秒懂 OAuth 2.0、JWT 三段拆解、HttpOnly Cookie、CSP 和防猜密码",
          analogy: "<strong>OAuth 2.0</strong> 像你不想把家门钥匙密码直接给快递员，于是发一张<strong>有时效、限权限的临时通行条（Token）</strong>；<strong>JWT</strong> 就是这张通行条上盖了个<strong>别人改一个字就会失效的防伪章</strong>（但纸上写什么字大家都能看见！）。",
          conceptText: [
            "<strong>千万记住</strong>：常见 JWT（三段式，用点 <code>.</code> 隔开）<strong>不是加密保险箱</strong>！只是“带防伪签名的透明塑料袋”，绝不能把密码放里面。",
            "<strong>机器对机器（Client Credentials）</strong>：闸机后台对接票务系统不需要真人点登录，而是拿“机构工牌+密钥”去换 1 小时有效的令牌。",
            "<strong>手机局域网控门安全底线</strong>：必须设密码登录 + 错误 5 次锁一会 + 给浏览器发的“手环（Cookie）”加 <code>HttpOnly</code>（防恶意脚本偷走）。"
          ],
          conceptTable: {
            head: ["安全名词", "生活类比", "你项目里真实在用的地方"],
            rows: [
              ["OAuth 2.0", "发临时门禁条的规矩", "MY_IPC 对接 PrioTicket 核销接口"],
              ["JWT 令牌", "带防伪章的透明纸条", "改 1 秒有效期签名就对不上，直接 401 踢回"],
              ["HttpOnly Cookie", "焊死在手腕上、别人代码偷不走的手环", "MY_IPC 手机登录后保持会话"],
              ["CSP 策略", "贴在墙上的“禁止外人乱贴小广告”", "禁止 HTML 内联 style=\"...\" 防止注入"],
              ["错误锁定", "输错 5 次银行卡自动吞卡", "MY_IPC 登录输错 5 次锁 15 秒"]
            ]
          },
          extraHtml: `
            <div class="tbl-title">对照速查：一个真实的 JWT 三段长什么样？（按点 <code>.</code> 拆开看）</div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>段落</th><th>编码方式</th><th>解开后的真实内容</th><th>作用</th></tr></thead>
                <tbody>
                  <tr>
                    <td class="tok"><strong>① Header（头部）</strong><code>eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9</code></td>
                    <td>Base64Url（人人可解开）</td>
                    <td class="tok"><code>{"alg":"HS256","typ":"JWT"}</code></td>
                    <td>说明令牌类型（<code>JWT</code>）和签名算法（如 <code>HS256</code>）。</td>
                  </tr>
                  <tr>
                    <td class="tok"><strong>② Payload（载荷）</strong><code>eyJzdWIiOiJzdXBwbGllcl9n...</code></td>
                    <td>Base64Url（人人可解开）</td>
                    <td class="tok"><code>{"sub":"supplier_gate_ipc","scope":"https://www.prioticketapis.com/auth/supplier.redemption","iat":1797228000,"exp":1797231600}</code></td>
                    <td>存放主体（<code>sub</code>）、权限范围（<code>scope</code>）、签发时间（<code>iat</code>）和过期时间（<code>exp</code>，相差 <code>3600</code> 秒 = 1 小时）。</td>
                  </tr>
                  <tr>
                    <td class="tok"><strong>③ Signature（签名）</strong><code>TXXIZi7eyrfpWC3-...（示意）</code></td>
                    <td><code>HMAC-SHA256(①+"."+②, secret)</code></td>
                    <td>一串不可逆防伪摘要</td>
                    <td><strong>防篡改</strong>：哪怕别人把 <code>exp</code> 多改 1 秒，签名对不上服务端直接拒收（<code>401</code>）。</td>
                  </tr>
                </tbody>
              </table>
            </div>`,
          svgCaption: "图 3-1：三步搞懂“换临时通行条 → 拿通行条去办事（过期前提前再换）”。",
          svg: `<svg viewBox="0 0 880 120" xmlns="http://www.w3.org/2000/svg">
            <defs><marker id="ar3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#be123c"/></marker></defs>
            <rect x="20" y="24" width="184" height="72" rx="7" fill="#eef7f3" stroke="#2b7a62" stroke-width="1.6"/>
            <text x="112" y="52" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1b664f">闸机后台 (MY_IPC)</text>
            <text x="112" y="74" text-anchor="middle" font-size="9.8" fill="#475569">出示机构工牌 + 密钥</text>

            <rect x="348" y="24" width="184" height="72" rx="7" fill="#fffbeb" stroke="#d97706" stroke-width="1.6"/>
            <text x="440" y="52" text-anchor="middle" font-size="11.5" font-weight="800" fill="#b45309">门卫室 (发证处)</text>
            <text x="440" y="74" text-anchor="middle" font-size="9.8" fill="#475569">发 1 小时临时纸条 JWT</text>

            <rect x="676" y="24" width="184" height="72" rx="7" fill="#fff1f2" stroke="#e11d48" stroke-width="1.6"/>
            <text x="768" y="52" text-anchor="middle" font-size="11.5" font-weight="800" fill="#be123c">票务大楼 (核销)</text>
            <text x="768" y="74" text-anchor="middle" font-size="9.8" fill="#475569">查防伪章+未过期 → 放行</text>

            <line x1="204" y1="48" x2="346" y2="48" stroke="#be123c" stroke-width="1.5" marker-end="url(#ar3)"/>
            <text x="275" y="40" text-anchor="middle" font-size="9.2" fill="#be123c">① 申请临时条</text>
            <line x1="348" y1="74" x2="206" y2="74" stroke="#2b7a62" stroke-width="1.5" marker-end="url(#ar3)"/>
            <text x="275" y="88" text-anchor="middle" font-size="9.2" fill="#1b664f">② 盖章递回</text>
            <path d="M112,24 C112,3 768,3 768,22" fill="none" stroke="#1d4ed8" stroke-width="1.5" stroke-dasharray="5 3" marker-end="url(#ar3)"/>
            <text x="440" y="15" text-anchor="middle" font-size="9.2" font-weight="700" fill="#1d4ed8">③ 带着纸条直接找票务大楼办事（1 小时内反复用）</text>
          </svg>`,
          articles: [
            { id: "c3-a1", level: "zero", label: "零基础神文", title: "阮一峰《OAuth 2.0 的一个简单解释》+《四种授权方式》", desc: "小区门禁和快递员的绝妙比喻，看懂后再读“客户端模式”秒通！", links: [{ label: "简单解释 ↗", href: "https://www.ruanyifeng.com/blog/2019/04/oauth_design.html" }, { label: "四种方式 ↗", href: "https://www.ruanyifeng.com/blog/2019/04/oauth-grant-types.html" }] },
            { id: "c3-a2", level: "zero", label: "零基础先看", title: "阮一峰《JSON Web Token 入门教程》", desc: "搞清 JWT 三段里哪两段是明文、哪一段防篡改。", links: [{ label: "JWT 入门教程 ↗", href: "http://www.ruanyifeng.com/blog/2018/07/json_web_token-tutorial.html" }] }
          ],
          bili: [
            { id: "c3-b1", level: "zero", label: "看原理即可", title: "Web 安全基础（XSS / CSRF / 鉴权越权）", desc: "先只看动画和概念演示（不用急着折腾黑客工具），明白怎么防守。", kws: ["XSS漏洞原理与实战", "CSRF跨站请求伪造 教程", "越权漏洞 鉴权安全 渗透测试"] }
          ],
          univ: [
            { id: "c3-u1", level: "lab", label: "远期拔高 Lab", prereq: "前置：懂基本编程、HTTP 与简单命令行后再挑战。", title: "UC Berkeley CS161（Computer Security）", desc: "世界顶尖安全入门课，从密码学到 Web 攻防全套规整讲义与实验。", links: [{ label: "CS161 Fall 2026 ↗", href: "https://fa26.cs161.org/" }] }
          ],
          quizBasic: [
            { id: "c3-qb1", q: "1. 如果小偷捡到了你的 JWT 通行条，他能不能直接看懂里面写了什么？能不能把过期时间偷偷改大？", hint: "能看懂（Base64Url 只是打包编码不是加密）；但改一个字防伪签名就对不上，票务服务直接拒收（401）。" },
            { id: "c3-qb2", q: "2. 为什么 MY_IPC 手机控制网页连上同一个 Wi-Fi 后，一定要加密码登录？", hint: "否则同一个 Wi-Fi 下任何同事或访客手机打开地址，都能直接点开闸门！" }
          ],
          quizAdv: [
            { id: "c3-qa1", q: "1. 为什么 MY_IPC 局域网用 HTTP（不是 HTTPS）时，如果强行给 Cookie 加了 `Secure` 属性会反复掉回登录框？", hint: "浏览器死规定：贴了 Secure 标签的手环只肯在加密的 HTTPS 下带出门，普通 HTTP 下死活不发送。" },
            { id: "c3-qa2", q: "2. 为什么加了严格 CSP（`style-src 'self'`）后，HTML 里直接写 `style=\"color:red\"` 会被浏览器拦掉？", hint: "为了防坏人往页面里塞行内代码搞破坏，规定所有样式必须老老实实写在自己网站的独立 CSS 文件里。" }
          ],
          projects: [
            { tier: "基础级 · 15 分钟", cls: "", badge: "b-green", title: "用 Python 亲手“拆开”一串 JWT", goal: "把一串 eyJ...eyJ...sig 按点切开，用 base64 解出里面明文 JSON。", checks: [["c3-p1a", "成功打印出 Header 和 Payload 原文"], ["c3-p1b", "明白为什么绝不能往 Payload 塞密码"]] },
            { tier: "中等级 · 1 天", cls: "mid", badge: "b-blue", title: "模拟“过期前自动续期”缓存器", goal: "调用本地模拟发证接口，1 小时内只换 1 次票、快过期前自动续新。", checks: [["c3-p2a", "连续调 10 次业务接口，/token 只被访问 1 次"], ["c3-p2b", "模拟收到 401 自动重新换票一次"]] },
            { tier: "提高级 · 3 天", cls: "high", badge: "b-violet", title: "给简易控制网页加上登录与锁定", goal: "实现输入密码登录、HttpOnly Cookie、退出注销和连错 5 次锁定。", checks: [["c3-p3a", "不登录直接调开门接口必须返回 401"], ["c3-p3b", "浏览器控制台 CSP 零报错"]] }
          ]
        },

        /* ==================== 第 04 章：网络协议 ==================== */
        {
          id: "ch4", short: "04 网络协议", title: "第 04 章 · 网络协议（跨网线 / Wi-Fi 的通信规则）", badge: "L2 理论全景", color: "#1d4ed8",
          subtitle: "用“小区地址 + 门牌号 + 分层套娃 + 水管流水”彻底搞懂 IP、子网掩码、端口、TCP vs UDP、三次握手与心跳保活",
          analogy: "<strong>IP 地址</strong> = 小区楼号（找到那台机器，如 <code>192.168.10.86</code>）；<strong>端口 Port</strong> = 房间号（找对门口的程序，<code>18002</code> 是闸机控制员、<code>8080</code> 是网页管理员）；<strong>TCP</strong> 像一根水管，水是连着流的，所以要自己定“哪一段算一句话”。",
          conceptText: [
            "<strong>IP + 子网掩码 + 网关</strong>：<code>192.168.10.86/24</code> 的意思就是前 3 段（<code>192.168.10</code>）是同一小区；找小区外的地址必须交给门卫（默认网关 <code>192.168.10.1</code>）。",
            "<strong>TCP vs UDP</strong>：<strong>TCP</strong> 先“三次握手”打招呼确认连通，保证不丢不乱（适合开门指令、HTTP）；<strong>UDP</strong> 像扔飞镖喊一嗓子不管收到没（适合广播发现）。",
            "<strong>为什么 TCP 会“粘包 / 半包”？</strong>：水管不会帮你在两句话之间插隔板！所以串口加 <code>7E...7A</code> 当信封，HTTP 用空行和长度当信封。",
            "<strong>心跳（HEART_BEAT）</strong>：就像每隔 30 秒发个“在吗”，对方不回就知道它拔网线或卡死了。"
          ],
          conceptTable: {
            head: ["协议 / 名词", "生活类比", "你项目里的真实例子"],
            rows: [
              ["IP + /24 子网", "小区栋号和同片范围", "10.86 和你电脑同属 192.168.10.x"],
              ["Port（端口）", "楼里哪个房间", "22 SSH / 8080 网页 / 18002 控制闸门"],
              ["三次握手 / 四次挥手", "打电话“喂听得到吗”确认", "建立与断开 TCP 长连接的过程"],
              ["TCP vs UDP", "挂号信 vs 操场喊话", "控门走 TCP；局域网广播发现常用 UDP"],
              ["HEART_BEAT", "定时发“在吗”报平安", "控制台 10.85 持续给 10.86 发心跳"]
            ]
          },
          svgCaption: "图 4-1：找对 IP（哪台机）+ 找对端口（哪个程序）+ 自己加信封边界（防粘包）。",
          svg: `<svg viewBox="0 0 880 128" xmlns="http://www.w3.org/2000/svg">
            <rect x="18" y="20" width="190" height="86" rx="7" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
            <text x="113" y="46" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1d4ed8">你的电脑 / 手机</text>
            <text x="113" y="68" text-anchor="middle" font-size="10.2" font-family="Consolas,monospace" fill="#475569">192.168.10.115</text>
            <text x="113" y="88" text-anchor="middle" font-size="9.8" fill="#64748b">往水管里塞两封信</text>

            <rect x="256" y="34" width="290" height="58" rx="28" fill="#fffbeb" stroke="#d97706" stroke-width="1.8"/>
            <text x="401" y="54" text-anchor="middle" font-size="10.2" font-weight="700" fill="#b45309">TCP 水管（没有天然分隔）</text>
            <rect x="282" y="62" width="110" height="20" rx="4" fill="#eef7f3" stroke="#2b7a62"/><text x="337" y="75" text-anchor="middle" font-size="9.2" font-family="Consolas,monospace" fill="#1b664f">[7E ... 7A]</text>
            <rect x="396" y="62" width="124" height="20" rx="4" fill="#dbeafe" stroke="#2563eb"/><text x="458" y="75" text-anchor="middle" font-size="9.2" font-family="Consolas,monospace" fill="#1d4ed8">[7E ... 半封]</text>

            <rect x="594" y="16" width="268" height="96" rx="7" fill="#eef7f3" stroke="#2b7a62" stroke-width="1.8"/>
            <text x="728" y="38" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1b664f">192.168.10.86（一栋楼 3 个门）</text>
            <text x="614" y="60" font-size="10.2" font-family="Consolas,monospace" fill="#334155">:22    → 远程管理员 SSH</text>
            <text x="614" y="78" font-size="10.2" font-family="Consolas,monospace" fill="#334155">:8080  → 网页后台</text>
            <text x="614" y="96" font-size="10.2" font-family="Consolas,monospace" fill="#1b664f">:18002 → GateAgent 控制闸门</text>
          </svg>`,
          articles: [
            { id: "c4-a1", level: "zero", label: "零基础必读", title: "小林coding《图解网络》", desc: "画满插图非常“说人话”！先看 TCP 三次握手、四次挥手、IP 分层与“字节流粘包”。", links: [{ label: "xiaolincoding.com/network ↗", href: "https://xiaolincoding.com/network/" }] },
            { id: "c4-a2", level: "mid", label: "结合项目", title: "本地：eGate 协议笔记（最小 Socket 示例见 05 章）", desc: "对照看真实的 JSON 报文与本项目通信分层；最小开服与心跳代码已回收至本手册 05 Socket/TCP。", links: [{ label: "eGate 协议笔记 ↗", href: "../eGate业务与技术资料库笔记.html", local: true }] }
          ],
          bili: [
            { id: "c4-b1", level: "zero", label: "推荐先看", title: "湖科大教书匠《计算机网络微课堂》（动画超直观）", desc: "0 基础只看：IP 与子网掩码、TCP/UDP、HTTP 三大块；复杂公式先跳过。", kws: ["湖科大教书匠 计算机网络微课堂", "韩立刚 计算机网络"] }
          ],
          univ: [
            { id: "c4-u1", level: "lab", label: "远期拔高 Lab", prereq: "前置：会写 C++ 或较熟练编程、读完《图解网络》TCP 篇。", title: "Stanford CS144（Introduction to Computer Networking）", desc: "从零手写 TCP 字节流重组与收发栈，做完后对所有网络通信问题彻底通透。", links: [{ label: "课程官网 ↗", href: "https://cs144.github.io/" }, { label: "GitHub Labs ↗", href: "https://github.com/cs144" }] }
          ],
          quizBasic: [
            { id: "c4-qb1", q: "1. 在 `192.168.10.86:18002` 中，冒号左边和右边分别代表什么？为什么同机能同时开 8080 和 18002？", hint: "左边 IP 找机器，右边端口找机器上的具体程序；不同程序占不同端口就能和平共存。" },
            { id: "c4-qb2", q: "2. 为什么远程开门指令要走 TCP 而不是 UDP？", hint: "TCP 确认连接并保证消息可靠按顺序到达；UDP 发出去丢了也不知道。" }
          ],
          quizAdv: [
            { id: "c4-qa1", q: "1. 既然 TCP 保证不丢不乱，为什么 10.85 控制台和 10.86 闸机还要隔一会儿发 HEART_BEAT 心跳？", hint: "网线突然拔掉或断电时对方发不出“告别包”，不发心跳就会永远傻以为它还在线。" },
            { id: "c4-qa2", q: "2. 为什么 10.86 同时有 `192.168.1.170` 和 `192.168.10.86` 两个 IP，默认路由却走 `192.168.10.1`？", hint: "一块网卡可绑两个网段地址；连 `1.x` 局域网直走二层交换，去外部网段才交给默认网关 `10.1`。" }
          ],
          projects: [
            { tier: "基础级 · 15 分钟", cls: "", badge: "b-green", title: "在终端摸清本机与 10.86 的网络名片", goal: "用 `ipconfig`、`arp -a`、`Test-NetConnection` 亲眼看到 IP、MAC 和端口通断。", checks: [["c4-p1a", "查出自己电脑的 IPv4、子网掩码与默认网关"], ["c4-p1b", "测通 192.168.10.86 的 8080 与 18002（注意别碰 10.94:17001）"]] },
            { tier: "中等级 · 半天", cls: "mid", badge: "b-blue", title: "画出“控制台 → 闸机 → 门控板”链路表", goal: "分清每一段用的是 TCP、HTTP 还是串口，以及各自的端口号/波特率。", checks: [["c4-p2a", "写清 10.85→10.86:18002 与 ttyS2:9600 两段协议"], ["c4-p2b", "标出“哪一段断了会报什么错”"]] },
            { tier: "提高级 · 2 天", cls: "high", badge: "b-violet", title: "用 Wireshark 抓一次 HTTP / TCP 三次握手", goal: "过滤本机测试端口，亲眼看到 SYN → SYN-ACK → ACK 三个包和 FIN 挥手。", checks: [["c4-p3a", "截/记下 1 次完整三次握手的 3 个包"], ["c4-p3b", "说明为什么一个 TCP 流里可能出现多个数据包"]] }
          ]
        },

        /* ==================== 第 05 章：Socket 编程（TCP） ==================== */
        {
          id: "ch5", short: "05 Socket/TCP", title: "第 05 章 · Socket 编程（TCP 收发与抗粘包）", badge: "L3 编程实战", color: "#0284c7",
          subtitle: "真正动手写代码建起 TCP 水管！彻底搞懂 socket / bind / listen / accept / connect、超时、重连与粘包拆包循环",
          analogy: "<strong>Socket 编程</strong>就像<strong>装两部电话</strong>：服务端先买电话机（<code>socket</code>）→ 办号码（<code>bind</code>）→ 插上线等响铃（<code>listen</code>）→ 接听（<code>accept</code>）；客户端直接拨号（<code>connect</code>）；接通后双方才能不停 <code>send / recv</code> 说话，挂断叫 <code>close</code>。",
          conceptText: [
            "<strong>TCP 里只有“字节流”，没有“一条消息”</strong>：哪怕你一次 <code>send(b'7E..7A')</code> 发了 8 字节，对方调用 <code>recv(1024)</code> 也可能只先拿到 3 字节（半包），或一下拿到 16 字节（两帧粘一起）。",
            "<strong>正确读法 = 缓冲区 + 循环拆包</strong>：把每次 <code>recv()</code> 拿到的碎片全塞进 <code>bytearray()</code> 蓄水池，凑够完整一帧（比如从 <code>0x7E</code> 到 <code>0x7A</code>）才切出来处理。",
            "<strong>永远记得加 3 层保护</strong>：① <code>settimeout()</code> 防卡死；② <code>SO_REUSEADDR</code> 防重启时报端口占用；③ 客户端断线后等待 1s→2s→4s 再重连（别每秒疯连把板子打挂）。",
            "<strong>实机红线提醒</strong>：像 <code>192.168.10.94:17001</code> 这种<strong>单连接雷达口</strong>，写练习脚本绝对别连上去，只在 <code>127.0.0.1</code> 本机假服务上练！"
          ],
          conceptTable: {
            head: ["Socket 函数", "打电话动作", "常见新手报错与解法"],
            rows: [
              ["bind((ip, port))", "给座机绑定门牌号", "Address already in use → 换端口或设 SO_REUSEADDR"],
              ["listen() / accept()", "等铃响并拿起听筒", "accept() 会阻塞等待，并返回一个专门跟该客人聊的新 socket"],
              ["connect((ip, port))", "拨对方号码", "Connection refused → 对方服务没启动或端口填错"],
              ["send() / sendall()", "对着听筒说话", "send() 可能只发出一半；用 sendall() 才保证发完"],
              ["recv(n)", "听对方说一段话", "返回空字节 b'' 说明对方正常挂断了电话！"],
              ["settimeout(3.0)", "等 3 秒没动静先挂", "防止网络卡死时程序永远僵在 recv() 里"]
            ]
          },
          extraHtml: `
            <div class="code-wrap" data-code-tabs>
              <div class="code-head">
                <div class="code-head-left"><span>抗粘包拆帧与连接对照（Python / Go / C，浏览器无原生 TCP 跳过 TS）</span><div class="lang-tabs"><button type="button" class="lang-tab active" data-lang="py">Python</button><button type="button" class="lang-tab" data-lang="go">Go</button><button type="button" class="lang-tab" data-lang="c">C (Linux)</button></div></div>
                <button type="button" class="copy-kw" data-copy-active>复制当前代码</button>
              </div>
              <pre class="code-box active" data-lang="py" id="ch05PyCode"><code>import socket

def extract_frames(buf: bytearray) -&gt; list[bytes]:
    frames = []
    while True:
        start = buf.find(0x7E)
        if start &lt; 0:
            buf.clear()
            break
        if start &gt; 0:
            del buf[:start]                  # 丢弃帧头前的垃圾字节
        end = buf.find(0x7A, 1)
        if end &lt; 0:
            break                            # 半包：留着下次 recv() 再拼
        frames.append(bytes(buf[:end + 1]))
        del buf[:end + 1]
    return frames

# 本机模拟碎片流测试（免启动真实服务端）
pool = bytearray()
for chunk in [b"\\xff\\x7e\\x04", b"\\x21\\x01\\x30", b"\\x14\\x04\\x7a\\x7e\\x04\\x21\\x01\\x30\\x14\\x04\\x7a"]:
    pool.extend(chunk)
    for f in extract_frames(pool):
        print("FRAME:", f.hex(" "))

# 实际连接 127.0.0.1:18003 示例（请勿连单连接雷达口 10.94:17001）
# with socket.create_connection(("127.0.0.1", 18003), timeout=3.0) as sock:
#     sock.sendall(bytes.fromhex("7E 04 21 01 30 14 04 7A"))
#     chunk = sock.recv(1024)
#     if not chunk:
#         print("对端已断开")
_ = socket</code></pre>
              <pre class="code-box" data-lang="go" id="ch05GoCode"><code>package main

import (
	"bytes"
	"fmt"
	"net"
)

func extractFrames(buf *[]byte) [][]byte {
	var frames [][]byte
	for {
		start := bytes.IndexByte(*buf, 0x7E)
		if start &lt; 0 {
			*buf = (*buf)[:0]
			break
		}
		if start &gt; 0 {
			*buf = (*buf)[start:]
		}
		end := bytes.IndexByte((*buf)[1:], 0x7A)
		if end &lt; 0 {
			break // 半包，等待下次 Read()
		}
		end += 1
		frame := append([]byte(nil), (*buf)[:end+1]...)
		frames = append(frames, frame)
		*buf = (*buf)[end+1:]
	}
	return frames
}

func main() {
	var pool []byte
	for _, chunk := range [][]byte{
		{0xFF, 0x7E, 0x04},
		{0x21, 0x01, 0x30},
		{0x14, 0x04, 0x7A},
	} {
		pool = append(pool, chunk...)
		for _, f := range extractFrames(&amp;pool) {
			fmt.Printf("FRAME: % x\\n", f)
		}
	}
	_ = net.DialTimeout // 实连时用 net.DialTimeout("tcp", "127.0.0.1:18003", 3*time.Second)
}</code></pre>
              <pre class="code-box" data-lang="c" id="ch05CCode"><code>/* Linux / RK3566 端 TCP 连接骨架（编译: gcc tcp_demo.c -o tcp_demo） */
#include &lt;arpa/inet.h&gt;
#include &lt;stdint.h&gt;
#include &lt;stdio.h&gt;
#include &lt;string.h&gt;
#include &lt;sys/socket.h&gt;
#include &lt;unistd.h&gt;

int main(void) {
    int fd = socket(AF_INET, SOCK_STREAM, 0);
    struct sockaddr_in addr = {0};
    addr.sin_family = AF_INET;
    addr.sin_port = htons(18003);              /* 本地假服务，勿连 10.94:17001 */
    inet_pton(AF_INET, "127.0.0.1", &amp;addr.sin_addr);

    if (connect(fd, (struct sockaddr *)&amp;addr, sizeof(addr)) != 0) {
        perror("connect");
        close(fd);
        return 1;
    }
    uint8_t frame[] = {0x7E, 0x04, 0x21, 0x01, 0x30, 0x14, 0x04, 0x7A};
    send(fd, frame, sizeof(frame), 0);

    uint8_t buf[256];
    ssize_t n = recv(fd, buf, sizeof(buf), 0); /* 实际需循环拼缓冲防半包/粘包 */
    if (n == 0) printf("对端已断开\\n");
    close(fd);
    return 0;
}</code></pre>
            </div>`,
          svgCaption: "图 5-1：TCP Socket 服务端 ↔ 客户端从拨号、接通、抗粘包收发到挂断的完整生命周期。",
          svg: `<svg viewBox="0 0 880 184" xmlns="http://www.w3.org/2000/svg">
            <defs><marker id="ar5" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#0284c7"/></marker></defs>
            <rect x="44" y="12" width="210" height="32" rx="6" fill="#eef7f3" stroke="#2b7a62" stroke-width="1.5"/>
            <text x="149" y="32" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1b664f">服务端 Server (:18003)</text>
            <rect x="626" y="12" width="210" height="32" rx="6" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
            <text x="731" y="32" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1d4ed8">客户端 Client (MY_IPC)</text>
            <line x1="149" y1="44" x2="149" y2="174" stroke="#94a3b8" stroke-dasharray="4 3"/>
            <line x1="731" y1="44" x2="731" y2="174" stroke="#94a3b8" stroke-dasharray="4 3"/>

            <rect x="42" y="54" width="214" height="24" rx="4" fill="#f8fafc" stroke="#cbd5e1"/>
            <text x="149" y="70" text-anchor="middle" font-size="9.6" font-family="Consolas,monospace" fill="#334155">socket → bind → listen → accept</text>

            <line x1="731" y1="90" x2="152" y2="90" stroke="#0284c7" stroke-width="1.7" marker-end="url(#ar5)"/>
            <text x="440" y="84" text-anchor="middle" font-size="10" font-weight="700" font-family="Consolas,monospace" fill="#0369a1">connect() 拨号（底层自动完成三次握手）</text>

            <line x1="731" y1="120" x2="152" y2="120" stroke="#1d4ed8" stroke-width="1.7" marker-end="url(#ar5)"/>
            <text x="440" y="114" text-anchor="middle" font-size="10" font-family="Consolas,monospace" fill="#1e3a8a">sendall(帧1) + sendall(帧2) → 服务端 bytearray 蓄水拆包</text>

            <line x1="149" y1="148" x2="728" y2="148" stroke="#1b664f" stroke-width="1.7" marker-end="url(#ar5)"/>
            <text x="440" y="142" text-anchor="middle" font-size="10" font-family="Consolas,monospace" fill="#1b664f">sendall(应答帧) → 客户端收齐校验后再显示结果</text>

            <text x="440" y="172" text-anchor="middle" font-size="9.6" fill="#64748b">通话结束调用 close()；若 recv() 返回 b'' 说明对面已断开，客户端按退避等待后重连</text>
          </svg>
          <details id="ch5RecycledExamples" style="margin-top:14px;border:1px solid #cbd5e1;border-radius:8px;background:#ffffff;overflow:hidden;">
            <summary style="padding:10px 14px;cursor:pointer;font-weight:700;font-size:13px;color:#0f172a;background:#f8fafc;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;">
              <span>📎 附录 · 最小开服 / 最小心跳（回收自原《网络编程基础》）与最小 WebSocket（新补）</span>
              <span style="font-size:11.5px;font-weight:600;color:#1b664f;">展开查看 ▾</span>
            </summary>
            <div style="padding:12px 14px;">
              <p style="margin:0 0 8px;font-size:12.6px;color:#475569;">以下前两组代码逐字回收自已归档移除的《网络编程基础.html》（本机 <code>127.0.0.1:18003</code> 练习）；第三组 <strong>WebSocket 为新补最小示例</strong>（原文件不含 WebSocket 内容）。</p>

              <div class="code-wrap" data-code-tabs>
                <div class="code-head">
                  <div class="code-head-left">
                    <span>① 最小开服 · Echo 回显（回收自原文件）</span>
                    <div class="lang-tabs">
                      <button type="button" class="lang-tab active" data-lang="srv">echo_server.py</button>
                      <button type="button" class="lang-tab" data-lang="cli">echo_client.py</button>
                    </div>
                  </div>
                  <button type="button" class="copy-kw" data-copy-active>复制当前代码</button>
                </div>
                <pre class="code-box active" data-lang="srv" id="ch05EchoSrvCode"><code>import socket

ADDRESS = ("127.0.0.1", 18003)

with socket.create_server(ADDRESS) as server:
    print("等待客户端连接", flush=True)
    conn, address = server.accept()
    with conn:
        print("客户端已连接", address)
        while True:
            chunk = conn.recv(4096)
            if not chunk:
                break
            conn.sendall(chunk)</code></pre>
                <pre class="code-box" data-lang="cli" id="ch05EchoCliCode"><code>import socket

ADDRESS = ("127.0.0.1", 18003)

with socket.create_connection(ADDRESS, timeout=3) as conn:
    conn.sendall("你好，闸机".encode("utf-8"))
    conn.shutdown(socket.SHUT_WR)

    chunks = []
    while True:
        chunk = conn.recv(4096)
        if not chunk:
            break
        chunks.append(chunk)

print(b"".join(chunks).decode("utf-8"))</code></pre>
              </div>
              <div class="callout" style="margin-top:4px;">先运行 <code>python echo_server.py</code>，再另开终端运行 <code>python echo_client.py</code>，客户端应打印 <code>你好，闸机</code>。</div>

              <div class="code-wrap" data-code-tabs style="margin-top:12px;">
                <div class="code-head">
                  <div class="code-head-left">
                    <span>② 最小心跳 · HEART_BEAT + 换行分包（回收自原文件）</span>
                    <div class="lang-tabs">
                      <button type="button" class="lang-tab active" data-lang="srv">heartbeat_server.py</button>
                      <button type="button" class="lang-tab" data-lang="cli">heartbeat_client.py</button>
                    </div>
                  </div>
                  <button type="button" class="copy-kw" data-copy-active>复制当前代码</button>
                </div>
                <pre class="code-box active" data-lang="srv" id="ch05HbSrvCode"><code>import json
import socket

ADDRESS = ("127.0.0.1", 18003)
MAX_FRAME = 4096

with socket.create_server(ADDRESS) as server:
    print("等待 IPC 连接", flush=True)
    conn, _ = server.accept()
    with conn, conn.makefile("rb") as stream:
        conn.settimeout(3)
        raw = stream.readline(MAX_FRAME + 1)
        if len(raw) &gt; MAX_FRAME or not raw.endswith(b"\\n"):
            raise ValueError("请求过长或缺少换行")

        request = json.loads(raw.decode("utf-8"))
        if request.get("cmd") != "HEART_BEAT":
            raise ValueError("需要一条 HEART_BEAT 请求")

        reply = {
            "cmd": "HEART_BEAT",
            "billno": request["billno"],
            "source": 33,
            "target": 1,
            "code": 200,
            "data": {},
        }
        conn.sendall((json.dumps(reply) + "\\n").encode("utf-8"))</code></pre>
                <pre class="code-box" data-lang="cli" id="ch05HbCliCode"><code>import json
import socket

ADDRESS = ("127.0.0.1", 18003)
MAX_FRAME = 4096
request = {
    "cmd": "HEART_BEAT",
    "billno": "demo-001",
    "source": 1,
    "target": 33,
    "data": {},
}

try:
    with socket.create_connection(ADDRESS, timeout=3) as conn:
        conn.sendall((json.dumps(request) + "\\n").encode("utf-8"))
        with conn.makefile("rb") as stream:
            raw = stream.readline(MAX_FRAME + 1)
        if len(raw) &gt; MAX_FRAME or not raw.endswith(b"\\n"):
            raise ValueError("应答过长或缺少换行")
        reply = json.loads(raw.decode("utf-8"))
        if reply.get("billno") != request["billno"]:
            raise ValueError("应答流水号不匹配")
        print(reply["cmd"], reply["code"], reply["billno"])
except ConnectionRefusedError:
    print("连接被拒绝，请先启动服务端")
except TimeoutError:
    print("等待应答超时")</code></pre>
              </div>
              <div class="callout" style="margin-top:4px;">先运行 <code>python heartbeat_server.py</code>，再运行 <code>python heartbeat_client.py</code>，客户端应打印 <code>HEART_BEAT 200 demo-001</code>（仅作练习约定；对接真实 eGate 时沿用连续 JSON 分包规则）。</div>

              <div class="code-wrap" data-code-tabs style="margin-top:12px;">
                <div class="code-head">
                  <div class="code-head-left">
                    <span>③ 最小 WebSocket（新补示例，原文件无此段）</span>
                    <div class="lang-tabs">
                      <button type="button" class="lang-tab active" data-lang="py">Python (websockets)</button>
                      <button type="button" class="lang-tab" data-lang="ts">TS / 浏览器原生</button>
                    </div>
                  </div>
                  <button type="button" class="copy-kw" data-copy-active>复制当前代码</button>
                </div>
                <pre class="code-box active" data-lang="py" id="ch05WsPyCode"><code># 需先安装依赖：pip install websockets  (websockets &gt;= 13)
import asyncio
import json
from websockets.asyncio.server import serve


async def handler(ws):
    async for raw in ws:
        msg = json.loads(raw)
        if msg.get("cmd") == "HEART_BEAT":
            reply = {"cmd": "HEART_BEAT", "billno": msg.get("billno"), "code": 200}
            await ws.send(json.dumps(reply))
        else:
            await ws.send(json.dumps({"echo": msg, "code": 200}))


async def main():
    async with serve(handler, "127.0.0.1", 18004):
        print("WebSocket listening on ws://127.0.0.1:18004")
        await asyncio.Future()  # 持续运行


if __name__ == "__main__":
    asyncio.run(main())</code></pre>
                <pre class="code-box" data-lang="ts" id="ch05WsTsCode"><code>// 浏览器或支持原生 WebSocket 的 TS/Node 22+ 环境（无需第三方包）
const ws = new WebSocket("ws://127.0.0.1:18004");

ws.addEventListener("open", () =&gt; {
  ws.send(JSON.stringify({ cmd: "HEART_BEAT", billno: "ws-001" }));
});

ws.addEventListener("message", (event: MessageEvent&lt;string&gt;) =&gt; {
  console.log("收到:", event.data);
  ws.close();
});

ws.addEventListener("error", (err) =&gt; {
  console.error("连接异常:", err);
});

ws.addEventListener("close", (event) =&gt; {
  console.log("已断开:", event.code, event.reason);
});</code></pre>
              </div>
              <div class="callout warn" style="margin-top:4px;"><strong>来源说明：</strong>原《网络编程基础.html》中不含 WebSocket 示例，此处为新补的最小教学示例（<code>ws://127.0.0.1:18004</code>）。Python 端依赖 <code>websockets</code>（本机 <code>16.1.1</code>）；TS/浏览器端使用原生 <code>WebSocket</code>（<code>node v24.19.0</code> 与 Python 联跑通过，回执 <code>code: 200</code>）。</div>
            </div>
          </details>`,
          articles: [
            { id: "c5-a1", level: "zero", label: "官方中文指南", title: "Python 官方《套接字编程指南 HOWTO》+ `socket` 模块文档", desc: "权威且简短，把为什么要用循环收发讲得非常透彻。", links: [{ label: "HOWTO 中文指南 ↗", href: "https://docs.python.org/zh-cn/3/howto/sockets.html" }, { label: "socket 模块文档 ↗", href: "https://docs.python.org/zh-cn/3/library/socket.html" }] },
            { id: "c5-a2", level: "mid", label: "全球经典免费书", title: "Beej's Guide to Network Programming", desc: "幽默风趣的 Socket 圣经（英文原版免费在线读，想写 Go/C/Python 网络程序都受用）。", links: [{ label: "beej.us/guide/bgnet ↗", href: "https://beej.us/guide/bgnet/" }] }
          ],
          bili: [
            { id: "c5-b1", level: "zero", label: "强烈推荐", title: "Python Socket 网络编程（TCP 客户端/服务端 + 粘包解决）", desc: "跟着敲一遍 Echo 回显程序，再去敲项目里的 TCP 控闸代码就豁然开朗。", kws: ["Python socket编程 TCP 粘包", "Go语言 net TCP socket 实战"] }
          ],
          univ: [
            { id: "c5-u1", level: "lab", label: "远期拔高 Lab", prereq: "前置：熟练编程、懂 TCP 基础概念后挑战。", title: "Stanford CS144（从零实现 TCP 协议栈）", desc: "Socket 底层到底在干嘛？亲手实现一遍再也没黑盒。", links: [{ label: "cs144.github.io ↗", href: "https://cs144.github.io/" }] },
            { id: "c5-u2", level: "lab", label: "远期拔高 Lab", prereq: "前置：熟悉 C 语言 Socket API。", title: "CMU 15-213 · Proxy Lab", desc: "从原始 Socket 手工解析请求行、管理并发连接。", links: [{ label: "CSAPP 3e Labs ↗", href: "http://csapp.cs.cmu.edu/3e/labs.html" }] }
          ],
          quizBasic: [
            { id: "c5-qb1", q: "1. 我调用一次 `sock.sendall(b'A' * 100)`，对面只调用一次 `sock.recv(1024)`，一定能一次拿到完整 100 字节吗？", hint: "不一定！TCP 是字节流，操作系统随时可能先给你 40 字节、下次再给 60 字节，必须写循环缓冲。" },
            { id: "c5-qb2", q: "2. 写循环读数据时，怎么判断对方“正常把电话挂了”？", hint: "`recv()` 返回空字节串 `b''`（长度 0）时，说明对面已经关闭连接（不是超时）。" }
          ],
          quizAdv: [
            { id: "c5-qa1", q: "1. 重启 TCP 服务端时常报 `Address already in use`，一般是什么原因？怎么安全消除？", hint: "旧连接还处于 TIME_WAIT 冷却期；在 `bind()` 前加 `setsockopt(SOL_SOCKET, SO_REUSEADDR, 1)`。" },
            { id: "c5-qa2", q: "2. 为什么客户端连不上 `192.168.10.86:18002` 时，要写“1s→2s→4s→封顶 30s 退避重连”，而不是 `while True` 疯狂重连？", hint: "疯狂重连会吃满 CPU、刷爆日志，还会给刚重启的嵌入式板子造成连接风暴。" }
          ],
          projects: [
            { tier: "基础级 · 20 分钟", cls: "", badge: "b-green", title: "Python 20 行本机回显聊天", goal: "服务端监听 `127.0.0.1:9999`，客户端连上去发“你好”，服务端回“收到：你好”。", checks: [["c5-p1a", "成功互通并打印对方 IP 与临时端口"], ["c5-p1b", "主动关掉客户端后服务端不报错崩溃"]] },
            { tier: "中等级 · 半天", cls: "mid", badge: "b-blue", title: "故意切碎发送的 TCP 拆包器", goal: "把 `7E 04 21 01 30 14 04 7A` 故意每次只发 2 字节、再连发 2 帧，服务端仍能准确拆出 2 条完整帧。", checks: [["c5-p2a", "用 `bytearray` 缓冲 + 帧头尾拆包通过"], ["c5-p2b", "故意塞入垃圾前缀字节也能跳过并找到下一帧"]] },
            { tier: "提高级 · 2~3 天", cls: "high", badge: "b-violet", title: "模拟 18003 假闸机 TCP 长连接服务", goal: "支持 JSON 心跳（10 秒没心跳判离线）、开门命令回执与客户端退避重连。", checks: [["c5-p3a", "拔掉/kill 客户端 10 秒后服务端准确打印“离线”"], ["c5-p3b", "重新启动服务端后客户端能自动重连恢复"]] }
          ]
        },

        /* ==================== 第 06 章：pythonjson和比特类型 ==================== */
        {
          id: "ch6", short: "06 pythonjson和比特类型", title: "第 06 章 · pythonjson和比特类型（JSON 与 bytes/bytearray）", badge: "L3 数据类型", color: "#0d9488",
          subtitle: "写网络/串口前必须吃透的 Python 数据底座：dict ↔ JSON 文本 ↔ str / bytes / bytearray / 十六进制 / struct",
          analogy: "<strong>dict</strong> 是内存里的活页夹；<strong>JSON（<code>str</code>）</strong> 是复印出来的快递清单（人好读）；<strong><code>bytes</code></strong> 是封死的运输箱（不能改里面）；<strong><code>bytearray</code></strong> 是随时能往里倒碎片的蓄水池（拆包神器）！",
          conceptText: [
            "<strong>JSON 3 个必踩语法坑</strong>：① 键名和字符串只认<strong>双引号</strong> <code>\"\"</code>；② 最后一项后<strong>不能留逗号</strong>；③ <strong>不支持写注释</strong>（<code>//</code> 或 <code>#</code> 都会报错）。",
            "<strong>Python ⇄ JSON 核心 4 函数</strong>：<code>json.dumps(obj, ensure_ascii=False)</code> 转文本（防中文变 <code>\\u95f8</code>）、<code>json.loads(s)</code> 读文本；读写文件用 <code>dump / load</code>。<strong>切记 JSON 返回的是 <code>str</code>，不是字节！</strong>",
            "<strong><code>str</code> vs <code>bytes</code> vs <code>bytearray</code></strong>：<code>str</code> 存字符（给人和 JSON 看），<code>bytes</code> 存 <code>0~255</code> 的只读数字（给网卡和串口发），<code>bytearray</code> 可增删改（用来拼接 TCP/串口碎片包）。",
            "<strong>为什么 <code>\"7E\".encode()</code> 会坑死新手？</strong>：它发出的是两个字符 <code>0x37 0x45</code>；想得到真正的单字节 <code>0x7E</code>（十进制 <code>126</code>），必须写 <code>bytes.fromhex(\"7E\")</code> 或 <code>b\"\\x7e\"</code>！"
          ],
          conceptTable: {
            head: ["数据类型", "能不能改内容", "装的是什么", "在闸机项目里干嘛用"],
            rows: [
              ["dict / list", "能改", "内存里的键值/列表对象", "程序里组装闸机状态与命令"],
              ["JSON (str)", "不能改", "遵守严格双引号规则的文本", "18002 控制口、配置文件 config.json"],
              ["bytes", "不能改", "一串 0~255 的原始字节", "ser.write() / sock.sendall() 直接发出的东西"],
              ["bytearray", "能改", "可随时 .extend() / 切片的字节池", "Socket 与串口接收碎片帧的蓄水池"],
              ["int + 0x / 0b", "数值本身", "十进制 / 十六进制 / 二进制写法", "设备号 0x21(=33)、开关位 0b01111110"]
            ]
          },
          extraHtml: `
            <div class="tbl-title">JSON 速查：6 种数据类型与 Python 对照（一眼防报错）</div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>JSON 类型</th><th>JSON 写法示例</th><th>对应 Python 类型</th><th>新手最容易踩的坑</th></tr></thead>
                <tbody>
                  <tr><td>对象 object</td><td><code>{"door": 1}</code></td><td><code>dict</code></td><td>键名必须用<strong>双引号</strong>，不能写单引号</td></tr>
                  <tr><td>数组 array</td><td><code>[1, 2, "CH-1"]</code></td><td><code>list / tuple</code></td><td>最后一项后面<strong>不能加逗号</strong></td></tr>
                  <tr><td>字符串 string</td><td><code>"闸机1号"</code></td><td><code>str</code></td><td><code>dumps</code> 忘加 <code>ensure_ascii=False</code> 会变 <code>\\u95f8</code></td></tr>
                  <tr><td>数字 number</td><td><code>9600</code> / <code>1.5</code></td><td><code>int / float</code></td><td>不支持 <code>0x21</code>（只能写 <code>33</code> 或字符串 <code>"0x21"</code>）</td></tr>
                  <tr><td>布尔 boolean</td><td><code>true</code> / <code>false</code></td><td><code>True</code> / <code>False</code></td><td>JSON 全小写，Python 首字母大写</td></tr>
                  <tr><td>空值 null</td><td><code>null</code></td><td><code>None</code></td><td>没有 <code>undefined</code>，也不能写 <code>// 注释</code></td></tr>
                </tbody>
              </table>
            </div>
            <div class="code-wrap" data-code-tabs>
              <div class="code-head">
                <div class="code-head-left"><span>JSON 与二进制打包对照（Python / Go / TS，C 无内置 JSON 跳过）</span><div class="lang-tabs"><button type="button" class="lang-tab active" data-lang="py">Python</button><button type="button" class="lang-tab" data-lang="go">Go</button><button type="button" class="lang-tab" data-lang="ts">TS</button></div></div>
                <button type="button" class="copy-kw" data-copy-active>复制当前代码</button>
              </div>
              <pre class="code-box active" data-lang="py" id="jsonBytesCode"><code>import json, struct

# 1) dict &lt;-&gt; JSON 文本 (str)
cfg = {"name": "闸机CH-1", "door": 1, "online": True, "err": None}
txt = json.dumps(cfg, ensure_ascii=False)
back_cfg = json.loads(txt)
print("JSON str:", txt, "-&gt;", type(txt).__name__)

# 2) str &lt;-&gt; bytes (UTF-8) 与不可变 bytes vs 可变 bytearray
raw_json = txt.encode("utf-8")
buf = bytearray(raw_json)
buf.extend(b"\\n")
print("bytes len:", len(raw_json), "bytearray len:", len(buf))

# 3) HEX 文本 &lt;-&gt; 真字节 &lt;-&gt; 整数
hdr = bytes.fromhex("7E 04 21")
print("hdr:", hdr.hex(" "), "first_int:", hdr[0], "bin:", f"{hdr[0]:08b}")

# 4) 整数 &lt;-&gt; 多字节 (struct 大小端)
be = struct.pack("&gt;BH", 0x21, 0x1234)
le = struct.pack("&lt;BH", 0x21, 0x1234)
print("BE:", be.hex(" "), "LE:", le.hex(" "), "unpack:", struct.unpack("&gt;BH", be))
assert back_cfg == cfg</code></pre>
              <pre class="code-box" data-lang="go" id="ch06GoCode"><code>package main

import (
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"fmt"
)

type GateCfg struct {
	Name   string \`json:"name"\`
	Door   int    \`json:"door"\`
	Online bool   \`json:"online"\`
	Err    *string \`json:"err"\`
}

func main() {
	// 1) struct &lt;-&gt; JSON ([]byte)
	cfg := GateCfg{Name: "闸机CH-1", Door: 1, Online: true, Err: nil}
	rawJSON, _ := json.Marshal(cfg)
	var back GateCfg
	_ = json.Unmarshal(rawJSON, &amp;back)
	fmt.Println("JSON:", string(rawJSON), "len:", len(rawJSON))

	// 2) HEX 文本 &lt;-&gt; 真字节
	hdr, _ := hex.DecodeString("7E0421")
	fmt.Printf("hdr: % x first: %d bin: %08b\\n", hdr, hdr[0], hdr[0])

	// 3) 整数 &lt;-&gt; 多字节（大端 / 小端）
	be := make([]byte, 3)
	be[0] = 0x21
	binary.BigEndian.PutUint16(be[1:], 0x1234)
	le := make([]byte, 3)
	le[0] = 0x21
	binary.LittleEndian.PutUint16(le[1:], 0x1234)
	fmt.Printf("BE: % x LE: % x unpack: %d %d\\n", be, le, be[0], binary.BigEndian.Uint16(be[1:]))
}</code></pre>
              <pre class="code-box" data-lang="ts" id="ch06TsCode"><code>interface GateCfg {
  name: string;
  door: number;
  online: boolean;
  err: string | null;
}

// 1) 对象 &lt;-&gt; JSON 字符串
const cfg: GateCfg = { name: "闸机CH-1", door: 1, online: true, err: null };
const txt = JSON.stringify(cfg);
const back: GateCfg = JSON.parse(txt);

// 2) string &lt;-&gt; Uint8Array (UTF-8 字节)
const enc = new TextEncoder();
const dec = new TextDecoder();
const bytes = enc.encode(txt);
console.log("JSON:", back.name, "bytes len:", bytes.length, "back ok:", dec.decode(bytes) === txt);

// 3) 大端 / 小端二进制打包 (DataView)
const buf = new ArrayBuffer(3);
const view = new DataView(buf);
view.setUint8(0, 0x21);
view.setUint16(1, 0x1234, false); // false = 大端 (Big-Endian)
const hex = Array.from(new Uint8Array(buf), b =&gt; b.toString(16).padStart(2, "0")).join(" ");
console.log("BE:", hex, "unpack:", view.getUint8(0), view.getUint16(1, false));</code></pre>
            </div>`,
          svgCaption: "图 6-1：Python 里 dict、JSON(str)、bytes 与 bytearray 的四站转换图（下一章再把 bytes 变成 0/1 波形！）。",
          svg: `<svg viewBox="0 0 880 128" xmlns="http://www.w3.org/2000/svg">
            <defs><marker id="ar6" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5.4" markerHeight="5.4" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#0d9488"/></marker></defs>
            <g font-family="system-ui,sans-serif" font-size="10.4">
              <rect x="16" y="22" width="174" height="82" rx="7" fill="#eef7f3" stroke="#2b7a62" stroke-width="1.5"/>
              <text x="103" y="48" text-anchor="middle" font-weight="800" fill="#1b664f">Python dict / list</text>
              <text x="103" y="69" text-anchor="middle" font-family="Consolas,monospace" font-size="9.4" fill="#334155">{'door': 1, 'ok': True}</text>
              <text x="103" y="89" text-anchor="middle" font-size="9" fill="#64748b">内存活页夹 · 随时读写</text>

              <line x1="190" y1="53" x2="238" y2="53" stroke="#0d9488" stroke-width="1.6" marker-end="url(#ar6)"/>
              <text x="214" y="45" text-anchor="middle" font-size="8.4" fill="#0f766e">dumps</text>
              <line x1="238" y1="73" x2="190" y2="73" stroke="#0d9488" stroke-width="1.6" marker-end="url(#ar6)"/>
              <text x="214" y="87" text-anchor="middle" font-size="8.4" fill="#0f766e">loads</text>

              <rect x="240" y="22" width="180" height="82" rx="7" fill="#f5f3ff" stroke="#7c3aed" stroke-width="1.5"/>
              <text x="330" y="48" text-anchor="middle" font-weight="800" fill="#6d28d9">JSON 文本 (str)</text>
              <text x="330" y="69" text-anchor="middle" font-family="Consolas,monospace" font-size="9.4" fill="#334155">{"door": 1, "ok": true}</text>
              <text x="330" y="89" text-anchor="middle" font-size="9" fill="#64748b">双引号 · 无尾逗号 · 无注释</text>

              <line x1="420" y1="53" x2="468" y2="53" stroke="#0d9488" stroke-width="1.6" marker-end="url(#ar6)"/>
              <text x="444" y="45" text-anchor="middle" font-size="8.4" fill="#0f766e">encode</text>
              <line x1="468" y1="73" x2="420" y2="73" stroke="#0d9488" stroke-width="1.6" marker-end="url(#ar6)"/>
              <text x="444" y="87" text-anchor="middle" font-size="8.4" fill="#0f766e">decode</text>

              <rect x="470" y="22" width="182" height="82" rx="7" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
              <text x="561" y="48" text-anchor="middle" font-weight="800" fill="#1d4ed8">bytes (只读字节)</text>
              <text x="561" y="69" text-anchor="middle" font-family="Consolas,monospace" font-size="9.4" fill="#334155">7b 22 64 ... / 7e 04 21</text>
              <text x="561" y="89" text-anchor="middle" font-size="9" fill="#64748b">fromhex / struct.pack</text>

              <line x1="652" y1="63" x2="684" y2="63" stroke="#0d9488" stroke-width="1.6" marker-end="url(#ar6)"/>

              <rect x="686" y="22" width="178" height="82" rx="7" fill="#fffbeb" stroke="#d97706" stroke-width="1.5"/>
              <text x="775" y="48" text-anchor="middle" font-weight="800" fill="#b45309">bytearray (可变池)</text>
              <text x="775" y="69" text-anchor="middle" font-family="Consolas,monospace" font-size="9.4" fill="#334155">buf.extend(chunk)</text>
              <text x="775" y="89" text-anchor="middle" font-size="9" fill="#64748b">TCP / 串口拆包缓冲</text>
            </g>
          </svg>`,
          articles: [
            { id: "c6-a1", level: "zero", label: "官方中文手册", title: "Python 官方中文《`json` — JSON 编码器与解码器》", desc: "速查 `dumps / loads / dump / load` 和 Python ⇄ JSON 类型对照表。", links: [{ label: "json 中文文档 ↗", href: "https://docs.python.org/zh-cn/3/library/json.html" }] },
            { id: "c6-a2", level: "zero", label: "零基础神文", title: "阮一峰《字符编码笔记：ASCII，Unicode 和 UTF-8》", desc: "搞懂为什么 `.encode('utf-8')` 会把 1 个汉字变成 3 个字节。", links: [{ label: "阅读原文 ↗", href: "https://www.ruanyifeng.com/blog/2007/10/ascii_unicode_and_utf-8.html" }] },
            { id: "c6-a3", level: "mid", label: "二进制必备", title: "Python 官方中文《`struct` — 打包与解包二进制字节》", desc: "学会 `>` 大端、`<` 小端和 `B/H/I`，随时把整数压进 `bytes`。", links: [{ label: "struct 中文文档 ↗", href: "https://docs.python.org/zh-cn/3/library/struct.html" }] }
          ],
          bili: [
            { id: "c6-b1", level: "zero", label: "强烈推荐", title: "Python JSON 解析与 bytes / bytearray 类型入门", desc: "先分清 `str` 与 `bytes` 的界限，再顺手看懂 `struct.pack` 和大小端。", kws: ["JSON 零基础入门 教程", "Python bytes bytearray 区别", "Python struct pack unpack"] }
          ],
          univ: [
            { id: "c6-u1", level: "lab", label: "高校 Lab · 新手友好", prereq: "零基础友好：看 Python 篇和数据类型直觉即可。", title: "Harvard CS50x（Introduction to Computer Science）", desc: "建立字符串、整数、字典与序列化的数据类型直觉。", links: [{ label: "cs50.harvard.edu/x ↗", href: "https://cs50.harvard.edu/x/" }] },
            { id: "c6-u2", level: "lab", label: "远期拔高 Lab", prereq: "前置：会写基本 C 或 Python 后再来挑战。", title: "UC Berkeley CS61C（数据表示篇）", desc: "从计算机内存角度彻底看穿字节、整数与大小端存储。", links: [{ label: "cs61c.org ↗", href: "https://cs61c.org/" }] }
          ],
          quizBasic: [
            { id: "c6-qb1", q: "1. 下面这段 JSON 有哪 3 处语法错误？`{'door': 1, 'ok': True, }`，Python 导出中文时怎么防止变 `\\u95f8`？", hint: "① 单引号改双引号；② `True` 改小写 `true`；③ 删掉末尾逗号；`json.dumps(..., ensure_ascii=False)` 保留中文。" },
            { id: "c6-qb2", q: "2. 在 Python 里 `\"7E\".encode()` 和 `bytes.fromhex(\"7E\")` 各得到几个字节？发摆闸帧头该用哪个？", hint: "前者 2 个字节（`0x37 0x45`，字母 7 和 E），后者 1 个字节（`0x7E`）；发帧头必须用后者。" }
          ],
          quizAdv: [
            { id: "c6-qa1", q: "1. 做 TCP/串口碎包接收缓冲时，为什么推荐 `bytearray` 而不是一直 `buf = buf + chunk` 拼 `bytes`？", hint: "`bytes` 不可变，每次 `+` 都要复制整块新内存；`bytearray` 可变，`.extend()` 原地追加效率高得多。" },
            { id: "c6-qa2", q: "2. 如果想把一串原始二进制字节 `b'\\x7e\\x04\\x21'` 放进 JSON 字段里发给网页，能直接 `json.dumps({'raw': hdr})` 吗？该怎么办？", hint: "不能！JSON 不认 `bytes` 对象（会报 `TypeError`）；先转成 `hdr.hex(' ')`（或 Base64）字符串再放进 JSON。" }
          ],
          projects: [
            { tier: "基础级 · 15 分钟", cls: "", badge: "b-green", title: "跑通上面四步 Python 速通代码", goal: "亲自敲一遍 `json.dumps/loads`、`.encode/.decode`、`fromhex` 和 `struct.pack`。", checks: [["c6-p1a", "验证 `hdr[0]` 打印 `126` 且 `f'{126:08b}'` 是 `01111110`"], ["c6-p1b", "故意在 `json.loads` 传单引号或尾逗号看报错"]] },
            { tier: "中等级 · 半天", cls: "mid", badge: "b-blue", title: "读写 3 台闸机 `gates.json` 配置", goal: "用 `json.dump/load` 把 CH-1/CH3/CH-4 的 IP、端口、在线状态存入文件再读出。", checks: [["c6-p2a", "用记事本打开文件确认中文正常、带缩进 `indent=2`"], ["c6-p2b", "在字段里存一条 `\"7E 04 21\"` 并用 `bytes.fromhex()` 还原"]] },
            { tier: "提高级 · 1 天", cls: "high", badge: "b-violet", title: "对比 JSON 与二进制 `struct` 打包长度", goal: "写两个函数把 `(dev_id=0x21, door=1, count=4660)` 分别打成 JSON 字节和 `>BBH` 二进制字节。", checks: [["c6-p3a", "打印两者字节数（JSON 明显大得多，二进制只需 4 字节）"], ["c6-p3b", "往 `bytearray` 分段塞入后都能完整解包还原"]] }
          ]
        },

        /* ==================== 第 07 章：比特流互转 ==================== */
        {
          id: "ch7", short: "07 比特流互转", title: "第 07 章 · 数据与比特流互转（8N1 编解码完整往返）", badge: "L3 底层真相", color: "#4338ca",
          subtitle: "接住第 06 章的 bytes，彻底打通：字节 Bytes → 比特流 0/1 → 9600 8N1 阶梯波形 → 采样还原 → 位掩码与 BCC 验错",
          analogy: "上一章已经把数据装进了 <strong>bytes 标准小箱子</strong>；这一章就像把箱子拆开排成一队 <strong>0/1 电灯开关（串口还是“最低位先出门”！）</strong>送上电线，对面按格子中间量电平拼回箱子，再用 <code>BCC</code> 验明没摔坏！",
          conceptText: [
            "<strong>为什么 <code>18002</code> 用 JSON 而摆闸主板 <code>ttyS2</code> 用二进制帧 <code>7E..7A</code>？</strong>：网口宽、人好读选 JSON（动辄 <code>41</code> 字节）；<code>9600</code> 串口慢、单片机内存小，选紧凑二进制帧（<code>3~8</code> 字节搞定！）。",
            "<strong>字节 → 比特流（LSB-first）</strong>：1 字节永远是 8 个开关（<code>0x41 = 01000001</code>）；走串口 <code>UART 8N1</code> 时，先发<strong>起始位 <code>0</code></strong>，再按<strong>最低位 b0 先发</strong>送出 <code>1 0 0 0 0 0 1 0</code>，最后补<strong>停止位 <code>1</code></strong>。",
            "<strong>比特流 → 字节 → 数据（逆向还原）</strong>：对面按波特率定时采样，攒满 8 位按反序拼回 <code>0x41</code>，校验 <code>BCC</code> 逐字节异或没错，再用 <code>struct.unpack()</code> 或 <code>.decode('utf-8')</code> 复原。",
            "<strong>位掩码挑开关</strong>：摆闸 <code>3.4.5</code> 常用 1 个整数塞 16 个报警开关，用 <code>(status &gt;&gt; n) &amp; 1</code> 一秒查出第 <code>n</code> 位是不是 <code>1</code>！"
          ],
          conceptTable: {
            head: ["转化环节", "Python 常用工具", "真实例子（双向验算）"],
            rows: [
              ["字节 ↔ 8 位 0/1 串", "f'{x:08b}' / int(bits, 2)", "0x41 ↔ 01000001（MSB）· 线序 10000010"],
              ["UART 8N1 成帧", "'0' + LSB8位 + '1'", "1 字节占 10 格 · 9600 bps ≈ 960 字节/秒"],
              ["数字 ↔ 多字节 (大小端)", "struct.pack('>BH', ...) / unpack", "0x1234 大端=12 34 · 小端=34 12"],
              ["多开关 ↔ 1 个数字", "位运算 & / | / >> / <<", "0x0005 → bit0=1 且 bit2=1（查报警位）"],
              ["防出错校验章 (BCC)", "逐字节异或 ^", "21 ^ 01 ^ 30 ^ 14 = 0x04"]
            ]
          },
          extraHtml: `
            <div class="code-wrap" data-code-tabs>
              <div class="code-head">
                <div class="code-head-left"><span>8N1 比特流往返与 BCC 对照（Python / Go / C，底层固件不常用 TS）</span><div class="lang-tabs"><button type="button" class="lang-tab active" data-lang="py">Python</button><button type="button" class="lang-tab" data-lang="go">Go</button><button type="button" class="lang-tab" data-lang="c">C</button></div></div>
                <button type="button" class="copy-kw" data-copy-active>复制当前代码</button>
              </div>
              <pre class="code-box active" data-lang="py" id="bitCodecCode"><code>import json, struct

def bytes_to_uart_bits(data: bytes) -&gt; str:
    frames = []
    for byte in data:
        data_bits = "".join(str((byte &gt;&gt; i) &amp; 1) for i in range(8))  # LSB-first 低位先发
        frames.append("0" + data_bits + "1")  # 起始位 0 + 8 数据位 + 停止位 1
    return "".join(frames)

def uart_bits_to_bytes(bitstream: str) -&gt; bytes:
    out = bytearray()
    for i in range(0, len(bitstream), 10):
        frame = bitstream[i:i + 10]
        assert frame[0] == "0" and frame[9] == "1", "帧起止位出错!"
        val = sum(int(frame[1 + b]) &lt;&lt; b for b in range(8))  # 按 LSB 权重还原
        out.append(val)
    return bytes(out)

# 路线 A：把第 06 章的 JSON bytes 送上比特流 —— 占 41 字节 (410 位)
msg = {"cmd": "OPEN", "door": 1, "note": "闸"}
json_bytes = json.dumps(msg, ensure_ascii=False).encode("utf-8")
json_bits = bytes_to_uart_bits(json_bytes)
msg_back = json.loads(uart_bits_to_bytes(json_bits).decode("utf-8"))
print("JSON:", len(json_bytes), "bytes -&gt;", len(json_bits), "bits -&gt;", msg_back)

# 路线 B：把二进制 struct bytes 送上比特流 —— 占 3 字节 (30 位)
raw = struct.pack("&gt;BH", 0x21, 0x1234)
dev_id, counter = struct.unpack("&gt;BH", uart_bits_to_bytes(bytes_to_uart_bits(raw)))
print("BIN :", raw.hex(" "), "-&gt;", hex(dev_id), hex(counter))</code></pre>
              <pre class="code-box" data-lang="go" id="ch07GoCode"><code>package main

import (
	"encoding/binary"
	"fmt"
)

func bytesToUARTBits(data []byte) string {
	out := make([]byte, 0, len(data)*10)
	for _, b := range data {
		out = append(out, '0') // 起始位 0
		for i := 0; i &lt; 8; i++ {
			if (b&gt;&gt;i)&amp;1 == 1 {
				out = append(out, '1') // LSB-first 低位先发
			} else {
				out = append(out, '0')
			}
		}
		out = append(out, '1') // 停止位 1
	}
	return string(out)
}

func uartBitsToBytes(bits string) ([]byte, error) {
	if len(bits)%10 != 0 {
		return nil, fmt.Errorf("bit length must be multiple of 10")
	}
	out := make([]byte, 0, len(bits)/10)
	for i := 0; i &lt; len(bits); i += 10 {
		f := bits[i : i+10]
		if f[0] != '0' || f[9] != '1' {
			return nil, fmt.Errorf("frame start/stop error at %d", i)
		}
		var val byte
		for b := 0; b &lt; 8; b++ {
			if f[1+b] == '1' {
				val |= 1 &lt;&lt; b
			}
		}
		out = append(out, val)
	}
	return out, nil
}

func main() {
	raw := []byte{0x21, 0, 0}
	binary.BigEndian.PutUint16(raw[1:], 0x1234)
	bits := bytesToUARTBits(raw)
	back, err := uartBitsToBytes(bits)
	if err != nil {
		panic(err)
	}
	fmt.Printf("BIN: % x -&gt; %d bits -&gt; 0x%x 0x%x\\n", raw, len(bits), back[0], binary.BigEndian.Uint16(back[1:]))
}</code></pre>
              <pre class="code-box" data-lang="c" id="ch07CCode"><code>#include &lt;stdint.h&gt;
#include &lt;stdio.h&gt;

static void bytes_to_uart_bits(const uint8_t *data, size_t n, char *out) {
    size_t pos = 0;
    for (size_t k = 0; k &lt; n; k++) {
        out[pos++] = '0'; /* 起始位 0 */
        for (int i = 0; i &lt; 8; i++) {
            out[pos++] = ((data[k] &gt;&gt; i) &amp; 1) ? '1' : '0'; /* LSB-first 低位先发 */
        }
        out[pos++] = '1'; /* 停止位 1 */
    }
    out[pos] = '\\0';
}

static int uart_bits_to_bytes(const char *bits, size_t n_bytes, uint8_t *out) {
    for (size_t k = 0; k &lt; n_bytes; k++) {
        const char *f = bits + k * 10;
        if (f[0] != '0' || f[9] != '1') return -1;
        uint8_t val = 0;
        for (int b = 0; b &lt; 8; b++) {
            if (f[1 + b] == '1') val |= (uint8_t)(1u &lt;&lt; b);
        }
        out[k] = val;
    }
    return 0;
}

static uint8_t calc_bcc(const uint8_t *data, size_t n) {
    uint8_t bcc = 0;
    for (size_t i = 0; i &lt; n; i++) bcc ^= data[i];
    return bcc;
}

int main(void) {
    uint8_t raw[3] = {0x21, 0x12, 0x34};
    char bits[31];
    uint8_t back[3];
    bytes_to_uart_bits(raw, 3, bits);
    if (uart_bits_to_bytes(bits, 3, back) != 0) return 1;
    uint16_t cnt = (uint16_t)((back[1] &lt;&lt; 8) | back[2]);
    uint8_t cmd[4] = {0x21, 0x01, 0x30, 0x14};
    printf("BIN: %02x %02x %02x -&gt; 0x%x 0x%x BCC=0x%02x\\n",
           raw[0], raw[1], raw[2], back[0], cnt, calc_bcc(cmd, 4));
    return 0;
}</code></pre>
            </div>`,
          svgCaption: "图 7-1：数据（bytes）变成 8N1 比特流再完整变回来的对称流水线。",
          svg: `<svg viewBox="0 0 880 128" xmlns="http://www.w3.org/2000/svg">
            <defs><marker id="ar7" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#4338ca"/></marker></defs>
            <g font-family="system-ui,sans-serif" font-size="10.4">
              <rect x="12" y="24" width="142" height="78" rx="7" fill="#eef7f3" stroke="#2b7a62" stroke-width="1.5"/>
              <text x="83" y="50" text-anchor="middle" font-weight="800" fill="#1b664f">① 业务数据</text>
              <text x="83" y="70" text-anchor="middle" font-family="Consolas,monospace" font-size="9.6" fill="#334155">'A' / 0x1234</text>
              <text x="83" y="88" text-anchor="middle" font-size="9" fill="#64748b">第 06 章对象</text>

              <line x1="154" y1="63" x2="180" y2="63" stroke="#4338ca" stroke-width="1.6" marker-end="url(#ar7)"/>

              <rect x="182" y="24" width="142" height="78" rx="7" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
              <text x="253" y="50" text-anchor="middle" font-weight="800" fill="#1d4ed8">② 字节串 Bytes</text>
              <text x="253" y="70" text-anchor="middle" font-family="Consolas,monospace" font-size="9.6" fill="#334155">41 / 12 34</text>
              <text x="253" y="88" text-anchor="middle" font-size="9" fill="#64748b">encode / struct</text>

              <line x1="324" y1="63" x2="350" y2="63" stroke="#4338ca" stroke-width="1.6" marker-end="url(#ar7)"/>

              <rect x="352" y="24" width="176" height="78" rx="7" fill="#fffbeb" stroke="#d97706" stroke-width="1.6"/>
              <text x="440" y="50" text-anchor="middle" font-weight="800" fill="#b45309">③ 比特流 / 电平波形</text>
              <text x="440" y="70" text-anchor="middle" font-family="Consolas,monospace" font-size="9.6" fill="#334155">0 [10000010] 1</text>
              <text x="440" y="88" text-anchor="middle" font-size="9" fill="#64748b">LSB 低位先发 · 9600 8N1</text>

              <line x1="528" y1="63" x2="554" y2="63" stroke="#4338ca" stroke-width="1.6" marker-end="url(#ar7)"/>

              <rect x="556" y="24" width="142" height="78" rx="7" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
              <text x="627" y="50" text-anchor="middle" font-weight="800" fill="#1d4ed8">④ 拼回 Bytes</text>
              <text x="627" y="70" text-anchor="middle" font-family="Consolas,monospace" font-size="9.6" fill="#334155">41 / 12 34</text>
              <text x="627" y="88" text-anchor="middle" font-size="9" fill="#64748b">逐位采样 + 校验 BCC</text>

              <line x1="698" y1="63" x2="724" y2="63" stroke="#4338ca" stroke-width="1.6" marker-end="url(#ar7)"/>

              <rect x="726" y="24" width="142" height="78" rx="7" fill="#eef7f3" stroke="#2b7a62" stroke-width="1.5"/>
              <text x="797" y="50" text-anchor="middle" font-weight="800" fill="#1b664f">⑤ 还原数据</text>
              <text x="797" y="70" text-anchor="middle" font-family="Consolas,monospace" font-size="9.6" fill="#334155">'A' / 0x1234</text>
              <text x="797" y="88" text-anchor="middle" font-size="9" fill="#64748b">decode / unpack</text>
            </g>
          </svg>`,
          extraSvgs: [
            {
              caption: "图 7-2：电线里的串口比特流波形长什么样？—— 以 9600 8N1 发送 1 个字节 0x41（字母 'A' = 01000001）为例。",
              svg: `<svg viewBox="0 0 880 156" xmlns="http://www.w3.org/2000/svg">
                <g stroke="#cbd5e1" stroke-width="0.8" stroke-dasharray="3 3">
                  <line x1="110" y1="22" x2="110" y2="106"/>
                  <line x1="170" y1="22" x2="170" y2="106"/>
                  <line x1="230" y1="22" x2="230" y2="106"/>
                  <line x1="290" y1="22" x2="290" y2="106"/>
                  <line x1="350" y1="22" x2="350" y2="106"/>
                  <line x1="410" y1="22" x2="410" y2="106"/>
                  <line x1="470" y1="22" x2="470" y2="106"/>
                  <line x1="530" y1="22" x2="530" y2="106"/>
                  <line x1="590" y1="22" x2="590" y2="106"/>
                  <line x1="650" y1="22" x2="650" y2="106"/>
                  <line x1="710" y1="22" x2="710" y2="106"/>
                </g>
                <text x="42" y="40" text-anchor="end" font-size="9.5" font-weight="700" fill="#1b664f">高(1)</text>
                <text x="42" y="82" text-anchor="end" font-size="9.5" font-weight="700" fill="#be123c">低(0)</text>
                <path d="M50,36 L110,36 L110,78 L170,78 L170,36 L230,36 L230,78 L530,78 L530,36 L590,36 L590,78 L650,78 L650,36 L790,36"
                      fill="none" stroke="#1d4ed8" stroke-width="2.8" stroke-linejoin="round"/>
                <g font-family="Consolas,monospace" font-size="11" font-weight="800" text-anchor="middle">
                  <text x="80" y="28" fill="#64748b">闲(1)</text>
                  <text x="140" y="96" fill="#be123c">0</text>
                  <text x="200" y="28" fill="#1b664f">1</text>
                  <text x="260" y="96" fill="#1d4ed8">0</text>
                  <text x="320" y="96" fill="#1d4ed8">0</text>
                  <text x="380" y="96" fill="#1d4ed8">0</text>
                  <text x="440" y="96" fill="#1d4ed8">0</text>
                  <text x="500" y="96" fill="#1d4ed8">0</text>
                  <text x="560" y="28" fill="#1b664f">1</text>
                  <text x="620" y="96" fill="#1d4ed8">0</text>
                  <text x="680" y="28" fill="#b45309">1</text>
                  <text x="750" y="28" fill="#64748b">闲(1)</text>
                </g>
                <rect x="50" y="110" width="60" height="24" rx="4" fill="#f1f5f9" stroke="#cbd5e1"/>
                <text x="80" y="126" text-anchor="middle" font-size="9.5" fill="#475569">空闲</text>
                <rect x="110" y="110" width="60" height="24" rx="4" fill="#fff1f2" stroke="#e11d48"/>
                <text x="140" y="126" text-anchor="middle" font-size="9.5" font-weight="700" fill="#be123c">起始位</text>
                <rect x="170" y="110" width="480" height="24" rx="4" fill="#eff6ff" stroke="#2563eb"/>
                <text x="410" y="126" text-anchor="middle" font-size="10" font-weight="700" fill="#1d4ed8">8 个数据位（低位 b0 先发 → b7 后发：1 0 0 0 0 0 1 0 = 0x41 'A'）</text>
                <rect x="650" y="110" width="60" height="24" rx="4" fill="#fffbeb" stroke="#d97706"/>
                <text x="680" y="126" text-anchor="middle" font-size="9.5" font-weight="700" fill="#b45309">停止位</text>
                <rect x="710" y="110" width="80" height="24" rx="4" fill="#f1f5f9" stroke="#cbd5e1"/>
                <text x="750" y="126" text-anchor="middle" font-size="9.5" fill="#475569">下个字节</text>
                <text x="440" y="150" text-anchor="middle" font-size="9.6" fill="#475569">一共 10 格（1 起始 + 8 数据 + 0 校验N + 1 停止）· 9600 bps 表示每秒 9600 格 ≈ 每秒传 960 字节</text>
              </svg>`
            }
          ],
          articles: [
            { id: "c7-a1", level: "zero", label: "零基础神文", title: "阮一峰《字符编码笔记：ASCII，Unicode 和 UTF-8》", desc: "10 分钟彻底看懂文字是怎么变成字节与比特流的。", links: [{ label: "阅读原文 ↗", href: "https://www.ruanyifeng.com/blog/2007/10/ascii_unicode_and_utf-8.html" }] },
            { id: "c7-a2", level: "zero", label: "官方中文手册", title: "Python 官方中文《`struct` — 打包与解包二进制字节》", desc: "把数字精确压成大端/小端字节再送去比特流！", links: [{ label: "struct 中文文档 ↗", href: "https://docs.python.org/zh-cn/3/library/struct.html" }] }
          ],
          bili: [
            { id: "c7-b1", level: "zero", label: "推荐先看", title: "二进制、大小端与位运算 / 8N1 波形讲解", desc: "重点看懂 LSB 低位先发和 `& | >> <<` 位掩码怎么拆 16 位状态字。", kws: ["大端小端字节序 通俗讲解", "UART 8N1 波形 时序图 讲解"] }
          ],
          univ: [
            { id: "c7-u1", level: "lab", label: "远期拔高 Lab", prereq: "前置：熟悉二进制、十六进制与基本 C 语法。", title: "CMU 15-213 CSAPP · Data Lab", desc: "全球最经典的位运算闯关！打通后看摆闸 3.4.5 的 16 个开关位像读白话。", links: [{ label: "CSAPP 3e Labs ↗", href: "http://csapp.cs.cmu.edu/3e/labs.html" }, { label: "CMU 15-213 主页 ↗", href: "https://www.cs.cmu.edu/~213/" }] },
            { id: "c7-u2", level: "lab", label: "高校 Lab · 新手友好", prereq: "零基础友好：先看第 0 讲的二进制电灯演示即可。", title: "Harvard CS50x（第 0 讲 · 计算机表示）", desc: "用灯泡和纸杯演出 0/1、字节和字符编码的最直观入门。", links: [{ label: "cs50.harvard.edu/x ↗", href: "https://cs50.harvard.edu/x/" }] }
          ],
          quizBasic: [
            { id: "c7-qb1", q: "1. 字母 `'A'`（`0x41 = 0b01000001`）走 `9600 8N1` 串口时，紧跟在起始位 `0` 后面的第 1 个数据位是 `0` 还是 `1`？", hint: "是 `1`！串口按 LSB-first（最低位 b0）先发，所以顺序是 `1 0 0 0 0 0 1 0`。" },
            { id: "c7-qb2", q: "2. 按 `9600 8N1` 算，每秒大概能传多少个字节？发 41 字节的 JSON 大约要多少毫秒？", hint: "1 字节占 10 格，9600 ÷ 10 = 960 字节/秒；41 字节约耗时 43 毫秒（而 3 字节二进制只要 ~3 毫秒）。" }
          ],
          quizAdv: [
            { id: "c7-qa1", q: "1. 为什么在 `9600` 串口里直接发 JSON（41 字节）远不如摆闸二进制帧（3~8 字节）划算？", hint: "JSON 人好读但冗余多、耗时约 10 倍，且老单片机解析 JSON 费内存，定长/长度头二进制帧更容易用 BCC 快速验错。" },
            { id: "c7-qa2", q: "2. 拿到门控板回来的 16 位报警状态字 `status = 0x0005`，怎么用位运算同时检查第 0 位和第 2 位是不是都是 1？", hint: "用 `(status >> 0) & 1` 和 `(status >> 2) & 1`，结果都是 `1`。" }
          ],
          projects: [
            { tier: "基础级 · 15 分钟", cls: "", badge: "b-green", title: "命令行亲手拆开 `0x41` 的 8 个开关", goal: "打印 `'A'` 的十进制、十六进制、MSB 二进制以及 LSB-first 串口发送顺序。", checks: [["c7-p1a", "成功打印 `01000001` 和 LSB `[1, 0, 0, 0, 0, 0, 1, 0]`"], ["c7-p1b", "对照图 7-2 核对每一位高低电平完全一致"]] },
            { tier: "中等级 · 半天", cls: "mid", badge: "b-blue", title: "摆闸帧打包 + BCC + 位掩码解包器", goal: "把设备号、命令、参数打成 `7e 04 21 01 30 14 04 7a` 再逆向校验并逐位打印 16 位状态字。", checks: [["c7-p2a", "算出查询状态 `BCC = 0x04`、实机开门 `0x62` 得 `0x02`"], ["c7-p2b", "故意改错 1 字节，验证解包器报“校验失败”"]] },
            { tier: "提高级 · 1~2 天", cls: "high", badge: "b-violet", title: "跑通 JSON & 二进制 8N1 比特流往返", goal: "运行上面的 Demo：把 JSON 和 `struct.pack` 都压成 `0/1` 串，验证无损还原并检测比特翻转报错。", checks: [["c7-p3a", "无噪声下 `json.loads` 100% 还原 `{'cmd': 'OPEN', 'door': 1, 'note': '闸'}`"], ["c7-p3b", "故意翻转 1 个比特位，检测出起止位或 UTF-8/校验错误"]] }
          ]
        },

        /* ==================== 第 08 章：串口基础 ==================== */
        {
          id: "ch8", short: "08 串口基础", title: "第 08 章 · 串口基础（9600 8N1、双工与调试助手）", badge: "L4 串口入门", color: "#ea580c",
          subtitle: "在学 RS-232/485 协议和写 pyserial 前，先一次搞懂串行 vs 并行、异步对表、四大参数、全/半双工、COM/tty 命名与 HEX 显示",
          analogy: "把 <strong>串口</strong> 想象成<strong>一根单线传话管</strong>：没有并排 8 条车道，只能按队一个开关一个开关送；也没有共同节拍器（异步），所以双方必须先约死<strong>“语速 9600、每字 8 位、无验算 N、尾停 1 位”</strong>，否则听到的全是对不上的乱码！",
          conceptText: [
            "<strong>为什么都爱用“串行”而不是“并行”？</strong>：并行要拉 8 根以上线，稍长一点就互相干扰还不同步；串行只要 2~3 根线，既省钱又能跑得很远。",
            "<strong><code>9600 8N1</code> 四件套必背</strong>：<strong>波特率</strong>（语速，常见 <code>9600 / 19200 / 38400 / 115200</code>）+ <strong>数据位 8</strong>（1 字节）+ <strong>校验位 N</strong>（<code>N</code> 无 / <code>E</code> 偶 / <code>O</code> 奇）+ <strong>停止位 1</strong>。<strong>有一项两边对不上，立刻变乱码！</strong>",
            "<strong>串口名字与“独占铁律”</strong>：Windows 叫 <code>COM1 / COM3</code>（插 USB 转串口在设备管理器看），Linux/RK3566 叫 <code>/dev/ttyS0..S5</code> 或 <code>/dev/ttyUSB0</code>；<strong>同一时刻只能有 1 个软件打开它</strong>，开着串口助手再跑 Python 就会报错。",
            "<strong>串口助手最大新手坑</strong>：调摆闸务必选 <strong><code>HEX 发送</code> + <code>HEX 显示</code></strong>，且关掉“自动加回车换行”！选成文本/ASCII 显示时，<code>0x7E 0x04 0x21</code> 会变一堆问号或空白方块。"
          ],
          conceptTable: {
            head: ["概念 / 参数", "大白话解释", "闸机现场常见取值 / 坑点"],
            rows: [
              ["波特率 (Baud)", "每秒传多少格信号（语速）", "门控板常 9600；10.86 的 2RD 分别是 19200 与 38400"],
              ["数据位 / 校验 / 停止", "每袋几位 / 简易查错 / 尾巴停几格", "绝大多数设备都是 8N1（偶见 8E1）"],
              ["单工 / 半双工 / 全双工", "单行道 / 对讲机轮流 / 电话同时说", "RS-485 是半双工；RS-232 / UART 常见全双工"],
              ["流控 (Flow Control)", "喊“慢点发我忙不过来”的额外线", "闸机调试基本全选 None（无流控）"],
              ["COM3 / /dev/ttyS2", "系统给串口发的小号牌", "拔插 USB 会换 COM 号；两软件不能同时抢开"],
              ["HEX 显示 vs 文本显示", "看真实数字 vs 硬翻译成字母", "二进制帧（7E..7A）必须切 HEX 才看得懂"]
            ]
          },
          svgCaption: "图 8-1：左：为什么抛弃并行选串行；右：单工 / 半双工 / 全双工（直接决定下一章 RS-232 与 RS-485 怎么工作）。",
          svg: `<svg viewBox="0 0 880 154" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <marker id="ar8o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#ea580c"/></marker>
              <marker id="ar8b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#2563eb"/></marker>
              <marker id="ar8g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#1b664f"/></marker>
            </defs>
            <!-- 左：并行 vs 串行 -->
            <rect x="14" y="14" width="380" height="126" rx="7" fill="#fff7ed" stroke="#fb923c" stroke-width="1.3"/>
            <text x="204" y="34" text-anchor="middle" font-size="11.4" font-weight="800" fill="#c2410c">并行（8 车道易干扰） vs 串行（1 车道跑得远）</text>
            <text x="34" y="62" font-size="9.6" font-weight="700" fill="#64748b">并行</text>
            <g stroke="#94a3b8" stroke-width="1.4">
              <line x1="72" y1="48" x2="180" y2="48"/><line x1="72" y1="54" x2="180" y2="54"/>
              <line x1="72" y1="60" x2="180" y2="60"/><line x1="72" y1="66" x2="180" y2="66"/>
              <line x1="72" y1="72" x2="180" y2="72"/>
            </g>
            <text x="192" y="63" font-size="8.8" fill="#64748b">线多 · 难同步 · 短距离</text>

            <text x="34" y="106" font-size="9.6" font-weight="700" fill="#c2410c">串行</text>
            <line x1="72" y1="102" x2="210" y2="102" stroke="#ea580c" stroke-width="2.4" marker-end="url(#ar8o)"/>
            <g font-family="Consolas,monospace" font-size="9.2" font-weight="700" fill="#9a3412">
              <rect x="82" y="88" width="14" height="12" rx="2" fill="#ffedd5" stroke="#fb923c"/><text x="89" y="97" text-anchor="middle">1</text>
              <rect x="102" y="88" width="14" height="12" rx="2" fill="#ffedd5" stroke="#fb923c"/><text x="109" y="97" text-anchor="middle">0</text>
              <rect x="122" y="88" width="14" height="12" rx="2" fill="#ffedd5" stroke="#fb923c"/><text x="129" y="97" text-anchor="middle">0</text>
              <rect x="142" y="88" width="14" height="12" rx="2" fill="#ffedd5" stroke="#fb923c"/><text x="149" y="97" text-anchor="middle">1</text>
              <rect x="162" y="88" width="14" height="12" rx="2" fill="#ffedd5" stroke="#fb923c"/><text x="169" y="97" text-anchor="middle">0</text>
            </g>
            <text x="220" y="106" font-size="8.8" fill="#9a3412">线少 · 省成本 · 抗干扰远</text>
            <text x="204" y="128" text-anchor="middle" font-size="8.8" fill="#64748b">UART 无时钟线 → 靠起始位 0 + 波特率对表</text>

            <!-- 右：三种双工 -->
            <rect x="412" y="14" width="454" height="126" rx="7" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.3"/>
            <text x="639" y="34" text-anchor="middle" font-size="11.4" font-weight="800" fill="#0f172a">三种传话模式（单工 / 半双工 / 全双工）</text>

            <text x="430" y="60" font-size="9.6" font-weight="700" fill="#475569">单工</text>
            <rect x="488" y="47" width="38" height="20" rx="4" fill="#fff" stroke="#64748b"/><text x="507" y="61" text-anchor="middle" font-size="8.8">A</text>
            <line x1="528" y1="57" x2="626" y2="57" stroke="#2563eb" stroke-width="2" marker-end="url(#ar8b)"/>
            <rect x="630" y="47" width="38" height="20" rx="4" fill="#fff" stroke="#64748b"/><text x="649" y="61" text-anchor="middle" font-size="8.8">B</text>
            <text x="684" y="61" font-size="8.8" fill="#64748b">永远单向（像收音机广播）</text>

            <text x="430" y="92" font-size="9.6" font-weight="700" fill="#b45309">半双工</text>
            <rect x="488" y="79" width="38" height="20" rx="4" fill="#fff" stroke="#d97706"/><text x="507" y="93" text-anchor="middle" font-size="8.8">A</text>
            <line x1="530" y1="86" x2="626" y2="86" stroke="#ea580c" stroke-width="1.8" marker-end="url(#ar8o)"/>
            <line x1="628" y1="93" x2="532" y2="93" stroke="#ea580c" stroke-width="1.8" marker-end="url(#ar8o)" stroke-dasharray="4 2"/>
            <rect x="630" y="79" width="38" height="20" rx="4" fill="#fff" stroke="#d97706"/><text x="649" y="93" text-anchor="middle" font-size="8.8">B</text>
            <text x="684" y="93" font-size="8.8" fill="#b45309">轮流说话（对讲机 · RS-485）</text>

            <text x="430" y="124" font-size="9.6" font-weight="700" fill="#1b664f">全双工</text>
            <rect x="488" y="111" width="38" height="20" rx="4" fill="#fff" stroke="#2b7a62"/><text x="507" y="125" text-anchor="middle" font-size="8.8">A</text>
            <line x1="528" y1="117" x2="626" y2="117" stroke="#1b664f" stroke-width="1.8" marker-end="url(#ar8g)"/>
            <line x1="628" y1="125" x2="530" y2="125" stroke="#2563eb" stroke-width="1.8" marker-end="url(#ar8b)"/>
            <rect x="630" y="111" width="38" height="20" rx="4" fill="#fff" stroke="#2b7a62"/><text x="649" y="125" text-anchor="middle" font-size="8.8">B</text>
            <text x="684" y="125" font-size="8.8" fill="#1b664f">同时收发（电话 · RS-232/UART）</text>
          </svg>`,
          extraSvgs: [
            {
              caption: "图 8-2：软件界面怎么认？—— 左：Windows 设备管理器找 COM 口；右：串口调试助手必核对的 6 处设置。",
              svg: `<svg viewBox="0 0 880 226" xmlns="http://www.w3.org/2000/svg">
                <!-- 左窗：Windows 设备管理器 -->
                <rect x="12" y="12" width="320" height="202" rx="7" fill="#ffffff" stroke="#94a3b8" stroke-width="1.4"/>
                <rect x="12" y="12" width="320" height="28" rx="7" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.0"/>
                <rect x="12" y="32" width="320" height="8" fill="#f1f5f9"/>
                <text x="26" y="30" font-size="10.6" font-weight="800" fill="#0f172a">设备管理器（Windows 示意）</text>
                <text x="28" y="62" font-size="9.8" fill="#475569">▸ 网络适配器</text>
                <text x="28" y="84" font-size="9.8" font-weight="700" fill="#0f172a">▾ 端口 (COM 和 LPT)</text>
                <rect x="38" y="96" width="276" height="30" rx="5" fill="#fff1f2" stroke="#e11d48" stroke-width="1.5" stroke-dasharray="4 2"/>
                <text x="48" y="115" font-size="10.2" font-weight="700" font-family="Consolas,monospace" fill="#be123c">USB-SERIAL CH340 (COM3)</text>
                <text x="48" y="144" font-size="9.4" fill="#64748b">通信端口 (COM1)</text>
                <text x="28" y="170" font-size="9.2" fill="#475569">▸ 通用串行总线控制器</text>
                <text x="28" y="195" font-size="9" font-weight="700" fill="#be123c">拔插 USB 调试线 → 多出来的那个就是它！</text>

                <!-- 右窗：串口调试助手 -->
                <rect x="352" y="12" width="516" height="202" rx="7" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.4"/>
                <rect x="352" y="12" width="516" height="28" rx="7" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.0"/>
                <rect x="352" y="32" width="516" height="8" fill="#e2e8f0"/>
                <text x="366" y="30" font-size="10.6" font-weight="800" fill="#0f172a">串口调试助手（XCOM / SSCOM 界面示意）</text>

                <!-- 参数栏 -->
                <rect x="366" y="50" width="176" height="106" rx="5" fill="#ffffff" stroke="#cbd5e1"/>
                <text x="376" y="69" font-size="9.4" fill="#334155">串口号：</text><rect x="424" y="56" width="106" height="18" rx="3" fill="#fff1f2" stroke="#e11d48" stroke-width="1.2"/><text x="477" y="68" text-anchor="middle" font-size="9.2" font-family="Consolas,monospace" font-weight="700" fill="#be123c">COM3 ▾</text>
                <text x="376" y="90" font-size="9.4" fill="#334155">波特率：</text><rect x="424" y="77" width="106" height="18" rx="3" fill="#eef7f3" stroke="#2b7a62" stroke-width="1.2"/><text x="477" y="89" text-anchor="middle" font-size="9.2" font-family="Consolas,monospace" font-weight="700" fill="#1b664f">9600 ▾</text>
                <text x="376" y="111" font-size="9.4" fill="#334155">数据/校验：</text><rect x="434" y="98" width="96" height="18" rx="3" fill="#eef7f3" stroke="#2b7a62"/><text x="482" y="110" text-anchor="middle" font-size="9" font-family="Consolas,monospace" fill="#1b664f">8 · None · 1</text>
                <text x="376" y="132" font-size="9.4" fill="#334155">流控：</text><rect x="424" y="119" width="106" height="18" rx="3" fill="#f1f5f9" stroke="#94a3b8"/><text x="477" y="131" text-anchor="middle" font-size="9" font-family="Consolas,monospace" fill="#475569">None (无)</text>
                <rect x="376" y="140" width="154" height="12" rx="2" fill="none"/><text x="453" y="150" text-anchor="middle" font-size="8.6" font-weight="700" fill="#1d4ed8">[ 打开串口 ] 仅允许 1 个软件占口</text>

                <!-- 接收区 -->
                <rect x="554" y="50" width="300" height="72" rx="5" fill="#0f172a" stroke="#334155"/>
                <text x="564" y="66" font-size="8.8" font-family="Consolas,monospace" fill="#94a3b8">[接收区 · 10:20:01]</text>
                <text x="564" y="88" font-size="11.2" font-weight="700" font-family="Consolas,monospace" fill="#34d399">RX: 7E 04 21 01 30 14 04 7A</text>
                <text x="564" y="109" font-size="8.6" font-family="Consolas,monospace" fill="#fbbf24">（若切到 ASCII 会变 ~ ! 0 乱码）</text>

                <!-- 勾选框重点 -->
                <rect x="554" y="128" width="300" height="28" rx="4" fill="#fff1f2" stroke="#e11d48" stroke-width="1.3" stroke-dasharray="4 2"/>
                <text x="564" y="146" font-size="9.4" font-weight="700" fill="#1b664f">☑ HEX显示</text>
                <text x="642" y="146" font-size="9.4" font-weight="700" fill="#1b664f">☑ HEX发送</text>
                <text x="720" y="146" font-size="9.4" font-weight="700" fill="#be123c">☐ 发送新行(务必关!)</text>

                <!-- 发送栏 -->
                <rect x="366" y="166" width="400" height="32" rx="4" fill="#ffffff" stroke="#94a3b8"/>
                <text x="378" y="186" font-size="11" font-weight="700" font-family="Consolas,monospace" fill="#0f172a">7E 04 21 01 30 14 04 7A</text>
                <rect x="774" y="166" width="80" height="32" rx="5" fill="#1b664f"/>
                <text x="814" y="186" text-anchor="middle" font-size="10.4" font-weight="700" fill="#ffffff">发送</text>
              </svg>`
            }
          ],
          photoTitle: "实物参考图鉴（点击任意图片放大看针脚细节）",
          photos: [
            {
              src: "./assets/usb_serial_adapters.jpg",
              title: "USB 转 TTL（左）与 USB 转 RS-485（右）",
              desc: "笔记本没有自带串口时必备：左插电路板排针，右拧闸机门控板 A/B 双绞线，下面配的是杜邦连接线。"
            },
            {
              src: "./assets/tx_rx_loopback.jpg",
              title: "TX ↔ RX 短接自发自收环回实验",
              desc: "黄色短杜邦线直接把模块 TX 和 RX 相连（GND/VCC 空着）。打开串口助手发什么就能收到什么，用来判断线和驱动是否正常。"
            }
          ],
          articles: [
            { id: "c8-a1", level: "zero", label: "零基础图文", title: "SparkFun《Serial Communication 串口通信图文入门》", desc: "公认最直观的串行/异步/9600 8N1 图文科普（浏览器可右键翻译中文阅读）。", links: [{ label: "打开教程 ↗", href: "https://learn.sparkfun.com/tutorials/serial-communication" }] },
            { id: "c8-a2", level: "mid", label: "芯片厂权威", title: "Analog Devices（ADI）《UART: A Hardware Communication Protocol》", desc: "从芯片厂商视角讲透起始/停止位、校验位、波特率误差容忍与排障建议。", links: [{ label: "ADI 原文 ↗", href: "https://www.analog.com/en/resources/analog-dialogue/articles/uart-a-hardware-communication-protocol.html" }] },
            { id: "c8-a3", level: "zero", label: "直观体验", title: "本地：RS-232 与 RS-485 3D 可视化实验室", desc: "提前转着看一眼接线与端口外观，无缝过渡到下一章《09 串口协议》。", links: [{ label: "打开 3D 实验室 ↗", href: "../单门闸机_192项3D拆解模型.html#rs3d", local: true }] }
          ],
          bili: [
            { id: "c8-b1", level: "zero", label: "强烈推荐", title: "串口基础原理 + 串口调试助手（XCOM/SSCOM）实操", desc: "只看波特率/数据位/停止位概念与“HEX 发送/显示”勾选方法，先不用碰单片机寄存器。", kws: ["江协科技 STM32 USART串口", "串口调试助手 XCOM SSCOM 入门使用"] }
          ],
          univ: [
            { id: "c8-u1", level: "lab", label: "远期拔高 Lab", prereq: "前置：会写基本 C 语言与了解位运算。", title: "UC Berkeley CS61C（I/O 与轮询/中断）", desc: "讲清 CPU 是如何通过寄存器轮询或中断收发串口字符的。", links: [{ label: "cs61c.org ↗", href: "https://cs61c.org/" }] }
          ],
          quizBasic: [
            { id: "c8-qb1", q: "1. 串口参数 `9600 8N1` 里四个部分分别是什么意思？如果主控板设 `9600` 而对面设 `115200` 会看到什么？", hint: "波特率 9600 bps、8 个数据位、N 无校验、1 个停止位；两边语速对不上，收到的全是乱码或无效帧。" },
            { id: "c8-qb2", q: "2. Windows 和 Linux（如 `RK3566`）上的串口分别叫什么名字？为什么串口助手开着 `COM3` 时 Python 会打开失败？", hint: "Windows 叫 `COM1/COM3`，Linux 叫 `/dev/ttyS0..S5` 或 `/dev/ttyUSB0`；串口默认独占，同时只能被一个程序打开。" }
          ],
          quizAdv: [
            { id: "c8-qa1", q: "1. 为什么在串口助手里收摆闸报文时，必须选 `HEX 显示` 并关闭“自动加回车换行”？", hint: "摆闸协议是二进制字节（`7E 04 21 ...`），用 ASCII 文本显示会变成乱码/问号；多加的 `\\r\\n`（`0D 0A`）会让门控板校验或帧尾解析失败。" },
            { id: "c8-qa2", q: "2. 异步串口没有共享时钟线，连续发送 10 个字节时接收方靠什么避免时钟微小偏差一路越漂越歪？", hint: "每个字节开头都有一次高→低的起始位 `0`，接收方每到新字节就会重新对一次表！" }
          ],
          projects: [
            { tier: "基础级 · 15 分钟", cls: "", badge: "b-green", title: "在设备管理器里认识串口号", goal: "打开 Windows 设备管理器展开“端口 (COM 和 LPT)”，查明本机原生 COM 或 USB 转串口芯片（如 CH340/CP2102）。", checks: [["c8-p1a", "记下本机 COM 口名称（无硬件则查一次 CH340 驱动作用）"], ["c8-p1b", "对照确认 `RK3566` 上 `ttyS2` 对应哪个外设"]] },
            { tier: "中等级 · 半天", cls: "mid", badge: "b-blue", title: "熟悉串口调试助手标准配置", goal: "打开 XCOM / SSCOM / miniterm，完整练习设置 `9600 8N1`、无流控、`HEX 发送/显示` 与关闭回车换行。", checks: [["c8-p2a", "能一眼分清输入 `7E 04 21` 在 HEX 与 ASCII 模式下的区别"], ["c8-p2b", "故意多开第二个窗口点打开同口，亲眼看“被占用”提示"]] },
            { tier: "提高级 · 1 天", cls: "high", badge: "b-violet", title: "USB 转串口 TX↔RX 短接自发自收实验", goal: "有硬件时用杜邦线短接模块的 `TX` 与 `RX` 做环回，验证发什么收什么、再改错波特率观察乱码。", checks: [["c8-p3a", "相同波特率下发 `7E 04 21` 精准回显 `7E 04 21`"], ["c8-p3b", "体验接收与发送参数不一致时的乱码现象"]] }
          ]
        },

        /* ==================== 第 09 章：各种串口协议（RS-232 / RS-485 等） ==================== */
        {
          id: "ch9", short: "09 串口协议", title: "第 09 章 · 各种串口协议（RS-232 / RS-485 / CAN 等）", badge: "L4 硬件与总线", color: "#b45309",
          subtitle: "从实物接头长什么样、电线怎么接到主从轮询规则，彻底分清 UART(TTL)、RS-232、RS-485、CAN 与 Modbus RTU",
          analogy: "<strong>RS-232</strong> 像两个人拿对讲机单独聊；<strong>RS-485</strong> 像教室里一根大喇叭线连着 10 个人，老师点名“21 号起立”只有 21 号能回答；<strong>CAN</strong> 像大家都能发言但自带礼貌规则、重要的话先说。",
          conceptText: [
            "<strong>RS-232（近距离一对一）</strong>：必须 <strong>你的嘴（TX）对我的耳朵（RX）</strong>，只能连两台，线长了容易被干扰。",
            "<strong>RS-485（远距离一排机子）</strong>：用 A、B 两根拧在一起的线传<strong>电压差</strong>（外部干扰同时打到两根线上会互相抵消！），能并排挂几十台摆闸，两头要加 <code>120Ω</code> 小电阻防回音。",
            "<strong>CAN（汽车级更稳总线）</strong>：芯片硬件自带防撞车和查错，但<strong>老式经典 CAN 一句话最多塞 8 个字节</strong>，长消息发不了。",
            "<strong>协议分层别搞混</strong>：RS-232 / RS-485 管的是“<strong>用什么电线和电压传</strong>”（物理层），<strong>Modbus RTU</strong> 或咱们摆闸的 <code>7E..7A</code> 管的是“<strong>传的字节怎么断句、谁是地址、怎么验错</strong>”（应用层）！"
          ],
          conceptTable: {
            head: ["方式", "生活类比", "接线几根", "常见坑（一句话避开）"],
            rows: [
              ["UART (TTL)", "桌子对面传纸条（芯片间）", "3 根 (TX/RX/GND)", "太近才稳，不能直接拉长线；别乱插 VCC"],
              ["RS-232", "两人专线对讲机", "3 根 (TX↔RX交叉)", "忘了交叉接线或没接共同地线就没反应"],
              ["RS-485", "走廊大喇叭点名", "2 根拧线 (A/B)", "A/B 接反全乱码；两头漏 120Ω 有“回音”"],
              ["CAN", "会议室自动抢麦秩序", "2 根 (H/L)", "经典帧最多 8 字节，摆闸 3.4.4 太长发不动"],
              ["Modbus RTU", "工业界通用的“填表点名册”", "跑在 485/232 上", "地址+功能码+CRC16，和摆闸 7E..7A 同属主从问答"]
            ]
          },
          svgCaption: "图 9-1：常见工业接线的一眼看懂版（右边是 RK3566 主控板 10.86 上真实的串口与波特率分工）。",
          svg: `<svg viewBox="0 0 880 140" xmlns="http://www.w3.org/2000/svg">
            <rect x="14" y="14" width="256" height="112" rx="7" fill="#eff6ff" stroke="#2563eb"/>
            <text x="142" y="36" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1d4ed8">RS-232：两人一对一（交叉）</text>
            <text x="64" y="64" font-size="10.5" font-family="Consolas,monospace" fill="#334155">发(TX)</text><line x1="112" y1="60" x2="180" y2="60" stroke="#2563eb" stroke-width="2"/><text x="186" y="64" font-size="10.5" font-family="Consolas,monospace" fill="#334155">收(RX)</text>
            <text x="64" y="88" font-size="10.5" font-family="Consolas,monospace" fill="#334155">收(RX)</text><line x1="112" y1="84" x2="180" y2="84" stroke="#1b664f" stroke-width="2"/><text x="186" y="88" font-size="10.5" font-family="Consolas,monospace" fill="#334155">发(TX)</text>
            <text x="142" y="112" text-anchor="middle" font-size="9.8" fill="#64748b">短距离(&lt;15m) · 同时说话不打架</text>

            <rect x="292" y="14" width="286" height="112" rx="7" fill="#fffbeb" stroke="#d97706"/>
            <text x="435" y="36" text-anchor="middle" font-size="11.5" font-weight="800" fill="#b45309">RS-485：一排手拉手点名（两头 120Ω）</text>
            <line x1="318" y1="62" x2="552" y2="62" stroke="#d97706" stroke-width="2.2"/>
            <line x1="318" y1="74" x2="552" y2="74" stroke="#0284c7" stroke-width="2.2"/>
            <rect x="310" y="58" width="9" height="20" fill="#be123c"/><rect x="551" y="58" width="9" height="20" fill="#be123c"/>
            <rect x="342" y="84" width="52" height="22" rx="4" fill="#fff" stroke="#2563eb"/><text x="368" y="99" text-anchor="middle" font-size="9.2" fill="#1d4ed8">主站01</text>
            <rect x="410" y="84" width="52" height="22" rx="4" fill="#fff" stroke="#b45309"/><text x="436" y="99" text-anchor="middle" font-size="9.2" fill="#b45309">闸机21</text>
            <rect x="478" y="84" width="52" height="22" rx="4" fill="#fff" stroke="#b45309"/><text x="504" y="99" text-anchor="middle" font-size="9.2" fill="#b45309">闸机22</text>
            <text x="435" y="119" text-anchor="middle" font-size="9.5" fill="#64748b">抗干扰拉千米 · 一问一答轮流说</text>

            <rect x="600" y="14" width="266" height="112" rx="7" fill="#eef7f3" stroke="#2b7a62"/>
            <text x="733" y="36" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1b664f">10.86 主控板上的真实分工</text>
            <text x="614" y="60" font-size="10.0" font-family="Consolas,monospace" fill="#334155">ttyS2 (9600)  → TD 门控板</text>
            <text x="614" y="80" font-size="10.0" font-family="Consolas,monospace" fill="#334155">ttyS5/S0(9600)→ 1/2号人脸机</text>
            <text x="614" y="100" font-size="10.0" font-family="Consolas,monospace" fill="#b45309">S3:19200 / S4:38400 → 2RD</text>
            <text x="733" y="118" text-anchor="middle" font-size="9.3" fill="#64748b">（注意两个 2RD 波特率不对称！）</text>
          </svg>`,
          extraSvgs: [
            {
              caption: "图 9-2：串口实物长什么样？—— 日常和闸机里最常见的 4 张“面孔”（一眼认出它们）。",
              svg: `<svg viewBox="0 0 880 186" xmlns="http://www.w3.org/2000/svg">
                <rect x="12" y="12" width="204" height="162" rx="7" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.3"/>
                <text x="114" y="33" text-anchor="middle" font-size="11.2" font-weight="800" fill="#0f172a">① 板载 UART 排针 (TTL)</text>
                <rect x="44" y="54" width="140" height="58" rx="5" fill="#dcfce7" stroke="#16a34a" stroke-width="1.4"/>
                <rect x="64" y="72" width="100" height="18" rx="2" fill="#1e293b"/>
                <circle cx="78" cy="81" r="4" fill="#fbbf24" stroke="#92400e" stroke-width="1"/>
                <circle cx="102" cy="81" r="4" fill="#fbbf24" stroke="#92400e" stroke-width="1"/>
                <circle cx="126" cy="81" r="4" fill="#fbbf24" stroke="#92400e" stroke-width="1"/>
                <circle cx="150" cy="81" r="4" fill="#fbbf24" stroke="#92400e" stroke-width="1"/>
                <text x="78" y="103" text-anchor="middle" font-size="8.6" font-weight="700" font-family="Consolas,monospace" fill="#1d4ed8">TX</text>
                <text x="102" y="103" text-anchor="middle" font-size="8.6" font-weight="700" font-family="Consolas,monospace" fill="#15803d">RX</text>
                <text x="126" y="103" text-anchor="middle" font-size="8.6" font-weight="700" font-family="Consolas,monospace" fill="#334155">GND</text>
                <text x="150" y="103" text-anchor="middle" font-size="8.6" font-weight="700" font-family="Consolas,monospace" fill="#be123c">VCC</text>
                <text x="114" y="132" text-anchor="middle" font-size="9.5" fill="#334155">电路板上 4 根小金属针</text>
                <text x="114" y="148" text-anchor="middle" font-size="9" font-weight="700" fill="#be123c">一般只插 TX/RX/GND</text>
                <text x="114" y="163" text-anchor="middle" font-size="8.8" fill="#64748b">（VCC 乱接容易烧板）</text>

                <rect x="228" y="12" width="204" height="162" rx="7" fill="#eff6ff" stroke="#60a5fa" stroke-width="1.3"/>
                <text x="330" y="33" text-anchor="middle" font-size="11.2" font-weight="800" fill="#1d4ed8">② RS-232 梯形 9 针 (DB9)</text>
                <rect x="256" y="64" width="148" height="38" rx="6" fill="#cbd5e1" stroke="#475569" stroke-width="1.2"/>
                <circle cx="268" cy="83" r="5" fill="#f8fafc" stroke="#475569"/>
                <circle cx="392" cy="83" r="5" fill="#f8fafc" stroke="#475569"/>
                <polygon points="282,58 378,58 370,108 290,108" fill="#e2e8f0" stroke="#334155" stroke-width="1.5"/>
                <circle cx="298" cy="74" r="4.2" fill="#475569"/>
                <circle cx="314" cy="74" r="4.6" fill="#16a34a" stroke="#fff" stroke-width="0.9"/>
                <circle cx="330" cy="74" r="4.6" fill="#2563eb" stroke="#fff" stroke-width="0.9"/>
                <circle cx="346" cy="74" r="4.2" fill="#475569"/>
                <circle cx="362" cy="74" r="4.6" fill="#0f172a" stroke="#fff" stroke-width="0.9"/>
                <circle cx="306" cy="92" r="4.2" fill="#475569"/>
                <circle cx="322" cy="92" r="4.2" fill="#475569"/>
                <circle cx="338" cy="92" r="4.2" fill="#475569"/>
                <circle cx="354" cy="92" r="4.2" fill="#475569"/>
                <text x="298" y="54" text-anchor="middle" font-size="8" fill="#475569">1</text>
                <text x="314" y="54" text-anchor="middle" font-size="8.4" font-weight="800" fill="#15803d">2</text>
                <text x="330" y="54" text-anchor="middle" font-size="8.4" font-weight="800" fill="#1d4ed8">3</text>
                <text x="346" y="54" text-anchor="middle" font-size="8" fill="#475569">4</text>
                <text x="362" y="54" text-anchor="middle" font-size="8.4" font-weight="800" fill="#0f172a">5</text>
                <text x="330" y="132" text-anchor="middle" font-size="9.5" fill="#334155">老式电脑后面的梯形铁头</text>
                <text x="330" y="148" text-anchor="middle" font-size="9" font-weight="700" fill="#1d4ed8">最常用 3 针：2=RX · 3=TX · 5=GND</text>
                <text x="330" y="163" text-anchor="middle" font-size="8.8" fill="#64748b">（其余 6 针日常调试常空着）</text>

                <rect x="444" y="12" width="204" height="162" rx="7" fill="#fffbeb" stroke="#fbbf24" stroke-width="1.3"/>
                <text x="546" y="33" text-anchor="middle" font-size="11.2" font-weight="800" fill="#b45309">③ RS-485 绿色螺丝端子</text>
                <rect x="486" y="54" width="120" height="46" rx="5" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/>
                <circle cx="508" cy="70" r="8" fill="#e2e8f0" stroke="#475569"/><line x1="503" y1="70" x2="513" y2="70" stroke="#334155" stroke-width="1.4"/><line x1="508" y1="65" x2="508" y2="75" stroke="#334155" stroke-width="1.4"/>
                <circle cx="546" cy="70" r="8" fill="#e2e8f0" stroke="#475569"/><line x1="541" y1="70" x2="551" y2="70" stroke="#334155" stroke-width="1.4"/><line x1="546" y1="65" x2="546" y2="75" stroke="#334155" stroke-width="1.4"/>
                <circle cx="584" cy="70" r="8" fill="#e2e8f0" stroke="#475569"/><line x1="579" y1="70" x2="589" y2="70" stroke="#334155" stroke-width="1.4"/><line x1="584" y1="65" x2="584" y2="75" stroke="#334155" stroke-width="1.4"/>
                <text x="508" y="92" text-anchor="middle" font-size="8.6" font-weight="800" fill="#fff">A(+)</text>
                <text x="546" y="92" text-anchor="middle" font-size="8.6" font-weight="800" fill="#fff">B(-)</text>
                <text x="584" y="92" text-anchor="middle" font-size="8.6" font-weight="800" fill="#fff">GND</text>
                <path d="M508,100 Q522,112 508,120" fill="none" stroke="#d97706" stroke-width="2.4"/>
                <path d="M546,100 Q532,112 546,120" fill="none" stroke="#0284c7" stroke-width="2.4"/>
                <line x1="584" y1="100" x2="584" y2="120" stroke="#475569" stroke-width="2" stroke-dasharray="3 2"/>
                <text x="546" y="136" text-anchor="middle" font-size="9.5" fill="#334155">闸机门控板最常见，螺丝拧紧</text>
                <text x="546" y="151" text-anchor="middle" font-size="9" font-weight="700" fill="#b45309">接 A(+) 和 B(-) 两根双绞线</text>
                <text x="546" y="165" text-anchor="middle" font-size="8.8" fill="#64748b">（接反没反应，对调 A/B 即可）</text>

                <rect x="660" y="12" width="208" height="162" rx="7" fill="#eef7f3" stroke="#34d399" stroke-width="1.3"/>
                <text x="764" y="33" text-anchor="middle" font-size="11.2" font-weight="800" fill="#1b664f">④ USB 转串口调试神器</text>
                <rect x="678" y="68" width="34" height="24" rx="2" fill="#cbd5e1" stroke="#475569" stroke-width="1.4"/>
                <rect x="684" y="73" width="6" height="5" fill="#475569"/><rect x="684" y="82" width="6" height="5" fill="#475569"/>
                <text x="695" y="106" text-anchor="middle" font-size="8.2" fill="#475569">USB</text>
                <rect x="712" y="60" width="90" height="40" rx="4" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="1.4"/>
                <rect x="738" y="70" width="32" height="20" rx="2" fill="#0f172a"/>
                <text x="754" y="83" text-anchor="middle" font-size="7.2" font-family="Consolas,monospace" fill="#cbd5e1">转换芯</text>
                <line x1="802" y1="68" x2="824" y2="68" stroke="#d97706" stroke-width="2.4"/>
                <line x1="802" y1="80" x2="824" y2="80" stroke="#0284c7" stroke-width="2.4"/>
                <line x1="802" y1="92" x2="824" y2="92" stroke="#475569" stroke-width="2.4"/>
                <text x="838" y="71" font-size="8.2" font-family="Consolas,monospace" fill="#334155">TX/A</text>
                <text x="838" y="83" font-size="8.2" font-family="Consolas,monospace" fill="#334155">RX/B</text>
                <text x="838" y="95" font-size="8.2" font-family="Consolas,monospace" fill="#334155">GND</text>
                <text x="764" y="132" text-anchor="middle" font-size="9.5" fill="#334155">笔记本没串口？插上它！</text>
                <text x="764" y="148" text-anchor="middle" font-size="9" font-weight="700" fill="#1b664f">电脑设备管理器多出 COM3</text>
                <text x="764" y="163" text-anchor="middle" font-size="8.8" fill="#64748b">（几十块钱，现场排障必备）</text>
              </svg>`
            }
          ],
          photoTitle: "硬件实物图鉴（点击放大看细节，调试台为教学示意图）",
          photos: [
            {
              src: "./assets/uart_ttl_pins.jpg",
              title: "① 板载 UART 4 针排针（TTL）",
              desc: "丝印 TX / RX / GND / VCC 清晰可见。日常只接前三根（TX/RX 交叉、GND 共地），VCC 悬空防止误接烧板。"
            },
            {
              src: "./assets/rs232_db9_pair.jpg",
              title: "② RS-232 DB9 公头（左）与母头（右）",
              desc: "经典梯形 9 针/9 孔金属护罩（上 5 下 4）。最常用 2=RX、3=TX、5=GND 三根，两侧螺耳用来拧紧防松。"
            },
            {
              src: "./assets/rs485_terminal.jpg",
              title: "③ RS-485 绿色螺丝端子 + 120Ω 拨码",
              desc: "橙/蓝双绞线拧进 A+ 与 B-、黑线接 GND；右侧红色 2 位 DIP 拨码开关（SW1）就是用来开启终端匹配电阻的。"
            },
            {
              src: "./assets/linux_gate_bench.jpg",
              title: "④ 嵌入式主控板 ↔ 门控板调试台（教学示意，非 10.86 实拍）",
              desc: "左为带网口指示灯的 ARM Linux 主控板，右为带继电器与绿端子的摆闸门控板，中间经排线与双绞线相连。"
            }
          ],
          articles: [
            { id: "c9-a1", level: "zero", label: "零基础先看", title: "本地：RS-232 与 RS-485 3D 可视化实验室", desc: "先别背字，用鼠标转着看接线和“抗干扰电压差”动图，3 分钟建立空间画面！", links: [{ label: "打开 3D 实验室 ↗", href: "../单门闸机_192项3D拆解模型.html#rs3d", local: true }] },
            { id: "c9-a2", level: "mid", label: "看完 3D 再看", title: "本地：通信总线与摆闸通讯协议 v1.2 全景笔记", desc: "查全部 46+2 条摆闸命令，再用在线 BCC 小工具亲手拼帧/解析。", links: [{ label: "打开协议笔记 ↗", href: "../通信总线与摆闸协议_RS232_RS485_CAN_TCPIP_笔记.html", local: true }] }
          ],
          bili: [
            { id: "c9-b1", level: "zero", label: "先看原理节", title: "江协科技《STM32 串口 / RS485 / CAN 入门》", desc: "讲得非常大白话！先当科普动画看电气与接线图，跳过芯片寄存器代码。", kws: ["江协科技 STM32 USART串口", "江协科技 STM32 RS485", "江协科技 CAN总线入门教程"] },
            { id: "c9-b2", level: "mid", label: "工业常见补充", title: "Modbus RTU 通信协议零基础入门", desc: "看完对比摆闸 7E..7A 协议，你会发现所有串口主从协议套路几乎一样！", kws: ["Modbus RTU协议 零基础入门"] }
          ],
          univ: [
            { id: "c9-u1", level: "lab", label: "远期拔高 Lab", prereq: "前置：会写基本 C 或 Python 后再来挑战。", title: "UC Berkeley CS61C（Great Ideas in Computer Architecture）", desc: "彻底吃透计算机底层硬件、总线与芯片如何和外设“对话”。", links: [{ label: "cs61c.org ↗", href: "https://cs61c.org/" }] }
          ],
          quizBasic: [
            { id: "c9-qb1", q: "1. 用自己的话比喻：什么时候选 RS-232，什么时候选 RS-485？", hint: "桌子旁只连 1 台选 232（简单）；走廊一排连 10 台、线又长选 485（省线抗干扰）。" },
            { id: "c9-qb2", q: "2. 9600 8N1 里的 “9600” 是什么意思？如果 10.86 配 19200 而对面的 2RD 读头却是 38400 会怎样？", hint: "双方语速（每秒传 9600 格信号）；语速对不上，收到的全是一堆乱码/废帧。" }
          ],
          quizAdv: [
            { id: "c9-qa1", q: "1. 走廊 10 台摆闸走 RS-485 串联，“偶尔乱码”和“两台一起回话撞车”分别最像哪两个毛病？", hint: "乱码常见于首尾漏接 120Ω 电阻（电波回音）或没共地；撞车常见于两台地址设成了同一个编号。" },
            { id: "c9-qa2", q: "2. 摆闸说明书说 3.4.4 命令在经典 CAN 下不能用，用一句话向老板解释原因。", hint: "普通小货车一次最多拉 8 箱货，而 3.4.4 一句话太长装不下。" }
          ],
          projects: [
            { tier: "基础级 · 20 分钟", cls: "", badge: "b-green", title: "在 04 组包器里亲手“拼 3 条消息”", goal: "打开协议笔记的《04 组包与解析器》，点点看字节和校验怎么变。", checks: [["c9-p1a", "选中查询状态，核对算出 7E 04 21 01 30 14 04 7A"], ["c9-p1b", "故意把 BCC 改错送去解析器，看它报红错在哪"]] },
            { tier: "中等级 · 半天", cls: "mid", badge: "b-blue", title: "整理 10.86 的 5 个串口接线对照表", goal: "核对 `ttyS0/S2/S3/S4/S5` 各自接什么设备、波特率多少、哪两个读头不对称。", checks: [["c9-p2a", "写清 Door1/Door2 的 FR 与 2RD 对应关系"], ["c9-p2b", "标出 `ttyS3=19200` 与 `ttyS4=38400` 防踩坑"]] },
            { tier: "提高级 · 2~3 天", cls: "high", badge: "b-violet", title: "模拟 3 台闸机 RS-485 点名轮询", goal: "建 3 个假闸机（21/22/23 号），主程序依次一问一答轮询并检测离线与撞号。", checks: [["c9-p3a", "实现超时跳过，1 台断电不卡死其他 2 台"], ["c9-p3b", "故意把两台设为同号，打印“地址冲突告警”"]] }
          ]
        },

        /* ==================== 第 10 章：Python 串口类（并行读写） ==================== */
        {
          id: "ch10", short: "10 python串口和并发读写", title: "第 10 章 · python串口和并发读写（pyserial）", badge: "L5 并发控制", color: "#0f766e",
          subtitle: "专门攻克“怎么用 Python 同时稳稳地收、稳稳地发串口数据”：打开参数、timeout 防卡死、独立读线程 + 写锁 + 收件箱队列",
          analogy: "如果只用一个线程读写串口，就像一个人<strong>一边打电话一边自己记笔记</strong>，光等对方说话就什么都干不了；<strong>并行读写</strong>就是派 <strong>1 个专职“耳朵”线程</strong>一直听并把收到的消息扔进收件箱（<code>Queue</code>），业务层想发命令时先拿<strong>“唯一话筒锁（<code>Lock</code>）”</strong>再发，互不打架也不漏字！",
          conceptText: [
            "<strong>打开串口 4 个必写参数</strong>：<code>port</code>（如 <code>COM3</code> 或 <code>/dev/ttyS2</code>）、<code>baudrate</code>（如 <code>9600</code>）、<code>timeout=0.1</code>（<strong>绝别不设！</strong>）、以及默认 <code>8N1</code>。",
            "<strong>免插硬件也能练的神器</strong>：pySerial 自带 <code>serial.serial_for_url(\"loop://\", timeout=0.1)</code>，发出去什么立刻原地回什么，没板子也能真跑测！",
            "<strong>并发黄金铁律（读专一、写加锁）</strong>：① 只开 <strong>1 条后台读线程</strong>负责 <code>ser.read()</code>，把字节拼成完整帧后 <code>put()</code> 进队列；② 任何地方想 <code>ser.write()</code>，都必须用 <code>with self.tx_lock:</code> 排队发送，防止两条指令字节插花混在一起！",
            "<strong>停机要优雅</strong>：用 <code>threading.Event()</code> 当停止旗子，关闭时先立旗子 → <code>thread.join()</code> → <code>ser.close()</code>，别直接硬拔句柄报错。"
          ],
          conceptTable: {
            head: ["pyserial / 并发零件", "生活类比", "不这么做的后果"],
            rows: [
              ["serial.Serial(..., timeout=0.1)", "每 0.1 秒抬头看一眼", "不设 timeout 会死死卡在 read()，连 Ctrl+C 都退不出"],
              ["serial.serial_for_url('loop://')", "对着镜子自说自话练习", "没有真实 COM 口时也能 100% 跑通调试代码"],
              ["threading.Thread(daemon=True)", "专职接听的后台耳朵", "主界面/业务层发命令时不会漏掉门控板主动上报"],
              ["threading.Lock()", "对讲机唯一发射按钮", "两处同时 write() 会把 A 帧和 B 帧字节搅成一团"],
              ["queue.Queue()", "带锁的安全收件箱", "跨线程传完整报文，不会丢数据也不会改乱列表"]
            ]
          },
          extraHtml: `
            <div class="code-wrap" data-code-tabs>
              <div class="code-head">
                <div class="code-head-left"><span>串口并发读写骨架（Python / Go / C，跳过浏览器 TS）</span><div class="lang-tabs"><button type="button" class="lang-tab active" data-lang="py">Python (pyserial)</button><button type="button" class="lang-tab" data-lang="go">Go (goroutine)</button><button type="button" class="lang-tab" data-lang="c">C (Linux termios)</button></div></div>
                <button type="button" class="copy-kw" data-copy-active>复制当前代码</button>
              </div>
              <pre class="code-box active" data-lang="py" id="pyserialCode"><code>import queue, threading
import serial  # pip install pyserial

class SerialWorker:
    def __init__(self, url: str = "loop://", baudrate: int = 9600):
        self.ser = serial.serial_for_url(url, baudrate=baudrate, timeout=0.1)
        self.tx_lock = threading.Lock()     # 发送锁：防止多线程写字节交错
        self.rx_queue = queue.Queue()       # 线程安全收件箱
        self.stop_evt = threading.Event()
        self.rx_thread = threading.Thread(target=self._read_loop, daemon=True)

    def start(self):
        self.rx_thread.start()

    def send(self, data: bytes):
        with self.tx_lock:
            self.ser.write(data)

    def _read_loop(self):
        while not self.stop_evt.is_set():
            chunk = self.ser.read(self.ser.in_waiting or 1)
            if chunk:
                self.rx_queue.put(chunk)    # 实际项目先放进 bytearray 按 7E..7A 拆帧

    def close(self):
        self.stop_evt.set()
        self.rx_thread.join(timeout=1.0)
        self.ser.close()</code></pre>
              <pre class="code-box" data-lang="go" id="ch10GoCode"><code>package main

import (
	"fmt"
	"io"
	"sync"
)

type SerialWorker struct {
	rw     io.ReadWriteCloser
	txLock sync.Mutex   // 发送锁：防止多 goroutine 写字节交错
	RxChan chan []byte  // 线程安全收件箱
	done   chan struct{}
	wg     sync.WaitGroup
}

func NewSerialWorker(rw io.ReadWriteCloser) *SerialWorker {
	return &amp;SerialWorker{rw: rw, RxChan: make(chan []byte, 32), done: make(chan struct{})}
}

func (w *SerialWorker) Start() {
	w.wg.Add(1)
	go func() {
		defer w.wg.Done()
		buf := make([]byte, 256)
		for {
			n, err := w.rw.Read(buf)
			if n &gt; 0 {
				pkt := append([]byte(nil), buf[:n]...)
				select {
				case w.RxChan &lt;- pkt:
				case &lt;-w.done:
					return
				}
			}
			if err != nil {
				return
			}
		}
	}()
}

func (w *SerialWorker) Send(data []byte) error {
	w.txLock.Lock()
	defer w.txLock.Unlock()
	_, err := w.rw.Write(data)
	return err
}

func (w *SerialWorker) Close() {
	close(w.done)
	_ = w.rw.Close()
	w.wg.Wait()
}

type pipeRWC struct {
	*io.PipeReader
	*io.PipeWriter
}

func (p pipeRWC) Close() error {
	_ = p.PipeWriter.Close()
	return p.PipeReader.Close()
}

// 本机用内存管道测试（实际接串口时替换为 serial.OpenPort）
func main() {
	r, wr := io.Pipe()
	w := NewSerialWorker(pipeRWC{r, wr})
	w.Start()
	go func() { _ = w.Send([]byte{0x7E, 0x04, 0x21, 0x7A}) }()
	got := &lt;-w.RxChan
	w.Close()
	fmt.Printf("GOT: % x\\n", got)
}</code></pre>
              <pre class="code-box" data-lang="c" id="ch10CCode"><code>/* Linux / RK3566 端串口并发骨架（编译: gcc tty_worker.c -pthread -o tty_worker） */
#include &lt;fcntl.h&gt;
#include &lt;pthread.h&gt;
#include &lt;stdint.h&gt;
#include &lt;termios.h&gt;
#include &lt;unistd.h&gt;

static int tty_fd = -1;
static pthread_mutex_t tx_lock = PTHREAD_MUTEX_INITIALIZER;

static int open_tty_9600_8n1(const char *dev) {
    int fd = open(dev, O_RDWR | O_NOCTTY); /* 例如 /dev/ttyS2 */
    if (fd &lt; 0) return -1;
    struct termios opt;
    tcgetattr(fd, &amp;opt);
    cfmakeraw(&amp;opt);
    cfsetispeed(&amp;opt, B9600);
    cfsetospeed(&amp;opt, B9600);
    opt.c_cflag = (opt.c_cflag &amp; ~CSIZE) | CS8 | CLOCAL | CREAD;
    opt.c_cc[VMIN] = 0;
    opt.c_cc[VTIME] = 1;                   /* 0.1 秒超时，防 read() 死锁 */
    tcsetattr(fd, TCSANOW, &amp;opt);
    return fd;
}

static ssize_t safe_write(const uint8_t *data, size_t n) {
    pthread_mutex_lock(&amp;tx_lock);          /* 写加锁，防多线程字节交错 */
    ssize_t ret = write(tty_fd, data, n);
    pthread_mutex_unlock(&amp;tx_lock);
    return ret;
}

static void *read_loop(void *arg) {
    (void)arg;
    uint8_t buf[128];
    while (1) {
        ssize_t n = read(tty_fd, buf, sizeof(buf));
        if (n &gt; 0) { /* 将 buf[0..n) 送入环形缓冲按 7E..7A 拆帧 */ }
    }
    return NULL;
}</code></pre>
            </div>`,
          svgCaption: "图 10-1：Python 串口双工并行读写模型（单读线程收进 Queue + Lock 护住并发写 + 业务层安心发号施令）。",
          svg: `<svg viewBox="0 0 880 156" xmlns="http://www.w3.org/2000/svg">
            <defs><marker id="ar10" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#0f766e"/></marker></defs>
            <rect x="16" y="22" width="182" height="112" rx="7" fill="#eff6ff" stroke="#2563eb" stroke-width="1.5"/>
            <text x="107" y="54" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1d4ed8">主线程 / 业务层</text>
            <text x="107" y="76" text-anchor="middle" font-size="9.8" fill="#334155">发送查询 / 开门指令</text>
            <text x="107" y="96" text-anchor="middle" font-size="9.8" fill="#334155">非阻塞读取收件箱</text>
            <text x="107" y="116" text-anchor="middle" font-size="9" fill="#64748b">绝不直接碰 ser.read()</text>

            <rect x="262" y="18" width="222" height="48" rx="7" fill="#fffbeb" stroke="#d97706" stroke-width="1.5"/>
            <text x="373" y="38" text-anchor="middle" font-size="10.8" font-weight="800" fill="#b45309">tx_lock 写保护锁</text>
            <text x="373" y="55" text-anchor="middle" font-size="9.4" fill="#475569">一次只许一条指令调用 ser.write()</text>

            <rect x="262" y="90" width="222" height="48" rx="7" fill="#eef7f3" stroke="#2b7a62" stroke-width="1.5"/>
            <text x="373" y="110" text-anchor="middle" font-size="10.8" font-weight="800" fill="#1b664f">rx_queue 安全队列</text>
            <text x="373" y="127" text-anchor="middle" font-size="9.4" fill="#475569">专职读线程 → 拆好帧放进去</text>

            <rect x="546" y="22" width="160" height="112" rx="7" fill="#f0fdfa" stroke="#0f766e" stroke-width="1.6"/>
            <text x="626" y="50" text-anchor="middle" font-size="11.2" font-weight="800" fill="#0f766e">serial.Serial</text>
            <text x="626" y="72" text-anchor="middle" font-size="9.6" font-family="Consolas,monospace" fill="#334155">timeout = 0.1</text>
            <text x="626" y="92" text-anchor="middle" font-size="9.4" fill="#475569">Thread: _read_loop</text>
            <text x="626" y="112" text-anchor="middle" font-size="9.4" fill="#475569">stop_evt 优雅退出</text>

            <rect x="752" y="42" width="112" height="72" rx="7" fill="#f8fafc" stroke="#64748b" stroke-width="1.5"/>
            <text x="808" y="72" text-anchor="middle" font-size="10.8" font-weight="800" fill="#0f172a">硬件串口</text>
            <text x="808" y="93" text-anchor="middle" font-size="9.5" font-family="Consolas,monospace" fill="#475569">COM3 / ttyS2</text>

            <line x1="198" y1="42" x2="260" y2="42" stroke="#d97706" stroke-width="1.6" marker-end="url(#ar10)"/>
            <line x1="484" y1="42" x2="544" y2="42" stroke="#d97706" stroke-width="1.6" marker-end="url(#ar10)"/>
            <line x1="546" y1="114" x2="486" y2="114" stroke="#1b664f" stroke-width="1.6" marker-end="url(#ar10)"/>
            <line x1="262" y1="114" x2="200" y2="114" stroke="#1b664f" stroke-width="1.6" marker-end="url(#ar10)"/>
            <line x1="706" y1="68" x2="750" y2="68" stroke="#0f766e" stroke-width="1.6" marker-end="url(#ar10)"/>
            <line x1="752" y1="88" x2="708" y2="88" stroke="#0f766e" stroke-width="1.6" marker-end="url(#ar10)"/>
          </svg>`,
          articles: [
            { id: "c10-a1", level: "zero", label: "官方文档", title: "pySerial 官方文档（含 Short Intro 与 `loop://` URL）", desc: "最省心的参考站：API 参数、扫描 COM 口（`list_ports`）和免硬件回环都在这里。", links: [{ label: "pyserial.readthedocs.io ↗", href: "https://pyserial.readthedocs.io/en/latest/" }] },
            { id: "c10-a2", level: "zero", label: "官方中文", title: "Python 官方中文《`queue` 同步队列模块》", desc: "看完就明白多线程之间怎么用 `put / get(timeout)` 安全传数据，再也不怕竞争报错。", links: [{ label: "queue 中文文档 ↗", href: "https://docs.python.org/zh-cn/3/library/queue.html" }] }
          ],
          bili: [
            { id: "c10-b1", level: "zero", label: "强烈推荐", title: "Python pyserial 串口通信与多线程上位机", desc: "先看怎么打开 COM 口和设 timeout，再看如何配合 threading 做不卡死的收发。", kws: ["Python pyserial 串口通信 多线程", "Python threading queue 生产者消费者"] }
          ],
          univ: [
            { id: "c10-u1", level: "lab", label: "远期拔高 Lab", prereq: "前置：熟练编程、理解线程锁和队列后再挑战（Go 语言并发思维与 Python 互通）。", title: "MIT 6.5840（Distributed Systems）", desc: "把并发、锁、超时和故障容错练成肌肉记忆的殿堂级 Lab。", links: [{ label: "pdos.csail.mit.edu/6.5840 ↗", href: "https://pdos.csail.mit.edu/6.5840/" }] },
            { id: "c10-u2", level: "lab", label: "远期拔高 Lab", prereq: "前置：懂 C 语言和操作系统基础。", title: "MIT 6.1810（Operating System Engineering）", desc: "彻底明白设备文件读写与阻塞/非阻塞 IO 在内核里是怎么发生的。", links: [{ label: "pdos.csail.mit.edu/6.1810 ↗", href: "https://pdos.csail.mit.edu/6.1810/" }] }
          ],
          quizBasic: [
            { id: "c10-qb1", q: "1. 为什么用 `serial.Serial()` 打开串口时强烈建议写 `timeout=0.1`（而不是留空）？", hint: "留空默认永远阻塞；对面没发东西时，读线程会卡死且无法响应停止旗子 `stop_evt`。" },
            { id: "c10-qb2", q: "2. 如果业务代码同时开了两个线程都去调 `ser.write()`，不加 `Lock` 会发生什么？", hint: "甲帧发了一半被乙帧插队，线缆上出现拼坏的垃圾字节，门控板校验直接失败丢弃。" }
          ],
          quizAdv: [
            { id: "c10-qa1", q: "1. 为什么在 RS-485 半双工总线上，“并行读写”依然不能让两台从站同时回复，或主站还没等上条回执就猛发下一条？", hint: "软件上读/写线程并行是为了界面不卡和随时监听；物理上 RS-485 只有一对 A/B 线，同一瞬间只能有一方说话（需用请求队列串行等回执）。" },
            { id: "c10-qa2", q: "2. 在读线程里为什么不能直接 `frame = ser.read(8)` 就当作收到完整一条摆闸命令？", hint: "串口也可能一次只到 3 字节、或前面沾着半条旧废帧；正确做法是先入 `bytearray`，按 `0x7E / DataLen / BCC / 0x7A` 状态机切出整帧。" }
          ],
          projects: [
            { tier: "基础级 · 20 分钟", cls: "", badge: "b-green", title: "用 `loop://` 免硬件跑通首次收发", goal: "安装 `pyserial`，用 `serial_for_url('loop://')` 发出 `b'\\x7e\\x04\\x21'` 并打印读回结果。", checks: [["c10-p1a", "成功装上 pyserial 并跑通 loop:// 收发"], ["c10-p1b", "学会用 `serial.tools.list_ports.comports()` 枚举本机串口"]] },
            { tier: "中等级 · 半天", cls: "mid", badge: "b-blue", title: "跑通上面 `SerialWorker` 并行类", goal: "主线程每隔 0.2 秒发 1 次帧，后台读线程持续收进队列，最后优雅 `close()` 不报异常。", checks: [["c10-p2a", "起 2 个线程并发调用 `send()` 共 20 次不交错"], ["c10-p2b", "主线程从 `rx_queue.get(timeout=1)` 收齐全部 20 份"]] },
            { tier: "提高级 · 2~3 天", cls: "high", badge: "b-violet", title: "加上 `7E..7A` 帧解析与超时重发", goal: "把碎片字节流塞进读线程里的 `bytearray` 缓冲，拆出完整摆闸帧并验证 BCC 异或校验。", checks: [["c10-p3a", "故意一次只塞 1 字节也能正确还原完整帧"], ["c10-p3b", "模拟门控板不回话时自动超时重试 2 次后记告警"]] }
          ]
        }
      ];

      // ==================== 状态管理 ====================
      function loadState() {
        try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{"checks":{},"answers":{}}'); }
        catch { return { checks: {}, answers: {} }; }
      }
      let state = loadState();
      function saveState() {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
        updateAllProgress();
      }
      function chapterCheckIds(ch) {
        return [
          ...ch.articles.map(x => x.id),
          ...ch.bili.map(x => x.id),
          ...ch.univ.map(x => x.id),
          ...ch.quizBasic.map(x => x.id),
          ...ch.quizAdv.map(x => x.id),
          ...ch.projects.flatMap(p => p.checks.map(c => c[0]))
        ];
      }
      const ALL_IDS = CHAPTERS.flatMap(chapterCheckIds);
      const TOTAL_QUIZ = CHAPTERS.reduce((s, c) => s + c.quizBasic.length + c.quizAdv.length, 0);
      const TOTAL_PROJ = CHAPTERS.reduce((s, c) => s + c.projects.length, 0);
      const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
      const md = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");

      // ==================== 渲染逻辑 ====================
      const viewSelect = document.getElementById("viewSelect");
      const prevViewBtn = document.getElementById("prevViewBtn");
      const nextViewBtn = document.getElementById("nextViewBtn");
      const viewRoot = document.getElementById("viewRoot");
      const VIEW_ORDER = ["overview", ...CHAPTERS.map(c => c.id)];

      viewSelect.innerHTML = `<option value="overview">00 总览</option>` +
        CHAPTERS.map(c => `<option value="${c.id}">${esc(c.short)}</option>`).join("");

      function renderTaskItems(items) {
        return `<div class="task-list">` + items.map(item => {
          const done = !!state.checks[item.id];
          const lvlCls = item.level === "lab" ? "lvl-lab" : (item.level === "mid" ? "lvl-mid" : "lvl-zero");
          const tagHtml = item.label ? `<span class="lvl-tag ${lvlCls}">${esc(item.label)}</span>` : "";
          const prereqHtml = item.prereq ? `<p class="task-meta">前置门槛：${md(item.prereq)}</p>` : "";
          const links = (item.links || []).map(l =>
            `<a class="link-pill" href="${esc(l.href)}"${l.local ? "" : ' target="_blank" rel="noopener noreferrer"'}>${esc(l.label)}</a>`
          ).join("");
          const kws = (item.kws || []).map(k =>
            `<button type="button" class="copy-kw" data-copy="${esc(k)}">复制搜：${esc(k)}</button>`
          ).join("");
          return `<div class="task-item${done ? " done" : ""}" data-wrap="${item.id}">
            <input type="checkbox" class="chk" data-chk="${item.id}"${done ? " checked" : ""} />
            <div class="task-body">
              <div class="task-title">${tagHtml}${md(item.title)}</div>
              <p class="task-desc">${md(item.desc)}</p>
              ${prereqHtml}
              <div class="task-links">${links}${kws}</div>
            </div>
          </div>`;
        }).join("") + `</div>`;
      }

      function renderQuizItems(items, isAdv) {
        return items.map(item => {
          const done = !!state.checks[item.id];
          const ans = state.answers[item.id] || "";
          return `<div class="quiz-card${isAdv ? " adv" : ""}${done ? " done" : ""}" data-wrap="${item.id}">
            <div class="quiz-head">
              <div class="quiz-q">${md(item.q)}</div>
              <label style="display:flex;align-items:center;gap:4px;font-size:11.4px;color:var(--muted);white-space:nowrap;cursor:pointer;">
                <input type="checkbox" class="chk" data-chk="${item.id}"${done ? " checked" : ""} />懂了
              </label>
            </div>
            <textarea class="quiz-area" data-ans="${item.id}" placeholder="试着用自己的大白话写两句（自动保存在本地）...">${esc(ans)}</textarea>
            <details class="hint"><summary>看一句白话提示</summary><p>${md(item.hint)}</p></details>
          </div>`;
        }).join("");
      }

      function renderOverviewHtml() {
        const cards = CHAPTERS.map((ch, idx) => `<div class="ch-card${idx === CHAPTERS.length - 1 ? " span-wide" : ""}" data-jump="${ch.id}" style="border-top-color:${ch.color};">
          <div class="ch-card-head"><span class="ch-card-title">${esc(ch.short)}</span><span class="badge b-green">${esc(ch.badge)}</span></div>
          <p class="ch-card-desc">${esc(ch.subtitle)}</p>
          <div class="progress-track"><div class="progress-fill" id="bar-${ch.id}"></div></div>
          <div class="ch-card-foot"><span id="txt-${ch.id}">0 / 0 项</span><span id="pct-${ch.id}">0%</span></div>
        </div>`).join("");

        return `<section class="view active" id="view-overview">
          <div class="card card-hero" id="ov-hero">
            <div class="eyebrow">TOP-DOWN ROADMAP · 10 CHAPTERS × 6 MODULES · UNIVERSITY LABS PRESERVED</div>
            <h1>英琥闸机技术成长路线（零基础十章定制版）</h1>
            <p>按你的实际学习目标细化为 <strong>10 章由上到下的全链路</strong>：从 <strong>HTTP/REST、Linux 运维、鉴权安全</strong>，经过 <strong>网络协议、TCP Socket、pythonjson和比特类型、比特流互转、串口基础、RS-232/485 串口协议</strong>，再到压轴的 <strong>python串口和并发读写</strong>。每章依旧坚持<strong>大白话 + 完整 6 件套 + 保留高校 Lab 课</strong>！</p>
            <div class="kpi-grid">
              <div class="kpi"><div class="kpi-l">全局打卡进度</div><div class="kpi-v" id="ovPct">0%</div><div class="kpi-s" id="ovCount">0 / 0 项</div></div>
              <div class="kpi"><div class="kpi-l">独立学习章节</div><div class="kpi-v">${CHAPTERS.length} 章</div><div class="kpi-s">接口 → 比特流 → 串口基础 → 并发读写</div></div>
              <div class="kpi"><div class="kpi-l">白话练习题</div><div class="kpi-v">${TOTAL_QUIZ} 题</div><div class="kpi-s">${TOTAL_QUIZ / 2} 基础 + ${TOTAL_QUIZ / 2} 提高</div></div>
              <div class="kpi"><div class="kpi-l">梯度实战任务</div><div class="kpi-v">${TOTAL_PROJ} 项</div><div class="kpi-s">基础级 15 分钟可跑通</div></div>
            </div>
          </div>

          <div class="card" id="ov-chapters">
            <h2><span>十大章节进度面板（每章自带完整 6 件套，点击直达）</span><span class="badge b-blue">实时保存</span></h2>
            <div class="ch-grid">${cards}</div>
          </div>

          <div class="card" id="ov-order">
            <h2><span>怎么学最不痛苦？（两遍法路线图）</span><span class="badge b-green">强烈推荐</span></h2>
            <div class="callout info">
              <strong>第一遍（先脱离小白，约 4 周）：</strong>按 <code>01 → 10</code> 每章只刷 <span class="lvl-tag lvl-zero">零基础先看</span> + <strong>基础题</strong> + <strong>基础级 15 分钟小练习</strong>（如第 6 章跑 JSON/bytes、第 7 章跑 8N1 Demo、第 8 章认 COM 口、第 10 章用 <code>loop://</code>），所有 <span class="lvl-tag lvl-lab">远期拔高 Lab</span> 先跳过！<br>
              <strong>第二遍（打穿底层）：</strong>需要写稳定现场程序时，再回头补齐每章的 <strong>提高题 + 中/高级实战 + 高校 Lab 课</strong>（如 <code>CS144</code>、<code>CS161</code>、<code>Data Lab</code>）。
            </div>
          </div>
        </section>`;
      }

      function renderChapterHtml(ch, idx) {
        const prev = idx > 0 ? CHAPTERS[idx - 1] : null;
        const next = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;
        const tblHead = ch.conceptTable.head.map(h => `<th>${esc(h)}</th>`).join("");
        const tblRows = ch.conceptTable.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("");
        const projs = ch.projects.map(p => `<div class="proj-tier ${p.cls}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="proj-title">${md(p.title)}</span>
            <span class="badge ${p.badge}">${esc(p.tier)}</span>
          </div>
          <p class="proj-goal">${md(p.goal)}</p>
          ${p.checks.map(([cid, label]) => {
            const done = !!state.checks[cid];
            return `<label class="subcheck${done ? " done" : ""}" data-wrap="${cid}">
              <input type="checkbox" data-chk="${cid}"${done ? " checked" : ""} /><span>${md(label)}</span>
            </label>`;
          }).join("")}
        </div>`).join("");

        return `<section class="view" id="view-${ch.id}">
          <div class="card card-hero" id="${ch.id}-concept" style="border-top-color:${ch.color};">
            <div class="eyebrow">${esc(ch.badge)} · CHAPTER ${String(idx + 1).padStart(2, "0")} · 零基础 6 件套</div>
            <h1>${esc(ch.title)}</h1>
            <p style="color:var(--muted);">${esc(ch.subtitle)}</p>
            <div class="callout warn"><strong>一句话生活类比：</strong>${ch.analogy}</div>
            <h2><span><span class="sec-tag">01</span>概念入门（大白话 · 翻译表 · 图）</span><span class="mono" id="hdr-${ch.id}">0%</span></h2>
            <ul>${ch.conceptText.map(t => `<li>${t}</li>`).join("")}</ul>
            <div class="table-wrap"><table><thead><tr>${tblHead}</tr></thead><tbody>${tblRows}</tbody></table></div>
            ${ch.extraHtml || ""}
            <div class="svg-box">${ch.svg}<div class="svg-caption">${esc(ch.svgCaption)}</div></div>
            ${(ch.extraSvgs || []).map(s => `<div class="svg-box">${s.svg}<div class="svg-caption">${esc(s.caption)}</div></div>`).join("")}
            ${ch.photos ? `<div class="photo-section-title"><span>${esc(ch.photoTitle || "实物参考图鉴")}</span><span class="badge b-blue">离线本地图 · ${ch.photos.length} 张</span></div>
              <div class="photo-grid">${ch.photos.map(ph => `<figure class="photo-card">
                <img class="photo-thumb" src="${esc(ph.src)}" alt="${esc(ph.title)}" data-zoom-src="${esc(ph.src)}" data-zoom-cap="${esc(ph.title + " — " + ph.desc)}" />
                <figcaption class="photo-cap">
                  <div class="photo-cap-head"><span>${esc(ph.title)}</span><span class="photo-cap-zoom">点击放大</span></div>
                  <div class="photo-cap-desc">${esc(ph.desc)}</div>
                </figcaption>
              </figure>`).join("")}</div>` : ""}
          </div>

          <div class="grid-2">
            <div class="card" id="${ch.id}-articles">
              <h2><span><span class="sec-tag">02</span>预习文章（中文精简）</span><span class="badge b-green">${ch.articles.length} 组</span></h2>
              ${renderTaskItems(ch.articles)}
            </div>
            <div class="card" id="${ch.id}-bili">
              <h2><span><span class="sec-tag">03</span>初级网课（B 站入门全面）</span><span class="badge b-amber">${ch.bili.length} 套</span></h2>
              ${renderTaskItems(ch.bili)}
            </div>
          </div>

          <div class="card" id="${ch.id}-univ">
            <h2><span><span class="sec-tag">04</span>提升网课（国外高校 Lab 级 · 全部保留）</span><span class="badge b-violet">${ch.univ.length} 门</span></h2>
            ${renderTaskItems(ch.univ)}
          </div>

          <div class="card" id="${ch.id}-quiz">
            <h2><span><span class="sec-tag">05</span>题目练习（理论基础 + 提高）</span><span class="badge b-blue">2 基础 + 2 提高</span></h2>
            <div class="grid-2" style="margin-bottom:0;">
              <div><h3>基础题（先用大白话说清）</h3>${renderQuizItems(ch.quizBasic, false)}</div>
              <div><h3>提高题（遇到现场问题怎么想）</h3>${renderQuizItems(ch.quizAdv, true)}</div>
            </div>
          </div>

          <div class="card" id="${ch.id}-proj">
            <h2><span><span class="sec-tag">06</span>编程 / 项目实战（基础 → 中等 → 提高）</span><span class="badge b-green">3 级梯度</span></h2>
            <div class="grid-3">${projs}</div>
          </div>

          <div class="ch-pager">
            ${prev ? `<button type="button" class="btn" data-jump="${prev.id}">← 上一章：${esc(prev.short)}</button>` : `<button type="button" class="btn" data-jump="overview">← 返回总览</button>`}
            ${next ? `<button type="button" class="btn" data-jump="${next.id}">下一章：${esc(next.short)} →</button>` : `<button type="button" class="btn" data-jump="overview">返回总览 ↗</button>`}
          </div>
        </section>`;
      }

      function renderAll() {
        viewRoot.innerHTML = renderOverviewHtml() + CHAPTERS.map(renderChapterHtml).join("");
        updateAllProgress();
      }

      function updateAllProgress() {
        const total = ALL_IDS.length;
        const done = ALL_IDS.filter(id => state.checks[id]).length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        set("sideProgText", `${pct}%`);
        const spb = document.getElementById("sideProgBar");
        if (spb) spb.style.width = `${pct}%`;
        set("ovPct", `${pct}%`);
        set("ovCount", `${done} / ${total} 项`);
        CHAPTERS.forEach(ch => {
          const ids = chapterCheckIds(ch);
          const d = ids.filter(id => state.checks[id]).length;
          const p = ids.length ? Math.round((d / ids.length) * 100) : 0;
          set(`txt-${ch.id}`, `${d} / ${ids.length} 项`);
          set(`pct-${ch.id}`, `${p}%`);
          set(`hdr-${ch.id}`, `${d}/${ids.length} (${p}%)`);
          const bar = document.getElementById(`bar-${ch.id}`);
          if (bar) bar.style.width = `${p}%`;
        });
      }

      // ==================== 侧栏与交互 ====================
      const outlineNav = document.getElementById("outlineNav");
      const sidebar = document.getElementById("sidebar");
      const navMask = document.getElementById("navMask");

      function renderOutline(viewId) {
        const items = viewId === "overview"
          ? [["ov-hero", "全局总览与 KPI"], ["ov-chapters", "十大章节进度面板"], ["ov-order", "两遍法学习建议"]]
          : [
              [`${viewId}-concept`, "01 概念入门（类比+表+图）"],
              [`${viewId}-articles`, "02 预习文章（中文）"],
              [`${viewId}-bili`, "03 初级网课（B 站）"],
              [`${viewId}-univ`, "04 提升网课（高校 Lab）"],
              [`${viewId}-quiz`, "05 理论基础 + 提高题"],
              [`${viewId}-proj`, "06 三级编程 / 项目"]
            ];
        outlineNav.innerHTML = `<div class="outline-group-title">本章六件套大纲</div>` +
          items.map(([id, lbl], i) => `<a class="outline-link${i === 0 ? " active" : ""}" href="#${id}" data-target="${id}">${esc(lbl)}</a>`).join("");
      }

      function switchView(viewId) {
        const valid = viewId === "overview" || CHAPTERS.some(c => c.id === viewId);
        if (!valid) viewId = "overview";
        viewSelect.value = viewId;
        const idx = VIEW_ORDER.indexOf(viewId);
        prevViewBtn.disabled = idx <= 0;
        nextViewBtn.disabled = idx >= VIEW_ORDER.length - 1;
        document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === `view-${viewId}`));
        renderOutline(viewId);
        history.replaceState(null, "", `#${viewId}`);
        sidebar.classList.remove("open"); navMask.classList.remove("open");
        window.scrollTo({ top: 0 });
      }

      async function copyText(text, btn) {
        try { await navigator.clipboard.writeText(text); }
        catch {
          const ta = document.createElement("textarea");
          ta.value = text; document.body.appendChild(ta); ta.select();
          document.execCommand("copy"); ta.remove();
        }
        const orig = btn.textContent;
        btn.textContent = "已复制 ✓";
        setTimeout(() => btn.textContent = orig, 1100);
      }

      viewSelect.addEventListener("change", () => switchView(viewSelect.value));
      prevViewBtn.addEventListener("click", () => {
        const idx = VIEW_ORDER.indexOf(viewSelect.value);
        if (idx > 0) switchView(VIEW_ORDER[idx - 1]);
      });
      nextViewBtn.addEventListener("click", () => {
        const idx = VIEW_ORDER.indexOf(viewSelect.value);
        if (idx < VIEW_ORDER.length - 1) switchView(VIEW_ORDER[idx + 1]);
      });
      document.addEventListener("click", e => {
        const zoomImg = e.target.closest("[data-zoom-src]");
        if (zoomImg) { openLightbox(zoomImg.dataset.zoomSrc, zoomImg.dataset.zoomCap || ""); return; }
        const jmp = e.target.closest("[data-jump]");
        if (jmp) { switchView(jmp.dataset.jump); return; }
        const langTab = e.target.closest(".lang-tab");
        if (langTab) {
          const wrap = langTab.closest("[data-code-tabs]");
          if (!wrap) return;
          const lang = langTab.dataset.lang;
          wrap.querySelectorAll(".lang-tab").forEach(b => b.classList.toggle("active", b === langTab));
          wrap.querySelectorAll("pre.code-box[data-lang]").forEach(pre => pre.classList.toggle("active", pre.dataset.lang === lang));
          return;
        }
        const kwBtn = e.target.closest(".copy-kw");
        if (!kwBtn) return;
        if (kwBtn.hasAttribute("data-copy-active")) {
          const wrap = kwBtn.closest("[data-code-tabs]");
          const activePre = wrap && wrap.querySelector("pre.code-box.active");
          if (activePre) copyText(activePre.innerText, kwBtn);
        } else if (kwBtn.dataset.copyTarget) {
          const target = document.getElementById(kwBtn.dataset.copyTarget);
          if (target) copyText(target.innerText, kwBtn);
        } else if (kwBtn.dataset.copy) {
          copyText(kwBtn.dataset.copy, kwBtn);
        }
      });
      outlineNav.addEventListener("click", e => {
        const a = e.target.closest(".outline-link");
        if (!a) return;
        e.preventDefault();
        outlineNav.querySelectorAll(".outline-link").forEach(x => x.classList.remove("active"));
        a.classList.add("active");
        const el = document.getElementById(a.dataset.target);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        sidebar.classList.remove("open"); navMask.classList.remove("open");
      });
      document.addEventListener("change", e => {
        const chk = e.target.closest("input[data-chk]");
        if (!chk) return;
        state.checks[chk.dataset.chk] = chk.checked;
        const wrap = document.querySelector(`[data-wrap="${chk.dataset.chk}"]`);
        if (wrap) wrap.classList.toggle("done", chk.checked);
        saveState();
      });
      document.addEventListener("input", e => {
        const ta = e.target.closest("textarea[data-ans]");
        if (!ta) return;
        state.answers[ta.dataset.ans] = ta.value;
        try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
      });
      document.getElementById("resetBtn").addEventListener("click", () => {
        if (!confirm("确定清空全部 10 章打卡勾选与答题草稿吗？")) return;
        state = { checks: {}, answers: {} };
        localStorage.removeItem(STORE_KEY);
        const cur = location.hash.replace("#", "") || "overview";
        renderAll();
        switchView(cur);
      });
      const lightbox = document.getElementById("lightbox");
      const lightboxImg = document.getElementById("lightboxImg");
      const lightboxCap = document.getElementById("lightboxCap");
      function openLightbox(src, cap) {
        lightboxImg.src = src;
        lightboxImg.alt = cap;
        lightboxCap.textContent = cap;
        lightbox.classList.add("open");
      }
      function closeLightbox() { lightbox.classList.remove("open"); }
      lightbox.addEventListener("click", e => { if (e.target === lightbox || e.target.id === "lightboxClose") closeLightbox(); });

      document.getElementById("menuBtn").addEventListener("click", () => { sidebar.classList.toggle("open"); navMask.classList.toggle("open"); });
      navMask.addEventListener("click", () => { sidebar.classList.remove("open"); navMask.classList.remove("open"); });
      document.addEventListener("keydown", e => {
        if (e.key === "Escape") { sidebar.classList.remove("open"); navMask.classList.remove("open"); closeLightbox(); }
      });
      const themeBtn = document.getElementById("themeBtn");
      themeBtn.addEventListener("click", () => {
        const html = document.documentElement;
        const dark = html.getAttribute("data-theme") === "dark";
        html.setAttribute("data-theme", dark ? "light" : "dark");
        themeBtn.textContent = dark ? "🌙 暗色" : "☀ 亮色";
      });

      renderAll();
      switchView(location.hash.replace("#", "") || "overview");
    })();
  

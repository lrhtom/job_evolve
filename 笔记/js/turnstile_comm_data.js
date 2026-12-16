/* 单门通信图的数据。报文仅供离线阅读，硬件接线示意与 eGate 上行事件分开标注。 */
(function () {
  "use strict";

  // 每条边按该段有依据的通信方式归类一次。线束只说明模型关系，动力线单列。
  const protocols = {
    http:    { label: "HTTP / HTTPS", color: "#0e7490", bg: "#cffafe" },
    tcp:     { label: "TCP", color: "#1d4ed8", bg: "#dbeafe" },
    lan:     { label: "以太网", color: "#475569", bg: "#e2e8f0" },
    rs232:   { label: "RS-232（配置）", color: "#00664c", bg: "#ccfbdd" },
    uart:    { label: "串口（制式待核）", color: "#3f7011", bg: "#ecfccb" },
    wg:      { label: "韦根", color: "#9d3a75", bg: "#fce7f3" },
    wired:   { label: "线束电信号", color: "#a54e08", bg: "#ffedd5" },
    unknown: { label: "接口待确认", color: "#685491", bg: "#f1ecfb" },
    power:   { label: "动力线（非通信）", color: "#a33439", bg: "#fee2e2" }
  };

  // 外侧节点分列，给每条连接的标签单独留一行。主控、门控的端口按上下顺序排列。
  const nodes = [
    { id: "cloud", x: 158, y: 55, title: "PrioTicket 票务服务", sub: "Supplier API v3.2 / 本地模拟" },
    { id: "ipc", x: 158, y: 166, title: "IPC 上位机", sub: "MY_IPC · 查票与核销", primary: "e-ipc-linux" },
    { id: "web", x: 158, y: 268, title: "浏览器", sub: "上位机页面 / 板载管理", primary: "e-web-linux" },
    { id: "panel", x: 158, y: 340, title: "ControlPanel 控制台", sub: "独立网络客户端" },
    { id: "lidar2d", x: 158, y: 412, title: "#042 二维激光雷达", sub: "CH-1 监听端口 · 选配" },
    { id: "m2rd", x: 158, y: 484, title: "#041 2RD 区域模块", sub: "串口接入 · 选配" },
    { id: "hmi", x: 158, y: 556, title: "#109 机内操作面板", sub: "本地操作 · 接口待核" },
    { id: "enc", x: 158, y: 628, title: "#019 位置编码器", sub: "门翼角度反馈" },
    { id: "feedback", x: 158, y: 700, title: "#039 零位 / #040 电流", sub: "两路检测功能" },
    { id: "lidar3d", x: 158, y: 772, title: "#043 三维激光雷达", sub: "独立雷达链路 · 选配" },
    { id: "radar", x: 158, y: 874, title: "#044 雷达处理板", sub: "选配 · 参考 3DGateDoor", partId: 44 },

    { id: "sw", x: 588, y: 55, w: 212, title: "#088 交换机", sub: "局域网帧转发 · 选配" },
    { id: "linux", x: 588, y: 288, w: 212, h: 148, title: "#001 Linux 主控板", sub: "GateAgent · RK3566",
      hub: "设备通信", primary: "e-ipc-linux", partId: 1 },
    { id: "td", x: 588, y: 624, w: 212, h: 126, title: "#005 TD 门控板", sub: "门翼运动与状态反馈",
      hub: "运动控制", primary: "e-linux-td", partId: 5 },
    { id: "collector", x: 588, y: 772, title: "#038 传感器采集板", sub: "汇总检测信号", primary: "e-collector-td", partId: 38 },
    { id: "ir", x: 588, y: 874, title: "#033 红外传感条", sub: "#034 防夹光幕 · 接法待核" },

    { id: "qr", x: 1018, y: 55, title: "#047 二维码扫描器", sub: "电子票入口" },
    { id: "card", x: 1018, y: 127, title: "#053 / #054 证件阅读器", sub: "身份证与护照 · 选配" },
    { id: "wg", x: 1018, y: 199, title: "#060 韦根转换模块", sub: "CH-1 配置 · 232 转韦根", primary: "e-linux-wg", partId: 60 },
    { id: "fr", x: 1018, y: 301, title: "#055 人脸识别终端", sub: "FR · 双门原型唤醒目标" },
    { id: "bio", x: 1018, y: 373, title: "#058 / #059 生物采集", sub: "指纹与虹膜 · 选配" },
    { id: "ledDriver", x: 1018, y: 445, title: "#067 LED 驱动板", sub: "上游接口待核", primary: "e-linux-led", partId: 67 },
    { id: "led", x: 1018, y: 547, title: "#061–#066 指示灯组", sub: "灯态与方向提示" },
    { id: "buzzer", x: 1018, y: 619, title: "#069 蜂鸣器", sub: "提示音与告警音" },
    { id: "driver", x: 1018, y: 691, title: "#018 电机驱动器", sub: "#007 驱动电路 · 可集成", primary: "e-td-driver", partId: 18 },
    { id: "motor", x: 1018, y: 793, title: "#017 直流电机", sub: "门翼执行机构" },
    { id: "emerg", x: 1018, y: 874, title: "#113 / #114 应急输入", sub: "紧急放行与消防信号" }
  ];

  // 每个示例单独复制。JSON 中不夹带注释、标题或另一条报文。
  function command(cmd, billno, msg, data) {
    return { cmd, billno, target: 33, source: 1, msg, data };
  }

  function report(cmd, billno, msg, data, status) {
    const packet = { cmd, billno, target: 1, source: 33, msg };
    if (status) packet.status = status;
    packet.data = data;
    return packet;
  }

  const heartbeat = command("HEART_BEAT", "20260206134157903", "Heartbeat", {});
  const heartbeatReply = { ...heartbeat, target: heartbeat.source, source: heartbeat.target, code: 200 };
  const scan = report("EVENT_QR_CODE", "20260912102538028", "Scan QR Code", { qr_code_content: "QR2026001" }, "success");
  const queryDoor = command("QUERY_DOOR_STATUS", "20260912102540000002", "Query Door Status", {});
  const faceVerify = report("EVENT_FACE_VERIFY", "20260912102538013", "Face Verify",
    { quality_score: 94, liveness_score: 0.98, similarity_score: 0.92 }, "success");
  const redeem = {
    api_version: "3.2",
    data: {
      kind: "redemption",
      redemption: {
        passcode: scan.data.qr_code_content, user_id: "GATE_01",
        force_entry: false, group_checkin: false, transaction_reference: scan.billno,
        location: { location_id: "SINGLE_GATE_1" }
      }
    }
  };
  const area = report("EVENT_AREA_OCCUPIED", "20260912102539001", "Event Area Occupied", [{ area: 8000, status: 1 }]);
  const led = command("SET_LED_STATUS", "20260912102540000003", "Set LED Status", [{ led: 1, status: 1 }, { led: 2, status: 1 }]);
  const sound = command("PLAY_BUZZER", "20260912102540000004", "Play Buzzer", { voice: 3 });
  const serials = {
    ttyS0: "门 2 FR · 9600", ttyS1: "未分配", ttyS2: "TD · 9600 8N1",
    ttyS3: "门 1 2RD · 19200", ttyS4: "门 2 2RD · 38400", ttyS5: "门 1 FR · 9600"
  };

  const overview = {
    title: "#001 Linux 主控板", partId: 1, proto: "tcp", scope: "CH-1 双门",
    dir: "接收 IPC 指令，向 IPC 上报事件，通过串口对接 TD 等部件。",
    method: "以太网与多路 UART。CH-1 的两路 FR 配置均标注「232 转韦根」。",
    params: "GateAgent 监听 TCP 18002 和 16002。板载 manage_service 监听 HTTP 8080。",
    format: "18002 传输 eGate JSON。各外设使用自己的协议。",
    receive: {
      type: "bytes → 依协议解析",
      detail: "同一块板可同时收发串口和 TCP 字节。先看端口及协议，再决定是否解码。下列摘要仅供查阅。",
      example: "TCP 18002   JSON → dict，data 可为 dict 或 list\n串口 ttyS2  二进制帧 → bytes，按下标读取 int\n串口 FR、2RD  原始 bytes，具体帧格式待核"
    },
    source: "RK3566 设备摸底笔记 · CH-1 双门配置",
    samples: [
      { label: "串口分配摘要", value: serials },
      { label: "网络记录", value: "CH-1 · 192.168.10.86 与 192.168.1.170 为同一块板\n监听   TCP 18002 控制 / TCP 16002 二维雷达 / HTTP 8080 管理\n停用   TCP 16001 三维雷达\n拒连   主控 → 192.168.1.100:17002",
        note: "2026-12-14 快照。17002 仅记录到连接尝试，不能视为已连通。独立的 3DGateDoor 使用 17001。" }
    ],
    note: "这是 CH-1 已记录的 6 路串口分配，其中 5 路已配置。摘要仅供对照，不能直接作为单门配置文件。"
  };

  // both 表示有请求和响应，单箭头表示所示数据的流向。illustration 标明推断的硬件路径。
  const edges = [
    {
      id: "e-ipc-linux", from: "ipc", to: "linux", port: -56, both: true, proto: "tcp", tag: "TCP 18002", partId: 1, relatedParts: [76, 77, 161],
      dir: "IPC 主动连接 GateAgent，发送命令并接收应答和事件。",
      method: "TCP 长连接 · eGate JSON 与 MY_IPC 扩展",
      params: "TCP 18002 · IPC 地址 1，设备地址 33。MY_IPC 发送 UTF-8 JSON 并追加换行，接收时按完整 JSON 对象解码。",
      format: "命令、应答和主动事件共用连接。用 billno 关联应答。",
      receive: {
        type: "bytes → str → dict",
        detail: "Python 的 recv() 返回一段 bytes。EGateTcpClient 增量解码 UTF-8，拆出完整 JSON 后用 json.loads() 得到字典。Go 的 MY_IPC 解码到 GatePacket，Data 先保留为 json.RawMessage。"
      },
      source: "eGate v1.2 第 2、5–6、14–15、21、24 页 · MY_IPC 与 IPCDemo",
      samples: [
        { label: "心跳请求", value: heartbeat, note: "MY_IPC 先注册，再发首次心跳，随后按 30 秒定时器发送。心跳成功仅表示对端响应。" },
        { label: "心跳应答", value: heartbeatReply, note: "闸机保留请求的 cmd 和 billno，交换 source 与 target，并返回 code 200。" },
        { label: "开门 · 协议", value: command("OPEN_DOOR", "20260912102540001", "Open Door",
          [{ door: 1, status: 1, direct: 1, fr_mode: 1 }]),
          note: "第 5 页将门 1 的 fr_mode 列为必填，1 表示无 FR。status 为 1 时开门，direct 为 1 正向、2 反向。第 2 页简例省略了 fr_mode。" },
        { label: "开门 · MY_IPC", value: command("OPEN_DOOR", "20260912102540000001", "OPEN",
          [{ door: 1, status: 1, direct: 1 }]),
          note: "当前 MY_IPC 实现省略 fr_mode，示例保留了这一差异。对接前须核对目标固件的要求。" },
        { label: "关门 · MY_IPC", value: command("OPEN_DOOR", "20260912102545000005", "CLOSE",
          [{ door: 1, status: 0, direct: 1 }]), note: "开门和关门共用 OPEN_DOOR。status 为 0 表示关门，此时 direct 不参与方向判断。" },
        { label: "注册 · MY_IPC", value: command("REG_CLIENT", "20260912102510000001", "Client Regist", { client_type: 1 }),
          note: "MY_IPC 连接后先发 REG_CLIENT。eGate v1.2 的命令表未列出此扩展，固件支持情况需单独核对。" },
        { label: "查门请求", value: queryDoor, note: "MY_IPC 使用 QUERY_DOOR_STATUS 确认门状态。空参数发 {}。" },
        { label: "单门应答", value: report(queryDoor.cmd, queryDoor.billno, queryDoor.msg, [{ door: 1, status: 1, direct: 1 }]),
          note: "第 5 页文字称 data 为对象，第 6 页示例是数组。这里按单门裁剪，MY_IPC 的 ConfirmDoor 只接受一条 door 为 1 的记录。" },
        { label: "扫码事件", value: scan, partId: 47, note: "主控向 IPC 上报二维码原文。MY_IPC 自动验票流程由此触发，不要求 FR 或韦根唤醒。" },
        { label: "启动 FR · 协议", value: command("START_FR", "20260206134157904", "OPEN", { mode: 1 }),
          note: "第 14 页的字段表写 data，范围 1–255，示例用 data.mode。此处按示例展示。旧版 IPCDemo 通信文档另有 data.data 的写法。" },
        { label: "唤醒 FR · 程序", key: "wake", value: command("START_FR", "20260912102538000006", "Start FR",
          { mode: 1040384, door_id: 1, timestamp: "20260912102538" }),
          note: "IPCDemo 与 MY_IPC 手动模式均把 WAKE_UP 映射到 1040384，并附加门号和时间。该值超出第 14 页的范围。这里只展示 TCP 请求，未证实固件如何转为韦根信号。" },
        { label: "人脸核验事件", value: faceVerify, partId: 55,
          note: "EVENT_FACE_VERIFY 是主控上报给 IPC 的 1∶1 核验事件。分数为可选示例，终端向主控返回结果的接口仍待确认。" }
      ]
    },
    {
      id: "e-cloud-ipc", from: "ipc", to: "cloud", route: "vertical", both: true, proto: "http", tag: "HTTP(S)", partId: null, scope: "MY_IPC",
      dir: "IPC 发起查票和核销，票务平台返回结果。",
      method: "HTTP 或 HTTPS，取决于 TicketBase。外部票务服务应使用 HTTPS。",
      params: "MY_IPC 默认指向本机模拟服务 http://127.0.0.1:18080/v3.2/supplier。示例路径均相对此基址。",
      format: "先获取访问令牌，再用 Bearer 鉴权。GET 查票，POST 核销。",
      receive: {
        type: "bytes → dict",
        detail: "Python 的 response.read() 取得响应体字节，json.loads(body) 可直接读 JSON 字节。MY_IPC 用 Go 的 ticketResponse 接收查票与核销结果。"
      },
      source: "MY_IPC · config.go、ticket.go、ipc.go",
      samples: [
        { label: "获取令牌", key: "token", value: "POST /oauth2/token\nContent-Type: application/x-www-form-urlencoded\n\ngrant_type=client_credentials",
          note: "仅展示路径与授权类型，省略凭证和 scope。MY_IPC 在令牌剩余有效期超过 30 秒时复用它。" },
        { label: "查票", key: "lookup", value: "GET /redemption/" + scan.data.qr_code_content, note: "示例二维码为纯票码。IPC 提取 passcode 后查票，仅在预查状态为 PENDING 时提交核销。" },
        { label: "核销请求体", key: "redeem", value: redeem, note: "POST /redemption。transaction_reference 取扫码事件的 billno，以便关联票务记录。" },
        { label: "响应字段节选", key: "result", value: { data: { passcode: { redeem_status: "REDEEMED" } } },
          note: "当前 MY_IPC 从 data.passcode.redeem_status 读取核销结果，接受 REDEEMED、CHARGED 或 CHECKED_IN。" }
      ]
    },
    {
      id: "e-sw-ipc", from: "ipc", to: "sw", route: "switch", both: true, illustration: true, proto: "lan", tag: "Ethernet", partId: 88, relatedParts: [77],
      dir: "交换机在局域网内转发以太网帧。",
      method: "以太网 · 二层转发。图示采用 RJ45 网线接入。",
      params: "图中以 IPC 接入交换机为例。交换机端口、速率和 VLAN 以现场为准。",
      format: "以太网帧封装网络层数据。",
      receive: {
        type: "网卡收帧，TCP 应用读 bytes",
        detail: "交换机转发以太网帧。通常由系统网络栈处理帧头，IPC 程序读取 TCP 负载。",
        example: "交换机   转发以太网帧\n操作系统   处理 IP 和 TCP\nPython   chunk = sock.recv(4096)  # bytes\n\n一次读取可能包含半条或多条 JSON。"
      },
      source: "部件台账 #076、#077、#088、#161",
      samples: [{ label: "封装层次示意", value: "以太网帧\n  └─ IPv4 包\n      └─ TCP 段\n          └─ eGate JSON 字节流的一部分" }],
      note: "IPC 与主控之间的逻辑连接可以经过交换机。交换机不负责解析票码或核销。"
    },
    {
      id: "e-sw-linux", from: "sw", to: "linux", route: "vertical", both: true, illustration: true, proto: "lan", tag: "网口接入", partId: 76,
      relatedParts: [10, 77, 88, 161],
      dir: "主控网口与交换机端口收发以太网帧。",
      method: "模型采用 #161 网线连接 #076 网口与 #088 交换机。",
      params: "是否经过机内交换机取决于部署。TCP 18002 是应用连接的目标端口。",
      format: "以太网承载 IP 数据包。交换机不终止该 TCP 连接。",
      receive: {
        type: "网卡收帧，TCP 应用读 bytes",
        detail: "主控网卡收到帧后，操作系统按连接分发数据。普通 TCP 程序看不到网线上的原始电信号。",
        example: "主控 TCP 接收示意\nPython   chunk = conn.recv(4096)  # bytes\nGo       n, err := conn.Read(buf)  // 数据在 buf[:n]\n\n4096 是单次读取上限，不是报文长度。"
      },
      source: "部件台账 #010、#076、#077、#088、#161",
      samples: [{ label: "逻辑与物理路径", value: "应用连接   IPC ↔ GateAgent\n布线示例   IPC 网口 ↔ 交换机 ↔ 主控网口" }],
      note: "图中的 TCP 线和交换机路径表示同一通信的两个层次。"
    },
    {
      id: "e-web-ipc", from: "web", to: "ipc", route: "vertical", both: true, proto: "http", tag: "HTTP 18081", partId: null,
      scope: "MY_IPC", external: "本机软件",
      dir: "浏览器访问 MY_IPC 的 Go 服务，由它维护闸机 TCP 连接。",
      method: "本机 HTTP 页面和 API。网页通过 API 获取状态。",
      params: "默认监听 127.0.0.1:18081，可由启动参数更改。板载管理页另用 8080。",
      format: "页面使用 HTML，状态 API 返回 JSON。",
      receive: {
        type: "Response → JS 对象",
        detail: "MY_IPC 的网页用 fetch() 取得 Response，再用 await response.json() 读取 /api/state 的 JSON 对象。Go 端序列化的是 State。",
        example: "// JavaScript · 已取得成功的状态响应 response\nconst state = await response.json();\nconsole.log(typeof state.running); // boolean\nconsole.log(typeof state.phase);   // string\n// Python 调同一接口，JSON 对象可解析为 dict。"
      },
      source: "MY_IPC · main.go · listen、GET /api/state",
      samples: [{ label: "状态请求示意", value: "GET /api/state HTTP/1.1\r\nHost: 127.0.0.1:18081\r\n\r\n" }],
      note: "状态接口需登录，示例省略会话信息。浏览器只向 Go 服务发 HTTP 请求。"
    },
    {
      id: "e-web-linux", from: "web", to: "linux", port: -34, scope: "CH-1 记录", both: true, proto: "http", tag: "HTTP 8080", partId: 1,
      dir: "浏览器请求板载 manage_service，服务返回管理页面。",
      method: "HTTP · 板载 manage_service Web 管理服务",
      params: "CH-1 管理服务使用 HTTP 8080。MY_IPC 的本地网页默认使用 18081。",
      format: "HTTP 页面请求与响应",
      receive: {
        type: "Response → string",
        detail: "浏览器把首页响应作为 HTML 文档加载。用 JavaScript 读取响应正文可得到字符串，Python 的 response.read() 返回 bytes。",
        example: "// JavaScript · 已取得首页响应 response\nconst html = await response.text();\nconsole.log(typeof html); // string\n// HTML 交给浏览器解析成 DOM。"
      },
      source: "RK3566 设备摸底笔记 · manage_service",
      samples: [{ label: "首页请求示例", value: "GET / HTTP/1.1\r\nHost: 192.168.10.86:8080\r\n\r\n" }],
      note: "此处只展示已知首页。控制命令走 GateAgent 的 TCP 18002 连接。"
    },
    {
      id: "e-panel-linux", from: "panel", to: "linux", port: -12, scope: "CH-1 记录", both: true, proto: "tcp", tag: "TCP 18002", partId: 1,
      dir: "现场 ControlPanel 作为客户端连接 CH-1，周期发送心跳。",
      method: "局域网 TCP 心跳。下方示例按 eGate v1.2 编写。",
      params: "控制台 192.168.1.250 → CH-1 192.168.1.170 的 TCP 18002。控制台自己的管理页面另用 HTTP 8080。",
      format: "eGate JSON 心跳",
      receive: {
        type: "bytes → str → dict",
        detail: "以 Python 读取此类心跳为例。TCP 收到的字节需先按完整 JSON 分帧。ControlPanel 内部使用的语言和对象类型未确认。"
      },
      source: "设备台账 · ControlPanel、CH-1 · eGate 第 15 页",
      samples: [{ label: "协议心跳示例", value: heartbeat }],
      note: "ControlPanel 是独立设备。机内的 #109 物理面板另列。示例不代表本次抓到的心跳。"
    },
    {
      id: "e-lidar2d-linux", from: "lidar2d", to: "linux", port: 10, scope: "仅确认监听", proto: "tcp", tag: "TCP 16002", partId: 42,
      dir: "GateAgent 提供二维雷达接入口。",
      method: "TCP · 雷达厂商的应用层协议待核实。",
      params: "CH-1 监听 TCP 16002。仅凭监听记录无法判断是否已有雷达接入。",
      format: "雷达输入与区域事件分属不同接口。",
      receive: {
        type: "TCP → bytes",
        detail: "Python 的 conn.recv(4096) 返回 bytes。16002 只确认有监听记录，雷达原始帧与下方 18002 事件分开看。",
        candidates: "TCP 已知，负载可能是厂商二进制帧或文本帧。"
      },
      source: "RK3566 设备摸底笔记 · eGate 第 12–13 页",
      samples: [{ label: "区域事件 · 主控 → IPC", value: area }],
      note: "示例是 18002 上的区域占用事件，不能当作 16002 的雷达原始数据。具体区域编号由现场定义。"
    },
    {
      id: "e-2rd-linux", from: "m2rd", to: "linux", port: 32, scope: "CH-1 配置", proto: "uart", tag: "2RD 串口", partId: 41,
      dir: "2RD 模块向主控提供区域检测信息。",
      method: "2RD 使用串口，与 TCP 16002 分开记录。",
      params: "CH-1 门 1 使用 ttyS3，19200 波特。门 2 使用 ttyS4，38400 波特。",
      format: "串口配置可查，底层帧格式待核实。",
      receive: {
        type: "串口 → bytes",
        detail: "Python 的串口 read() 返回 bytes，可能只收到一部分。不能根据波特率推断分帧规则或编码。",
        candidates: "RS-232、RS-485 或板级 UART（如 TTL 电平），需核对收发器。",
        example: "串口读取示意（Python）\nchunk = port.read(64)  # bytes，串口超时可短读\nprint(chunk.hex(' '))  # str，仅用于显示\n\n原示例中的串口分配属于配置摘要，实际帧结构未知。"
      },
      source: "RK3566 设备摸底笔记 · config.json · eGate 第 12–13 页",
      samples: [{ label: "双门串口摘要", value: { ttyS3: serials.ttyS3, ttyS4: serials.ttyS4 } },
        { label: "区域事件 · 主控 → IPC", value: area }],
      note: "两路速率不同。eGate 在区域状态变化时上报，第 12 页文字称 data 为对象，示例为数组。示例不能证明特定区域与 2RD 的映射。"
    },
    {
      id: "e-lidar3d-radar", from: "lidar3d", to: "radar", route: "vertical", proto: "tcp", scope: "独立设备记录", tag: "TCP 17001", partId: 43, relatedParts: [44, 45],
      dir: "三维雷达向独立的 3DGateDoor 处理板提供数据。",
      method: "TCP · 雷达厂商的应用层协议待核实。",
      params: "设备台账记录雷达 192.168.10.221 与处理板 192.168.10.94 的 TCP 17001 连接。",
      format: "雷达原始帧未知。另附 TCP 18002 的人数事件示例。",
      receive: {
        type: "TCP → bytes",
        detail: "17001 的接收端是独立雷达处理板。用 Python 的 recv() 会读到 bytes。下方人数事件属于上层协议。",
        candidates: "TCP 已知，负载可能是厂商二进制帧或文本帧。"
      },
      source: "设备台账 · 3DGateDoor · eGate 第 24 页",
      samples: [{ label: "人数事件 · 主控 → IPC", value: report("EVENT_AREA_PERSON_COUNT", "20260912102539002",
        "Area Person Count", [{ area: 1, count: 1 }], "success") }],
      note: "人数事件仅说明 eGate 的统计结果格式。现有资料未确认这块处理板与单门主控之间的连接或事件映射。"
    },
    {
      id: "e-qr-linux", from: "qr", to: "linux", port: -54, illustration: true, proto: "unknown", tag: "扫码输入", partId: 47, relatedParts: [81, 157],
      dir: "扫码器读取二维码。GateAgent 向 IPC 上报 EVENT_QR_CODE。",
      method: "台账 #157 列出 USB 或串口。实际选型和中间设备待确认。",
      params: "主控向 IPC 上报事件走 TCP 18002。扫码器本身的输出格式待核实。",
      format: "data.qr_code_content 保存二维码原文。",
      receive: {
        type: "串口 bytes / 键盘输入 str",
        detail: "串口模式读取字节。USB 键盘模拟模式由系统转换为按键，输入框可取得文本。IPC 解析扫码事件后取到 str。",
        candidates: "USB HID 键盘、USB 虚拟串口或独立串口（如 RS-232）。"
      },
      source: "eGate 第 23–24 页 · MY_IPC / ipc.go · 台账 #157",
      samples: [{ label: "扫码事件 · 主控 → IPC", value: scan }],
      note: "IPC 从二维码原文提取票码，再向 PrioTicket 查票。扫码成功只表示读到了内容。"
    },
    {
      id: "e-card-linux", from: "card", to: "linux", port: -30, illustration: true, proto: "unknown", tag: "证件读取", partId: 53, relatedParts: [54, 50, 51, 52],
      dir: "证件阅读器向主控提供读取结果，再由主控通知 IPC。",
      method: "证件读取结果接入。设备接口和驱动程序待确认。",
      params: "身份证与护照有各自的 eGate 事件，均由主控通过 TCP 18002 上报。",
      format: "data 为对象，护照机读区保存在 mrz 中。",
      receive: {
        type: "bytes 或 SDK 对象",
        detail: "按字节读取时拿到 bytes。厂商 SDK 也可能直接返回字段对象。IPC 端的身份证、护照事件均可解析为 dict。",
        candidates: "USB、串口或网络接口，依阅读器型号确认。"
      },
      source: "eGate 第 16–18 页 · 部件台账 #050–054",
      samples: [
        { label: "身份证 · 主控 → IPC", value: report("EVENT_ID_CARD", "20260912102538011", "Read ID Card", { name: "测试旅客" }, "success") },
        { label: "护照 · 主控 → IPC", partId: 54, value: report("EVENT_PASSPORT", "20260912102538012", "Read Passport",
          { mrz: { line1: "DEMO_LINE_1", line2: "DEMO_LINE_2" } }, "success") }
      ],
      note: "字段仅用于展示结构，机读区文本为占位符。#050–052 的 IC、RFID 和 NFC 读卡器未确认使用同一事件。"
    },
    {
      id: "e-linux-wg", from: "linux", to: "wg", port: -2, proto: "rs232", tag: "FR · RS-232", partId: 60,
      scope: "CH-1 配置", relatedParts: [78, 80, 84, 55, 158],
      dir: "按 FR 唤醒方向展示主控到转换模块的串口段。具体板卡位置待核实。",
      method: "CH-1 的 fr_device 启用了两路串口，描述均为「232 转韦根」。",
      params: "门 1 用 /dev/ttyS5，门 2 用 /dev/ttyS0，均为 9600 波特。该速率只适用于串口段。",
      format: "配置节选。未取得原始串口帧。",
      receive: {
        type: "串口侧 bytes",
        detail: "主控向转换模块发送串口字节，用 Python 读取串口侧数据会得到 bytes。配置中的 9600 只描述串口速率。",
        candidates: "CH-1 配置写 RS-232。图 2 的转换板可能使用 RS-232 或 RS-485，工作模式待核。",
        example: "串口侧示意（Python）\nchunk = port.read(64)  # bytes，需按设备协议组帧\nprint(chunk.hex(' '))  # str，供查看字节\n\nFR 配置节选只描述串口，没有提供转换板收到的帧。"
      },
      source: "RK3566 摸底笔记 · 2026-12-14 · serial_comm.fr_device。实拍图 2 仅作外观参考。",
      samples: [
        { label: "FR 串口配置节选", value: [
          { door_id: 1, enabled: true, protocol: "fr", port: "/dev/ttyS5", baud_rate: 9600, description: "人脸识别终点( 232转韦根 )" },
          { door_id: 2, enabled: true, protocol: "fr", port: "/dev/ttyS0", baud_rate: 9600, description: "人脸识别终点( 232转韦根 )" }
        ] }
      ],
      note: "图 2 小板有 WG、RS232、RS485 丝印。照片来源可能不同，无法据此认定该板装在 CH-1 或 CH3。"
    },
    {
      id: "e-wg-fr", from: "wg", to: "fr", route: "vertical", illustration: true, proto: "wg", tag: "韦根唤醒", partId: 55,
      scope: "双门原型预期", relatedParts: [60, 84, 56, 57],
      dir: "双门原型预期由闸机通过韦根唤醒 FR。图中以 #060 表示转换环节。",
      method: "Wiegand（韦根）· D0 / D1 脉冲。单门 CH3 是否接入仍待核实。",
      params: "出口 C 区清空后触发唤醒。现场位宽、编码、脉冲时序及核验结果回传接口均未知。",
      format: "唤醒信号。上位机命令和人脸核验事件另走 TCP 18002。",
      receive: {
        type: "脉冲 → 位序列 → int",
        detail: "接收器先采集 D0、D1 脉冲，再按约定的位宽和校验规则解释。驱动可返回位序列或整数。",
        candidates: "韦根位宽可能为 WG26、WG34 等，现场格式未知。",
        example: "D0 脉冲 → 0    D1 脉冲 → 1\n软件可将位依次保存为 [0, 1, …]，再按约定解码。\n\n切换至 WG26 教学位串，查看离线 Python 示例。"
      },
      source: "Prototype Test Case v3 第 43–45 行 F–H 列 · Demo scenarios 第 2、4 行 F–G 列",
      samples: [
        { label: "原型预期", value: "出口 C 区有人 → FR 保持休眠\n出口 C 区清空 → 蜂鸣停止 → 闸机用韦根唤醒 FR",
          note: "主表第 43–45 行结果依次为 F、NA、P，三行均注明韦根留待 ECS 联调（SIT）验证。演示表第 2、4 行记录了人工触发，不能据此认定韦根实测通过。" },
        { label: "WG26 教学位串", key: "wg26", value: "0 00101010 0001001000110100 1",
          note: "仅演示一种门禁卡编码，分为首校验位、8 位设施码、16 位卡号和末校验位。现场 FR 唤醒格式未知，不能用此位串推断 WAKE_UP 的编码。" }
      ]
    },
    {
      id: "e-bio-linux", from: "bio", to: "linux", port: 30, illustration: true, proto: "unknown", tag: "生物采集", partId: 58, relatedParts: [59],
      dir: "指纹或虹膜采集器提供结果，主控上报对应事件。",
      method: "采集器接入方式待确认。主控向 IPC 发送 eGate 事件。",
      params: "具体采集器的传输协议待核实。两个事件的 data 均为数组。",
      format: "EVENT_FINGERPRINT 或 EVENT_IRIS",
      receive: {
        type: "设备端待核，IPC 端 list",
        detail: "采集器可能交给驱动图像字节或 SDK 对象。上层事件的 data 是列表，图像字段是 Base64 字符串，解码后为 bytes。",
        candidates: "USB、串口或网络接口，依采集器型号确认。"
      },
      source: "eGate 第 19–20 页",
      samples: [
        { label: "指纹 · 主控 → IPC", value: report("EVENT_FINGERPRINT", "20260912102538014", "Capture Fingerprint",
          [{ quality_score: 85, fingerprint_image_base64: "REVNTw==", finger_position: "RIGHT_INDEX" }], "success") },
        { label: "虹膜 · 主控 → IPC", partId: 59, value: report("EVENT_IRIS", "20260912102538015", "Capture Iris",
          [{ eye_side: "RIGHT", quality_score: 92, iris_image_base64: "REVNTw==" }], "success") }
      ],
      note: "Base64 字段编码的是占位文本 DEMO。这里没有真实的指纹或虹膜图像。"
    },
    {
      id: "e-linux-hmi", from: "hmi", to: "linux", port: 55, undirected: true, illustration: true, proto: "unknown",
      tag: "面板连接", partId: 109, relatedParts: [164], scope: "模型线束",
      dir: "模型用 #164 将机内操作面板连到主控板。实际接收端和方向未核实。",
      method: "面板连接线。仅凭端子外形无法确定接口类型。",
      params: "图 4 可见屏幕、ESC、方向键和 ENT。无该面板的通信协议或接线图。",
      format: "按键数据和显示更新格式未知。",
      receive: {
        type: "bytes 或按键事件",
        detail: "串口模式读到 bytes。若按键接入输入驱动，应用可能收到按键事件。照片无法确定驱动类型。",
        candidates: "RS-232、RS-485、板级 UART 或独立按键输入。",
        example: "串口模式   port.read(64) → bytes\n按键模式   驱动事件 → 键码、按下或释放状态\n\nESC、ENT 是面板标识，无法推断其报文字节。"
      },
      source: "部件台账 #109、#164 · 实拍图 4",
      samples: [{ label: "面板与控制台", value: "#109  机内操作面板 · 模型通过 #164 引出\nControlPanel  独立网络设备 · TCP 18002" }],
      note: "图 4 用于复原面板外形，无法证明它和网络控制台来自同一台闸机。"
    },
    {
      id: "e-linux-led", from: "linux", to: "ledDriver", port: 48, illustration: true, proto: "unknown", tag: "灯控逻辑", partId: 67,
      relatedParts: [61, 62, 155], scope: "功能关系",
      dir: "IPC 将 SET_LED_STATUS 发给主控。主控到 LED 驱动板之间是否经过 TD 或其他板卡待确认。",
      method: "上位机使用 TCP 18002。虚线仅表示控制目标，驱动板的输入接口未知。",
      params: "eGate 有 8 组灯。组 1、2、3、5、6、7 支持 0 灭、1 绿、2 红、3 红绿同亮。组 4、8 另支持 4 黄和 8 蓝。",
      format: "eGate 第 6 页称 data 为对象，第 7 页示例和 MY_IPC 都使用数组。",
      receive: {
        type: "主控端 dict → list",
        detail: "主控收到 eGate JSON，灯组列表中的 led 和 status 是整数。驱动板输入格式待核。",
        candidates: "板级 I/O、串行控制或经另一块控制板转发。"
      },
      source: "eGate 第 6–7 页 · MY_IPC / ipc.go · 台账 #067",
      samples: [{ label: "灯光 · IPC → 主控", value: led }],
      note: "MY_IPC 核销成功并确认开门后，将灯组 1 和 2 设为绿色。组号与 3D 零件编号没有直接对应关系。"
    },
    {
      id: "e-driver-led", from: "ledDriver", to: "led", route: "vertical", illustration: true, proto: "wired", tag: "灯光线束", partId: 61,
      relatedParts: [62, 63, 64, 65, 66, 67, 68, 155], scope: "模型线束",
      dir: "LED 驱动板经 #155 灯光线束连接指示灯。",
      method: "灯组驱动输出。电压、控制波形与各通道的实际分配待核实。",
      params: "模型包含入口、出口、方向、状态灯以及灯带和选配门翼照明。",
      format: "硬件驱动信号，独立于上位机的 JSON 命令。",
      receive: {
        type: "灯端无软件读包",
        detail: "灯具接收驱动输出。程序中的灯态整数属于控制参数，不能由该整数推断线上的电压或占空比。",
        candidates: "开关输出、PWM 调光或专用灯组驱动。",
        example: "上层灯组示例   led = 1，status = 1（绿色）\n驱动板输出     电信号\n灯具           发光，无 Python 接收对象"
      },
      source: "部件台账 #061–#068、#155",
      samples: [{ label: "模型关系", value: "#067 LED 驱动板 → #155 灯光线束 → 指示灯\n#068 导光板仅参与光学显示" }],
      note: "灯位清单只表示模型包含的部件，无法据此判断现场每组灯的布线。"
    },
    {
      id: "e-td-buzzer", from: "td", to: "buzzer", port: -41, illustration: true, proto: "wired", tag: "蜂鸣器线", partId: 69,
      relatedParts: [5, 156], scope: "模型线束",
      dir: "模型中 TD 经 #156 连接蜂鸣器。IPC 先向 GateAgent 发送独立的声音命令。",
      method: "下游为蜂鸣器驱动输出。主控到 TD 的具体命令映射及输出电路待核实。",
      params: "MY_IPC 用 voice 3 提示成功，用 voice 4 提示失败。",
      format: "TCP 18002 上 PLAY_BUZZER 的 data 为对象，蜂鸣器端波形未知。",
      receive: {
        type: "蜂鸣器端无软件读包",
        detail: "蜂鸣器接收驱动电信号。上位机命令中的 voice 为 int，具体如何转换成声音由控制板决定。",
        candidates: "开关驱动、脉冲驱动或独立发声模块。"
      },
      source: "部件台账 #069、#156 · eGate 第 13–14 页 · MY_IPC / ipc.go",
      samples: [{ label: "提示音 · IPC → 主控", value: sound }],
      note: "PLAY_BUZZER 是上位机命令，不能直接当作 TD 帧或蜂鸣器电信号。"
    },
    {
      id: "e-linux-td", from: "linux", to: "td", route: "vertical", both: true, proto: "uart", tag: "ttyS2 · 9600", partId: 5, relatedParts: [1, 9, 80], scope: "CH-1 串口记录",
      dir: "Linux 主控板向 TD 发指令，TD 回传门控状态。",
      method: "UART 串口 · 摆闸协议 v1.2。仅凭 ttyS2 无法确定外部收发器制式。",
      params: "CH-1 使用 /dev/ttyS2，9600 波特。协议规定 8N1。查询帧与 CH-1 日志一致。",
      format: "十六进制串口帧 · 帧头、长度、数据、BCC、帧尾",
      receive: {
        type: "bytes → int",
        detail: "串口读到二进制字节。Python 中 frame[2] 是 int，frame[2:4] 仍为 bytes。显示为十六进制不需要 UTF-8 解码。",
        candidates: "RS-232、RS-485 或板级 UART（如 TTL 电平），需核对收发器。"
      },
      source: "摆闸通讯协议第 5–6、21 页 · RK3566 设备摸底笔记",
      samples: [
        { label: "查询状态 · 主控 → TD", value: "7E 04 21 01 30 14 04 7A" },
        { label: "现场回帧 · TD → 主控", value: "7E 07 01 21 30 14 00 00 04 00 7A",
          note: "CH-1 摸底笔记 12:00:33.570 记录的回帧，BCC 为 00。下一行出现 Unhandled TD response，收到串口帧不代表主控已成功处理。" }
      ],
      note: "7E 为帧头，首个 04 表示 4 字节数据。21 为目的地址，01 为源地址，30 为命令，14 为查询参数。数据异或 21 ⊕ 01 ⊕ 30 ⊕ 14 得到 BCC 04，7A 为帧尾。数值均为十六进制。"
    },
    {
      id: "e-ir-collector", from: "ir", to: "collector", route: "vertical", illustration: true, proto: "wired",
      tag: "传感线束", partId: 33, relatedParts: [31, 32, 34, 35, 36, 37, 38, 154], scope: "模型线束",
      dir: "台账中的红外传感条经 #154 线束接入采集板。",
      method: "传感信号采集。现场采用的电平、接口和通道顺序未知。",
      params: "入口、门中和出口区域可能共用检测器件。防夹光幕的接收端需另查。",
      format: "传感条输出格式未知。",
      receive: {
        type: "输入状态 → bool / int",
        detail: "采集板将传感信号转换成状态。软件可能逐路读取布尔值，或读取合并多路状态的整数。",
        candidates: "逐路数字输入、并行状态线或汇总后的串行信号。",
        example: "软件表示示意\n单路状态   occupied = True    # bool\n多路状态   states = 0b0101    # int\n\n示意值不表示现场通道顺序或有效电平。"
      },
      source: "部件台账 #031–#038、#154",
      samples: [{ label: "模型关系", value: "#033 红外传感条 → #154 红外传感器线束 → #038 采集板" }],
      note: "图 1、6、7 中的绿色板卡用途尚未确认，不能仅凭端子数量认定其为 #038。"
    },
    {
      id: "e-collector-td", from: "collector", to: "td", route: "vertical", illustration: true, proto: "unknown",
      tag: "采集反馈", partId: 38, relatedParts: [5, 8, 33, 34], scope: "功能关系",
      dir: "按模型中 TD 处理遮挡信号的职责示意。采集板实际接收端与中间接口待核实。",
      method: "汇总后的传感信息供门控逻辑使用。采集板到控制器的协议未知。",
      params: "下方示例来自主控到 IPC 的 TCP 18002。安全区事件与某一路硬件的对应关系未确认。",
      format: "eGate 安全区事件 data 包含 door、zone。",
      receive: {
        type: "bytes 或数字输入状态",
        detail: "串口侧收到 bytes，数字输入可由驱动读为 bool 或 int。上层事件中的 door、zone 为 int。",
        candidates: "RS-232、RS-485、板级 UART 或多路数字输入。"
      },
      source: "部件台账 #008、#038 与 TD 软件职责 · eGate 第 11–12 页",
      samples: [
        { label: "占用 · 主控 → IPC", value: report("EVENT_SAFETY_ZONE_OCCUPIED", "20260912102541001", "Event Safety Zone Occupied", { door: 1, zone: 1 }) },
        { label: "清空 · 主控 → IPC", value: report("EVENT_SAFETY_ZONE_CLEARED", "20260912102543001", "Event Safety Zone Cleared", { door: 1, zone: 1 }) }
      ],
      note: "这些 JSON 仅描述上层事件，无法据此推断采集板数据帧。"
    },
    {
      id: "e-td-driver", from: "td", to: "driver", port: 0, illustration: true, proto: "unknown", tag: "运动控制", partId: 18,
      relatedParts: [5, 6, 7, 17], scope: "功能关系",
      dir: "TD 负责门翼运动控制，电机驱动级负责功率输出。",
      method: "驱动级可能集成在门控板上，也可能采用独立模块。控制接口未知。",
      params: "模型将驱动电路与驱动器分别列出，现场数量与封装方式待确认。",
      format: "控制关系示意。没有确定的控制波形。",
      receive: {
        type: "驱动端格式待核",
        detail: "驱动级可接收电信号或通信帧。若驱动与 TD 集成，程序可能只写控制寄存器，没有外部收包过程。",
        candidates: "板内寄存器、方向与脉冲信号或串行控制接口。",
        example: "集成驱动   寄存器字段 → int\n独立驱动   控制电信号或协议帧\n\n现场未确认驱动方式，无法给出有效帧。"
      },
      source: "部件台账 #005–#007、#017–#018",
      samples: [{ label: "控制层次", value: "GateAgent → TD 门控逻辑 → 驱动级 → 电机" }],
      note: "图 3 的控制盒外观无法确认其具体型号或与 #018 的对应关系。"
    },
    {
      id: "e-driver-motor", from: "driver", to: "motor", route: "vertical", illustration: true, proto: "power", tag: "动力输出", partId: 17,
      relatedParts: [18, 152], scope: "模型线束",
      dir: "驱动器通过 #152 动力线向直流电机输出功率。",
      method: "电机动力输出，波形与驱动方式待核实。",
      params: "24 V DC 取自台账中的 PG500-128 电机参考值，无法据此确定照片中电机的规格。",
      format: "功率输出，无应用层报文。",
      receive: {
        type: "无程序接收类型",
        detail: "动力线向电机输送功率，电机端没有可供程序读取的应用层报文。",
        example: "#152 电机动力线 → 功率输出\n#153 编码器信号线 → 位置反馈\n\n程序如需读取位置，应查看 #019 对应的链路。"
      },
      source: "部件台账 #017、#018、#152",
      samples: [{ label: "模型关系", value: "#018 电机驱动器 → #152 电机动力线 → #017 直流电机" }],
      note: "模型区分电机动力线和位置反馈线。"
    },
    {
      id: "e-enc-td", from: "enc", to: "td", port: -29, illustration: true, proto: "wired", tag: "位置反馈", partId: 19,
      relatedParts: [5, 153], scope: "模型线束",
      dir: "编码器经 #153 信号线向 TD 提供门翼位置反馈。",
      method: "位置检测信号。编码器类型与电气接口待确认。",
      params: "分辨率、位置编码与角度换算关系未知。",
      format: "位置反馈，与电流检测及零位检测分开。",
      receive: {
        type: "脉冲计数 int 或 bytes",
        detail: "若硬件计数器采集脉冲，控制程序可读取整数计数。串行编码器则可能返回待解析的字节。",
        candidates: "增量脉冲或串行位置编码，具体接口待核。",
        example: "软件表示示意\n计数器读数   ticks = 120   # int\n串行读数     raw = b'\\x00\\x78'  # bytes，仅作示意\n\n计数值需结合分辨率和传动关系才能换算成角度。"
      },
      source: "部件台账 #019、#153",
      samples: [{ label: "模型关系", value: "#019 位置编码器 → #153 编码器信号线 → #005 TD" }],
      note: "模型仅示意位置反馈方向，具体电路需以设备资料为准。"
    },
    {
      id: "e-feedback-td", from: "feedback", to: "td", port: 29, illustration: true, proto: "unknown", tag: "零位 / 电流", partId: 39,
      relatedParts: [40, 5], scope: "功能关系",
      dir: "模型中 TD 处理零位和电流检测，两种检测分开列示。",
      method: "控制侧信号采集，实际采集电路和传输接口待确认。",
      params: "零位用于判断初始位置。电流检测用于观察电机负载。",
      format: "不同检测量，未确认共用接口。",
      receive: {
        type: "零位 bool / 电流 int 或 float",
        detail: "零位可表示为布尔状态。电流可先读为整数采样值，再经标定换算成浮点数。",
        candidates: "数字量输入、模拟量采样或驱动器状态回传。",
        example: "软件表示示意\n零位状态   at_zero = True   # bool\n采样计数   adc = 500        # int\n电流数值   amps = 0.4       # float\n\n这些值相互独立，不能用来推导实际换算比例。"
      },
      source: "部件台账 #039、#040 与 TD 软件职责",
      samples: [
        { label: "零位", value: "#039 门翼零位检测器 → 零位状态" },
        { label: "电流", partId: 40, value: "#040 电机电流检测电路 → 电机电流信息" }
      ],
      note: "合并显示是为了阅读方便，不代表两种信号共用线路。"
    },
    {
      id: "e-emerg-td", from: "emerg", to: "td", port: 43, undirected: true, illustration: true, proto: "unknown", tag: "应急关联", partId: 113, relatedParts: [114, 115, 163], scope: "功能关系",
      dir: "应急输入与门控系统的功能关系示意。",
      method: "两类独立输入。仅表示与门控相关，未确认是否直接进入 TD。",
      params: "台账列出紧急放行按钮和消防输入接口。实际接收端、接线与电气参数待现场图纸确认。",
      format: "独立输入来源",
      receive: {
        type: "若可读，通常为 bool / int",
        detail: "控制器若提供状态接口，程序可读到布尔值或状态位。独立硬接线也可能没有任何软件上报。",
        candidates: "独立硬接线、触点输入或控制器状态反馈。",
        example: "软件表示示意\nactive = True  # bool，表示已解析的状态\n\n没有设备协议时，无法从逻辑状态反推接线、电平或报文字段。"
      },
      source: "部件台账 #113–#115、#163",
      samples: [{ label: "部件对应", value: "#113  紧急放行按钮\n#114  消防信号输入接口" }],
      note: "本图仅用于认识部件职责，不能作为应急接线或验收依据。"
    }
  ];

  window.TURNSTILE_COMM_DATA = { protocols, nodes, edges, overview, width: 1176, height: 932 };
})();


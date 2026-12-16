/* 单门通信图的数据。报文仅供离线阅读，硬件接线示意与 eGate 上行事件分开标注。 */
(function () {
  "use strict";

  const protocols = {
    https: { label: "HTTPS 票务", color: "#036b99", bg: "#e0f2fe" },
    http:  { label: "HTTP 管理", color: "#0e7490", bg: "#cffafe" },
    tcp:   { label: "TCP", color: "#1d4ed8", bg: "#dbeafe" },
    lan:   { label: "以太网", color: "#475569", bg: "#e2e8f0" },
    uart:  { label: "串口", color: "#157347", bg: "#dcfce7" },
    bus:   { label: "识别外设", color: "#6d28d9", bg: "#ede9fe" },
    io:    { label: "控制与反馈", color: "#b45309", bg: "#ffedd5" }
  };

  // 外侧节点分列，给每条连接的标签单独留一行。主控、门控的端口按上下顺序排列。
  const nodes = [
    { id: "cloud", x: 136, y: 40,  title: "PrioTicket 票务平台", sub: "Supplier API v3.2" },
    { id: "ipc",   x: 136, y: 151, title: "IPC 上位机", sub: "MY_IPC · 查票与核销", primary: "e-ipc-linux" },
    { id: "web",   x: 136, y: 229, title: "管理端浏览器", sub: "访问板载管理页面" },
    { id: "panel", x: 136, y: 307, title: "ControlPanel 控制台", sub: "CH-1 现场记录" },
    { id: "lidar2d", x: 136, y: 385, title: "#042 二维激光雷达", sub: "区域检测 · 选配" },
    { id: "m2rd", x: 136, y: 463, title: "#041 2RD 区域模块", sub: "串口接入 · 选配" },
    { id: "lidar3d", x: 136, y: 563, title: "#043 三维激光雷达", sub: "独立雷达链路 · 选配" },
    { id: "radar", x: 136, y: 685, title: "#044 雷达处理板", sub: "3DGateDoor 现场记录", partId: 44 },

    { id: "sw", x: 555, y: 40, w: 212, title: "#088 交换机", sub: "局域网帧转发 · 选配" },
    { id: "linux", x: 555, y: 274, w: 212, h: 126, title: "#001 Linux 主控板", sub: "GateAgent · RK3566",
      hub: "设备通信", primary: "e-ipc-linux", partId: 1 },
    { id: "td", x: 555, y: 558, w: 212, h: 100, title: "#005 TD 门控板", sub: "门翼运动与状态反馈",
      hub: "运动控制", primary: "e-linux-td", partId: 5 },
    { id: "ir", x: 555, y: 691, title: "#033 红外传感条", sub: "#034 防夹光幕 · #038 采集板" },

    { id: "qr",    x: 974, y: 40,  title: "#047 二维码扫描器", sub: "电子票入口" },
    { id: "card",  x: 974, y: 118, title: "#053 / 054 证件阅读器", sub: "身份证与护照 · 选配" },
    { id: "fr",    x: 974, y: 196, title: "#055 人脸识别终端", sub: "FR · 选配" },
    { id: "wg",    x: 974, y: 274, title: "#060 韦根转换模块", sub: "Wiegand · 选配" },
    { id: "bio",   x: 974, y: 352, title: "#058 / 059 生物采集", sub: "指纹与虹膜 · 选配" },
    { id: "led",   x: 974, y: 430, title: "#061–069 灯与蜂鸣器", sub: "灯态与提示音" },
    { id: "motor", x: 974, y: 525, title: "#017 / 018 电机与驱动", sub: "门翼执行机构" },
    { id: "enc",   x: 974, y: 603, title: "#019 位置编码器", sub: "门翼位置反馈" },
    { id: "emerg", x: 974, y: 681, title: "#113 / 114 应急输入", sub: "紧急放行与消防信号" }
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
  const led = command("SET_LED_STATUS", "20260912102540000002", "Set LED Status", [{ led: 1, status: 1 }, { led: 2, status: 1 }]);
  const sound = command("PLAY_BUZZER", "20260912102540000003", "Play Buzzer", { voice: 3 });
  const serials = {
    ttyS0: "门 2 FR · 9600", ttyS1: "未分配", ttyS2: "TD · 9600 8N1",
    ttyS3: "门 1 2RD · 19200", ttyS4: "门 2 2RD · 38400", ttyS5: "门 1 FR · 9600"
  };

  const overview = {
    title: "#001 Linux 主控板", partId: 1, proto: "tcp",
    dir: "接收 IPC 指令，向 IPC 上报事件，通过串口对接 TD 等部件。",
    method: "网络通信（TCP/IP、HTTP，RJ45 以太网）+ 多路异步串口（UART；具体 RS-232 / RS-485 物理层按外设区分）",
    params: "GateAgent 监听 TCP 18002 和 16002。板载 manage_service 监听 HTTP 8080。",
    format: "18002 传输 eGate JSON。各外设使用自己的协议。",
    source: "RK3566 设备摸底笔记 · CH-1 双门配置",
    samples: [{ label: "串口分配摘要", value: serials }],
    note: "这是 CH-1 已记录的 6 路串口分配，其中 5 路已配置。摘要仅供对照，不能直接作为单门配置文件。"
  };

  // both 表示有请求和响应，单箭头表示所示数据的流向。illustration 标明推断的硬件路径。
  const edges = [
    {
      id: "e-ipc-linux", from: "ipc", to: "linux", port: -46, both: true, proto: "tcp", tag: "TCP 18002", partId: 1, relatedParts: [76, 161],
      dir: "IPC 主动连接 GateAgent，发送命令并接收应答和事件。",
      method: "网络通信 · TCP/IP 长连接（RJ45 以太网 · eGate v1.2 JSON 协议）",
      params: "TCP 18002 · UTF-8 JSON 流。MY_IPC 按完整 JSON 对象解码，一次读取可能只收到半条或多条消息。",
      format: "心跳 data 为对象，开关门 data 为数组。",
      source: "eGate v1.2 第 2、5、15 页 · MY_IPC / gate.go、ipc.go",
      samples: [
        { label: "心跳请求", value: heartbeat, note: "IPC 定期发出 HEART_BEAT。它只检查连接，不能据此判断开门或通行成功。" },
        { label: "心跳应答", value: heartbeatReply, note: "闸机保留请求的 cmd 和 billno，交换 source 与 target，并返回 code 200。" },
        { label: "开门 · 协议", value: command("OPEN_DOOR", "20260912102540001", "Open Door",
          [{ door: 1, status: 1, direct: 1, fr_mode: 1 }]),
          note: "第 5 页列出门 1 的 fr_mode，1 表示无 FR。status 为 1 时开门，direct 为 1 正向、2 反向。第 2 页简例省略了 fr_mode。" },
        { label: "开门 · MY_IPC", value: command("OPEN_DOOR", "20260912102540000001", "OPEN",
          [{ door: 1, status: 1, direct: 1 }]),
          note: "当前 MY_IPC 实现省略 fr_mode，示例保留了这一差异。对接前须核对目标固件的要求。" },
        { label: "关门 · MY_IPC", value: command("OPEN_DOOR", "20260912102545000004", "CLOSE",
          [{ door: 1, status: 0, direct: 1 }]), note: "开门和关门共用 OPEN_DOOR。status 为 0 表示关门，此时 direct 不参与方向判断。" }
      ]
    },
    {
      id: "e-cloud-ipc", from: "ipc", to: "cloud", route: "vertical", both: true, proto: "https", tag: "HTTPS", partId: null,
      dir: "IPC 发起查票和核销，票务平台返回结果。",
      method: "网络通信 · HTTPS / TLS（RESTful API · Supplier API v3.2 + Bearer 鉴权）",
      params: "Supplier API v3.2 · HTTPS · Bearer 认证。示例省略凭证。",
      format: "GET 查票，POST 提交 JSON 核销请求。",
      source: "MY_IPC / ticket.go · Status、Redeem、status · ipc.go",
      samples: [
        { label: "查票", value: "GET /redemption/" + scan.data.qr_code_content, note: "示例二维码为纯票码。IPC 提取 passcode 后查票，仅在预查状态为 PENDING 时提交核销。" },
        { label: "核销请求体", value: redeem, note: "POST /redemption。transaction_reference 取扫码事件的 billno，以便关联票务记录。" },
        { label: "响应字段节选", value: { data: { passcode: { redeem_status: "REDEEMED" } } },
          note: "当前 MY_IPC 从 data.passcode.redeem_status 读取核销结果，接受 REDEEMED、CHARGED 或 CHECKED_IN。" }
      ]
    },
    {
      id: "e-sw-ipc", from: "ipc", to: "sw", route: "switch", both: true, illustration: true, proto: "lan", tag: "Ethernet", partId: 88, relatedParts: [76, 77, 161],
      dir: "交换机在局域网内转发以太网帧。",
      method: "网络通信 · 以太网 IEEE 802.3（RJ45 双绞线 · 二层数据帧转发）",
      params: "图中以 IPC 接入交换机为例。交换机端口、速率和 VLAN 以现场为准。",
      format: "以太网帧封装网络层数据。",
      source: "部件台账 #076、#077、#088、#161",
      samples: [{ label: "封装层次示意", value: "以太网帧\n  └─ IPv4 包\n      └─ TCP 段\n          └─ eGate JSON 字节流的一部分" }],
      note: "IPC 与主控之间的逻辑连接可以经过交换机。交换机不负责解析票码或核销。"
    },
    {
      id: "e-web-linux", from: "web", to: "linux", port: -23, both: true, proto: "http", tag: "HTTP 8080", partId: 1,
      dir: "浏览器请求板载 manage_service，服务返回管理页面。",
      method: "网络通信 · HTTP/1.1（TCP/IP · 板载 manage_service Web 管理服务）",
      params: "CH-1 管理服务使用 HTTP 8080。MY_IPC 的本地网页默认使用 18081。",
      format: "HTTP 页面请求与响应",
      source: "RK3566 设备摸底笔记 · manage_service",
      samples: [{ label: "首页请求示例", value: "GET / HTTP/1.1\r\nHost: 192.168.10.86:8080\r\n\r\n" }],
      note: "此处只展示已知首页。控制命令走 GateAgent 的 TCP 18002 连接。"
    },
    {
      id: "e-panel-linux", from: "panel", to: "linux", port: 0, both: true, proto: "tcp", tag: "TCP 18002", partId: 1,
      dir: "现场 ControlPanel 作为客户端连接 CH-1，周期发送心跳。",
      method: "网络通信 · TCP/IP 长连接（局域网 · eGate v1.2 JSON 协议）",
      params: "控制台 192.168.1.250 → CH-1 192.168.1.170 的 TCP 18002。控制台自己的管理页面另用 HTTP 8080。",
      format: "eGate JSON 心跳",
      source: "设备台账 · ControlPanel、CH-1 · eGate 第 15 页",
      samples: [{ label: "协议心跳示例", value: heartbeat }],
      note: "这是双门现场记录。单门模拟中的 MY_IPC 和现场 ControlPanel 是两个客户端示例，不要求同时运行。"
    },
    {
      id: "e-lidar2d-linux", from: "lidar2d", to: "linux", port: 23, proto: "tcp", tag: "TCP 16002", partId: 42,
      dir: "GateAgent 提供二维雷达接入口。",
      method: "网络通信 · TCP/IP（RJ45 以太网 · 雷达原始应用层协议待核实）",
      params: "CH-1 记录了 TCP 16002 监听端口，雷达厂商的原始帧结构待核实。",
      format: "雷达输入与区域事件分属不同接口。",
      source: "RK3566 设备摸底笔记 · eGate 第 12–13 页",
      samples: [{ label: "区域事件 · 主控 → IPC", value: area }],
      note: "示例是 18002 上的区域占用事件，不能当作 16002 的雷达原始数据。具体区域编号由现场定义。"
    },
    {
      id: "e-2rd-linux", from: "m2rd", to: "linux", port: 46, proto: "uart", tag: "2RD 串口", partId: 41,
      dir: "2RD 模块向主控提供区域检测信息。",
      method: "异步串口通信 · UART（/dev/ttyS3、ttyS4；RS-232 / RS-485 / TTL 物理电平待核实）",
      params: "CH-1 门 1 使用 ttyS3，19200 波特。门 2 使用 ttyS4，38400 波特。",
      format: "串口配置可查，底层帧格式待核实。",
      source: "RK3566 设备摸底笔记 · config.json · eGate 第 12–13 页",
      samples: [{ label: "双门串口摘要", value: { ttyS3: serials.ttyS3, ttyS4: serials.ttyS4 } },
        { label: "区域事件 · 主控 → IPC", value: area }],
      note: "两路速率不同。区域状态变化时上报事件。第 12 页文字称 data 为对象，第 12–13 页报文示例用数组，此处沿用报文示例。"
    },
    {
      id: "e-lidar3d-radar", from: "lidar3d", to: "radar", route: "vertical", proto: "tcp", tag: "TCP 17001", partId: 43, relatedParts: [44, 45],
      dir: "三维雷达向独立的 3DGateDoor 处理板提供数据。",
      method: "网络通信 · TCP/IP（RJ45 以太网 · 雷达原始应用层协议待核实）",
      params: "设备台账记录雷达 192.168.10.221 与处理板 192.168.10.94 的 TCP 17001 连接。",
      format: "雷达原始帧待核实。人数事件使用数组。",
      source: "设备台账 · 3DGateDoor · eGate 第 24 页",
      samples: [{ label: "人数事件 · 主控 → IPC", value: report("EVENT_AREA_PERSON_COUNT", "20260912102539002",
        "Area Person Count", [{ area: 1, count: 1 }], "success") }],
      note: "人数事件仅说明 eGate 的统计结果格式。现有资料未确认这块处理板与单门主控之间的连接或事件映射。"
    },
    {
      id: "e-qr-linux", from: "qr", to: "linux", port: -50, illustration: true, proto: "bus", tag: "扫码输入", partId: 47,
      dir: "扫码器读取二维码。GateAgent 向 IPC 上报 EVENT_QR_CODE。",
      method: "USB（HID / 虚拟串口）或异步串口（RS-232 / TTL），实际接入方式待核实",
      params: "扫码器的 USB 或串口接入方式待核实。上报事件走 TCP 18002。",
      format: "data.qr_code_content 保存二维码原文。",
      source: "eGate 第 23–24 页 · MY_IPC / ipc.go",
      samples: [{ label: "扫码事件 · 主控 → IPC", value: scan }],
      note: "IPC 从二维码原文提取票码，再向 PrioTicket 查票。扫码成功只表示读到了内容。"
    },
    {
      id: "e-card-linux", from: "card", to: "linux", port: -30, illustration: true, proto: "bus", tag: "证件读取", partId: 53, relatedParts: [54, 50, 51, 52],
      dir: "证件阅读器向主控提供读取结果，再由主控通知 IPC。",
      method: "USB 或异步串口（RS-232 / RS-485），按阅读器型号确认（待核实）",
      params: "设备接口按阅读器型号确认。身份证与护照有各自的 eGate 事件。",
      format: "data 为对象，护照机读区保存在 mrz 中。",
      source: "eGate 第 16–18 页 · 部件台账 #050–054",
      samples: [
        { label: "身份证 · 主控 → IPC", value: report("EVENT_ID_CARD", "20260912102538011", "Read ID Card", { name: "测试旅客" }, "success") },
        { label: "护照 · 主控 → IPC", partId: 54, value: report("EVENT_PASSPORT", "20260912102538012", "Read Passport",
          { mrz: { line1: "DEMO_LINE_1", line2: "DEMO_LINE_2" } }, "success") }
      ],
      note: "字段仅用于展示结构，机读区文本为占位符。#050–052 的 IC、RFID 和 NFC 读卡器未确认使用同一事件。"
    },
    {
      id: "e-fr-linux", from: "fr", to: "linux", port: -10, proto: "uart", tag: "FR 串口", partId: 55,
      dir: "人脸终端提供核验结果，主控向 IPC 上报。",
      method: "异步串口通信 · RS-232 转韦根（Wiegand）（CH-1 记录 · /dev/ttyS5、ttyS0）",
      params: "CH-1 门 1 使用 ttyS5，门 2 使用 ttyS0，均为 9600 波特。",
      format: "EVENT_FACE_VERIFY 的 data 为对象。",
      source: "RK3566 设备摸底笔记 · eGate 第 21 页",
      samples: [{ label: "人脸核验 · 主控 → IPC", value: report("EVENT_FACE_VERIFY", "20260912102538013", "Face Verify",
        { quality_score: 94, liveness_score: 0.98, similarity_score: 0.92 }, "success") }],
      note: "示例只列出可选分数。人脸核验和人脸识别是不同的事件。"
    },
    {
      id: "e-wg-linux", from: "wg", to: "linux", port: 10, illustration: true, proto: "bus", tag: "韦根转换", partId: 60,
      dir: "韦根与串口之间的转换关系示意，具体方向取决于设备。",
      method: "脉冲电平总线（Wiegand D0/D1）↔ 异步串口（RS-232）协议转换",
      params: "CH-1 的 FR 配置涉及 232 转韦根，位宽与卡号编码待确认。",
      format: "Wiegand-26 教学示例",
      source: "RK3566 设备摸底笔记 · 部件台账 #060",
      samples: [{ label: "位串示例", value: "0 00101010 0001001000110100 1" }],
      note: "示例按首校验位、8 位设施码、16 位卡号和末校验位分组。转换模块可能位于 FR 链路内，图中单列方便查看。", undirected: true
    },
    {
      id: "e-bio-linux", from: "bio", to: "linux", port: 30, illustration: true, proto: "bus", tag: "生物采集", partId: 58, relatedParts: [59],
      dir: "指纹或虹膜采集器提供结果，主控上报对应事件。",
      method: "USB 或异步串口（RS-232 / RS-485），按采集器型号确认（待核实）",
      params: "具体采集器的传输协议待核实。两个事件的 data 均为数组。",
      format: "EVENT_FINGERPRINT 或 EVENT_IRIS",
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
      id: "e-linux-led", from: "linux", to: "led", port: 50, illustration: true, proto: "io", tag: "声光控制", partId: 61, relatedParts: [62, 67, 69],
      dir: "IPC 分别发送灯光命令和蜂鸣命令，由闸机执行。",
      method: "板级 IO / PWM / 继电器或经串口下发至驱动板控制（物理驱动方式待核实）",
      params: "灯组 1、2 支持 0 灭、1 绿、2 红、3 红绿同亮。组 4、8 另支持 4 黄和 8 蓝。实际驱动路径待核实。",
      format: "SET_LED_STATUS 用数组，PLAY_BUZZER 用对象。",
      source: "eGate 第 6–7、13–14 页 · MY_IPC / ipc.go",
      samples: [
        { label: "灯光 · IPC → 主控", value: led, note: "核销成功后，MY_IPC 将灯组 1 和 2 设为绿色。led 是协议组号，与 3D 零件编号分开使用。" },
        { label: "提示音 · IPC → 主控", partId: 69, value: sound, note: "MY_IPC 用 voice 3 提示成功，用 voice 4 提示失败。蜂鸣器使用独立命令。" }
      ]
    },
    {
      id: "e-linux-td", from: "linux", to: "td", route: "vertical", both: true, proto: "uart", tag: "ttyS2 · 9600", partId: 5, relatedParts: [1, 80],
      dir: "Linux 主控板向 TD 发指令，TD 回传门控状态。",
      method: "异步串口通信 · UART（/dev/ttyS2 · 摆闸协议 v1.2）；协议可选 RS-232 / RS-485 / CAN / TCP（CH-1 物理电平待实机核实）",
      params: "CH-1 使用 /dev/ttyS2，9600 波特，8N1。下方采用摆闸协议的示例模块地址。",
      format: "十六进制串口帧 · 帧头、长度、数据、BCC、帧尾",
      source: "摆闸通讯协议第 5–6、21 页 · RK3566 设备摸底笔记",
      samples: [{ label: "查询状态 · 主控 → TD", value: "7E 04 21 01 30 14 04 7A" }],
      note: "7E 为帧头，首个 04 表示 4 字节数据。21 为目的地址，01 为源地址，30 为命令，14 为查询参数。数据异或 21 ⊕ 01 ⊕ 30 ⊕ 14 得到 BCC 04，7A 为帧尾。数值均为十六进制。"
    },
    {
      id: "e-ir-td", from: "ir", to: "td", route: "vertical", illustration: true, proto: "io", tag: "遮挡检测", partId: 33, relatedParts: [34, 38],
      dir: "红外传感器提供遮挡信息，图中按门控侧采集示意。",
      method: "开关量电平信号 / GPIO（高低电平遮挡检测，具体直连或经采集板总线待核实）",
      params: "红外传感条、光幕和区域检测可能共用器件，具体接入与编号待核实。",
      format: "安全区事件 data 包含 door、zone。",
      source: "部件台账 #031–038 · eGate 第 11–12 页",
      samples: [
        { label: "占用 · 主控 → IPC", value: report("EVENT_SAFETY_ZONE_OCCUPIED", "20260912102541001", "Event Safety Zone Occupied", { door: 1, zone: 1 }) },
        { label: "清空 · 主控 → IPC", value: report("EVENT_SAFETY_ZONE_CLEARED", "20260912102543001", "Event Safety Zone Cleared", { door: 1, zone: 1 }) }
      ],
      note: "这是主控上报的业务事件。传感器的底层位序和电平未在 eGate 协议中定义。"
    },
    {
      id: "e-td-motor", from: "td", to: "motor", port: -31, illustration: true, proto: "io", tag: "驱动控制", partId: 17, relatedParts: [18],
      dir: "TD 通过驱动器控制门翼运动。",
      method: "功率与控制电信号 · PWM 调速 / 方向使能（驱动 24 V 直流电机，具体波形待核实）",
      params: "模型采用 PG500-128 的 24 V 直流电机参考。驱动器接口和控制波形待核实。",
      format: "执行关系示意",
      source: "部件台账 #005、#017–018",
      samples: [{ label: "执行顺序", value: "TD 门控板 → 电机驱动器 → 直流电机 → 门翼" }],
      note: "IPC 的开关门命令由控制器处理，不能用该 JSON 表示电机驱动信号。"
    },
    {
      id: "e-enc-td", from: "enc", to: "td", port: 0, illustration: true, proto: "io", tag: "位置反馈", partId: 19, relatedParts: [40],
      dir: "编码器向控制侧提供门翼位置反馈。",
      method: "反馈脉冲信号（AB 相正交脉冲或霍尔/磁编码，具体接口待核实）",
      params: "编码器接口、每转脉冲数和角度换算关系待核实。",
      format: "位置与负载是不同的反馈量。",
      source: "部件台账 #019、#040",
      samples: [{ label: "检测对象", value: "位置编码器 → 门翼位置\n电流检测电路 → 电机负载" }],
      note: "台账将位置编码器与电流检测电路分别列出，图中仅画出位置反馈。"
    },
    {
      id: "e-emerg-td", from: "emerg", to: "td", port: 31, illustration: true, proto: "io", tag: "应急信号", partId: 113, relatedParts: [114],
      dir: "应急输入与门控系统的功能关系示意。",
      method: "干接点开关量（Dry Contact）/ 继电器触点信号（常开/常闭接线待图纸确认）",
      params: "台账列出紧急放行按钮和消防输入接口。实际接收端、接线与电气参数待现场图纸确认。",
      format: "独立输入来源",
      source: "部件台账 #113–114",
      samples: [{ label: "部件对应", value: "#113  紧急放行按钮\n#114  消防信号输入接口" }],
      note: "本图仅用于认识部件职责，不能作为应急接线或验收依据。"
    }
  ];

  window.TURNSTILE_COMM_DATA = { protocols, nodes, edges, overview, width: 1110, height: 726 };
})();


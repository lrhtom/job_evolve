/* =========================================================
 * 4. 全量指令数据（严格对照 PDF v1.2 + Demo 扩展）
 * ========================================================= */
const COMMAND_CATEGORIES = [
  { id: "cat-ctrl", title: "一、闸机门控、灯光、语音与模式指令", desc: "由上位机 IPC(1) 下发至主控 EV(33) 的控制与查询指令" },
  { id: "cat-sensor", title: "二、通道通行、传感与安防告警事件", desc: "由下位机 EV(33) 主动上报的通行生命周期、安全区、尾随/闯入及传感器统计事件" },
  { id: "cat-periph", title: "三、证件读取与生物特征外设集成事件（Optional）", desc: "2026-09-12 新增外设模块上报报文（外层含 status: \"success\"，含大量 Base64 图像数据）" },
  { id: "cat-demo", title: "四、IPCDemo 现场私有扩展指令（协议文档未收录）", desc: "仅出现在新加坡项目 C# Demo 源码中的建连注册与门区统计事件" }
];

const COMMANDS_DATA = [
  {
    id: "OPEN_DOOR",
    section: "4.1",
    cat: "cat-ctrl",
    cnName: "开门 / 关门控制",
    dir: "IPC → EV",
    required: "Yes",
    demoState: "已实现(缺fr_mode)",
    pages: [4, 5],
    summary: "控制门 A(1) 或门 B(2) 按指定方向开启或关闭。data 为对象数组。",
    fields: [
      { name: "door", type: "integer", req: "Yes", desc: "门编号：1 - Door A（A门），2 - Door B（B门）。" },
      { name: "status", type: "integer", req: "Yes", desc: "门动作：0 - Close（关闭），1 - Open（开启）。" },
      { name: "direct", type: "integer", req: "Yes", desc: "开门方向：1 - Forward（正向），2 - Reverse（反向）。当 status=0 关门时该字段无效。" },
      { name: "fr_mode", type: "integer", req: "Yes", desc: "FR 模式：1 - No FR，2 - Person-ID 1:1 verification（人证1:1），3 - POTD。当 door=2 时该参数无效。" }
    ],
    example: `{
  "cmd": "OPEN_DOOR",
  "billno": "20251011102538028",
  "target": 33,
  "source": 1,
  "msg": "Open Door",
  "data": [
    {
      "door": 1,
      "status": 1,
      "direct": 1,
      "fr_mode": 1
    }
  ]
}`,
    note: "PDF 第 2 页示例展示了数组同时下发 door 1(status:1) 与 door 2(status:0)；Demo 中 DoorCommand.cs 暂未包含 fr_mode 字段。"
  },
  {
    id: "QUERY_DOOR_STATUS",
    section: "4.2",
    cat: "cat-ctrl",
    cnName: "查询门状态",
    dir: "IPC ↔ EV",
    required: "Yes",
    demoState: "已发送查询",
    pages: [5, 6],
    summary: "上位机发送时不带 data 参数，下位机返回各门当前开关与方向状态数组。",
    fields: [
      { name: "door", type: "integer", req: "Yes", desc: "门编号：1 - Door A，2 - Door B。" },
      { name: "status", type: "integer", req: "Yes", desc: "门当前状态：0 - Closed，1 - Open。" },
      { name: "direct", type: "integer", req: "Yes", desc: "开门方向：1 - Forward，2 - Reverse。" }
    ],
    example: `// 下位机返回示例
{
  "cmd": "QUERY_DOOR_STATUS",
  "billno": "20251011102538028",
  "target": 1,
  "source": 33,
  "msg": "Query Door Status",
  "data": [
    { "door": 1, "status": 1, "direct": 1 },
    { "door": 2, "status": 0, "direct": 1 }
  ]
}`,
    note: "PDF 正文写“returns data as an object”，但紧随其后的示例实际为对象数组 [{...}, {...}]；Demo 的 FormMain.cs 暂未做回包 UI 渲染。"
  },
  {
    id: "SET_LED_STATUS",
    section: "4.3",
    cat: "cat-ctrl",
    cnName: "设置 LED 灯组状态",
    dir: "IPC → EV",
    required: "Yes",
    demoState: "已实现",
    pages: [6, 7],
    summary: "控制全通道 8 组 LED 指示灯。示例 data 为数组，支持批量下发多组灯状态。",
    fields: [
      { name: "led", type: "integer", req: "Yes", desc: "LED 灯组编号（1 ~ 8，具体位置见硬件灯组位置图）。" },
      { name: "status", type: "integer", req: "Yes", desc: "灯状态按位掩码组合：0-Off；1-Green；2-Red；4-Yellow；8-Blue（详见下表）。" }
    ],
    extraTableTitle: "8 组 LED 灯支持的颜色掩码规范",
    extraHeaders: ["灯组编号", "支持状态说明（组合值=按位相加）"],
    extraRows: [
      ["1, 2, 3, 5, 6, 7", "红/绿双色：0 - Off，1 - Green，2 - Red，3 - Green + Red（组合亮灯）"],
      ["4, 8", "红/黄/绿/蓝四色：0 - Off，1 - Green，2 - Red，4 - Yellow，8 - Blue；组合如 5 = Green+Yellow，15 = 四色全亮"]
    ],
    example: `{
  "cmd": "SET_LED_STATUS",
  "billno": "20251011102538028",
  "target": 33,
  "source": 1,
  "msg": "Set LED Status",
  "data": [
    {
      "led": 1,
      "status": 1
    }
  ]
}`,
    note: "参数表简写了 0-Off / 1-On，实际必须按照第 7 页的位掩码表格传值（Demo 下拉框与 SetAllLEDStatus 均按 0/1/2/3/4/5/8/15 传值）。"
  },
  {
    id: "QUERY_PASS_MODEL",
    section: "4.4",
    cat: "cat-ctrl",
    cnName: "查询双向通行模式",
    dir: "IPC ↔ EV",
    required: "Yes",
    demoState: "已实现(仅入口)",
    pages: [8],
    summary: "上位机发空请求查询当前通道进出口工作模式与人脸识别模式，下位机在 data 对象中返回 4 个字段。",
    fields: [
      { name: "enter_mode", type: "integer", req: "Yes", desc: "入口通行模式：1 - Normal（普通/授权），2 - Cardless（无卡/自由）。" },
      { name: "fr_mode", type: "integer", req: "Yes", desc: "入口 FR 模式：1 - No FR，2 - Person-ID 1:1 verification，3 - POTD。" },
      { name: "exit_mode", type: "integer", req: "Yes", desc: "出口通行模式：1 - Normal，2 - Cardless。" },
      { name: "exit_fr_mode", type: "integer", req: "Yes", desc: "出口 FR 模式：1 - No FR，2 - Person-ID 1:1 verification，3 - POTD。" }
    ],
    example: `{
  "cmd": "QUERY_PASS_MODEL",
  "billno": "20251011102538028",
  "target": 1,
  "source": 33,
  "msg": "Query Pass Model",
  "data": {
    "enter_mode": 1,
    "fr_mode": 2,
    "exit_mode": 1,
    "exit_fr_mode": 2
  }
}`,
    note: "2026-09-02 新增双向参数 exit_mode / exit_fr_mode；中文旧版 v1 仍为 door_1 / door_2。"
  },
  {
    id: "SET_PASS_MODEL",
    section: "4.5",
    cat: "cat-ctrl",
    cnName: "设置双向通行模式",
    dir: "IPC → EV",
    required: "Yes",
    demoState: "已实现(仅入口)",
    pages: [8, 9],
    summary: "设置通道进/出口工作模式及对应 FR 核验模式，data 为对象。",
    fields: [
      { name: "enter_mode", type: "integer", req: "Yes", desc: "入口通行模式：1 - Normal，2 - Cardless。" },
      { name: "fr_mode", type: "integer", req: "Yes", desc: "FR 工作模式：1 - No FR，2 - Person-ID 1:1 verification，3 - POTD，4 - Cardless entry，5 - Cardless exit。" },
      { name: "exit_mode", type: "integer", req: "Yes", desc: "出口通行模式：1 - Normal，2 - Cardless。" },
      { name: "exit_fr_mode", type: "integer", req: "Yes", desc: "出口 FR 工作模式：1 - No FR，2 - Person-ID 1:1 verification，3 - POTD，4 - Cardless entry，5 - Cardless exit。" }
    ],
    example: `{
  "cmd": "SET_PASS_MODEL",
  "billno": "20251011102538028",
  "target": 33,
  "source": 1,
  "msg": "Set Pass Model",
  "data": {
    "enter_mode": 1,
    "fr_mode": 2,
    "exit_mode": 1,
    "exit_fr_mode": 2
  }
}`,
    note: "中文旧版中 1=授权进入, 2=自由进入, 3=禁止进入；新版 PassMode.cs 仅发送 enter_mode 和 fr_mode。"
  },
  {
    id: "PLAY_BUZZER",
    section: "4.14",
    cat: "cat-ctrl",
    cnName: "喇叭/蜂鸣器语音播报",
    dir: "IPC → EV",
    required: "Yes",
    demoState: "已实现",
    pages: [13, 14],
    summary: "触发下位机播放指定编号的提示音或报警声（0~8 共 9 组）。",
    fields: [
      { name: "voice", type: "integer", req: "Yes", desc: "声音编号（0~8）。" }
    ],
    extraTableTitle: "9 组内置声音对照表（融合 PDF 与中文协议描述）",
    extraHeaders: ["voice", "PDF 英文说明", "中文协议说明"],
    extraRows: [
      ["0", "Ding-dong doorbell sound", "叮咚 门铃声"],
      ["1", "Buzz error prompt tone", "卟卟 报错提示音"],
      ["2", "Ding elevator arrival prompt tone", "叮 电梯到达提示音"],
      ["3", "Operation success prompt tone", "操作成功提示音"],
      ["4", "Operation failure prompt tone", "操作失败提示音"],
      ["5", "Beep-beep-beep-beep fault alarm sound", "哔哔哔哔 故障提示声"],
      ["6", "Emergency alarm sound", "紧急警报声"],
      ["7", "Buzzer beeping sound", "蜂鸣器滴滴声"],
      ["8", "Anti-theft alarm sound", "防盗报警声"]
    ],
    example: `{
  "cmd": "PLAY_BUZZER",
  "billno": "20251011102538028",
  "target": 33,
  "source": 1,
  "msg": "Play Buzzer",
  "data": {
    "voice": 1
  }
}`
  },
  {
    id: "START_FR",
    section: "4.15",
    cat: "cat-ctrl",
    cnName: "启动 FR 人脸识别",
    dir: "IPC → EV",
    required: "Yes",
    demoState: "已实现(字段差异大)",
    pages: [14],
    summary: "触发 FR 人脸识别模块工作。注意文档表格、文档示例与 Demo 实现存在三处差异。",
    fields: [
      { name: "data / mode", type: "integer", req: "Yes", desc: "PDF 参数表字段名为 data（1-255），而 PDF 示例实际写为 \"mode\": 1。" }
    ],
    example: `// PDF v1.2 示例
{
  "cmd": "START_FR",
  "billno": "20260206134157903",
  "target": 33,
  "source": 1,
  "msg": "OPEN",
  "data": {
    "mode": 1
  }
}

// IPCDemo FormMain.cs 实际发送结构（btnSendFR_Click）
{
  "cmd": "START_FR",
  "billno": "...",
  "target": 33,
  "source": 1,
  "msg": "Start FR",
  "data": {
    "mode": 1044484, // NONE:1044480, HLGA:1044481, BIDIR:1044482, ENTRY_CARDLESS:1044483, ENTRY_FR:1044484, ENTRY_POTD:1044485, EXIT:1044486, WAKE_UP:1040384, STANDBY:1040385, TIMESTAMP:0
    "door_id": 1,
    "timestamp": "20261202145500"
  }
}`,
    note: "这是整套资料中与代码差异最大的指令，上线或联调前务必与闸机/FR 模块负责人核实到底按 mode=1~255 还是 104448x 码值对接。"
  },
  {
    id: "CLEAR_ALARM",
    section: "4.16",
    cat: "cat-ctrl",
    cnName: "清除所有报警",
    dir: "IPC → EV",
    required: "Yes",
    demoState: "已实现",
    pages: [15],
    summary: "上位机下发以清除下位机当前的尾随/闯入等告警状态，data 为空对象 {}。",
    fields: [],
    example: `{
  "cmd": "CLEAR_ALARM",
  "billno": "20260206134157903",
  "target": 33,
  "source": 1,
  "msg": "CLEAR_ALARM",
  "data": {}
}`,
    note: "Demo 中 btnClearAlarm_Click 未传 data 字段（仅传 cmd/billno/target/source/msg），建议正式对接补上 \"data\": {} 以满足 PDF 协议格式。"
  },
  {
    id: "HEART_BEAT",
    section: "4.17",
    cat: "cat-ctrl",
    cnName: "心跳包",
    dir: "IPC ↔ EV",
    required: "Yes",
    demoState: "未实现",
    pages: [15],
    summary: "由上位机周期性发送用于 TCP 长连接保活；下位机原样保留 cmd 与 billno，互换 target/source 并附带 code = 200 回复。",
    fields: [],
    example: `{
  "cmd": "HEART_BEAT",
  "billno": "20260206134157903",
  "target": 33,
  "source": 1,
  "msg": "Heartbeat",
  "data": {}
}`,
    note: "IPCDemo 目前尚未实现定时心跳，需在生产环境上位机中补上。"
  },
  {
    id: "SET_PASS_DIRECT",
    section: "4.18",
    cat: "cat-ctrl",
    cnName: "设置通道工作通行方向",
    dir: "IPC → EV",
    required: "Yes",
    demoState: "已实现(含BOTH=3)",
    pages: [15, 16],
    summary: "2026-09-02 新增指令，设置通道当前的工作通行方向。",
    fields: [
      { name: "direct", type: "integer", req: "Yes", desc: "通行方向：1 - Entry direction（进站方向），2 - Exit direction（出站方向）。（Demo 额外提供 3 - BOTH）" }
    ],
    example: `{
  "cmd": "SET_PASS_DIRECT",
  "billno": "20260206134157903",
  "target": 33,
  "source": 1,
  "msg": "Set Pass Direct",
  "data": {
    "direct": 1
  }
}`
  },

  /* ---------- 二、通道传感与安防事件 ---------- */
  {
    id: "EVENT_ENTER",
    section: "4.6",
    cat: "cat-sensor",
    cnName: "进入核验区事件",
    dir: "EV → IPC",
    required: "Yes",
    demoState: "已注释",
    pages: [9, 10],
    summary: "下位机主动上报：人员穿过对应门进入核验区。",
    fields: [
      { name: "door", type: "integer", req: "Yes", desc: "进入核验区的门编号：1 - Door A，2 - Door B。" }
    ],
    example: `{
  "cmd": "EVENT_ENTER",
  "billno": "20251011102538028",
  "target": 1,
  "source": 33,
  "msg": "Event Enter",
  "data": {
    "door": 1
  }
}`
  },
  {
    id: "EVENT_EXIT",
    section: "4.7",
    cat: "cat-sensor",
    cnName: "离开核验区事件",
    dir: "EV → IPC",
    required: "Yes",
    demoState: "未处理",
    pages: [10],
    summary: "下位机主动上报：人员通过对应门离开核验区。",
    fields: [
      { name: "door", type: "integer", req: "Yes", desc: "离开核验区的门编号：1 - Door A，2 - Door B。" }
    ],
    example: `{
  "cmd": "EVENT_EXIT",
  "billno": "20251011102538028",
  "target": 1,
  "source": 33,
  "msg": "Event Exit",
  "data": {
    "door": 1
  }
}`
  },
  {
    id: "EVENT_MANTRAP",
    section: "4.8",
    cat: "cat-sensor",
    cnName: "尾随事件",
    dir: "EV → IPC",
    required: "Yes",
    demoState: "已实现",
    pages: [10],
    summary: "下位机检测到多人尾随闯入核验区/互锁区时主动上报，无 data 参数。",
    fields: [],
    example: `{
  "cmd": "EVENT_MANTRAP",
  "billno": "20251011102538028",
  "target": 1,
  "source": 33,
  "msg": "Event Mantrap",
  "data": {}
}`
  },
  {
    id: "EVENT_BREAK_IN",
    section: "4.9",
    cat: "cat-sensor",
    cnName: "翻越 / 闯入事件",
    dir: "EV → IPC",
    required: "Yes",
    demoState: "Demo监听EVENT_INTRUSION",
    pages: [11],
    summary: "下位机检测到翻越门扇或强行闯入时主动上报，无 data 参数。",
    fields: [],
    example: `{
  "cmd": "EVENT_BREAK_IN",
  "billno": "20251011102538028",
  "target": 1,
  "source": 33,
  "msg": "Event Break In",
  "data": {}
}`,
    note: "注意：FormMain.cs 中注释掉了 EVENT_BREAK_IN，实际监听的是 EVENT_INTRUSION。"
  },
  {
    id: "EVENT_CLEAN",
    section: "4.10",
    cat: "cat-sensor",
    cnName: "核验区清空事件",
    dir: "EV → IPC",
    required: "Yes",
    demoState: "未处理",
    pages: [11],
    summary: "核验区人员全部离开、通道恢复空闲状态时下位机主动上报，无 data 参数。",
    fields: [],
    example: `{
  "cmd": "EVENT_CLEAN",
  "billno": "20251011102538028",
  "target": 1,
  "source": 33,
  "msg": "Event Clean",
  "data": {}
}`
  },
  {
    id: "EVENT_SAFETY_ZONE_OCCUPIED",
    section: "4.11",
    cat: "cat-sensor",
    cnName: "安全区占用事件",
    dir: "EV → IPC",
    required: "Yes",
    demoState: "已实现",
    pages: [11],
    summary: "门扇防夹安全区检测到有人或物占用时主动上报（常用于防夹保护与闭门联锁）。",
    fields: [
      { name: "door", type: "integer", req: "Yes", desc: "安全区所属门编号：1 - Door A，2 - Door B。" },
      { name: "zone", type: "integer", req: "Yes", desc: "安全区编号。" }
    ],
    example: `{
  "cmd": "EVENT_SAFETY_ZONE_OCCUPIED",
  "billno": "20251011102538028",
  "target": 1,
  "source": 33,
  "msg": "Event Safety Zone Occupied",
  "data": {
    "door": 1,
    "zone": 1
  }
}`
  },
  {
    id: "EVENT_SAFETY_ZONE_CLEARED",
    section: "4.12",
    cat: "cat-sensor",
    cnName: "安全区清空事件",
    dir: "EV → IPC",
    required: "Yes",
    demoState: "已实现(有重复分支)",
    pages: [11, 12],
    summary: "门扇防夹安全区恢复清空时由下位机主动上报。",
    fields: [
      { name: "door", type: "integer", req: "Yes", desc: "安全区所属门编号：1 - Door A，2 - Door B。" },
      { name: "zone", type: "integer", req: "Yes", desc: "安全区编号。" }
    ],
    example: `{
  "cmd": "EVENT_SAFETY_ZONE_CLEARED",
  "billno": "20251011102538028",
  "target": 1,
  "source": 33,
  "msg": "Event Safety Zone Cleared",
  "data": {
    "door": 1,
    "zone": 1
  }
}`
  },
  {
    id: "EVENT_AREA_OCCUPIED",
    section: "4.13",
    cat: "cat-sensor",
    cnName: "区域占位事件 (IR / Lidar)",
    dir: "EV → IPC",
    required: "Yes",
    demoState: "未实现",
    pages: [12, 13],
    summary: "由红外或激光雷达传感器触发。仅当区域占用状态发生变化时由下位机主动上报，data 为区域状态数组。",
    fields: [
      { name: "area", type: "integer", req: "Yes", desc: "区域编号（如示例中的 8000, 8001, 8002）。" },
      { name: "status", type: "integer", req: "Yes", desc: "区域状态：0 - Unoccupied（未占用），1 - Occupied（已占用）。" }
    ],
    example: `{
  "cmd": "EVENT_AREA_OCCUPIED",
  "billno": "20251011102538028",
  "target": 1,
  "source": 33,
  "msg": "Event Area Occupied",
  "data": [
    { "area": 8000, "status": 0 },
    { "area": 8001, "status": 1 },
    { "area": 8002, "status": 1 }
  ]
}`,
    note: "PDF 第 13 页强调：Note: This command is actively reported only when the area status changes."
  },
  {
    id: "EVENT_AREA_PERSON_COUNT",
    section: "4.27",
    cat: "cat-sensor",
    cnName: "区域人数统计事件",
    dir: "EV → IPC",
    required: "Yes",
    demoState: "未实现",
    pages: [24],
    summary: "2026-11-15 最新追加！当区域人数计数器检测到人员进入或离开区域时主动上报，data 为数组。",
    fields: [
      { name: "area", type: "integer", req: "Yes", desc: "区域编号（如 1, 2）。" },
      { name: "count", type: "integer", req: "Yes", desc: "该区域内当前实时人数。" }
    ],
    example: `{
  "cmd": "EVENT_AREA_PERSON_COUNT",
  "billno": "20260912102538028",
  "target": 1,
  "source": 33,
  "msg": "Area Person Count",
  "status": "success",
  "data": [
    { "area": 1, "count": 10 },
    { "area": 2, "count": 5 }
  ]
}`
  },

  /* ---------- 三、外设集成事件（Optional） ---------- */
  {
    id: "EVENT_ID_CARD",
    section: "4.19",
    cat: "cat-periph",
    cnName: "身份证读卡结果",
    dir: "EV → IPC",
    required: "No",
    demoState: "未实现",
    pages: [16, 17],
    summary: "身份证阅读器读卡后由下位机主动上报。data 为对象，含个人身份信息及 Base64 证件照。",
    fields: [
      { name: "name", type: "string", req: "No", desc: "姓名" },
      { name: "sex", type: "string", req: "No", desc: "性别" },
      { name: "nation", type: "string", req: "No", desc: "民族" },
      { name: "birth", type: "string", req: "No", desc: "出生日期，格式 yyyyMMdd" },
      { name: "address", type: "string", req: "No", desc: "住址" },
      { name: "id_number", type: "string", req: "No", desc: "身份证号码" },
      { name: "valid_from", type: "string", req: "No", desc: "有效期起始日期，格式 yyyyMMdd" },
      { name: "valid_to", type: "string", req: "No", desc: "有效期截止日期，格式 yyyyMMdd" },
      { name: "photo_base64", type: "string", req: "No", desc: "身份证照片（Base64 编码）" }
    ],
    example: `{
  "cmd": "EVENT_ID_CARD",
  "billno": "20260912102538028",
  "target": 1,
  "source": 33,
  "msg": "Read ID Card",
  "status": "success",
  "data": {
    "name": "张三",
    "sex": "男",
    "nation": "汉",
    "birth": "19900101",
    "address": "北京市朝阳区 XXX 街道 XX 号",
    "id_number": "110101199001011234",
    "valid_from": "20150101",
    "valid_to": "20350101",
    "photo_base64": "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAg..."
  }
}`
  },
  {
    id: "EVENT_PASSPORT",
    section: "4.20",
    cat: "cat-periph",
    cnName: "护照读卡结果 (含 MRZ 解析)",
    dir: "EV → IPC",
    required: "No",
    demoState: "未实现",
    pages: [17, 18, 19],
    summary: "护照阅读器读取护照后主动上报，包含原始两行 MRZ 机读码、解析后的结构化字段及护照头像 Base64。",
    fields: [
      { name: "mrz", type: "object", req: "No", desc: "原始 MRZ 机读码对象（含必填 line1: string, line2: string）。" },
      { name: "parsed_mrz", type: "object", req: "No", desc: "解析后的 MRZ 对象，包含 10 个子字段（见下表）。" },
      { name: "photo_base64", type: "string", req: "No", desc: "护照人脸照片（Base64 编码）。" }
    ],
    extraTableTitle: "parsed_mrz 嵌套子对象结构（Page 18）",
    extraHeaders: ["子字段名", "类型", "必填", "说明"],
    extraRows: [
      ["document_type", "string", "Yes", "证件类型（如 \"P\"）"],
      ["issuing_country", "string", "Yes", "签发国代码（如 \"CHN\"）"],
      ["surname", "string", "Yes", "姓"],
      ["given_names", "string", "Yes", "名"],
      ["document_number", "string", "Yes", "护照号码"],
      ["nationality", "string", "Yes", "国籍"],
      ["date_of_birth", "string", "Yes", "出生日期（如 \"1979-01-01\"）"],
      ["sex", "string", "Yes", "性别（\"M\" / \"F\"）"],
      ["expiry_date", "string", "Yes", "有效期至（如 \"2024-03-26\"）"],
      ["personal_number", "string", "No", "个人识别号（可为空串）"]
    ],
    example: `{
  "cmd": "EVENT_PASSPORT",
  "billno": "20260912102538028",
  "target": 1,
  "source": 33,
  "msg": "Read Passport",
  "status": "success",
  "data": {
    "mrz": {
      "line1": "P<CHNLIXIAOMING<<ZHANG<<<<<<<<<<<<<<<<<<",
      "line2": "E12345678CHN7901015M2403267<<<<<<<<<<<<<<04"
    },
    "parsed_mrz": {
      "document_type": "P",
      "issuing_country": "CHN",
      "surname": "ZHANG",
      "given_names": "XIAOMING",
      "document_number": "E12345678",
      "nationality": "CHN",
      "date_of_birth": "1979-01-01",
      "sex": "M",
      "expiry_date": "2024-03-26",
      "personal_number": ""
    },
    "photo_base64": "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAM..."
  }
}`
  },
  {
    id: "EVENT_FINGERPRINT",
    section: "4.21",
    cat: "cat-periph",
    cnName: "指纹采集结果",
    dir: "EV → IPC",
    required: "No",
    demoState: "未实现",
    pages: [19],
    summary: "指纹采集仪完成采集后主动上报，data 为指纹对象数组（支持多指采集）。",
    fields: [
      { name: "quality_score", type: "number", req: "Yes", desc: "指纹质量评分（如 85）。" },
      { name: "fingerprint_image_base64", type: "string", req: "Yes", desc: "指纹图像 Base64（WSQ 或 JPEG/PNG 格式）。" },
      { name: "finger_position", type: "string", req: "Yes", desc: "指位标识，如 RIGHT_INDEX、RIGHT_INDEX_2 等。" }
    ],
    example: `{
  "cmd": "EVENT_FINGERPRINT",
  "billno": "20260912102538028",
  "target": 1,
  "source": 33,
  "msg": "Capture Fingerprint",
  "status": "success",
  "data": [
    {
      "quality_score": 85,
      "fingerprint_image_base64": "UkVDMQAAAAD/////AAAB...",
      "finger_position": "RIGHT_INDEX"
    },
    {
      "quality_score": 85,
      "fingerprint_image_base64": "UkVDMQAAAAD/////AAAB...",
      "finger_position": "RIGHT_INDEX_2"
    }
  ]
}`
  },
  {
    id: "EVENT_IRIS",
    section: "4.22",
    cat: "cat-periph",
    cnName: "虹膜采集结果",
    dir: "EV → IPC",
    required: "No",
    demoState: "未实现",
    pages: [20],
    summary: "虹膜仪采集完成后主动上报，data 为左/右眼虹膜数据数组。",
    fields: [
      { name: "eye_side", type: "string", req: "Yes", desc: "眼别：LEFT - 左眼，RIGHT - 右眼。" },
      { name: "quality_score", type: "number", req: "Yes", desc: "虹膜图像质量分（如 92）。" },
      { name: "iris_image_base64", type: "string", req: "Yes", desc: "虹膜图像（Base64 编码）。" }
    ],
    example: `{
  "cmd": "EVENT_IRIS",
  "billno": "20260912102538028",
  "target": 1,
  "source": 33,
  "msg": "Capture Iris",
  "status": "success",
  "data": [
    { "eye_side": "RIGHT", "quality_score": 92, "iris_image_base64": "/9j/4AAQSkZJRg..." },
    { "eye_side": "LEFT", "quality_score": 92, "iris_image_base64": "/9j/4AAQSkZJRg..." }
  ]
}`
  },
  {
    id: "EVENT_FACE_VERIFY",
    section: "4.23",
    cat: "cat-periph",
    cnName: "人脸 1:1 核验结果",
    dir: "EV → IPC",
    required: "No",
    demoState: "未实现",
    pages: [21],
    summary: "人脸相机完成 1:1 人证比对后主动上报，data 为对象。",
    fields: [
      { name: "live_face_image_base64", type: "string", req: "No", desc: "现场活体抓拍人脸图（Base64）。" },
      { name: "quality_score", type: "number", req: "No", desc: "人脸质量分（如 94）。" },
      { name: "liveness_score", type: "number", req: "No", desc: "活体检测分（如 0.98）。" },
      { name: "similarity_score", type: "number", req: "No", desc: "1:1 比对相似度分（如 0.92）。" },
      { name: "face_data_base64", type: "string", req: "No", desc: "人脸特征模板数据（Base64）。" }
    ],
    example: `{
  "cmd": "EVENT_FACE_VERIFY",
  "billno": "20260912102538028",
  "target": 1,
  "source": 33,
  "msg": "Face Verify",
  "status": "success",
  "data": {
    "live_face_image_base64": "/9j/4AAQSkZJRgABAQEAYABgAADnICIs...",
    "quality_score": 94,
    "liveness_score": 0.98,
    "similarity_score": 0.92,
    "face_data_base64": "BAMFBAUGBwgJCgsMDQ4PEBESExQVFhcY..."
  }
}`
  },
  {
    id: "EVENT_FACE_RECOGNITION",
    section: "4.24",
    cat: "cat-periph",
    cnName: "人脸 1:N 识别结果",
    dir: "EV → IPC",
    required: "No",
    demoState: "未实现",
    pages: [21, 22],
    summary: "人脸相机完成 1:N 库比对识别后主动上报，data 为候选结果数组。",
    fields: [
      { name: "live_face_image_base64", type: "string", req: "No", desc: "现场抓拍人脸图（Base64）。" },
      { name: "quality_score", type: "number", req: "No", desc: "人脸质量分。" },
      { name: "liveness_score", type: "number", req: "No", desc: "活体检测分。" },
      { name: "similarity_score", type: "number", req: "No", desc: "人脸比对相似度分。" },
      { name: "user_id", type: "string", req: "No", desc: "匹配到的用户 ID。" },
      { name: "user_name", type: "string", req: "No", desc: "匹配到的用户姓名。" }
    ],
    example: `{
  "cmd": "EVENT_FACE_RECOGNITION",
  "billno": "20260912102538028",
  "target": 1,
  "source": 33,
  "msg": "Face Recognition",
  "status": "success",
  "data": [
    {
      "live_face_image_base64": "/9j/4AAQSkZJRgABAQEAYABgAADnICIs...",
      "quality_score": 94,
      "liveness_score": 0.98,
      "similarity_score": 0.92,
      "user_id": "1234567890",
      "user_name": "张三"
    }
  ]
}`
  },
  {
    id: "EVENT_FACE_CAPTURE",
    section: "4.25",
    cat: "cat-periph",
    cnName: "人脸抓拍结果",
    dir: "EV → IPC",
    required: "No",
    demoState: "未实现",
    pages: [22, 23],
    summary: "人脸相机完成现场单张抓拍后主动上报，data 为对象。",
    fields: [
      { name: "live_face_image_base64", type: "string", req: "No", desc: "现场抓拍人脸图（Base64）。" },
      { name: "quality_score", type: "number", req: "No", desc: "人脸质量分。" },
      { name: "liveness_score", type: "number", req: "No", desc: "活体检测分。" }
    ],
    example: `{
  "cmd": "EVENT_FACE_CAPTURE",
  "billno": "20260912102538028",
  "target": 1,
  "source": 33,
  "msg": "Face Capture",
  "status": "success",
  "data": {
    "live_face_image_base64": "/9j/4AAQSkZJRgABAQEAYABgAADnICIs...",
    "quality_score": 94,
    "liveness_score": 0.98
  }
}`
  },
  {
    id: "EVENT_QR_CODE",
    section: "4.26",
    cat: "cat-periph",
    cnName: "二维码扫描结果",
    dir: "EV → IPC",
    required: "No",
    demoState: "未实现",
    pages: [23, 24],
    summary: "二维码扫码窗读取到二维码后主动上报，data 为对象。",
    fields: [
      { name: "qr_code_content", type: "string", req: "Yes", desc: "解码得到的二维码文本/URL 内容。" }
    ],
    example: `{
  "cmd": "EVENT_QR_CODE",
  "billno": "20260912102538028",
  "target": 1,
  "source": 33,
  "msg": "Scan QR Code",
  "status": "success",
  "data": {
    "qr_code_content": "https://www.example.com"
  }
}`
  },

  /* ---------- 四、Demo 私有指令 ---------- */
  {
    id: "REG_CLIENT",
    section: "Demo",
    cat: "cat-demo",
    cnName: "客户端建连注册（仅 Demo）",
    dir: "IPC → EV",
    required: "Demo 独有",
    demoState: "已实现",
    pages: [],
    summary: "两份协议文档均未记录。IPCDemo 在 TCP 连接成功瞬间自动发送此报文向闸机服务注册客户端身份。",
    fields: [
      { name: "client_type", type: "integer", req: "Demo", desc: "固定为 1（在 sentClientRegist 中发送）。" }
    ],
    example: `{
  "cmd": "REG_CLIENT",
  "billno": "20261202145500001",
  "target": 33,
  "source": 1,
  "msg": "Client Regist",
  "data": {
    "client_type": 1
  }
}`
  },
  {
    id: "EVENT_COUNT_SYNC",
    section: "Demo",
    cat: "cat-demo",
    cnName: "门区累计通行人数同步（仅 Demo）",
    dir: "EV → IPC",
    required: "Demo 独有",
    demoState: "已实现",
    pages: [],
    summary: "两份协议文档均未记录。IPCDemo 收到后解析 CountSyncData 并刷新界面的 A/B 门 Enter 与 Leave 大号计数标签。",
    fields: [
      { name: "doorId", type: "integer", req: "Demo", desc: "门编号：1-A门，2-B门。" },
      { name: "enterTotal", type: "integer", req: "Demo", desc: "累计进入人数。" },
      { name: "leaveTotal", type: "integer", req: "Demo", desc: "累计离开人数。" }
    ],
    example: `{
  "cmd": "EVENT_COUNT_SYNC",
  "billno": "20261202145500002",
  "target": 1,
  "source": 33,
  "msg": "Count Sync",
  "data": {
    "doorId": 1,
    "enterTotal": 120,
    "leaveTotal": 118
  }
}`
  }
];

/* =========================================================
 * 5. PDF 24 页逐页完整分页索引 (Page 1 ~ Page 24)
 * ========================================================= */
const PDF_PAGES = [
  { page: 1, chapter: "封面 · 更新历史 · 1. Overview · 2. Data Structure (起)", blocks: [
    { type: "history", title: "Document Update History（文档版本迭代记录）" },
    { type: "text", title: "1. Overview（概述与通信约定）", text: "本协议描述上位机 TCP 通信格式。\n• IPC (Client)：外围上位机系统，地址固定为 1\n• EV (Server)：eGate 闸机主控，地址固定为 33\n• Communication port：18002" },
    { type: "note", title: "2. Data Structure（章节标题起始，正文接第 2 页）" }
  ], cmds: [] },
  { page: 2, chapter: "2. Data Structure（JSON 示例与信封字段前半部分）", blocks: [
    { type: "text", title: "统一通信包约定", text: "所有请求和响应均采用 UTF-8 JSON 格式，通过 target 和 source 区分传输方向（EV=33，IPC=1）。" },
    { type: "code", title: "Page 2 · OPEN_DOOR（原文双门示例）", code: `{\n  "cmd": "OPEN_DOOR",\n  "billno": "20251011102538028",\n  "target": 33,\n  "source": 1,\n  "msg": "Open Door",\n  "data": [\n    { "door": 1, "status": 1, "direct": 1 },\n    { "door": 2, "status": 0, "direct": 1 }\n  ]\n}` },
    { type: "envelope", slice: [0, 4], title: "Data Structure 字段说明（第 1~4 行：cmd, billno, target, source）" }
  ], cmds: ["OPEN_DOOR"] },
  { page: 3, chapter: "2. Data Structure (续) · 3. Command Set（命令集前 12 条）", blocks: [
    { type: "envelope", slice: [4, 6], title: "Data Structure 字段说明（第 5~6 行：msg, data）" },
    { type: "cmdtable", slice: [0, 12], title: "3. Command Set（第 1~12 条：OPEN_DOOR ~ EVENT_SAFETY_ZONE_CLEARED 跨页首行）" }
  ], cmds: ["OPEN_DOOR","QUERY_DOOR_STATUS","SET_LED_STATUS","QUERY_PASS_MODEL","SET_PASS_MODEL","EVENT_ENTER","EVENT_EXIT","EVENT_MANTRAP","EVENT_BREAK_IN","EVENT_CLEAN","EVENT_SAFETY_ZONE_OCCUPIED","EVENT_SAFETY_ZONE_CLEARED"] },
  { page: 4, chapter: "3. Command Set (续) · 4.1 OPEN_DOOR（参数表起）", blocks: [
    { type: "cmdtable", slice: [11, 27], title: "3. Command Set（第 12~27 条：含 EVENT_AREA_OCCUPIED、8 类外设及 EVENT_AREA_PERSON_COUNT）" },
    { type: "cmdslice", cmdId: "OPEN_DOOR", fieldRange: [0, 2], showExample: false, title: "4.1 OPEN_DOOR 参数表前半（door, status）" }
  ], cmds: ["OPEN_DOOR","EVENT_AREA_OCCUPIED","PLAY_BUZZER","START_FR","CLEAR_ALARM","HEART_BEAT","SET_PASS_DIRECT","EVENT_ID_CARD","EVENT_PASSPORT","EVENT_FINGERPRINT","EVENT_IRIS","EVENT_FACE_VERIFY","EVENT_FACE_RECOGNITION","EVENT_FACE_CAPTURE","EVENT_QR_CODE","EVENT_AREA_PERSON_COUNT"] },
  { page: 5, chapter: "4.1 OPEN_DOOR (续) · 4.2 QUERY_DOOR_STATUS (起)", blocks: [
    { type: "cmdslice", cmdId: "OPEN_DOOR", fieldRange: [1, 4], showExample: true, title: "4.1 OPEN_DOOR（status 说明、direct、fr_mode 与完整示例）" },
    { type: "cmdslice", cmdId: "QUERY_DOOR_STATUS", fieldRange: [0, 2], showExample: false, title: "4.2 QUERY_DOOR_STATUS 参数表前半（door, status）" }
  ], cmds: ["OPEN_DOOR", "QUERY_DOOR_STATUS"] },
  { page: 6, chapter: "4.2 QUERY_DOOR_STATUS (续) · 4.3 SET_LED_STATUS (起)", blocks: [
    { type: "cmdslice", cmdId: "QUERY_DOOR_STATUS", fieldRange: [2, 3], showExample: true, title: "4.2 QUERY_DOOR_STATUS（direct 与返回值示例）" },
    { type: "cmdslice", cmdId: "SET_LED_STATUS", fieldRange: [0, 2], showExample: false, title: "4.3 SET_LED_STATUS 参数表（led, status）" }
  ], cmds: ["QUERY_DOOR_STATUS", "SET_LED_STATUS"] },
  { page: 7, chapter: "4.3 SET_LED_STATUS（示例与 8 组 LED 状态表）", blocks: [
    { type: "cmdslice", cmdId: "SET_LED_STATUS", fieldRange: [], showExample: true, showExtra: true, title: "4.3 SET_LED_STATUS JSON 示例与 8 组灯颜色组合定义" }
  ], cmds: ["SET_LED_STATUS"] },
  { page: 8, chapter: "4.4 QUERY_PASS_MODEL · 4.5 SET_PASS_MODEL (起)", blocks: [
    { type: "cmdslice", cmdId: "QUERY_PASS_MODEL", fieldRange: [0, 4], showExample: true, title: "4.4 QUERY_PASS_MODEL 完整表与示例" },
    { type: "cmdslice", cmdId: "SET_PASS_MODEL", fieldRange: [0, 1], showExample: false, title: "4.5 SET_PASS_MODEL 参数表首行（enter_mode）" }
  ], cmds: ["QUERY_PASS_MODEL", "SET_PASS_MODEL"] },
  { page: 9, chapter: "4.5 SET_PASS_MODEL (续) · 4.6 EVENT_ENTER (起)", blocks: [
    { type: "cmdslice", cmdId: "SET_PASS_MODEL", fieldRange: [1, 4], showExample: true, title: "4.5 SET_PASS_MODEL（fr_mode、exit_mode、exit_fr_mode 与示例）" },
    { type: "cmdslice", cmdId: "EVENT_ENTER", fieldRange: [0, 1], showExample: false, title: "4.6 EVENT_ENTER 参数表（door）" }
  ], cmds: ["SET_PASS_MODEL", "EVENT_ENTER"] },
  { page: 10, chapter: "4.6 EVENT_ENTER (例) · 4.7 EVENT_EXIT · 4.8 EVENT_MANTRAP", blocks: [
    { type: "cmdslice", cmdId: "EVENT_ENTER", fieldRange: [], showExample: true, title: "4.6 EVENT_ENTER 示例" },
    { type: "cmdslice", cmdId: "EVENT_EXIT", fieldRange: [0, 1], showExample: true, title: "4.7 EVENT_EXIT 完整定义与示例" },
    { type: "text", title: "4.8 EVENT_MANTRAP", text: "Tailgating event（尾随事件）。由下位机主动上报，没有 data 参数。" }
  ], cmds: ["EVENT_ENTER", "EVENT_EXIT", "EVENT_MANTRAP"] },
  { page: 11, chapter: "4.9 BREAK_IN · 4.10 CLEAN · 4.11 SAFETY_ZONE_OCCUPIED · 4.12 起", blocks: [
    { type: "text", title: "4.9 EVENT_BREAK_IN", text: "Climbing/break-in event（翻越/闯入事件）。由下位机主动上报，没有 data 参数。" },
    { type: "text", title: "4.10 EVENT_CLEAN", text: "Verification zone cleared event（核验区清空事件）。由下位机主动上报，没有 data 参数。" },
    { type: "cmdslice", cmdId: "EVENT_SAFETY_ZONE_OCCUPIED", fieldRange: [0, 2], showExample: true, title: "4.11 EVENT_SAFETY_ZONE_OCCUPIED 完整定义与示例" },
    { type: "note", title: "4.12 EVENT_SAFETY_ZONE_CLEARED（标题引语，表与示例见第 12 页）" }
  ], cmds: ["EVENT_BREAK_IN", "EVENT_CLEAN", "EVENT_SAFETY_ZONE_OCCUPIED", "EVENT_SAFETY_ZONE_CLEARED"] },
  { page: 12, chapter: "4.12 SAFETY_ZONE_CLEARED (续) · 4.13 AREA_OCCUPIED (起)", blocks: [
    { type: "cmdslice", cmdId: "EVENT_SAFETY_ZONE_CLEARED", fieldRange: [0, 2], showExample: true, title: "4.12 EVENT_SAFETY_ZONE_CLEARED 参数表与示例" },
    { type: "cmdslice", cmdId: "EVENT_AREA_OCCUPIED", fieldRange: [0, 2], showExample: false, title: "4.13 EVENT_AREA_OCCUPIED 参数表（area, status）与示例起" }
  ], cmds: ["EVENT_SAFETY_ZONE_CLEARED", "EVENT_AREA_OCCUPIED"] },
  { page: 13, chapter: "4.13 AREA_OCCUPIED (续) · 4.14 PLAY_BUZZER (起)", blocks: [
    { type: "cmdslice", cmdId: "EVENT_AREA_OCCUPIED", fieldRange: [], showExample: true, title: "4.13 EVENT_AREA_OCCUPIED 示例结尾与 Note（仅区域状态变化时主动上报）" },
    { type: "cmdslice", cmdId: "PLAY_BUZZER", fieldRange: [0, 1], showExample: true, title: "4.14 PLAY_BUZZER 参数表与示例" }
  ], cmds: ["EVENT_AREA_OCCUPIED", "PLAY_BUZZER"] },
  { page: 14, chapter: "4.14 PLAY_BUZZER (声音表) · 4.15 START_FR", blocks: [
    { type: "cmdslice", cmdId: "PLAY_BUZZER", fieldRange: [], showExample: false, showExtra: true, title: "4.14 PLAY_BUZZER 9 组声音编号表（0 ~ 8）" },
    { type: "cmdslice", cmdId: "START_FR", fieldRange: [0, 1], showExample: true, title: "4.15 START_FR（注意：表写字段 data，示例写 mode: 1）" }
  ], cmds: ["PLAY_BUZZER", "START_FR"] },
  { page: 15, chapter: "4.16 CLEAR_ALARM · 4.17 HEART_BEAT · 4.18 SET_PASS_DIRECT (起)", blocks: [
    { type: "cmdslice", cmdId: "CLEAR_ALARM", fieldRange: [], showExample: true, title: "4.16 CLEAR_ALARM（data: {}）" },
    { type: "cmdslice", cmdId: "HEART_BEAT", fieldRange: [], showExample: true, title: "4.17 HEART_BEAT（cmd/billno 不变，互换 target/source，code=200）" },
    { type: "cmdslice", cmdId: "SET_PASS_DIRECT", fieldRange: [0, 1], showExample: false, title: "4.18 SET_PASS_DIRECT 参数表（direct: 1-进, 2-出）" }
  ], cmds: ["CLEAR_ALARM", "HEART_BEAT", "SET_PASS_DIRECT"] },
  { page: 16, chapter: "4.18 SET_PASS_DIRECT (例) · 4.19 EVENT_ID_CARD (表)", blocks: [
    { type: "cmdslice", cmdId: "SET_PASS_DIRECT", fieldRange: [], showExample: true, title: "4.18 SET_PASS_DIRECT JSON 示例" },
    { type: "cmdslice", cmdId: "EVENT_ID_CARD", fieldRange: [0, 9], showExample: false, title: "4.19 EVENT_ID_CARD 9 个可选参数字段表" }
  ], cmds: ["SET_PASS_DIRECT", "EVENT_ID_CARD"] },
  { page: 17, chapter: "4.19 EVENT_ID_CARD (例) · 4.20 EVENT_PASSPORT (起)", blocks: [
    { type: "cmdslice", cmdId: "EVENT_ID_CARD", fieldRange: [], showExample: true, title: "4.19 EVENT_ID_CARD JSON 示例（含 status: success）" },
    { type: "cmdslice", cmdId: "EVENT_PASSPORT", fieldRange: [0, 3], showExample: false, title: "4.20 EVENT_PASSPORT 主表（mrz, parsed_mrz, photo_base64）与 mrz 子对象（line1, line2）" }
  ], cmds: ["EVENT_ID_CARD", "EVENT_PASSPORT"] },
  { page: 18, chapter: "4.20 EVENT_PASSPORT（parsed_mrz 10 字段表与示例前段）", blocks: [
    { type: "cmdslice", cmdId: "EVENT_PASSPORT", fieldRange: [], showExample: false, showExtra: true, title: "4.20 parsed_mrz 子对象 10 字段结构表" },
    { type: "text", title: "Page 18 示例前段提示", text: "本页下半部分包含 EVENT_PASSPORT 的 mrz 与 parsed_mrz JSON 示例，photo_base64 跨页接第 19 页。" }
  ], cmds: ["EVENT_PASSPORT"] },
  { page: 19, chapter: "4.20 EVENT_PASSPORT (例尾) · 4.21 EVENT_FINGERPRINT", blocks: [
    { type: "cmdslice", cmdId: "EVENT_PASSPORT", fieldRange: [], showExample: true, title: "4.20 EVENT_PASSPORT 完整 JSON 示例（含 photo_base64）" },
    { type: "cmdslice", cmdId: "EVENT_FINGERPRINT", fieldRange: [0, 3], showExample: true, title: "4.21 EVENT_FINGERPRINT 数组结构表与示例" }
  ], cmds: ["EVENT_PASSPORT", "EVENT_FINGERPRINT"] },
  { page: 20, chapter: "4.22 EVENT_IRIS（虹膜采集）", blocks: [
    { type: "cmdslice", cmdId: "EVENT_IRIS", fieldRange: [0, 3], showExample: true, title: "4.22 EVENT_IRIS 完整定义（LEFT / RIGHT）与双数组元素示例" }
  ], cmds: ["EVENT_IRIS"] },
  { page: 21, chapter: "4.23 EVENT_FACE_VERIFY · 4.24 EVENT_FACE_RECOGNITION (起)", blocks: [
    { type: "cmdslice", cmdId: "EVENT_FACE_VERIFY", fieldRange: [0, 5], showExample: true, title: "4.23 EVENT_FACE_VERIFY 1:1 核验完整定义与示例" },
    { type: "note", title: "4.24 EVENT_FACE_RECOGNITION（1:N 识别标题引语，参数与示例见第 22 页）" }
  ], cmds: ["EVENT_FACE_VERIFY", "EVENT_FACE_RECOGNITION"] },
  { page: 22, chapter: "4.24 EVENT_FACE_RECOGNITION (续) · 4.25 EVENT_FACE_CAPTURE (起)", blocks: [
    { type: "cmdslice", cmdId: "EVENT_FACE_RECOGNITION", fieldRange: [0, 6], showExample: true, title: "4.24 EVENT_FACE_RECOGNITION 1:N 数组表与示例" },
    { type: "note", title: "4.25 EVENT_FACE_CAPTURE（抓拍事件标题引语，表与示例见第 23 页）" }
  ], cmds: ["EVENT_FACE_RECOGNITION", "EVENT_FACE_CAPTURE"] },
  { page: 23, chapter: "4.25 EVENT_FACE_CAPTURE (续) · 4.26 EVENT_QR_CODE (表)", blocks: [
    { type: "cmdslice", cmdId: "EVENT_FACE_CAPTURE", fieldRange: [0, 3], showExample: true, title: "4.25 EVENT_FACE_CAPTURE 完整参数表与示例" },
    { type: "cmdslice", cmdId: "EVENT_QR_CODE", fieldRange: [0, 1], showExample: false, title: "4.26 EVENT_QR_CODE 参数表（qr_code_content）" }
  ], cmds: ["EVENT_FACE_CAPTURE", "EVENT_QR_CODE"] },
  { page: 24, chapter: "4.26 EVENT_QR_CODE (例) · 4.27 EVENT_AREA_PERSON_COUNT", blocks: [
    { type: "cmdslice", cmdId: "EVENT_QR_CODE", fieldRange: [], showExample: true, title: "4.26 EVENT_QR_CODE JSON 示例" },
    { type: "cmdslice", cmdId: "EVENT_AREA_PERSON_COUNT", fieldRange: [0, 2], showExample: true, title: "4.27 EVENT_AREA_PERSON_COUNT（2026-11-15 新增区域人数统计）" }
  ], cmds: ["EVENT_QR_CODE", "EVENT_AREA_PERSON_COUNT"] }
];

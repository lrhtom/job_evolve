/* =========================================================
 * 1. 资料库每个文件的作用（按工程目录层级结构化）
 * ========================================================= */
const FILE_GROUPS = [
  {
    id: "fg-docs",
    title: "1. 业务笔记与通信协议文档",
    badge: "3 个文件",
    items: [
      {
        path: "业务与技术资料库/note.md",
        tags: ["业务备忘", "Markdown"],
        role: "项目背景说明笔记",
        detail: "记录该套 TCP 协议与 C# Demo 为新加坡项目现场正在使用的方案，作为资料库总起说明。"
      },
      {
        path: "业务与技术资料库/eGate Peripheral TCP Communication Protocol v1.2.pdf",
        tags: ["核心基准", "24 页", "更新至 2026-11-15"],
        role: "最新正式英文外设 TCP 通信协议（evolve / Tangxh 维护）",
        detail: "规定通信端口 18002、IPC(1) 与 EV(33) 地址及全量 27 条指令；覆盖门控、LED、蜂鸣器、双向通行模式、通行方向、红外/雷达占位与人数统计、心跳清警，以及身份证/护照/二维码/指纹/虹膜/人脸等外设事件。"
      },
      {
        path: "业务与技术资料库/IPCDemo.20261202/IPCDemo/上位机TCP通信协议_20260324.v1.md",
        tags: ["早期草稿", "2026-03"],
        role: "早期中文版上位机 TCP 通信协议",
        detail: "共 14 个早期命令，保留了较详细的中文场景说明（如 9 组蜂鸣器拟声解释、旧版 door_1/door_2 通行模式）；部分数据结构已被 v1.2 PDF 替代，适合作为中文语义补充参考。"
      }
    ]
  },
  {
    id: "fg-config",
    title: "2. IPCDemo 解决方案与工程配置",
    badge: "4 个文件",
    items: [
      {
        path: "IPCDemo.20261202/IPCDemo/IPCDemo.sln",
        tags: ["VS2022", "Solution"],
        role: "Visual Studio 解决方案入口文件",
        detail: "引用 IPCDemo/IPCDemo.csproj，配置 Debug|Any CPU 与 Release|Any CPU 构建目标。"
      },
      {
        path: "IPCDemo.20261202/IPCDemo/IPCDemo/IPCDemo.csproj",
        tags: [".NET 4.6.1", "WinExe"],
        role: "C# WinForms 工程项目文件",
        detail: "声明输出为 WinExe，引用 Newtonsoft.Json 13.0.1（本地 packages 目录），包含全部 .cs 源码及 FormMain/Properties 资源清单。注：第 41 行显式指定了 v4.8\\System.dll 的 HintPath。"
      },
      {
        path: "IPCDemo.20261202/IPCDemo/IPCDemo/App.config",
        tags: ["运行时配置", "IP/端口"],
        role: "服务端连接地址与运行时配置文件",
        detail: "appSettings 中配置 ServerIP=192.168.10.51（注释中保留 192.168.10.41）、ServerPort=17001；startup 指定 .NETFramework v4.6.1。"
      },
      {
        path: "IPCDemo.20261202/IPCDemo/IPCDemo/packages.config",
        tags: ["NuGet"],
        role: "第三方 NuGet 依赖声明",
        detail: "仅声明 Newtonsoft.Json 13.0.1（targetFramework=net461），不依赖外网即可使用本地 packages 离线构建。"
      }
    ]
  },
  {
    id: "fg-core",
    title: "3. 核心通信层与 WinForms 交互源码",
    badge: "6 个文件",
    items: [
      {
        path: "IPCDemo.20261202/IPCDemo/IPCDemo/Program.cs",
        tags: ["入口", "22 行"],
        role: "应用程序主入口点",
        detail: "启用 WinForms 视觉样式并调用 Application.Run(new FormMain()) 启动主控制台窗体。"
      },
      {
        path: "IPCDemo.20261202/IPCDemo/IPCDemo/TcpClientHelper.cs",
        tags: ["TCP Socket", "122 行"],
        role: "异步 TCP 长连接通信封装类",
        detail: "提供 ConnectAsync、SendAsync、Disconnect 及后台 ReceiveLoopAsync（4096 字节循环读取 UTF-8 字符串并通过 MessageReceived 事件抛回消息）。注意：未做跨读取半包缓冲拼接。"
      },
      {
        path: "IPCDemo.20261202/IPCDemo/IPCDemo/MultJsonParse.cs",
        tags: ["粘包处理", "44 行"],
        role: "多 JSON 对象粘包解析器",
        detail: "ParseMultipleJsonObjects 使用 JsonTextReader 配合 reader.SupportMultipleContent = true，将单次收到的连续多个顶级 JSON 对象拆解为 List<JObject>。"
      },
      {
        path: "IPCDemo.20261202/IPCDemo/IPCDemo/FormMain.cs",
        tags: ["核心逻辑", "1006 行"],
        role: "主界面控制逻辑与报文收发中心",
        detail: "窗体加载即连接闸机并发送 REG_CLIENT；封装 OpenDoor、GetDoorStatus、SetLEDStatus（含 6 套自定义灯光组合 Custom1~6）、PlayBuzzer、Query/SetPassModel、START_FR、CLEAR_ALARM、SET_PASS_DIRECT 等指令发送；ParseDataAsync 负责分发处理服务端回传事件与统计刷新。"
      },
      {
        path: "IPCDemo.20261202/IPCDemo/IPCDemo/FormMain.Designer.cs",
        tags: ["UI 布局", "880 行"],
        role: "WinForms 界面控件与布局定义代码",
        detail: "定义 8 个 GroupBox（Door、LED、Pass Model、FR、Buzzer、Event、Pass Direct、Alarm）、A/B 门进出大号统计 Label 以及底部日志文本框 tbLog。"
      },
      {
        path: "IPCDemo.20261202/IPCDemo/IPCDemo/FormMain.resx",
        tags: ["窗体资源"],
        role: "FormMain 设计器 XML 资源文件",
        detail: "存储窗体设计器元数据与本地化资源结构，供 MSBuild 编译嵌入程序集。"
      }
    ]
  },
  {
    id: "fg-models",
    title: "4. 数据模型层（IPCDemo/model/）",
    badge: "8 个文件",
    items: [
      {
        path: "IPCDemo/model/BaseCommand.cs",
        tags: ["泛型信封"],
        role: "统一 JSON 协议外层模型 BaseCommand<T>",
        detail: "映射 cmd、billno、target、source、msg、data 六个标准协议字段，所有强类型指令均通过该泛型类序列化。"
      },
      {
        path: "IPCDemo/model/DoorCommand.cs",
        tags: ["门控模型"],
        role: "门动作与查询参数模型（door / status / direct）",
        detail: "用于 OPEN_DOOR 与 QUERY_DOOR_STATUS 的 data 数组元素（尚未包含 v1.2 新增的 fr_mode 字段）。"
      },
      {
        path: "IPCDemo/model/LedCommand.cs",
        tags: ["灯控模型"],
        role: "LED 灯组状态参数模型（led / status）",
        detail: "对应 1~8 号灯组控制，1-3/5-7 支持绿(1)/红(2)/红绿(3)；4 与 8 号支持红黄绿蓝 4-bit 位掩码组合（1/2/4/8，全亮=15）。"
      },
      {
        path: "IPCDemo/model/BuzzerCommand.cs",
        tags: ["语音模型"],
        role: "蜂鸣器播放参数模型（voice）",
        detail: "定义 voiceID -> json \"voice\"（当前 FormMain.cs PlayBuzzer 方法使用匿名对象序列化而未直接实例化此类）。"
      },
      {
        path: "IPCDemo/model/PassMode.cs",
        tags: ["新版通行模式"],
        role: "v1.2 入口侧通行模式模型（enter_mode / fr_mode）",
        detail: "用于 FormMain 新版下拉框控制与 QUERY_PASS_MODEL 解析；尚未补充 v1.2 出口侧 exit_mode 与 exit_fr_mode。"
      },
      {
        path: "IPCDemo/model/DoorMode.cs",
        tags: ["旧版遗留"],
        role: "旧版双门通行模式模型（door_1 / door_2）",
        detail: "对应中文旧版协议 v1（1=授权进入, 2=自由进入, 3=禁止进入），当前代码已注释弃用，改为 PassMode。"
      },
      {
        path: "IPCDemo/model/CountSyncData.cs",
        tags: ["Demo 私有事件"],
        role: "门区通行人数同步数据模型（doorId / enterTotal / leaveTotal）",
        detail: "配合 EVENT_COUNT_SYNC 更新界面 A/B 门 Enter 与 Leave 大字计数器（两份协议文档中均未收录该命令）。"
      },
      {
        path: "IPCDemo/model/EventData.cs",
        tags: ["事件模型"],
        role: "安全区与门事件解析模型（door / eventId）",
        detail: "用于反序列化 EVENT_SAFETY_ZONE_OCCUPIED / EVENT_SAFETY_ZONE_CLEARED 等事件的 data 对象。"
      }
    ]
  },
  {
    id: "fg-props",
    title: "5. 属性、资源、构建产物与缓存目录",
    badge: "5 组",
    items: [
      {
        path: "IPCDemo/Properties/AssemblyInfo.cs",
        tags: ["程序集信息"],
        role: "程序集元数据声明",
        detail: "定义程序集标题 IPCDemo、GUID 与版本号 1.0.0.0。"
      },
      {
        path: "IPCDemo/Properties/Resources.resx & Resources.Designer.cs",
        tags: ["静态资源"],
        role: "项目级强类型静态资源模板",
        detail: "VS 默认生成的项目资源容器，当前未包含自定义图片或字符串资源。"
      },
      {
        path: "IPCDemo/Properties/Settings.settings & Settings.Designer.cs",
        tags: ["用户配置"],
        role: "ApplicationSettings 强类型配置模板",
        detail: "VS 默认生成，当前实际配置读写通过 System.Configuration.ConfigurationManager 读取 App.config。"
      },
      {
        path: "IPCDemo/bin/Release/",
        tags: ["可直接运行", "历史归档包"],
        role: "预编译可执行程序与发布打包目录",
        detail: "包含 IPCDemo.exe、IPCDemo.exe.config（192.168.10.51:17001）、Newtonsoft.Json.dll、IPCDemo.pdb、System.dll，以及 3 个历史压缩包（IPCDemo.Release.zip、Release.zip、Release.1102.zip）。"
      },
      {
        path: ".vs/ · obj/ · packages/",
        tags: ["缓存/依赖"],
        role: "IDE 工作区缓存、编译中间产物与离线 NuGet 包",
        detail: ".vs 为 VS 本地会话状态，obj 为 MSBuild 中间文件，packages 存放 Newtonsoft.Json 13.0.1 离线 DLL。"
      }
    ]
  }
];

/* =========================================================
 * 2. 版本演进差异 & 代码隐患清单
 * ========================================================= */
const DIFF_ITEMS = [
  {
    item: "TCP 连接端口",
    cnV1: "未注明端口",
    pdfV12: "明确固定为 18002",
    demoCode: "App.config 默认配置 192.168.10.51:17001",
    level: "warn",
    advice: "联调前必须确认现场下位机网关实际监听端口是 17001 还是 18002。"
  },
  {
    item: "客户端注册握手 (REG_CLIENT)",
    cnV1: "无此指令",
    pdfV12: "无此指令",
    demoCode: "ConnectToGate 成功后立即发送 REG_CLIENT（data: { client_type: 1 }）",
    level: "danger",
    advice: "若接入新服务端/模拟器，需确认下位机是否要求必须先发 REG_CLIENT 才下发事件。"
  },
  {
    item: "通行模式 (SET / QUERY_PASS_MODEL)",
    cnV1: "data: { door_1, door_2 }（1授权/2自由/3禁止）",
    pdfV12: "data: { enter_mode, fr_mode, exit_mode, exit_fr_mode }（fr_mode 含 4/5 免刷卡）",
    demoCode: "PassMode.cs 仅实现了 { enter_mode, fr_mode }（缺少出口侧两字段）",
    level: "warn",
    advice: "若涉及双向刷脸/免证通行，需按 v1.2 补齐 exit_mode 与 exit_fr_mode。"
  },
  {
    item: "开门指令 (OPEN_DOOR)",
    cnV1: "data[]: { door, status, direct }",
    pdfV12: "新增 fr_mode（1-No FR, 2-1:1, 3-POTD，仅 door=1 有效）",
    demoCode: "DoorCommand.cs 仅含 door / status / direct，未传 fr_mode",
    level: "info",
    advice: "需联动门 A 人脸核验策略时，在 DoorCommand 补充 fr_mode 字段。"
  },
  {
    item: "启动人脸识别 (START_FR)",
    cnV1: "data: { data: 123 }（1-255）",
    pdfV12: "参数表写字段名 data(1-255)，但示例写 { mode: 1 }",
    demoCode: "发送 { mode: 1044480~1044486 / 1040384~1040385 / 0, door_id, timestamp }",
    level: "danger",
    advice: "差异最大处！Demo 实际发送的是类 Wiegand/内部状态魔数 + door_id + timestamp，须与固件实测确认。"
  },
  {
    item: "闯入事件命令名",
    cnV1: "EVENT_BREAK_IN",
    pdfV12: "EVENT_BREAK_IN（无 data 参数）",
    demoCode: "FormMain.cs 监听 EVENT_INTRUSION（注释掉了 EVENT_BREAK_IN）",
    level: "warn",
    advice: "正式接入建议同时兼容 EVENT_BREAK_IN 与 EVENT_INTRUSION。"
  },
  {
    item: "通行人数统计 (EVENT_COUNT_SYNC)",
    cnV1: "无此指令",
    pdfV12: "有 EVENT_AREA_PERSON_COUNT（area + count 数组），无 EVENT_COUNT_SYNC",
    demoCode: "监听 EVENT_COUNT_SYNC（doorId / enterTotal / leaveTotal）刷新大字计数",
    level: "warn",
    advice: "新加坡现网可能仍使用 EVENT_COUNT_SYNC 推送门通过总数，而区域传感器用 EVENT_AREA_PERSON_COUNT。"
  },
  {
    item: "通行方向 (SET_PASS_DIRECT)",
    cnV1: "无此指令",
    pdfV12: "direct: 1-Entry direction, 2-Exit direction",
    demoCode: "cmbDirect 下拉框提供 ENTER(1)、EXIT(2)、BOTH(3)",
    level: "info",
    advice: "确认下位机是否支持 direct = 3（双向同时放行）。"
  },
  {
    item: "LED 参数描述",
    cnV1: "表格写 0-关闭/1-开启，下文列表给出 1/2/3 与 1/2/4/8 组合",
    pdfV12: "同样表格写 0-Off/1-On，下文 8 组灯列表给出位掩码组合",
    demoCode: "按位掩码发送，例如组 4/8 发 15 表示红绿黄蓝全亮",
    level: "info",
    advice: "开发以位掩码（1绿、2红、4黄、8蓝，按位或组合）为准。"
  }
];

const CODE_BUGS = [
  {
    title: "隐患 1：RunLog 跨线程 Invoke 传参数量不匹配",
    loc: "FormMain.cs · 第 72-78 行",
    severity: "高（运行时崩溃/丢日志）",
    desc: "tbLog.Invoke(new Action<string, string>(RunLog), message); 委托签名为 2 个 string 参数，但实际只传了 1 个实参。当 TcpClientHelper 后台接收线程回调 TcpClientHelper_MessageReceived -> RunLog(obj) 时会触发 TargetParameterCountException。",
    fix: "改为 tbLog.Invoke(new Action<string, string>(RunLog), message, command ?? \"\");"
  },
  {
    title: "隐患 2：EVENT_SAFETY_ZONE_CLEARED 连续重复判断形成死分支",
    loc: "FormMain.cs · 第 159-169 行",
    severity: "中（UI 状态不恢复）",
    desc: "连续写了两个一模一样的 else if ((string)item[\"cmd\"] == \"EVENT_SAFETY_ZONE_CLEARED\")，导致第二个分支（将 btnEventMantrap 与 btnEventBreakIn 恢复为 LightGreen）永远无法执行。",
    fix: "确认第二个分支原本是否对应 EVENT_CLEAN 或 CLEAR_ALARM 响应，修正 cmd 名称或合并处理逻辑。"
  },
  {
    title: "隐患 3：4096 字节直接反序列化无半包拼接（大报文必炸）",
    loc: "TcpClientHelper.cs · 第 90-102 行 + MultJsonParse.cs",
    severity: "高（接入 PDF v1.2 外设必现）",
    desc: "MultJsonParse 仅解决了多个短 JSON 粘在一次 ReadAsync 里的“粘包”问题；但 PDF v1.2 中的身份证、护照、指纹、虹膜、人脸事件均带有大体积 Base64 图像（轻易超过 4KB），单次 ReadAsync 会发生 TCP 半包截断，导致 JSON 解析抛出异常。",
    fix: "在接收循环维护 StringBuilder / 字节流缓冲区，按 JSON 花括号深度（或协议协商的帧边界分隔符）提取完整 JSON 对象后再反序列化，未闭合半包留待下次 ReadAsync 拼接。"
  },
  {
    title: "隐患 4：IPCDemo.csproj 硬编码引用 v4.8\\System.dll",
    loc: "IPCDemo.csproj · 第 40-42 行",
    severity: "低（跨机编译受阻）",
    desc: "项目 TargetFrameworkVersion 为 v4.6.1，但 System 引用写了绝对 HintPath 指向 v4.8\\System.dll。未安装 .NET 4.8 Targeting Pack 的电脑上打开工程可能报错。",
    fix: "若需跨机器构建，可删除该 System 引用的硬编码 HintPath，恢复默认 <Reference Include=\"System\" />。"
  }
];

/* =========================================================
 * 3. PDF 第1-2章基础元信息
 * ========================================================= */
const PDF_UPDATE_HISTORY = [
  { date: "2026-01-07", author: "Tangxh", content: "Initial version（初始版本）" },
  { date: "2026-09-02", author: "Tangxh", content: "1. 为 SET_PASS_MODEL 和 QUERY_PASS_MODEL 新增双向通行参数；2. 新增 SET_PASS_DIRECT 指令" },
  { date: "2026-09-12", author: "Tangxh", content: "整合外设模块通信协议：新增 EVENT_ID_CARD, EVENT_PASSPORT, EVENT_FINGERPRINT, EVENT_IRIS, EVENT_FACE_VERIFY, EVENT_FACE_RECOGNITION, EVENT_FACE_CAPTURE, EVENT_QR_CODE 事件参数与示例" },
  { date: "2026-11-15", author: "Tangxh", content: "新增 EVENT_AREA_PERSON_COUNT 区域人数统计事件" }
];

const ENVELOPE_FIELDS = [
  { name: "cmd", type: "string", req: "Yes", desc: "指令类型（Command type），决定 data 具体载荷结构。" },
  { name: "billno", type: "string", req: "Yes", desc: "业务流水号，唯一标识本次请求，典型格式 yyyyMMddHHmmssSSS（如 20251011102538028）。" },
  { name: "target", type: "integer", req: "Yes", desc: "目标地址（接收方）：发给闸机填 33，闸机发给上位机填 1。" },
  { name: "source", type: "integer", req: "Yes", desc: "源地址（发送方）：上位机固定 1，下位机 EV 固定 33。" },
  { name: "msg", type: "string", req: "No", desc: "附加消息字段，用于传递提示、错误信息或备注，可为空。" },
  { name: "data", type: "object / array", req: "Yes", desc: "指令参数载荷，具体结构为对象 {} 或对象数组 []，取决于 cmd 类型。" },
  { name: "status / code (扩展)", type: "string / integer", req: "视指令", desc: "v1.2 外设主动上报事件示例中外层附带 \"status\": \"success\"；心跳响应说明中提及 code = 200。" }
];

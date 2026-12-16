    const STORAGE_KEY = "egate_jupyter_notebook_v1";
    const CATEGORIES = [{"id": "g-hw", "code": "01", "title": "硬件产品与通道结构", "children": [{"id": "c-evolve", "code": "1.1", "title": "Evolve 实体闸机选型"}, {"id": "c-mantrap", "code": "1.2", "title": "RWS 双门 Mantrap 与外设"}]}, {"id": "g-biz", "code": "02", "title": "业务模式与票务核销", "children": [{"id": "c-modes", "code": "2.1", "title": "双门进场模式与通行流程"}, {"id": "c-prio", "code": "2.2", "title": "PrioTicket V3.2 电子票闭环"}]}, {"id": "g-proto", "code": "03", "title": "eGate 协议与网络基础", "children": [{"id": "c-tcp", "code": "3.1", "title": "网络拓扑与 TCP 字节流"}, {"id": "c-cmd", "code": "3.2", "title": "信封路由与核心指令/事件"}, {"id": "c-bio", "code": "3.3", "title": "证件与生物外设数据"}]}, {"id": "g-eng", "code": "04", "title": "软件工程与系统实现", "children": [{"id": "c-ipc", "code": "4.1", "title": "IPCDemo 与 MY_IPC (Go)"}, {"id": "c-sim", "code": "4.2", "title": "单门仿真与实验边界"}]}, {"id": "g-qa", "code": "05", "title": "测试验收、安全与排障", "children": [{"id": "c-v31", "code": "5.1", "title": "双门原型测试 v3.1 口径"}, {"id": "c-1208", "code": "5.2", "title": "12-08 现场故障与安全机制"}]}, {"id": "g-custom", "code": "06", "title": "自定义练习题库", "children": [{"id": "c-custom", "code": "6.1", "title": "我新增的题目"}]}];
    const DEFAULT_QUESTIONS = [{"id": "q-01", "categoryId": "c-evolve", "tags": ["FT120-N", "尺寸"], "title": "FT120-N 的外型尺寸和通道宽度是多少？", "prompt": "用一句话写出外型尺寸、标准通道宽度与可定制范围。", "hint": "圆形单通道 `Φ1600×H2300 mm`，标准通道 `650 mm`（可定制 `600–700 mm`）。"}, {"id": "q-02", "categoryId": "c-evolve", "tags": ["FT120-N", "结构"], "title": "FT120-N 的箱体材质、转臂动作与通行速度是什么？", "prompt": "简述材质、每次旋转角度与 2026 PDF 的通行速度。", "hint": "碳钢框架+钢化玻璃（可选 SUS304/316），透明有机玻璃转臂每次 `120°` 旋转且支持无级防反转，速度 `≥20 人/分`。"}, {"id": "q-03", "categoryId": "c-evolve", "tags": ["FT120-N", "电气"], "title": "FT120-N 的供电电压、电机与 2026 PDF 功耗分别是多少？", "prompt": "一句话写出输入电源、电机电压与待机/运行/峰值功耗。", "hint": "输入 `AC 110–240V 50/60Hz` 转 `DC 24V` 无刷电机，功耗为待机 `35W` / 运行 `50W` / 峰值 `80W`。"}, {"id": "q-04", "categoryId": "c-evolve", "tags": ["FT120-ND", "结构"], "title": "FT120-ND 相比 FT120-N 的外形尺寸和通道独立性有何不同？", "prompt": "说明跑道圆双通道的结构优势。", "hint": "外型为 `L2400×W1600×H2300 mm` 一体双通道，左右两隔间完全独立控制与防尾随，可分设为进/出通道。"}, {"id": "q-05", "categoryId": "c-evolve", "tags": ["FT120-ND", "接口"], "title": "FT120-ND 的双通道功耗与电气接口和 FT120-N 相比少哪一项？", "prompt": "对比两者的功耗三档数值与接口清单。", "hint": "双通道总功耗 `65W/90W/150W`，接口为 `RS232 / RS485 / Four TTL`（规格书未列 `Dry contact`）。"}, {"id": "q-06", "categoryId": "c-evolve", "tags": ["PG500-128", "尺寸"], "title": "PG500-128 的单机箱尺寸、材质和宽窄通道尺寸各是多少？", "prompt": "写出箱体长宽高、不锈钢牌号与标准/宽通道数值。", "hint": "单机箱 `L1600×W128×H980 mm`（`1.5mm SUS#304` 拉丝），支持 `600 mm` 标准通道和 `900 mm` 轮椅宽通道（双通道图总宽 `2184 mm`）。"}, {"id": "q-07", "categoryId": "c-evolve", "tags": ["PG500-128", "性能"], "title": "PG500-128 的开关门耗时、通行速度、功耗和红外对数是多少？", "prompt": "一句话报出速通摆闸的核心性能参数。", "hint": "`90°` 对开耗时 `0.4s–1.2s`，速度 `>25 人/分`，功耗 `10W/65W/100W`，标配 `8 对` 红外（可选 `12 对`）。"}, {"id": "q-08", "categoryId": "c-evolve", "tags": ["可靠性", "高频"], "title": "MCBF 与 MTTR 分别是什么意思？三款 Evolve 机型的指标是多少？", "prompt": "写出中文含义与统一规格值。", "hint": "`MCBF` 是平均无故障循环次数（`≥15 million times`），`MTTR` 是平均修复时间（`≤30 min`）。"}, {"id": "q-09", "categoryId": "c-evolve", "tags": ["版本差异", "核对"], "title": "FT120-N Datasheet.pdf (2026) 与旧版 EN.doc 有哪 4 处差异？", "prompt": "列出冲突项并指明应以哪一份为准。", "hint": "功耗（`35/50/80W` vs `20/95/100W`）、温区（`-15~60℃` vs `-15~50℃`）、速度（`≥20` vs `>25 人/分`）及 EN.doc 把 MCBF 误写为 `1500million`，应以 2026 PDF 为准。"}, {"id": "q-10", "categoryId": "c-evolve", "tags": ["边界", "PG300"], "title": "PG300 当前在项目文档中的状态是什么？Evolve 规格书缺哪类信息？", "prompt": "说明资料边界，防止误填参数。", "hint": "`PG300` 因仓库无正式规格书而暂缓建页；且 Evolve 规格书只含机械与底层电气接口，不含上位机软件 TCP/JSON 协议。"}, {"id": "q-11", "categoryId": "c-mantrap", "tags": ["双门架构", "高频"], "title": "RWS 双门通道自入口到出口的 5 段拓扑顺序是什么？", "prompt": "写出 A/B/C 三区和两道门翼的排列顺序。", "hint": "`A 扫描区 → Flap 1 → B 两门间隔离区 (Mantrap) → Flap 2 → C 出口区`。"}, {"id": "q-12", "categoryId": "c-mantrap", "tags": ["架构差异"], "title": "PG500-128 与 RWS 双门 Mantrap 原型机的门翼数量本质差异是什么？", "prompt": "一句话区分两者物理结构。", "hint": "`PG500-128` 每通道仅中部有一对门翼，而 RWS 原型机有前后两道 Flap 门翼在中间夹出 B 隔离核验区。"}, {"id": "q-13", "categoryId": "c-mantrap", "tags": ["门翼规格"], "title": "原型表主表 Row 14 规定的 Flap 门翼开关时长范围是多少？", "prompt": "写出单次开关时长规格。", "hint": "`Flap 1 / Flap 2` 开关时长规格为 `0.4s–1.2s`。"}, {"id": "q-14", "categoryId": "c-mantrap", "tags": ["外设", "CR5400"], "title": "A 区底座前端的 CR5400 是什么外设？", "prompt": "一句话说出功能与物理位置。", "hint": "金融卡/实体卡读卡器（Fin card scanner），位于 A 区前端（含顶盖开启检测）。"}, {"id": "q-15", "categoryId": "c-mantrap", "tags": ["外设", "KR9000"], "title": "A 区底座中部的 KR9000 是什么外设？", "prompt": "一句话说明其用途。", "hint": "护照/旅行证件扫描仪（Passport scanner），用于读取护照与证件信息。"}, {"id": "q-16", "categoryId": "c-mantrap", "tags": ["外设", "扫码"], "title": "2D 扫码器在通道中负责读取什么凭证？", "prompt": "一句话回答。", "hint": "负责读取二维条码/电子票 QR 码并触发预校验或核销流程。"}, {"id": "q-17", "categoryId": "c-mantrap", "tags": ["外设", "FR"], "title": "Sense Keeper 在 B 区承担什么角色？", "prompt": "一句话说出名称、位置与触发方式。", "hint": "靠近 `Flap 2` 的人脸识别（FR）核验终端，标准条件下等待 `Wiegand` 触发唤醒刷脸。"}, {"id": "q-18", "categoryId": "c-mantrap", "tags": ["传感", "LiDAR"], "title": "沿通道布置的传感条与 LiDAR 有哪 4 项核心安全职责？", "prompt": "一句话概括。", "hint": "负责行人移动追踪、防夹安全区保护、B 区尾随判断以及 C 区逆行/占用联锁。"}, {"id": "q-19", "categoryId": "c-mantrap", "tags": ["接口", "ECS"], "title": "什么是 Wiegand（韦根）和 ECS？", "prompt": "各用半句话精准定义。", "hint": "`Wiegand` 是门禁/读卡/FR 终端与控制器间传触发凭证信号的接口，`ECS` 是负责预校验、放行触发与告警复位的外部中央控制系统。"}, {"id": "q-20", "categoryId": "c-mantrap", "tags": ["联调", "SIT"], "title": "原型表里反复提到的 SIT 是指什么阶段？", "prompt": "一句话解释缩写与验证范围。", "hint": "`SIT`（System Integration Testing）是把原型接入真实 `ECS`、`Wiegand` 及火警信号进行联调的系统集成测试阶段。"}, {"id": "q-21", "categoryId": "c-modes", "tags": ["模式", "Cardless"], "title": "Cardless 无卡模式的完整进场流程是什么？", "prompt": "用箭头写出 A/B/Flap1/Flap2/FR 的顺序。", "hint": "A 区检测到人自动开 `Flap 1` → 进 B 后关 `Flap 1` → `FR` 核验成功才开 `Flap 2`。"}, {"id": "q-22", "categoryId": "c-modes", "tags": ["模式", "Scan"], "title": "Scan 模式相比 Cardless 模式多出了哪一步？", "prompt": "一句话指出差异。", "hint": "需先在 A 区扫证件并预校验通过后才开 `Flap 1`，进 B 后再关门做 `FR` 核验开门 2。"}, {"id": "q-23", "categoryId": "c-modes", "tags": ["模式", "Non-FR"], "title": "Non-FR 模式如何通行？原表第 41 行状态与备注是什么？", "prompt": "一句话回答流程及当前状态。", "hint": "先预校验再进 B 按双门顺序通行且免 `FR`，原表该行标记为 `NA` 并备注等待固件更新。"}, {"id": "q-24", "categoryId": "c-modes", "tags": ["模式"], "title": "为什么双门 Mantrap 强调“进门关前门、核验后再开后门”？", "prompt": "一句话说出核心安防目的。", "hint": "物理隔断入口与出口，防止未授权人员直闯或紧贴持证人尾随进入高安防区域。"}, {"id": "q-25", "categoryId": "c-modes", "tags": ["异常", "防夹"], "title": "行人慢行或滞留在安全区时，闸机必须怎么动作？", "prompt": "一句话答出安全优先原则。", "hint": "触发防夹保护禁止贸然关门夹人，给出提示或报警并等待安全区彻底清空。"}, {"id": "q-26", "categoryId": "c-modes", "tags": ["异常", "折返"], "title": "行人在 B 区核验中途决定折返退出时应如何处置？", "prompt": "一句话答出放行与授权处理。", "hint": "允许按原方向退出并撤销当次通行授权、复位通道状态。"}, {"id": "q-27", "categoryId": "c-modes", "tags": ["异常", "C区"], "title": "C 出口区有人占用时，Flap 1 和 Flap 2 期望怎么联动？", "prompt": "一句话说出互锁保护策略。", "hint": "阻止新行人进入（锁闭 `Flap 1`），且若门 2 已开出现 C 区闯入需告警并闭门（注意主表多项因此记 `F`）。"}, {"id": "q-28", "categoryId": "c-modes", "tags": ["异常", "尾随"], "title": "什么是 Tailgating（尾随）？检测到后期望怎样处置？", "prompt": "一句话说明定义与告警要求。", "hint": "未授权人员紧跟持证人同时闯入，应立即触发声光告警并拒止，且保持告警直到清空并满足复位条件。"}, {"id": "q-29", "categoryId": "c-prio", "tags": ["PrioTicket", "端点"], "title": "PrioTicket Supplier API V3.2 的 3 个核心端点是什么？", "prompt": "写出 Method + Path。", "hint": "`POST /oauth2/token`（取令牌）、`GET /redemption/{passcode}`（预查票态）、`POST /redemption`（正式核销）。"}, {"id": "q-30", "categoryId": "c-prio", "tags": ["PrioTicket", "状态"], "title": "单门自动核销预查时，只有什么票态才会发起核销请求？", "prompt": "写出确切的枚举值。", "hint": "仅当预查票态为 `PENDING` 时才发起核销。"}, {"id": "q-31", "categoryId": "c-prio", "tags": ["PrioTicket", "状态", "高频"], "title": "核销接口返回哪 3 种状态之一才允许下发开门指令？", "prompt": "写出全部 3 个枚举值。", "hint": "只有返回 `REDEEMED`、`CHARGED` 或 `CHECKED_IN` 才允许开门放行。"}, {"id": "q-32", "categoryId": "c-prio", "tags": ["PrioTicket", "异常"], "title": "列举至少 4 个常见的 PrioTicket 异常或拒止票态值。", "prompt": "一句话列出枚举名称。", "hint": "常见异常态有 `ALREADY_REDEEMED`、`EXPIRED`、`CANCELLED`、`TOO_EARLY` 与 `INVALID_LOCATION`。"}, {"id": "q-33", "categoryId": "c-prio", "tags": ["风控"], "title": "为什么绝不能“先开门再调用核销接口”？", "prompt": "一句话点出风险。", "hint": "一旦网络超时或票已失效，行人已过闸无法物理拦截，会直接造成逃票漏核。"}, {"id": "q-34", "categoryId": "c-prio", "tags": ["风控", "幂等"], "title": "为什么要在核销前先做预查而不是直接调用核销？", "prompt": "一句话概括。", "hint": "提前拦截非 `PENDING` 票（如未到时段或已核销），避免无谓的核销写操作和误扣票。"}, {"id": "q-35", "categoryId": "c-prio", "tags": ["安全联锁"], "title": "exp_v1.0 实验中若安全光幕被占用仍请求关门，会返回什么冲突码？", "prompt": "写出 HTTP 状态码与原因。", "hint": "返回 `409` 冲突拒绝关门，避免机械门翼夹伤人员。"}, {"id": "q-36", "categoryId": "c-prio", "tags": ["仿真", "复测"], "title": "在 prio_mock_server 测完一张票后，为什么再扫同一个票码会失败？", "prompt": "一句话解释并给出复测方法。", "hint": "因为核销已真实改变模拟票态，复测必须重启新仿真实例或换用另一张有效票。"}, {"id": "q-37", "categoryId": "c-prio", "tags": ["异常", "容错"], "title": "MY_IPC 单门自动核销时遇到等待超时或连接中断怎么处理？", "prompt": "一句话说出安全收尾行为。", "hint": "立即停止自动控制流程并记录异常日志，防止失联后残留脏状态误开门。"}, {"id": "q-38", "categoryId": "c-tcp", "tags": ["拓扑", "高频"], "title": "eGate TCP 通信中所谓的“C/S 反转”是指谁做 Server、谁做 Client？", "prompt": "一句话写清双方角色。", "hint": "闸机本体（`EV`）作为 TCP Server 监听端口，上位机（`IPC`）作为 TCP Client 主动发起连接。"}, {"id": "q-39", "categoryId": "c-tcp", "tags": ["地址", "高频"], "title": "协议中 IPC 和 EV (MQ) 的数字路由地址分别是多少？", "prompt": "写出两个数字。", "hint": "`IPC = 1`，`EV / MQ = 33`。"}, {"id": "q-40", "categoryId": "c-tcp", "tags": ["端口", "高频"], "title": "协议 PDF v1.2 默认 TCP 端口与 C# IPCDemo 常见配置端口分别是多少？", "prompt": "一句话指出差异。", "hint": "PDF v1.2 默认为 `18002`，IPCDemo 示例常见 `17001`，联调前必须核对对齐。"}, {"id": "q-41", "categoryId": "c-tcp", "tags": ["端口", "MY_IPC"], "title": "MY_IPC Go 网页默认端口与本地票务 mock 默认地址分别是多少？", "prompt": "写出两个本地地址。", "hint": "Go 网页监听 `127.0.0.1:18081`，本地票务 mock 为 `http://127.0.0.1:18080/v3.2/supplier`。"}, {"id": "q-42", "categoryId": "c-tcp", "tags": ["TCP"], "title": "一句话解释为什么 TCP 会出现粘包和半包？", "prompt": "从 TCP 协议本质回答。", "hint": "TCP 是无消息边界的字节流，多次 `send` 可能合并到一次读取（粘包），一次大包也可能被拆成多次读取（半包）。"}, {"id": "q-43", "categoryId": "c-tcp", "tags": ["TCP", "粘包"], "title": "TCP 粘包与半包分别是什么现象？", "prompt": "各自用半句话区分。", "hint": "粘包是一次 `ReadAsync` 读到多条拼在一起的 JSON，半包是一条完整 JSON 被截断成多次才读齐。"}, {"id": "q-44", "categoryId": "c-tcp", "tags": ["MultJsonParse", "局限"], "title": "IPCDemo 的 MultJsonParse.cs 能解决什么问题，又解决不了什么？", "prompt": "一句话点出能力边界。", "hint": "它能拆开同一次 `ReadAsync` 里的多条短 JSON（粘包），但对超过 `4096` 字节的大图报文缺乏跨次拼包（半包）处理。"}, {"id": "q-45", "categoryId": "c-tcp", "tags": ["心跳"], "title": "既然 TCP 已经建连，为什么还必须定期发送 HEART_BEAT？", "prompt": "一句话说明原因。", "hint": "拔网线或设备死机时 TCP 会停留在“半开连接”不会立刻报断，靠应用层心跳超时才能及时感知离线。"}, {"id": "q-46", "categoryId": "c-tcp", "tags": ["连接管理"], "title": "IPC 与闸机建连或重连成功后，第一步通常要发什么指令同步状态？", "prompt": "写出注册与查询动作。", "hint": "依次发送 `REG_CLIENT` 完成注册、启动 `HEART_BEAT` 心跳，并查询门状态同步物理现状。"}, {"id": "q-47", "categoryId": "c-cmd", "tags": ["信封", "JSON"], "title": "eGate JSON 通用信封中最核心的 4 个字段是什么？", "prompt": "列出字段名。", "hint": "命令/事件名 `type`（或 cmd）、发送方 `source`、接收方 `target` 与业务载荷 `data`。"}, {"id": "q-48", "categoryId": "c-cmd", "tags": ["信封", "路由"], "title": "上位机向闸机发指令时，source 和 target 怎么填？反过来呢？", "prompt": "写出两组数字。", "hint": "IPC → 闸机填 `source: 1, target: 33`；闸机 → IPC 回包或上报事件则相反（`33 → 1`）。"}, {"id": "q-49", "categoryId": "c-cmd", "tags": ["门控指令"], "title": "控制门翼开关与查询门状态的 3 条基础指令是什么？", "prompt": "写出英文指令名。", "hint": "`OPEN_DOOR`、`CLOSE_DOOR` 和 `QUERY_DOOR_STATUS`。"}, {"id": "q-50", "categoryId": "c-cmd", "tags": ["告警指令"], "title": "当设备处于报警阻塞态时，用哪条指令清除设备告警？", "prompt": "写出指令名。", "hint": "使用 `CLEAR_ALARM`（清除告警后再按需重发开门指令或复查门态）。"}, {"id": "q-51", "categoryId": "c-cmd", "tags": ["模式指令"], "title": "设置或查询通行模式、通道方向的常用指令有哪些？", "prompt": "一句话列举。", "hint": "`SET_MODE`、`SET_PASS_MODEL`、`QUERY_PASS_MODEL` 与 `SET_PASS_DIRECT`。"}, {"id": "q-52", "categoryId": "c-cmd", "tags": ["FR", "POTD"], "title": "SET_FR_MODE 定义的三档值分别是什么？POTD 仅对哪扇门生效？", "prompt": "写出 1/2/3 的含义与生效门。", "hint": "`1 = NoFR`、`2 = 1:1`、`3 = POTD`（门体联动快速刷脸），仅对 `Door A (doorId=1)` 生效。"}, {"id": "q-53", "categoryId": "c-cmd", "tags": ["FR"], "title": "在手动调试中，主动触发闸机发起人脸核验用哪条指令？", "prompt": "写出指令名。", "hint": "使用 `START_FR` 指令。"}, {"id": "q-54", "categoryId": "c-cmd", "tags": ["声光"], "title": "控制提示音/蜂鸣器状态与播放语音的指令是什么？", "prompt": "写出指令名。", "hint": "`SET_BUZZER_STATUS` 和 `PLAY_BUZZER`。"}, {"id": "q-55", "categoryId": "c-cmd", "tags": ["LED", "位掩码"], "title": "SET_LED_STATUS 的 4-bit 基础颜色掩码 0/1/2/4/8 分别代表什么？", "prompt": "一一对应写出来。", "hint": "`0` = 灭，`1` = 绿，`2` = 红，`4` = 黄，`8` = 蓝（低 4 位按位或组合）。"}, {"id": "q-56", "categoryId": "c-cmd", "tags": ["LED", "计算"], "title": "LED 位掩码 status = 3、5、10、15 分别同时亮哪几种颜色？", "prompt": "快速心算并写出颜色组合。", "hint": "`3`=绿+红，`5`=绿+黄，`10`=红+蓝，`15`=红绿黄蓝全亮。"}, {"id": "q-57", "categoryId": "c-cmd", "tags": ["事件", "安全区"], "title": "安全区占用与清空事件在关门时序中分别意味着什么？", "prompt": "一句话说清 OCCUPIED 和 CLEARED。", "hint": "`EVENT_SAFETY_ZONE_OCCUPIED` 表示人在防夹区内禁止关门，收到 `EVENT_SAFETY_ZONE_CLEARED` 后才可安全关门。"}, {"id": "q-58", "categoryId": "c-cmd", "tags": ["事件", "告警"], "title": "列出闸机主动上报的 4 个安全/异常类事件名。", "prompt": "写出英文事件名。", "hint": "`EVENT_MANTRAP`、`EVENT_INTRUSION`、`EVENT_BREAK_IN`、`EVENT_CLEAN`。"}, {"id": "q-59", "categoryId": "c-cmd", "tags": ["事件", "人数"], "title": "EVENT_AREA_PERSON_COUNT 与 EVENT_COUNT_SYNC 的用途与来源有何区别？", "prompt": "一句话区分两者，注明后者出处。", "hint": "前者上报区域人数变化；`EVENT_COUNT_SYNC` 仅见于新加坡 C# IPCDemo 源码，携带 `doorId/enterTotal/leaveTotal` 刷新进出总计数。"}, {"id": "q-60", "categoryId": "c-bio", "tags": ["证件", "MRZ"], "title": "护照数据里的 MRZ 是什么？", "prompt": "一句话解释。", "hint": "护照/旅行证件底部的机读区文本（Machine Readable Zone），由 `KR9000` 等设备读取解析。"}, {"id": "q-61", "categoryId": "c-bio", "tags": ["生物", "WSQ"], "title": "指纹采集中的 WSQ 是什么格式？", "prompt": "一句话解释。", "hint": "FBI 标准的指纹灰度图像有损压缩格式。"}, {"id": "q-62", "categoryId": "c-bio", "tags": ["Base64", "半包"], "title": "为什么外设报文带 photo_base64 字段容易触发 TCP 半包？", "prompt": "一句话说明体积变化与缓冲对比。", "hint": "`Base64` 会把二进制图膨胀约 `33%`，使单条 JSON 远超 `4096` 字节单次读取缓冲从而被拆包。"}, {"id": "q-63", "categoryId": "c-bio", "tags": ["人脸", "分值"], "title": "人脸三项核验分值 quality_score、liveness_score、similarity_score 各测什么？", "prompt": "各用几个字说清。", "hint": "分别评估清晰度/角度（质量）、真人防翻拍（活体）与证件底库照片匹配度（相似度）。"}, {"id": "q-64", "categoryId": "c-bio", "tags": ["事件", "证件"], "title": "二维码、身份证与护照读取分别触发什么 EVENT 事件？", "prompt": "写出 3 个事件名。", "hint": "`EVENT_QR_CODE`、`EVENT_ID_CARD_READ` 和 `EVENT_PASSPORT_READ`。"}, {"id": "q-65", "categoryId": "c-bio", "tags": ["事件", "生物"], "title": "人脸、指纹与虹膜采集主要对应哪些事件名？", "prompt": "一句话列出核心事件名。", "hint": "`EVENT_FACE_CAPTURE / VERIFY / RECOGNITION`、`EVENT_FINGERPRINT_CAPTURED`、`EVENT_IRIS_CAPTURED`。"}, {"id": "q-66", "categoryId": "c-ipc", "tags": ["C#", "WinForms"], "title": "IPCDemo 中 TCP 接收线程直接改界面控件会怎样？怎么解决？", "prompt": "一句话说出原因和常见 API。", "hint": "WinForms 控件只能由主 UI 线程访问，否则会跨线程异常，需通过 `Invoke/BeginInvoke` 封送回 UI 线程刷新。"}, {"id": "q-67", "categoryId": "c-ipc", "tags": ["C#", "源码"], "title": "IPCDemo 里 TcpClientHelper.cs 与 NetworkStream.ReadAsync 负责什么？", "prompt": "一句话说明职责。", "hint": "封装 TCP 客户端连接、异步读取原始字节流与发送 JSON 指令。"}, {"id": "q-68", "categoryId": "c-ipc", "tags": ["C#", "依赖"], "title": "IPCDemo 使用的 JSON 库、动态对象及运行日志工具分别是什么？", "prompt": "一句话列出 3 个名词。", "hint": "使用 `Newtonsoft.Json` 解析 `JObject`，并配合 `RunLog` 输出调试日志。"}, {"id": "q-69", "categoryId": "c-ipc", "tags": ["C#", "配置"], "title": "原版 C# IPCDemo 通常在哪里配置闸机 IP 与端口？", "prompt": "写出文件名。", "hint": "在 `App.config` 中配置。"}, {"id": "q-70", "categoryId": "c-ipc", "tags": ["Go", "MY_IPC"], "title": "MY_IPC (Go 上位机) 在浏览器、闸机、票务系统之间扮演什么角色？", "prompt": "一句话说明三侧连接关系。", "hint": "提供网页/HTTP API 给浏览器，同时作为 TCP Client 连闸机、作为 HTTP Client 连 PrioTicket。"}, {"id": "q-71", "categoryId": "c-ipc", "tags": ["Go", "模式"], "title": "MY_IPC 的“单门自动核销”模式对接哪套协议？", "prompt": "一句话回答。", "hint": "对接当前 `exp_v1.0` 单门协议，自动完成注册、心跳、扫码预查核销、开门及安全区清空关门。"}, {"id": "q-72", "categoryId": "c-ipc", "tags": ["Go", "模式"], "title": "MY_IPC 手动模式发出指令后，以什么作为动作生效的最终依据？", "prompt": "一句话回答。", "hint": "以设备应答和再次查询门状态（`QUERY_DOOR_STATUS`）的结果为准。"}, {"id": "q-73", "categoryId": "c-ipc", "tags": ["Go", "并发"], "title": "MY_IPC 两种模式共用什么资源？修改连接设置前必须先做什么？", "prompt": "一句话回答。", "hint": "共用同一个闸机 TCP 连接，修改连接设置前必须先停止当前运行模式。"}, {"id": "q-74", "categoryId": "c-ipc", "tags": ["Go", "安全"], "title": "MY_IPC 在配置存储、凭据回显和网页监听上有哪 3 项安全设计？", "prompt": "一句话概括。", "hint": "配置存 `.gitignore` 的 `config.json`、读取时仅显示凭据是否已保存不回显明文、网页监听仅限本机回环地址（默认 `127.0.0.1:18081`）。"}, {"id": "q-75", "categoryId": "c-sim", "tags": ["仿真", "启动"], "title": "从 exp_v1.0 启动单门闸机仿真的完整命令是什么？", "prompt": "写出 Python 命令和默认设备编号。", "hint": "`python -m server.servers.gate_server SG20261202`。"}, {"id": "q-76", "categoryId": "c-sim", "tags": ["仿真", "启动"], "title": "从 exp_v1.0 启动 PrioTicket 模拟票务服务的命令是什么？", "prompt": "写出 Python 命令。", "hint": "`python -m server.servers.prio_mock_server`。"}, {"id": "q-77", "categoryId": "c-sim", "tags": ["测试边界"], "title": "为什么不能用 exp_v1.0 跑通来宣称 RWS 双门原型表已验证？", "prompt": "一句话说出范围差异。", "hint": "`exp_v1.0` 仅测单门软件扫码与 HTTP 核销，不含实体双门 Mantrap、CR5400/KR9000/FR/LiDAR 和 Wiegand/ECS/火警联调。"}, {"id": "q-78", "categoryId": "c-sim", "tags": ["测试边界", "MY_IPC"], "title": "MY_IPC 手动模式能发双门/FR/扩展 LED 命令，但连 exp_v1.0 会怎样？", "prompt": "一句话说明当前限制。", "hint": "`exp_v1.0` 仅实现单门与部分命令，双门、FR、扩展 LED 与告警命令需真实设备或完整仿真才能验证。"}, {"id": "q-79", "categoryId": "c-sim", "tags": ["3D仿真"], "title": "模拟仿真目录下的 index.html 和 gate_bridge.py 各自干什么？", "prompt": "一句话概括。", "hint": "`index.html` 提供单/双门 3D 可视化演练前端，`gate_bridge.py` 作为桥接服务在浏览器与 TCP 协议之间转发报文。"}, {"id": "q-80", "categoryId": "c-v31", "tags": ["原型表", "高频"], "title": "Prototype Test Case v3 主表第 5–88 行共多少项？三大分类各几项？", "prompt": "报出总数与硬件/固件/软件数量。", "hint": "共 `84` 项：硬件 `34` 项（5–38 行）、固件 `31` 项（39–69 行）、软件及验收 `19` 项（70–88 行）。"}, {"id": "q-81", "categoryId": "c-v31", "tags": ["原型表", "统计"], "title": "主表 84 项用例的 P / F / NA / 空白 结果分布分别是多少？", "prompt": "写出 4 个精确数字。", "hint": "`P = 12`、`F = 11`、`NA = 8`、空白（未记录）`= 53`。"}, {"id": "q-82", "categoryId": "c-v31", "tags": ["规范", "引用"], "title": "为什么引用原型表用例时不能只写 S/No 编号？正确引用格式是什么？", "prompt": "一句话说明原因和规范。", "hint": "因为编号 `40` 重复且部分模式变体共用编号或留空，引用时必须同时写**工作表名和行号**。"}, {"id": "q-83", "categoryId": "c-v31", "tags": ["规范"], "title": "原型表里空白结果栏（53 项）在汇总时应该怎么处理？", "prompt": "一句话回答。", "hint": "必须保留为“未记录”，不得擅自归类为通过、失败或 `NA`。"}, {"id": "q-84", "categoryId": "c-v31", "tags": ["冲突", "尾随"], "title": "尾随用例在 Demo scenarios 与主表中记录的结果有什么冲突？", "prompt": "写出各自工作表、行号与结果。", "hint": "`Demo scenarios` 第 2–4 行（含尾随）都记为 `P`，而主表第 `62` 行尾随仍记为 `F`，须分开引用。"}, {"id": "q-85", "categoryId": "c-v31", "tags": ["备注", "SIT"], "title": "Demo scenarios Row 2、4 的备注揭示了哪两项尚未接通的真实环节？", "prompt": "一句话指出。", "hint": "部分 `FR` 放行采用人工触发（Manual trigger），`Wiegand` 留待 `ECS` 联调 `SIT` 验证。"}, {"id": "q-86", "categoryId": "c-v31", "tags": ["待更新"], "title": "Demo scenarios 第 5–7 行记录了哪三项待更新内容（结果为空）？", "prompt": "一句话列出。", "hint": "向外开门的安全区条件、告警保持（待复位）以及出口 `LiDAR` 范围（扩 `50cm` 需工厂方案）。"}, {"id": "q-87", "categoryId": "c-v31", "tags": ["缺陷", "复盘"], "title": "主表 11 项失败（F）可以归成哪三大工程根因？", "prompt": "一句话概括三组问题。", "hint": "① A 区 Scan 误报警（2 项：Row 40/43）；② C 区冲突/LiDAR 阻塞关门（5 项：Row 46/48/49/59/68）；③ 尾随翻越告警复位缺陷（4 项：Row 62/65–67）。"}, {"id": "q-88", "categoryId": "c-1208", "tags": ["12-08", "基线"], "title": "2026-12-08 日志记录拿掉雷达罩后什么恢复了？firmware 回退到哪一版？", "prompt": "一句话写出基线变化。", "hint": "拿掉雷达罩后雷达计数恢复正常，`firmware` 版本回退至 `1127`。"}, {"id": "q-89", "categoryId": "c-1208", "tags": ["12-08", "困人"], "title": "遗留 1：Cardless 离开向从 Flap 1 进入核验区为什么会触发急停？", "prompt": "一句话指出物理与环境根因。", "hint": "离开方向入口靠墙导致雷达感应区太小，开门后门摆未完行人即跨入防夹区触发急停与警报。"}, {"id": "q-90", "categoryId": "c-1208", "tags": ["12-08", "阻塞"], "title": "遗留 1 中，急停警报为什么会导致行人被困在核验区？", "prompt": "一句话点出下位机阻塞逻辑。", "hint": "核验区存在警报事件时下位机无法响应 `IPC` 的开门指令（阻塞 `OPEN_DOOR`），导致人出不去。"}, {"id": "q-91", "categoryId": "c-1208", "tags": ["12-08", "解围"], "title": "遗留 1 困人后，现场有哪 2 种临时解围放行办法？", "prompt": "一句话列出两种操作。", "hint": "① 通过物理面板开门放行；② `IPC` 或 `CP` 解除警报、解除开门指令阻塞后再放行。"}, {"id": "q-92", "categoryId": "c-1208", "tags": ["12-08", "根治"], "title": "遗留 1 的长期根治方向是什么？", "prompt": "一句话回答。", "hint": "更新 `firmware`，优化安全区占用警报逻辑。"}, {"id": "q-93", "categoryId": "c-1208", "tags": ["12-08", "误报"], "title": "遗留 2：为什么正常出 Flap 2 会触发离开区反闯警报？何时解除？", "prompt": "一句话说明原因与解除时机。", "hint": "RWS 要求离开区占用就报警，正常出闸过门 2 关门完成时人还在离开区内触发占用警报，人彻底离开后解除。"}, {"id": "q-94", "categoryId": "c-1208", "tags": ["12-08", "根治"], "title": "遗留 2 的长期解决办法是什么？", "prompt": "一句话回答。", "hint": "更新 `firmware`，增加正常通行通过离开区时的延时检测。"}, {"id": "q-95", "categoryId": "c-1208", "tags": ["安全", "消防"], "title": "Fail-safe 和 Fail-secure 有什么区别？RWS 火警联动和谁集成？", "prompt": "一句话回答。", "hint": "`Fail-safe` 断电/火警导向释放开门保疏散，`Fail-secure` 导向锁闭保防闯；RWS B1 需将火警信号线交由 `Mquest` 与闸机集成。"}, {"id": "q-96", "categoryId": "c-1208", "tags": ["排障", "高频"], "title": "现场“能连上闸机但开门无响应”时，按什么 4 层顺序排查？", "prompt": "一句话写出从底到顶的 4 层。", "hint": "物理外设（急停/雷达罩/盲区）→ 网络协议（端口/`REG_CLIENT`/1↔33/粘半包）→ 固件安全联锁（占用报警阻塞 `OPEN_DOOR`）→ 上位机票务（返回态/超时停止）。"}];

    // 扁平化分类映射
    const CAT_MAP = {};
    const GROUP_MAP = {};
    const LEAF_LIST = [];
    for (const g of CATEGORIES) {
      GROUP_MAP[g.id] = g;
      for (const c of g.children) {
        CAT_MAP[c.id] = { ...c, groupId: g.id, groupCode: g.code, groupTitle: g.title };
        LEAF_LIST.push(CAT_MAP[c.id]);
      }
    }

    // 状态与持久化数据
    let store = loadStore();
    const ui = {
      scopeType: "all",   // "all" | "group" | "cat"
      scopeId: "all",
      query: "",
      statusFilter: "all",
      page: 1,
      editingId: null,
      focusedId: null,
      modalEditId: null,
      openHints: new Set(),
    };
    let saveTimer = null;

    function createEmptyStore() {
      return {
        version: 1,
        updatedAt: null,
        answers: {},         // { [qid]: { md: string, status: "todo"|"learning"|"mastered", updatedAt: string } }
        customQuestions: [], // [{ id, categoryId, title, prompt, tags, hint, custom: true }]
        prefs: { pageSize: 10, theme: "light" },
      };
    }

    function loadStore() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return createEmptyStore();
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return createEmptyStore();
        return {
          version: 1,
          updatedAt: parsed.updatedAt || null,
          answers: parsed.answers && typeof parsed.answers === "object" ? parsed.answers : {},
          customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
          prefs: {
            pageSize: Number(parsed.prefs?.pageSize) || 10,
            theme: parsed.prefs?.theme === "dark" ? "dark" : "light",
          },
        };
      } catch (err) {
        console.warn("localStorage 读取失败:", err);
        return createEmptyStore();
      }
    }

    function persistStore(immediate = false) {
      const doWrite = () => {
        try {
          store.updatedAt = new Date().toISOString();
          localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
          updateSaveIndicator("saved");
        } catch (err) {
          console.error("localStorage 写入失败:", err);
          updateSaveIndicator("err");
          showToast("保存失败：浏览器存储空间可能已满或被禁用");
        }
      };
      updateSaveIndicator("saving");
      clearTimeout(saveTimer);
      if (immediate) doWrite();
      else saveTimer = setTimeout(doWrite, 220);
    }

    function updateSaveIndicator(state) {
      const dot = document.getElementById("saveDot");
      const txt = document.getElementById("saveText");
      if (!dot || !txt) return;
      dot.className = "save-dot" + (state === "saving" ? " saving" : state === "err" ? " err" : "");
      if (state === "saving") txt.textContent = "保存中...";
      else if (state === "err") txt.textContent = "保存异常";
      else if (store.updatedAt) {
        const d = new Date(store.updatedAt);
        const hh = String(d.getHours()).padStart(2, "0");
        const mm = String(d.getMinutes()).padStart(2, "0");
        const ss = String(d.getSeconds()).padStart(2, "0");
        txt.textContent = `已保存 ${hh}:${mm}:${ss}`;
      } else {
        txt.textContent = "localStorage 就绪";
      }
    }

    function showToast(msg) {
      const el = document.getElementById("toast");
      el.textContent = msg;
      el.classList.add("show");
      clearTimeout(el._t);
      el._t = setTimeout(() => el.classList.remove("show"), 2400);
    }

    function esc(s) {
      return String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function getAllQuestions() {
      return [...DEFAULT_QUESTIONS, ...store.customQuestions];
    }

    function getAnswer(qid) {
      const a = store.answers[qid];
      return {
        md: a && typeof a.md === "string" ? a.md : "",
        status: a && ["todo", "learning", "mastered"].includes(a.status) ? a.status : "todo",
        updatedAt: a?.updatedAt || null,
      };
    }

    function setAnswerField(qid, patch, immediate = false) {
      const cur = getAnswer(qid);
      const next = { ...cur, ...patch, updatedAt: new Date().toISOString() };
      store.answers[qid] = next;
      persistStore(immediate);
      return next;
    }

    // ============ 轻量原生安全 Markdown 解析器（零外部依赖） ============
    function sanitizeUrl(url) {
      const trimmed = String(url || "").trim();
      if (/^(https?:\/\/|file:\/\/|\.\/|#)/i.test(trimmed)) return trimmed;
      return "#";
    }

    function formatInline(raw) {
      // 1. 提取行内代码
      const codes = [];
      let s = String(raw || "").replace(/`([^`\n]+)`/g, (_, code) => {
        codes.push(`<code>${esc(code)}</code>`);
        return `\u0000IC${codes.length - 1}\u0000`;
      });
      // 2. 转义其余文本
      s = esc(s);
      // 3. 链接 [text](url)
      s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
        const safe = sanitizeUrl(url);
        const ext = /^https?:/i.test(safe) ? ' target="_blank" rel="noopener noreferrer"' : "";
        return `<a href="${esc(safe)}"${ext}>${label}</a>`;
      });
      // 4. 粗体 / 斜体 / 删除线 / 高亮
      s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      s = s.replace(/__([^_]+)__/g, "<strong>$1</strong>");
      s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");
      s = s.replace(/==([^=]+)==/g, "<mark>$1</mark>");
      s = s.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
      // 5. 恢复行内代码
      s = s.replace(/\u0000IC(\d+)\u0000/g, (_, i) => codes[Number(i)]);
      return s;
    }

    function renderMarkdown(mdText, qidForTasks = null) {
      const src = String(mdText || "").replace(/\r\n/g, "\n");
      if (!src.trim()) return "";

      // 提取围栏代码块
      const blocks = [];
      const text = src.replace(/```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
        const safeLang = esc(lang || "text");
        blocks.push(
          `<div class="md-code-wrap"><div class="md-code-head"><span>${safeLang}</span></div><pre><code>${esc(code.replace(/\n$/, ""))}</code></pre></div>`
        );
        return `\n\u0000CB${blocks.length - 1}\u0000\n`;
      });

      const lines = text.split("\n");
      const out = [];
      let i = 0;
      let taskCounter = 0;

      const isTableSep = (line) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
      const splitRow = (line) => {
        let t = line.trim();
        if (t.startsWith("|")) t = t.slice(1);
        if (t.endsWith("|")) t = t.slice(0, -1);
        return t.split("|").map(c => c.trim());
      };

      while (i < lines.length) {
        const line = lines[i];

        if (!line.trim()) { i++; continue; }

        // 代码块占位符
        const cbMatch = line.trim().match(/^\u0000CB(\d+)\u0000$/);
        if (cbMatch) {
          out.push(blocks[Number(cbMatch[1])]);
          i++;
          continue;
        }

        // 分割线
        if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
          out.push("<hr />");
          i++;
          continue;
        }

        // 标题
        const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
        if (hMatch) {
          const lvl = hMatch[1].length;
          out.push(`<h${lvl}>${formatInline(hMatch[2])}</h${lvl}>`);
          i++;
          continue;
        }

        // GFM 表格
        if (line.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
          const heads = splitRow(line);
          i += 2;
          const rows = [];
          while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
            rows.push(splitRow(lines[i]));
            i++;
          }
          const th = heads.map(c => `<th>${formatInline(c)}</th>`).join("");
          const trs = rows.map(r => `<tr>${heads.map((_, idx) => `<td>${formatInline(r[idx] || "")}</td>`).join("")}</tr>`).join("");
          out.push(`<table><thead><tr>${th}</tr></thead><tbody>${trs}</tbody></table>`);
          continue;
        }

        // 块引用
        if (/^\s*>\s?/.test(line)) {
          const qLines = [];
          while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
            qLines.push(lines[i].replace(/^\s*>\s?/, ""));
            i++;
          }
          out.push(`<blockquote>${qLines.map(l => formatInline(l)).join("<br />")}</blockquote>`);
          continue;
        }

        // 无序 / 任务列表
        if (/^\s*[-*+]\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
            const content = lines[i].replace(/^\s*[-*+]\s+/, "");
            const tm = content.match(/^\[([ xX])\]\s+(.*)$/);
            if (tm) {
              const checked = tm[1].toLowerCase() === "x";
              const idx = taskCounter++;
              const dis = qidForTasks ? "" : "disabled";
              items.push(
                `<li class="md-task ${checked ? "checked" : ""}"><input type="checkbox" ${checked ? "checked" : ""} ${dis} data-task-qid="${esc(qidForTasks || "")}" data-task-idx="${idx}" /><span>${formatInline(tm[2])}</span></li>`
              );
            } else {
              items.push(`<li>${formatInline(content)}</li>`);
            }
            i++;
          }
          out.push(`<ul>${items.join("")}</ul>`);
          continue;
        }

        // 有序列表
        if (/^\s*\d+[.)]\s+/.test(line)) {
          const items = [];
          while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
            items.push(`<li>${formatInline(lines[i].replace(/^\s*\d+[.)]\s+/, ""))}</li>`);
            i++;
          }
          out.push(`<ol>${items.join("")}</ol>`);
          continue;
        }

        // 普通段落
        const pLines = [];
        while (
          i < lines.length &&
          lines[i].trim() &&
          !/^\u0000CB\d+\u0000$/.test(lines[i].trim()) &&
          !/^(#{1,4})\s+/.test(lines[i]) &&
          !/^\s*>\s?/.test(lines[i]) &&
          !/^\s*[-*+]\s+/.test(lines[i]) &&
          !/^\s*\d+[.)]\s+/.test(lines[i]) &&
          !/^\s*([-*_])\1{2,}\s*$/.test(lines[i]) &&
          !(lines[i].includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1]))
        ) {
          pLines.push(lines[i]);
          i++;
        }
        out.push(`<p>${pLines.map(l => formatInline(l)).join("<br />")}</p>`);
      }

      return out.join("");
    }

    // 预览态直接切换任务清单复选框
    function toggleTaskCheckbox(qid, targetIdx, checked) {
      const cur = getAnswer(qid);
      let seen = 0;
      let inFence = false;
      const lines = cur.md.replace(/\r\n/g, "\n").split("\n").map(line => {
        if (/^\s*```/.test(line)) { inFence = !inFence; return line; }
        if (inFence) return line;
        const m = line.match(/^(\s*[-*+]\s+\[)([ xX])(\]\s+.*)$/);
        if (!m) return line;
        if (seen++ === targetIdx) {
          return `${m[1]}${checked ? "x" : " "}${m[3]}`;
        }
        return line;
      });
      setAnswerField(qid, { md: lines.join("\n") }, true);
      renderAll();
    }

    // ============ 筛选与分页 ============
    function getFilteredQuestions() {
      const all = getAllQuestions();
      const q = ui.query.trim().toLowerCase();
      return all.filter(item => {
        const meta = CAT_MAP[item.categoryId];
        if (ui.scopeType === "group" && meta?.groupId !== ui.scopeId) return false;
        if (ui.scopeType === "cat" && item.categoryId !== ui.scopeId) return false;

        const ans = getAnswer(item.id);
        if (ui.statusFilter === "answered") {
          if (!ans.md.trim()) return false;
        } else if (ui.statusFilter !== "all" && ans.status !== ui.statusFilter) {
          return false;
        }

        if (q) {
          const hay = [item.title, item.prompt, (item.tags || []).join(" "), ans.md, item.hint || ""].join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function updateProgressAndTree() {
      const all = getAllQuestions();
      const total = all.length;
      let mastered = 0, learning = 0, answered = 0;
      for (const q of all) {
        const a = getAnswer(q.id);
        if (a.status === "mastered") mastered++;
        if (a.status === "learning") learning++;
        if (a.md.trim()) answered++;
      }
      const pct = total ? Math.round((mastered / total) * 100) : 0;
      document.getElementById("progressRatio").textContent = `${mastered} / ${total}`;
      document.getElementById("progressFill").style.width = `${pct}%`;
      document.getElementById("statMastered").textContent = `掌握 ${mastered}`;
      document.getElementById("statLearning").textContent = `学习中 ${learning}`;
      document.getElementById("statAnswered").textContent = `已作答 ${answered}`;

      const treeNav = document.getElementById("treeNav");
      const allActive = ui.scopeType === "all";
      let html = `
        <button type="button" class="tree-all-btn ${allActive ? "active" : ""}" data-scope="all" data-id="all">
          <span>📚 全部题目总览</span>
          <span class="tree-badge ${total && mastered === total ? "done" : ""}">${mastered}/${total}</span>
        </button>
      `;

      for (const g of CATEGORIES) {
        const gItems = all.filter(x => CAT_MAP[x.categoryId]?.groupId === g.id);
        const gDone = gItems.filter(x => getAnswer(x.id).status === "mastered").length;
        const isGroupActive = ui.scopeType === "group" && ui.scopeId === g.id;
        // 保留用户已展开状态，首次默认全部展开（空自定义组除外）
        const shouldOpen = g.id !== "g-custom" || gItems.length > 0 || ui.scopeId === "c-custom" || isGroupActive;
        html += `
          <details class="tree-group" data-gid="${g.id}" ${shouldOpen ? "open" : ""}>
            <summary class="${isGroupActive ? "active-group" : ""}" data-scope="group" data-id="${g.id}">
              <span class="tree-caret">▸</span>
              <span class="tree-code">${esc(g.code)}</span>
              <span class="tree-group-title">${esc(g.title)}</span>
              <span class="tree-badge ${gItems.length && gDone === gItems.length ? "done" : ""}">${gDone}/${gItems.length}</span>
            </summary>
            <div class="tree-children">
              ${g.children.map(c => {
                const cItems = all.filter(x => x.categoryId === c.id);
                const cDone = cItems.filter(x => getAnswer(x.id).status === "mastered").length;
                const active = ui.scopeType === "cat" && ui.scopeId === c.id;
                return `
                  <button type="button" class="tree-leaf ${active ? "active" : ""}" data-scope="cat" data-id="${c.id}">
                    <span class="tree-code">${esc(c.code)}</span>
                    <span class="tree-leaf-label">${esc(c.title)}</span>
                    <span class="tree-badge ${cItems.length && cDone === cItems.length ? "done" : ""}">${cDone}/${cItems.length}</span>
                  </button>
                `;
              }).join("")}
            </div>
          </details>
        `;
      }

      treeNav.innerHTML = html;

      // 绑定树节点点击
      treeNav.querySelectorAll("[data-scope]").forEach(el => {
        el.addEventListener("click", (e) => {
          const scope = el.dataset.scope;
          const id = el.dataset.id;
          // 如果点的是 details > summary 上的箭头，允许原生折叠；否则切换筛选并保持展开
          if (el.tagName === "SUMMARY") {
            if (e.target.classList.contains("tree-caret")) return;
            e.preventDefault();
            el.parentElement.open = true;
          }
          ui.scopeType = scope;
          ui.scopeId = id;
          ui.page = 1;
          ui.editingId = null;
          document.body.classList.remove("sidebar-open");
          renderAll();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
    }

    function updateContextBar(filteredCount) {
      const titleEl = document.getElementById("ctxTitle");
      const descEl = document.getElementById("ctxDesc");
      if (ui.scopeType === "all") {
        titleEl.innerHTML = `全部闸机知识题目 <span class="cat-crumb">共 ${filteredCount} 题</span>`;
        descEl.textContent = "覆盖 Evolve 硬件、RWS 双门 Mantrap、PrioTicket V3.2、eGate TCP 协议、MY_IPC 与 12-08 现场故障；点击答案区进入 Markdown 编辑。";
      } else if (ui.scopeType === "group") {
        const g = GROUP_MAP[ui.scopeId];
        titleEl.innerHTML = `${esc(g.code)} · ${esc(g.title)} <span class="cat-crumb">共 ${filteredCount} 题</span>`;
        descEl.textContent = "查看本大类下全部子分类题目；支持直接点击下方文本框作答并实时写入 localStorage。";
      } else {
        const c = CAT_MAP[ui.scopeId];
        titleEl.innerHTML = `${esc(c.groupCode)} ${esc(c.groupTitle)} / ${esc(c.code)} ${esc(c.title)} <span class="cat-crumb">共 ${filteredCount} 题</span>`;
        descEl.textContent = "当前叶子专题 · 点击文本框进入编辑，Ctrl+Enter 或 Esc 保存渲染，支持任务清单直接勾选。";
      }
    }

    function autoResize(ta) {
      ta.style.height = "auto";
      ta.style.height = Math.max(86, ta.scrollHeight + 4) + "px";
    }

    function insertSnippet(ta, prefix, suffix = "", placeholder = "") {
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const selected = ta.value.slice(start, end) || placeholder;
      const nextVal = ta.value.slice(0, start) + prefix + selected + suffix + ta.value.slice(end);
      ta.value = nextVal;
      const cursorStart = start + prefix.length;
      const cursorEnd = cursorStart + selected.length;
      ta.focus();
      ta.setSelectionRange(cursorStart, cursorEnd);
      autoResize(ta);
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    }

    function renderCells() {
      const filtered = getFilteredQuestions();
      updateContextBar(filtered.length);

      const pageSize = Number(store.prefs.pageSize) || 10;
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      if (ui.page > totalPages) ui.page = totalPages;
      const startIdx = (ui.page - 1) * pageSize;
      const slice = filtered.slice(startIdx, startIdx + pageSize);

      const listEl = document.getElementById("cellsList");
      if (!slice.length) {
        listEl.innerHTML = `
          <div class="empty-state">
            <div style="font-size:15px;font-weight:700;color:var(--text-primary);margin-bottom:6px">当前筛选下没有匹配的题目</div>
            <p style="font-size:12.8px;margin:0 0 12px">可以清空搜索关键词、切换掌握状态，或点击上方「＋ 新增题目」自己添加练习题。</p>
            <button type="button" class="btn" id="resetFilterBtn">重置筛选查看全部</button>
          </div>
        `;
        document.getElementById("resetFilterBtn")?.addEventListener("click", () => {
          ui.scopeType = "all"; ui.scopeId = "all"; ui.query = ""; ui.statusFilter = "all"; ui.page = 1;
          document.getElementById("searchInput").value = "";
          document.getElementById("searchClear").classList.remove("visible");
          document.getElementById("statusFilter").value = "all";
          renderAll();
        });
        renderPager(0, 0, 0, 1);
        return;
      }

      listEl.innerHTML = slice.map((q, idx) => {
        const globalNo = startIdx + idx + 1;
        const ans = getAnswer(q.id);
        const cat = CAT_MAP[q.categoryId] || { groupCode: "06", code: "6.1", title: "未分类" };
        const isEditing = ui.editingId === q.id;
        const isFocused = ui.focusedId === q.id;
        const hintOpen = ui.openHints.has(q.id);
        const hasAns = Boolean(ans.md.trim());
        const updatedLabel = ans.updatedAt
          ? new Date(ans.updatedAt).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
          : "";

        return `
          <article class="nb-cell ${isEditing ? "editing" : ""} ${isFocused ? "focused" : ""}" id="cell-${esc(q.id)}" data-qid="${esc(q.id)}">
            <div class="cell-gutter">
              <div class="cell-in-label">${isEditing ? `In [*]:` : `Q [${globalNo}]:`}</div>
              <div class="cell-type-tag">${isEditing ? "EDIT" : "MD"}</div>
            </div>
            <div class="cell-body">
              <div class="cell-question">
                <div class="q-meta">
                  <div class="q-meta-left">
                    <span class="cat-crumb">${esc(cat.code)} ${esc(cat.title)}</span>
                    ${(q.tags || []).map(t => `<span class="tag-pill">${esc(t)}</span>`).join("")}
                    ${q.custom ? `<span class="tag-pill tag-custom">自定义</span>` : ""}
                  </div>
                  <div class="q-meta-right">
                    <div class="status-group" role="group" aria-label="掌握状态">
                      <button type="button" class="status-btn ${ans.status === "todo" ? "active-todo" : ""}" data-status-qid="${esc(q.id)}" data-status-val="todo">未作答</button>
                      <button type="button" class="status-btn ${ans.status === "learning" ? "active-learning" : ""}" data-status-qid="${esc(q.id)}" data-status-val="learning">学习中</button>
                      <button type="button" class="status-btn ${ans.status === "mastered" ? "active-mastered" : ""}" data-status-qid="${esc(q.id)}" data-status-val="mastered">已掌握</button>
                    </div>
                    ${q.custom ? `
                      <button type="button" class="btn btn-sm" data-edit-q="${esc(q.id)}">改题</button>
                      <button type="button" class="btn btn-sm btn-danger" data-del-q="${esc(q.id)}">删</button>
                    ` : ""}
                  </div>
                </div>
                <h2 class="q-title">${esc(q.title)}</h2>
                <p class="q-prompt">${formatInline(q.prompt || "")}</p>
                ${q.hint ? `
                  <details class="q-hint" data-hint-qid="${esc(q.id)}" ${hintOpen ? "open" : ""}>
                    <summary><span>💡 一句话参考答案（先写再展开核对）</span><span>${hintOpen ? "收起 ▴" : "展开 ▾"}</span></summary>
                    <div class="hint-body">
                      <div class="md-render">${renderMarkdown(q.hint)}</div>
                      <div class="hint-actions">
                        <button type="button" class="btn btn-sm" data-fill-hint="${esc(q.id)}">填入答案框</button>
                      </div>
                    </div>
                  </details>
                ` : ""}
              </div>

              <div class="cell-answer">
                ${isEditing ? `
                  <div class="answer-editor">
                    <div class="editor-toolbar">
                      <div class="tb-group">
                        <button type="button" class="tb-btn" data-tb="bold" title="粗体">B</button>
                        <button type="button" class="tb-btn" data-tb="code" title="行内代码">\`code\`</button>
                        <button type="button" class="tb-btn" data-tb="fence" title="代码块">\`\`\`</button>
                        <button type="button" class="tb-btn" data-tb="list" title="列表">- 列表</button>
                        <button type="button" class="tb-btn" data-tb="task" title="任务清单">[ ] 待办</button>
                        <button type="button" class="tb-btn" data-tb="quote" title="引用">&gt; 引用</button>
                        <button type="button" class="tb-btn" data-tb="table" title="表格">表格</button>
                      </div>
                      <div class="tb-group">
                        <button type="button" class="btn btn-primary btn-sm" data-run-cell="${esc(q.id)}">▶ 渲染保存 (Ctrl+Enter)</button>
                        <button type="button" class="btn btn-sm" data-cancel-cell="${esc(q.id)}">完成</button>
                      </div>
                    </div>
                    <textarea class="md-textarea" id="editor-${esc(q.id)}" placeholder="在此使用 Markdown 记录你的理解、流程图、命令或踩坑笔记...&#10;快捷键：Ctrl+Enter 渲染保存 · Esc 退出编辑 · Tab 缩进">${esc(ans.md)}</textarea>
                    <div class="editor-foot">
                      <span>编辑模式 · 支持标题 / 粗体 / 代码块 / 表格 / 任务清单</span>
                      <span id="meta-${esc(q.id)}">${ans.md.length} 字符 · ${(ans.md.match(/\n/g) || []).length + 1} 行</span>
                    </div>
                  </div>
                ` : `
                  <div class="answer-view ${hasAns ? "" : "empty"}" data-enter-edit="${esc(q.id)}" role="button" tabindex="0" title="点击进入 Markdown 编辑模式">
                    ${hasAns
                      ? `<div class="md-render">${renderMarkdown(ans.md, q.id)}</div>`
                      : `<span>点击此处进入 Markdown 编辑模式（用一句话写出核心答案即可）…</span><span class="edit-hint-badge">✎ 点击编辑</span>`
                    }
                  </div>
                  ${hasAns ? `
                    <div class="view-bar">
                      <span>${updatedLabel ? `更新于 ${esc(updatedLabel)}` : ""}</span>
                      <button type="button" class="btn btn-sm" data-enter-edit="${esc(q.id)}">✎ 编辑 Markdown</button>
                    </div>
                  ` : ""}
                `}
              </div>
            </div>
          </article>
        `;
      }).join("");

      bindCellEvents();
      renderPager(filtered.length, startIdx + 1, Math.min(startIdx + slice.length, filtered.length), totalPages);
    }

    function bindCellEvents() {
      // 状态切换
      document.querySelectorAll("[data-status-qid]").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const qid = btn.dataset.statusQid;
          const val = btn.dataset.statusVal;
          setAnswerField(qid, { status: val }, true);
          renderAll();
        });
      });

      // 提示折叠记录
      document.querySelectorAll("details.q-hint").forEach(det => {
        det.addEventListener("toggle", () => {
          const qid = det.dataset.hintQid;
          if (det.open) ui.openHints.add(qid);
          else ui.openHints.delete(qid);
          const right = det.querySelector("summary span:last-child");
          if (right) right.textContent = det.open ? "收起 ▴" : "展开 ▾";
        });
      });

      // 复制提示为答案草稿
      document.querySelectorAll("[data-fill-hint]").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const qid = btn.dataset.fillHint;
          const q = getAllQuestions().find(x => x.id === qid);
          if (!q || !q.hint) return;
          const cur = getAnswer(qid).md;
          if (cur.trim() && !confirm("当前已有笔记内容，要用参考要点覆盖吗？（点取消则保留原内容）")) return;
          setAnswerField(qid, { md: q.hint, status: getAnswer(qid).status === "todo" ? "learning" : getAnswer(qid).status }, true);
          ui.editingId = qid;
          ui.focusedId = qid;
          renderAll();
          focusEditor(qid);
        });
      });

      // 自定义题编辑/删除
      document.querySelectorAll("[data-edit-q]").forEach(btn => {
        btn.addEventListener("click", () => openQuestionModal(btn.dataset.editQ));
      });
      document.querySelectorAll("[data-del-q]").forEach(btn => {
        btn.addEventListener("click", () => {
          const qid = btn.dataset.delQ;
          if (!confirm("确认删除这道自定义题目及其笔记？")) return;
          store.customQuestions = store.customQuestions.filter(x => x.id !== qid);
          delete store.answers[qid];
          if (ui.editingId === qid) ui.editingId = null;
          persistStore(true);
          renderAll();
          showToast("已删除自定义题目");
        });
      });

      // 任务框勾选
      document.querySelectorAll(".md-task input[type='checkbox']").forEach(cb => {
        cb.addEventListener("click", (e) => e.stopPropagation());
        cb.addEventListener("change", () => {
          const qid = cb.dataset.taskQid;
          if (!qid) return;
          toggleTaskCheckbox(qid, Number(cb.dataset.taskIdx), cb.checked);
        });
      });

      // 进入编辑模式
      document.querySelectorAll("[data-enter-edit]").forEach(el => {
        el.addEventListener("click", (e) => {
          if (e.target.closest("a") || e.target.closest("input[type='checkbox']")) return;
          const qid = el.dataset.enterEdit;
          enterEditMode(qid);
        });
        el.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            enterEditMode(el.dataset.enterEdit);
          }
        });
      });

      // 绑定当前编辑框
      if (ui.editingId) {
        const qid = ui.editingId;
        const ta = document.getElementById(`editor-${qid}`);
        const meta = document.getElementById(`meta-${qid}`);
        if (ta) {
          autoResize(ta);
          ta.addEventListener("input", () => {
            autoResize(ta);
            if (meta) meta.textContent = `${ta.value.length} 字符 · ${(ta.value.match(/\n/g) || []).length + 1} 行`;
            const curStatus = getAnswer(qid).status;
            const nextStatus = curStatus === "todo" && ta.value.trim() ? "learning" : curStatus;
            setAnswerField(qid, { md: ta.value, status: nextStatus }, false);
            updateProgressAndTree();
          });
          ta.addEventListener("keydown", (e) => {
            if ((e.ctrlKey || e.metaKey || e.shiftKey) && e.key === "Enter") {
              e.preventDefault();
              exitEditMode(qid, true);
            } else if (e.key === "Escape") {
              e.preventDefault();
              exitEditMode(qid, true);
            } else if (e.key === "Tab") {
              e.preventDefault();
              const start = ta.selectionStart, end = ta.selectionEnd;
              ta.value = ta.value.slice(0, start) + "  " + ta.value.slice(end);
              ta.setSelectionRange(start + 2, start + 2);
              ta.dispatchEvent(new Event("input", { bubbles: true }));
            }
          });
        }

        document.querySelectorAll("[data-tb]").forEach(btn => {
          btn.addEventListener("click", () => {
            if (!ta) return;
            const t = btn.dataset.tb;
            if (t === "bold") insertSnippet(ta, "**", "**", "重点文本");
            if (t === "code") insertSnippet(ta, "`", "`", "OPEN_DOOR");
            if (t === "fence") insertSnippet(ta, "```json\n", "\n```", "{\n  \"key\": \"value\"\n}");
            if (t === "list") insertSnippet(ta, "\n- ", "", "要点内容");
            if (t === "task") insertSnippet(ta, "\n- [ ] ", "", "待验证事项");
            if (t === "quote") insertSnippet(ta, "\n> ", "", "关键结论");
            if (t === "table") insertSnippet(ta, "\n| 维度 | 说明 |\n| --- | --- |\n| ", " | 填写 |\n", "示例项");
          });
        });

        document.querySelectorAll("[data-run-cell], [data-cancel-cell]").forEach(btn => {
          btn.addEventListener("click", () => exitEditMode(qid, true));
        });
      }
    }

    function enterEditMode(qid) {
      if (ui.editingId && ui.editingId !== qid) {
        // 先保存之前编辑的框
        const prevTa = document.getElementById(`editor-${ui.editingId}`);
        if (prevTa) {
          const prevSt = getAnswer(ui.editingId).status;
          setAnswerField(ui.editingId, {
            md: prevTa.value,
            status: prevSt === "todo" && prevTa.value.trim() ? "learning" : prevSt,
          }, true);
        }
      }
      ui.editingId = qid;
      ui.focusedId = qid;
      renderAll();
      focusEditor(qid);
    }

    function focusEditor(qid) {
      requestAnimationFrame(() => {
        const ta = document.getElementById(`editor-${qid}`);
        if (ta) {
          ta.focus();
          const len = ta.value.length;
          ta.setSelectionRange(len, len);
          autoResize(ta);
        }
      });
    }

    function exitEditMode(qid, immediate = true) {
      const ta = document.getElementById(`editor-${qid}`);
      if (ta) {
        const curSt = getAnswer(qid).status;
        setAnswerField(qid, {
          md: ta.value,
          status: curSt === "todo" && ta.value.trim() ? "learning" : curSt,
        }, immediate);
      }
      ui.editingId = null;
      ui.focusedId = qid;
      renderAll();
    }

    function renderPager(total, from, to, totalPages) {
      const el = document.getElementById("pagerBar");
      if (!total) { el.style.display = "none"; return; }
      el.style.display = "flex";

      const pages = [];
      for (let p = 1; p <= totalPages; p++) {
        if (totalPages <= 7 || p === 1 || p === totalPages || Math.abs(p - ui.page) <= 1) {
          pages.push(p);
        } else if (pages[pages.length - 1] !== "...") {
          pages.push("...");
        }
      }

      el.innerHTML = `
        <div class="pager-info">第 ${from}–${to} 题 / 共 ${total} 题 · 第 ${ui.page}/${totalPages} 页</div>
        <div class="pager-btns">
          <button type="button" class="page-btn" data-go-page="${ui.page - 1}" ${ui.page <= 1 ? "disabled" : ""}>« 上一页</button>
          ${pages.map(p => p === "..."
            ? `<span style="padding:0 4px;color:var(--text-muted)">…</span>`
            : `<button type="button" class="page-btn ${p === ui.page ? "active" : ""}" data-go-page="${p}">${p}</button>`
          ).join("")}
          <button type="button" class="page-btn" data-go-page="${ui.page + 1}" ${ui.page >= totalPages ? "disabled" : ""}>下一页 »</button>
        </div>
      `;

      el.querySelectorAll("[data-go-page]").forEach(btn => {
        btn.addEventListener("click", () => {
          const p = Number(btn.dataset.goPage);
          if (p < 1 || p > totalPages || p === ui.page) return;
          if (ui.editingId) exitEditMode(ui.editingId, true);
          ui.page = p;
          renderAll();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
    }

    function renderAll() {
      updateProgressAndTree();
      renderCells();
    }

    // ============ 新增 / 编辑自定义题目弹窗 ============
    function openQuestionModal(editId = null) {
      ui.modalEditId = editId;
      const sel = document.getElementById("qCatInput");
      sel.innerHTML = LEAF_LIST.map(c => `<option value="${esc(c.id)}">${esc(c.groupCode)} ${esc(c.groupTitle)} / ${esc(c.code)} ${esc(c.title)}</option>`).join("");

      const titleText = document.getElementById("modalTitleText");
      const titleInp = document.getElementById("qTitleInput");
      const promptInp = document.getElementById("qPromptInput");
      const tagsInp = document.getElementById("qTagsInput");
      const hintInp = document.getElementById("qHintInput");

      if (editId) {
        const q = store.customQuestions.find(x => x.id === editId);
        if (!q) return;
        titleText.textContent = "编辑自定义题目";
        sel.value = q.categoryId;
        titleInp.value = q.title;
        promptInp.value = q.prompt || "";
        tagsInp.value = (q.tags || []).join(", ");
        hintInp.value = q.hint || "";
      } else {
        titleText.textContent = "新增练习题目";
        sel.value = ui.scopeType === "cat" ? ui.scopeId : "c-custom";
        titleInp.value = "";
        promptInp.value = "";
        tagsInp.value = "";
        hintInp.value = "";
      }
      document.getElementById("questionModal").classList.add("open");
      requestAnimationFrame(() => titleInp.focus());
    }

    function closeQuestionModal() {
      document.getElementById("questionModal").classList.remove("open");
      ui.modalEditId = null;
    }

    function saveQuestionFromModal() {
      const catId = document.getElementById("qCatInput").value;
      const title = document.getElementById("qTitleInput").value.trim();
      const prompt = document.getElementById("qPromptInput").value.trim();
      const tags = document.getElementById("qTagsInput").value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
      const hint = document.getElementById("qHintInput").value.trim();
      if (!title) { showToast("请填写题目标题"); return; }

      if (ui.modalEditId) {
        const idx = store.customQuestions.findIndex(x => x.id === ui.modalEditId);
        if (idx >= 0) {
          store.customQuestions[idx] = { ...store.customQuestions[idx], categoryId: catId, title, prompt, tags, hint };
        }
        showToast("已更新自定义题目");
      } else {
        const newId = "custom-" + Date.now();
        store.customQuestions.push({ id: newId, categoryId: catId, title, prompt, tags, hint, custom: true });
        ui.scopeType = "cat";
        ui.scopeId = catId;
        ui.page = 999; // 跳至最后一页看到刚加的题
        ui.focusedId = newId;
        showToast("已新增题目并保存至 localStorage");
      }
      persistStore(true);
      closeQuestionModal();
      renderAll();
    }

    // ============ 导入 / 导出 ============
    function downloadText(filename, content, mime) {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    function exportJson() {
      const stamp = new Date().toISOString().slice(0, 10);
      downloadText(`gate-notebook-backup-${stamp}.json`, JSON.stringify(store, null, 2), "application/json;charset=utf-8");
      showToast("已导出 JSON 备份");
    }

    function exportMarkdown() {
      const all = getAllQuestions();
      const lines = [
        "# 闸机业务与技术知识 Notebook 笔记导出",
        "",
        `> 导出时间：${new Date().toLocaleString("zh-CN")}`,
        "",
      ];
      for (const g of CATEGORIES) {
        const gItems = all.filter(x => CAT_MAP[x.categoryId]?.groupId === g.id);
        if (!gItems.length) continue;
        lines.push(`## ${g.code} ${g.title}`, "");
        for (const c of g.children) {
          const cItems = gItems.filter(x => x.categoryId === c.id);
          if (!cItems.length) continue;
          lines.push(`### ${c.code} ${c.title}`, "");
          for (const q of cItems) {
            const ans = getAnswer(q.id);
            const st = ans.status === "mastered" ? "已掌握" : ans.status === "learning" ? "学习中" : "未作答";
            lines.push(`#### [${st}] ${q.title}`, "");
            if (q.prompt) lines.push(`> ${q.prompt}`, "");
            lines.push(ans.md.trim() ? ans.md : "*（暂未作答）*", "", "---", "");
          }
        }
      }
      const stamp = new Date().toISOString().slice(0, 10);
      downloadText(`闸机知识笔记_${stamp}.md`, lines.join("\n"), "text/markdown;charset=utf-8");
      showToast("已导出 Markdown 复习稿");
    }

    // ============ 初始化 ============
    function init() {
      // 应用主题与分页偏好
      document.documentElement.setAttribute("data-theme", store.prefs.theme || "light");
      document.getElementById("themeBtn").textContent = store.prefs.theme === "dark" ? "☀" : "🌙";
      document.getElementById("pageSizeSelect").value = String(store.prefs.pageSize || 10);
      updateSaveIndicator(store.updatedAt ? "saved" : "ready");

      // 搜索
      const sInp = document.getElementById("searchInput");
      const sClr = document.getElementById("searchClear");
      sInp.addEventListener("input", () => {
        ui.query = sInp.value;
        ui.page = 1;
        sClr.classList.toggle("visible", !!ui.query);
        renderAll();
      });
      sClr.addEventListener("click", () => {
        sInp.value = "";
        ui.query = "";
        ui.page = 1;
        sClr.classList.remove("visible");
        renderAll();
      });

      // 状态筛选
      document.getElementById("statusFilter").addEventListener("change", (e) => {
        ui.statusFilter = e.target.value;
        ui.page = 1;
        renderAll();
      });

      // 每页条数
      document.getElementById("pageSizeSelect").addEventListener("change", (e) => {
        store.prefs.pageSize = Number(e.target.value) || 10;
        ui.page = 1;
        persistStore(true);
        renderAll();
      });

      // 展开/收起本页答案
      document.getElementById("expandHintsBtn").addEventListener("click", () => {
        const dets = [...document.querySelectorAll("details.q-hint")];
        const anyClosed = dets.some(d => !d.open);
        dets.forEach(d => {
          d.open = anyClosed;
          const qid = d.dataset.hintQid;
          if (anyClosed) ui.openHints.add(qid);
          else ui.openHints.delete(qid);
        });
        document.getElementById("expandHintsBtn").textContent = anyClosed ? "收起本页答案" : "展开本页答案";
      });

      // 主题切换
      document.getElementById("themeBtn").addEventListener("click", () => {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        document.getElementById("themeBtn").textContent = next === "dark" ? "☀" : "🌙";
        store.prefs.theme = next;
        persistStore(true);
      });

      // 移动抽屉
      document.getElementById("mobileMenuBtn").addEventListener("click", () => document.body.classList.toggle("sidebar-open"));
      document.getElementById("sidebarMask").addEventListener("click", () => document.body.classList.remove("sidebar-open"));

      // 数据菜单
      const dmBtn = document.getElementById("dataMenuBtn");
      const dmPop = document.getElementById("dataMenuPop");
      dmBtn.addEventListener("click", (e) => { e.stopPropagation(); dmPop.classList.toggle("open"); });
      document.addEventListener("click", () => dmPop.classList.remove("open"));
      document.getElementById("exportJsonBtn").addEventListener("click", () => { dmPop.classList.remove("open"); exportJson(); });
      document.getElementById("exportMdBtn").addEventListener("click", () => { dmPop.classList.remove("open"); exportMarkdown(); });
      document.getElementById("importJsonBtn").addEventListener("click", () => { dmPop.classList.remove("open"); document.getElementById("importFileInput").click(); });
      document.getElementById("importFileInput").addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            if (!parsed || typeof parsed !== "object" || !parsed.answers) throw new Error("格式无效");
            store = {
              version: 1,
              updatedAt: parsed.updatedAt || null,
              answers: parsed.answers || {},
              customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
              prefs: {
                pageSize: Number(parsed.prefs?.pageSize) || 10,
                theme: parsed.prefs?.theme === "dark" ? "dark" : "light",
              },
            };
            document.documentElement.setAttribute("data-theme", store.prefs.theme);
            document.getElementById("themeBtn").textContent = store.prefs.theme === "dark" ? "☀" : "🌙";
            document.getElementById("pageSizeSelect").value = String(store.prefs.pageSize);
            persistStore(true);
            renderAll();
            showToast("JSON 备份导入成功");
          } catch (err) {
            showToast("导入失败：请确认是本 Notebook 导出的 JSON 文件");
          }
          e.target.value = "";
        };
        reader.readAsText(file, "utf-8");
      });
      document.getElementById("clearAnswersBtn").addEventListener("click", () => {
        dmPop.classList.remove("open");
        if (!confirm("确定清空所有题目的作答记录与掌握状态？（自定义题目会保留；建议先导出 JSON 备份）")) return;
        store.answers = {};
        persistStore(true);
        renderAll();
        showToast("已清空所有作答记录");
      });

      // 新增题目弹窗
      document.getElementById("newQuestionBtn").addEventListener("click", () => openQuestionModal(null));
      document.getElementById("modalCloseBtn").addEventListener("click", closeQuestionModal);
      document.getElementById("modalCancelBtn").addEventListener("click", closeQuestionModal);
      document.getElementById("modalSaveBtn").addEventListener("click", saveQuestionFromModal);
      document.getElementById("questionModal").addEventListener("click", (e) => {
        if (e.target.id === "questionModal") closeQuestionModal();
      });

      // 全局 Esc 关闭弹窗/抽屉
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (document.getElementById("questionModal").classList.contains("open")) closeQuestionModal();
          document.body.classList.remove("sidebar-open");
          dmPop.classList.remove("open");
        }
      });

      renderAll();
    }

    init();
  

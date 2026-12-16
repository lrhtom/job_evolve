const IMGS = {
  "ft120n_hero": "./assets/products/ft120n_hero.webp",
  "ft120n_size": "./assets/products/ft120n_size.webp",
  "ft120nd_hero": "./assets/products/ft120nd_hero.webp",
  "ft120nd_size": "./assets/products/ft120nd_size.webp",
  "pg500_hero": "./assets/products/pg500_hero.webp",
  "pg500_size": "./assets/products/pg500_size.webp",
  "pg500_site": "./assets/products/pg500_site.webp"
};
const LOG_12_8_RAW = "双向通道拿掉雷达罩后雷达计数恢复正常，firmware版本回退到1127版本， 目前测试遗留问题如下：\n\n1. Card less模式离开方向从从flap 1进入核验区时触发急停造成人员被困\n原因分析：目前测试离开方向入口区域靠墙，雷达感应区区域太小，正常感应开门后容易在门摆运动期间跨入防夹区，触发急停和警报。行人在核验区由于警报事件无法响应IPC的开门指令，造成人员被困。\n临时解决办法：1. 通过物理面板开门放行；2. IPC或CP解除警报，阻塞开门指令执行后放行。\n解决办法： 更新firmware，优化安全区占用警报逻辑\n\n2.Flap 2 离开时，触发离开区反闯警报。\n原因分析：按照RWS需求，通道离开区出现占用情况时，需要触发警报。在正常通行过程中，行人通过第二道门进入离开区时关门完成，触发离开区占用事件，引起离开区占用/反闯警报。行人通过离开区后，报警解除。\n解决办法：更新firmware，增加正常通行时通过离开区延时检测";

const GLOSSARY_ASCII_RE = /^[A-Za-z0-9_.\s:/-]+$/;
const GLOSSARY_WORD_CHAR_RE = /[A-Za-z0-9_]/;
let GLOSSARY_ALIAS_ENTRIES = [];
let GLOSSARY_MAP = {};
function esc(s) { return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

function compileGlossary(terms) {
  GLOSSARY_MAP = Object.fromEntries(terms.map(t => [t.id, t]));
  GLOSSARY_ALIAS_ENTRIES = terms
    .flatMap(t => (t.aliases || [t.term]).map(alias => ({
      alias, termId: t.id, isAscii: GLOSSARY_ASCII_RE.test(alias),
      exactCase: /^[A-Z0-9_]+$/.test(alias) && alias.length <= 4
    })))
    .sort((a, b) => b.alias.length - a.alias.length);
}
function findNextGlossaryMatch(text, fromIndex) {
  let best = null;
  for (let i = 0; i < GLOSSARY_ALIAS_ENTRIES.length; i++) {
    const entry = GLOSSARY_ALIAS_ENTRIES[i];
    const hay = entry.exactCase ? text : text.toLowerCase();
    const needle = entry.exactCase ? entry.alias : entry.alias.toLowerCase();
    let idx = hay.indexOf(needle, fromIndex);
    while (idx !== -1) {
      let ok = true;
      if (entry.isAscii) {
        const p = idx > 0 ? text[idx - 1] : "", n = idx + entry.alias.length < text.length ? text[idx + entry.alias.length] : "";
        if ((p && GLOSSARY_WORD_CHAR_RE.test(p)) || (n && GLOSSARY_WORD_CHAR_RE.test(n))) ok = false;
      }
      if (ok) {
        if (!best || idx < best.idx || (idx === best.idx && entry.alias.length > best.len)) best = { idx, len: entry.alias.length, termId: entry.termId };
        break;
      }
      idx = hay.indexOf(needle, idx + 1);
    }
  }
  return best;
}
function annotateGlossaryTerms(rootEl) {
  if (!rootEl || !GLOSSARY_ALIAS_ENTRIES.length) return;
  const skip = "script, style, pre, code, svg, button, a, input, select, textarea, option, label, .term-hint, .no-glossary, .sidebar, .topbar, .glossary-fab, .glossary-drawer, .term-tooltip";
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const p = node.parentElement;
      return (!p || p.closest(skip)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    }
  });
  const nodes = []; let cur;
  while ((cur = walker.nextNode())) nodes.push(cur);
  for (const tNode of nodes) {
    const text = tNode.nodeValue; let cursor = 0, match = findNextGlossaryMatch(text, 0);
    if (!match) continue;
    const frag = document.createDocumentFragment();
    while (match) {
      if (match.idx > cursor) frag.appendChild(document.createTextNode(text.slice(cursor, match.idx)));
      const span = document.createElement("span");
      span.className = "term-hint"; span.dataset.term = match.termId; span.textContent = text.slice(match.idx, match.idx + match.len);
      frag.appendChild(span); cursor = match.idx + match.len; match = findNextGlossaryMatch(text, cursor);
    }
    if (cursor < text.length) frag.appendChild(document.createTextNode(text.slice(cursor)));
    if (tNode.parentNode) tNode.parentNode.replaceChild(frag, tNode);
  }
}
function initGlossarySystem(terms, cats) {
  compileGlossary(terms);
  const gState = { open: false, cat: "ALL", query: "" };
  const renderDrawer = () => {
    const catBar = document.getElementById("glossaryCatBar"), listEl = document.getElementById("glossaryList"), badgeEl = document.getElementById("glossaryCountBadge");
    if (badgeEl) badgeEl.textContent = String(terms.length);
    if (!catBar || !listEl) return;
    catBar.innerHTML = ["ALL", ...cats].map(c => `<button type="button" class="chip-btn ${gState.cat === c ? "active" : ""}" data-gcat="${esc(c)}">${c === "ALL" ? `全部 (${terms.length})` : esc(c)}</button>`).join("");
    catBar.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { gState.cat = b.dataset.gcat; renderDrawer(); }));
    const q = gState.query.trim().toLowerCase();
    const hit = terms.filter(t => (gState.cat === "ALL" || t.cat === gState.cat) && (!q || `${t.term} ${t.full} ${t.desc} ${(t.aliases || []).join(" ")}`.toLowerCase().includes(q)));
    listEl.innerHTML = hit.length ? hit.map(t => `<div class="glossary-item"><div class="glossary-item-top"><span class="glossary-item-name">${esc(t.term)}</span><span class="badge b-blue">${esc(t.cat)}</span></div><div class="glossary-item-full">${esc(t.full)}</div><p class="glossary-item-desc">${esc(t.desc)}</p></div>`).join("") : `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:12.5px">未匹配到相关词条。</div>`;
  };
  const toggleDrawer = (force) => {
    const drawer = document.getElementById("glossaryDrawer"); if (!drawer) return;
    gState.open = typeof force === "boolean" ? force : !gState.open; drawer.classList.toggle("open", gState.open);
    if (gState.open) renderDrawer();
  };
  renderDrawer();
  document.getElementById("glossaryCloseBtn")?.addEventListener("click", () => toggleDrawer(false));
  document.getElementById("glossarySearchInput")?.addEventListener("input", e => { gState.query = e.target.value; renderDrawer(); });
  const fab = document.getElementById("glossaryFab");
  if (fab) {
    let dragging = false, moved = false, sx = 0, sy = 0, ol = 0, ot = 0;
    fab.addEventListener("pointerdown", e => { if (e.button !== 0 && e.pointerType === "mouse") return; dragging = true; moved = false; const r = fab.getBoundingClientRect(); sx = e.clientX; sy = e.clientY; ol = r.left; ot = r.top; fab.setPointerCapture(e.pointerId); });
    fab.addEventListener("pointermove", e => { if (!dragging) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.hypot(dx, dy) > 5) { moved = true; fab.classList.add("dragging"); } if (moved) { const r = fab.getBoundingClientRect(); fab.style.left = `${Math.min(Math.max(8, ol + dx), Math.max(8, window.innerWidth - r.width - 8))}px`; fab.style.top = `${Math.min(Math.max(8, ot + dy), Math.max(8, window.innerHeight - r.height - 8))}px`; fab.style.right = "auto"; fab.style.bottom = "auto"; } });
    const endDrag = e => { if (!dragging) return; dragging = false; fab.classList.remove("dragging"); if (fab.hasPointerCapture && fab.hasPointerCapture(e.pointerId)) fab.releasePointerCapture(e.pointerId); if (!moved) toggleDrawer(); };
    fab.addEventListener("pointerup", endDrag); fab.addEventListener("pointercancel", endDrag);
  }
  const tooltip = document.getElementById("termTooltip"); let activeHint = null;
  const posTooltip = (x, y) => { if (!tooltip) return; const pad = 12, r = tooltip.getBoundingClientRect(); let l = x + 14, t = y + 18; if (l + r.width + pad > window.innerWidth) l = Math.max(pad, window.innerWidth - r.width - pad); if (t + r.height + pad > window.innerHeight) t = Math.max(pad, y - r.height - 14); tooltip.style.left = `${l}px`; tooltip.style.top = `${t}px`; };
  document.addEventListener("mouseover", e => {
    const h = e.target?.closest ? e.target.closest(".term-hint") : null; if (!h || !tooltip) return;
    const info = GLOSSARY_MAP[h.dataset.term]; if (!info) return;
    if (activeHint && activeHint !== h) activeHint.classList.remove("active");
    activeHint = h; activeHint.classList.add("active");
    tooltip.innerHTML = `<div class="term-tooltip-head"><span class="term-tooltip-title">${esc(info.term)}</span><span class="term-tooltip-cat">${esc(info.cat)}</span></div><div class="term-tooltip-full">${esc(info.full)}</div><div class="term-tooltip-desc">${esc(info.desc)}</div>`;
    tooltip.classList.add("visible"); posTooltip(e.clientX, e.clientY);
  });
  document.addEventListener("mousemove", e => { if (activeHint && tooltip?.classList.contains("visible")) posTooltip(e.clientX, e.clientY); });
  document.addEventListener("mouseout", e => { if (!activeHint) return; const fh = e.target?.closest?.(".term-hint"), th = e.relatedTarget?.closest?.(".term-hint"); if (fh && th !== activeHint) { activeHint.classList.remove("active"); activeHint = null; tooltip?.classList.remove("visible"); } });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeLightbox(); if (activeHint) { activeHint.classList.remove("active"); activeHint = null; tooltip?.classList.remove("visible"); } if (gState.open) toggleDrawer(false); } });
}

const GLOSSARY_TERMS = [
  { id: "hw-mcbf", term: "MCBF", aliases: ["MCBF"], cat: "可靠性指标", full: "Mean Cycles Between Failures（平均无故障运行次数）", desc: "Evolve 三款硬件（FT120-N、FT120-ND、PG500-128）标称 MCBF ≥ 15 million times（1500万次开关门循环）。" },
  { id: "hw-mttr", term: "MTTR", aliases: ["MTTR"], cat: "可靠性指标", full: "Mean Time To Repair（平均修复时间）", desc: "本批机型标准均为 ≤ 30 Minutes（30 分钟内完成模块定位与更换恢复）。" },
  { id: "hw-dry", term: "Dry contact", aliases: ["Dry contact", "干接点"], cat: "电气接口", full: "无源开关量信号（干接点触发）", desc: "最基础的门禁联动方式，外部读卡器/继电器闭合瞬间发一个开关信号给闸机控制器开门，不携带复杂 JSON 数据。" },
  { id: "hw-ttl", term: "Four TTL", aliases: ["Four TTL", "TTL"], cat: "电气接口", full: "4 路 TTL 逻辑电平信号口", desc: "FT120-N / FT120-ND Datasheet 新增标出的电平控制接口，常用于接入多路开关量、指示或应急信号。" },
  { id: "hw-rs", term: "RS232 / RS485", aliases: ["RS232", "RS485"], cat: "电气接口", full: "工业标准串行总线接口", desc: "闸机主控主板对外串口协议接口。要接上位机网口（如 eGate TCP 18002 JSON），需经网关或主控板转接。" },
  { id: "hw-stepless", term: "Stepless anti-reversal", aliases: ["stepless anti-reversal"], cat: "机械防闯", full: "无级防反转止逆机构", desc: "FT120-N / FT120-ND 全高旋转闸独有的机械/机电防倒转结构，在授权单次通过过程中防止人中途倒推门翼。" },
  { id: "hw-mantrap", term: "Mantrap / Dual Flap", aliases: ["Mantrap", "Dual Flap"], cat: "双门架构", full: "双门双翼隔离区闸机", desc: "Flap 1 与 Flap 2 夹出 B 隔离核验区；先闭前门完成人脸/安全检查后再开后门，专门用于 RWS 赌场防尾随与单人强隔离。" },
  { id: "hw-1127", term: "Firmware 1127", aliases: ["1127"], cat: "现场固件", full: "2026-12-08 现场实测回退固件版本", desc: "双向通道拆除雷达罩后将下位机固件回退至 1127 版本；仍遗留 Flap 1 急停困人与 Flap 2 关门后误报离开区反闯两项待修问题。" },
  { id: "hw-cp", term: "CP / CLEAR_ALARM", aliases: ["CP", "CLEAR_ALARM"], cat: "现场处置", full: "Control Panel（物理/软件控制面板）与清警指令", desc: "当防夹急停报警锁死响应时，普通 OPEN_DOOR 会被下位机阻塞，需物理面板或 IPC/CP 先解除警报后再开门放行。" }
,
  { id: "g-mantrap", term: "Mantrap (B 区)", aliases: ["Mantrap", "隔离区"], cat: "通道结构", full: "两道门夹出的受控互锁隔离缓冲区", desc: "位于 Flap 1 与 Flap 2 之间的通道空间，实现“进门关前门、核验后再开后门”的单人受控隔离，防尾随与未授权直闯。" },
  { id: "g-flap", term: "Flap 1 / Flap 2", aliases: ["Flap 1", "Flap 2"], cat: "通道结构", full: "双门双翼闸机的第一道 / 第二道门翼", desc: "Flap 1 面对入口 A 区，Flap 2 面对出口 C 区；支持双向摆开及遇阻防夹检测，开关时长规格 0.4s–1.2s（主表 Row 14）。" },
  { id: "g-cr5400", term: "CR5400", aliases: ["CR5400"], cat: "识别外设", full: "金融卡 / 实体卡读卡器（Fin card scanner）", desc: "安装于 A 区前端底座，对应主表 Row 25 与 Row 29（顶盖开启检测）。" },
  { id: "g-kr9000", term: "KR9000", aliases: ["KR9000"], cat: "识别外设", full: "护照 / 证件扫描仪（Passport scanner）", desc: "安装于 A 区中部底座，对应主表 Row 24 与 Row 32。" },
  { id: "g-sense", term: "Sense Keeper (FR)", aliases: ["Sense Keeper", "FR keeper", "FR"], cat: "识别外设", full: "人脸识别核验终端（Facial Recognition）", desc: "位于 B 区接近 Flap 2 一侧；在标准条件下等待 Wiegand 触发唤醒完成人脸核验。" },
  { id: "g-wiegand", term: "Wiegand", aliases: ["Wiegand"], cat: "接口与联调", full: "韦根门禁接口协议", desc: "用于闸机控制器与门禁 / FR 终端或 ECS 之间传递触发与凭证信号；原表多次备注将在 ECS integration SIT 中实测。" },
  { id: "g-ecs", term: "ECS", aliases: ["ECS"], cat: "接口与联调", full: "外部控制系统 / 中央入口控制系统", desc: "上位控制端（Equivalent Central/Entrance Control System），负责在 Scan/Non-FR 模式下发预校验与放行触发（ECS trigger），并接收固件移动事件与复位异常告警。" },
  { id: "g-sit", term: "SIT", aliases: ["SIT"], cat: "接口与联调", full: "System Integration Testing（系统集成测试）", desc: "将硬件原型接入客户真实 ECS、Wiegand 及火警系统的联调阶段。当前原型测试中的手工 FR 触发和 Wiegand 将转入此阶段。" },
  { id: "g-lidar", term: "LiDAR / Sensor strip", aliases: ["LiDAR", "lidar", "Sensor strip"], cat: "传感安全", full: "激光雷达与红外传感条", desc: "沿着 Flap 1/2 通道布置用于检测人员移动、滞留安全区、防夹及 C 区逆行占用；在 Row 46/68 与 Demo Row 7 是关门与侦测范围的关键制约因素。" },
  { id: "g-modes", term: "Cardless / Scan / Non-FR", aliases: ["Cardless", "Scan mode", "Non-FR"], cat: "通行模式", full: "三种原定过闸核验模式", desc: "Cardless：无卡入 A 自动开 Flap 1、B 内刷 FR；Scan：A 区先刷证通过开 Flap 1、B 内刷 FR；Non-FR：A 区刷证通过先后顺序开两门、免 FR（主表 Row 39–41）。" },
  { id: "g-tailgating", term: "Tailgating", aliases: ["Tailgating", "tailgating"], cat: "安全防控", full: "尾随 / 多人紧贴闯入", desc: "一名或多名未授权人员紧跟持证人同时进入通道，期望被 B 区传感识别并拒止（主表 Row 37, 62 及 Demo Row 3）。" },
  { id: "g-failsafe", term: "Fail-safe vs Fail-secure", aliases: ["Fail-safe", "fail-secure"], cat: "安全防控", full: "断电/异常时“安全优先开门”与“安保优先锁门”", desc: "主表 Row 73, 78 讨论：在保障赌场防闯入安保与保障人员急诊/火警疏散安全之间平衡门翼断电/紧急表现。" },
  { id: "g-rws", term: "RWS (B1)", aliases: ["RWS"], cat: "项目场景", full: "Resorts World Sentosa · 圣淘沙名胜世界 B1 层项目环境", desc: "主表 Row 77 提及 RWS 需布设火警信号线交由 Mquest 与闸机集成，通道终端对应 ENTRANCE → CASINO。" },
  { id: "g-manual", term: "Manual trigger", aliases: ["Manual trigger", "manual trigger"], cat: "接口与联调", full: "演示阶段人工触发放行", desc: "在 Demo scenarios Row 2、4 中备注使用人工手动触发替代部分真实 FR/ECS 自动放行流程。" }
];

const PRODUCTS = {
  ft120n: {
    name: "FT120-N",
    subtitle: "Full Height Turnstile · 单通道全高旋转闸",
    badge: "全封闭防攀爬 · Φ1600",
    heroImg: "ft120n_hero",
    sizeImg: "ft120n_size",
    summary: "圆形单通道高安防全高旋转闸，碳钢弧形框架配高透钢化玻璃与透明有机玻璃转臂（每次 120° 旋转），专为写字楼、数据中心、科研院所室内防翻越/防尾随设计。",
    callout: {
      type: "warn",
      text: "版本核对提醒：同批下发的 FT120-N Datasheet.pdf（2026）与旧版 FT120-N EN.doc 存在 4 处数值差异——功耗（35/50/80W vs 20/95/100W）、温区（-15~60℃ vs -15~50℃）、通行速度（≥20 vs >25 人/分），且 EN.doc 将 MCBF 笔误写作 ≥1500million times（应为 ≥15 million times）。工程选型请以 2026 PDF Datasheet 为准。"
    },
    params: [
      ["外型尺寸", "Φ1600 × H2300 mm"],
      ["箱体与材质", "碳钢框架 + 透明钢化玻璃（表面粉末喷涂，颜色可定制；可选 SUS304/316）"],
      ["转臂材质与动作", "透明有机玻璃转臂；每次打开 120° 至中位，支持无级防反转（Stepless anti-reversal）"],
      ["通道宽度", "标准 650 mm（可定制 600–700 mm）"],
      ["输入 / 工作电压", "AC 110–240V (+10%) 50/60Hz 单相 → 工作电压 DC 24V（无刷电机）"],
      ["功耗（Datasheet 2026）", "待机 35W / 运行 50W / 峰值 80W（EN.doc 标 20W/95W/100W）"],
      ["噪声 / 温湿度", "≦60dB · -15℃~60℃ · 5~95% RH 无凝露 · 仅室内（Inside）安装"],
      ["通行与寿命", "≥20 人/分钟（1~99 人次数可设）；MCBF ≥ 15 million times；MTTR ≤ 30 min"],
      ["接口与门禁兼容", "Datasheet: RS232 / RS485 / Four TTL；EN.doc: Dry contact、RS232/RS485；兼容刷卡 / QR / 人脸（可选掌纹）"],
      ["安全保护与模式", "9 种双向控制模式；断电自由推杆释放；配机械轴锁、断电钥匙锁、可选急停开关"]
    ],
    custom: [
      "整体尺寸、不锈钢型号（可选 SUS #316）及喷涂/电镀色卡可定制",
      "底座免开槽安装平台（Platform installation, no floor grooving needed）",
      "转臂颜色（透明或彩色）、门禁读卡支架及掌纹/生物识别模块定制（EN.doc 含可选降温除湿温控）"
    ]
  },
  ft120nd: {
    name: "FT120-ND",
    subtitle: "Full Height Turnstile · 双通道独立全高旋转闸",
    badge: "双通道并发 · L2400×W1600",
    heroImg: "ft120nd_hero",
    sizeImg: "ft120nd_size",
    summary: "一体弧形跑道圆双隔间全高旋转闸，左右两条通道完全独立运行互不干扰，既保留全高物理防翻越/防尾随能力，又支持一进一出高并发峰值分流。",
    callout: {
      type: "info",
      text: "结构优势：左右通道在物理上共享一体弧形外罩，但在控制逻辑与通行权限上各自独立，可在早晚高峰配置为独立入站 + 独立出站通道，缓解单旋转门通行瓶颈。"
    },
    params: [
      ["外型尺寸", "L2400 × W1600 × H2300 mm（跑道圆一体双通道）"],
      ["通道独立性", "双隔间各自独立访问控制、独立防尾随检测与单/双向切换"],
      ["通道宽度", "单通道标准 650 mm（可定制 600–700 mm）"],
      ["材质与转臂", "碳钢框架 + 高透钢化玻璃；透明有机玻璃 120° 转臂"],
      ["输入 / 工作电压", "AC 110–240V (+10%) 50/60Hz 单相 → 工作电压 DC 24V 无刷电机"],
      ["功耗（双通道总计）", "待机 65W / 运行 90W / 峰值 150W"],
      ["噪声 / 温湿度", "≦60dB · -15℃~60℃ · 5~95% RH 无凝露 · 室内安装"],
      ["通行与寿命", "≥20 人/分钟（单通道）；伺服位置编码器；MCBF ≥ 15 million times；MTTR ≤ 30 min"],
      ["接口与模式", "9 种双向模式 · 方向灯与顶部氛围灯 · RS232 / RS485 / Four TTL；兼容卡/QR/人脸"],
      ["安全特性", "断电应急释放 · 机械轴锁 · 断电钥匙锁 · 防反转 · 防漏电/防夹/防撞"]
    ],
    custom: [
      "整体外观尺寸、SUS #316 材质与抛光/喷砂/拉丝表面处理可定制",
      "底座免切槽直接落地面安装（Custom plinths），可为门禁组件定制专用安装位"
    ]
  },
  pg500: {
    name: "PG500-128",
    subtitle: "Paddle Gate · 窄箱体室内速通摆/翼闸",
    badge: "速通门 · L1600×W128×H980",
    heroImg: "pg500_hero",
    sizeImg: "pg500_size",
    siteImg: "pg500_site",
    summary: "128mm 超窄 SUS304 不锈钢机箱速通门（Paddle Gate），具备高通行效率（0.4s–1.2s 极速开关，>25 人/分），支持 600mm 标准通道与 900mm 轮椅宽通道拼接部署。",
    callout: {
      type: "info",
      text: "与 RWS 双门原型对比：PG500-128 工程图中每条通道仅有中部一对门翼（单门快速摆开），箱体长 1600mm；而 RWS Prototype 测试表要求前后两个 Flap 门翼在中间夹出 Mantrap 人脸核验区，二者属于不同的通道架构方案。"
    },
    params: [
      ["单机箱尺寸", "L1600 × W128 × H980 mm（窄边 128mm；工程图含 600mm 通道与 900mm 宽通道总宽 2184mm）"],
      ["箱体与门翼材质", "1.5mm SUS#304 拉丝（Hair lines）；10mm 有机玻璃 / 8mm 钢化玻璃门翼"],
      ["门翼动作与耗时", "90° 对开至中位；开关耗时 0.4s–1.2s 可设；位置编码器定位 + 24VDC 电机"],
      ["通行与寿命", ">25 人/分钟（1~99 人连续通行可设）；MCBF ≥ 15 million times；MTTR ≤ 30 min"],
      ["功耗（双门对组）", "待机 10W / 通常 65W / 峰值 100W（单相 110–240VAC → DC 24V）"],
      ["红外传感器", "标配 8 对红外传感，可选配升级 12 对（Noise ≦60dB）"],
      ["控制与接口", "9 种通道模式 · 声光告警输出接口 · Dry contact、RS232 / RS485；兼容刷卡 / QR / 人脸"],
      ["安全与环境", "断电自由推开（Power off, free to push） · -10℃~60℃ · 室内环境"]
    ],
    custom: [
      "门翼可定制丝印图案或自定义灯光展示（Custom printed pattern / lighting display）",
      "读卡区定制丝印、SUS #316 材质、喷涂/电镀色彩及免开槽底座平台",
      "可选定制加长机身（如应对多传感器/多外设防尾随布置）及生物识别模块"
    ]
  }
};

const state = { view: "overview", query: "" };

function openLightbox(imgKey, caption) {
  const lb = document.getElementById("imgLightbox"), img = document.getElementById("lightboxImg"), cap = document.getElementById("lightboxCap");
  if (!lb || !img) return;
  img.src = IMGS[imgKey]; img.alt = caption; cap.textContent = caption; lb.classList.add("open");
}
function closeLightbox() { document.getElementById("imgLightbox")?.classList.remove("open"); }

function renderSidebar() {
  const nav = [
    { num: "00", title: "选型总览与对比", view: "overview", items: [{ l: "全系参数总览表", fn: "switchView('overview')" }, { l: "PG300 暂缓说明", fn: "switchView('overview')" }] },
    { num: "01", title: "FT120-N (单通道旋转)", view: "ft120n", items: [{ l: "外观与三视图", fn: "switchView('ft120n')" }, { l: "参数与版本差异", fn: "switchView('ft120n')" }] },
    { num: "02", title: "FT120-ND (双通道旋转)", view: "ft120nd", items: [{ l: "双隔间架构图", fn: "switchView('ft120nd')" }, { l: "双通道电气指标", fn: "switchView('ft120nd')" }] },
    { num: "03", title: "PG500-128 (速通摆闸)", view: "pg500", items: [{ l: "600/900mm 尺寸图", fn: "switchView('pg500')" }, { l: "现场实拍与配置", fn: "switchView('pg500')" }] },
    { num: "04", title: "RWS 双门原型 + 84用例", view: "mantrap", items: [
      { l: "① 结构交互与 12-08 实测", fn: "switchMantrapSub('overview')", sub: "overview" },
      { l: "② 主表用例 (84 行全表)", fn: "filterProtoCases('ALL','ALL')", sub: "cases" },
      { l: "　├ 仅看失败 (F · 11)", fn: "filterProtoCases('ALL','F')" },
      { l: "　├ 硬件 (Row 5–38)", fn: "filterProtoCases('Pedestal Hardware','ALL')" },
      { l: "　├ 固件 (Row 39–69)", fn: "filterProtoCases('Pedestal firmware','ALL')" },
      { l: "　└ 软件 (Row 70–88)", fn: "filterProtoCases('Pedestal Software','ALL')" },
      { l: "③ 失败根因与 Demo 对照", fn: "switchMantrapSub('gaps')", sub: "gaps" },
      { l: "④ 与单门仿真对照", fn: "switchMantrapSub('compare')", sub: "compare" }
    ]}
  ];
  document.getElementById("sidebarTree").innerHTML = nav.map(s => `
    <div class="tree-l1">
      <button class="tree-l1-btn ${s.view === state.view ? "active" : ""}" onclick="switchView('${s.view}')">
        <span class="tree-l1-left"><span class="tree-num">${s.num}</span><span>${esc(s.title)}</span></span>
      </button>
      <div class="tree-l2-group">
        ${s.items.map(it => `<button class="tree-l3-link ${s.view === 'mantrap' && state.view === 'mantrap' && it.sub === protoState.sub ? 'active' : ''}" onclick="${it.fn}"><span>${esc(it.l)}</span></button>`).join("")}
      </div>
    </div>
  `).join("");
}

function switchView(v) {
  state.view = v;
  document.querySelectorAll(".view-tab").forEach(b => b.classList.toggle("active", b.dataset.view === v));
  document.querySelectorAll(".view-panel").forEach(p => p.classList.toggle("active", p.id === "view-" + v));
  renderSidebar();
  if (v === "overview") renderOverview();
  if (v === "ft120n") renderHardwarePage("view-ft120n", PRODUCTS.ft120n);
  if (v === "ft120nd") renderHardwarePage("view-ft120nd", PRODUCTS.ft120nd);
  if (v === "pg500") renderHardwarePage("view-pg500", PRODUCTS.pg500);
  if (v === "mantrap") renderMantrapPage();
  applySearchHighlight();
}

function renderOverview() {
  const el = document.getElementById("view-overview");
  el.innerHTML = `
    <div class="hero-card">
      <div class="hero-eyebrow">HARDWARE PORTFOLIO · EVOLVE AUTOGATE &amp; RWS PROTOTYPE</div>
      <h1 class="hero-title">项目闸机产品类型与硬件选型总览</h1>
      <p class="hero-desc">
        集中整理截至 <code>2026-12-08</code> 已下发的 Evolve 实体闸机文档（<code>FT120-N</code>、<code>FT120-ND</code>、<code>PG500-128</code>）以及 RWS 双门 Mantrap 原型机最新现场联调纪要；点击上方页签或下方卡片即可进入每款机型的独立页面。
      </p>
      <div class="kpi-grid">
        <div class="kpi-box"><div class="kpi-label">已建独立产品页</div><div class="kpi-val">4 款机型</div><div class="kpi-sub">旋转闸×2 · 速通门×1 · 双门原型×1</div></div>
        <div class="kpi-box"><div class="kpi-label">全高旋转防闯系列</div><div class="kpi-val">FT120-N / ND</div><div class="kpi-sub">120° 翼臂 · MCBF ≥1500万次</div></div>
        <div class="kpi-box"><div class="kpi-label">快速通道翼/摆闸</div><div class="kpi-val">PG500-128</div><div class="kpi-sub">128mm 窄机身 · 0.4s–1.2s</div></div>
        <div class="kpi-box"><div class="kpi-label">RWS 双门联调固件</div><div class="kpi-val" style="color:var(--accent-amber)">Ver 1127</div><div class="kpi-sub">2026-12-08 记 2 项待解缺陷</div></div>
        <div class="kpi-box"><div class="kpi-label">PG300 状态</div><div class="kpi-val" style="color:var(--text-muted)">已暂停</div><div class="kpi-sub">仓库无正式规格书，暂未建页</div></div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card prod-card-click" onclick="switchView('ft120n')">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong style="font-size:15.5px;color:var(--accent-blue)">01 · FT120-N（单通道全高旋转闸）</strong><span class="badge b-blue">Φ1600×2300</span>
        </div>
        <p style="font-size:12.5px;color:var(--text-secondary);margin:0 0 10px">全封闭防爬、防尾随，120° 旋转有机玻璃臂，24V 无刷电机，支持刷卡/QR/人脸。</p>
        <div class="fig-card"><img src="${IMGS.ft120n_hero}" alt="FT120-N" style="max-height:175px" /></div>
      </div>

      <div class="card prod-card-click" onclick="switchView('ft120nd')">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong style="font-size:15.5px;color:var(--accent-blue)">02 · FT120-ND（双通道全高旋转闸）</strong><span class="badge b-blue">2400×1600×2300</span>
        </div>
        <p style="font-size:12.5px;color:var(--text-secondary);margin:0 0 10px">一体双隔间完全独立运行，可分设为进/出通道，应对高人流且保持全封闭防闯。</p>
        <div class="fig-card"><img src="${IMGS.ft120nd_hero}" alt="FT120-ND" style="max-height:175px" /></div>
      </div>

      <div class="card prod-card-click" onclick="switchView('pg500')">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong style="font-size:15.5px;color:var(--accent-emerald)">03 · PG500-128（窄箱体速通摆闸）</strong><span class="badge b-green">L1600×W128</span>
        </div>
        <p style="font-size:12.5px;color:var(--text-secondary);margin:0 0 10px">SUS304 不锈钢窄机箱，0.4s–1.2s 高速对开，标配 8 对红外，支持 600/900mm 通道。</p>
        <div class="fig-card"><img src="${IMGS.pg500_hero}" alt="PG500-128" style="max-height:175px" /></div>
      </div>

      <div class="card prod-card-click" onclick="switchView('mantrap')">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong style="font-size:15.5px;color:var(--accent-amber)">04 · RWS 双门 Mantrap 原型机</strong><span class="badge b-amber">固件 1127</span>
        </div>
        <p style="font-size:12.5px;color:var(--text-secondary);margin:0 0 10px">Flap 1 + B 隔离区 + Flap 2 双门互锁架构（CR5400/KR9000/FR/LiDAR），含 2026-12-08 现场两项待解问题。</p>
        <div class="callout callout-warn" style="margin:8px 0 0;font-size:12px">
          <strong>最新现场状态（12-08）：</strong>拿掉雷达罩后雷达计数正常；固件回退至 <code>1127</code>，待解决 Flap 1 急停困人与 Flap 2 出门误报反闯。
        </div>
      </div>
    </div>

    <div class="section-head">
      <h2><span>全系核心参数横向比较</span> <span class="section-tag">选型速查</span></h2>
    </div>
    <div class="card">
      <div class="tbl-wrap"><table>
        <thead><tr><th>参数维度</th><th>FT120-N（单通道）</th><th>FT120-ND（双通道）</th><th>PG500-128（速通门）</th><th>RWS 双门 Mantrap 原型机</th></tr></thead>
        <tbody>
          <tr><td><strong>结构形态</strong></td><td>圆筒单通道全高旋转</td><td>跑道圆双通道独立旋转</td><td>128mm 窄机身摆/翼闸（单道1对翼）</td><td>加长双门互锁（Flap 1 + B区 + Flap 2）</td></tr>
          <tr><td><strong>外型尺寸 (mm)</strong></td><td class="mono">Φ1600×H2300</td><td class="mono">L2400×W1600×H2300</td><td class="mono">L1600×W128×H980</td><td>含 A/B/C 三区通道</td></tr>
          <tr><td><strong>通道宽度</strong></td><td>650mm（定制 600–700）</td><td>650mm（定制 600–700）</td><td>600mm 标准 / 900mm 宽通道</td><td>以现场协议实装为准</td></tr>
          <tr><td><strong>门体动作与速度</strong></td><td>120° 旋转 · ≥20 人/分</td><td>120° 旋转 · ≥20 人/分</td><td>90° 对开 · 0.4s–1.2s · &gt;25 人/分</td><td>双门 Wing/Flap 0.4s–1.2s</td></tr>
          <tr><td><strong>电气接口</strong></td><td>RS232 / RS485 / Four TTL / Dry contact</td><td>RS232 / RS485 / Four TTL</td><td>Dry contact / RS232 / RS485</td><td>TCP 18002 JSON (EV/MQ=33) + Wiegand + 火警</td></tr>
          <tr><td><strong>传感与外设</strong></td><td>支持卡 / QR / 人脸（可选掌纹）</td><td>双道独立，支持卡 / QR / 人脸</td><td>8 对红外（可选 12 对），卡/QR/人脸</td><td>CR5400 / KR9000 / 2D / Sense Keeper / LiDAR</td></tr>
          <tr><td><strong>功耗（W）</strong></td><td>35W 待机 / 50W 运行 / 80W 峰</td><td>65W 待机 / 90W 运行 / 150W 峰</td><td>10W 待机 / 65W 通常 / 100W 峰</td><td>未在原型表写明</td></tr>
          <tr><td><strong>寿命与维护</strong></td><td>MCBF ≥1500万次 · MTTR ≤30m</td><td>MCBF ≥1500万次 · MTTR ≤30m</td><td>MCBF ≥1500万次 · MTTR ≤30m</td><td>原型表 Row 85 老化测试待记录</td></tr>
        </tbody>
      </table></div>
      <div class="callout callout-info" style="margin-bottom:0">
        <strong>关于 <code>PG300</code>：</strong>根据当前确认要求，因仓库暂无正式下发文档，<code>PG300</code> 暂缓建页与收录；待资料就绪后再独立补充。
      </div>
    </div>
  `;
  annotateGlossaryTerms(el);
}

function renderHardwarePage(containerId, prod) {
  const el = document.getElementById(containerId);
  el.innerHTML = `
    <div class="hero-card">
      <div class="hero-eyebrow">EVOLVE AUTOGATE · HARDWARE SPEC SHEET</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <h1 class="hero-title" style="margin:0">${esc(prod.name)} · ${esc(prod.subtitle)}</h1>
        <span class="badge b-blue">${esc(prod.badge)}</span>
      </div>
      <p class="hero-desc" style="margin-top:8px">${esc(prod.summary)}</p>
      <div class="callout callout-${prod.callout.type}" style="margin-bottom:0">${esc(prod.callout.text)}</div>
    </div>

    <div class="product-hero-grid">
      <div class="card">
        <h3 style="margin-top:0">外观渲染图（点击放大）</h3>
        <div class="fig-card">
          <img src="${IMGS[prod.heroImg]}" alt="${esc(prod.name)} 外观" onclick="openLightbox('${prod.heroImg}', '${esc(prod.name)} 外观渲染图')" />
          <div class="fig-cap">${esc(prod.name)} 外观图（来源：原厂 Datasheet）</div>
        </div>
        ${prod.siteImg ? `
          <h3 style="margin-top:16px">实际落地安装现场图</h3>
          <div class="fig-card">
            <img src="${IMGS[prod.siteImg]}" alt="${esc(prod.name)} 安装实景" onclick="openLightbox('${prod.siteImg}', '${esc(prod.name)} 现场多通道实景')" />
            <div class="fig-cap">多通道拼接实景（含窄通道 128mm 机箱列装）</div>
          </div>` : ""}
      </div>

      <div class="card">
        <h3 style="margin-top:0">核心技术参数与性能指标</h3>
        <div class="tbl-wrap"><table>
          <thead><tr><th style="width:155px">参数项目</th><th>规格数值 / 说明</th></tr></thead>
          <tbody>
            ${prod.params.map(([k, v]) => `<tr><td><strong>${esc(k)}</strong></td><td>${esc(v)}</td></tr>`).join("")}
          </tbody>
        </table></div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 style="margin-top:0">工程结构与安装尺寸图（点击看原尺寸细节）</h3>
        <div class="fig-card">
          <img src="${IMGS[prod.sizeImg]}" alt="${esc(prod.name)} 尺寸图" onclick="openLightbox('${prod.sizeImg}', '${esc(prod.name)} 工程安装尺寸三视图 (mm)')" />
          <div class="fig-cap">单位：mm（点击可在灯箱中全屏对照尺寸标注）</div>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-top:0">常见项目可定制项（Customizable Options）</h3>
        <ul style="margin:8px 0 0;padding-left:20px;font-size:13px;color:var(--text-secondary)">
          ${prod.custom.map(c => `<li style="margin-bottom:6px">${esc(c)}</li>`).join("")}
        </ul>
        <div class="callout callout-info" style="margin-top:14px">
          <strong>软件/协议对接提醒：</strong>上述硬件规格书仅覆盖到 <code>Dry contact / RS232 / RS485 / TTL</code> 层级；接入上位机平台需配合主控网络网关与 <a href="./eGate业务与技术资料库笔记.html">eGate TCP 通信协议</a>。
        </div>
      </div>
    </div>
  `;
  annotateGlossaryTerms(el);
}

function renderMantrapPage() {
  const el = document.getElementById("view-mantrap");
  el.innerHTML = `
    
    <div class="hero-card">
      <div class="hero-eyebrow">RWS B1 DUAL FLAP / MANTRAP PROTOTYPE · FIELD LOG 2026-12-08</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <h1 class="hero-title" style="margin:0">RWS 双门 Mantrap 原型机与 12-08 现场实测问题</h1>
        <span class="badge b-amber">固件回退版本 1127</span>
      </div>
      <p class="hero-desc" style="margin-top:8px">
        综合 <strong>Prototype 原型测试表 v3.1</strong>（已并入本页 ②–④ 子标签） 与 2026-12-08 新增现场测试记录 <code>note2026log_12_8.txt</code>，定位双向测试中的物理雷达环境约束与固件安全锁定缺陷。
      </p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn-icon" onclick="switchMantrapSub('cases')">🛡 打开 84 项双门原型用例全表</button>
        <a class="btn-icon" href="./eGate业务与技术资料库笔记.html">📘 查看 eGate TCP v1.2 指令与 CLEAR_ALARM ↗</a>
      </div>
    </div>

    
    <div class="proto-subtabs" role="tablist" aria-label="双门原型子视图">
      <button type="button" class="proto-subtab ${protoState.sub === 'overview' ? 'active' : ''}" data-sub="overview" onclick="switchMantrapSub('overview')">① 通道结构与 12-08 实测</button>
      <button type="button" class="proto-subtab ${protoState.sub === 'cases' ? 'active' : ''}" data-sub="cases" onclick="switchMantrapSub('cases')">② 原型主表用例 (84)</button>
      <button type="button" class="proto-subtab ${protoState.sub === 'gaps' ? 'active' : ''}" data-sub="gaps" onclick="switchMantrapSub('gaps')">③ 失败问题与 Demo 对照</button>
      <button type="button" class="proto-subtab ${protoState.sub === 'compare' ? 'active' : ''}" data-sub="compare" onclick="switchMantrapSub('compare')">④ 与单门仿真对照</button>
    </div>
    <div class="proto-subpanel ${protoState.sub === 'overview' ? 'active' : ''}" id="proto-sub-overview"></div>
    <div class="proto-subpanel ${protoState.sub === 'cases' ? 'active' : ''}" id="proto-sub-cases"></div>
    <div class="proto-subpanel ${protoState.sub === 'gaps' ? 'active' : ''}" id="proto-sub-gaps"></div>
    <div class="proto-subpanel ${protoState.sub === 'compare' ? 'active' : ''}" id="proto-sub-compare"></div>
  `;
  const ov = document.getElementById("proto-sub-overview");
  if (ov) {
    ov.dataset.fieldHtml = "1";
  }
  if (protoState.sub === "overview") renderProtoOverview();
  if (protoState.sub === "cases") renderProtoCases();
  if (protoState.sub === "gaps") renderProtoGaps();
  if (protoState.sub === "compare") renderProtoCompare();
  annotateGlossaryTerms(el);
}

function getMantrap1208Html() {
  return `<div class="card">
      <h3 style="margin-top:0">2026-12-08 现场测试最新状况与 2 项遗留问题图示</h3>
      <div class="svg-box">
        <svg viewBox="0 0 860 225" xmlns="http://www.w3.org/2000/svg" font-family="'PingFang SC','Microsoft YaHei UI',sans-serif">
          <rect x="8" y="10" width="844" height="205" rx="10" fill="#f8fafc" stroke="#cbd5e1"/>
          <text x="24" y="34" font-size="12.5" font-weight="800" fill="#0f172a">双向测试现场实况（移除雷达罩后雷达计数恢复正常 · 固件回退至 1127 版本）</text>

          <!-- Wall -->
          <rect x="24" y="54" width="18" height="106" rx="3" fill="#475569"/>
          <text x="33" y="107" text-anchor="middle" font-size="10" font-weight="700" fill="#fff" writing-mode="tb">靠墙</text>

          <!-- Exit entry zone -->
          <rect x="46" y="54" width="150" height="106" rx="6" fill="rgba(225,29,72,0.08)" stroke="#e11d48" stroke-dasharray="4,3"/>
          <text x="121" y="76" text-anchor="middle" font-size="11.5" font-weight="800" fill="#be123c">离开方向入口</text>
          <text x="121" y="96" text-anchor="middle" font-size="10.5" fill="#881337">雷达感应区偏小</text>
          <text x="121" y="116" text-anchor="middle" font-size="10.5" fill="#881337">摆门刚动即跨入</text>
          <text x="121" y="136" text-anchor="middle" font-size="10.5" font-weight="700" fill="#e11d48">① 触发急停+困人</text>

          <!-- Flap 1 -->
          <rect x="206" y="54" width="22" height="106" rx="4" fill="#f3d5ea" stroke="#0f172a"/>
          <text x="217" y="111" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">F1</text>

          <!-- Mantrap -->
          <rect x="238" y="54" width="320" height="106" rx="6" fill="rgba(217,119,6,0.08)" stroke="#d97706"/>
          <text x="398" y="80" text-anchor="middle" font-size="12" font-weight="800" fill="#b45309">核验区 / Mantrap (人员被困区)</text>
          <text x="398" y="103" text-anchor="middle" font-size="11" fill="#78350f">报警状态激活时下位机阻塞响应 IPC 的 OPEN_DOOR</text>
          <text x="398" y="124" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0369a1">临时解围：物理面板放行，或 IPC / CP 先清警再放行</text>
          <text x="398" y="144" text-anchor="middle" font-size="10.5" fill="#475569">长期：更新 firmware 优化安全区警报逻辑</text>

          <!-- Flap 2 -->
          <rect x="568" y="54" width="22" height="106" rx="4" fill="#fde3d2" stroke="#0f172a"/>
          <text x="579" y="111" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">F2</text>

          <!-- C zone -->
          <rect x="600" y="54" width="236" height="106" rx="6" fill="rgba(2,132,199,0.08)" stroke="#0284c7"/>
          <text x="718" y="76" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0369a1">离开区 (RWS 防反闯监控)</text>
          <text x="718" y="98" text-anchor="middle" font-size="10.5" fill="#0f172a">② 正常出 Flap 2 时关门已完成</text>
          <text x="718" y="117" text-anchor="middle" font-size="10.5" fill="#be123c">但人未离开此区 → 误报反闯警报</text>
          <text x="718" y="138" text-anchor="middle" font-size="10.5" fill="#059669">长期：增加正常通行延时检测窗口</text>

          <text x="430" y="192" text-anchor="middle" font-size="11" fill="#64748b">注：以上记录来自 2026-12-08 现场联调原始文本 note2026log_12_8.txt，不代表单门实验代码缺陷。</text>
        </svg>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong style="color:var(--accent-rose)">遗留问题 1 · Flap 1 Cardless 离开向急停困人</strong>
          <span class="badge b-rose">高优先级安全隐患</span>
        </div>
        <p style="font-size:13px;color:var(--text-secondary)">
          <strong>根因：</strong>测试点离开方向入口靠墙导致雷达感应区太小，感应开门后摆门尚未到位行人已步入防夹区，引发急停并产生警报；核验区存在警报时主板无法响应 IPC 开门指令，行人被锁在门内。
        </p>
        <div class="callout callout-warn" style="margin-bottom:0;font-size:12.5px">
          <strong>应急方案：</strong>① 使用物理面板开门；② 由 IPC 或 CP 先解除警报后再执行阻塞开门指令放行。<br/>
          <strong>长期方案：</strong>更新固件，优化门摆运动与安全区占用的报警触发逻辑。
        </div>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong style="color:var(--accent-amber)">遗留问题 2 · 出 Flap 2 瞬间误报离开区反闯警报</strong>
          <span class="badge b-amber">固件时序缺陷</span>
        </div>
        <p style="font-size:13px;color:var(--text-secondary)">
          <strong>根因：</strong>RWS 规则要求离开区占用时报警，而正常出闸通过 Flap 2 进入离开区时门 2 已抢先闭合，但行人还没走出离开区，导致系统误判为反闯占用并持续鸣警直至人完全离开。
        </p>
        <div class="callout callout-info" style="margin-bottom:0;font-size:12.5px">
          <strong>长期方案：</strong>更新固件，在正常放行穿过 Flap 2 后为离开区增设延时检测保护窗口，过滤正常出闸尾段人影。
        </div>
      </div>
    </div>

    <div class="callout callout-info" style="font-size:12.5px">已合并 <strong>Prototype 双门原型测试 v3.1</strong> 全部工作表数据：下方展示 A/B/C 交互通道图与 3 种通行模式时序；<code>note2026log_12_8.txt</code> 原始纪要全文与 <code>Demo scenarios</code> 对照见 <button type="button" class="btn-icon" style="padding:2px 8px;font-size:12px" onclick="protoJumpAnchor('gaps','gaps-log-12-8')">③ 失败问题与 Demo 对照</button>。</div>
  `;
}


/* === Merged Prototype Dual Flap / Mantrap Module === */
const PROTO_MAIN_ROWS = [{"row": 5, "sno": "1", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Design", "subCat": "Design", "desc": "Color/finishing", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 6, "sno": "2", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Design", "subCat": "Design", "desc": "Scratch test", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 7, "sno": "3", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Design", "subCat": "Design", "desc": "Flap frosty sticker", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 8, "sno": "4", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Design", "subCat": "Design", "desc": "Flap logo", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 9, "sno": "5", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Design", "subCat": "Design", "desc": "Flap height", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 10, "sno": "6", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Pedestal Control Panel", "subCat": "Pedestal Control Panel", "desc": "Gate control panel  - open flap 1 and 2", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 11, "sno": "7", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Pedestal Control Panel", "subCat": "Pedestal Control Panel", "desc": "Gate control panel -   Power on/off PC", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 12, "sno": "8", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Pedestal Control Panel", "subCat": "Pedestal Control Panel", "desc": "Gate control panel -   USB port", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 13, "sno": "9", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Pedestal Control Panel", "subCat": "Pedestal Control Panel", "desc": "Gate control panel -   Emergency", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 14, "sno": "10", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Flap Configuration", "subCat": "Flap Configuration", "desc": "Opening/closing speed (0.4s-1.2s)", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 15, "sno": "11", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Flap Configuration", "subCat": "Flap Configuration", "desc": "Obstruction detection exception", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 16, "sno": "12", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Flap Configuration", "subCat": "Flap Configuration", "desc": "Opening/closing direction when patron entry/u-turn", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 17, "sno": "13", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Flap Configuration", "subCat": "Flap Configuration", "desc": "Fire alarm scenario (Emergency)", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 18, "sno": "14", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Gate Configuration", "subCat": "Gate Configuration", "desc": "LED - ( Red/yellow/Blue/Green ) - On / OFF", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 19, "sno": "15", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Gate Configuration", "subCat": "Gate Configuration", "desc": "Buzzer trigger (Volume can be adjusted)", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 20, "sno": "16", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Gate Configuration", "subCat": "Gate Configuration", "desc": "Status indicator LED ( Red/Green/ OFF )", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 21, "sno": "17", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Device", "subCat": "Device", "desc": "IPC", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 22, "sno": "18", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Device", "subCat": "Device", "desc": "FR keeper", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 23, "sno": "19", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Device", "subCat": "Device", "desc": "2D barcode", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 24, "sno": "20", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Device", "subCat": "Device", "desc": "KR9000 Passport scanner", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 25, "sno": "21", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Device", "subCat": "Device", "desc": "CR5400 Fin card scanner", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 26, "sno": "22", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Device", "subCat": "Device", "desc": "LCD screen", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 27, "sno": "23", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Security Control Panel", "subCat": "Security Control Panel", "desc": "Emergency door open", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 28, "sno": "24", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Security Control Panel", "subCat": "Security Control Panel", "desc": "Open flap 1 and 2", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 29, "sno": "25", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Device Panel", "subCat": "Device Panel", "desc": "CR5400 Lid open", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 30, "sno": "26", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Device Panel", "subCat": "Device Panel", "desc": "2D barcode cover open", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 31, "sno": "27", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Device Panel", "subCat": "Device Panel", "desc": "Directional Swap", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 32, "sno": "28", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Device Panel", "subCat": "Device Panel", "desc": "KR9000", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 33, "sno": "29", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Mechanical Inspection", "subCat": "Mechanical Inspection", "desc": "Build quality & material finish", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 34, "sno": "30", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Mechanical Inspection", "subCat": "Mechanical Inspection", "desc": "Flap alignment and smooth movement", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 35, "sno": "31", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Mechanical Inspection", "subCat": "Mechanical Inspection", "desc": "Noise level during operation", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 36, "sno": "32", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Mechanical Inspection", "subCat": "Mechanical Inspection", "desc": "Door / flap closing force", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 37, "sno": "33", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Mechanical Inspection", "subCat": "Mechanical Inspection", "desc": "Anti-tailgating physical design", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": ["Tailgating/Intrusion"]}, {"row": 38, "sno": "34", "rawMain": "Pedestal Hardware", "mainCat": "Pedestal Hardware", "rawSub": "Mechanical Inspection", "subCat": "Mechanical Inspection", "desc": "Emergency release mechanism", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 39, "sno": "35", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Normal entry operation( Cardless mode )", "steps": "1. Patron walks into scan zone,\n2. Patron walks into mantrap, \n3. Patron scans FR, \n4. Patron exit mantrap", "expect": "1. Scan zone detects patron, Flap 1 auto opens\n2. Mantrap detects movement,  Flap 1 closes \n3. FR validation success, LED green, Flap 2 opens \n4.  Exit zone detects movement, Flap 2 closes, LED off", "result": "P", "remarks": "(Wiegand will be tested in ECS integration SIT)\n\nFirmware to update: \n1) Firmware\n2) Firmware\n3)  ECS trigger\n4) Firmware (Send Movement to ECS)\n5) Patron inside safety zone should allow flap to open outward ( Need to remove buzzer sound and LED )", "evidence": "", "modes": ["Cardless"]}, {"row": 40, "sno": "36", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Normal entry operation ( Scan mode )", "steps": "1. Patron walks into scan zone, \n2. Patron scans document, \n3. Patron walks into mantrap, \n4. Patron scans FR, \n5. Patron exits mantrap,", "expect": "1. Flap 1 remains close \n2. Pre-validation success, Flap 1 opens \n3. Mantrap detects movement,  Flap 1 closes\n4. FR validation success,  LED green,  Flap 2 opens\n5. Exit zone detects movement, Flap 2 closes, LED off", "result": "F", "remarks": "1) Firmware ( but buzzer and LED on - Factory to check )\n2) ECS trigger \n3) Firmware\n4) ECS trigger\n5) Firmware (send Movement to ECS)", "evidence": "在normal模式下， 刷卡区触发报警事件，重新配置报警事件编号", "modes": ["Scan"]}, {"row": 41, "sno": "37", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Normal entry operation ( Non-FR mode )", "steps": "1. Patron walks into scan zone,\n2. Patron scans document, \n3. Patron walks into mantrap,\n4. Patron exits mantrap,", "expect": "1. Flap 1 remains close \n2. Pre-validation success, LED green, Flap 1 opens  \n3. Mantrap detects movement,  Flap 1 closes, Flap 2 opens\n4. Exit zone detects movement, Flap 2 closes, LED off", "result": "NA", "remarks": "Factory need to update \n\n1) Firmware\n2) ECS trigger\n3) Firmware\n4) Firmware (send Movement to ECS)", "evidence": "", "modes": ["Non-FR"]}, {"row": 42, "sno": "38", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Normal entry operation( Scan mode - Patron walks very slow )", "steps": "1. Patron walks into scan zone,\n2. Patron scans document, \n3. Patron walks very slowly ( 7seconds ) into mantrap,\n4. Patron exits mantrap slowly ( 7seconds),", "expect": "1. Flap 1 remains close \n2. Pre-validation success, LED green, Flap 1 opens  \n3. Mantrap detects movement,  Flap 1 closes \n4. Exit zone detects movement, Flap 2 closes, LED off", "result": "P", "remarks": "1) Firmware\n2) ECS trigger\n3) Firmware\n4) Firmware (send Movement to ECS)", "evidence": "", "modes": ["Scan"]}, {"row": 43, "sno": "39", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when patron 1 in scan zone ( Flap 1 in open state ) - Scan mode", "steps": "1. Patron 1 at scan zone (A), scans document,\n2. Patron 2, walks towards Exit zone (C)\n3. Patron 1 walks into mantrap\n4. FR device remains in sleep mode until Exit zone is cleared\n5. Patron 2, walks away from Exit zone", "expect": "1. Pre-validation success, Flap 1 opens \n2. Exit zone (C) detects Patron 2, triggers buzzer sound\n3. Mantrap detects movement, Flap 1 closes\n4. FR device remains in sleep mode until Exit zone is cleared\n5. Buzzer OFF, gate triggers wiegand to wake up FR device", "result": "F", "remarks": "Wiegand will be tested in ECS integration SIT\n\n1) ECS trigger ( but buzzer and LED on when patron at scan zone - Factory to check )\n2) Firmware \n3) Firmware \n4) Firmware \n5) Firmware", "evidence": "同问题36", "modes": ["Scan"]}, {"row": 44, "sno": "40", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when patron 1 in scan zone ( Flap 1 in open state ) - Non-FR mode", "steps": "1. Patron 1 at scan zone (A), scans document,\n2. Patron 2, walks towards Exit zone (C)\n3. Patron 1 walks into mantrap\n4. FR device remains in sleep mode until Exit zone is cleared\n5. Patron 2, walks away from Exit zone", "expect": "1. Validation success, Flap 1 opens \n2. Exit zone (C) detects Patron 2, triggers buzzer sound\n3. Mantrap detects movement, Flap 1 closes\n4. FR device remains in sleep mode until Exit zone is cleared\n5. Buzzer OFF, gate triggers wiegand to wake up FR device", "result": "NA", "remarks": "Wiegand will be tested in ECS integration SIT\n\n1) ECS trigger\n2) Firmware \n3) Firmware \n4) Firmware \n5) Firmware", "evidence": "", "modes": ["Non-FR"]}, {"row": 45, "sno": "40", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit when patron 1 in scan zone ( Flap 1 in open state ) - Cardless mode", "steps": "1. Patron walks into scan zone, \n2. 2nd patron, walks towards Exit Zone,\n3. Patron 1 walks into mantrap\n4. FR device remains in sleep mode until Exit zone is cleared\n5. Patron 2, walks away from Exit zone", "expect": "1. Flap 1 auto opens\n2. Exit zone (C) detects Patron 2, triggers buzzer sound, Flap 1 will remain open\n3. Flap 1 closes\n4. FR device remains in sleep mode until Exit zone is cleared\n5. Buzzer OFF, gate triggers wiegand to wake up FR device", "result": "P", "remarks": "Wiegand will be tested in ECS integration SIT\n\n1) Faimware\n2) Firmware \n3) Firmware\n4) Firmware \n5) Firmware", "evidence": "", "modes": ["Cardless"]}, {"row": 46, "sno": "41", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when Patron 1 in mantrap ( Flap 2 in open state ) - Cardless/Scan mode", "steps": "1. Patron 1 at mantrap, Scans FR\n2. Patron 2, walks towards exit zone ©", "expect": "1. FR validation success,  LED green, Flap 2 opens \n2. Exit zone (C) detects Patron 2, triggers buzzer sound, Flap 2 closes", "result": "F", "remarks": "Flap 2 wont close due to lidar detection triggered safety zone .\nFactory to check : 1)  Overwrite P1 safety zone, to close Flap 2\n\n1) ECS trigger\n2) firmware  ( No buzzer, no LED and flap 2 never close. - factory to check )", "evidence": "第二道门开门后，有人闯入离开区，要报警关门", "modes": ["Cardless", "Scan"]}, {"row": 47, "sno": "42", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when patron 1 in mantrap ( Flap 2 in open state ) - Non-FR mode", "steps": "1.  Patron 1 at scan zone (A)\n2. Patron 1 steps into mantrap (B),\n3.  Patron 2, walks towards exit zone ©\n4. Patron 2, walks away from exit zone", "expect": "1. Pre-validation success, LED green, Flap 1 opens\n2. Mantrap detects movement,  Flap 1 closes, Flap 2 opens\n3. Exit zone (C) detected Patron 2,  trigger buzzer sound, Flap 2 closes \n4. Exit zone detected clear, buzzer OFF, Flap 2 opens", "result": "NA", "remarks": "buzzer firmware updated. Flap 2 wont close due to lidar detection triggered safety zone .\nFactory to check : 1)  Overwrite P1 safety zone, to close Flap 2\n\n1) ECS trigger\n2) firmware\n3) firmware\n4) firmware", "evidence": "", "modes": ["Non-FR"]}, {"row": 48, "sno": "43", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when patron 1 in scan zone ( Flap 1 in close state ) - Cardless", "steps": "1. Patron 2 walks towards Exit Zone (C),\n2. Patron 1 at scan zone \n3. Patron 2 walks away from Exit Zone,", "expect": "1. Exit zone detected Patron 2, gate triggers buzzer sound\n2. Flap 1 shall remain close until Exit Zone (C) is clear.\n3. Exit zone detected clear, buzzer OFF, Flap 1 opens", "result": "F", "remarks": "buzzer firmware updated.\n1) Firmware\n2) Firmware ( Flap 1 will open )\n3) Firmware", "evidence": "", "modes": ["Cardless"]}, {"row": 49, "sno": "", "rawMain": "", "mainCat": "Pedestal firmware", "rawSub": "", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when patron 1 in scan zone ( Flap 1 in close state ) - Scan mode", "steps": "1. Patron 1 at scan zone (A),\n2. Patron 2 walks towards Exit Zone (C),\n3. Patron 1 scans document \n4. Patron 2 walks away from Exit Zone,", "expect": "1. Flap 1 remain close\n2. Exit zone detected Patron 2, gate triggers buzzer sound\n3. Flap 1 shall remain close until Exit Zone (C) is clear.\n4. Exit zone detected clear, buzzer OFF, Flap 1 opens", "result": "F", "remarks": "buzzer firmware updated.\n1) Firmware\n2) Firmware\n3) Firmware ( Flap 1 still can open   factory to check )\n4) Firmware", "evidence": "", "modes": ["Scan"]}, {"row": 50, "sno": "", "rawMain": "", "mainCat": "Pedestal firmware", "rawSub": "", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when patron 1 in scan zone ( Flap 1 in close state ) - Non FR mode", "steps": "1. Patron 1 at scan zone (A),\n2. Patron 2 walks towards Exit Zone (C),\n3. Patron 1 scans document \n4. Patron 2 walks away from Exit Zone,", "expect": "1. Flap 1 remain close\n2. Exit zone detected Patron 2, gate triggers buzzer sound\n3. Flap 1 shall remain close until Exit Zone (C) is clear.\n4. Exit zone detected clear, buzzer OFF, Flap 1 opens, LED green", "result": "NA", "remarks": "", "evidence": "", "modes": ["Non-FR"]}, {"row": 51, "sno": "44", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when patron 1 in mantrap ( Flap 2 in close state ) - cardless mode", "steps": "1. Patron 1 at scan zone,\n2. Patron 1 walks into mantrap, \n3. Patron 2, walks towards Exit Zone (C)\n4. Patron 1 scans FR\n5. Patron 2, walks away from Exit Zone", "expect": "1. Flap 1 opens,  \n2. Mantrap detects movement,  flap 1 closes  - Conditions to wake up FR - a) Flap 1 closed, b) Mantrap only 1 person c) No detection at exit zone  \n3. Exit Zone (C) detected Patron 2, gate triggers buzzer sound\n4. Flap 2 remains close\n5. Exit zone detected clear, buzzer OFF, Flap 2 opens", "result": "P", "remarks": "Wiegand will be tested in ECS integration SIT\n\n1) ECS trigger\n2) Firmware \n3) Firmware\n4) Firmware\n5) Firmware", "evidence": "", "modes": ["Cardless"]}, {"row": 52, "sno": "", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when patron 1 in mantrap ( Flap 2 in close state ) - scan mode", "steps": "1. Patron 1 scans document at scan zone,\n2. Patron 1 walks into mantrap, \n3. Patron 2, walks towards Exit Zone (C)\n4. Patron 1 scans FR\n5. Patron 2, walks away from Exit Zone", "expect": "1. Flap 1 opens,  \n2. Mantrap detects movement,  flap 1 closes  - Conditions to wake up FR - a) Flap 1 closed, b) Mantrap only 1 person c) No detection at exit zone  \n3. Exit Zone (C) detected Patron 2, gate triggers buzzer sound\n4. Flap 2 remains close\n5. Exit zone detected clear, buzzer OFF, Flap 2 opens", "result": "P", "remarks": "Wiegand will be tested in ECS integration SIT\n\n1) ECS trigger\n2) Firmware \n3) Firmware\n4) Firmware\n5) Firmware", "evidence": "", "modes": ["Scan"]}, {"row": 53, "sno": "", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when patron 1 in mantrap ( Flap 2 in close state ) - Non FR mode", "steps": "1. Patron 1 scans document at scan zone,\n2. Patron 1 walks into mantrap, \n3. Patron 2, walks towards Exit Zone (C)\n4. Patron 2, walks away from Exit Zone", "expect": "1. Flap 1 opens, LED green  \n2. Mantrap detects movement,  flap 1 closes \n3. Exit Zone (C) detected Patron 2, gate triggers buzzer sound, flap 2 remain close\n4. Exit zone detected clear, buzzer OFF, Flap 2 opens", "result": "NA", "remarks": "", "evidence": "", "modes": ["Non-FR"]}, {"row": 54, "sno": "45", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when no one in mantrap ( Flap 2 in close state ) - cardless mode", "steps": "1. Patron walks into Exit Zone (C), \n2. Patron u-turns and switches to correct exit lane", "expect": "1. Exit zone detects Patron, triggers buzzer sound,\n2. Exit zone clear, buzzer sound OFF", "result": "P", "remarks": "", "evidence": "", "modes": ["Cardless"]}, {"row": 55, "sno": "", "rawMain": "", "mainCat": "Pedestal firmware", "rawSub": "", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when no one in mantrap ( Flap 2 in close state ) - scan mode", "steps": "1. Patron walks into Exit Zone (C), \n2. Patron u-turns and switches to correct exit lane", "expect": "1. Exit zone detects Patron, triggers buzzer sound,\n2. Exit zone clear, buzzer sound OFF", "result": "P", "remarks": "", "evidence": "", "modes": ["Scan"]}, {"row": 56, "sno": "", "rawMain": "", "mainCat": "Pedestal firmware", "rawSub": "", "subCat": "Functional Testing", "desc": "Patron 2 detected at Exit zone when no one in mantrap ( Flap 2 in close state ) - Non FR mode", "steps": "1. Patron walks into Exit Zone (C), \n2. Patron u-turns and switches to correct exit lane", "expect": "1. Exit zone detects Patron, triggers buzzer sound,\n2. Exit zone clear, buzzer sound OFF", "result": "NA", "remarks": "", "evidence": "", "modes": ["Non-FR"]}, {"row": 57, "sno": "46", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Indecisive- Patron u-turns in the mantrap after FR success validation ( Flap 2 in open state ) - All mode", "steps": "1. Patron walks into mantrap\n2. Patron scans FR\n3. Patron u-turns in the mantrap\n4. Patron walks towards exit zone", "expect": "1. Mantrap detects movement,  Flap 1 closes \n2. FR validation success, LED green, flap 2 opens\n3. Flap 1 will remain close. Patron not able to u-turn\n4. Mantrap detects clear and exit zone, LED off, flap 2 closes", "result": "P", "remarks": "1) firmware\n2) ECS trigger\n3) firmware\n4) firmware", "evidence": "", "modes": ["Cardless", "Scan", "Non-FR"]}, {"row": 58, "sno": "47", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Indecisive- Patron stays in the mantrap after FR failed validation ( Flap 2 in close state ) - All mode", "steps": "1. Patron walks into mantrap\n2. Patron scans FR\n3. Patron remains in the mantrap", "expect": "1. Mantrap detects movement,  Flap 1 closes \n2. FR validation failed, LED yellow, flap 1 opens outward\n3. Flap 1 will remain open until mantrap is clear", "result": "P", "remarks": "firmware updated\n\n1) firmware\n2) ECS trigger\n3) firmware", "evidence": "", "modes": ["Cardless", "Scan", "Non-FR"]}, {"row": 59, "sno": "48", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Indecisive- Patron stays in scan zone ( Flap 1 in open state ) - Scan mode", "steps": "1. Patron scans document in scan zone\n2. Patron remains in the scan zone", "expect": "1. Pre-validation success, Flap 1 opens \n2 Flap 1 remains open", "result": "F", "remarks": "firmware updated\n\n1) ECS trigger\n2) firmware ( But Buzzer and LED on  factory to check )", "evidence": "", "modes": ["Scan"]}, {"row": 60, "sno": "", "rawMain": "", "mainCat": "Pedestal firmware", "rawSub": "", "subCat": "Functional Testing", "desc": "Indecisive- Patron stays in scan zone ( Flap 1 in open state ) - Non-FR mode", "steps": "", "expect": "", "result": "NA", "remarks": "", "evidence": "", "modes": ["Non-FR"]}, {"row": 61, "sno": "49", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Indecisive- Patron stays in scan zone ( Flap 1 in open state ) - Cardless mode", "steps": "1. Patron walks into scan zone\n2. Patron remains in the scan zone", "expect": "1. Scan zone detects Patron, flap 1 opens \n2. Flap 1 remains open", "result": "P", "remarks": "firmware updated\n\n1) firmware\n2) firmware", "evidence": "", "modes": ["Cardless"]}, {"row": 62, "sno": "50", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Single-person detection  - Tailgating/huge backpack/lauggage", "steps": "1. \tFlap 1 opens, 2 patrons walking very closely into mantrap\n2. Both Patrons have to u-turn", "expect": "1. \tMantrap detects more than 1 Patron, triggers buzzer sound, LED 4 stable, Flap 1 close, then reopen\n2.\t Mantrap detects no more patron,  flap 1 closes, buzzer OFF, LED OFF", "result": "F", "remarks": "1) Firmware ( Buzzer and LED will stop  factory to check )\n2) Firmware ( Flap 1 to close 3sec, then open outward factory to check )", "evidence": "", "modes": ["Tailgating/Intrusion"]}, {"row": 63, "sno": "51", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Single-person detection  - Patron enters with Umbrella/walking stick ( success )", "steps": "Patron enters casino successfully", "expect": "Patron enters casino successfully", "result": "P", "remarks": "", "evidence": "", "modes": ["Tailgating/Intrusion"]}, {"row": 64, "sno": "52", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Intrusion detection  - Patron jumps into mantrap", "steps": "1. Patron jumps into mantrap\n2. Security officer open door via Gate/Security control panel\n3. Patron clears from mantrap", "expect": "1. Gate triggers buzzer and 4 LEDs lights up \n2. Flap 1 opens\n3. Mantrap detects clear, Buzzer OFF, LED OFF, flap 1 closes", "result": "P", "remarks": "1) Firmware\n2) Control panel\n3) Firmware", "evidence": "", "modes": ["Tailgating/Intrusion"]}, {"row": 65, "sno": "53", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Intrusion detection  - Patron jumps into mantrap then jumps over Flap 2", "steps": "1. Patron jumps over flap 1 into mantrap\n2. Patron jumps over flap 2, entering casino\n3. Security officer open door via Gate/Security control panel", "expect": "1. Gate triggers buzzer and 4 LEDs lights up\n2. Buzzer and 4 LEDS remain ON until Security ECS reset\n3. Flap 1 opens \n4. Mantrap detects clear, Buzzer OFF, LED OFF, flap 1 closes", "result": "F", "remarks": "1) Firmware\n2) Firmware ( Buzzer and LED didn’t remain on factory to check )\n3) Control panel\n4) Firmware", "evidence": "现在是mantrap清空就停止警报", "modes": ["Tailgating/Intrusion"]}, {"row": 66, "sno": "54", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Intrusion detection  - Patron jumps into mantrap, u-turn then jumps over Flap 1", "steps": "1. Patron jumps over flap 1 into mantrap\n2. Patron u-turns and jumps over flap 1\n3. Security officer open door via Gate/Security control panel", "expect": "1. Gate triggers buzzer and 4 LEDs lights up \n2. Buzzer and 4 LEDS remain ON until Security ECS reset\n3. Flap 1 opens\n4. Mantrap detects clear, Buzzer OFF, LED OFF, flap 1 closes", "result": "F", "remarks": "1) Firmware\n2) Firmware ( Buzzer and LED didn’t remain on factory to check )\n3) Control panel\n4) Firmware", "evidence": "现在是mantrap清空就停止警报", "modes": ["Tailgating/Intrusion"]}, {"row": 67, "sno": "55", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Intrusion detection  - Patron 2 jumps into mantrap when patron 1 ( Flap 2 in open state )", "steps": "1. Patron 1 in mantrap, Scan FR, \n2. Patron 2 jumps into mantrap\n3. Security officer open door via Gate/Security control panel\n4. Patron clears from mantrap", "expect": "1. FR validation success, Flap 2 opens, \n2.  Gate triggers buzzer and 4 LEDs lights up, Flap 2 close\n3. Flap 1 opens\n4. Mantrap detects clear, Buzzer OFF, LED OFF, flap 1 closes", "result": "F", "remarks": "1) ECS trigger\n2) Firmware ( No Buzzer, LED and Flap 2 didn’t close )\n3) Control panel\n4) Firmware", "evidence": "能否实现待确认", "modes": ["Tailgating/Intrusion"]}, {"row": 68, "sno": "56", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Intrusion detection  - Patron 2 jumps into mantrap when patron 1 at exit zone,  flap 2 should close", "steps": "1. Patron 1 in mantrap, Scan FR, \n2. Patron 1 walks into exit zone\n3. Patron 2 jumps over flap 1 into mantrap \n4. Security officer open door via Gate/Security control panel\n5. Both patron clears from mantrap", "expect": "1. FR validation success, LED green, Flap 2 opens, \n2. Patron 1 still in safety zone, Flap 2 still in open state\n3. Mantrap detected Patron 2, Gate triggers buzzer and 4 LEDs lights up, Flap 2 closes\n4. Flap 1 opens\n5. Mantrap detects clear, Buzzer OFF, LED OFF, Flap 1 closes", "result": "F", "remarks": "buzzer firmware updated. \nFlap 2 wont close due to lidar detection triggered safety zone.\nFactory to check : 1)  Overwrite P1 safety zone, to close Flap 2\n\n1) ECS trigger\n2) Firmware\n3) Firmware ( Buzzer and LED didn’t on ) \n4) Control panel\n5) Firmware", "evidence": "能否实现待确认", "modes": ["Tailgating/Intrusion"]}, {"row": 69, "sno": "57", "rawMain": "Pedestal firmware", "mainCat": "Pedestal firmware", "rawSub": "Functional Testing", "subCat": "Functional Testing", "desc": "Intrusion detection  - Patron forces open flap 1 and 2", "steps": "1. Patron forcefully open the flaps", "expect": "1.  Gate triggers buzzer and 4 LEDs lights up", "result": "NA", "remarks": "Force open will not trigger buzzer or LEDs.  \nWhat if force open inward into Mantrap. Will lidar detect?", "evidence": "", "modes": ["Tailgating/Intrusion"]}, {"row": 70, "sno": "59", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Security & Safety", "subCat": "Security & Safety", "desc": "IR sensor coverage & blind spots", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 71, "sno": "60", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Security & Safety", "subCat": "Security & Safety", "desc": "Anti-pinch / anti-trap function", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 72, "sno": "61", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Security & Safety", "subCat": "Security & Safety", "desc": "Emergency open on fire alarm", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 73, "sno": "62", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Security & Safety", "subCat": "Security & Safety", "desc": "Fail-safe vs fail-secure mode", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 74, "sno": "63", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Security & Safety", "subCat": "Security & Safety", "desc": "Alarm sound & indicator visibility", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 75, "sno": "64", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Security & Safety", "subCat": "Security & Safety", "desc": "Access denial behavior", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 76, "sno": "65", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Electrical & Interface", "subCat": "Electrical & Interface", "desc": "IR sensor coverage & blind spots", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 77, "sno": "66", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Electrical & Interface", "subCat": "Electrical & Interface", "desc": "Emergency open on fire alarm", "steps": "", "expect": "", "result": "", "remarks": "To test at B1, RWS needs to lay fire alarm for Mquest to do integration to gates", "evidence": "", "modes": []}, {"row": 78, "sno": "67", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Electrical & Interface", "subCat": "Electrical & Interface", "desc": "Fail-safe vs fail-secure mode", "steps": "", "expect": "", "result": "", "remarks": "More for flap behavior where safefy of the patron vs security for the casino", "evidence": "", "modes": []}, {"row": 79, "sno": "68", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Electrical & Interface", "subCat": "Electrical & Interface", "desc": "Alarm sound & indicator visibility", "steps": "", "expect": "", "result": "", "remarks": "Able to set a list of sounds from burn-in sound.", "evidence": "", "modes": []}, {"row": 80, "sno": "69", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Configuration Checklist", "subCat": "Configuration Checklist", "desc": "Configuration review", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 81, "sno": "70", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Configuration Checklist", "subCat": "Configuration Checklist", "desc": "Log & event records", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 82, "sno": "71", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Configuration Checklist", "subCat": "Configuration Checklist", "desc": "Firmware", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 83, "sno": "72", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Configuration Checklist", "subCat": "Configuration Checklist", "desc": "Error handling & diagnostics", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 84, "sno": "73", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Production & Quality", "subCat": "Production & Quality", "desc": "Calibration method for sensors", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 85, "sno": "74", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Production & Quality", "subCat": "Production & Quality", "desc": "Aging / endurance test", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 86, "sno": "75", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Business & Technical Documents", "subCat": "Business & Technical Documents", "desc": "Product specifications (Dual Flap / Man Trap Gate)", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 87, "sno": "76", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Business & Technical Documents", "subCat": "Business & Technical Documents", "desc": "Approved Design spec", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}, {"row": 88, "sno": "77", "rawMain": "Pedestal Software", "mainCat": "Pedestal Software", "rawSub": "Business & Technical Documents", "subCat": "Business & Technical Documents", "desc": "Approved Prototype Sign off", "steps": "", "expect": "", "result": "", "remarks": "", "evidence": "", "modes": []}];
const PROTO_DEMO_ROWS = [{"row": 2, "sno": "1", "mainCat": "Pedestal firmware", "desc": "Normal entry operation( Cardless mode )", "steps": "1. Patron walks into scan zone,\n2. Patron walks into mantrap, \n3. Patron scans FR, \n4. Patron exit mantrap", "expect": "1. Scan zone detects patron, Flap 1 auto opens\n2. Mantrap detects movement,  Flap 1 closes \n3. FR validation success, LED green, Flap 2 opens \n4.  Exit zone detects movement, Flap 2 closes, LED off", "result": "P", "remarks": "(Wiegand will be tested in ECS integration SIT)\n\nFirmware to update: \n1) Flap 1 auto open when scan zone detects patron\n2) Flap 1 close when mantrap detects patron\n3) Flap 2 open and LED green, when after FR scan success ( Manual trigger ) \n4) Flap 2 close when exit zone detects patron (Send Movement to ECS)"}, {"row": 3, "sno": "2", "mainCat": "Pedestal firmware", "desc": "Single-person detection  - Tailgating ( Cardless mode )", "steps": "1. \tFlap 1 opens, 2 patrons walking very closely into mantrap\n2. Both Patrons have to u-turn", "expect": "1. \tMantrap detects more than 1 Patron, triggers buzzer sound ON continously, LED (all 4 lights) top and side, Flap 1 close, then reopen\n2.\t Mantrap detects no more patron,  flap 1 closes, buzzer OFF, LED OFF", "result": "P", "remarks": "Firmware to update : \n\n1) Flap 1 close,then reopen outward\n2) Reset to ready state after mantrap is empty"}, {"row": 4, "sno": "3", "mainCat": "Pedestal firmware", "desc": "Patron 2 detected at Exit zone when patron 1 in mantrap ( Flap 2 in close state ) - Cardless mode", "steps": "1. Patron 1 at scan zone,\n2. Patron 1 walks into mantrap, \n3. Patron 2, walks towards Exit Zone\n4. Patron 1 scans FR, \n5. Patron 2, moves away from Exit Zone", "expect": "1. Flap 1 auto opens,  \n2. Mantrap detects movement,  flap 1 closes, FR wake up \n3. Exit Zone detected Patron 2, gate triggers buzzer sound.\n4. FR validation success, LED green, Flap 2 remains close \n5. Buzzer OFF, Flap 2 opens,", "result": "P", "remarks": "(Wiegand will be tested in ECS integration SIT)\n\nFirmware to update: \n1) ECS/FRS trigger to open Flap 2 ( manual trigger ) \n2) Gate won’t open flap 2 because patron 2 at exit zone\n3) Gate will open flap 2 after exit zone is clear ( firmware auto open )\n4)  Even Patron 1 in safetyzone, Flap 2 will open"}, {"row": 5, "sno": "4", "mainCat": "Firmware update", "desc": "Safety zone inside mantrap should disable. \nWhen Patron detects inside mantrap safety zone, it should allow flap to open outward.", "steps": "", "expect": "", "result": "", "remarks": ""}, {"row": 6, "sno": "5", "mainCat": "Firmware update", "desc": "When exception detected, buzzer should sounds continuously until condition met to reset", "steps": "", "expect": "", "result": "", "remarks": ""}, {"row": 7, "sno": "6", "mainCat": "Lidar radius", "desc": "The requirement is to increase Flap 2 Lidar range ( 1-2steps ) 50cm beyond exit zone for specific scenario.\nFor non-swappable lane, no issue.\n\nBased on current understanding, to fulfill this requirement for swappable lanes, both lidars at Flap 1 and 2 have to increase the radius.\n\nWould need factory to explore solution : \nNot to increase both Flap 1 and 2 lidar radius for swappable lanes.", "steps": "", "expect": "", "result": "", "remarks": ""}];
const protoState = {
  sub: "overview",
  hotspot: "zoneA",
  catFilter: "ALL",
  resFilter: "ALL",
  extraFilter: "ALL",
  searchQuery: "",
  openRows: new Set([40, 46, 62]),
  jumpRow: null
};

function renderSeqDiagram(spec) {
  const { title, subtitle, actors, steps } = spec;
  const colW = actors.length >= 4 ? 215 : 265;
  const width = actors.length * colW + 40;
  const topY = 48, rowH = 50;
  const height = topY + 26 + steps.length * rowH + 54;
  const xOf = idx => 20 + idx * colW + colW / 2;

  let lines = "";
  actors.forEach((a, i) => {
    const x = xOf(i);
    lines += `<rect x="${x - 88}" y="12" width="176" height="34" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.3"/>
      <text x="${x}" y="33" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">${esc(a)}</text>
      <line x1="${x}" y1="46" x2="${x}" y2="${height - 46}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="5,5"/>
      <rect x="${x - 88}" y="${height - 44}" width="176" height="30" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.3"/>
      <text x="${x}" y="${height - 25}" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">${esc(a)}</text>`;
  });

  steps.forEach((st, idx) => {
    const y = topY + 34 + idx * rowH;
    if (st.note) {
      lines += `<rect x="40" y="${y - 14}" width="${width - 80}" height="24" rx="6" fill="rgba(2,132,199,0.09)" stroke="rgba(2,132,199,0.45)"/>
        <text x="${width / 2}" y="${y + 2}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0369a1">${esc(st.note)}</text>`;
      return;
    }
    const x1 = xOf(st.from), x2 = xOf(st.to);
    const color = st.type === "err" ? "#e11d48" : st.type === "res" ? "#059669" : st.type === "warn" ? "#d97706" : "#0284c7";
    const dash = st.type === "res" ? 'stroke-dasharray="5,4"' : "";
    if (st.from === st.to) {
      lines += `<path d="M ${x1} ${y - 8} H ${x1 + 52} V ${y + 10} H ${x1 + 5}" fill="none" stroke="${color}" stroke-width="1.9" ${dash}/>
        <polygon points="${x1},${y + 10} ${x1 + 9},${y + 6} ${x1 + 9},${y + 14}" fill="${color}"/>
        <text x="${x1 + 58}" y="${y + 4}" font-size="11.5" font-weight="700" fill="#1e293b">${esc(st.label)}</text>`;
    } else {
      const dir = x2 > x1 ? 1 : -1;
      lines += `<line x1="${x1}" y1="${y}" x2="${x2 - dir * 8}" y2="${y}" stroke="${color}" stroke-width="2" ${dash}/>
        <polygon points="${x2},${y} ${x2 - dir * 10},${y - 5} ${x2 - dir * 10},${y + 5}" fill="${color}"/>
        <text x="${(x1 + x2) / 2}" y="${y - 8}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e293b">${esc(st.label)}</text>`;
    }
  });

  return `
    <div class="seq-card">
      <div class="seq-head">
        <span class="seq-title">${esc(title)}</span>
        ${subtitle ? `<span class="badge b-blue">${esc(subtitle)}</span>` : ""}
      </div>
      <div class="seq-svg-wrap">
        <svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" font-family="'PingFang SC','Microsoft YaHei UI',sans-serif">${lines}</svg>
      </div>
    </div>`;
}

const PROTO_HOTSPOTS = {
  zoneA: {
    name: "A 区 · Scan zone（入口扫描区）",
    badge: "ENTRANCE 侧 · 检测预校验区",
    desc: "游客入闸第一站，装配 CR5400、KR9000 与 2D Barcode Scanner。Cardless 模式靠传感器自动检测触发 Flap 1；Scan/Non-FR 模式需在此先完成证件或二维码预校验。",
    rows: "主表 Row 39–41, 43–45, 48–50, 59–61",
    risk: "主表 Row 40、43 失败备注显示：Scan 模式下在 A 区刷卡会触发多余报警事件与蜂鸣/LED 亮起，待工厂重配报警事件编号。",
    filterKey: "Scan zone"
  },
  flap1: {
    name: "Flap 1 · 第一道门翼",
    badge: "入口互锁门 · 0.4s–1.2s",
    desc: "隔离通道入口与 Mantrap（B 区）。支持遇阻防夹与火警紧急开启；若 B 区 FR 验证失败（Row 58）或检测到尾随（Row 62, Demo Row 3），Flap 1 需支持向外（ENTRANCE 方向）开启退回。",
    rows: "主表 Row 10, 14–17, 39–45, 48–50, 58–62",
    risk: "Demo Row 5 强调：进入 Mantrap 安全区后应允许门翼向外打开；主表 Row 62 尾随测试要求关闭 3 秒后向外重开仍标记失败。",
    filterKey: "Flap 1"
  },
  zoneB: {
    name: "B 区 · Mantrap（两门间隔离区）",
    badge: "核心互锁核验区 · 4 LEDs + FR",
    desc: "位于 Flap 1 与 Flap 2 之间。仅当 Flap 1 关闭、区内仅 1 人且 C 区无人时（Row 51–52 期待条件），通过 Wiegand 唤醒 Sense Keeper（FR）完成人脸核验，同时负责单人防尾随和翻越闯入监测。",
    rows: "主表 Row 39–47, 51–58, 62–68",
    risk: "主表 Row 62 尾随记为 F（Demo Row 3 记 P）；Row 65–66 翻越报警会在 B 区清空后提前熄灭，未能持续至 ECS 复位。",
    filterKey: "Mantrap"
  },
  flap2: {
    name: "Flap 2 · 第二道门翼",
    badge: "出口放行门 · 受 C 区联锁",
    desc: "隔开 Mantrap 与 CASINO 内部。需 FR 验证成功（Non-FR 模式下则随 Flap 1 关后联动开启）且 C 区安全无人才能打开；若 C 区出现逆行或入侵，应立即关闭或锁定。",
    rows: "主表 Row 46–56, 65, 67–68；Demo Row 4, 7",
    risk: "主表 Row 46、68 失败均指出：当有人已在安全/出口区时，LiDAR 安全区保护会阻止 Flap 2 关门；Demo Row 7 讨论出口 LiDAR 半径扩大 50cm 需求。",
    filterKey: "Flap 2"
  },
  zoneC: {
    name: "C 区 · Exit zone（出口区 / CASINO 侧）",
    badge: "出口防逆行冲突监测",
    desc: "通道最内侧出口。只要检测到 Patron 2 从赌场端接近 C 区，网关应触发蜂鸣报警并让 FR 休眠或保持 Flap 2 关闭，待 C 区清空后再解除告警继续放行。",
    rows: "主表 Row 43–56, 68；Demo Row 4, 7",
    risk: "Demo Row 7 记录可切换方向通道若需要把 Flap 2 LiDAR 延伸至出口区外 50cm，需避免双侧雷达同时盲目扩大半径。",
    filterKey: "Exit zone"
  },
  periph: {
    name: "外设组 · CR5400 / KR9000 / 2D / Sense Keeper / LiDAR",
    badge: "证件读取 + 生物识别 + 安全传感",
    desc: "底座左前依次布设 CR5400（金融卡/证件）、KR9000（护照）、2D 条码枪；近门 2 布设 Sense Keeper（FR 人脸终端）；两侧红线为传感条与 LiDAR，两端为红绿 Status Indicator。",
    rows: "主表 Row 18–32, 84",
    risk: "Demo Row 2、4 备注显示：FR 放行暂由人工触发（Manual trigger），Wiegand 对接留待 ECS 集成测试（SIT）阶段验证。",
    filterKey: "CR5400"
  }
};


function resultBadge(res) {
  if (res === "P") return `<span class="badge b-green">P · 通过</span>`;
  if (res === "F") return `<span class="badge b-rose">F · 失败</span>`;
  if (res === "NA") return `<span class="badge b-amber">NA</span>`;
  return `<span class="badge b-slate">未记录</span>`;
}


function selectProtoHotspot(key) {
  protoState.hotspot = key;
  renderProtoOverview();
}

function renderProtoOverview() {
  const el = document.getElementById("proto-sub-overview");
  const total = PROTO_MAIN_ROWS.length;
  const pCnt = PROTO_MAIN_ROWS.filter(r => r.result === "P").length;
  const fCnt = PROTO_MAIN_ROWS.filter(r => r.result === "F").length;
  const naCnt = PROTO_MAIN_ROWS.filter(r => r.result === "NA").length;
  const bCnt = PROTO_MAIN_ROWS.filter(r => r.result === "").length;
  const hs = PROTO_HOTSPOTS[protoState.hotspot] || PROTO_HOTSPOTS.zoneA;

  const seqCardless = renderSeqDiagram({
    title: "Cardless 模式标准流程（Prototype Test Case v3 · Row 39 = P）",
    subtitle: "无证入闸 · B 区刷脸放行",
    actors: ["游客 (Patron)", "A 扫描区 / Flap 1", "B Mantrap / FR", "Flap 2 / C 出口区"],
    steps: [
      { from: 0, to: 1, label: "1. 步入 A 区（雷达检测通过）", type: "req" },
      { from: 1, to: 1, label: "Flap 1 自动开启", type: "res" },
      { from: 0, to: 2, label: "2. 走入 B 区（Mantrap）", type: "req" },
      { from: 2, to: 1, label: "检测到进入，Flap 1 关闭", type: "warn" },
      { note: "Row 51–52 唤醒 FR 前置三条件：Flap 1 已关 + B 区仅 1 人 + C 区无人" },
      { from: 0, to: 2, label: "3. 在 B 区完成 FR 人脸识别（ECS trigger）", type: "req" },
      { from: 2, to: 3, label: "验证成功 → 绿灯，Flap 2 开启", type: "res" },
      { from: 0, to: 3, label: "4. 走出 C 区 → Flap 2 关闭、灯灭", type: "res" }
    ]
  });

  el.innerHTML = getMantrap1208Html() + `
    <div class="section-head" id="overview" style="margin-top:4px"><h2><span>原表规模与状态统计（Prototype Test Cases v3.1）</span><span class="section-tag">84 MAIN + 6 DEMO</span></h2></div>
    <div class="card" style="padding:13px 15px;">
      <div class="kpi-grid" style="margin-top:0;">
        <div class="kpi-box"><div class="kpi-label">主表有效测试行</div><div class="kpi-val">${total} 项</div><div class="kpi-sub">硬件 34 · 固件 31 · 软件 19</div></div>
        <div class="kpi-box"><div class="kpi-label">已通过 (P)</div><div class="kpi-val" style="color:var(--accent-emerald)">${pCnt} 项</div><div class="kpi-sub">全部集中在固件 Row 39–69</div></div>
        <div class="kpi-box"><div class="kpi-label">待修复失败 (F)</div><div class="kpi-val" style="color:var(--accent-rose)">${fCnt} 项</div><div class="kpi-sub">含 Scan、C区防夹、尾随与翻越</div></div>
        <div class="kpi-box"><div class="kpi-label">NA / 空白未记录</div><div class="kpi-val">${naCnt} / ${bCnt}</div><div class="kpi-sub">硬件 34 项与软件 19 项待填</div></div>
        <div class="kpi-box"><div class="kpi-label">Demo scenarios</div><div class="kpi-val">${PROTO_DEMO_ROWS.length} 行</div><div class="kpi-sub">Row 2–4 为 P · Row 5–7 待更新</div></div>
      </div>
    </div>

    <div class="section-head" id="overview-map">
      <h2><span>A / B / C 三区双门渠道与外设交互图</span> <span class="section-tag">还原原表附图</span></h2>
    </div>
    <div class="card">
      <div class="diagram-grid">
        <div>
          <div class="svg-box">
            <svg viewBox="0 0 820 265" xmlns="http://www.w3.org/2000/svg" font-family="'PingFang SC','Microsoft YaHei UI',sans-serif">
              <rect x="6" y="10" width="808" height="176" rx="10" fill="#0f4c6e"/>
              <text x="24" y="50" font-size="11.5" font-weight="800" fill="#e2e8f0" writing-mode="tb">ENTRANCE</text>
              <text x="794" y="60" font-size="11.5" font-weight="800" fill="#e2e8f0" writing-mode="tb">CASINO</text>

              <!-- Upper & Lower Pedestal -->
              <rect x="52" y="20" width="710" height="32" rx="4" fill="#d8eef8" stroke="#64748b"/>
              <rect x="52" y="144" width="710" height="32" rx="4" fill="#d8eef8" stroke="#64748b"/>

              <!-- Status indicators -->
              <rect x="46" y="146" width="5" height="28" fill="#10b981" stroke="#0f172a"/>
              <rect x="763" y="22" width="5" height="28" fill="#ef4444" stroke="#0f172a"/>

              <!-- Sensor strips & LiDAR -->
              <rect x="115" y="49" width="145" height="5" fill="#dc2626"/>
              <rect x="115" y="142" width="145" height="5" fill="#dc2626"/>
              <rect x="545" y="49" width="145" height="5" fill="#dc2626"/>
              <rect x="545" y="142" width="145" height="5" fill="#dc2626"/>

              <!-- Flap 1 -->
              <g class="svg-hot ${protoState.hotspot === "flap1" ? "selected" : ""}" onclick="selectProtoHotspot('flap1')">
                <rect x="178" y="54" width="20" height="88" rx="3" fill="#f3d5ea" stroke="#1e293b" stroke-width="1.6"/>
                <text x="188" y="103" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">1</text>
                <text x="188" y="206" text-anchor="middle" font-size="11" font-weight="700" fill="#be185d">Flap 1</text>
              </g>

              <!-- Flap 2 -->
              <g class="svg-hot ${protoState.hotspot === "flap2" ? "selected" : ""}" onclick="selectProtoHotspot('flap2')">
                <rect x="608" y="54" width="20" height="88" rx="3" fill="#fde3d2" stroke="#1e293b" stroke-width="1.6"/>
                <text x="618" y="103" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">2</text>
                <text x="618" y="206" text-anchor="middle" font-size="11" font-weight="700" fill="#c2410c">Flap 2</text>
              </g>

              <!-- Zone A -->
              <g class="svg-hot ${protoState.hotspot === "zoneA" ? "selected" : ""}" onclick="selectProtoHotspot('zoneA')">
                <circle cx="126" cy="96" r="22" fill="#ea6c28" stroke="#0f172a" stroke-width="1.6"/>
                <text x="126" y="101" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">A</text>
                <text x="126" y="206" text-anchor="middle" font-size="11" font-weight="700" fill="#0369a1">Scan zone</text>
              </g>

              <!-- Zone B -->
              <g class="svg-hot ${protoState.hotspot === "zoneB" ? "selected" : ""}" onclick="selectProtoHotspot('zoneB')">
                <circle cx="408" cy="96" r="22" fill="#ea6c28" stroke="#0f172a" stroke-width="1.6"/>
                <text x="408" y="101" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">B</text>
                <text x="408" y="206" text-anchor="middle" font-size="11" font-weight="700" fill="#0369a1">Mantrap 隔离区</text>
              </g>

              <!-- Zone C -->
              <g class="svg-hot ${protoState.hotspot === "zoneC" ? "selected" : ""}" onclick="selectProtoHotspot('zoneC')">
                <circle cx="690" cy="96" r="22" fill="#ea6c28" stroke="#0f172a" stroke-width="1.6"/>
                <text x="690" y="101" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">C</text>
                <text x="690" y="206" text-anchor="middle" font-size="11" font-weight="700" fill="#0369a1">Exit zone</text>
              </g>

              <!-- Devices -->
              <g class="svg-hot ${protoState.hotspot === "periph" ? "selected" : ""}" onclick="selectProtoHotspot('periph')">
                <rect x="64" y="149" width="38" height="22" rx="2" fill="#ccebd0" stroke="#1e293b"/>
                <rect x="108" y="149" width="38" height="22" rx="2" fill="#4ade80" stroke="#1e293b"/>
                <rect x="152" y="149" width="24" height="22" rx="2" fill="#14532d" stroke="#1e293b"/>
                <rect x="386" y="149" width="6" height="22" fill="#0369a1"/>
                <rect x="396" y="149" width="6" height="22" fill="#0369a1"/>
                <rect x="406" y="149" width="6" height="22" fill="#0369a1"/>
                <rect x="416" y="149" width="6" height="22" fill="#0369a1"/>
                <rect x="556" y="148" width="42" height="24" rx="2" fill="#fde047" stroke="#1e293b"/>
                <text x="410" y="232" text-anchor="middle" font-size="11" fill="#475569">底座外设：CR5400(浅绿) · KR9000(亮绿) · 2D(深绿) · 4 LEDs(蓝) · Sense Keeper(黄) · 传感条/LiDAR(红线)</text>
              </g>
            </svg>
          </div>
          <div class="spot-pills">
            ${Object.entries(PROTO_HOTSPOTS).map(([k, v]) => `
              <button type="button" class="chip-btn ${protoState.hotspot === k ? "active" : ""}" onclick="selectProtoHotspot('${k}')">${esc(v.name.split(" · ")[0])}</button>
            `).join("")}
          </div>
        </div>
        <div class="spot-detail">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
            <strong style="font-size:14.5px;color:var(--accent-blue)">${esc(hs.name)}</strong>
            <span class="badge b-blue">${esc(hs.badge)}</span>
          </div>
          <p style="font-size:13px;color:var(--text-secondary);margin:0 0 8px">${esc(hs.desc)}</p>
          <div style="font-size:12px;margin-bottom:6px"><strong>关联行号：</strong><span class="mono">${esc(hs.rows)}</span></div>
          <div class="callout callout-warn" style="margin:8px 0 10px;font-size:12.5px">
            <strong>原型测试风险点：</strong>${esc(hs.risk)}
          </div>
          <button type="button" class="btn-icon" onclick="filterProtoCases('ALL','ALL','${esc(hs.filterKey)}')">🔎 在主表中筛选相关用例 ↗</button>
        </div>
      </div>
    </div>

    <div class="section-head" id="overview-modes">
      <h2><span>三种进场业务模式对照</span> <span class="section-tag">Row 39–41</span></h2>
    </div>
    <div class="grid-3">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <strong>1. Cardless mode</strong>${resultBadge("P")}
        </div>
        <p style="font-size:12.5px;color:var(--text-secondary);margin:0">
          <strong>主表 Row 39：</strong>无需先刷卡。进 A 区感应自动开 Flap 1 → 进 B 区关 Flap 1 → 刷 FR 人脸通过绿灯开 Flap 2 → 进 C 区离开关门。
        </p>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <strong>2. Scan mode</strong>${resultBadge("F")}
        </div>
        <p style="font-size:12.5px;color:var(--text-secondary);margin:0">
          <strong>主表 Row 40：</strong>在 A 区刷证/二维码且 ECS 预校验成功才开 Flap 1 → 进 B 区关门 → 刷 FR 通过开 Flap 2。当前失败点：Normal 模式刷卡区触发了报警事件。
        </p>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <strong>3. Non-FR mode</strong>${resultBadge("NA")}
        </div>
        <p style="font-size:12.5px;color:var(--text-secondary);margin:0">
          <strong>主表 Row 41：</strong>在 A 区完成预校验开 Flap 1 → 进入 B 区后不需人脸识别，关 Flap 1 后直接开 Flap 2 放行。目前全系列均标 <code>NA</code> 待工厂固件更新。
        </p>
      </div>
    </div>
    ${seqCardless}
  `;
  annotateGlossaryTerms(el);
}

function getFilteredProtoCases() {
  const q = protoState.searchQuery.trim().toLowerCase();
  return PROTO_MAIN_ROWS.filter(r => {
    if (protoState.catFilter !== "ALL" && r.mainCat !== protoState.catFilter) return false;
    if (protoState.resFilter !== "ALL") {
      if (protoState.resFilter === "BLANK" && r.result !== "") return false;
      if (protoState.resFilter !== "BLANK" && r.result !== protoState.resFilter) return false;
    }
    if (protoState.extraFilter === "EVIDENCE" && !r.evidence) return false;
    if (protoState.extraFilter === "TAILGATE" && !r.modes.includes("Tailgating/Intrusion")) return false;
    if (protoState.extraFilter === "MODES" && !r.modes.some(m => ["Cardless", "Scan", "Non-FR"].includes(m))) return false;
    if (q) {
      const hay = `row ${r.row} 第${r.row}行 s/no ${r.sno} ${r.mainCat} ${r.subCat} ${r.desc} ${r.steps} ${r.expect} ${r.remarks} ${r.evidence} ${r.result}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function toggleProtoCaseRow(rowNum) {
  if (protoState.openRows.has(rowNum)) protoState.openRows.delete(rowNum);
  else protoState.openRows.add(rowNum);
  protoState.jumpRow = null;
  renderProtoCases();
}

function setAllProtoCasesOpen(open) {
  const rows = getFilteredProtoCases();
  if (open) rows.forEach(r => protoState.openRows.add(r.row));
  else protoState.openRows.clear();
  renderProtoCases();
}

function renderProtoCases() {
  const el = document.getElementById("proto-sub-cases");
  const filtered = getFilteredProtoCases();
  const catChips = [
    ["ALL", `全部 (${PROTO_MAIN_ROWS.length})`],
    ["Pedestal Hardware", "硬件 (34)"],
    ["Pedestal firmware", "固件 (31)"],
    ["Pedestal Software", "软件及验收 (19)"]
  ];
  const resChips = [
    ["ALL", "全部状态"],
    ["P", "P 通过 (12)"],
    ["F", "F 失败 (11)"],
    ["NA", "NA (8)"],
    ["BLANK", "未记录 (53)"]
  ];
  const extraChips = [
    ["ALL", "不限专项"],
    ["EVIDENCE", "含中文批注 (6)"],
    ["TAILGATE", "尾随与翻越 (9)"],
    ["MODES", "三种进场/冲突模式"]
  ];

  el.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <h2><span>Prototype Test Case v3 主表全量用例</span> <span class="section-tag">Row 5–88 · 命中 ${filtered.length} / ${PROTO_MAIN_ROWS.length}</span></h2>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="btn-icon" onclick="setAllProtoCasesOpen(true)">▼ 展开筛选结果</button>
        <button type="button" class="btn-icon" onclick="setAllProtoCasesOpen(false)">▲ 全部收起</button>
      </div>
    </div>

    <div class="card">
      <div style="display:flex;flex-direction:column;gap:8px">
        <div class="chip-bar"><span style="font-size:11.5px;color:var(--text-muted);font-weight:700;min-width:56px">测试大类</span>
          ${catChips.map(([k, lbl]) => `<button type="button" class="chip-btn ${protoState.catFilter === k ? "active" : ""}" onclick="protoState.catFilter='${k}';renderProtoCases()">${esc(lbl)}</button>`).join("")}
        </div>
        <div class="chip-bar"><span style="font-size:11.5px;color:var(--text-muted);font-weight:700;min-width:56px">实测结果</span>
          ${resChips.map(([k, lbl]) => `<button type="button" class="chip-btn ${protoState.resFilter === k ? "active" : ""}" onclick="protoState.resFilter='${k}';renderProtoCases()">${esc(lbl)}</button>`).join("")}
        </div>
        <div class="chip-bar"><span style="font-size:11.5px;color:var(--text-muted);font-weight:700;min-width:56px">专题快捷</span>
          ${extraChips.map(([k, lbl]) => `<button type="button" class="chip-btn ${protoState.extraFilter === k ? "active" : ""}" onclick="protoState.extraFilter='${k}';renderProtoCases()">${esc(lbl)}</button>`).join("")}
        </div>
      </div>
    </div>

    <div id="casesContainer">
      ${filtered.length ? filtered.map(r => {
        const isOpen = protoState.openRows.has(r.row);
        const jumpCls = protoState.jumpRow === r.row ? "highlight-jump" : "";
        const snoLabel = r.sno ? `S/No ${r.sno}` : "S/No 留空";
        return `
          <div class="cmd-card ${isOpen ? "open" : ""} ${jumpCls}" id="main-row-${r.row}">
            <div class="cmd-header" onclick="toggleProtoCaseRow(${r.row})">
              <div class="cmd-title-left">
                <span class="cmd-sec">Row ${r.row}</span>
                <span class="cmd-name">${esc(snoLabel)}</span>
                <span class="badge b-blue">${esc(r.subCat)}</span>
                <span class="cmd-cn">${esc(r.desc)}</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
                ${r.evidence ? `<span class="badge b-amber">中文批注</span>` : ""}
                ${resultBadge(r.result)}
                <span style="font-size:11px;color:var(--text-muted)">${isOpen ? "▲" : "▼"}</span>
              </div>
            </div>
            <div class="cmd-body">
              <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:4px">
                工作表：<code>Prototype Test Case v3</code> 第 <code>${r.row}</code> 行 · 原始 B 列类别：<code>${esc(r.rawMain || "(空 · 沿用上行 Pedestal firmware)")}</code>
              </div>
              ${r.evidence ? `<div class="callout callout-danger" style="margin:6px 0"><strong>Evidence / Picture 中文批注：</strong>${esc(r.evidence)}</div>` : ""}
              <div class="detail-grid">
                <div class="detail-box"><div class="detail-box-title">Steps（测试步骤）</div>${esc(r.steps || "（原表未填写）")}</div>
                <div class="detail-box"><div class="detail-box-title">What to expect（预期结果）</div>${esc(r.expect || "（原表未填写）")}</div>
                <div class="detail-box"><div class="detail-box-title">Remarks (If any)</div>${esc(r.remarks || "（原表无备注）")}</div>
              </div>
            </div>
          </div>`;
      }).join("") : `<div class="card" style="text-align:center;color:var(--text-muted);padding:32px">当前筛选条件未命中任何用例，请重置搜索或切换条件。</div>`}
    </div>
  `;
  annotateGlossaryTerms(el);
}

function renderProtoGaps() {
  const el = document.getElementById("proto-sub-gaps");
  const failRows = PROTO_MAIN_ROWS.filter(r => r.result === "F");
  el.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <h2><span>主表 11 项失败用例与工程根因</span> <span class="section-tag">Prototype Test Case v3 · Result = F</span></h2>
    </div>

    <div class="grid-3">
      <div class="card">
        <h3 style="margin-top:0;color:var(--accent-rose)">1. A 区 Scan 触发误报警（2 项）</h3>
        <p style="font-size:12.5px;color:var(--text-secondary)">Normal/Scan 模式下在 A 扫描区刷卡即触发多余蜂鸣和 LED 亮起，I 列批注要求重新配置报警事件编号。</p>
        <div class="chip-bar">
          <button type="button" class="chip-btn" onclick="jumpToProtoRow(40)">Row 40 (S/No 36)</button>
          <button type="button" class="chip-btn" onclick="jumpToProtoRow(43)">Row 43 (S/No 39)</button>
        </div>
      </div>
      <div class="card">
        <h3 style="margin-top:0;color:var(--accent-rose)">2. C 区冲突 / LiDAR 阻塞关门（5 项）</h3>
        <p style="font-size:12.5px;color:var(--text-secondary)">第二道门打开后 C 区闯入需报警并强关 Flap 2，或 C 区有人占用时 Flap 1 应锁闭；实测因 LiDAR 安全区联锁导致门关不上或误开。</p>
        <div class="chip-bar">
          <button type="button" class="chip-btn" onclick="jumpToProtoRow(46)">Row 46</button>
          <button type="button" class="chip-btn" onclick="jumpToProtoRow(48)">Row 48</button>
          <button type="button" class="chip-btn" onclick="jumpToProtoRow(49)">Row 49</button>
          <button type="button" class="chip-btn" onclick="jumpToProtoRow(59)">Row 59</button>
          <button type="button" class="chip-btn" onclick="jumpToProtoRow(68)">Row 68</button>
        </div>
      </div>
      <div class="card">
        <h3 style="margin-top:0;color:var(--accent-rose)">3. 尾随与翻越告警复位缺陷（4 项）</h3>
        <p style="font-size:12.5px;color:var(--text-secondary)">尾随测试（Row 62）与翻越跳闸（Row 65–67）中，存在 B 区清空警报立刻熄灭而未等 ECS 复位、及 Flap 2 期间翻入不闭门。</p>
        <div class="chip-bar">
          <button type="button" class="chip-btn" onclick="jumpToProtoRow(62)">Row 62</button>
          <button type="button" class="chip-btn" onclick="jumpToProtoRow(65)">Row 65</button>
          <button type="button" class="chip-btn" onclick="jumpToProtoRow(66)">Row 66</button>
          <button type="button" class="chip-btn" onclick="jumpToProtoRow(67)">Row 67</button>
        </div>
      </div>
    </div>

    <div class="card">
      <h3 style="margin-top:0">11 条失败记录明细一览</h3>
      <div class="tbl-wrap"><table>
        <thead><tr><th>行号 / 编号</th><th>描述</th><th>失败现象 / Remarks &amp; 中文批注</th><th>查看</th></tr></thead>
        <tbody>
          ${failRows.map(r => `
            <tr>
              <td class="mono" style="white-space:nowrap">Row ${r.row}<br>${esc(r.sno ? `S/No ${r.sno}` : "(空)")}</td>
              <td><strong>${esc(r.desc)}</strong></td>
              <td style="font-size:12.5px;color:var(--text-secondary);white-space:pre-wrap">${esc([r.evidence, r.remarks].filter(Boolean).join("\n---\n"))}</td>
              <td><button type="button" class="btn-icon" onclick="jumpToProtoRow(${r.row})">跳至 Row ${r.row}</button></td>
            </tr>
          `).join("")}
        </tbody>
      </table></div>
    </div>

    <div class="section-head" id="gaps-demo">
      <h2><span>Demo scenarios 工作表（Row 2–7）与主表差异</span> <span class="section-tag">演示验收核对口径</span></h2>
    </div>
    <div class="callout callout-warn">
      <strong>交叉引用关键原则：</strong><code>Demo scenarios</code> 第 3 行的尾随用例记为 <code>P</code>（备注给出了关门再重开方案），而主表 <code>Prototype Test Case v3</code> 第 62 行仍记为 <code>F</code>；此外演示表 Row 2、4 的 FR 放行使用 <strong>Manual trigger（人工触发）</strong>，Wiegand 留待后续 <strong>ECS integration SIT</strong>。
    </div>
    <div class="card">
      <div class="tbl-wrap"><table>
        <thead><tr><th>工作表行号</th><th>分类</th><th>场景 / 需求描述</th><th>预期 / 备注详情</th><th>结果</th></tr></thead>
        <tbody>
          ${PROTO_DEMO_ROWS.map(d => `
            <tr>
              <td class="mono" style="white-space:nowrap">Demo Row ${d.row}<br>S/No ${esc(d.sno)}</td>
              <td><span class="badge b-blue">${esc(d.mainCat)}</span></td>
              <td><strong>${esc(d.desc)}</strong>${d.steps ? `<div style="font-size:12px;color:var(--text-muted);margin-top:5px;white-space:pre-wrap">${esc(d.steps)}</div>` : ""}</td>
              <td style="font-size:12.5px;color:var(--text-secondary);white-space:pre-wrap">${esc([d.expect ? `Expected:\n${d.expect}` : "", d.remarks ? `Remarks:\n${d.remarks}` : ""].filter(Boolean).join("\n\n"))}</td>
              <td>${resultBadge(d.result)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table></div>
    </div>

    <div class="section-head" id="gaps-log-12-8">
      <h2><span>2026-12-08 现场测试日志补充（firmware 回退 1127）</span> <span class="section-tag">note2026log_12_8.txt</span></h2>
    </div>
    <div class="callout callout-info">
      <strong>12-08 现场状态基线：</strong>双向通道拿掉雷达罩后雷达计数恢复正常；firmware 版本已回退至 <code>1127</code> 版本。以下 2 项遗留问题均待后续更新 firmware 修复（物理机理与多图对照见 <a href="javascript:void(0)" onclick="switchView('overview')">产品类型与硬件笔记 · 04 RWS 双门原型页 ↗</a>）。
    </div>
    <div class="grid-2">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
          <strong style="color:var(--accent-rose);font-size:14px">遗留 1：Cardless 离开向 Flap 1 急停困人</strong>
          <span class="badge b-rose">高风险阻塞</span>
        </div>
        <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.6">
          <p style="margin:0 0 6px"><strong>原因分析：</strong>测试离开方向入口区域靠墙，雷达感应区太小，正常感应开门后易在门摆运动期间跨入防夹区，触发急停和警报；行人在核验区因警报事件无法响应 IPC 开门指令，造成人员被困。</p>
          <p style="margin:0 0 6px"><strong>临时办法：</strong>① 通过物理面板开门放行；② IPC 或 CP 解除警报、取消对开门指令的阻塞后再放行。</p>
          <p style="margin:0"><strong>根治方向：</strong>更新 firmware，优化安全区占用警报逻辑。</p>
        </div>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
          <strong style="color:var(--accent-amber);font-size:14px">遗留 2：Flap 2 离开触发离开区反闯警报</strong>
          <span class="badge b-amber">需加延时</span>
        </div>
        <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.6">
          <p style="margin:0 0 6px"><strong>原因分析：</strong>按 RWS 需求离开区被占用时需触发警报；正常通行通过第二道门进入离开区且关门完成时，仍被判定为离开区占用事件并引起反闯警报；行人彻底离开该区后报警解除。</p>
          <p style="margin:0"><strong>根治方向：</strong>更新 firmware，增加正常通行通过离开区时的延时检测窗口。</p>
        </div>
      </div>
    </div>
    <details class="card" style="margin-top:12px">
      <summary style="cursor:pointer;font-weight:700;font-size:13px">查看 note2026log_12_8.txt 完整原文记录</summary>
      <pre style="margin:10px 0 0;white-space:pre-wrap;font-size:12.5px;line-height:1.6;color:var(--text-secondary);font-family:inherit">${esc(LOG_12_8_RAW)}</pre>
    </details>
  `;
  annotateGlossaryTerms(el);
}

function renderProtoCompare() {
  const el = document.getElementById("proto-sub-compare");
  el.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <h2><span>当前仓库实验 vs 双门原型验收表差异</span> <span class="section-tag">测试边界澄清</span></h2>
    </div>
    <div class="card">
      <p style="font-size:13.5px;color:var(--text-secondary);margin-top:0">
        当前工作区中的 <a href="./eGate业务与技术资料库笔记.html">eGate 协议实验</a>（包含 <code>exp_v1.0</code> 单门联调与 <code>模拟仿真/index.html</code>）与本 Excel 原型测试表处于不同抽象层与物理通道架构，评估测试覆盖时不可混同：
      </p>
      <div class="tbl-wrap"><table>
        <thead><tr><th>对比维度</th><th>Prototype 双门原型表（本笔记）</th><th>exp_v1.0 单门电子票实验</th><th>3D 闸机仿真前端（双门模式）</th></tr></thead>
        <tbody>
          <tr><td><strong>物理通道</strong></td><td>双门三区（A Scan → Flap 1 → B Mantrap → Flap 2 → C Exit）</td><td>单门单一通道（<code>Door 1</code> + 前中后安全光幕）</td><td>支持单门与 AB 双门两种 3D 模型切换</td></tr>
          <tr><td><strong>识别硬件与接口</strong></td><td>CR5400 / KR9000 / 2D / Sense Keeper FR + Wiegand + ECS</td><td>仅软件扫码（<code>EVENT_QR_CODE</code>）+ HTTP V3.2 核销</td><td>支持护照/身份证/人脸/二维码虚拟报文触发</td></tr>
          <tr><td><strong>多模式流程</strong></td><td>区分 Cardless（自动开 1 门）、Scan（预校开 1 门）、Non-FR（免刷脸顺序过）</td><td>专注正向扫码预查/核销与安全区防夹/逗留/折返</td><td>模拟 AB 双门互锁与手动 3D 小人行走演练</td></tr>
          <tr><td><strong>典型安全焦点</strong></td><td>B 区单人反尾随、C 区逆行联锁 Flap 2、LiDAR 50cm 半径及 ECS 告警复位</td><td>安全光幕占用拒绝关门（409）、超时保护与 PrioTicket 异常状态（TOO_EARLY 等）</td><td>安全区占位、门扇防碰撞、尾随/闯入 TCP 上报</td></tr>
        </tbody>
      </table></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">
        <a class="btn-icon" href="./eGate业务与技术资料库笔记.html">📘 查看 eGate TCP 协议与仿真笔记 ↗</a>
        <a class="btn-icon" href="./PrioTicket_Supplier_API_V3.2_笔记.html">🎫 查看 PrioTicket Supplier V3.2 笔记 ↗</a>
      </div>
    </div>
  `;
  annotateGlossaryTerms(el);
}



function switchMantrapSub(sub) {
  if (state.view !== "mantrap") {
    state.view = "mantrap";
    document.querySelectorAll(".view-tab").forEach(b => b.classList.toggle("active", b.dataset.view === "mantrap"));
    document.querySelectorAll(".view-panel").forEach(p => p.classList.toggle("active", p.id === "view-mantrap"));
    renderMantrapPage();
  }
  protoState.sub = sub;
  document.querySelectorAll(".proto-subtab").forEach(b => b.classList.toggle("active", b.dataset.sub === sub));
  document.querySelectorAll(".proto-subpanel").forEach(p => p.classList.toggle("active", p.id === "proto-sub-" + sub));
  renderSidebar();
  if (sub === "overview") renderProtoOverview();
  if (sub === "cases") renderProtoCases();
  if (sub === "gaps") renderProtoGaps();
  if (sub === "compare") renderProtoCompare();
  applySearchHighlight();
}

function protoJumpAnchor(sub, id) {
  switchMantrapSub(sub);
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }));
}

function filterProtoCases(cat, res, searchText) {
  protoState.catFilter = cat;
  protoState.resFilter = res;
  protoState.extraFilter = "ALL";
  if (typeof searchText === "string") {
    protoState.searchQuery = searchText;
    const inp = document.getElementById("globalSearch");
    if (inp) inp.value = searchText;
    document.getElementById("searchClear")?.classList.toggle("visible", !!searchText);
  }
  switchMantrapSub("cases");
}

function jumpToProtoRow(rowNum) {
  protoState.catFilter = "ALL";
  protoState.resFilter = "ALL";
  protoState.extraFilter = "ALL";
  protoState.searchQuery = "";
  const inp = document.getElementById("globalSearch");
  if (inp) inp.value = "";
  document.getElementById("searchClear")?.classList.remove("visible");
  protoState.openRows.add(rowNum);
  protoState.jumpRow = rowNum;
  switchMantrapSub("cases");
  requestAnimationFrame(() => {
    const el = document.getElementById(`main-row-${rowNum}`);
    if (el) el.scrollIntoView({ behavior: "auto", block: "center" });
  });
}
/* === End Merged Prototype Module === */


function applySearchHighlight() {
  const q = state.query.trim().toLowerCase();
  const activePanel = document.querySelector(".view-panel.active");
  if (!activePanel) return;
  activePanel.querySelectorAll("tbody tr").forEach(tr => {
    tr.classList.toggle("row-hit", Boolean(q) && tr.textContent.toLowerCase().includes(q));
  });
}

function init() {
  initGlossarySystem(GLOSSARY_TERMS, ["可靠性指标", "电气接口", "机械防闯", "双门架构", "现场固件", "现场处置", "通道结构", "识别外设", "接口与联调", "传感安全", "通行模式", "安全防控", "项目场景"]);
  renderSidebar();
  renderOverview();
  document.querySelectorAll(".view-tab").forEach(b => b.addEventListener("click", () => switchView(b.dataset.view)));
  const inp = document.getElementById("globalSearch"), clr = document.getElementById("searchClear");
  inp?.addEventListener("input", e => { state.query = e.target.value; protoState.searchQuery = e.target.value; clr?.classList.toggle("visible", !!state.query); if (state.view === "mantrap" && protoState.sub === "cases") renderProtoCases(); else applySearchHighlight(); });
  clr?.addEventListener("click", () => { if (inp) inp.value = ""; state.query = ""; protoState.searchQuery = ""; clr.classList.remove("visible"); if (state.view === "mantrap" && protoState.sub === "cases") renderProtoCases(); else applySearchHighlight(); });
  document.getElementById("themeToggle")?.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    document.getElementById("themeToggle").textContent = next === "dark" ? "☀ 浅色" : "🌙 主题";
  });
  const toggleSidebar = () => {
    if (window.innerWidth <= 980) document.getElementById("sidebar").classList.toggle("open");
    else { const c = document.body.classList.toggle("sidebar-collapsed"); document.getElementById("mobileMenuBtn").textContent = c ? "☰ 展开目录" : "☰ 收起目录"; }
  };
  document.getElementById("mobileMenuBtn")?.addEventListener("click", toggleSidebar);
  document.getElementById("sidebarInnerCloseBtn")?.addEventListener("click", toggleSidebar);
}
init();

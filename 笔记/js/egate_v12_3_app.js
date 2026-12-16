const PDF_CMD_ORDER = [
  "OPEN_DOOR", "QUERY_DOOR_STATUS", "SET_LED_STATUS", "QUERY_PASS_MODEL", "SET_PASS_MODEL",
  "EVENT_ENTER", "EVENT_EXIT", "EVENT_MANTRAP", "EVENT_BREAK_IN", "EVENT_CLEAN",
  "EVENT_SAFETY_ZONE_OCCUPIED", "EVENT_SAFETY_ZONE_CLEARED",
  "EVENT_AREA_OCCUPIED", "PLAY_BUZZER", "START_FR", "CLEAR_ALARM", "HEART_BEAT", "SET_PASS_DIRECT",
  "EVENT_ID_CARD", "EVENT_PASSPORT", "EVENT_FINGERPRINT", "EVENT_IRIS",
  "EVENT_FACE_VERIFY", "EVENT_FACE_RECOGNITION", "EVENT_FACE_CAPTURE", "EVENT_QR_CODE",
  "EVENT_AREA_PERSON_COUNT"
];

const CMD_MAP = Object.fromEntries(COMMANDS_DATA.map(c => [c.id, c]));

const PRIO_V32_URL = "./PrioTicket_Supplier_API_V3.2_笔记.html";

const state = {
  activeView: "prereq",
  gateLayout: "dual",
  prereqSeqIdx: 0,
  overviewPage: 0,
  overviewShowAll: false,
  protoFilter: "ALL",
  searchQuery: "",
  pdfPage: 1,
  pdfShowAll: false,
  filePage: 0,
  fileShowAll: false,
  protoPage: 0,
  protoShowAll: false,
  openCmdId: null,
  glossaryOpen: false,
  glossaryCat: "ALL",
  glossaryQuery: ""
};

/* ---------- 工具函数 ---------- */
function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function dirBadge(dir) {
  if (dir.includes("↔")) return `<span class="badge b-blue">${esc(dir)}</span>`;
  if (dir.startsWith("IPC")) return `<span class="badge b-green">${esc(dir)}</span>`;
  return `<span class="badge b-amber">${esc(dir)}</span>`;
}

function reqBadge(req) {
  if (req === "Yes") return `<span class="badge b-blue">必填 Yes</span>`;
  if (req === "No") return `<span class="badge b-slate">可选 No</span>`;
  return `<span class="badge b-rose">${esc(req)}</span>`;
}

function demoBadge(st) {
  if (st.startsWith("已实现")) return `<span class="badge b-green">Demo: ${esc(st)}</span>`;
  if (st === "未实现" || st === "未处理" || st === "已注释") return `<span class="badge b-slate">Demo: ${esc(st)}</span>`;
  return `<span class="badge b-amber">Demo: ${esc(st)}</span>`;
}

function renderCodeBox(code) {
  return `<div class="code-box"><button class="copy-btn" type="button" onclick="copyCode(this)">复制</button><pre style="margin:0">${esc(code)}</pre></div>`;
}

function copyCode(btn) {
  const pre = btn.nextElementSibling;
  navigator.clipboard?.writeText(pre.textContent).then(() => {
    const old = btn.textContent;
    btn.textContent = "已复制 ✓";
    setTimeout(() => btn.textContent = old, 1400);
  });
}

function renderFieldsTable(fields) {
  if (!fields || !fields.length) {
    return `<div class="callout callout-info">该指令没有 <code>data</code> 参数（或 <code>data</code> 为空对象 <code>{}</code>）。</div>`;
  }
  return `
    <div class="tbl-wrap">
      <table>
        <thead><tr><th>字段名</th><th>类型</th><th>必填</th><th>说明</th></tr></thead>
        <tbody>
          ${fields.map(f => `
            <tr>
              <td><code class="mono" style="font-weight:700">${esc(f.name)}</code></td>
              <td><span class="badge b-slate">${esc(f.type)}</span></td>
              <td>${esc(f.req)}</td>
              <td>${esc(f.desc)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderExtraTable(cmd) {
  if (!cmd.extraRows) return "";
  return `
    <div class="cmd-sub-title">${esc(cmd.extraTableTitle)}</div>
    <div class="tbl-wrap">
      <table>
        <thead><tr>${cmd.extraHeaders.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead>
        <tbody>
          ${cmd.extraRows.map(r => `<tr>${r.map((cell, idx) => `<td class="${idx === 0 ? "mono" : ""}">${esc(cell)}</td>`).join("")}</tr>`).join("")}
        </tbody>
      </table>
    </div>
  `;
}

/* ---------- 通用矢量 SVG 时序图生成引擎 ---------- */
let _seqUid = 0;
function renderSeqDiagram(spec, compact = false) {
  const uid = ++_seqUid;
  const rawActors = spec.actors || [];
  const actors = rawActors.map(a => typeof a === "string" ? { label: a, href: null } : a);
  const steps = spec.steps || [];
  const n = actors.length;
  const W = n <= 2 ? 780 : n === 3 ? 860 : n === 4 ? 920 : 1000;
  const colX = n <= 2
    ? [175, 605]
    : n === 3
      ? [145, 430, 715]
      : n === 4
        ? [120, 345, 575, 800]
        : [100, 300, 500, 700, 900];

  const actorW = n >= 5 ? 164 : n === 4 ? 174 : 210;
  const actorH = compact ? 28 : 31;
  const topY = 10;
  const startY = topY + actorH + (compact ? 14 : 16);
  const rowH = compact ? 31 : 34;
  const noteH = compact ? 24 : 26;

  let curY = startY;
  const drawnSteps = [];
  for (const s of steps) {
    if (s.note) {
      drawnSteps.push(`
        <rect x="34" y="${curY}" width="${W - 68}" height="22" rx="4" fill="var(--accent-blue-soft)" stroke="var(--accent-blue)" stroke-opacity="0.35"/>
        <text x="${W / 2}" y="${curY + 15}" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--accent-blue)">${esc(s.note)}</text>
      `);
      curY += noteH;
      continue;
    }

    const colorMap = {
      req: "#0284c7",
      res: "#059669",
      evt: "#d97706",
      err: "#e11d48",
      api: "#6366f1"
    };
    const col = colorMap[s.type || "req"] || "#0284c7";
    const dashed = (s.type === "res" || s.type === "err" || s.dashed) ? `stroke-dasharray="5,4"` : "";
    const x1 = colX[s.from];
    const x2 = colX[s.to];
    const markerId = `sq-${uid}-${s.type || "req"}`;

    if (s.from === s.to) {
      const yTop = curY + 6;
      const yBot = curY + 26;
      const loopW = 52;
      const lblW = Math.min(260, Math.max(110, s.label.length * 7.2 + 16));
      const inner = `
        <path d="M ${x1} ${yTop} L ${x1 + loopW} ${yTop} L ${x1 + loopW} ${yBot} L ${x1 + 4} ${yBot}"
              fill="none" stroke="${col}" stroke-width="1.8" ${dashed} marker-end="url(#${markerId})"/>
        <rect x="${x1 + loopW + 8}" y="${yTop + 1}" width="${lblW}" height="20" rx="4" fill="var(--bg-surface)" fill-opacity="0.92" ${s.href ? 'stroke="#6366f1" stroke-dasharray="3,2"' : ""}/>
        <text x="${x1 + loopW + 14}" y="${yTop + 15}" text-anchor="start" font-size="11.5" font-weight="${s.href ? "700" : "600"}" fill="${s.href ? "#4f46e5" : "var(--text-primary)"}">${esc(s.label)}</text>
      `;
      drawnSteps.push(s.href ? `<a href="${esc(s.href)}" style="cursor:pointer"><title>点击查看 PrioTicket Supplier API V3.2 完整笔记</title>${inner}</a>` : inner);
      curY += rowH + 4;
    } else {
      const y = curY + 22;
      const midX = (x1 + x2) / 2;
      const dir = x2 > x1 ? 1 : -1;
      const xEnd = x2 - dir * 5;
      // 估算中英文混排标签宽度
      let estLen = 0;
      for (const ch of s.label) estLen += ch.charCodeAt(0) > 127 ? 12.2 : 7.0;
      const spanDist = Math.abs(x2 - x1);
      const pillW = Math.min(Math.max(spanDist - 12, 160), Math.max(96, estLen + 20));
      const textFill = s.href ? "#4f46e5" : (col === "#e11d48" ? "#e11d48" : "var(--text-primary)");
      const inner = `
        <line x1="${x1}" y1="${y}" x2="${xEnd}" y2="${y}" stroke="${col}" stroke-width="${s.href ? "2.3" : "1.9"}" ${dashed} marker-end="url(#${markerId})"/>
        <rect x="${midX - pillW / 2}" y="${y - 20}" width="${pillW}" height="17" rx="4" fill="${s.href ? "rgba(99,102,241,0.12)" : "var(--bg-surface-alt)"}" fill-opacity="0.96" ${s.href ? 'stroke="#6366f1" stroke-width="1" stroke-dasharray="3,2"' : ""}/>
        <text x="${midX}" y="${y - 7.5}" text-anchor="middle" font-size="11.2" font-weight="${s.href ? "700" : "600"}" fill="${textFill}">${esc(s.label)}</text>
      `;
      drawnSteps.push(s.href ? `<a href="${esc(s.href)}" style="cursor:pointer"><title>点击查看 PrioTicket Supplier API V3.2 完整笔记</title>${inner}</a>` : inner);
      curY += rowH;
    }
  }

  const botY = curY + 8;
  const totalH = botY + actorH + 12;

  const lifelines = actors.map((act, i) => {
    const cx = colX[i];
    const ax = cx - actorW / 2;
    const strokeCol = act.href ? "#6366f1" : "var(--border-strong)";
    const fillCol = act.href ? "rgba(99,102,241,0.10)" : "var(--bg-surface)";
    const labelCol = act.href ? "#4f46e5" : "var(--text-primary)";
    const topBox = `
      <rect x="${ax}" y="${topY}" width="${actorW}" height="${actorH}" rx="6" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${act.href ? "1.8" : "1.4"}"/>
      <text x="${cx}" y="${topY + actorH / 2 + 4.5}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${labelCol}">${esc(act.label)}</text>
    `;
    const botBox = `
      <rect x="${ax}" y="${botY}" width="${actorW}" height="${actorH}" rx="6" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${act.href ? "1.8" : "1.4"}"/>
      <text x="${cx}" y="${botY + actorH / 2 + 4.5}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${labelCol}">${esc(act.label)}</text>
    `;
    const wrapHref = box => act.href ? `<a href="${esc(act.href)}" style="cursor:pointer"><title>点击跳转到 ${esc(act.label)}</title>${box}</a>` : box;
    return `
      <line x1="${cx}" y1="${topY + actorH}" x2="${cx}" y2="${botY}" stroke="${act.href ? "#6366f1" : "var(--border-strong)"}" stroke-width="1.3" stroke-dasharray="4,4"/>
      ${wrapHref(topBox)}
      ${wrapHref(botBox)}
    `;
  }).join("");

  const svg = `
    <svg viewBox="0 0 ${W} ${totalH}" style="width:100%;height:auto;min-width:460px;display:block">
      <defs>
        ${[["req","#0284c7"],["res","#059669"],["evt","#d97706"],["err","#e11d48"],["api","#6366f1"]].map(([t,c]) => `
          <marker id="sq-${uid}-${t}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="${c}" />
          </marker>
        `).join("")}
      </defs>
      ${lifelines}
      ${drawnSteps.join("")}
    </svg>
  `;

  const linkBtnHtml = spec.linkBtn
    ? `<a class="btn-icon" href="${esc(spec.linkBtn.href)}" style="font-size:11.5px;padding:4px 9px">${esc(spec.linkBtn.label)}</a>`
    : "";

  if (compact) {
    return `
      <div class="seq-wrap" style="margin:8px 0 12px">
        ${(spec.title || linkBtnHtml) ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px"><span style="font-size:12px;font-weight:700;color:var(--text-secondary)">${esc(spec.title || "")}</span>${linkBtnHtml}</div>` : ""}
        ${svg}
      </div>
    `;
  }
  return `
    <div class="seq-card">
      <div class="seq-head">
        <div class="seq-title">${esc(spec.title)}</div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          ${spec.subtitle ? `<span class="badge b-blue">${esc(spec.subtitle)}</span>` : ""}
          ${linkBtnHtml}
        </div>
      </div>
      <div class="seq-wrap">${svg}</div>
    </div>
  `;
}

function renderSeqPager(pagerId, specs, headerTitle = "时序图分页切换") {
  const btns = specs.map((sp, i) => `
    <button type="button" class="seq-tab-btn ${i === 0 ? "active" : ""}" data-seq-idx="${i}"
      onclick="selectSeqTab('${pagerId}', ${i})">${esc(sp.shortLabel || sp.title)}</button>
  `).join("");

  const panes = specs.map((sp, i) => `
    <div class="seq-pane ${i === 0 ? "active" : ""}" data-seq-pane="${i}" data-topic="${esc(sp.topicId || "")}">
      ${renderSeqDiagram(sp, true)}
    </div>
  `).join("");

  return `
    <div class="seq-card" id="${pagerId}" data-seq-cur="0" data-seq-total="${specs.length}">
      <div class="seq-pager-bar">
        <div class="seq-title">
          <span>${esc(headerTitle)}</span>
          <span class="badge b-blue" id="${pagerId}-counter">1 / ${specs.length}</span>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <button type="button" class="btn-icon" onclick="stepSeqTab('${pagerId}', -1)">◀ 上一张</button>
          <button type="button" class="btn-icon" onclick="stepSeqTab('${pagerId}', 1)">下一张 ▶</button>
          <button type="button" class="btn-icon" id="toggleAllTopicsBtn" onclick="toggleAllPrereqTopics()">📖 展开全部小节</button>
        </div>
      </div>
      <div class="seq-tab-list">${btns}</div>
      ${panes}
    </div>
  `;
}

function toggleAllPrereqTopics() {
  const view = document.getElementById("view-prereq");
  const btn = document.getElementById("toggleAllTopicsBtn");
  if (!view || !btn) return;
  const allOn = view.classList.toggle("show-all-topics");
  btn.textContent = allOn ? "📖 恢复联动单节" : "📖 展开全部小节";
}

function selectSeqTab(pagerId, idx, scrollInto = false) {
  const box = document.getElementById(pagerId);
  if (!box) return;
  const total = Number(box.dataset.seqTotal || 1);
  const next = ((idx % total) + total) % total;
  if (pagerId === "prereq-seq-pager") state.prereqSeqIdx = next;
  box.dataset.seqCur = String(next);
  const counter = document.getElementById(`${pagerId}-counter`);
  if (counter) counter.textContent = `${next + 1} / ${total}`;
  box.querySelectorAll(".seq-tab-btn").forEach((b, i) => b.classList.toggle("active", i === next));
  let activeTopic = "";
  box.querySelectorAll(".seq-pane").forEach((p, i) => {
    const isHit = i === next;
    p.classList.toggle("active", isHit);
    if (isHit) activeTopic = p.dataset.topic || "";
  });
  if (activeTopic) {
    document.querySelectorAll("#view-prereq .prereq-topic").forEach(t => {
      t.classList.toggle("active", t.id === activeTopic);
    });
  }
  if (scrollInto) box.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function stepSeqTab(pagerId, delta) {
  const box = document.getElementById(pagerId);
  if (!box) return;
  const cur = Number(box.dataset.seqCur || 0);
  selectSeqTab(pagerId, cur + delta);
}

/* ---------- 左侧树形目录渲染 ---------- */
function renderSidebar() {
  const tree = [
    {
      id: "nav-prereq", num: "00", title: "前置知识要领", view: "prereq",
      groups: [
        { label: "入门必读与时序图", items: [
          { text: "0.1 AB双门互锁与三大区域", anchor: "pre-zone", seqIdx: 0, cn: true },
          { text: "0.2 人证核验与外设术语", anchor: "pre-bio", seqIdx: 2, cn: true },
          { text: "0.3 C/S反转·粘包与半包", anchor: "pre-net", seqIdx: 3, cn: true },
          { text: "0.4 LED位掩码计算器", anchor: "pre-led", seqIdx: 5, cn: true },
          { text: "0.5 C# WinForms线程与路线", anchor: "pre-cs", seqIdx: 6, cn: true }
        ]}
      ]
    },
    {
      id: "nav-overview", num: "01", title: "业务全景与架构", view: "overview",
      groups: [
        { label: "核心概览", items: [
          { text: "电子票入园流程", anchor: "sec-ticket-flow", overviewPage: 0, cn: true },
          { text: "电子票入园状态机", anchor: "sec-ticket-states", overviewPage: 1, cn: true },
          { text: "系统定位与物理拓扑", anchor: "sec-topo", overviewPage: 2, cn: true },
          { text: "通用 JSON 数据结构", anchor: "sec-envelope", overviewPage: 3, cn: true },
          { text: "PDF 版本迭代历史", anchor: "sec-history", overviewPage: 4, cn: true }
        ]}
      ]
    },
    {
      id: "nav-files", num: "02", title: "文件作用与源码解析", view: "files",
      groups: [
        { label: "文件目录层级", items: FILE_GROUPS.map((g, gi) => ({ text: g.title, anchor: g.id, filePage: gi, cn: true, sub: g.badge })) },
        { label: "开发运行指南", items: [{ text: "IPCDemo 编译运行方法", anchor: "sec-run-guide", filePage: FILE_GROUPS.length, cn: true }] }
      ]
    },
    {
      id: "nav-protocol", num: "03", title: "协议 v1.2 详细层级树", view: "protocol",
      groups: COMMAND_CATEGORIES.map(cat => ({
        label: cat.title.replace(/^.+?、/, ""),
        items: COMMANDS_DATA.filter(c => c.cat === cat.id).map(c => ({
          text: c.id,
          cmdId: c.id,
          pg: c.pages.length ? `P${c.pages.join("-")}` : "Demo"
        }))
      }))
    },
    {
      id: "nav-pdf", num: "04", title: "PDF 原文 24 页分页", view: "pdfpages",
      groups: [
        { label: "快速页段跳转", items: [
          { text: "P1-P3 · 历史/概述/信封/总表", pdfPage: 1, cn: true },
          { text: "P4-P9 · 门控/LED/通行模式", pdfPage: 4, cn: true },
          { text: "P10-P15 · 安防事件/蜂鸣/FR/心跳", pdfPage: 10, cn: true },
          { text: "P16-P20 · 身份证/护照/指纹/虹膜", pdfPage: 16, cn: true },
          { text: "P21-P24 · 人脸/二维码/区域人数", pdfPage: 21, cn: true }
        ]}
      ]
    },
    {
      id: "nav-diff", num: "05", title: "差异对照与代码隐患", view: "diff",
      groups: [
        { label: "核查清单", items: [
          { text: "三方协议差异矩阵 (9 项)", anchor: "sec-diff-table", cn: true },
          { text: "Demo 源码已知隐患 (4 项)", anchor: "sec-code-bugs", cn: true }
        ]}
      ]
    }
  ];

  const html = tree.map((sec, idx) => `
    <div class="tree-l1 ${idx > 2 ? "collapsed" : ""}" data-nav-view="${sec.view}">
      <button class="tree-l1-btn ${sec.view === state.activeView ? "active" : ""}" onclick="toggleNavGroup(this, '${sec.view}')">
        <span class="tree-l1-left"><span class="tree-num">${sec.num}</span><span>${esc(sec.title)}</span></span>
        <span class="tree-caret">▾</span>
      </button>
      <div class="tree-l2-group">
        ${sec.groups.map(g => `
          <div class="tree-l2-title"><span>${esc(g.label)}</span></div>
          ${g.items.map(it => `
            <button class="tree-l3-link" onclick='navigateTo(${JSON.stringify({ view: sec.view, anchor: it.anchor || null, cmdId: it.cmdId || null, pdfPage: it.pdfPage || null, seqIdx: it.seqIdx ?? null, overviewPage: it.overviewPage ?? null, filePage: it.filePage ?? null })})'>
              <span class="tree-l3-label ${it.cn ? "cn" : ""}">${esc(it.text)}</span>
              ${it.pg ? `<span class="tree-pg">${esc(it.pg)}</span>` : ""}
              ${it.sub ? `<span class="tree-pg">${esc(it.sub)}</span>` : ""}
            </button>
          `).join("")}
        `).join("")}
      </div>
    </div>
  `).join("");

  document.getElementById("sidebarTree").innerHTML = html;
}

function toggleNavGroup(btn, view) {
  const parent = btn.parentElement;
  const wasActive = state.activeView === view;
  switchView(view);
  if (wasActive) parent.classList.toggle("collapsed");
  else parent.classList.remove("collapsed");
}

function navigateTo(opts) {
  switchView(opts.view);
  if (opts.seqIdx !== null && opts.seqIdx !== undefined) {
    selectSeqTab("prereq-seq-pager", opts.seqIdx);
  }
  if (opts.overviewPage !== null && opts.overviewPage !== undefined) {
    selectOverviewPage(opts.overviewPage);
  }
  if (opts.filePage !== null && opts.filePage !== undefined) {
    state.fileShowAll = false;
    state.filePage = opts.filePage;
    renderFiles();
  }
  if (opts.cmdId) {
    const cmdObj = CMD_MAP[opts.cmdId];
    const catIdx = cmdObj ? COMMAND_CATEGORIES.findIndex(cat => cat.id === cmdObj.cat) : -1;
    state.protoShowAll = false;
    state.protoFilter = "ALL";
    state.openCmdId = opts.cmdId;
    if (catIdx >= 0) state.protoPage = catIdx + 1;
    renderProtocol();
  }
  if (opts.pdfPage) {
    state.pdfShowAll = false;
    state.pdfPage = opts.pdfPage;
    renderPdfView();
  }
  setTimeout(() => {
    let target = null;
    if (opts.cmdId) {
      target = document.getElementById("cmd-" + opts.cmdId);
      if (target) target.classList.add("open");
    } else if (opts.anchor) {
      target = document.getElementById(opts.anchor);
    }
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (window.innerWidth <= 980) {
      document.getElementById("sidebar").classList.remove("open");
    }
  }, 50);
}

/* ---------- 视图 0：前置知识要领（含每项核心时序图） ---------- */
function renderPrereq() {
  const el = document.getElementById("view-prereq");
  const q = state.searchQuery.trim().toLowerCase();
  const isSingle = state.gateLayout === "single";

  const seqGatePass = isSingle ? {
    topicId: "pre-zone",
    shortLabel: "图1 · 单门扫码+V3.2核销",
    title: "时序图 1（单门模式）· 门前扫码 → PrioTicket V3.2 核销 → 单门放行复位",
    linkBtn: { label: "🎫 跳转 PrioTicket V3.2 笔记 ↗", href: PRIO_V32_URL },
    actors: [
      "游客 / 读头",
      "单门 EV (33)",
      "上位机 IPC (1)",
      { label: "🎫 PrioTicket V3.2 ↗", href: PRIO_V32_URL }
    ],
    steps: [
      { note: "阶段一：门前扫码 + 云端 PrioTicket V3.2 鉴权核销（★发生在此★）" },
      { from: 2, to: 3, label: "POST /oauth2/token 缓存 Bearer ↗", type: "api", href: PRIO_V32_URL },
      { from: 0, to: 1, label: "门前刷电子票二维码", type: "evt" },
      { from: 1, to: 2, label: "EVENT_QR_CODE (qr_code_content=passcode)", type: "evt" },
      { from: 2, to: 3, label: "POST /v3.2/supplier/redemption ↗", type: "api", href: PRIO_V32_URL },
      { from: 3, to: 2, label: "返回 REDEEMED / TOO_EARLY / ALREADY ↗", type: "res", href: PRIO_V32_URL },
      { note: "阶段二：核销通过放行 1 号门（若拒绝则改亮红灯+报错音）" },
      { from: 2, to: 1, label: "OPEN_DOOR [{door:1, status:1, direct:1}] + LED绿", type: "req" },
      { from: 1, to: 0, label: "开 1 号门，PLAY_BUZZER(voice=3)", type: "res" },
      { note: "阶段三：穿过安全区清空后关门复位" },
      { from: 1, to: 2, label: "EVENT_SAFETY_ZONE_OCCUPIED → CLEARED(door=1)", type: "evt" },
      { from: 1, to: 2, label: "EVENT_COUNT_SYNC {doorId:1, enterTotal}", type: "evt" },
      { from: 2, to: 1, label: "OPEN_DOOR [{door:1, status:0}] 关门复位", type: "req" }
    ]
  } : {
    topicId: "pre-zone",
    shortLabel: "图1 · AB双门+V3.2核销",
    title: "时序图 1（双门模式）· A门前 PrioTicket V3.2 核销 → 核验区 → B门放行",
    linkBtn: { label: "🎫 跳转 PrioTicket V3.2 笔记 ↗", href: PRIO_V32_URL },
    actors: [
      "旅客 / 证件",
      "门体 & 传感器",
      "闸机主控 EV (33)",
      "上位机 IPC (1)",
      { label: "🎫 PrioTicket V3.2 ↗", href: PRIO_V32_URL }
    ],
    steps: [
      { note: "阶段一：A 门前扫码并触发 Supplier API V3.2 云端验票（★发生在此★）" },
      { from: 0, to: 1, label: "刷二维码/护照", type: "evt" },
      { from: 1, to: 2, label: "读取二维码", type: "evt" },
      { from: 2, to: 3, label: "EVENT_QR_CODE / PASSPORT", type: "evt" },
      { from: 3, to: 4, label: "POST /redemption (V3.2) ↗", type: "api", href: PRIO_V32_URL },
      { from: 4, to: 3, label: "REDEEMED / CHARGED ↗", type: "res", href: PRIO_V32_URL },
      { from: 3, to: 2, label: "OPEN_DOOR(door=1, status=1)", type: "req" },
      { from: 2, to: 1, label: "开 Door A + 绿灯", type: "res" },
      { note: "阶段二：通过 A 门安全区进入核验区并关 A 门" },
      { from: 0, to: 1, label: "进入核验区", type: "evt" },
      { from: 2, to: 3, label: "SAFETY_ZONE_OCCUPIED → ENTER → CLEARED(1)", type: "evt" },
      { from: 3, to: 2, label: "OPEN_DOOR(door=1, status=0) 关闭 A 门", type: "req" },
      { note: "阶段三：核验区内生物比对并开启 B 门放行" },
      { from: 2, to: 3, label: "EVENT_FACE_VERIFY / IRIS / FINGERPRINT", type: "evt" },
      { from: 3, to: 2, label: "OPEN_DOOR(door=2, status=1) + BUZZER(3)", type: "req" },
      { from: 0, to: 1, label: "走出 Door B", type: "evt" },
      { from: 2, to: 3, label: "EVENT_EXIT(2) + EVENT_CLEAN + 计数同步", type: "evt" },
      { from: 3, to: 2, label: "OPEN_DOOR(door=2, status=0) 复位", type: "req" }
    ]
  };

  const seqSafetyAlarm = isSingle ? {
    topicId: "pre-zone",
    shortLabel: "图2 · 单门防夹与告警",
    title: "时序图 2（单门模式）· 1 号门安全区防夹阻关 (close_blocked) 与闯入清警",
    subtitle: "单门异常保护",
    actors: ["人员/障碍物", "1号门红外光幕", "单门 EV (33)", "上位机 IPC (1)"],
    steps: [
      { note: "场景 A：安全区占用时下发关门将被防夹保护拦截" },
      { from: 0, to: 1, label: "人员站在 1 号门正中防夹安全区未离开", type: "evt" },
      { from: 2, to: 3, label: "EVENT_SAFETY_ZONE_OCCUPIED {door:1, zone:1}", type: "evt" },
      { from: 3, to: 2, label: "若此时误发 OPEN_DOOR(door=1, status=0)", type: "err" },
      { from: 2, to: 2, label: "门机保持开门（close_blocked）防夹人！", type: "res" },
      { from: 0, to: 1, label: "人员完全离开 1 号门", type: "res" },
      { from: 2, to: 3, label: "EVENT_SAFETY_ZONE_CLEARED {door:1, zone:1}", type: "res" },
      { from: 3, to: 2, label: "安全区清空后再发 OPEN_DOOR(door=1, status=0)", type: "req" },
      { note: "场景 B：无授权强行冲关（EVENT_BREAK_IN）" },
      { from: 2, to: 3, label: "上报 EVENT_BREAK_IN → 下发红灯 + PLAY_BUZZER(8) → CLEAR_ALARM", type: "err" }
    ]
  } : {
    topicId: "pre-zone",
    shortLabel: "图2 · 防夹与尾随告警",
    title: "时序图 2（双门模式）· 安全区防夹保护与尾随 / 翻越告警闭环",
    subtitle: "异常触发与清警",
    actors: ["异常目标", "红外/防夹光幕", "闸机主控 EV (33)", "上位机 IPC (1)"],
    steps: [
      { note: "场景 A：安全区防夹保护（门扇禁止闭合）" },
      { from: 0, to: 1, label: "人员或行李滞留在门扇下方安全区", type: "evt" },
      { from: 1, to: 2, label: "光幕遮挡触发防夹信号", type: "evt" },
      { from: 2, to: 3, label: "EVENT_SAFETY_ZONE_OCCUPIED(door=1, zone=1)", type: "evt" },
      { from: 2, to: 2, label: "保持开门/停止关门动作直至清空", type: "res" },
      { from: 0, to: 1, label: "离开安全区", type: "res" },
      { from: 2, to: 3, label: "EVENT_SAFETY_ZONE_CLEARED(door=1, zone=1)", type: "res" },
      { note: "场景 B：尾随或强行翻越闯入报警" },
      { from: 0, to: 1, label: "双人紧贴尾随 或 翻越闭合门扇", type: "err" },
      { from: 2, to: 3, label: "主动上报 EVENT_MANTRAP 或 EVENT_BREAK_IN", type: "err" },
      { from: 3, to: 2, label: "下发 SET_LED_STATUS(红灯/全亮) + PLAY_BUZZER(voice=6/8)", type: "req" },
      { from: 3, to: 2, label: "人工核查后发送 CLEAR_ALARM(data={}) 解除告警", type: "req" }
    ]
  };

  const seqBioCompare = {
    topicId: "pre-bio",
    shortLabel: "图3 · 1:1与1:N识别",
    title: "时序图 3 · 人脸 1:1 人证核验 vs 1:N 无感识别时序差异",
    subtitle: "fr_mode 策略对比",
    actors: ["旅客 / 证件", "外设采集模块", "闸机主控 EV (33)", "上位机 IPC (1)"],
    steps: [
      { note: "模式 A：1:1 人证合一核验 (fr_mode = 2)" },
      { from: 0, to: 1, label: "读取身份证或护照资料页", type: "evt" },
      { from: 2, to: 3, label: "上报 EVENT_ID_CARD / EVENT_PASSPORT (含 photo_base64)", type: "evt" },
      { from: 0, to: 1, label: "现场面向相机拍活体人脸", type: "evt" },
      { from: 2, to: 3, label: "上报 EVENT_FACE_VERIFY (quality / liveness / similarity_score)", type: "evt" },
      { note: "模式 B：1:N 免证件刷脸识别 (fr_mode / Cardless)" },
      { from: 3, to: 2, label: "提前配置 SET_PASS_MODEL / START_FR", type: "req" },
      { from: 0, to: 1, label: "旅客直接走近人脸相机", type: "evt" },
      { from: 2, to: 3, label: "上报 EVENT_FACE_RECOGNITION (数组含 user_id, user_name, 相似度)", type: "evt" }
    ]
  };

  const seqTcpKeepalive = {
    topicId: "pre-net",
    shortLabel: "图4 · TCP建连与心跳",
    title: "时序图 4 · TCP C/S 反转角色建连、心跳保活与 billno 配对",
    subtitle: "EV(Server:33) ⇄ IPC(Client:1)",
    actors: ["上位机 IPC (address=1 · Client)", "下位机 EV / MQ (address=33 · Server)"],
    steps: [
      { note: "注意：闸机主控 EV 是 Server 监听端口；上位机 IPC 是 Client 主动连入" },
      { from: 0, to: 1, label: "TCP Connect → 192.168.x.x : 18002 (或 Demo 17001)", type: "req" },
      { from: 0, to: 1, label: "（仅 IPCDemo）REG_CLIENT {client_type:1}", type: "req" },
      { from: 0, to: 1, label: "QUERY_PASS_MODEL (billno=20261202160000123, target=33, source=1)", type: "req" },
      { from: 1, to: 0, label: "原 billno 回包 (target=1, source=33, data={enter_mode, fr_mode...})", type: "res" },
      { note: "周期性长连接心跳保活" },
      { from: 0, to: 1, label: "HEART_BEAT (billno=T1, target=33, source=1, data={})", type: "req" },
      { from: 1, to: 0, label: "HEART_BEAT (billno=T1 不变, target=1, source=33, code=200)", type: "res" }
    ]
  };

  const seqStickyHalf = {
    topicId: "pre-net",
    shortLabel: "图5 · 粘包与半包",
    title: "时序图 5 · TCP 粘包（多JSON）与 Base64 大图半包处理对比",
    subtitle: "流式字节边界解析",
    actors: ["EV 发送端 (Socket)", "TCP 接收缓冲 (ReadAsync)", "JSON 解析器 (MultJsonParse)", "业务分发逻辑"],
    steps: [
      { note: "情况一：短包粘包（Demo 当前已解决）" },
      { from: 0, to: 1, label: "连续快速写出两包：{...EVENT_ENTER}{...EVENT_EXIT}", type: "evt" },
      { from: 1, to: 2, label: "一次 ReadAsync(4096B) 读出粘连字符串", type: "req" },
      { from: 2, to: 3, label: "SupportMultipleContent=true 拆成 List<JObject> [2 条]", type: "res" },
      { note: "情况二：外设大图半包（Demo 现存隐患，正式开发须处理）" },
      { from: 0, to: 1, label: "发出 EVENT_PASSPORT (含几十KB Base64 头像，分多段 TCP 包到达)", type: "evt" },
      { from: 1, to: 2, label: "若直接把前 4096B 不完整JSON喂给解析器 → 抛出异常！", type: "err" },
      { from: 1, to: 1, label: "正确做法：按 {} 深度累积拼接 StringBuilder，完整闭合再出队", type: "res" }
    ]
  };

  const seqLedBuzzer = isSingle ? {
    topicId: "pre-led",
    shortLabel: "图6 · 单门LED与声光",
    title: "时序图 6（单门模式）· 1/2 号红绿双色灯与蜂鸣器反馈",
    subtitle: "单门仅组1、组2灯",
    actors: ["上位机 IPC (1)", "单门主控 EV (33)", "1/2号红绿灯 & 喇叭"],
    steps: [
      { from: 0, to: 1, label: "核销通过：SET_LED_STATUS [{led:1, status:1}, {led:2, status:1}]", type: "req" },
      { from: 1, to: 2, label: "入口/通行侧 1、2 组 LED 亮绿灯，PLAY_BUZZER(voice=3)", type: "res" },
      { from: 0, to: 1, label: "核销失败：SET_LED_STATUS [{led:1, status:2}, {led:2, status:2}]", type: "err" },
      { from: 1, to: 2, label: "亮红灯拒入，PLAY_BUZZER(voice=4 失败提示音)", type: "err" }
    ]
  } : {
    topicId: "pre-led",
    shortLabel: "图6 · LED与声光",
    title: "时序图 6（双门模式）· 8 组 LED 位掩码亮灯与 Buzzer 提示音反馈",
    subtitle: "声光指令即时执行",
    actors: ["上位机 IPC (1)", "闸机主控 EV (33)", "8 组 LED 灯 / 9 组喇叭"],
    steps: [
      { from: 0, to: 1, label: "SET_LED_STATUS [{led:4, status:5}, {led:8, status:15}]", type: "req" },
      { from: 1, to: 2, label: "组4按二进制位掩码 5(0101)=绿+黄 亮灯；组8 15(1111)=全亮", type: "res" },
      { from: 0, to: 1, label: "PLAY_BUZZER {voice:3} (操作成功提示音)", type: "req" },
      { from: 1, to: 2, label: "功放输出编号 3 语音提示", type: "res" }
    ]
  };

  const seqWinformsThread = {
    topicId: "pre-cs",
    shortLabel: "图7 · WinForms线程",
    title: "时序图 7 · C# WinForms 异步 TCP 线程与 UI 主线程交互机制",
    subtitle: "为何必须 Invoke",
    actors: ["UI 主线程 (FormMain)", "TcpClientHelper (后台读流)", "UI 控件 (tbLog / Label)"],
    steps: [
      { from: 0, to: 1, label: "Form1_Load → ConnectAsync(IP, Port) → 启动 ReceiveLoopAsync", type: "req" },
      { from: 1, to: 1, label: "后台循环 await _networkStream.ReadAsync(...) 阻塞等待网关报文", type: "evt" },
      { from: 1, to: 0, label: "触发 MessageReceived(jsonStr) 事件", type: "evt" },
      { from: 0, to: 2, label: "检测 InvokeRequired：若在非UI线程，通过 Control.Invoke 封送回主线程", type: "res" },
      { from: 2, to: 2, label: "安全刷新 tbLog 日志 / labelAEnter 计数 / 报警按钮颜色", type: "res" }
    ]
  };

  const allPrereqSeqs = [
    seqGatePass, seqSafetyAlarm, seqBioCompare, seqTcpKeepalive, seqStickyHalf, seqLedBuzzer, seqWinformsThread
  ];

  el.innerHTML = `
    <div class="hero-card" style="padding:18px 24px;margin-bottom:14px">
      <div class="hero-eyebrow">00 · PREREQUISITE FUNDAMENTALS &amp; SEQUENCE DIAGRAMS · ${isSingle ? "SINGLE DOOR MODE" : "DUAL DOOR MANTRAP MODE"}</div>
      <h1 class="hero-title" style="font-size:21px;margin-bottom:4px">
        0 前置知识要领（${isSingle ? "单门通道 · door=1" : "AB 双门互锁 · Door A/B"} + 按钮分页时序图）
      </h1>
      <p class="hero-desc" style="font-size:13px">
        ${isSingle
          ? "当前已切换为 <strong>单门模式</strong>：先通过上方时序图切换器或下方卡片，掌握 <strong>1号单门+中心安全区、PrioTicket 扫码核销定位、C/S 反转、粘包/半包、1/2号双色LED</strong> 等前置要领。"
          : "当前已切换为 <strong>双门模式</strong>：先通过上方时序图切换器或下方 5 个精华卡片，快速掌握 <strong>AB 双门互锁、三大区域、人证核验、C/S 反转、粘包/半包、LED 位掩码</strong> 等前置核心要领。"}
      </p>
    </div>

    ${renderSeqPager("prereq-seq-pager", allPrereqSeqs, `前置核心时序图与要领联动浏览器（当前：${isSingle ? "单门模式" : "双门模式"}，点击切换下方联动）`)}

    <div class="prereq-topic active" id="pre-zone">
      <div class="section-head" style="margin-top:14px">
        <h2><span>${isSingle ? "0.1 单门通道结构与中心防夹安全区要领" : "0.1 硬件物理结构与 AB 双门互锁要领"}</span> <span class="section-tag">对应图 1 · 图 2</span></h2>
        <div style="display:flex;gap:6px">
          <button class="seq-jump-btn" onclick="selectSeqTab('prereq-seq-pager', 0)">图1: 标准入闸</button>
          <button class="seq-jump-btn" onclick="selectSeqTab('prereq-seq-pager', 1)">图2: 防夹与告警</button>
        </div>
      </div>
      ${isSingle ? `
        <div class="grid-2">
          <div class="card">
            <h3 style="margin-top:0">单门通道（door = 1）的物理与控制特点</h3>
            <p class="file-detail">单门景区/场馆闸机<strong>没有 Door B 和中间封闭核验舱</strong>，通道只控制唯一的一扇门 <code>door=1</code>（<code>direct=1</code> 正向入园，<code>direct=2</code> 反向出闸）。游客在 1 号门前扫码、经上位机调用 <code>PrioTicket Supplier API V3.2</code> 核销放行后，直接穿过门扇即可离开通道。</p>
          </div>
          <div class="card">
            <h3 style="margin-top:0">单门只有 1 个中心防夹安全区与计数节点</h3>
            <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary)">
              <li><strong>唯一安全区（Safety Zone 1）</strong>：横跨在 1 号门摆臂下方，人员占用时上报 <code>EVENT_SAFETY_ZONE_OCCUPIED {door:1, zone:1}</code>。</li>
              <li><strong>防夹阻关机制（close_blocked）</strong>：人员未走完安全区前若收到关门命令，必须保持开门直至上报 <code>EVENT_SAFETY_ZONE_CLEARED</code> 再闭合。</li>
              <li><strong>单门计数同步</strong>：通关结束上报 <code>EVENT_COUNT_SYNC {doorId:1, enterTotal, leaveTotal}</code>。</li>
            </ul>
          </div>
        </div>
      ` : `
        <div class="grid-2">
          <div class="card">
            <h3 style="margin-top:0">为什么采用 AB 双门互锁（Mantrap）？</h3>
            <p class="file-detail">常规单门通道只能防普通闯关；而出入境/高安防 eGate 将 <strong>Door A（1号门）</strong> 与 <strong>Door B（2号门）</strong> 串联成气闸式缓冲区，实现“<strong>一次只入一人、一开一闭互锁</strong>”：先开 A 门进中间舱核验，关 A 门并比对生物特征合格后，再开 B 门放行。</p>
          </div>
          <div class="card">
            <h3 style="margin-top:0">三大物理区域极易混淆，必须分清</h3>
            <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary)">
              <li><strong>核验区（Verification Zone）</strong>：A/B 门中间的通道区（<code>EVENT_ENTER / EXIT / CLEAN</code>）。</li>
              <li><strong>安全区（Safety Zone）</strong>：紧贴门扇两侧的<strong>防夹光幕带</strong>，站人时禁止关门（<code>EVENT_SAFETY_ZONE_OCCUPIED / CLEARED</code>）。</li>
              <li><strong>探测区（Area / IR &amp; Lidar）</strong>：红外/激光雷达精细区域（如 <code>8000~8002</code>），变化时上报占位或区域人数。</li>
            </ul>
          </div>
        </div>
      `}
    </div>

    <div class="prereq-topic" id="pre-bio">
      <div class="section-head" style="margin-top:14px">
        <h2><span>0.2 通行模式与证件/生物核验术语要领</span> <span class="section-tag">对应图 3</span></h2>
        <button class="seq-jump-btn" onclick="selectSeqTab('prereq-seq-pager', 2)">图3: 1:1与1:N识别</button>
      </div>
      ${isSingle ? `
        <div class="callout callout-info" style="margin-top:0">
          <strong>单门模式提示：</strong>单门硬件无独立生物特征立柱舱，入园核验主要依赖入口读头扫码（<code>EVENT_QR_CODE</code>）+ <code>PrioTicket V3.2</code> 云端核销（见图 1）；下表中的 1:1/MRZ/WSQ 多用于双门高安防 eGate 场景。
        </div>
      ` : ""}
      <div class="card">
        <div class="tbl-wrap">
          <table>
            <thead><tr><th>术语 / 字段</th><th>含义与业务要领</th><th>对应协议指令 / 取值</th></tr></thead>
            <tbody>
              <tr><td class="mono"><strong>Normal vs Cardless</strong></td><td><strong>普通授权模式</strong>（须刷证/扫码获批开门） vs <strong>无卡免刷模式</strong>（通道常放行或纯刷脸通行）。</td><td class="mono">enter_mode / exit_mode (1 / 2)</td></tr>
              <tr><td class="mono"><strong>1:1 核验 vs 1:N 识别</strong></td><td><strong>1:1</strong> 先刷证取出证件照片再跟现场人脸比对“人证合一”；<strong>1:N</strong> 直接刷脸在底库搜索“你是谁”。</td><td class="mono">EVENT_FACE_VERIFY / RECOGNITION</td></tr>
              <tr><td class="mono"><strong>POTD (fr_mode = 3)</strong></td><td>协议中与 No FR(1)、1:1(2) 并列的专用人脸通行工作模式，仅在 <code>door=1</code>（A门）或模式配置时生效。</td><td class="mono">OPEN_DOOR / SET_PASS_MODEL</td></tr>
              <tr><td class="mono"><strong>MRZ (机读区)</strong></td><td>护照资料页底部 2 行 ICAO 规范机读字符（<code>line1</code>, <code>line2</code>），下位机同时上传原串和解析后的 10 个结构化字段。</td><td class="mono">EVENT_PASSPORT.data.parsed_mrz</td></tr>
              <tr><td class="mono"><strong>WSQ 指纹压缩</strong></td><td>指纹专业小波标量量化压缩格式，<code>EVENT_FINGERPRINT</code> 支持上传 WSQ 或 JPEG/PNG 的 Base64 图像及指位名。</td><td class="mono">EVENT_FINGERPRINT</td></tr>
              <tr><td class="mono"><strong>三大生物评分</strong></td><td><code>quality_score</code>（清晰质量分，如 94）、<code>liveness_score</code>（活体防伪，0~1 如 0.98）、<code>similarity_score</code>（比对相似度，如 0.92）。</td><td class="mono">人脸 / 指纹 / 虹膜事件</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="prereq-topic" id="pre-net">
      <div class="section-head" style="margin-top:14px">
        <h2><span>0.3 网络拓扑（C/S 反转）与信封 / 粘包 / 半包要领</span> <span class="section-tag">对应图 4 · 图 5</span></h2>
        <div style="display:flex;gap:6px">
          <button class="seq-jump-btn" onclick="selectSeqTab('prereq-seq-pager', 3)">图4: 建连与心跳</button>
          <button class="seq-jump-btn" onclick="selectSeqTab('prereq-seq-pager', 4)">图5: 粘包与半包</button>
        </div>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3 style="margin-top:0">最容易搞反的 C/S 架构与地址约定</h3>
          <p class="file-detail">不是闸机主动连你的服务器，而是<strong>闸机主控 EV (地址 <code>33</code>) 当 TCP Server</strong> 监听 <code>18002</code>（Demo 配 <code>17001</code>）；<strong>你的上位机 IPC (地址 <code>1</code>) 当 TCP Client</strong> 主动连过去！所有包靠 <code>billno</code>（17位毫秒时间串）匹配请求和响应。</p>
        </div>
        <div class="card">
          <h3 style="margin-top:0">为什么必须关注 TCP 粘包与半包？</h3>
          <p class="file-detail">该协议<strong>没有包头长度字段也没有换行分隔符</strong>。短报文连发会粘连在一起（Demo 已用 <code>MultJsonParse</code> 拆解）；但外设带 <code>photo_base64</code> 的报文极易超过 <code>4096</code> 字节被拆成多次读取，<strong>不做缓冲区括号闭合拼接就会 JSON 解析崩溃</strong>。</p>
        </div>
      </div>
    </div>

    <div class="prereq-topic" id="pre-led">
      <div class="section-head" style="margin-top:14px">
        <h2><span>${isSingle ? "0.4 单门 LED（1/2 组双色）与声光控制要领" : "0.4 LED 4-bit 位掩码算术与声光控制要领"}</span> <span class="section-tag">对应图 6</span></h2>
        <button class="seq-jump-btn" onclick="selectSeqTab('prereq-seq-pager', 5)">图6: LED与声光</button>
      </div>
      <div class="card">
        <p class="file-detail" style="margin-top:0">
          ${isSingle
            ? "<strong>单门模式只有 1、2 两组红绿双色灯</strong>（1=入口侧，2=通行侧；无 3~8 组及四色塔灯），支持 0-全灭、1-绿、2-红、3-红绿双亮。勾选下方颜色生成 <code>led: 1</code> 控制报文："
            : "共 8 组灯：<strong>组 1/2/3/5/6/7</strong> 仅支持绿(1)、红(2)、双亮(3)；<strong>组 4 与 组 8</strong> 支持四色按二进制位权叠加（相加即同时点亮多个颜色）。勾选下方颜色体验算术过程："}
        </p>
        <div class="led-calc">
          <div>
            <div class="led-bit-checks" id="ledCalcChecks">
              <label class="led-bit-label"><input type="checkbox" value="1" checked onchange="updateLedCalc()" /> <span class="led-swatch-dot" style="background:#10b981"></span> 绿灯 (1)</label>
              <label class="led-bit-label"><input type="checkbox" value="2" onchange="updateLedCalc()" /> <span class="led-swatch-dot" style="background:#ef4444"></span> 红灯 (2)</label>
              ${isSingle ? "" : `
                <label class="led-bit-label"><input type="checkbox" value="4" checked onchange="updateLedCalc()" /> <span class="led-swatch-dot" style="background:#f59e0b"></span> 黄灯 (4)</label>
                <label class="led-bit-label"><input type="checkbox" value="8" onchange="updateLedCalc()" /> <span class="led-swatch-dot" style="background:#3b82f6"></span> 蓝灯 (8)</label>
              `}
            </div>
            <div style="margin-top:12px" class="led-preview-lamp" id="ledCalcResult">status = ${isSingle ? "1 (0001₂) · 绿" : "5 (0101₂) · 绿 + 黄"}</div>
          </div>
          <div id="ledCalcJson"></div>
        </div>
      </div>
    </div>

    <div class="prereq-topic" id="pre-cs">
      <div class="section-head" style="margin-top:14px">
        <h2><span>0.5 C# WinForms 开发环境与联调路线要领</span> <span class="section-tag">对应图 7</span></h2>
        <button class="seq-jump-btn" onclick="selectSeqTab('prereq-seq-pager', 6)">图7: WinForms线程</button>
      </div>
      <div class="card">
        <div class="grid-2">
          <div>
            <h3 style="margin-top:0">源码与配置改动的 3 个核心要点</h3>
            <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary)">
              <li><strong>免编译改地址</strong>：直接改输出目录 <code>IPCDemo.exe.config</code> 里的 <code>ServerIP</code> / <code>ServerPort</code> 即可切换真实闸机或本地 3D 仿真器。</li>
              <li><strong>跨线程刷新 UI</strong>：WinForms 控件只能由主 UI 线程修改，异步收包后必须通过 <code>Control.Invoke</code> 切回主线程。</li>
              <li><strong>下拉框默认 -1 陷阱</strong>：Demo 界面部分下拉框默认未选中任何项，直接点击会发出 <code>0</code> 或 <code>-1</code>，测试前务必先选好值。</li>
            </ul>
          </div>
          <div>
            <h3 style="margin-top:0">推荐资料库阅读与联调路线</h3>
            <ol style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary)">
              <li>先通过本页 <strong>00 前置知识</strong> 与时序图浏览器建立直觉；</li>
              <li>切到 <strong>01 业务全景</strong> 与 <strong>02 文件与源码</strong> 摸清项目代码结构；</li>
              <li>开发查字段时用 <strong>03 协议层级树</strong> 或 <strong>04 PDF 24页分页</strong>；</li>
              <li>动手写代码前务必先看 <strong>05 差异与隐患</strong> 避开现网分歧；</li>
              <li>用工作区下的 <code>模拟仿真/启动3D闸机仿真.bat</code> 做可视化联调。</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  `;

  updateLedCalc();
  if (typeof annotateGlossaryTerms === "function") annotateGlossaryTerms(el);
}

function updateLedCalc() {
  const checks = Array.from(document.querySelectorAll("#ledCalcChecks input:checked"));
  let mask = 0;
  const names = [];
  const labelMap = { 1: "绿", 2: "红", 4: "黄", 8: "蓝" };
  checks.forEach(c => {
    const v = Number(c.value);
    mask += v;
    names.push(labelMap[v]);
  });
  const ledId = state.gateLayout === "single" ? 1 : 4;
  const bin = mask.toString(2).padStart(4, "0");
  const desc = names.length ? names.join(" + ") : "全灭 (Off)";
  const resEl = document.getElementById("ledCalcResult");
  const jsonEl = document.getElementById("ledCalcJson");
  if (resEl) resEl.textContent = `status = ${mask} (${bin}₂) · ${desc}`;
  if (jsonEl) jsonEl.innerHTML = renderCodeBox(`{\n  "cmd": "SET_LED_STATUS",\n  "target": 33,\n  "source": 1,\n  "data": [ { "led": ${ledId}, "status": ${mask} } ]\n}`);
}

/* ---------- 视图 1：业务全景 ---------- */
function selectTicketLayout(layout) {
  state.gateLayout = layout;
  const machineEl = document.getElementById("sec-ticket-states");
  const viewportCenter = window.innerHeight / 2;
  const viewingMachine = state.activeView === "overview" && machineEl &&
    (() => {
      const b = machineEl.getBoundingClientRect();
      return b.top < viewportCenter && b.bottom > viewportCenter;
    })();

  document.querySelectorAll("#ticketLayoutSwitch button").forEach(button => {
    const selected = button.dataset.layout === layout;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  document.querySelectorAll("#view-overview [data-ticket-layout]").forEach(section => {
    section.hidden = section.dataset.ticketLayout !== layout;
  });

  // 同步重绘 00 前置知识中的双/单门模式时序图并保持当前页签
  const savedSeq = state.prereqSeqIdx || 0;
  renderPrereq();
  selectSeqTab("prereq-seq-pager", savedSeq);

  if (state.activeView === "overview") {
    navigateTo({ view: "overview", anchor: viewingMachine ? "sec-ticket-states" : "sec-ticket-flow" });
  }
}

function switchOvDiag(mode) {
  document.getElementById("ovBtnTopo")?.classList.toggle("active", mode === "topo");
  document.getElementById("ovBtnSeq")?.classList.toggle("active", mode === "seq");
  const pt = document.getElementById("ovPaneTopo");
  const ps = document.getElementById("ovPaneSeq");
  if (pt) pt.style.display = mode === "topo" ? "block" : "none";
  if (ps) ps.style.display = mode === "seq" ? "block" : "none";
}

const TICKET_STATE_MACHINES = {
  single: {
    title: "单门状态机",
    note: "对应 Python 实时联调。门状态由查询应答确认，人员通行由同一安全区的占用和清空事件确认。",
    states: [
      { id: "S0", name: "启动校验", detail: "注册和心跳成功后，确认网关为单门且 1 号门已关。", next: "单门已关", fault: "注册、心跳或初始门状态异常" },
      { id: "S1", name: "待机", detail: "等候 EVENT_QR_CODE。安全区已有占用时留在待机，暂缓核销。", next: "扫码且门区可用", fault: "通信或门状态异常" },
      { id: "S2", name: "票务核销", detail: "提取票码，查询并核销。核销成功后发送开 1 号门指令。", next: "核销通过，发送开门", fault: "票务请求失败或结果未知" },
      { id: "S3", name: "等待开门确认", detail: "查询 QUERY_DOOR_STATUS，确认 1 号门实际开启。", next: "确认 1 号门已开", fault: "开门未确认" },
      { id: "S4", name: "等待安全区占用", detail: "等待 1 号门上报 EVENT_SAFETY_ZONE_OCCUPIED。", next: "1 号门安全区占用", fault: "等待占用超时" },
      { id: "S5", name: "等待安全区清空", detail: "忽略未匹配的清空事件。对应的 EVENT_SAFETY_ZONE_CLEARED 全部到齐后发送关门。", next: "安全区清空，发送关门", fault: "等待匹配的清空事件超时" },
      { id: "S6", name: "等待关门确认", detail: "查询并确认 1 号门已关，恢复待机。", next: "确认 1 号门已关", fault: "关门未确认" }
    ],
    reject: { id: "S7", name: "拒绝放行", detail: "无效、过期或已核销的票触发拒绝提示。保持关门，提示后回到待机。" },
    fault: { id: "S8", name: "异常暂停", detail: "停止自动转移，保留当前门状态及交易流水。现场确认安全后，重新启动并校验。" }
  },
  dual: {
    title: "双门互锁状态机",
    note: "A → B 正向入园参考模型，二次核验按现场通行模式执行。",
    states: [
      { id: "D0", name: "启动校验", detail: "确认通信正常、A 和 B 门已关、通道可用。", next: "双门已关，通道可用", fault: "初始门状态或通信异常" },
      { id: "D1", name: "待机", detail: "等待有效的扫码事件。通道忙时留在待机。", next: "扫码且通道可用", fault: "通信或门状态异常" },
      { id: "D2", name: "票务核销", detail: "核销通过后发送开 A 门指令。", next: "核销通过，发送开 A 门", fault: "票务请求失败或结果未知" },
      { id: "D3", name: "等待 A 门开门确认", detail: "确认 A 门实际开启，B 门保持关闭。", next: "确认 A 门已开", fault: "A 门开门未确认" },
      { id: "D4", name: "等待进入核验区", detail: "记录 A 门安全区事件，并等待 EVENT_ENTER 确认人员入区。", next: "收到 EVENT_ENTER", fault: "入区超时或通道告警" },
      { id: "D5", name: "等待 A 门安全区清空", detail: "确认 A 门安全区已清空，发送关 A 门指令。", next: "A 门安全区清空，发送关门", fault: "A 门安全区清空超时" },
      { id: "D6", name: "等待 A 门关门确认", detail: "查询并确认 A 门已关，才进入区内核验。", next: "确认 A 门已关", fault: "A 门关门未确认" },
      { id: "D7", name: "区内核验", detail: "按当前模式判定放行条件。条件满足后发送开 B 门指令。", next: "核验通过，发送开 B 门", fault: "核验失败、超时或发生告警" },
      { id: "D8", name: "等待 B 门开门确认", detail: "确认 B 门实际开启，A 门保持关闭。", next: "确认 B 门已开", fault: "B 门开门未确认" },
      { id: "D9", name: "等待离开核验区", detail: "记录 B 门安全区事件，并等待 EVENT_EXIT 确认人员离区。", next: "收到 EVENT_EXIT", fault: "离区超时或通道告警" },
      { id: "D10", name: "等待 B 门安全区清空", detail: "确认 B 门安全区已清空，发送关 B 门指令。", next: "B 门安全区清空，发送关门", fault: "B 门安全区清空超时" },
      { id: "D11", name: "等待 B 门关门确认", detail: "查询并确认 B 门实际关闭。", next: "确认 B 门已关", fault: "B 门关门未确认" },
      { id: "D12", name: "通道复位确认", detail: "核对通道清空信号，确认通行并返回待机。", next: "确认通道已清空", fault: "通道未确认清空" }
    ],
    reject: { id: "D13", name: "拒绝放行", detail: "门票拒绝时 A、B 门保持关闭。反馈结果后回到待机。" },
    fault: { id: "D14", name: "异常暂停", detail: "暂停自动放行，B 门在未满足联锁和核验条件时保持关闭。现场确认安全后重新校验。" }
  }
};

function renderTicketStateMachine(layout) {
  const machine = TICKET_STATE_MACHINES[layout];
  const nodeHeight = 40;
  const mainLeft = 279;
  const mainWidth = 212;
  const faultLane = 704;
  const diagramWidth = 1000;
  const main = machine.states.map((state, index) => ({ ...state, x: mainLeft, y: 52 + index * 74, width: mainWidth }));
  const [start, idle, redeem] = main;
  const last = main[main.length - 1];
  const reject = { ...machine.reject, x: 55, y: redeem.y, width: 155 };
  const fault = { ...machine.fault, x: 766, y: main[4].y, width: 167 };
  const states = [...main, reject, fault];
  const centerY = node => node.y + nodeHeight / 2;
  const centerX = node => node.x + node.width / 2;
  const right = node => node.x + node.width;
  const bottom = node => node.y + nodeHeight;

  function edge(from, to, path, label, tone = "", withArrow = true) {
    const marker = tone || "normal";
    return `<path class="state-edge ${tone}" data-from="${from}" data-to="${to}" d="${path}"
      ${withArrow ? `marker-end="url(#${layout}-state-arrow-${marker})"` : ""}><title>${esc(label)}</title></path>`;
  }

  function label(text, x, y, anchor = "start") {
    return `<text class="state-edge-text" x="${x}" y="${y}" text-anchor="${anchor}">${esc(text)}</text>`;
  }

  const mainEdges = main.slice(0, -1).map((state, index) => {
    const next = main[index + 1];
    return edge(state.id, next.id, `M ${centerX(state)} ${bottom(state)} V ${next.y - 4}`, state.next) +
      label(state.next, centerX(state) + 11, bottom(state) + 20);
  }).join("");

  const lastReturnY = bottom(last) + 24;
  const passReturn = edge(last.id, idle.id,
    `M ${centerX(last)} ${bottom(last)} V ${lastReturnY} H 25 V ${centerY(idle) - 10} H ${idle.x - 4}`, last.next) +
    label(last.next + "，返回待机", 51, lastReturnY - 7);

  const rejected = edge(redeem.id, reject.id,
    `M ${redeem.x} ${centerY(redeem)} H ${right(reject) + 4}`, "核销拒绝", "reject") +
    label("核销拒绝", (redeem.x + right(reject)) / 2, centerY(redeem) - 8, "middle") +
    edge(reject.id, idle.id,
      `M ${centerX(reject)} ${reject.y} V ${centerY(idle) + 10} H ${idle.x - 4}`, "提示完成后返回待机", "reject") +
    label("提示完成", centerX(reject) + 7, centerY(idle) + 3);

  const hold = edge(idle.id, idle.id,
    `M ${right(idle)} ${centerY(idle) - 12} C ${right(idle) + 93} ${idle.y - 8} ${right(idle) + 93} ${bottom(idle) + 7} ${right(idle) + 4} ${centerY(idle) + 10}`,
    "通道忙，继续待机") + label("通道忙", right(idle) + 79, centerY(idle) + 4);

  const faultLines = main.map(node => {
    const y = node === idle ? bottom(node) - 3 : centerY(node);
    return edge(node.id, fault.id, `M ${right(node)} ${y} H ${faultLane}`, node.fault, "fault", false);
  }).join("");
  const faultConnector = `<path class="state-edge fault" d="M ${faultLane} ${centerY(start)} V ${centerY(last)}"/>` +
    edge("", fault.id, `M ${faultLane} ${centerY(fault)} H ${fault.x - 4}`, "进入异常暂停", "fault") +
    label("异常", faultLane + 9, centerY(fault) - 8);
  const recovery = edge(fault.id, start.id,
    `M ${right(fault)} ${centerY(fault)} H 975 V 30 H ${centerX(start)} V ${start.y - 4}`,
    "人工确认安全后重新校验", "fault") + label("人工确认安全后重新校验", 967, 22, "end");

  const nodeShapes = states.map(node => {
    const tone = node === reject ? "reject" : node === fault ? "fault" : "";
    return `<g data-state="${node.id}">
      <rect class="state-node ${tone}" x="${node.x}" y="${node.y}" width="${node.width}" height="${nodeHeight}" rx="8"/>
      <text class="state-id" x="${node.x + 12}" y="${centerY(node) + 4}">${node.id}</text>
      <text class="state-name" x="${node.x + 44}" y="${centerY(node) + 5}">${esc(node.name)}</text>
    </g>`;
  }).join("");

  return `
    <div class="card ticket-states" data-ticket-layout="${layout}" ${layout === "single" ? "hidden" : ""}>
      <h3>${machine.title}</h3>
      <p class="ticket-states__note">${machine.note}</p>
      <h4>状态枚举</h4>
      <div class="tbl-wrap">
        <table class="ticket-states__table">
          <thead><tr><th scope="col">状态</th><th scope="col">含义与转移依据</th></tr></thead>
          <tbody>${states.map(state => `<tr><th scope="row"><code>${state.id}</code> ${esc(state.name)}</th>
            <td>${esc(state.detail)}${state.fault ? ` ${esc(state.fault)}时转入 ${fault.id}。` : ""}</td></tr>`).join("")}</tbody>
        </table>
      </div>
      <h4>状态转移有向图</h4>
      <p class="ticket-states__note">箭头表示允许的转移。虚线汇入异常暂停，具体触发条件见状态枚举。</p>
      <div class="ticket-states__canvas" tabindex="0" role="region" aria-label="${machine.title}有向图，可横向滚动">
        <svg viewBox="0 0 ${diagramWidth} ${lastReturnY + 19}" role="img" aria-label="${machine.title}状态转移有向图">
          <defs>${[["normal", "blue"], ["reject", "amber"], ["fault", "rose"]].map(([tone, color]) => `
            <marker id="${layout}-state-arrow-${tone}" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M 0 0 L 8 4 L 0 8 Z" fill="var(--accent-${color})"/>
            </marker>`).join("")}</defs>
          ${recovery}${faultLines}${faultConnector}${passReturn}${rejected}${hold}${mainEdges}${nodeShapes}
        </svg>
      </div>
    </div>`;
}

function selectOverviewPage(idx) {
  const total = 5;
  state.overviewShowAll = false;
  state.overviewPage = ((idx % total) + total) % total;
  syncOverviewPagerUi();
}

function stepOverviewPage(delta) {
  selectOverviewPage(state.overviewPage + delta);
}

function toggleOverviewShowAll() {
  state.overviewShowAll = !state.overviewShowAll;
  syncOverviewPagerUi();
}

function syncOverviewPagerUi() {
  const total = 5;
  const active = state.overviewPage;
  const showAll = state.overviewShowAll;
  document.querySelectorAll("#view-overview .ov-pane").forEach((pane, idx) => {
    pane.hidden = !showAll && idx !== active;
  });
  document.querySelectorAll("#ovPagerTabs .seq-tab-btn").forEach((btn, idx) => {
    btn.classList.toggle("active", !showAll && idx === active);
  });
  const counterEl = document.getElementById("ovPagerCounter");
  if (counterEl) counterEl.textContent = showAll ? `全部 ${total} 项` : `${active + 1} / ${total}`;
  const toggleBtn = document.getElementById("ovToggleAllBtn");
  if (toggleBtn) toggleBtn.textContent = showAll ? "📄 恢复分页模式" : "📖 展开全部板块";
}

function renderOverview() {
  const el = document.getElementById("view-overview");
  const ovTabs = [
    "1 · 电子票入园流程",
    "2 · 电子票入园状态机",
    "3 · 通道拓扑与全景时序",
    "4 · 通用 JSON 信封结构",
    "5 · PDF 文档版本历史"
  ];
  el.innerHTML = `
    <div class="hero-card" style="margin-bottom:14px">
      <div class="hero-eyebrow">SINGAPORE PROJECT · EGATE PERIPHERAL SYSTEM</div>
      <h1 class="hero-title">eGate 智能闸机业务与通信协议全景笔记</h1>
      <p class="hero-desc">
        本笔记完整整理自 <code>业务与技术资料库</code>（包含新加坡项目现用 C# 控制 Demo、中文初版协议 v1 及最新英文协议 PDF v1.2 共 24 页），覆盖硬件结构、全部 27+2 条指令参数、每个工程文件的作用及现场联调差异点。
      </p>
      <div class="kpi-grid">
        <div class="kpi-box">
          <div class="kpi-label">通信协议与端口</div>
          <div class="kpi-val">TCP :18002</div>
          <div class="kpi-sub">JSON UTF-8 长连接（Demo 默认配 17001）</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">设备节点寻址</div>
          <div class="kpi-val">IPC 1 ⇄ EV 33</div>
          <div class="kpi-sub">IPC 为上位机 Client，EV(MQ) 为闸机 Server</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">v1.2 协议规模</div>
          <div class="kpi-val">27 指令 / 24 页</div>
          <div class="kpi-sub">含门控、传感与 8 类生物/证件外设事件</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Demo 工程栈</div>
          <div class="kpi-val">.NET 4.6.1</div>
          <div class="kpi-sub">C# WinForms + Newtonsoft.Json 13.0.1</div>
        </div>
      </div>
    </div>

    <div class="seq-pager-bar" style="margin-bottom:16px">
      <div class="seq-pager-top">
        <div style="font-size:13.5px;font-weight:800;color:var(--text-primary)">🧭 业务全景板块分页浏览</div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn-icon" onclick="stepOverviewPage(-1)">◀ 上一页</button>
          <span class="seq-counter" id="ovPagerCounter">1 / 5</span>
          <button type="button" class="btn-icon" onclick="stepOverviewPage(1)">下一页 ▶</button>
          <button type="button" class="btn-icon" id="ovToggleAllBtn" onclick="toggleOverviewShowAll()">📖 展开全部板块</button>
        </div>
      </div>
      <div class="seq-tabs" id="ovPagerTabs">
        ${ovTabs.map((t, i) => `<button type="button" class="seq-tab-btn" onclick="selectOverviewPage(${i})">${esc(t)}</button>`).join("")}
      </div>
    </div>

    <div class="ov-pane" data-ov-page="0">
    <section id="sec-ticket-flow" aria-labelledby="ticket-flow-title">
      <div class="section-head">
        <h2 id="ticket-flow-title">电子票入园流程</h2>
        <a class="btn-icon" href="./PrioTicket_Supplier_API_V3.2_笔记.html">查看 PrioTicket 核销接口 ↗</a>
      </div>
      <div class="card ticket-flow" data-ticket-layout="single" hidden>
        <p class="ticket-flow__summary">在<strong>单门闸机电子票核销入园</strong>流程中，游客扫码核销成功后直接通过单道闸门，待离开安全区后关门复位。</p>
        <ol class="ticket-flow__steps" role="list">
          <li class="ticket-flow__step">
            <h3>门前扫码</h3>
            <p class="ticket-flow__actor">游客与扫码读头</p>
            <p>读头将电子票二维码交给上位机，由上位机提取票码 <code>passcode</code>。</p>
          </li>
          <li class="ticket-flow__step">
            <h3>核销验票</h3>
            <p class="ticket-flow__actor">上位机 → PrioTicket</p>
            <p>通过 <code>POST /redemption</code> 核销，按业务结果决定是否放行。</p>
          </li>
          <li class="ticket-flow__step">
            <h3>单门放行</h3>
            <p class="ticket-flow__actor">上位机 → eGate</p>
            <p>核销通过后打开 1 号门，游客一次通过闸口。</p>
          </li>
          <li class="ticket-flow__step">
            <h3>确认并复位</h3>
            <p class="ticket-flow__actor">eGate → 上位机</p>
            <p>确认人员已通过且安全区清空，关闭同一扇门。</p>
          </li>
        </ol>
      </div>
      <div class="card ticket-flow" data-ticket-layout="dual">
        <p class="ticket-flow__summary">在<strong>双门闸机电子票核销入园</strong>流程中，游客扫码核销成功后，从 A 门进入核验区，待 A 门关闭且满足放行条件后，经 B 门入园。</p>
        <ol class="ticket-flow__steps" role="list">
          <li class="ticket-flow__step">
            <h3>扫码</h3>
            <p class="ticket-flow__actor">游客与扫码读头</p>
            <p>游客出示电子票，读头读取票码 <code>passcode</code>，交给上位机查票或核销。</p>
          </li>
          <li class="ticket-flow__step">
            <h3>核销</h3>
            <p class="ticket-flow__actor">上位机 → PrioTicket</p>
            <p><code>GET</code> 查询票码状态。<code>POST</code> 执行核销，由 PrioTicket 记录用票并返回结果。</p>
          </li>
          <li class="ticket-flow__step">
            <h3>开启 A 门</h3>
            <p class="ticket-flow__actor">上位机 → eGate</p>
            <p>核销通过后发送 <code>OPEN_DOOR</code> 打开 A 门。游客进入核验区，待 A 门安全区清空后关 A 门。</p>
          </li>
          <li class="ticket-flow__step">
            <h3>开启 B 门并通行</h3>
            <p class="ticket-flow__actor">eGate → 上位机</p>
            <p>确认 A 门关闭并完成当前模式要求的核验后，打开 B 门。记录通行后待安全区清空并关 B 门。</p>
          </li>
        </ol>
        <dl class="ticket-flow__results" aria-label="三种可观察结果">
          <div><dt>核销成功</dt><dd>查看 PrioTicket 的核销响应</dd></div>
          <div><dt>门已打开</dt><dd>查看 eGate 的门状态</dd></div>
          <div><dt>人已通过</dt><dd>查看 eGate 上报的通行事件</dd></div>
        </dl>
      </div>
    </section>
    </div>

    <div class="ov-pane" data-ov-page="1">
    <section id="sec-ticket-states" aria-labelledby="ticket-states-title">
      <div class="section-head">
        <h2 id="ticket-states-title">电子票入园状态机</h2>
      </div>
      ${renderTicketStateMachine("single")}
      ${renderTicketStateMachine("dual")}
    </section>
    </div>

    <div class="ov-pane" data-ov-page="2">
    <div id="sec-topo">
    <div data-ticket-layout="single" hidden>
      <div class="section-head">
        <h2>单门通道与 PrioTicket 核销时序</h2>
        <a class="btn-icon" href="./PrioTicket_Supplier_API_V3.2_笔记.html">🎫 打开 PrioTicket V3.2 接口笔记 ↗</a>
      </div>
      ${renderSeqDiagram({
        title: "门前扫码 → Supplier API V3.2 云端核销 → 单门放行 → 关门复位",
        subtitle: "入口 · 1 号闸门 · 含V3.2位置",
        linkBtn: { label: "🎫 查看 V3.2 接口规范 ↗", href: PRIO_V32_URL },
        actors: [
          "游客 / 读头",
          "单门 eGate (33)",
          "上位机 IPC (1)",
          { label: "🎫 PrioTicket V3.2 ↗", href: PRIO_V32_URL }
        ],
        steps: [
          { from: 2, to: 3, label: "POST /oauth2/token 缓存 Bearer ↗", type: "api", href: PRIO_V32_URL },
          { from: 0, to: 1, label: "扫描电子票二维码", type: "evt" },
          { from: 1, to: 2, label: "EVENT_QR_CODE (qr_code_content)", type: "evt" },
          { note: "★ 云端票务核销发生在开 1 号门之前（支持查状态 GET / 核销 POST）" },
          { from: 2, to: 3, label: "POST /v3.2/supplier/redemption ↗", type: "api", href: PRIO_V32_URL },
          { from: 3, to: 2, label: "返回 REDEEMED / TOO_EARLY / ALREADY ↗", type: "res", href: PRIO_V32_URL },
          { from: 2, to: 1, label: "核销通过：OPEN_DOOR(door=1, status=1) + 绿灯", type: "req" },
          { from: 1, to: 2, label: "SAFETY_ZONE_OCCUPIED → CLEARED + COUNT_SYNC", type: "evt" },
          { from: 2, to: 1, label: "OPEN_DOOR(door=1, status=0) 关闭 1 号门", type: "req" }
        ]
      })}
    </div>
    <div data-ticket-layout="dual">
    <div class="section-head">
      <h2><span>AB 双门互锁通道架构与全景交互时序</span> <span class="section-tag">SYSTEM ARCHITECTURE</span></h2>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="seq-tab-btn active" id="ovBtnTopo" onclick="switchOvDiag('topo')">📐 硬件物理拓扑图</button>
        <button type="button" class="seq-tab-btn" id="ovBtnSeq" onclick="switchOvDiag('seq')">⏱ 系统全景时序图</button>
      </div>
    </div>
    <div class="card" id="ovPaneTopo">
      <div class="diagram-box">
        <svg viewBox="0 0 1000 315" style="width:100%;height:auto;min-width:520px;display:block">
          <defs>
            <marker id="arrowBlue" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#0284c7" />
            </marker>
            <marker id="arrowAmber" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#d97706" />
            </marker>
          </defs>
          <!-- IPC Box -->
          <rect x="16" y="26" width="206" height="264" rx="10" fill="rgba(2,132,199,0.07)" stroke="#0284c7" stroke-width="2"/>
          <text x="119" y="56" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">上位机 IPC (Client)</text>
          <text x="119" y="76" text-anchor="middle" font-size="12" font-family="monospace" fill="#0284c7">address = 1</text>
          <rect x="30" y="92" width="178" height="34" rx="6" fill="var(--bg-surface)" stroke="#94a3b8"/>
          <text x="119" y="113" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text-primary)">C# IPCDemo / 业务后端</text>
          <text x="32" y="152" font-size="11.5" fill="currentColor">• 下发门控 / LED / Buzzer</text>
          <text x="32" y="176" font-size="11.5" fill="currentColor">• 切换通行模式 / 通行方向</text>
          <text x="32" y="200" font-size="11.5" fill="currentColor">• 接收事件 / 证件 / 生物特征</text>
          <text x="32" y="224" font-size="11.5" fill="currentColor">• 周期发送 HEART_BEAT</text>
          <text x="32" y="248" font-size="11.5" fill="currentColor">• 报警处置与 CLEAR_ALARM</text>

          <!-- Arrows -->
          <line x1="226" y1="112" x2="358" y2="112" stroke="#0284c7" stroke-width="2.2" marker-end="url(#arrowBlue)"/>
          <text x="292" y="100" text-anchor="middle" font-size="11" font-family="monospace" font-weight="700" fill="#0284c7">target:33, source:1</text>
          <text x="292" y="130" text-anchor="middle" font-size="11" fill="currentColor">控制 / 查询 / 心跳 / 清警</text>

          <line x1="364" y1="196" x2="232" y2="196" stroke="#d97706" stroke-width="2.2" marker-end="url(#arrowAmber)"/>
          <text x="298" y="184" text-anchor="middle" font-size="11" font-family="monospace" font-weight="700" fill="#d97706">target:1, source:33</text>
          <text x="298" y="214" text-anchor="middle" font-size="11" fill="currentColor">响应 / 安防事件 / 外设上报</text>

          <!-- EV Main Controller + Lane -->
          <rect x="366" y="16" width="618" height="284" rx="12" fill="rgba(5,150,105,0.06)" stroke="#059669" stroke-width="2"/>
          <text x="675" y="42" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">eGate 闸机主控 EV / MQ (Server · address = 33 · Port 18002 / Demo 17001)</text>

          <!-- Door A -->
          <rect x="382" y="62" width="104" height="154" rx="8" fill="rgba(2,132,199,0.10)" stroke="#0284c7" stroke-width="1.5"/>
          <text x="434" y="90" text-anchor="middle" font-size="13" font-weight="700" fill="#0284c7">Door A (1)</text>
          <text x="434" y="114" text-anchor="middle" font-size="11" fill="currentColor">正向 / 反向</text>
          <text x="434" y="136" text-anchor="middle" font-size="11" fill="currentColor">支持 FR 模式</text>
          <text x="434" y="162" text-anchor="middle" font-size="10.5" fill="currentColor">1:NoFR · 2:1:1</text>
          <text x="434" y="180" text-anchor="middle" font-size="10.5" fill="currentColor">3:POTD</text>

          <!-- Middle Zone (Widened to 350px for generous breathing room) -->
          <rect x="500" y="62" width="350" height="154" rx="8" fill="rgba(217,119,6,0.08)" stroke="#d97706" stroke-dasharray="5,3" stroke-width="1.5"/>
          <text x="675" y="88" text-anchor="middle" font-size="13" font-weight="700" fill="#d97706">核验区 &amp; 安全区</text>
          <text x="675" y="110" text-anchor="middle" font-size="11" font-family="monospace" fill="currentColor">ENTER / EXIT / CLEAN · MANTRAP / BREAK_IN</text>
          <text x="675" y="132" text-anchor="middle" font-size="11" fill="currentColor">SAFETY_ZONE (防夹保护) · IR/Lidar 区域占位与人数统计</text>
          <line x1="528" y1="146" x2="822" y2="146" stroke="#d97706" stroke-opacity="0.28" stroke-dasharray="3,3"/>
          <text x="675" y="168" text-anchor="middle" font-size="11" fill="currentColor">证件外设：身份证 / 护照 MRZ / 二维码</text>
          <text x="675" y="188" text-anchor="middle" font-size="11" fill="currentColor">生物核验：指纹 WSQ / 虹膜 / 人脸 (1:1 &amp; 1:N &amp; 抓拍)</text>

          <!-- Door B -->
          <rect x="864" y="62" width="104" height="154" rx="8" fill="rgba(2,132,199,0.10)" stroke="#0284c7" stroke-width="1.5"/>
          <text x="916" y="90" text-anchor="middle" font-size="13" font-weight="700" fill="#0284c7">Door B (2)</text>
          <text x="916" y="114" text-anchor="middle" font-size="11" fill="currentColor">正向 / 反向</text>
          <text x="916" y="136" text-anchor="middle" font-size="11" fill="currentColor">互锁放行门</text>
          <text x="916" y="166" text-anchor="middle" font-size="10.5" fill="currentColor">fr_mode 无效</text>

          <!-- Bottom Peripherals Bar -->
          <rect x="382" y="230" width="586" height="54" rx="7" fill="rgba(15,23,42,0.045)" stroke="#94a3b8"/>
          <text x="675" y="252" text-anchor="middle" font-size="11.5" font-weight="700" fill="currentColor">声光反馈子系统：8 组 LED（1-3,5-7 红绿；4,8 红黄绿蓝掩码） + 9 组 Buzzer（0~8）</text>
          <text x="675" y="271" text-anchor="middle" font-size="11" fill="currentColor">通信特征：无定长帧头，短 JSON 粘包由 MultJsonParse 拆分；外设大图需防 TCP 半包</text>
        </svg>
      </div>
    </div>
    <div id="ovPaneSeq" style="display:none">
      ${renderSeqDiagram({
        title: "系统全景交互时序图（初始化 → 事件上报 → Supplier API V3.2 核销 → 放行 → 心跳/清警）",
        subtitle: "IPC(1) ⇄ EV(33) ⇄ PrioTicket V3.2",
        linkBtn: { label: "🎫 跳转 PrioTicket V3.2 笔记 ↗", href: PRIO_V32_URL },
        actors: [
          "门体 / 外设硬件",
          "闸机主控 EV (33)",
          "TCP (18002/17001)",
          "上位机 IPC (1)",
          { label: "🎫 PrioTicket V3.2 ↗", href: PRIO_V32_URL }
        ],
        steps: [
          { from: 3, to: 2, label: "建立 TCP 长连接（Demo 自动 REG_CLIENT）", type: "req" },
          { from: 3, to: 1, label: "QUERY_PASS_MODEL / SET_PASS_MODEL", type: "req" },
          { from: 1, to: 3, label: "返回通道工作模式与 FR 策略", type: "res" },
          { from: 0, to: 1, label: "刷二维码/证件/人脸", type: "evt" },
          { from: 1, to: 3, label: "EVENT_QR_CODE / EVENT_* 上报", type: "evt" },
          { note: "★ 若为电子票：上位机在开门前调用 PrioTicket Supplier API V3.2" },
          { from: 3, to: 4, label: "POST /redemption (V3.2) ↗", type: "api", href: PRIO_V32_URL },
          { from: 4, to: 3, label: "REDEEMED / 失败状态 ↗", type: "res", href: PRIO_V32_URL },
          { from: 3, to: 1, label: "OPEN_DOOR + SET_LED_STATUS + PLAY_BUZZER", type: "req" },
          { from: 1, to: 0, label: "执行开关门、亮灯与语音", type: "res" },
          { from: 3, to: 1, label: "HEART_BEAT / CLEAR_ALARM", type: "req" },
          { from: 1, to: 3, label: "HEART_BEAT 响应 (code=200)", type: "res" }
        ]
      })}
    </div>
    </div>
    </div>
    </div>

    <div class="ov-pane" data-ov-page="3">
    <div class="section-head" id="sec-envelope">
      <h2><span>2. 通用 JSON 数据结构（信封规范）</span> <span class="section-tag">PDF P2 - P3</span></h2>
    </div>
    <div class="card">
      ${renderFieldsTable(ENVELOPE_FIELDS)}
      <div class="cmd-sub-title">标准双门控制请求示例（PDF Page 2 原文）</div>
      ${renderCodeBox(`{
  "cmd": "OPEN_DOOR",
  "billno": "20251011102538028",
  "target": 33,
  "source": 1,
  "msg": "Open Door",
  "data": [
    { "door": 1, "status": 1, "direct": 1 },
    { "door": 2, "status": 0, "direct": 1 }
  ]
}`)}
    </div>
    </div>

    <div class="ov-pane" data-ov-page="4">
    <div class="section-head" id="sec-history">
      <h2><span>PDF 文档版本迭代历史</span> <span class="section-tag">PDF P1</span></h2>
    </div>
    <div class="card">
      <div class="tbl-wrap">
        <table>
          <thead><tr><th>更新日期</th><th>维护人</th><th>变更内容</th></tr></thead>
          <tbody>
            ${PDF_UPDATE_HISTORY.map(h => `<tr><td class="mono">${esc(h.date)}</td><td>${esc(h.author)}</td><td>${esc(h.content)}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>
    </div>
  `;
  document.querySelectorAll("#view-overview [data-ticket-layout]").forEach(section => {
    section.hidden = section.dataset.ticketLayout !== state.gateLayout;
  });
  syncOverviewPagerUi();
  if (typeof annotateGlossaryTerms === "function") annotateGlossaryTerms(el);
}

/* ---------- 视图 2：每个文件的作用与源码解析（分页压缩模式） ---------- */
function selectFilePage(idx) {
  const total = FILE_GROUPS.length + 1;
  state.fileShowAll = false;
  state.filePage = ((idx % total) + total) % total;
  renderFiles();
}

function stepFilePage(delta) {
  selectFilePage(state.filePage + delta);
}

function toggleFileShowAll() {
  state.fileShowAll = !state.fileShowAll;
  renderFiles();
}

function renderFiles() {
  const q = state.searchQuery.trim().toLowerCase();
  const el = document.getElementById("view-files");
  const totalPages = FILE_GROUPS.length + 1;
  const activePage = Math.max(0, Math.min(totalPages - 1, state.filePage));
  const showAll = !!q || state.fileShowAll;

  const pageTabs = [
    ...FILE_GROUPS.map((g, i) => ({ idx: i, label: g.title, count: g.items.length })),
    { idx: FILE_GROUPS.length, label: "6. 模块调用时序与运行指南", count: 2 }
  ];

  const renderFileGroup = (g) => {
    const filtered = g.items.filter(it => !q || (it.path + it.role + it.detail + it.tags.join(" ")).toLowerCase().includes(q));
    if (!filtered.length) return "";
    return `
      <div class="file-group" id="${g.id}">
        <div class="file-group-head" onclick="this.parentElement.querySelectorAll('.file-item').forEach(x=>x.classList.toggle('collapsed-group'))">
          <div class="file-group-title">${esc(g.title)}</div>
          <span class="badge b-blue">${filtered.length} 项</span>
        </div>
        ${filtered.map(it => `
          <div class="file-item">
            <div>
              <div class="file-path">${esc(it.path).replace(/\//g, "/<wbr>")}</div>
              <div class="file-meta">${it.tags.map(t => `<span class="badge b-slate">${esc(t)}</span>`).join("")}</div>
            </div>
            <div>
              <div class="file-role">${esc(it.role)}</div>
              <div class="file-detail">${esc(it.detail)}</div>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  };

  const runGuideHtml = `
    ${renderSeqDiagram({
      title: "IPCDemo 源码内部模块调用时序图（启动建连 → 发包 → 异步收包解析）",
      subtitle: "Program → FormMain → TcpClientHelper → MultJsonParse",
      actors: ["Program / FormMain", "App.config / Model", "TcpClientHelper", "MultJsonParse"],
      steps: [
        { from: 0, to: 1, label: "Form1_Load 读取 ServerIP & ServerPort", type: "req" },
        { from: 0, to: 2, label: "ConnectAsync() → 启动后台 ReceiveLoopAsync()", type: "req" },
        { from: 0, to: 1, label: "组装 BaseCommand<T> 序列化 JSON", type: "req" },
        { from: 0, to: 2, label: "SendAsync(utf8Json) → NetworkStream.WriteAsync", type: "req" },
        { from: 2, to: 0, label: "收到网关字节流触发 MessageReceived(jsonStr)", type: "evt" },
        { from: 0, to: 3, label: "ParseMultipleJsonObjects(jsonStr) 拆分粘包", type: "req" },
        { from: 3, to: 0, label: "返回 List<JObject> 按 cmd 分发更新计数/颜色/日志", type: "res" }
      ]
    })}

    <div class="section-head" id="sec-run-guide">
      <h2><span>IPCDemo 本地编译与运行指南</span> <span class="section-tag">HOW TO RUN</span></h2>
    </div>
    <div class="grid-2">
      <div class="card">
        <h3 style="margin-top:0">方式 A：直接运行预编译程序</h3>
        <p class="file-detail">1. 修改 <code>IPCDemo/bin/Release/IPCDemo.exe.config</code> 中的 <code>ServerIP</code> 与 <code>ServerPort</code>（默认 <code>192.168.10.51:17001</code>）。</p>
        <p class="file-detail">2. 直接运行 <code>IPCDemo/bin/Release/IPCDemo.exe</code>（同目录已有完整 <code>Newtonsoft.Json.dll</code> 依赖）。</p>
      </div>
      <div class="card">
        <h3 style="margin-top:0">方式 B：VS2022 / MSBuild 从源码编译</h3>
        <p class="file-detail">本机已安装 Visual Studio 2022 Community 及 .NET Framework 4.6.1 / 4.8 目标包，修改 <code>App.config</code> 后可直接打开 <code>IPCDemo.sln</code> 按 F5，或执行：</p>
        ${renderCodeBox(`& "C:\\Program Files\\Microsoft Visual Studio\\2022\\Community\\MSBuild\\Current\\Bin\\MSBuild.exe" \`
  "D:\\destop\\job_英琥\\业务与技术资料库\\IPCDemo.20261202\\IPCDemo\\IPCDemo.sln" /p:Configuration=Debug`)}
      </div>
    </div>
  `;

  let bodyHtml = "";
  if (showAll) {
    const groupsHtml = FILE_GROUPS.map(renderFileGroup).join("");
    bodyHtml = `${groupsHtml || `<div class="card">未匹配到包含 “${esc(state.searchQuery)}” 的文件。</div>`}${q ? "" : runGuideHtml}`;
  } else if (activePage < FILE_GROUPS.length) {
    bodyHtml = renderFileGroup(FILE_GROUPS[activePage]);
  } else {
    bodyHtml = runGuideHtml;
  }

  el.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <h2><span>资料库每个文件的作用（工程目录树解析）</span> <span class="section-tag">FILES &amp; CODE</span></h2>
      ${q ? "" : `<button type="button" class="btn-icon" onclick="toggleFileShowAll()">${state.fileShowAll ? "📄 恢复分页模式" : "📖 展开全部分组"}</button>`}
    </div>

    ${q ? "" : `
      <div class="seq-pager-bar" style="margin-bottom:14px">
        <div class="seq-pager-top">
          <div style="font-size:13.5px;font-weight:800;color:var(--text-primary)">📂 工程目录树分页浏览</div>
          <div class="seq-nav-btns">
            <button type="button" class="btn-icon" onclick="stepFilePage(-1)">◀ 上一页</button>
            <span class="seq-counter">${state.fileShowAll ? `全部 ${totalPages} 页` : `${activePage + 1} / ${totalPages}`}</span>
            <button type="button" class="btn-icon" onclick="stepFilePage(1)">下一页 ▶</button>
          </div>
        </div>
        <div class="seq-tabs">
          ${pageTabs.map(t => `<button type="button" class="seq-tab-btn ${!state.fileShowAll && activePage === t.idx ? "active" : ""}" onclick="selectFilePage(${t.idx})">${esc(t.label)} (${t.count})</button>`).join("")}
        </div>
      </div>
    `}

    ${bodyHtml}
  `;

  if (typeof annotateGlossaryTerms === "function") annotateGlossaryTerms(el);
}

/* ---------- 为每条指令自动生成专属时序图描述 ---------- */
function getCmdSeqSpec(c) {
  const map = {
    OPEN_DOOR: {
      actors: ["上位机 IPC (1)", "下位机 EV (33)", "Door A/B 门扇电机"],
      steps: [
        { from: 0, to: 1, label: "OPEN_DOOR [{door, status, direct, fr_mode}]", type: "req" },
        { from: 1, to: 2, label: "驱动对应门按正向(1)/反向(2)开(1)或关(0)", type: "res" },
        { from: 1, to: 0, label: "（动作完成后若人员通过将触发 EVENT_ENTER/EXIT）", type: "evt" }
      ]
    },
    QUERY_DOOR_STATUS: {
      actors: ["上位机 IPC (1)", "下位机 EV (33)"],
      steps: [
        { from: 0, to: 1, label: "QUERY_DOOR_STATUS (无 data 参数, target=33, source=1)", type: "req" },
        { from: 1, to: 0, label: "返回相同 billno: data=[{door:1,...}, {door:2,...}] (target=1, source=33)", type: "res" }
      ]
    },
    SET_LED_STATUS: {
      actors: ["上位机 IPC (1)", "下位机 EV (33)", "8 组 LED 灯组"],
      steps: [
        { from: 0, to: 1, label: "SET_LED_STATUS [{led:1~8, status:位掩码}]", type: "req" },
        { from: 1, to: 2, label: "控制对应组红/绿或四色灯亮灭组合", type: "res" }
      ]
    },
    QUERY_PASS_MODEL: {
      actors: ["上位机 IPC (1)", "下位机 EV (33)"],
      steps: [
        { from: 0, to: 1, label: "QUERY_PASS_MODEL (空载荷, target=33, source=1)", type: "req" },
        { from: 1, to: 0, label: "返回 data={enter_mode, fr_mode, exit_mode, exit_fr_mode}", type: "res" }
      ]
    },
    SET_PASS_MODEL: {
      actors: ["上位机 IPC (1)", "下位机 EV (33)"],
      steps: [
        { from: 0, to: 1, label: "SET_PASS_MODEL {enter_mode, fr_mode, exit_mode, exit_fr_mode}", type: "req" },
        { from: 1, to: 1, label: "切换通道双向通行模式与 FR 策略", type: "res" }
      ]
    },
    PLAY_BUZZER: {
      actors: ["上位机 IPC (1)", "下位机 EV (33)", "蜂鸣器 / 喇叭"],
      steps: [
        { from: 0, to: 1, label: "PLAY_BUZZER {voice: 0~8}", type: "req" },
        { from: 1, to: 2, label: "播放对应编号提示音或报警音", type: "res" }
      ]
    },
    START_FR: {
      actors: ["上位机 IPC (1)", "下位机 EV (33)", "FR 人脸识别模块"],
      steps: [
        { from: 0, to: 1, label: "START_FR {mode/data} (Demo 另带 door_id, timestamp)", type: "req" },
        { from: 1, to: 2, label: "唤醒并启动人脸识别工作模式", type: "res" },
        { from: 2, to: 0, label: "识别完成后通过 EV 上报 EVENT_FACE_* 事件", type: "evt" }
      ]
    },
    CLEAR_ALARM: {
      actors: ["上位机 IPC (1)", "下位机 EV (33)", "声光报警状态"],
      steps: [
        { from: 0, to: 1, label: "CLEAR_ALARM (data: {})", type: "req" },
        { from: 1, to: 2, label: "清除尾随/闯入等全部锁存报警状态", type: "res" }
      ]
    },
    HEART_BEAT: {
      actors: ["上位机 IPC (1)", "下位机 EV (33)"],
      steps: [
        { from: 0, to: 1, label: "周期发送 HEART_BEAT (billno=B1, target=33, source=1, data={})", type: "req" },
        { from: 1, to: 0, label: "原样返回 (billno=B1, target=1, source=33, code=200)", type: "res" }
      ]
    },
    SET_PASS_DIRECT: {
      actors: ["上位机 IPC (1)", "下位机 EV (33)"],
      steps: [
        { from: 0, to: 1, label: "SET_PASS_DIRECT {direct: 1-进 / 2-出 (Demo含3-双向)}", type: "req" },
        { from: 1, to: 1, label: "更新通道通行方向引导", type: "res" }
      ]
    },
    REG_CLIENT: {
      actors: ["IPCDemo 客户端 (1)", "闸机主控 EV (33)"],
      steps: [
        { from: 0, to: 1, label: "TCP 建连成功后立即发送 REG_CLIENT {client_type: 1}", type: "req" },
        { from: 1, to: 0, label: "建立客户端会话登记，后续开始向其推送事件", type: "res" }
      ]
    },
    EVENT_QR_CODE: {
      linkBtn: { label: "🎫 查看 PrioTicket V3.2 /redemption 接口 ↗", href: PRIO_V32_URL },
      actors: [
        "QR 二维码读头",
        "下位机 EV (33)",
        "上位机 IPC (1)",
        { label: "🎫 PrioTicket V3.2 ↗", href: PRIO_V32_URL }
      ],
      steps: [
        { from: 0, to: 1, label: "扫描电子票二维码获得文本", type: "evt" },
        { from: 1, to: 2, label: "EVENT_QR_CODE {qr_code_content}", type: "evt" },
        { from: 2, to: 3, label: "POST /v3.2/supplier/redemption ↗", type: "api", href: PRIO_V32_URL },
        { from: 3, to: 2, label: "REDEEMED 核销成功 ↗", type: "res", href: PRIO_V32_URL },
        { from: 2, to: 1, label: "下发 OPEN_DOOR 开门放行", type: "req" }
      ]
    },
    EVENT_COUNT_SYNC: {
      actors: ["通道通行传感器", "下位机 EV (33)", "IPCDemo 界面 (1)"],
      steps: [
        { from: 0, to: 1, label: "检测到人员完成进/出动作", type: "evt" },
        { from: 1, to: 2, label: "EVENT_COUNT_SYNC {doorId, enterTotal, leaveTotal}", type: "evt" },
        { from: 2, to: 2, label: "刷新 labelAEnter/Leave 或 labelBEnter/Leave 大字计数", type: "res" }
      ]
    }
  };
  if (map[c.id]) return { title: `${c.id} 交互时序图`, ...map[c.id] };

  // 其余 EVENT_* 主动上报事件通用精确生成
  const isAlarmEvt = c.id === "EVENT_MANTRAP" || c.id === "EVENT_BREAK_IN";
  const sourceLabel = c.cat === "cat-periph" ? "外设采集模组" : "红外/雷达/安全区传感器";
  return {
    title: `${c.id} 触发与上报时序图`,
    actors: [sourceLabel, "下位机 EV (33)", "上位机 IPC (1)"],
    steps: [
      { from: 0, to: 1, label: `触发：${c.cnName}`, type: isAlarmEvt ? "err" : "evt" },
      { from: 1, to: 2, label: `${c.id} (target=1, source=33${c.fields.length ? ", 含 data" : ", 无 data"})`, type: isAlarmEvt ? "err" : "evt" },
      { from: 2, to: 1, label: isAlarmEvt ? "联动亮红灯/蜂鸣报警，人工处理后发 CLEAR_ALARM" : "记录业务状态 / 核验通过后下发 OPEN_DOOR 放行", type: "req" }
    ]
  };
}

/* ---------- 视图 3：协议 v1.2 详细层级树（分页压缩模式） ---------- */
function selectProtoPage(idx) {
  const total = COMMAND_CATEGORIES.length + 1;
  state.protoShowAll = false;
  state.protoFilter = "ALL";
  state.protoPage = ((idx % total) + total) % total;
  renderProtocol();
}

function stepProtoPage(delta) {
  selectProtoPage(state.protoPage + delta);
}

function toggleProtoShowAll() {
  state.protoShowAll = !state.protoShowAll;
  renderProtocol();
}

function renderProtocol() {
  const q = state.searchQuery.trim().toLowerCase();
  const el = document.getElementById("view-protocol");

  const filters = [
    { key: "ALL", label: `全部指令 (${COMMANDS_DATA.length})` },
    { key: "IPC", label: "上位机下发 (IPC → EV)" },
    { key: "EV", label: "下位机上报 (EV → IPC)" },
    { key: "REQ", label: "核心必填 (Required=Yes)" },
    { key: "PERIPH", label: "外设集成 (Optional)" },
    { key: "DEMO", label: "Demo 已实现/私有" }
  ];

  const matchCmd = (c) => {
    if (state.protoFilter === "IPC" && !c.dir.startsWith("IPC")) return false;
    if (state.protoFilter === "EV" && c.dir !== "EV → IPC") return false;
    if (state.protoFilter === "REQ" && c.required !== "Yes") return false;
    if (state.protoFilter === "PERIPH" && c.cat !== "cat-periph") return false;
    if (state.protoFilter === "DEMO" && (c.demoState === "未实现" || c.demoState === "未处理" || c.demoState === "已注释")) return false;
    if (q) {
      const hay = (c.id + c.cnName + c.summary + c.example + (c.note || "") + c.fields.map(f => f.name + f.desc).join(" ")).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  };

  const totalProtoPages = COMMAND_CATEGORIES.length + 1; // 0=索引总表, 1..4=四类指令
  const activeProtoPage = Math.max(0, Math.min(totalProtoPages - 1, state.protoPage));
  const usePagedMode = !q && state.protoFilter === "ALL" && !state.protoShowAll;

  const protoTabs = [
    { idx: 0, label: `0 · 索引总表 (${PDF_CMD_ORDER.length})` },
    ...COMMAND_CATEGORIES.map((cat, i) => {
      const cnt = COMMANDS_DATA.filter(c => c.cat === cat.id).length;
      return { idx: i + 1, label: `${cat.title.replace(/（Optional）|（协议文档未收录）/g, "")} (${cnt})` };
    })
  ];

  // 全量 27 条命令总表（PDF 第 3-4 页）
  const summaryRows = PDF_CMD_ORDER.map(id => CMD_MAP[id]).filter(c => c && matchCmd(c));
  const summaryHtml = `
    <div class="cmd-card open" style="margin-bottom:20px">
      <div class="cmd-header" onclick="this.parentElement.classList.toggle('open')">
        <div class="cmd-title-left">
          <span class="cmd-sec">3.0</span>
          <span class="cmd-name">Command Set 索引总表（PDF P3-P4 全 27 条）</span>
        </div>
        <span class="badge b-blue">点击行直达对应分类页与详情</span>
      </div>
      <div class="cmd-body">
        <div class="tbl-wrap">
          <table>
            <thead><tr><th>#</th><th>章节</th><th>指令名 (cmd)</th><th>中文功能</th><th>方向</th><th>必填</th><th>PDF页码</th><th>Demo状态</th></tr></thead>
            <tbody>
              ${summaryRows.map((c, idx) => `
                <tr style="cursor:pointer" onclick="navigateTo({view:'protocol', cmdId:'${c.id}'})">
                  <td class="mono">${idx + 1}</td>
                  <td class="mono">${esc(c.section)}</td>
                  <td class="mono" style="font-weight:700;color:var(--accent-blue)">${esc(c.id)}</td>
                  <td>${esc(c.cnName)}</td>
                  <td>${dirBadge(c.dir)}</td>
                  <td>${esc(c.required)}</td>
                  <td class="mono">P${c.pages.join("-")}</td>
                  <td>${demoBadge(c.demoState)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  const renderCategoryBlock = (cat) => {
    const items = COMMANDS_DATA.filter(c => c.cat === cat.id && matchCmd(c));
    if (!items.length) return "";
    return `
      <div class="proto-category" id="${cat.id}">
        <div class="proto-cat-head" onclick="toggleCategory('${cat.id}')">
          <div>
            <h3>${esc(cat.title)} <span class="badge b-blue">${items.length} 条</span></h3>
            <div style="font-size:12px;color:var(--text-muted);margin-top:2px">${esc(cat.desc)}</div>
          </div>
          <span class="badge b-slate">折叠/展开整组</span>
        </div>
        ${items.map(c => `
          <div class="cmd-card ${q || state.openCmdId === c.id ? "open" : ""}" id="cmd-${c.id}">
            <div class="cmd-header" onclick="this.parentElement.classList.toggle('open')">
              <div class="cmd-title-left">
                <span class="cmd-sec">${esc(c.section)}</span>
                <span class="cmd-name">${esc(c.id)}</span>
                <span class="cmd-cn">${esc(c.cnName)}</span>
              </div>
              <div class="cmd-badges">
                ${dirBadge(c.dir)}
                ${reqBadge(c.required)}
                ${demoBadge(c.demoState)}
                ${c.pages.length ? `<button class="chip-btn" type="button" onclick="event.stopPropagation(); jumpPdf(${c.pages[0]})" title="跳至 PDF 原页">PDF P${c.pages.join("-")}</button>` : ""}
              </div>
            </div>
            <div class="cmd-body">
              <p style="margin:12px 0 8px;font-size:13.5px;color:var(--text-secondary)">${esc(c.summary)}</p>
              ${c.note ? `<div class="callout callout-warn"><strong>注意：</strong>${esc(c.note)}</div>` : ""}
              <div class="cmd-sub-title">指令通信时序图</div>
              ${renderSeqDiagram(getCmdSeqSpec(c), true)}
              <div class="cmd-sub-title">data 参数字段结构</div>
              ${renderFieldsTable(c.fields)}
              ${renderExtraTable(c)}
              <div class="cmd-sub-title">JSON 报文示例</div>
              ${renderCodeBox(c.example)}
            </div>
          </div>
        `).join("")}
      </div>
    `;
  };

  let mainContentHtml = "";
  if (usePagedMode) {
    if (activeProtoPage === 0) {
      mainContentHtml = summaryHtml;
    } else {
      mainContentHtml = renderCategoryBlock(COMMAND_CATEGORIES[activeProtoPage - 1]);
    }
  } else {
    const catsHtml = COMMAND_CATEGORIES.map(renderCategoryBlock).join("");
    mainContentHtml = `${q || state.protoFilter !== "ALL" ? "" : summaryHtml}${catsHtml || `<div class="card">当前筛选/搜索条件下没有匹配的协议指令。</div>`}`;
  }

  el.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <h2><span>eGate 协议 v1.2 详细层级手册</span> <span class="section-tag">HIERARCHY SPEC</span></h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${!q && state.protoFilter === "ALL" ? `<button type="button" class="btn-icon" onclick="toggleProtoShowAll()">${state.protoShowAll ? "📄 恢复分页" : "📖 展开全部分类"}</button>` : ""}
        <button type="button" class="btn-icon" onclick="expandAllCmds(true)">全部展开</button>
        <button type="button" class="btn-icon" onclick="expandAllCmds(false)">全部收起</button>
      </div>
    </div>

    <div class="filter-bar">
      ${filters.map(f => `<button class="chip-btn ${state.protoFilter === f.key ? "active" : ""}" onclick="setProtoFilter('${f.key}')">${esc(f.label)}</button>`).join("")}
    </div>

    ${!q && state.protoFilter === "ALL" ? `
      <div class="seq-pager-bar" style="margin-bottom:16px">
        <div class="seq-pager-top">
          <div style="font-size:13.5px;font-weight:800;color:var(--text-primary)">📑 协议层级树分页（总表 + 4大指令分类）</div>
          <div class="seq-nav-btns">
            <button type="button" class="btn-icon" onclick="stepProtoPage(-1)">◀ 上一页</button>
            <span class="seq-counter">${state.protoShowAll ? `全部 ${totalProtoPages} 页` : `${activeProtoPage + 1} / ${totalProtoPages}`}</span>
            <button type="button" class="btn-icon" onclick="stepProtoPage(1)">下一页 ▶</button>
          </div>
        </div>
        <div class="seq-tabs">
          ${protoTabs.map(t => `<button type="button" class="seq-tab-btn ${!state.protoShowAll && activeProtoPage === t.idx ? "active" : ""}" onclick="selectProtoPage(${t.idx})">${esc(t.label)}</button>`).join("")}
        </div>
      </div>
    ` : ""}

    ${mainContentHtml}
  `;

  if (typeof annotateGlossaryTerms === "function") annotateGlossaryTerms(el);
}

function setProtoFilter(key) {
  state.protoFilter = key;
  renderProtocol();
}

function expandAllCmds(open) {
  document.querySelectorAll("#view-protocol .cmd-card").forEach(el => {
    el.classList.toggle("open", open);
  });
}

function toggleCategory(catId) {
  const cards = document.querySelectorAll(`#${catId} .cmd-card`);
  const anyClosed = Array.from(cards).some(c => !c.classList.contains("open"));
  cards.forEach(c => c.classList.toggle("open", anyClosed));
}

function jumpPdf(pageNum) {
  state.pdfShowAll = false;
  state.pdfPage = pageNum;
  switchView("pdfpages");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- 视图 4：PDF 原文 24 页分页浏览 ---------- */
function formatPdfHeading(heading) {
  const commandId = /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g;
  return heading.replace(commandId, id => {
    const command = CMD_MAP[id];
    return command ? `${id} ${command.cnName}` : id;
  });
}

function renderSinglePdfPage(pgObj) {
  const blocksHtml = pgObj.blocks.map(b => {
    const title = esc(formatPdfHeading(b.title));
    if (b.type === "history") {
      return `
        <div class="pdf-block">
          <h4>${title}</h4>
          <div class="tbl-wrap">
            <table>
              <thead><tr><th>Update Date</th><th>Update Content</th><th>Updated By</th></tr></thead>
              <tbody>
                ${PDF_UPDATE_HISTORY.map(h => `<tr><td class="mono">${esc(h.date)}</td><td>${esc(h.content)}</td><td>${esc(h.author)}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
    if (b.type === "text") {
      return `
        <div class="pdf-block">
          <h4>${title}</h4>
          <div class="callout callout-info" style="white-space:pre-line">${esc(b.text)}</div>
        </div>
      `;
    }
    if (b.type === "note") {
      return `<div class="pdf-block"><div class="callout callout-warn">${title}</div></div>`;
    }
    if (b.type === "code") {
      return `<div class="pdf-block"><h4>${title}</h4>${renderCodeBox(b.code)}</div>`;
    }
    if (b.type === "envelope") {
      const rows = ENVELOPE_FIELDS.slice(b.slice[0], b.slice[1]);
      return `<div class="pdf-block"><h4>${title}</h4>${renderFieldsTable(rows)}</div>`;
    }
    if (b.type === "cmdtable") {
      const list = PDF_CMD_ORDER.slice(b.slice[0], b.slice[1]).map(id => CMD_MAP[id]);
      return `
        <div class="pdf-block">
          <h4>${title}</h4>
          <div class="tbl-wrap">
            <table>
              <thead><tr><th>Command Type</th><th>Required</th><th>Description</th></tr></thead>
              <tbody>
                ${list.map(c => `
                  <tr style="cursor:pointer" onclick="navigateTo({view:'protocol', cmdId:'${c.id}'})">
                    <td class="mono" style="font-weight:700;color:var(--accent-blue)">${esc(c.id)}</td>
                    <td>${esc(c.required)}</td>
                    <td>${esc(c.cnName)} — ${esc(c.summary)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
    if (b.type === "cmdslice") {
      const cmd = CMD_MAP[b.cmdId];
      if (!cmd) return "";
      const fields = (b.fieldRange && b.fieldRange.length === 2)
        ? cmd.fields.slice(b.fieldRange[0], b.fieldRange[1])
        : [];
      let mrzExtra = "";
      if (b.cmdId === "EVENT_PASSPORT" && pgObj.page === 17) {
        mrzExtra = `
          <div class="cmd-sub-title">mrz object structure</div>
          ${renderFieldsTable([
            { name: "line1", type: "string", req: "Yes", desc: "MRZ line 1" },
            { name: "line2", type: "string", req: "Yes", desc: "MRZ line 2" }
          ])}
        `;
      }
      return `
        <div class="pdf-block">
          <h4>${title}</h4>
          ${fields.length ? renderFieldsTable(fields) : ""}
          ${mrzExtra}
          ${b.showExtra ? renderExtraTable(cmd) : ""}
          ${b.showExample ? `<div class="cmd-sub-title">Data Example</div>${renderCodeBox(cmd.example)}` : ""}
        </div>
      `;
    }
    return "";
  }).join("");

  const linksHtml = pgObj.cmds.length
    ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
         <span style="font-size:12px;color:var(--text-muted)">本页涉及指令：</span>
         ${pgObj.cmds.map(id => `<button class="chip-btn" onclick="navigateTo({view:'protocol', cmdId:'${id}'})">${esc(id)}</button>`).join("")}
       </div>`
    : "";

  return `
    <article class="pdf-sheet" id="pdf-page-${pgObj.page}">
      <div class="pdf-sheet-header">
        <span>eGate Peripheral TCP Communication Protocol v1.2</span>
        <span>CHAPTER: ${esc(formatPdfHeading(pgObj.chapter))}</span>
      </div>
      ${blocksHtml}
      ${linksHtml}
      <div class="pdf-sheet-footer">
        <span>evolve · Host Computer TCP Protocol</span>
        <span>Page ${pgObj.page} of 24</span>
      </div>
    </article>
  `;
}

function renderPdfView() {
  const el = document.getElementById("view-pdfpages");
  const cur = PDF_PAGES.find(p => p.page === state.pdfPage) || PDF_PAGES[0];

  const sheetsHtml = state.pdfShowAll
    ? PDF_PAGES.map(renderSinglePdfPage).join("")
    : renderSinglePdfPage(cur);

  el.innerHTML = `
    <div class="pdf-toolbar">
      <div class="pdf-nav-row">
        <div>
          <strong style="font-size:15px">PDF 原文 24 页分页阅读器</strong>
          <span class="badge b-blue" style="margin-left:8px">${state.pdfShowAll ? "全 24 页连续模式" : `第 ${cur.page} / 24 页`}</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn-icon" onclick="stepPdfPage(-1)" ${state.pdfShowAll || cur.page <= 1 ? "disabled" : ""}>◀ 上一页</button>
          <button class="btn-icon" onclick="stepPdfPage(1)" ${state.pdfShowAll || cur.page >= 24 ? "disabled" : ""}>下一页 ▶</button>
          <button class="chip-btn ${state.pdfShowAll ? "active" : ""}" onclick="togglePdfAll()">${state.pdfShowAll ? "切换为单页翻页" : "展开全部 24 页连续浏览"}</button>
        </div>
      </div>
      <div class="pdf-pager-grid">
        ${PDF_PAGES.map(p => `
          <button class="pg-num-btn ${!state.pdfShowAll && p.page === cur.page ? "active" : ""}"
            title="P${p.page}: ${esc(formatPdfHeading(p.chapter))}"
            onclick="selectPdfPage(${p.page})">P${p.page}</button>
        `).join("")}
      </div>
    </div>
    ${sheetsHtml}
  `;
  if (typeof annotateGlossaryTerms === "function") annotateGlossaryTerms(el);
}

function selectPdfPage(num) {
  state.pdfShowAll = false;
  state.pdfPage = num;
  renderPdfView();
}

function stepPdfPage(delta) {
  const next = Math.max(1, Math.min(24, state.pdfPage + delta));
  selectPdfPage(next);
}

function togglePdfAll() {
  state.pdfShowAll = !state.pdfShowAll;
  renderPdfView();
}

/* ---------- 视图 5：差异对照与代码隐患 ---------- */
function renderDiff() {
  const el = document.getElementById("view-diff");
  el.innerHTML = `
    <div class="section-head" id="sec-diff-table" style="margin-top:0">
      <h2><span>三方资料差异对照矩阵（中文 v1 vs 英文 v1.2 vs Demo 源码）</span> <span class="section-tag">9 项重点差异</span></h2>
    </div>
    <div class="card">
      <div class="tbl-wrap">
        <table>
          <thead><tr><th>对比项</th><th>中文旧版 (.md)</th><th>英文新版 (PDF v1.2)</th><th>IPCDemo 源码实际实现</th><th>联调建议</th></tr></thead>
          <tbody>
            ${DIFF_ITEMS.map(d => `
              <tr>
                <td style="font-weight:700">${esc(d.item)}</td>
                <td>${esc(d.cnV1)}</td>
                <td>${esc(d.pdfV12)}</td>
                <td>${esc(d.demoCode)}</td>
                <td><span class="badge ${d.level === "danger" ? "b-rose" : d.level === "warn" ? "b-amber" : "b-blue"}" style="white-space:normal;border-radius:6px">${esc(d.advice)}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="section-head" id="sec-code-bugs">
      <h2><span>IPCDemo 源码已发现隐患清单</span> <span class="section-tag">4 项问题定位</span></h2>
    </div>
    <div class="grid-2">
      ${CODE_BUGS.map(b => `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
            <strong style="font-size:14.5px">${esc(b.title)}</strong>
            <span class="badge b-rose">${esc(b.severity)}</span>
          </div>
          <div class="mono" style="font-size:12px;color:var(--accent-blue);margin-bottom:8px">位置：${esc(b.loc)}</div>
          <p class="file-detail" style="margin:0 0 10px">${esc(b.desc)}</p>
          <div class="callout callout-info" style="margin:0"><strong>修复方向：</strong>${esc(b.fix)}</div>
        </div>
      `).join("")}
    </div>

    ${renderSeqDiagram({
      title: "隐患复现时序图 · RunLog 跨线程异常与 4096B 大报文半包截断",
      subtitle: "二开必修故障链路",
      actors: ["EV (33) 发送端", "TcpClientHelper (4096B)", "FormMain (Parse/Log)", "WinForms UI 线程"],
      steps: [
        { note: "风险链路 A：跨线程 Invoke 参数不匹配" },
        { from: 0, to: 1, label: "任意下发回复或主动事件", type: "evt" },
        { from: 1, to: 2, label: "后台线程回调 MessageReceived → RunLog(obj)", type: "evt" },
        { from: 2, to: 3, label: "Invoke(Action<string,string>, message) 少传第2参 → 异常!", type: "err" },
        { note: "风险链路 B：外设 Base64 大图超过 4096B 产生半包" },
        { from: 0, to: 1, label: "发送 EVENT_ID_CARD / PASSPORT (>10KB Base64)", type: "evt" },
        { from: 1, to: 2, label: "ReadAsync 仅读前 4096B 残缺 JSON 直接交给 MultJsonParse", type: "err" },
        { from: 2, to: 2, label: "抛出 JsonReaderException，后续第 2 包同样残缺失败", type: "err" }
      ]
    })}
  `;
  if (typeof annotateGlossaryTerms === "function") annotateGlossaryTerms(el);
}

/* ---------- 视图切换与全局搜索 ---------- */
function switchView(viewName) {
  state.activeView = viewName;
  document.querySelectorAll(".view-tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
  document.querySelectorAll(".view-panel").forEach(p => {
    p.classList.toggle("active", p.id === "view-" + viewName);
  });
  document.querySelectorAll(".tree-l1-btn").forEach(btn => {
    btn.classList.toggle("active", btn.parentElement.dataset.navView === viewName);
  });
}

function handleSearch(val) {
  state.searchQuery = val;
  const q = val.trim();
  document.getElementById("searchClear").classList.toggle("visible", !!q);
  const banner = document.getElementById("searchBanner");
  if (q) {
    const cmdMatches = COMMANDS_DATA.filter(c =>
      (c.id + c.cnName + c.summary + c.example + (c.note || "") + c.fields.map(f => f.name + f.desc).join(" ")).toLowerCase().includes(q.toLowerCase())
    ).length;
    const fileMatches = FILE_GROUPS.flatMap(g => g.items).filter(it =>
      (it.path + it.role + it.detail + it.tags.join(" ")).toLowerCase().includes(q.toLowerCase())
    ).length;
    document.getElementById("searchBannerText").textContent = `关键字 “${q}” 检索结果：匹配 ${cmdMatches} 条协议指令、${fileMatches} 个工程文件。`;
    banner.classList.add("visible");
    if (state.activeView === "prereq" || state.activeView === "overview" || state.activeView === "pdfpages" || state.activeView === "diff") {
      if (cmdMatches > 0 || fileMatches > 0) {
        switchView(cmdMatches >= fileMatches ? "protocol" : "files");
      }
    }
  } else {
    banner.classList.remove("visible");
  }
  renderFiles();
  renderProtocol();
}

/* =========================================================
 * 12. 全笔记名词字典、虚线下划线标注与可移动悬浮球系统
 * ========================================================= */
const GLOSSARY_TERMS = [
  {
    id: "term-egate",
    term: "eGate",
    aliases: ["eGate"],
    cat: "硬件与通道",
    full: "Electronic Self-Service Border Gate（智能互锁通关闸机系统）",
    desc: "本项目新加坡现场部署的智能通道闸机硬件及控制架构体系。作为 TCP Server（协议端口 18002），统一管理 Door A/B 两扇门、传感器区域及证件/生物特征外设。"
  },
  {
    id: "term-ipc",
    term: "IPC",
    aliases: ["IPC", "上位机"],
    cat: "硬件与通道",
    full: "Industrial PC（上位机 / 业务控制主机）",
    desc: "运行业务软件或 IPCDemo 的工控主机，在协议中固定地址 source/target = 1。通信架构上作为 TCP Client 主动连接闸机主控，负责业务核验、下发开门/声光指令与接收事件。"
  },
  {
    id: "term-ev",
    term: "EV / MQ",
    aliases: ["EV", "MQ", "下位机", "闸机主控"],
    cat: "硬件与通道",
    full: "闸机下位机主控板 / 控制网关节点（address = 33）",
    desc: "负责驱动电机门体、采集红外/雷达传感器及汇聚外设模块的闸机控制器，固定地址为 33。PDF v1.2 中同时出现 EV 与 MQ 两种指代，均表示同一主控服务节点（TCP Server）。"
  },
  {
    id: "term-door-ab",
    term: "Door A / Door B",
    aliases: ["Door A", "Door B", "DOOR A", "DOOR B"],
    cat: "硬件与通道",
    full: "通道两端门扇（doorId = 1 为入口门 A，doorId = 2 为出口门 B）",
    desc: "双门通道的两扇物理门。正向通行由 Door A 进入核验区、经 Door B 离开；反向通行由 Door B 进、Door A 出。仅 Door A 支持 SET_FR_MODE 人脸核验模式配置。"
  },
  {
    id: "term-interlock",
    term: "AB 双门互锁",
    aliases: ["双门互锁", "互锁", "Mantrap"],
    cat: "硬件与通道",
    full: "Interlock / Mantrap（防尾随单人互锁机制）",
    desc: "同一时间只允许通道两端的 Door A 与 Door B 之一打开，待旅客通过且安全区检测合法后再开启出口门，防止多人尾随或直接穿行（对应 SET_MODE 的 mode=1）。"
  },
  {
    id: "term-zones",
    term: "三大通道区域",
    aliases: ["探测区", "核验区", "安全区", "SAFETY_ZONE"],
    cat: "硬件与通道",
    full: "入口探测区 · 中间核验区 · 防夹安全区（Safety Zone）",
    desc: "通道自入口向内的三级传感器区段：探测区感知人员靠近触发 ENTER；核验区供旅客刷证/核验人脸；安全区在门扇运动轨迹内进行防夹红外保护，清场后触发 CLEARED。"
  },
  {
    id: "term-normal",
    term: "Normal 模式",
    aliases: ["Normal"],
    cat: "硬件与通道",
    full: "Normal Mode（标准常规通行模式）",
    desc: "相对于 Mantrap 严格互锁的常规通道工作模式（SET_MODE 中 mode=0）；另在 OPEN_DOOR 指令中 mode=1 表示常开维护状态（Keep Open）。"
  },
  {
    id: "term-cardless",
    term: "Cardless",
    aliases: ["Cardless", "无感通行", "无证通行"],
    cat: "人证与外设",
    full: "Cardless Mode（无刷卡 / 纯人脸通行策略）",
    desc: "通道无需刷实体证件或二维码，旅客接近后直接凭前端生物特征识别（FR）完成身份放行的通行策略配置。"
  },
  {
    id: "term-potd",
    term: "POTD",
    aliases: ["POTD"],
    cat: "人证与外设",
    full: "Pass On The Door（Door A 专属人脸核验子模式，fr_mode = 3）",
    desc: "SET_FR_MODE（PDF P9）定义的三档人脸模式之一：1=NoFR（不启用）、2=1:1（人证核验）、3=POTD（门体联动快速刷脸模式），仅对 Door A（doorId=1）生效。"
  },
  {
    id: "term-fr",
    term: "FR",
    aliases: ["FR"],
    cat: "人证与外设",
    full: "Facial Recognition（人脸识别模组/核验模式）",
    desc: "用于旅客人像抓拍、活体防伪与 1:1/1:N 比对的视觉子系统。通道参数可通过 SET_FR_MODE（NoFR / 1:1 / POTD）动态切换。"
  },
  {
    id: "term-mrz",
    term: "MRZ",
    aliases: ["MRZ"],
    cat: "人证与外设",
    full: "Machine Readable Zone（国际护照机读码区）",
    desc: "位于护照资料页底部的 2 行（TD3）OCR 标准编码字符区。EVENT_PASSPORT_READ 事件通过 mrz、mrz1、mrz2 等字段将解析后的机读码与护照头像一同上报上位机。"
  },
  {
    id: "term-wsq",
    term: "WSQ",
    aliases: ["WSQ"],
    cat: "人证与外设",
    full: "Wavelet Scalar Quantization（小波标量量化指纹图像标准）",
    desc: "出入境与公安系统通用的指纹有损压缩图像标准。协议外设事件 EVENT_FINGERPRINT_CAPTURED 中会携带 Base64 编码的 WSQ/BMP 指纹图像供上位机核验。"
  },
  {
    id: "term-scores",
    term: "人脸三项核验分值",
    aliases: ["quality_score", "liveness_score", "similarity_score", "活体检测"],
    cat: "人证与外设",
    full: "图像质量分 · 活体检测分 · 人脸比对相似度分",
    desc: "生物特征上报的核心量化指标：quality_score 评估人脸清晰度与角度，liveness_score 校验是否为真人防翻拍（活体检测），similarity_score 表示当前人脸与证件底库照片的匹配相似度。"
  },
  {
    id: "term-lidar",
    term: "Lidar",
    aliases: ["Lidar", "红外对射"],
    cat: "硬件与通道",
    full: "Light Detection and Ranging（激光雷达/红外通行传感器）",
    desc: "部署于通道顶侧与门框的测距及红外光幕传感矩阵，用于精准统计通道区域人数（EVENT_AREA_PERSON_COUNT）、区域占用百分比（0-100%）以及反尾随跟踪。"
  },
  {
    id: "term-buzzer",
    term: "Buzzer",
    aliases: ["Buzzer", "蜂鸣器"],
    cat: "硬件与通道",
    full: "声光提示蜂鸣器 / 语音播报单元",
    desc: "受 SET_BUZZER_STATUS 指令控制的声效告警模块，eGate v1.2 定义了 0~8 共 9 种预设音频编号（涵盖静音、迎宾、通行提示与告警长鸣）。"
  },
  {
    id: "term-bitmask",
    term: "位掩码",
    aliases: ["位掩码"],
    cat: "协议与报文",
    full: "Bitmask（按二进制位叠加控制多状态）",
    desc: "SET_LED_STATUS 控制多色灯时使用单个整数的低 4 位控制红/绿/黄/蓝灯亮灭：绿=1(0001)、红=2(0010)、黄=4(0100)、蓝=8(1000)，相加即可组合亮灯（如 12=黄+蓝）。"
  },
  {
    id: "term-base64",
    term: "Base64",
    aliases: ["Base64"],
    cat: "协议与报文",
    full: "Base64 二进制文本编码格式",
    desc: "将身份证头像、护照扫描图、指纹 WSQ、虹膜及人脸抓拍图片转为纯 ASCII 字符串直接内嵌于 JSON 报文传输。单包常达 10KB-100KB 以上，极易触发网关读流 TCP 半包问题。"
  },
  {
    id: "term-envelope",
    term: "通用信封路由字段",
    aliases: ["target", "source", "billno"],
    cat: "协议与报文",
    full: "eGate JSON 顶层协议信封关键字",
    desc: "每条 JSON 协议包顶层包含 cmd（指令名）、target（接收方节点地址）、source（发送方节点地址）与 data；部分业务/指令附带 billno 流水号用于请求响应或交易闭环关联。"
  },
  {
    id: "term-heartbeat",
    term: "HEART_BEAT",
    aliases: ["HEART_BEAT"],
    cat: "协议与报文",
    full: "TCP 长连接心跳保活指令",
    desc: "上位机或双端周期性互相发送的空负载保活报文，用于确认网络链路健康存活并快速检测硬件掉线断网。"
  },
  {
    id: "term-clear-alarm",
    term: "CLEAR_ALARM",
    aliases: ["CLEAR_ALARM"],
    cat: "协议与报文",
    full: "复位 / 清除通道告警指令（IPC → EV）",
    desc: "当通道触发 EVENT_MANTRAP（尾随）或 EVENT_BREAK_IN（非法闯入）后，由现场人工确认异常排除后下发该指令恢复通道正常锁闭状态并关闭声光警报。"
  },
  {
    id: "term-break-in",
    term: "BREAK_IN",
    aliases: ["BREAK_IN", "非法闯入"],
    cat: "硬件与通道",
    full: "EVENT_BREAK_IN（强行冲关 / 未授权闯入告警）",
    desc: "当未下发合法放行命令而检测到门扇被强行推开或人员翻越闯入时，下位机 EV 立即上报的高优先级安防事件。"
  },
  {
    id: "term-sticky-pack",
    term: "TCP 粘包",
    aliases: ["TCP 粘包", "粘包"],
    cat: "协议与报文",
    full: "TCP Stream Packet Coalescing（多条 JSON 报文粘连接收）",
    desc: "因 eGate 协议无固定帧头和换行符分隔，短时间内连续下发或上报的两条 JSON（如 {\"cmd\":\"OPEN_DOOR\"}{\"cmd\":\"EVENT_ENTER\"}）会被 TCP 层合并成一段字节流送达，必须按花括号深度拆分。"
  },
  {
    id: "term-half-pack",
    term: "TCP 半包",
    aliases: ["TCP 半包", "半包"],
    cat: "协议与报文",
    full: "TCP Fragmentation（单条超长 JSON 被分片截断接收）",
    desc: "单条报文体积大于接收缓冲区（IPCDemo 仅固定 4096 字节）或被网络 MTU 拆分时，一次 ReadAsync 只拿到残缺 JSON 前半段，必须做累积缓冲区拼接完整大括号后再反序列化。"
  },
  {
    id: "term-ipcdemo",
    term: "IPCDemo",
    aliases: ["IPCDemo"],
    cat: "Demo 源码",
    full: "新加坡项目配套 C# WinForms 上位机联调演示工程",
    desc: "基于 .NET Framework 4.6.1/4.8 构建的现场测试客户端源码包（位于 业务与技术资料库/IPCDemo.20261202/），演示了建连、门控开关、LED 掩码调试与人流计数。"
  },
  {
    id: "term-reg-client",
    term: "REG_CLIENT",
    aliases: ["REG_CLIENT"],
    cat: "Demo 源码",
    full: "IPCDemo 私有扩展注册指令（PDF 未收录）",
    desc: "仅在 C# IPCDemo 源码（FormMain.cs / RegClientRequest.cs）中出现：建连后主动携带 client_id 上报网关完成客户端身份注册，在官方 PDF v1.2 文档中未定义。"
  },
  {
    id: "term-multjson",
    term: "MultJsonParse",
    aliases: ["MultJsonParse"],
    cat: "Demo 源码",
    full: "多段相连 JSON 拆分解析类（IPCDemo/MultJsonParse.cs）",
    desc: "Demo 核心工具类：通过遍历字符跟踪花括号嵌套层数，把粘连在同一字符串里的多段 JSON 报文逐一提取并转换为 List<JObject>，从而化解常规 TCP 短包粘包问题。"
  },
  {
    id: "term-tcphelper",
    term: "TcpClientHelper",
    aliases: ["TcpClientHelper"],
    cat: "Demo 源码",
    full: "异步 TCP 客户端封装类（IPCDemo/TcpClientHelper.cs）",
    desc: "封装 System.Net.Sockets.TcpClient 与后台 ReceiveLoopAsync 收包循环。目前每次只按 4096B 读流直接触发回调，遇到含 Base64 大图的外设事件时存在半包解析风险。"
  },
  {
    id: "term-winforms",
    term: "WinForms 跨线程刷新",
    aliases: ["WinForms", "InvokeRequired", "Control.Invoke"],
    cat: "Demo 源码",
    full: "Windows Forms UI 线程安全调度机制",
    desc: "TCP 网络异步读取回调运行在后台工作线程，若直接修改界面 Label/RichTextBox 会抛跨线程异常，必须检查 InvokeRequired 并用 Control.Invoke 封送回 UI 主线程（FormMain.RunLog 存在参数传少隐患）。"
  },
  {
    id: "term-newtonsoft",
    term: "Newtonsoft.Json",
    aliases: ["Newtonsoft.Json"],
    cat: "Demo 源码",
    full: "Json.NET（IPCDemo 核心序列化/反序列化三方依赖库）",
    desc: "负责 C# Model 实体（BaseCommand<T> 等）与 JSON 报文字符串之间的相互转换，支持动态 JObject 结构路由识别不同 cmd。"
  },
  {
    id: "term-appconfig",
    term: "App.config",
    aliases: ["App.config", "ServerIP", "ServerPort"],
    cat: "Demo 源码",
    full: ".NET 应用程序配置文件（含网关地址与端口配置）",
    desc: "IPCDemo 中用于存储 ServerIP 与 ServerPort 的 XML 配置。源码内置默认端口为 17001，而最新 PDF v1.2 协议标准规定网关监听端口为 18002，现场调试前请核对对齐。"
  },
  {
    id: "term-open-door",
    term: "OPEN_DOOR / CLOSE_DOOR",
    aliases: ["OPEN_DOOR", "CLOSE_DOOR"],
    cat: "协议与报文",
    full: "通道门扇开关控制核心指令（IPC → EV，PDF P4-P5）",
    desc: "OPEN_DOOR 用于按 doorId（1=Door A, 2=Door B）及通行模式放行开门（含 Normal=0 与常开维护=1 等参数，PDF v1.2 在 Door A 侧还扩展了 fr_mode）；CLOSE_DOOR 用于指令关门闭锁。"
  },
  {
    id: "term-set-led",
    term: "SET_LED_STATUS",
    aliases: ["SET_LED_STATUS"],
    cat: "协议与报文",
    full: "8 组通道状态灯位掩码控制指令（PDF P6-P7）",
    desc: "通过指定灯组编号 led（1~8）及颜色状态掩码 status（1-3,5-7 支持红绿 0/1/2/3；4 与 8 支持红黄绿蓝 4 位组合 0~15），精准控制闸机引导与告警灯光。"
  },
  {
    id: "term-set-buzzer",
    term: "SET_BUZZER_STATUS",
    aliases: ["SET_BUZZER_STATUS"],
    cat: "协议与报文",
    full: "9 组内置声音与蜂鸣报警控制指令（PDF P14）",
    desc: "按内置音频编号（0~8）控制下位机播放提示音、迎宾语音或违规闯入/尾随蜂鸣报警声。"
  },
  {
    id: "term-set-mode",
    term: "SET_MODE / SET_FR_MODE",
    aliases: ["SET_MODE", "SET_FR_MODE", "SET_PASS_MODEL"],
    cat: "协议与报文",
    full: "通道互锁模式、人脸策略与通行方向控制指令",
    desc: "SET_MODE 切换常规（0）与 Mantrap 防尾随互锁（1）；SET_PASS_MODEL 配置正向/反向/双向允许策略；SET_FR_MODE 设置 Door A 的人脸核验策略（1=NoFR, 2=1:1, 3=POTD）。"
  },
  {
    id: "term-event-mantrap",
    term: "EVENT_MANTRAP",
    aliases: ["EVENT_MANTRAP", "尾随"],
    cat: "硬件与通道",
    full: "双人跟随 / 异常尾随侵入事件（EV → IPC，PDF P10）",
    desc: "当传感器探测到多人同时尾随挤入同一节互锁区间或未经独立放行跟随前人通过时，闸机主控触发并上报的高级别安防告警，通常需人工处置后发 CLEAR_ALARM 解除。"
  },
  {
    id: "term-area-count",
    term: "EVENT_AREA_PERSON_COUNT",
    aliases: ["EVENT_AREA_PERSON_COUNT", "区域占位"],
    cat: "协议与报文",
    full: "基于红外与激光雷达的区域人数统计事件（PDF P23-P24）",
    desc: "由主控实时汇总通道内部各探测子区当前人数、通道总容量状态及区域占位比例并推送至上位机，支撑客流分析与防尾随判定。"
  },
  {
    id: "term-count-sync",
    term: "EVENT_COUNT_SYNC",
    aliases: ["EVENT_COUNT_SYNC"],
    cat: "Demo 源码",
    full: "IPCDemo 私有双门通行人数同步事件（PDF 未收录）",
    desc: "仅见于新加坡 C# IPCDemo 源码的统计事件，携带 doorId、enterTotal、leaveTotal 刷新窗体界面上 Door A / Door B 的进入与离开人数计数器。"
  },
  {
    id: "term-id-passport",
    term: "二代证与护照外设读取",
    aliases: ["身份证", "护照", "二维码"],
    cat: "人证与外设",
    full: "eGate Optional Peripheral Events（外设证件自动采集上报）",
    desc: "PDF v1.2（2026-09-12 新增）支持下位机挂接居民身份证阅读器、国际护照 OCR 扫描仪（含 MRZ）及 QR 二维码读头，通过 EVENT_ID_CARD_READ / EVENT_PASSPORT_READ / EVENT_QR_CODE 推送全量信息与 Base64 头像。"
  },
  {
    id: "term-bio-periph",
    term: "指纹与虹膜生物采集",
    aliases: ["指纹", "虹膜"],
    cat: "人证与外设",
    full: "Fingerprint (WSQ) & Iris Biometric Capture",
    desc: "通道搭载指纹采集仪与虹膜采集模组，采集成功后触发 EVENT_FINGERPRINT_CAPTURED 或 EVENT_IRIS_CAPTURED，分别携带 WSQ 指纹图像与双目/单目虹膜 Base64 数据供后端比对。"
  },
  {
    id: "term-netstream",
    term: "NetworkStream / ReadAsync",
    aliases: ["NetworkStream", "ReadAsync", "SendAsync"],
    cat: "Demo 源码",
    full: ".NET 异步 TCP 字节流读写底层接口",
    desc: "TcpClientHelper 通过 NetworkStream.ReadAsync(buffer, 0, 4096) 持续监听网关下发字节流，通过 SendAsync 异步写入 UTF-8 JSON 指令；固定 4096 字节直接解码正是产生半包截断隐患的根因。"
  },
  {
    id: "term-jobject-runlog",
    term: "JObject / RunLog",
    aliases: ["JObject", "RunLog"],
    cat: "Demo 源码",
    full: "动态 JSON 对象路由与界面日志函数（FormMain.cs）",
    desc: "FormMain 利用 Newtonsoft.Json 解析所得的 List<JObject> 提取 cmd 字段分派到各处理函数；并在多处调用 RunLog 打印收发日志（其中某单参重载调用 Action<string, string> 存在 Invoke 参数数目不匹配隐患）。"
  }
];

const GLOSSARY_MAP = Object.fromEntries(GLOSSARY_TERMS.map(t => [t.id, t]));
const GLOSSARY_ASCII_RE = /^[A-Za-z0-9_.\s:/-]+$/;
const GLOSSARY_WORD_CHAR_RE = /[A-Za-z0-9_]/;
const GLOSSARY_ALIAS_ENTRIES = GLOSSARY_TERMS
  .flatMap(t => (t.aliases || [t.term]).map(alias => ({
    alias,
    termId: t.id,
    isAscii: GLOSSARY_ASCII_RE.test(alias),
    exactCase: /^[A-Z0-9_]+$/.test(alias) && alias.length <= 4
  })))
  .sort((a, b) => b.alias.length - a.alias.length);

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
        const prevCh = idx > 0 ? text[idx - 1] : "";
        const nextCh = idx + entry.alias.length < text.length ? text[idx + entry.alias.length] : "";
        if ((prevCh && GLOSSARY_WORD_CHAR_RE.test(prevCh)) || (nextCh && GLOSSARY_WORD_CHAR_RE.test(nextCh))) {
          ok = false;
        }
      }
      if (ok) {
        if (!best || idx < best.idx || (idx === best.idx && entry.alias.length > best.len)) {
          best = { idx, len: entry.alias.length, termId: entry.termId };
        }
        break;
      }
      idx = hay.indexOf(needle, idx + 1);
    }
  }
  return best;
}

function annotateGlossaryTerms(rootEl) {
  if (!rootEl) return;
  const skipSelector = "script, style, pre, code, svg, button, a, input, select, textarea, option, label, .term-hint, .no-glossary, .seq-pager-bar, .sidebar, .topbar, .glossary-fab, .glossary-drawer, .term-tooltip";
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const p = node.parentElement;
      if (!p || p.closest(skipSelector)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const textNodes = [];
  let curNode;
  while ((curNode = walker.nextNode())) textNodes.push(curNode);

  for (let i = 0; i < textNodes.length; i++) {
    const tNode = textNodes[i];
    const text = tNode.nodeValue;
    let cursor = 0;
    let firstMatch = findNextGlossaryMatch(text, 0);
    if (!firstMatch) continue;

    const frag = document.createDocumentFragment();
    let match = firstMatch;
    while (match) {
      if (match.idx > cursor) {
        frag.appendChild(document.createTextNode(text.slice(cursor, match.idx)));
      }
      const span = document.createElement("span");
      span.className = "term-hint";
      span.dataset.term = match.termId;
      span.textContent = text.slice(match.idx, match.idx + match.len);
      frag.appendChild(span);
      cursor = match.idx + match.len;
      match = findNextGlossaryMatch(text, cursor);
    }
    if (cursor < text.length) {
      frag.appendChild(document.createTextNode(text.slice(cursor)));
    }
    if (tNode.parentNode) {
      tNode.parentNode.replaceChild(frag, tNode);
    }
  }
}

function renderGlossaryDrawer() {
  const catBar = document.getElementById("glossaryCatBar");
  const listEl = document.getElementById("glossaryList");
  const badgeEl = document.getElementById("glossaryCountBadge");
  if (badgeEl) badgeEl.textContent = String(GLOSSARY_TERMS.length);
  if (!catBar || !listEl) return;

  const cats = ["ALL", "硬件与通道", "协议与报文", "人证与外设", "Demo 源码"];
  catBar.innerHTML = cats.map(c => `
    <button type="button" class="chip-btn ${state.glossaryCat === c ? "active" : ""}" onclick="setGlossaryCat('${c}')">${c === "ALL" ? `全部 (${GLOSSARY_TERMS.length})` : esc(c)}</button>
  `).join("");

  const q = state.glossaryQuery.trim().toLowerCase();
  const items = GLOSSARY_TERMS.filter(t => {
    if (state.glossaryCat !== "ALL" && t.cat !== state.glossaryCat) return false;
    if (q) {
      const hay = `${t.term} ${t.full} ${t.desc} ${(t.aliases || []).join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  listEl.innerHTML = items.length ? items.map(t => `
    <div class="glossary-item">
      <div class="glossary-item-top">
        <span class="glossary-item-name">${esc(t.term)}</span>
        <span class="badge b-blue">${esc(t.cat)}</span>
      </div>
      <div class="glossary-item-full">${esc(t.full)}</div>
      <p class="glossary-item-desc">${esc(t.desc)}</p>
    </div>
  `).join("") : `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:12.5px">未检索到匹配 “${esc(state.glossaryQuery)}” 的术语。</div>`;
}

function setGlossaryCat(cat) {
  state.glossaryCat = cat;
  renderGlossaryDrawer();
}

function toggleGlossaryDrawer(forceOpen) {
  const drawer = document.getElementById("glossaryDrawer");
  if (!drawer) return;
  const next = typeof forceOpen === "boolean" ? forceOpen : !state.glossaryOpen;
  state.glossaryOpen = next;
  drawer.classList.toggle("open", next);
  if (next) renderGlossaryDrawer();
}

function positionTermTooltip(tooltip, x, y) {
  const pad = 12;
  const rect = tooltip.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = x + 14;
  let top = y + 18;
  if (left + rect.width + pad > vw) left = Math.max(pad, vw - rect.width - pad);
  if (top + rect.height + pad > vh) top = Math.max(pad, y - rect.height - 14);
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
}

function initGlossarySystem() {
  renderGlossaryDrawer();

  const fab = document.getElementById("glossaryFab");
  const drawer = document.getElementById("glossaryDrawer");
  const closeBtn = document.getElementById("glossaryCloseBtn");
  const searchEl = document.getElementById("glossarySearchInput");
  const tooltip = document.getElementById("termTooltip");

  if (closeBtn) closeBtn.addEventListener("click", () => toggleGlossaryDrawer(false));
  if (searchEl) {
    searchEl.addEventListener("input", e => {
      state.glossaryQuery = e.target.value;
      renderGlossaryDrawer();
    });
  }

  // 可拖拽悬浮球（Pointer 事件，拖拽位移 <= 5px 触发点击打开字典）
  if (fab) {
    let dragging = false;
    let moved = false;
    let startX = 0, startY = 0, origLeft = 0, origTop = 0;

    const clampFabPos = (left, top) => {
      const r = fab.getBoundingClientRect();
      const maxLeft = Math.max(8, window.innerWidth - r.width - 8);
      const maxTop = Math.max(8, window.innerHeight - r.height - 8);
      return {
        left: Math.min(Math.max(8, left), maxLeft),
        top: Math.min(Math.max(8, top), maxTop)
      };
    };

    fab.addEventListener("pointerdown", e => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      dragging = true;
      moved = false;
      const rect = fab.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      fab.setPointerCapture(e.pointerId);
    });

    fab.addEventListener("pointermove", e => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 5) {
        moved = true;
        fab.classList.add("dragging");
      }
      if (moved) {
        const pos = clampFabPos(origLeft + dx, origTop + dy);
        fab.style.left = `${pos.left}px`;
        fab.style.top = `${pos.top}px`;
        fab.style.right = "auto";
        fab.style.bottom = "auto";
      }
    });

    const onPointerEnd = e => {
      if (!dragging) return;
      dragging = false;
      fab.classList.remove("dragging");
      if (fab.hasPointerCapture && fab.hasPointerCapture(e.pointerId)) {
        fab.releasePointerCapture(e.pointerId);
      }
      if (!moved) toggleGlossaryDrawer();
    };
    fab.addEventListener("pointerup", onPointerEnd);
    fab.addEventListener("pointercancel", onPointerEnd);

    fab.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleGlossaryDrawer();
      }
    });

    window.addEventListener("resize", () => {
      if (fab.style.left && fab.style.top) {
        const pos = clampFabPos(parseFloat(fab.style.left), parseFloat(fab.style.top));
        fab.style.left = `${pos.left}px`;
        fab.style.top = `${pos.top}px`;
      }
    });
  }

  // 全笔记虚线名词鼠标悬停 / 移出释义
  let activeHintEl = null;
  const showHintForEl = (hintEl, clientX, clientY) => {
    const info = GLOSSARY_MAP[hintEl.dataset.term];
    if (!info || !tooltip) return;
    if (activeHintEl && activeHintEl !== hintEl) activeHintEl.classList.remove("active");
    activeHintEl = hintEl;
    activeHintEl.classList.add("active");
    tooltip.innerHTML = `
      <div class="term-tooltip-head">
        <span class="term-tooltip-title">${esc(info.term)}</span>
        <span class="term-tooltip-cat">${esc(info.cat)}</span>
      </div>
      <div class="term-tooltip-full">${esc(info.full)}</div>
      <div class="term-tooltip-desc">${esc(info.desc)}</div>
    `;
    tooltip.classList.add("visible");
    positionTermTooltip(tooltip, clientX, clientY);
  };

  const hideTooltip = () => {
    if (activeHintEl) {
      activeHintEl.classList.remove("active");
      activeHintEl = null;
    }
    if (tooltip) tooltip.classList.remove("visible");
  };

  document.addEventListener("mouseover", e => {
    const hintEl = e.target && e.target.closest ? e.target.closest(".term-hint") : null;
    if (!hintEl) return;
    showHintForEl(hintEl, e.clientX, e.clientY);
  });

  document.addEventListener("mousemove", e => {
    if (!activeHintEl || !tooltip || !tooltip.classList.contains("visible")) return;
    positionTermTooltip(tooltip, e.clientX, e.clientY);
  });

  document.addEventListener("mouseout", e => {
    if (!activeHintEl) return;
    const fromHint = e.target && e.target.closest ? e.target.closest(".term-hint") : null;
    const toHint = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest(".term-hint") : null;
    if (fromHint && toHint !== activeHintEl) hideTooltip();
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      hideTooltip();
      if (state.glossaryOpen) toggleGlossaryDrawer(false);
    }
  });
}

function init() {
  renderSidebar();
  renderPrereq();
  renderOverview();
  renderFiles();
  renderProtocol();
  renderPdfView();
  renderDiff();
  initGlossarySystem();

  document.querySelectorAll(".view-tab").forEach(btn => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });
  document.querySelectorAll("#ticketLayoutSwitch button").forEach(button => {
    button.addEventListener("click", () => selectTicketLayout(button.dataset.layout));
  });

  const searchInput = document.getElementById("globalSearch");
  searchInput.addEventListener("input", e => handleSearch(e.target.value));
  document.getElementById("searchClear").addEventListener("click", () => {
    searchInput.value = "";
    handleSearch("");
  });
  document.getElementById("searchResetBtn").addEventListener("click", () => {
    searchInput.value = "";
    handleSearch("");
  });

  document.getElementById("themeToggle").addEventListener("click", () => {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    document.getElementById("themeToggle").textContent = next === "dark" ? "☀ 浅色" : "🌙 主题";
  });

  const toggleSidebar = () => {
    if (window.innerWidth <= 980) {
      document.getElementById("sidebar").classList.toggle("open");
    } else {
      const collapsed = document.body.classList.toggle("sidebar-collapsed");
      document.getElementById("mobileMenuBtn").textContent = collapsed ? "☰ 展开目录" : "☰ 收起目录";
    }
  };
  document.getElementById("mobileMenuBtn").addEventListener("click", toggleSidebar);
  document.getElementById("sidebarInnerCloseBtn").addEventListener("click", toggleSidebar);
}

init();

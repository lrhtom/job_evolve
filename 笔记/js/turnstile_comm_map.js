/* 通信思维导图 · 离线 SVG、报文详情、协议筛选和 3D 定位 */
(function () {
  "use strict";

  const { protocols, nodes, edges, overview, width, height } = window.TURNSTILE_COMM_DATA;
  const svg = document.getElementById("commMapSvg");
  const legend = document.getElementById("commLegend");
  const detail = document.getElementById("commDetail");
  const table = document.getElementById("commTableBody");
  const jump = document.getElementById("commJump");
  const layout = document.querySelector("#page-comm .comm-layout");
  const flow = document.getElementById("commFlow");
  const expandButton = document.getElementById("btnCommExpand");
  const detailButton = document.getElementById("btnCommDetails");
  const partsById = new Map(window.TURNSTILE_192_DATA.parts.map(part => [part.id, part]));
  const nodeById = new Map(nodes.map(node => [node.id, { w: 240, h: 56, ...node }]));
  const edgeById = new Map(edges.map(edge => [edge.id, edge]));
  const view = { x: 0, y: 0, w: width, h: height };
  const state = { initialized: false, filter: "all", edge: "e-ipc-linux", node: null, selectedPart: null, reading: false, sampleIndex: 0 };
  // 新增驱动板与采集板后，旧版绝对坐标不再适合当前拓扑。
  const layoutKey = "turnstile_comm_node_pos_v3";
  // 坐标原点只标记初始取景位置，四周各预留两个画布供拖动排版。
  const bounds = { left: -2 * width, right: 3 * width, top: -2 * height, bottom: 3 * height };

  function escapeHtml(value) {
    return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  }

  function partNumber(id) {
    return "#" + String(id).padStart(3, "0");
  }

  function linkTitle(edge) {
    let arrow = " → ";
    if (edge.undirected) arrow = " — ";
    else if (edge.both) arrow = " ↔ ";
    return nodeById.get(edge.from).title + arrow + nodeById.get(edge.to).title;
  }

  function visible(edge) {
    return state.filter === "all" || edge.proto === state.filter;
  }

  function connections(id) {
    return edges.filter(edge => visible(edge) && (edge.from === id || edge.to === id));
  }

  function restoreLayout() {
    try {
      const saved = JSON.parse(localStorage.getItem(layoutKey) || "{}");
      for (const node of nodeById.values()) {
        const pos = saved?.[node.id];
        if (Number.isFinite(pos?.x) && Number.isFinite(pos?.y) &&
            pos.x >= bounds.left && pos.x <= bounds.right &&
            pos.y >= bounds.top && pos.y <= bounds.bottom) {
          node.x = pos.x;
          node.y = pos.y;
        }
      }
    } catch {
      // file:// 可能禁用本地存储。当前页面内仍可拖动和复位。
    }
  }

  function saveLayout() {
    const positions = {};
    for (const { id, x, y } of nodeById.values()) positions[id] = { x, y };
    try {
      localStorage.setItem(layoutKey, JSON.stringify(positions));
    } catch {
      // 隐私模式下只保留本次布局。
    }
  }

  function resetNodes() {
    for (const { id, x, y } of nodes) Object.assign(nodeById.get(id), { x, y });
    saveLayout();
    resetView();
    draw();
  }

  // 同列设备从上下边缘接入，标签放在间隙中央。
  function verticalPath(a, b) {
    const sign = b.y > a.y ? 1 : -1;
    const start = a.y + sign * a.h / 2;
    const end = b.y - sign * b.h / 2;
    const y = (start + end) / 2;
    return { d: `M${a.x} ${start} C${a.x} ${y} ${b.x} ${y} ${b.x} ${end}`, x: (a.x + b.x) / 2, y };
  }

  // IPC 的上边缘同时连云端与交换机，交换机走右上方的独立通道。
  function switchPath(ipc, sw) {
    const start = ipc.x + 98;
    const end = sw.x - sw.w / 2;
    const y = ipc.y - ipc.h / 2;
    const bend = start + 54;
    const d = `M${start} ${y} V${y - 23} Q${start} ${y - 41} ${start + 18} ${y - 41}
      H${bend - 12} Q${bend} ${y - 41} ${bend} ${y - 53}
      V${sw.y + 12} Q${bend} ${sw.y} ${bend + 12} ${sw.y} H${end}`;
    return { d, x: (bend + 12 + end) / 2, y: sw.y };
  }

  // 硬件按各自的行接入独立端口。反向链路从主控出发，箭头随实际流向变化。
  function edgePath(edge) {
    const from = nodeById.get(edge.from);
    const to = nodeById.get(edge.to);
    if (edge.route === "vertical") return verticalPath(from, to);
    if (edge.route === "switch") return switchPath(from, to);

    const hub = from.hub ? from : to;
    const device = from.hub ? to : from;
    const sign = device.x < hub.x ? 1 : -1;
    const start = device.x + sign * device.w / 2;
    const end = hub.x - sign * hub.w / 2;
    const hubY = hub.y + edge.port;
    const offset = Math.min(84, Math.abs(end - start) * 0.5);
    const x = start + sign * offset;
    const y = device.y;
    // 标签之后先留出水平线，再弯向主控端口，避免长曲线压到下一行的标签。
    const gap = Math.abs(end - x);
    const bend = x + sign * Math.min(50, gap * 0.42);
    const inner = end - sign * Math.min(36, gap * 0.3);
    const outer = x + sign * Math.min(80, gap * 0.66);
    const d = from.hub
      ? `M${end} ${hubY} C${inner} ${hubY} ${outer} ${y} ${bend} ${y} H${start}`
      : `M${start} ${y} H${bend} C${outer} ${y} ${inner} ${hubY} ${end} ${hubY}`;
    return { d, x, y };
  }

  function drawEdge(edge) {
    const { d, x, y } = edgePath(edge);
    // 短标签收窄，给移动卡片和垂直箭头留出空间。
    const halfWidth = edge.tag.length <= 4 ? 45 : 62;
    const halfHeight = edge.route === "vertical" ? 12 : 15;
    const { color, bg } = protocols[edge.proto];
    const start = edge.both ? `marker-start="url(#cm-${edge.proto})"` : "";
    const end = edge.undirected ? "" : `marker-end="url(#cm-${edge.proto})"`;
    const dash = edge.illustration ? 'stroke-dasharray="7 5"' : "";
    const { type, candidates } = edge.receive;
    const title = escapeHtml([linkTitle(edge), edge.tag, scopeLabel(edge), type,
      candidates && "候选范围 · " + candidates].filter(Boolean).join(" · "));
    return `<g class="cm-edge" data-edge="${edge.id}" role="button" tabindex="0" aria-label="${title}">
      <title>${title}</title>
      <path d="${d}" stroke="transparent" stroke-width="16" fill="none"/>
      <path class="cm-line" d="${d}" stroke="${color}" fill="none" ${start} ${end} ${dash}/>
      <g transform="translate(${x} ${y})">
        <rect x="${-halfWidth}" y="${-halfHeight}" width="${halfWidth * 2}" height="${halfHeight * 2}" rx="${halfHeight}" fill="${bg}" stroke="${color}"/>
        <text y="5" text-anchor="middle" fill="${color}">${escapeHtml(edge.tag)}</text>
      </g>
    </g>`;
  }

  function drawNode(node) {
    const primary = edgeById.get(node.primary) || edges.find(edge => edge.from === node.id || edge.to === node.id);
    const { color, bg } = protocols[primary.proto];
    const { x, y, w, h } = node;
    const hub = node.hub ? `<text y="-24" class="cm-sub" fill="${color}">${node.hub}</text>` : "";
    const title = escapeHtml(node.title);
    return `<g class="cm-node" data-node="${node.id}" transform="translate(${x} ${y})"
        role="button" tabindex="0" aria-label="${title}" text-anchor="middle">
      <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="10"
        stroke="${color}" fill="${node.hub ? bg : "#fff"}"/>
      ${hub}
      <text y="${node.hub ? 6 : -3}" class="cm-title">${title}</text>
      <text y="${node.hub ? 29 : 17}" class="cm-sub" fill="#475569">${escapeHtml(node.sub)}</text>
    </g>`;
  }

  function draw() {
    const markers = Object.entries(protocols).map(([key, meta]) =>
      `<marker id="cm-${key}" markerWidth="10" markerHeight="10" refX="10" refY="5"
         orient="auto-start-reverse" markerUnits="userSpaceOnUse">
        <path d="M0 0 L10 5 L0 10 Z" fill="${meta.color}"/>
      </marker>`);
    svg.innerHTML = `<defs>${markers.join("")}</defs>` + edges.map(drawEdge).join("") +
      Array.from(nodeById.values(), drawNode).join("");
    highlight();
  }

  function mark(element, enabled, selected) {
    element.classList.toggle("cm-dim", !enabled);
    element.classList.toggle("cm-chosen", selected);
    element.setAttribute("tabindex", enabled ? "0" : "-1");
    element.setAttribute("aria-disabled", String(!enabled));
    element.setAttribute("aria-pressed", String(selected));
  }

  function highlight() {
    const current = edgeById.get(state.edge);
    for (const line of svg.querySelectorAll(".cm-edge")) {
      const edge = edgeById.get(line.dataset.edge);
      mark(line, visible(edge), edge === current);
    }
    for (const card of svg.querySelectorAll(".cm-node")) {
      const id = card.dataset.node;
      const linked = current && (current.from === id || current.to === id);
      mark(card, connections(id).length > 0, id === state.node || !!linked);
    }
    jump.value = state.edge || "";
    for (const row of table.rows) row.classList.toggle("cm-row-sel", row.dataset.edge === state.edge);
  }

  function renderLegend() {
    const all = { label: "全部", color: "#334155" };
    legend.innerHTML = Object.entries({ all, ...protocols }).map(([key, meta]) => {
      const count = key === "all" ? edges.length : edges.filter(edge => edge.proto === key).length;
      return `<button type="button" class="pill-btn" data-fp="${key}">
        <span class="pill-dot" style="background:${meta.color}"></span>${meta.label} ${count}</button>`;
    }).join("");
  }

  function scopeLabel(item) {
    if (item.scope) return item.scope;
    return item.illustration ? "路径示意" : "协议与程序";
  }

  function candidateHint(item) {
    const text = item.receive.candidates;
    if (!text) return "";
    return '<span class="cm-candidates"><b>候选</b> ' + escapeHtml(text) + '</span>';
  }

  function renderTable() {
    table.innerHTML = edges.filter(visible).map(edge => {
      const locate = edge.partId
        ? `<button type="button" class="pill-btn" data-go-3d="${edge.partId}">${partNumber(edge.partId)}</button>`
        : escapeHtml(edge.external || "外部服务");
      return `<tr data-edge="${edge.id}">
        <td><button type="button" class="cm-link">${escapeHtml(linkTitle(edge))}</button></td>
        <td style="color:${protocols[edge.proto].color}">${escapeHtml(edge.tag)}<small class="cm-scope">${escapeHtml(scopeLabel(edge))}</small></td>
        <td><b>${escapeHtml(protocols[edge.proto].label)}</b><br>${escapeHtml(edge.method)}${candidateHint(edge)}</td>
        <td><span class="cm-read-type">${escapeHtml(edge.receive.type)}</span></td>
        <td>${escapeHtml(edge.format)}</td><td>${escapeHtml(edge.params)}</td><td>${locate}</td>
      </tr>`;
    }).join("");
  }

  function filterBy(key) {
    state.filter = key;
    for (const button of legend.querySelectorAll("[data-fp]")) {
      const active = key === button.dataset.fp;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    }
    jump.replaceChildren(new Option("选择通信双方", ""));
    jump.options[0].disabled = true;
    for (const edge of edges.filter(visible)) jump.add(new Option(linkTitle(edge), edge.id));
    renderTable();
    const selected = edgeById.get(state.edge);
    const edge = selected && visible(selected) ? selected : edges.find(visible);
    selectEdge(edge.id);
  }

  // 优先定位当前示例涉及的器件，其次保留节点与链路的关联零件。
  function renderPartButtons(item, sample) {
    const ids = new Set([sample.partId, state.selectedPart, item.partId, ...(item.relatedParts || [])]);
    const container = document.getElementById("commParts");
    container.querySelectorAll("[data-go-3d]").forEach(button => button.remove());
    let primary = true;
    for (const id of ids) {
      const part = partsById.get(id);
      if (!part) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("data-go-3d", id);
      button.title = part.name;
      button.setAttribute("aria-label", "在 3D 中定位 " + partNumber(id) + " " + part.name);
      button.className = primary ? "btn primary" : "pill-btn";
      if (primary) button.id = "btnLocate3d";
      button.textContent = (primary ? "3D 定位 " : "") + partNumber(id);
      container.insertBefore(button, container.querySelector(".cm-back"));
      primary = false;
    }
  }

  // 原文与读取示例共用切换、复制和滚动逻辑。切换链路时保留用户选择的视图。
  function renderSample(item, index) {
    state.sampleIndex = index;
    const sample = item.samples[index];
    renderPartButtons(item, sample);
    const pre = document.getElementById("commSamplePre");
    const copy = document.getElementById("btnCopyComm");
    if (state.reading) {
      const example = window.turnstileReadingExample(item, sample);
      pre.textContent = example.text;
      copy.textContent = "复制" + (example.kind === "Python" ? " Python" : "说明");
    } else {
      const isText = typeof sample.value === "string";
      pre.textContent = isText ? sample.value : JSON.stringify(sample.value, null, 2);
      copy.textContent = isText ? "复制文本" : "复制 JSON";
    }
    for (const button of detail.querySelectorAll("[data-comm-view]")) {
      const active = button.dataset.commView === (state.reading ? "reading" : "original");
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    }
    pre.scrollTop = 0;
    document.getElementById("commSampleNote").textContent = sample.note || item.note;
    const layer = document.getElementById("commSampleLayer");
    layer.hidden = !sample.value.cmd || item.proto === "tcp";
    if (!layer.hidden) {
      const direction = sample.value.source === 1 ? "IPC → 主控" : "主控 → IPC";
      layer.textContent = "上层报文示例 · TCP 18002 · " + direction;
    }
    for (const button of flow.querySelectorAll("button")) {
      const active = button.dataset.flow === item.id && (!button.dataset.key || button.dataset.key === sample.key);
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    }
    for (const button of detail.querySelectorAll("[data-sample]")) {
      const active = Number(button.dataset.sample) === index;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    }
  }

  // 一个节点可能对应多条链路，详情里只提供当前筛选范围内的跳转。
  function renderDetail() {
    const item = edgeById.get(state.edge) || overview;
    const node = nodeById.get(state.node);
    const title = item.title || linkTitle(item);
    const badge = escapeHtml(scopeLabel(item));
    const method = item === overview ? item.method : protocols[item.proto].label + " · " + item.method;
    const related = node ? connections(node.id).filter(edge => edge !== item) : [];
    const links = related.map(edge => {
      const next = edge.from === node.id ? edge.to : edge.from;
      return `<button class="pill-btn" type="button" data-related="${edge.id}">${escapeHtml(nodeById.get(next).title)}</button>`;
    });
    const row = (label, text) => `<tr><th>${label}</th><td>${escapeHtml(text)}</td></tr>`;
    const samples = item.samples.map((sample, index) =>
      `<button class="pill-btn" type="button" data-sample="${index}">${escapeHtml(sample.label)}</button>`);

    detail.innerHTML = `<section class="card">
      <h3><span>${escapeHtml(title)}</span><span class="cm-badge">${badge}</span></h3>
      <table class="kv-table"><tbody>
        ${row("传输方向", item.dir)}
        <tr><th>通信方式</th><td>${escapeHtml(method)}${candidateHint(item)}</td></tr>
        ${row("接口参数", item.params)}
        <tr><th>程序接收</th><td><span class="cm-read-type">${escapeHtml(item.receive.type)}</span>
          <div class="cm-read-detail">${escapeHtml(item.receive.detail)}</div></td></tr>
        ${row("数据形态", item.format)}${row("依据", item.source)}
      </tbody></table>
      <div class="cm-buttons cm-sample-list">${samples.join("")}</div>
      <div class="cm-code-head">
        <div class="cm-view-toggle" role="group" aria-label="示例显示方式">
          <button type="button" data-comm-view="original">示例原文</button>
          <button type="button" data-comm-view="reading">程序读取</button>
        </div>
        <button class="pill-btn" id="btnCopyComm" type="button"></button>
      </div>
      <p id="commSampleLayer" hidden></p>
      <pre class="tree-pre" id="commSamplePre" tabindex="0"></pre>
      <div class="callout" id="commSampleNote"></div>
      <div class="cm-buttons" id="commParts">
        <button class="pill-btn cm-back" type="button">返回导图</button>
      </div>
      ${links.length ? `<p>该设备的其他连接</p><div class="cm-buttons">${links.join("")}</div>` : ""}
    </section>`;
    renderSample(item, 0);
    detail.scrollTop = 0;
  }

  async function copySample(button) {
    const pre = document.getElementById("commSamplePre");
    const text = pre.textContent;
    try {
      await navigator.clipboard.writeText(text);
      if (pre.textContent === text) button.textContent = "已复制";
    } catch {
      if (!pre.isConnected || pre.textContent !== text) return;
      const selection = window.getSelection();
      selection.selectAllChildren(pre);
      button.textContent = "已选中，请手动复制";
    }
  }

  function selectEdge(id, nodeId = null, selectedPart = null) {
    const edge = edgeById.get(id);
    if (!edge) return;
    if (!visible(edge)) filterBy("all");
    state.edge = id;
    state.node = nodeId;
    state.selectedPart = selectedPart;
    highlight();
    renderDetail();
  }

  function selectNode(id) {
    const choices = connections(id);
    if (!choices.length) return;
    if (id === "linux" && state.filter === "all") {
      state.edge = null;
      state.node = id;
      state.selectedPart = null;
      highlight();
      renderDetail();
      return;
    }
    const preferred = nodeById.get(id).primary;
    const chosen = choices.find(edge => edge.id === preferred) || choices[0];
    selectEdge(chosen.id, id, nodeById.get(id).partId);
  }

  function locatePart(button) {
    const part = Number(button.getAttribute("data-go-3d"));
    if (!partsById.has(part)) return;
    if (layout.classList.contains("cm-wide")) toggleWide(false);
    window.SWITCH_TURNSTILE_PAGE("3d");
    window.__TURNSTILE_DEBUG__.selectPart(part, true, true);
    if (window.matchMedia("(max-width: 960px)").matches) window.scrollTo(0, 0);
  }

  function showSelection(element) {
    if (!element || element.classList.contains("cm-dim")) return;
    if (element.dataset.edge) selectEdge(element.dataset.edge);
    else selectNode(element.dataset.node);
    if (layout.classList.contains("cm-wide")) {
      setDetailOpen(true);
    } else if (window.matchMedia("(max-width: 960px)").matches) {
      detail.scrollIntoView({ block: "start" });
    }
  }

  function bindSelection() {
    flow.addEventListener("click", event => {
      const button = event.target.closest("[data-flow]");
      if (!button) return;
      const edge = edgeById.get(button.dataset.flow);
      if (state.filter !== "all") filterBy("all");
      selectEdge(edge.id);
      if (button.dataset.key) {
        const index = edge.samples.findIndex(sample => sample.key === button.dataset.key);
        if (index >= 0) renderSample(edge, index);
      }
      resetView();
      if (window.matchMedia("(max-width: 960px)").matches) detail.scrollIntoView({ block: "start" });
    });
    jump.addEventListener("change", () => {
      selectEdge(jump.value);
      if (layout.classList.contains("cm-wide")) setDetailOpen(true);
      else detail.scrollIntoView({ block: "start" });
    });
    legend.addEventListener("click", event => {
      const filter = event.target.closest("[data-fp]");
      if (filter) filterBy(filter.dataset.fp);
    });
    table.addEventListener("click", event => {
      const button = event.target.closest("[data-go-3d]");
      if (button) return locatePart(button);
      const row = event.target.closest("[data-edge]");
      if (!row) return;
      selectEdge(row.dataset.edge);
      detail.scrollIntoView({ block: "start" });
    });
    detail.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-go-3d")) return locatePart(button);
      if (button.id === "btnCopyComm") return copySample(button);
      if (button.dataset.commView) {
        state.reading = button.dataset.commView === "reading";
        renderSample(edgeById.get(state.edge) || overview, state.sampleIndex);
        return;
      }
      if (button.classList.contains("cm-back")) {
        if (layout.classList.contains("cm-wide")) setDetailOpen(false);
        else document.getElementById("commSvgWrap").scrollIntoView({ block: "start" });
      } else if (button.dataset.related) {
        selectEdge(button.dataset.related, state.node);
      } else if (button.hasAttribute("data-sample")) {
        renderSample(edgeById.get(state.edge) || overview, Number(button.dataset.sample));
      }
    });
    svg.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      showSelection(event.target.closest(".cm-edge,.cm-node"));
    });
  }

  // 大图模式下通过独立抽屉查看详情，关闭后保留原来的视野和选中项。
  function setDetailOpen(open) {
    layout.classList.toggle("cm-detail-open", open);
    detailButton.setAttribute("aria-expanded", String(open));
    detailButton.textContent = open ? "收起详情" : "显示详情";
  }

  function toggleWide(wide) {
    layout.classList.toggle("cm-wide", wide);
    expandButton.setAttribute("aria-pressed", String(wide));
    expandButton.textContent = wide ? "退出大图" : "展开大图";
    setDetailOpen(false);
  }

  function bindWideView() {
    expandButton.addEventListener("click", () => toggleWide(!layout.classList.contains("cm-wide")));
    detailButton.addEventListener("click", () => setDetailOpen(!layout.classList.contains("cm-detail-open")));
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape" || !layout.classList.contains("cm-wide")) return;
      if (layout.classList.contains("cm-detail-open")) setDetailOpen(false);
      else toggleWide(false);
      expandButton.focus({ preventScroll: true });
    });
  }

  function applyView() {
    svg.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
    document.getElementById("commZoomVal").textContent = Math.round(100 * width / view.w) + "%";
  }

  function resetView() {
    // 保留默认留白。卡片超出初始范围时，按所有卡片的外框重新取景。
    let left = 0, top = 0, right = width, bottom = height;
    for (const node of nodeById.values()) {
      left = Math.min(left, node.x - node.w / 2 - 22);
      top = Math.min(top, node.y - node.h / 2 - 22);
      right = Math.max(right, node.x + node.w / 2 + 22);
      bottom = Math.max(bottom, node.y + node.h / 2 + 22);
    }
    const scale = Math.max((right - left) / width, (bottom - top) / height);
    view.w = width * scale;
    view.h = height * scale;
    view.x = (left + right - view.w) / 2;
    view.y = (top + bottom - view.h) / 2;
    applyView();
  }

  function zoomAt(factor, rx = 0.5, ry = 0.5) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    const zoom = Math.min(6, Math.max(0.16, width / view.w * factor));
    const w = width / zoom;
    const h = height / zoom;
    view.x += (view.w - w) * rx;
    view.y += (view.h - h) * ry;
    view.w = w;
    view.h = h;
    applyView();
  }

  // 用 SVG 的实际变换矩阵处理留白，缩放中心与鼠标位置保持一致。
  function bindGestures() {
    let drag = null;
    let moved = false;
    svg.addEventListener("wheel", event => {
      if (!event.deltaY) return;
      event.preventDefault();
      const cursor = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
      zoomAt(event.deltaY < 0 ? 1.15 : 1 / 1.15, (cursor.x - view.x) / view.w, (cursor.y - view.y) / view.h);
    }, { passive: false });

    svg.addEventListener("pointerdown", event => {
      if (event.button !== 0 || !event.isPrimary) return;
      const node = nodeById.get(event.target.closest(".cm-node")?.dataset.node);
      const origin = node || view;
      drag = {
        pointer: event.pointerId, node, x: origin.x, y: origin.y,
        startX: event.clientX, startY: event.clientY, scale: svg.getScreenCTM().a
      };
      moved = false;
    });
    svg.addEventListener("pointermove", event => {
      if (!drag || drag.pointer !== event.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      if (!moved) svg.setPointerCapture(event.pointerId);
      moved = true;
      const node = drag.node;
      if (node) {
        node.x = Math.max(bounds.left, Math.min(bounds.right, drag.x + dx / drag.scale));
        node.y = Math.max(bounds.top, Math.min(bounds.bottom, drag.y + dy / drag.scale));
        draw();
        svg.querySelector(`[data-node="${node.id}"]`).classList.add("dragging");
      } else {
        view.x = drag.x - dx / drag.scale;
        view.y = drag.y - dy / drag.scale;
        applyView();
      }
    });

    // 松手时拒绝遮住其他卡片或标签的布局，避免刷新后留下不可点击的区域。
    function hasOverlap() {
      const boxes = [...svg.querySelectorAll(".cm-node rect,.cm-edge rect")].map(rect => rect.getBoundingClientRect());
      return boxes.some((a, i) => boxes.slice(i + 1).some(b =>
        a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom));
    }

    function stopDrag(event) {
      if (!drag || event.pointerId !== drag.pointer) return;
      if (drag.node && moved) {
        svg.querySelector(".dragging")?.classList.remove("dragging");
        if (event.type === "pointercancel" || hasOverlap()) {
          Object.assign(drag.node, { x: drag.x, y: drag.y });
          draw();
        } else {
          saveLayout();
        }
      }
      drag = null;
    }

    window.addEventListener("pointerup", stopDrag);
    window.addEventListener("pointercancel", stopDrag);
    svg.addEventListener("click", event => {
      if (moved && event.detail) return;
      showSelection(event.target.closest(".cm-edge,.cm-node"));
    });
    document.getElementById("btnCommZoomIn").onclick = () => zoomAt(1.25);
    document.getElementById("btnCommZoomOut").onclick = () => zoomAt(0.8);
    document.getElementById("btnCommResetView").onclick = resetView;
    document.getElementById("btnCommResetNodes").onclick = resetNodes;
  }

  function init() {
    if (state.initialized) return;
    state.initialized = true;
    restoreLayout();
    renderLegend();
    draw();
    filterBy("all");
    bindSelection();
    bindGestures();
    bindWideView();
    resetView();
  }

  if (document.getElementById("page-comm") && document.getElementById("page-comm").classList.contains("active")) { init(); }
  window.COMM_MAP = {
    init, selectEdge, zoomAt, resetView, resetNodes,
    getNodePos(id) {
      const node = nodeById.get(id);
      return node ? { x: node.x, y: node.y } : null;
    },
    getViewBox: () => ({ ...view, zoom: width / view.w }),
    edgeCount: edges.length, nodeCount: nodes.length
  };
})();

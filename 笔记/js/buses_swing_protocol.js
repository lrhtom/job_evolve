    (function () {
      "use strict";

      // ==================== 1. 全量指令与返回码数据（严格对应 PDF 23 页 + 实机 2 条扩展） ====================
      const COMMANDS = [
        // 3.1 读取参数 (16)
        { sec: "3.1.1", cat: "read", name: "读取通道地址", star: true, cmd: 0x20, param: 0x02, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "Data[0]: 1~14；0xFF 为广播地址" },
        { sec: "3.1.2", cat: "read", name: "读取通讯模式", star: true, cmd: 0x20, param: 0x03, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "Data[0]: 1=RS232, 2=RS485, 3=CAN, 4=TCP/IP" },
        { sec: "3.1.3", cat: "read", name: "读取工作模式", star: true, cmd: 0x20, param: 0x15, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "Data[0]: 0=常闭, 1=常开" },
        { sec: "3.1.4", cat: "read", name: "读取控制模式", star: false, cmd: 0x20, param: 0x10, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "1=AB双向控 2=A控B自由 3=B控A自由 4=AB自由 5=A控B禁 6=A自由B禁 7=A禁B控 8=A禁B自由 9=AB禁" },
        { sec: "3.1.5", cat: "read", name: "读取开门延时", star: false, cmd: 0x20, param: 0x11, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "单位：秒；0xFF=长开不超时" },
        { sec: "3.1.6", cat: "read", name: "读取报警禁用开关", star: true, cmd: 0x20, param: 0x16, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "报警时是否允许开门：0=开启, 1=关闭" },
        { sec: "3.1.7", cat: "read", name: "读取超时模式", star: true, cmd: 0x20, param: 0x17, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "0=无超时关门 1=超时减1 2=超时减N" },
        { sec: "3.1.8", cat: "read", name: "读取消防开门方向", star: true, cmd: 0x20, param: 0x18, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "原文留空未写取值定义" },
        { sec: "3.1.9", cat: "read", name: "读取非法关门", star: true, cmd: 0x20, param: 0x19, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "反向闯入是否关门及清指令（原文留空）" },
        { sec: "3.1.10", cat: "read", name: "读取最大次数", star: false, cmd: 0x20, param: 0x1B, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "允许记忆最大次数 100（原文未写编码）" },
        { sec: "3.1.11", cat: "read", name: "读取报警模式", star: true, cmd: 0x20, param: 0x1C, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "非法闯入触发红外时是否响蜂鸣（原文留空）" },
        { sec: "3.1.12", cat: "read", name: "读取安全等级", star: true, cmd: 0x20, param: 0x2A, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "原文留空未写取值定义" },
        { sec: "3.1.13", cat: "read", name: "读取自锁开关", star: true, cmd: 0x20, param: 0x26, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "ON 非法进入锁离合 / OFF 不锁（原文未写数值）" },
        { sec: "3.1.14", cat: "read", name: "读取报警开关", star: true, cmd: 0x20, param: 0x2F, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "0=都不报 1=非法 2=紧急 3=非法+紧急 4=尾随 5=尾随+非法 6=尾随+紧急 7=全报" },
        { sec: "3.1.15", cat: "read", name: "读取硬件版本号", star: false, cmd: 0x20, param: 0x81, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "BCD 码 (10~99)，高半字节大版本、低半字节小版本" },
        { sec: "3.1.16", cat: "read", name: "读取软件版本号", star: false, cmd: 0x20, param: 0x82, txLen: "0x04", rxLen: "0x06", defData: [], hint: "无载荷", desc: "BCD 码 (10~99)，高半字节大版本、低半字节小版本" },

        // 3.2 设置参数 (15)
        { sec: "3.2.1", cat: "set", name: "恢复默认设置", star: false, cmd: 0x10, param: 0x01, txLen: "0x04", rxLen: "0x05", defData: [], hint: "无载荷（⚠ 慎用，重置所有参数）", desc: "所有设置参数恢复出厂默认值" },
        { sec: "3.2.2", cat: "set", name: "设置通道地址", star: true, cmd: 0x10, param: 0x02, txLen: "0x05", rxLen: "0x05", defData: [0x01], hint: "Data[0]: 地址 0x01~0x0E", desc: "同 3.1.1" },
        { sec: "3.2.3", cat: "set", name: "设置通讯模式", star: true, cmd: 0x10, param: 0x03, txLen: "0x05", rxLen: "0x05", defData: [0x02], hint: "Data[0]: 1=232 2=485 3=CAN 4=TCP/IP", desc: "同 3.1.2" },
        { sec: "3.2.4", cat: "set", name: "设置工作模式", star: true, cmd: 0x10, param: 0x15, txLen: "0x05", rxLen: "0x05", defData: [0x00], hint: "Data[0]: 0=常闭 1=常开", desc: "同 3.1.3" },
        { sec: "3.2.5", cat: "set", name: "设置控制模式", star: false, cmd: 0x10, param: 0x10, txLen: "0x05", rxLen: "0x05", defData: [0x01], hint: "Data[0]: 0x01~0x09", desc: "同 3.1.4" },
        { sec: "3.2.6", cat: "set", name: "设置开门延时", star: false, cmd: 0x10, param: 0x11, txLen: "0x05", rxLen: "0x05", defData: [0x0A], hint: "Data[0]: 秒数（0x0A=10s，0xFF=长开）", desc: "同 3.1.5" },
        { sec: "3.2.7", cat: "set", name: "设置报警禁用开关", star: true, cmd: 0x10, param: 0x16, txLen: "0x05", rxLen: "0x05", defData: [0x00], hint: "Data[0]: 0=开启 1=关闭", desc: "同 3.1.6" },
        { sec: "3.2.8", cat: "set", name: "设置超时模式", star: true, cmd: 0x10, param: 0x17, txLen: "0x05", rxLen: "0x05", defData: [0x01], hint: "Data[0]: 0/1/2", desc: "同 3.1.7" },
        { sec: "3.2.9", cat: "set", name: "设置消防开门方向", star: true, cmd: 0x10, param: 0x18, txLen: "0x05", rxLen: "0x05", defData: [0x01], hint: "Data[0]: 原文留空", desc: "同 3.1.8（原文留空）" },
        { sec: "3.2.10", cat: "set", name: "设置非法关门", star: true, cmd: 0x10, param: 0x19, txLen: "0x05", rxLen: "0x05", defData: [0x00], hint: "Data[0]: 原文留空", desc: "同 3.1.9（原文留空）" },
        { sec: "3.2.11", cat: "set", name: "设置最大次数", star: false, cmd: 0x10, param: 0x1B, txLen: "0x05", rxLen: "0x05", defData: [0x0A], hint: "Data[0]: 次数（最大 100）", desc: "同 3.1.10" },
        { sec: "3.2.12", cat: "set", name: "设置报警模式", star: true, cmd: 0x10, param: 0x1C, txLen: "0x05", rxLen: "0x05", defData: [0x01], hint: "Data[0]: 原文留空", desc: "同 3.1.11（原文留空）" },
        { sec: "3.2.13", cat: "set", name: "设置安全等级", star: true, cmd: 0x10, param: 0x2A, txLen: "0x05", rxLen: "0x05", defData: [0x01], hint: "Data[0]: 原文留空", desc: "同 3.1.12（原文留空）" },
        { sec: "3.2.14", cat: "set", name: "设置自锁开关", star: true, cmd: 0x10, param: 0x26, txLen: "0x05", rxLen: "0x05", defData: [0x01], hint: "Data[0]: 原文未写数值", desc: "同 3.1.13" },
        { sec: "3.2.15", cat: "set", name: "设置报警开关", star: true, cmd: 0x10, param: 0x2F, txLen: "0x05", rxLen: "0x05", defData: [0x07], hint: "Data[0]: 0x00~0x07（0x07=全报）", desc: "同 3.1.14" },

        // 3.3 控制执行动作 (8)
        { sec: "3.3.1", cat: "ctrl", name: "复位", star: false, cmd: 0x40, param: 0x01, txLen: "0x05", rxLen: "0x05", defData: [0x00], hint: "Data[0]: 备用（常用 00）", desc: "热启动并初始化本模块" },
        { sec: "3.3.2", cat: "ctrl", name: "握手", star: false, cmd: 0x40, param: 0x02, txLen: "0x04", rxLen: "0x05", defData: [], hint: "无载荷", desc: "探活，确认串口与地址连通" },
        { sec: "3.3.3", cat: "ctrl", name: "A 向放行", star: false, cmd: 0x40, param: 0x11, txLen: "0x06", rxLen: "0x05", defData: [0x01, 0x01], hint: "Data[0]=序号(每次+1), Data[1]=允许通行次数", desc: "A 向开门放行；重复序号返回 0x07", hasSeq: true },
        { sec: "3.3.4", cat: "ctrl", name: "B 向放行", star: false, cmd: 0x40, param: 0x12, txLen: "0x06", rxLen: "0x05", defData: [0x02, 0x01], hint: "Data[0]=序号(每次+1), Data[1]=允许通行次数", desc: "B 向开门放行；重复序号返回 0x07", hasSeq: true },
        { sec: "3.3.5", cat: "ctrl", name: "紧急放行（消防）", star: false, cmd: 0x40, param: 0x14, txLen: "0x04", rxLen: "0x05", defData: [], hint: "无载荷（⚠ 需发送 3.3.1 复位恢复）", desc: "开门并清除所有未通过次数" },
        { sec: "3.3.6", cat: "ctrl", name: "取消放行", star: false, cmd: 0x40, param: 0x15, txLen: "0x07", rxLen: "0x05", defData: [0x03, 0x01, 0x00], hint: "Data[0]=序号, Data[1]=方向(1:A 2:B 3:C), Data[2]=次数(必为0)", desc: "取消指定方向全部放行", hasSeq: true },
        { sec: "3.3.7", cat: "ctrl", name: "开始校准零位", star: false, cmd: 0x40, param: 0x40, txLen: "0x04", rxLen: "0x05", defData: [], hint: "无载荷（⚠ 机械调试指令）", desc: "进入调零模式，摆正门体后发 3.3.8" },
        { sec: "3.3.8", cat: "ctrl", name: "保存零位", star: false, cmd: 0x40, param: 0x41, txLen: "0x04", rxLen: "0x05", defData: [], hint: "无载荷（⚠ 门体须垂直成直线）", desc: "保存当前编码器值为初始零位" },

        // 3.4 状态查询 (7)
        { sec: "3.4.1", cat: "query", name: "查询未通过次数", star: false, cmd: 0x30, param: 0x11, txLen: "0x05", rxLen: "0x08", defData: [0x00], hint: "Data[0]: 备用", desc: "返回 Data[0..2]: A/B/C 未通过次数" },
        { sec: "3.4.2", cat: "query", name: "查询已通过次数", star: false, cmd: 0x30, param: 0x12, txLen: "0x05", rxLen: "0x08", defData: [0x00], hint: "Data[0]: 备用", desc: "读后清除！Data[0..2]: A/B/C 通过次数" },
        { sec: "3.4.3", cat: "query", name: "查询超时次数", star: false, cmd: 0x30, param: 0x13, txLen: "0x05", rxLen: "0x08", defData: [0x00], hint: "Data[0]: 备用", desc: "读后清除！Data[0..2]: A/B/C 超时次数" },
        { sec: "3.4.4", cat: "query", name: "查询未过/通过/超时次数", star: false, cmd: 0x30, param: 0x15, txLen: "0x05", rxLen: "0x0E", defData: [0x00], hint: "Data[0]: 备用", desc: "读后清除！9B 数据；CAN 通讯方式下不可用" },
        { sec: "3.4.5", cat: "query", name: "查询状态", star: false, cmd: 0x30, param: 0x14, txLen: "0x04", rxLen: "0x07", defData: [], hint: "无载荷", desc: "返回 Data[0..1] 位域（见下方比特拆解图）" },
        { sec: "3.4.6", cat: "query", name: "查询机芯状态", star: true, cmd: 0x30, param: 0x16, txLen: "0x04", rxLen: "0x07*", defData: [], hint: "无载荷", desc: "Data[0..3] 4 字节机芯掩码；原文 Len 误写 0x07 应 0x09" },
        { sec: "3.4.7", cat: "query", name: "查询传感器状态", star: true, cmd: 0x30, param: 0x17, txLen: "0x04", rxLen: "0x07*", defData: [], hint: "无载荷", desc: "Data[0..3] 4 字节红外数据；原文 Len 误写 0x07 应 0x09" },

        // 实机扩展 (2)
        { sec: "EXT-1", cat: "ext", name: "实机开门（OPEN_DOOR）", star: false, cmd: 0x40, param: 0x62, txLen: "0x05", rxLen: "未知", defData: [0x00], hint: "Data[0]: 实机日志为 00（不在 2018 PDF）", desc: "10.86 GateAgent 日志实测：7E 05 21 01 40 62 00 02 7A" },
        { sec: "EXT-2", cat: "ext", name: "实机 IO 输出控制", star: false, cmd: 0x40, param: 0x65, txLen: "0x05", rxLen: "未知", defData: [0x01], hint: "Data[0]: 01=输出 / 00=复位（不在 2018 PDF）", desc: "10.94 3DGateDoor 日志实测：7E 05 21 01 40 65 01 04 7A" },
      ];

      const RETURN_CODES = [
        [0x00, "公共 4.1", "正确，无错误", "执行成功"],
        [0x01, "公共 4.1", "未定义的指令", "Command 字节不支持"],
        [0x02, "公共 4.1", "未定义的指令参数", "Param 字节不支持（例如老固件不认 0x62/0x65）"],
        [0x03, "公共 4.1", "无效的指令数据", "Data 长度或取值越界"],
        [0x04, "公共 4.1", "故障中，无法执行指令", "门体/电机/零位故障，先查 3.4.5 / 3.4.6"],
        [0x05, "公共 4.1", "正在执行指令中，不能执行新的指令", "上个动作未结束，稍后重试"],
        [0x06, "公共 4.1", "执行不成功", "硬件或状态拒执行"],
        [0x07, "公共 4.1", "指令序号重复", "3.3.3/3.3.4/3.3.6 连续发了相同 Data[0]"],
        [0x08, "公共 4.1", "数据效验错误", "BCC 异或和不匹配（原文写“效验”）"],
        [0x21, "本模块 4.2", "通道超过最大通行人数", "累计放行次数达上限（见 3.1.10）"],
        [0x22, "本模块 4.2", "本方向是自由放行，不接受开门指令", "当前控制模式该向常开自由，见 3.1.4"],
        [0x23, "本模块 4.2", "本方向是禁止放行，不接受开门指令", "当前控制模式该向禁止通行，见 3.1.4"],
      ];
      const RET_MAP = Object.fromEntries(RETURN_CODES.map(r => [r[0], r[2]]));
      const CMD_NAMES = {
        0x10: "设置参数 (0x10)",
        0x20: "读取参数 (0x20)",
        0x30: "读取状态 (0x30)",
        0x40: "执行动作 (0x40)",
        0x90: "消息反馈 (0x90)",
      };

      const hex2 = n => (n & 0xFF).toString(16).toUpperCase().padStart(2, "0");
      const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

      // ==================== 2. 视图切换 / 侧栏大纲 / 主题 / Hash 路由 ====================
      const tabBtns = [...document.querySelectorAll(".tab-btn")];
      const views = [...document.querySelectorAll(".view")];
      const outlineNav = document.getElementById("outlineNav");
      const sidebar = document.getElementById("sidebar");
      const navMask = document.getElementById("navMask");
      const menuBtn = document.getElementById("menuBtn");
      const themeBtn = document.getElementById("themeBtn");

      const OUTLINES = {
        overview: [["ov-hero", "总览与核心指标"], ["ov-layers", "分层架构与实机拓扑"], ["ov-pdf-diff", "两份 PDF 区别与阅读路线"]],
        buses: [["bus-compare", "四大通道横向对比表"], ["bus-diagrams", "接线与信号特征图"], ["bus-232", "1 · RS-232"], ["bus-485", "2 · RS-485"], ["bus-can", "3 · CAN"], ["bus-tcp", "4 · TCP/IP"], ["bus-select", "工程选型决策"]],
        frame: [["fr-serial", "串口参数与视角防坑"], ["fr-layout", "帧结构字节拆解"], ["fr-addr-cmd", "地址与命令字节规则"], ["fr-bcc", "BCC 手算与 Python 代码"]],
        commands: [["cmd-filter-card", "46 条指令全表与筛选"], ["cmd-status-bits", "3.4.5 位域与机芯状态"], ["cmd-retcodes", "4.1 / 4.2 返回码表"]],
        lab: [["lab-intro", "本地安全说明"], ["lab-builder", "① 交互式 HEX 组包器"], ["lab-parser", "② 交互式 HEX 帧解析器"]],
        field: [["fd-real", "PDF vs 实机日志对照"], ["fd-pitfalls", "8 个排雷清单"], ["fd-nodes", "现场三板速查"]],
      };

      let activeView = "overview";
      function renderOutline(viewId) {
        const items = OUTLINES[viewId] || [];
        outlineNav.innerHTML = `<div class="outline-group-title">本页章节大纲</div>` +
          items.map(([id, lbl], i) => `<a class="outline-link${i === 0 ? " active" : ""}" href="#${id}" data-target="${id}">${esc(lbl)}</a>`).join("");
      }

      function switchView(viewId, scrollToId = null) {
        if (!OUTLINES[viewId]) viewId = "overview";
        activeView = viewId;
        tabBtns.forEach(b => b.classList.toggle("active", b.dataset.view === viewId));
        views.forEach(v => v.classList.toggle("active", v.id === `view-${viewId}`));
        renderOutline(viewId);
        history.replaceState(null, "", `#${viewId}`);
        sidebar.classList.remove("open");
        navMask.classList.remove("open");
        if (scrollToId) {
          const el = document.getElementById(scrollToId);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          window.scrollTo({ top: 0 });
        }
      }

      tabBtns.forEach(btn => btn.addEventListener("click", () => switchView(btn.dataset.view)));
      outlineNav.addEventListener("click", e => {
        const a = e.target.closest(".outline-link");
        if (!a) return;
        e.preventDefault();
        outlineNav.querySelectorAll(".outline-link").forEach(x => x.classList.remove("active"));
        a.classList.add("active");
        const el = document.getElementById(a.dataset.target);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        sidebar.classList.remove("open");
        navMask.classList.remove("open");
      });

      menuBtn.addEventListener("click", () => { sidebar.classList.toggle("open"); navMask.classList.toggle("open"); });
      navMask.addEventListener("click", () => { sidebar.classList.remove("open"); navMask.classList.remove("open"); });
      document.addEventListener("keydown", e => {
        if (e.key === "Escape") { sidebar.classList.remove("open"); navMask.classList.remove("open"); }
      });

      themeBtn.addEventListener("click", () => {
        const html = document.documentElement;
        const dark = html.getAttribute("data-theme") === "dark";
        html.setAttribute("data-theme", dark ? "light" : "dark");
        themeBtn.textContent = dark ? "🌙 暗色" : "☀ 亮色";
      });

      // 通用复制按钮
      document.addEventListener("click", async e => {
        const btn = e.target.closest(".copy-btn");
        if (!btn) return;
        const tid = btn.dataset.copyTarget;
        const txt = tid ? document.getElementById(tid)?.textContent : btn.dataset.copy;
        if (!txt) return;
        try {
          await navigator.clipboard.writeText(txt);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = txt; document.body.appendChild(ta); ta.select();
          document.execCommand("copy"); ta.remove();
        }
        const orig = btn.textContent;
        btn.textContent = "已复制 ✓";
        setTimeout(() => btn.textContent = orig, 1200);
      });

      // ==================== 3. 指令表与返回码渲染 ====================
      const cmdTbody = document.getElementById("cmdTbody");
      const cmdSearch = document.getElementById("cmdSearch");
      const chips = [...document.querySelectorAll(".chip[data-cat]")];
      let currentCat = "all";

      function renderCommands() {
        const q = cmdSearch.value.trim().toLowerCase();
        const filtered = COMMANDS.filter(c => {
          const catOk = currentCat === "all" ? c.cat !== "ext" : c.cat === currentCat;
          if (!catOk) return false;
          if (!q) return true;
          const hay = `${c.sec} ${c.name} 0x${hex2(c.cmd)} 0x${hex2(c.param)} ${c.desc} ${c.star ? "※" : ""}`.toLowerCase();
          return hay.includes(q);
        });
        cmdTbody.innerHTML = filtered.length ? filtered.map(c => {
          const idx = COMMANDS.indexOf(c);
          const star = c.star ? `<span class="mark-star" title="原文标题带红色※">※</span>` : "";
          const badge = c.cat === "ext" ? ` <span class="badge b-amber">实机</span>` : "";
          return `<tr>
            <td class="mono">${esc(c.sec)}</td>
            <td><strong>${esc(c.name)}</strong>${star}${badge}</td>
            <td class="mono"><code>0x${hex2(c.cmd)}</code></td>
            <td class="mono"><code>0x${hex2(c.param)}</code></td>
            <td class="mono">${esc(c.txLen)} / ${esc(c.rxLen)}</td>
            <td>${esc(c.desc)}</td>
            <td><button type="button" class="try-btn" data-cmd-idx="${idx}">填入组包器 ↗</button></td>
          </tr>`;
        }).join("") : `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:18px;">无匹配指令，试试清空关键词或切换分类。</td></tr>`;
      }

      chips.forEach(ch => ch.addEventListener("click", () => {
        chips.forEach(x => x.classList.remove("active"));
        ch.classList.add("active");
        currentCat = ch.dataset.cat;
        renderCommands();
      }));
      cmdSearch.addEventListener("input", renderCommands);

      document.getElementById("retTbody").innerHTML = RETURN_CODES.map(([code, grp, txt, cause]) =>
        `<tr><td class="mono"><code>0x${hex2(code)}</code></td><td>${esc(grp)}</td><td><strong>${esc(txt)}</strong></td><td>${esc(cause)}</td></tr>`
      ).join("");

      // ==================== 4. 交互式组包器 & 帧解析器 ====================
      const bldPreset = document.getElementById("bldPreset");
      const bldDest = document.getElementById("bldDest");
      const bldSrc = document.getElementById("bldSrc");
      const bldCmd = document.getElementById("bldCmd");
      const bldParam = document.getElementById("bldParam");
      const bldData = document.getElementById("bldData");
      const bldDataHint = document.getElementById("bldDataHint");
      const bldError = document.getElementById("bldError");
      const bldOutput = document.getElementById("bldOutput");
      const bldMeta = document.getElementById("bldMeta");
      const bldStrip = document.getElementById("bldStrip");
      const bldPyOut = document.getElementById("bldPyOut");

      bldPreset.innerHTML = COMMANDS.map((c, i) =>
        `<option value="${i}">[${c.sec}] ${c.name}${c.star ? "※" : ""} — 0x${hex2(c.cmd)} / 0x${hex2(c.param)}</option>`
      ).join("");

      function parseHexByte(str, label) {
        const clean = str.trim().replace(/^0x/i, "");
        if (!/^[0-9a-fA-F]{1,2}$/.test(clean)) throw new Error(`${label} 必须是 1 字节十六进制（00~FF），当前：${str}`);
        return parseInt(clean, 16);
      }
      function parseHexList(str) {
        const raw = str.trim();
        if (!raw) return [];
        const tokens = raw.includes(" ") || raw.includes(",") || /0x/i.test(raw)
          ? raw.split(/[\s,;]+/).filter(Boolean)
          : (raw.match(/.{1,2}/g) || []);
        return tokens.map((t, i) => parseHexByte(t, `Data[${i}]`));
      }

      function renderStrip(el, frameBytes, isResp) {
        const len = frameBytes[1];
        const items = frameBytes.map((b, idx) => {
          let cls = "", lbl = `Data`;
          if (idx === 0) { cls = "t-stx"; lbl = "STX"; }
          else if (idx === 1) { cls = "t-len"; lbl = "DataLen"; }
          else if (idx === frameBytes.length - 2) { cls = "t-bcc"; lbl = "BCC"; }
          else if (idx === frameBytes.length - 1) { cls = "t-stx"; lbl = "ETX"; }
          else {
            const dIdx = idx - 2;
            if (dIdx === 0) { cls = "t-addr"; lbl = "Dest"; }
            else if (dIdx === 1) { cls = "t-addr"; lbl = "Src"; }
            else if (dIdx === 2) { cls = "t-cmd"; lbl = "Cmd"; }
            else if (dIdx === 3) { cls = "t-cmd"; lbl = "Param"; }
            else if (isResp && dIdx === 4) { cls = "t-len"; lbl = "Result"; }
            else { lbl = `D[${isResp ? dIdx - 5 : dIdx - 4}]`; }
          }
          return `<div class="byte-pill ${cls}"><span class="hex">${hex2(b)}</span><span class="lbl">${lbl}</span></div>`;
        });
        el.innerHTML = items.join("");
      }

      function updateBuilder() {
        try {
          bldError.style.display = "none";
          const dest = parseHexByte(bldDest.value, "DestAddr");
          const src = parseHexByte(bldSrc.value, "SourceAddr");
          const cmd = parseHexByte(bldCmd.value, "Command");
          const param = parseHexByte(bldParam.value, "Param");
          const extra = parseHexList(bldData.value);
          const data = [dest, src, cmd, param, ...extra];
          const bcc = data.reduce((a, b) => a ^ b, 0);
          const frame = [0x7E, data.length, ...data, bcc, 0x7A];
          const hexStr = frame.map(hex2).join(" ");
          bldOutput.textContent = hexStr;
          bldMeta.textContent = `总长 ${frame.length}B · DataLen=0x${hex2(data.length)} · BCC=0x${hex2(bcc)}`;
          renderStrip(bldStrip, frame, false);
          bldPyOut.textContent = `frame = bytes.fromhex("${hexStr}")\n# BCC = ${data.map(b => "0x" + hex2(b)).join(" ^ ")} = 0x${hex2(bcc)}`;
        } catch (err) {
          bldError.style.display = "block";
          bldError.textContent = err.message;
        }
      }

      function applyPreset(idx) {
        const c = COMMANDS[idx];
        if (!c) return;
        bldPreset.value = String(idx);
        bldCmd.value = hex2(c.cmd);
        bldParam.value = hex2(c.param);
        bldData.value = c.defData.map(hex2).join(" ");
        bldDataHint.textContent = c.hint || "无载荷";
        updateBuilder();
      }

      bldPreset.addEventListener("change", () => applyPreset(Number(bldPreset.value)));
      [bldDest, bldSrc, bldCmd, bldParam, bldData].forEach(el => el.addEventListener("input", updateBuilder));
      document.getElementById("bldIncSeq").addEventListener("click", () => {
        try {
          const list = parseHexList(bldData.value);
          if (!list.length) list.push(0x01);
          else list[0] = (list[0] + 1) & 0xFF;
          bldData.value = list.map(hex2).join(" ");
          updateBuilder();
        } catch (e) { updateBuilder(); }
      });
      document.getElementById("bldCopyHex").addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(bldOutput.textContent); } catch {}
        const b = document.getElementById("bldCopyHex");
        b.textContent = "已复制 ✓"; setTimeout(() => b.textContent = "复制 HEX", 1200);
      });
      document.getElementById("bldSendToParser").addEventListener("click", () => {
        document.getElementById("prsInput").value = bldOutput.textContent;
        runParser();
      });

      cmdTbody.addEventListener("click", e => {
        const btn = e.target.closest(".try-btn");
        if (!btn) return;
        applyPreset(Number(btn.dataset.cmdIdx));
        switchView("lab", "lab-builder");
      });

      // 解析器
      function runParser() {
        const resBox = document.getElementById("prsResult");
        const strip = document.getElementById("prsStrip");
        try {
          const bytes = parseHexList(document.getElementById("prsInput").value);
          if (bytes.length < 7) throw new Error(`帧太短（${bytes.length} 字节），最短合法帧为 8 字节（DataLen=0x04）。`);
          const stx = bytes[0], len = bytes[1], etx = bytes[bytes.length - 1];
          const data = bytes.slice(2, bytes.length - 2);
          const bccIn = bytes[bytes.length - 2];
          const bccCalc = data.reduce((a, b) => a ^ b, 0);
          const dest = data[0], src = data[1], cmd = data[2], param = data[3];
          const isStxOk = stx === 0x7E, isEtxOk = etx === 0x7A;
          const isLenOk = len === data.length, isBccOk = bccIn === bccCalc;
          // 启发式判断是否为应答帧：Src 为 0x2x 模块地址 或 长度比命令发送长 1+
          const matchCmd = COMMANDS.find(c => c.cmd === cmd && c.param === param);
          const isResp = (src >> 4) === 0x2 && (dest >> 4) !== 0x2 && data.length >= 5;
          const resultByte = isResp ? data[4] : null;
          const payload = isResp ? data.slice(5) : data.slice(4);

          let extraHtml = "";
          if (isResp && cmd === 0x30 && param === 0x14 && payload.length >= 2) {
            const d0 = payload[0], d1 = payload[1];
            const doorMap = ["停止", "A 开", "B 开", "C 开"];
            const chMap = { 0: "就绪", 1: "通行中", 3: "调零中", 4: "初始化中", 7: "消防" };
            const flags = [];
            if (d1 & 0x20) flags.push("入口闯闸");
            if (d1 & 0x40) flags.push("出口闯闸");
            if (d1 & 0x80) flags.push("尾随报警");
            extraHtml = `<div class="callout info" style="margin-top:8px;">
              <strong>3.4.5 状态位域解码（Data[0]=0x${hex2(d0)}, Data[1]=0x${hex2(d1)}）：</strong><br>
              门状态：<code>${doorMap[d0 & 0x03]}</code> · 总报警：<code>${(d0 & 0x10) ? "1 (有报警)" : "0 (无)"}</code> · 通道状态：<code>${chMap[d1 & 0x0F] ?? ("未知 " + (d1 & 0x0F))}</code>${flags.length ? ` · 异常位：<code>${flags.join(" + ")}</code>` : ""}
            </div>`;
          }
          if (isResp && cmd === 0x30 && param === 0x16 && payload.length >= 1) {
            const bits = [[1,"电机/编码器不动"],[2,"角度错误"],[4,"零位错误"],[8,"初始化超时"],[16,"0x10(留空)"],[32,"开门超时"],[64,"开门阻挡"],[128,"恶意推门"]];
            const dec = payload.map((v, i) => `机芯${i+1}(0x${hex2(v)}): ${v===0?"正常":bits.filter(([m])=>v&m).map(([,t])=>t).join("/")}`);
            extraHtml = `<div class="callout info" style="margin-top:8px;"><strong>3.4.6 机芯状态：</strong>${esc(dec.join("；"))}</div>`;
          }

          const ok = isStxOk && isEtxOk && isLenOk && isBccOk;
          resBox.innerHTML = `<div class="callout ${ok ? "" : "danger"}">
            <strong>${ok ? "✓ 校验全部通过" : "⚠ 帧校验异常"}</strong>
            （STX=${isStxOk ? "0x7E✓" : "0x" + hex2(stx) + "✗"} · Len=${len}/${data.length}${isLenOk ? "✓" : "✗"} · BCC=0x${hex2(bccIn)}/算得0x${hex2(bccCalc)}${isBccOk ? "✓" : "✗"} · ETX=${isEtxOk ? "0x7A✓" : "0x" + hex2(etx) + "✗"}）
          </div>
          <dl class="parse-kv">
            <dt>推测方向</dt><dd>${isResp ? `<span class="badge b-blue">闸机 → 上位机（应答）</span>` : `<span class="badge b-green">上位机 → 闸机（命令）</span>`}</dd>
            <dt>地址拆解</dt><dd>Dest=<code>0x${hex2(dest)}</code>（模块 ${dest >> 4} / 地址 ${dest & 0xF}） · Src=<code>0x${hex2(src)}</code>（模块 ${src >> 4} / 地址 ${src & 0xF}）</dd>
            <dt>命令与参数</dt><dd><code>${esc(CMD_NAMES[cmd] || ("0x" + hex2(cmd)))}</code> / <code>0x${hex2(param)}</code> → <strong>${matchCmd ? esc(`[${matchCmd.sec}] ${matchCmd.name}`) : "未在字典中定义"}</strong></dd>
            ${isResp ? `<dt>Result 返回码</dt><dd><code>0x${hex2(resultByte)}</code> → <strong>${esc(RET_MAP[resultByte] || "未定义返回码")}</strong></dd>` : ""}
            <dt>额外载荷</dt><dd class="mono">${payload.length ? payload.map(hex2).join(" ") : "（无）"}</dd>
          </dl>${extraHtml}`;
          renderStrip(strip, bytes, isResp);
        } catch (err) {
          resBox.innerHTML = `<div class="callout danger">${esc(err.message)}</div>`;
          strip.innerHTML = "";
        }
      }

      document.getElementById("prsBtn").addEventListener("click", runParser);
      document.querySelectorAll("[data-sample]").forEach(b => b.addEventListener("click", () => {
        document.getElementById("prsInput").value = b.dataset.sample;
        runParser();
      }));

      // ==================== 5. 顶栏全局关键词高亮（不破坏事件与代码结构） ====================
      const searchInput = document.getElementById("searchInput");
      const searchClr = document.getElementById("searchClr");
      const searchStatus = document.getElementById("searchStatus");

      function clearHighlights() {
        document.querySelectorAll("mark.hl").forEach(m => {
          m.replaceWith(document.createTextNode(m.textContent));
        });
        document.querySelectorAll(".view").forEach(v => v.normalize());
      }
      function highlightKeyword(kw) {
        clearHighlights();
        if (!kw) {
          searchClr.classList.remove("show");
          searchStatus.classList.remove("show");
          return;
        }
        searchClr.classList.add("show");
        const lower = kw.toLowerCase();
        let total = 0, firstView = null;
        const hitViews = new Set();
        views.forEach(view => {
          const walker = document.createTreeWalker(view, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
              const p = node.parentElement;
              if (!p || ["SCRIPT", "STYLE", "INPUT", "TEXTAREA", "SELECT", "OPTION", "MARK"].includes(p.tagName)) return NodeFilter.FILTER_REJECT;
              return node.nodeValue.toLowerCase().includes(lower) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
            }
          });
          const nodes = [];
          while (walker.nextNode()) nodes.push(walker.currentNode);
          nodes.forEach(node => {
            const text = node.nodeValue;
            const tl = text.toLowerCase();
            let pos = 0, idx;
            const frag = document.createDocumentFragment();
            while ((idx = tl.indexOf(lower, pos)) !== -1) {
              if (idx > pos) frag.appendChild(document.createTextNode(text.slice(pos, idx)));
              const mk = document.createElement("mark");
              mk.className = "hl";
              mk.textContent = text.slice(idx, idx + kw.length);
              frag.appendChild(mk);
              total++;
              const vName = view.id.replace("view-", "");
              hitViews.add(vName);
              if (!firstView) firstView = vName;
              pos = idx + kw.length;
            }
            if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
            node.replaceWith(frag);
          });
        });
        searchStatus.classList.add("show");
        searchStatus.innerHTML = total
          ? `全局高亮 “<code>${esc(kw)}</code>”：共命中 <strong>${total}</strong> 处（位于视图：${[...hitViews].map(v => `<code>${v}</code>`).join(" / ")}）`
          : `未找到 “<code>${esc(kw)}</code>”。`;
        if (firstView && !hitViews.has(activeView)) switchView(firstView);
      }

      let st = null;
      searchInput.addEventListener("input", () => {
        clearTimeout(st);
        st = setTimeout(() => highlightKeyword(searchInput.value.trim()), 180);
      });
      searchClr.addEventListener("click", () => {
        searchInput.value = "";
        highlightKeyword("");
        searchInput.focus();
      });

      // 初始化
      renderCommands();
      applyPreset(COMMANDS.findIndex(c => c.sec === "3.4.5"));
      runParser();
      const initHash = location.hash.replace("#", "");
      if (OUTLINES[initHash]) switchView(initHash);
      else renderOutline("overview");
    })();
  

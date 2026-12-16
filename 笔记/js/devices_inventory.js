    (function () {
      "use strict";
      const ONLINE = [
        ["CH-1 · GateAgent", "192.168.10.86 (DHCP)\n192.168.1.170 (静态)", "TCP :18002 控制 / :16002 2D雷达 / HTTP :8080 / SSH :22", "ttyS5(Door1 FR 9600), ttyS0(Door2 FR 9600), ttyS3(Door1 2RD 19200), ttyS4(Door2 2RD 38400), ttyS2(TD门控 9600)；主动重连 1.100:17002 持续拒连", "在线"],
        ["ControlPanel · 控制台", "192.168.10.85 (DHCP)\n192.168.1.250 (静态)", "HTTP :8080（无 :18002）", "SQLite control_panel.db (WAL模式)；持续连 192.168.1.170:18002 发心跳", "在线"],
        ["3DGateDoor · 3D雷达板", "192.168.10.94 (主)\n192.168.10.11 (次)", "HTTP :8080 / TCP :17001（单雷达连接）", "ttyS3(9600) 发 0x65 IO输出/复位；当前连着雷达 192.168.10.221（勿抢连）", "在线"]
      ];
      const REGISTRY = [
        { id: 11, name: "CH-1", addr: "192.168.1.170:18002", mode: "Double One-way · Default", status: "online", note: "在线（同 192.168.10.86）" },
        { id: 9, name: "CH3", addr: "192.168.1.41:18002", mode: "Single · Default", status: "offline", note: "离线（已写入 MY_IPC 默认下拉）" },
        { id: 10, name: "CH-4", addr: "192.168.1.42:18002", mode: "Double · Default", status: "offline", note: "离线（已写入 MY_IPC 默认下拉）" },
        { id: 12, name: "CH-N-01", addr: "192.168.1.55:18002", mode: "Double · South Entrance", status: "offline", note: "从未在线（南入口预留）" }
      ];
      const PERIPH = [
        ["TD 摆闸门控板", "10.86 /dev/ttyS2 (9600 8N1)", "接收摆闸协议 v1.2 帧 7E..7A（及实机扩展 0x62 开门）"],
        ["FR 人脸识别机 (Door1 / Door2)", "10.86 /dev/ttyS5 与 /dev/ttyS0 (9600)", "双门进出人脸核验终端"],
        ["2RD 红外/读头 (Door1 / Door2)", "10.86 /dev/ttyS3(19200) 与 /dev/ttyS4(38400)", "注意波特率不对称，排障切勿套同一参数"],
        ["CR5400 / KR9000", "双门 A 扫描区 / 隔离区（见原型表附图）", "证件扫描 / 读卡组件"],
        ["二维扫码器", "A 扫描区", "读取电子票 passcode / 二维码"],
        ["Sense Keeper / 传感条 / LiDAR", "A → Flap 1 → B 隔离区 → Flap 2 → C 出口区", "防尾随、滞留、慢行、C 区有人检测及出口安全判断"],
        ["指示灯与蜂鸣器", "门体状态指示", "核验成功绿灯、失败/告警红灯及告警音"],
        ["3D 雷达模块", "10.94 TCP :17001（单连接）", "雷达客户端 192.168.10.221 上报"]
      ];
      const PRESETS = [
        ["192.168.1.170:17001", "C# IPCDemo 预设", "已放入 MY_IPC 预设（历史 17001 端口）"],
        ["192.168.10.51:17001", "C# IPCDemo 预设", "离线（防 TUN 假阳性）"],
        ["192.168.10.41:17001", "C# IPCDemo 预设", "离线（防 TUN 假阳性）"],
        ["127.0.0.1:18002 / 17001", "本机仿真调试口", "已放入 MY_IPC 预设，用于本地模拟"],
        ["192.168.10.85:8080", "ControlPanel 控制台网页", "否（管理面板，非控门 18002）"],
        ["192.168.10.94:17001 / 10.11:17001", "3DGateDoor 单雷达口", "否（严禁探测抢连）"]
      ];
      let curFlt = "all", q = "";
      const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
      const hit = (...xs) => !q || xs.join(" ").toLowerCase().includes(q);

      function render() {
        document.getElementById("onlineBody").innerHTML = ONLINE.filter(r => hit(...r)).map(r =>
          `<tr><td><strong>${esc(r[0])}</strong></td><td style="font-family:var(--font-mono);white-space:pre-line">${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td><span class="badge b-ok">${esc(r[4])}</span></td></tr>`
        ).join("") || `<tr><td colspan="5">无匹配结果</td></tr>`;

        document.getElementById("registryBody").innerHTML = REGISTRY.filter(r =>
          (curFlt === "all" || r.status === curFlt) && hit(r.id, r.name, r.addr, r.mode, r.note)
        ).map(r =>
          `<tr><td style="font-family:var(--font-mono)">${r.id}</td><td><strong>${esc(r.name)}</strong></td><td style="font-family:var(--font-mono)">${esc(r.addr)}</td><td>${esc(r.mode)}</td><td><span class="badge ${r.status==="online"?"b-ok":"b-off"}">${r.status==="online"?"在线":"离线"}</span> ${esc(r.note)}</td></tr>`
        ).join("") || `<tr><td colspan="5">无匹配结果</td></tr>`;

        document.getElementById("periphBody").innerHTML = PERIPH.filter(r => hit(...r)).map(r =>
          `<tr><td><strong>${esc(r[0])}</strong></td><td style="font-family:var(--font-mono)">${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`
        ).join("") || `<tr><td colspan="3">无匹配结果</td></tr>`;

        document.getElementById("presetBody").innerHTML = PRESETS.filter(r => hit(...r)).map(r =>
          `<tr><td style="font-family:var(--font-mono)">${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`
        ).join("") || `<tr><td colspan="3">无匹配结果</td></tr>`;
      }
      document.getElementById("searchInput").addEventListener("input", e => { q = e.target.value.trim().toLowerCase(); render(); });
      document.getElementById("filterChips").addEventListener("click", e => {
        const b = e.target.closest(".chip"); if (!b) return;
        curFlt = b.dataset.flt;
        document.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c === b));
        render();
      });
      document.getElementById("themeBtn").addEventListener("click", () => {
        const h = document.documentElement, d = h.getAttribute("data-theme") === "dark";
        h.setAttribute("data-theme", d ? "light" : "dark");
        document.getElementById("themeBtn").textContent = d ? "🌙 暗色" : "☀ 亮色";
      });
      const sb = document.getElementById("sidebar"), mk = document.getElementById("navMask");
      document.getElementById("menuBtn").addEventListener("click", () => { sb.classList.toggle("open"); mk.classList.toggle("open"); });
      mk.addEventListener("click", () => { sb.classList.remove("open"); mk.classList.remove("open"); });
      document.addEventListener("keydown", e => { if (e.key === "Escape") { sb.classList.remove("open"); mk.classList.remove("open"); } });
      render();
    })();
  

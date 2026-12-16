/* 英琥闸机离线技术笔记 · 统一互跳导航（兼容 file:// 双击即开，无 ES Module、无 fetch） */
(function () {
  var CATALOG = [
    { id: "egate", file: "eGate业务与技术资料库笔记.html", icon: "📘", label: "eGate 协议与源码", shortLabel: "eGate 协议笔记", tag: "协议", optLabel: "eGate 闸机协议" },
    { id: "prioticket", file: "PrioTicket_Supplier_API_V3.2_笔记.html", icon: "🎫", label: "PrioTicket V3.2", shortLabel: "Supplier API V3.2", tag: "API", optLabel: "PrioTicket V3.2" },
    { id: "products", file: "产品类型_闸机硬件笔记.html", icon: "📦", label: "产品硬件与双门原型", shortLabel: "产品硬件与双门原型", tag: "含84用例", optLabel: "产品硬件与原型" },
    { id: "devices", file: "设备大全笔记.html", icon: "🗂", label: "设备大全笔记", shortLabel: "设备大全笔记", tag: "实机", optLabel: "设备大全笔记" },
    { id: "rk3566", file: "RK3566_192.168.10.86_设备摸底笔记.html", icon: "🖥", label: "RK3566 设备摸底", shortLabel: "RK3566 设备摸底", tag: "10.86", optLabel: "RK3566 设备摸底" },
    { id: "buses", file: "通信总线与摆闸协议_RS232_RS485_CAN_TCPIP_笔记.html", icon: "📡", label: "总线与摆闸协议", shortLabel: "总线与摆闸协议", tag: "v1.2", optLabel: "总线与摆闸协议" },
    { id: "turnstile3d", file: "单门闸机_192项3D拆解模型.html", icon: "🧊", label: "3D 拆解与 232/485", shortLabel: "3D 拆解/232/485", tag: "3D", optLabel: "3D 拆解与 232/485" },
    { id: "notebook", file: "闸机业务与技术知识_Notebook.html", icon: "📓", label: "知识练习 Notebook", shortLabel: "知识练习 Notebook", tag: "练习", optLabel: "知识练习 Notebook" },
    { id: "roadmap", file: "学习路线/闸机技术成长学习路线.html", icon: "🧭", label: "技术成长路线", shortLabel: "技术成长路线", tag: "10章", optLabel: "技术成长路线" }
  ];

  window.YINGHU_NOTES_CATALOG = CATALOG;

  function resolveHref(base, file) {
    return (base || "./") + file;
  }

  function createLink(item, isCurrent, base, className, badgeClass, useShort) {
    var a = document.createElement("a");
    a.className = className + (isCurrent ? " current" : "");
    a.href = resolveHref(base, item.file);
    var left = document.createElement("span");
    left.textContent = item.icon + " " + (useShort ? item.shortLabel : item.label);
    a.appendChild(left);
    if (badgeClass) {
      var right = document.createElement("span");
      right.className = badgeClass;
      right.textContent = isCurrent ? "当前" : (badgeClass === "hub-tag" ? item.tag + " ↗" : "↗");
      a.appendChild(right);
    }
    return a;
  }

  function renderHub(el) {
    var currentId = el.getAttribute("data-nav-hub") || "";
    var base = el.getAttribute("data-nav-base") || "./";
    var style = el.getAttribute("data-nav-style") || "badges";
    var titleText = el.getAttribute("data-nav-title") || "";

    el.innerHTML = "";

    if (style === "details") {
      var summary = document.createElement("summary");
      var sLeft = document.createElement("span");
      sLeft.textContent = (titleText || "关联离线技术笔记") + " (" + CATALOG.length + ")";
      var sRight = document.createElement("span");
      sRight.textContent = "▾";
      summary.appendChild(sLeft);
      summary.appendChild(sRight);
      el.appendChild(summary);

      var list = document.createElement("div");
      list.className = "hub-list";
      CATALOG.forEach(function (item) {
        list.appendChild(createLink(item, item.id === currentId, base, "hub-link", "hub-tag", false));
      });
      el.appendChild(list);
      return;
    }

    var title = document.createElement("div");
    if (style === "tags") {
      title.className = "sidebar-hub-title";
      title.textContent = titleText || "关联技术笔记库入口";
    } else if (style === "group") {
      title.className = "group-t";
      title.textContent = titleText || "关联离线笔记";
    } else {
      title.className = "hub-title";
      title.textContent = titleText || "关联离线技术笔记";
    }
    el.appendChild(title);

    var scroller = document.createElement("div");
    scroller.style.maxHeight = "218px";
    scroller.style.overflowY = "auto";
    var badgeCls = style === "tags" ? "hub-tag" : "nav-badge";
    CATALOG.forEach(function (item) {
      scroller.appendChild(createLink(item, item.id === currentId, base, "hub-link", badgeCls, style === "tags"));
    });
    el.appendChild(scroller);
  }

  function renderFooterLinks(el) {
    var currentId = el.getAttribute("data-nav-footer") || "";
    var base = el.getAttribute("data-nav-base") || "./";
    el.innerHTML = "";
    CATALOG.forEach(function (item) {
      if (item.id === currentId) return;
      var a = document.createElement("a");
      a.className = "btn";
      a.href = resolveHref(base, item.file);
      a.textContent = item.icon + " " + item.label;
      el.appendChild(a);
    });
  }

  function renderSwitcher(sel) {
    var currentId = sel.getAttribute("data-nav-switcher") || "";
    var base = sel.getAttribute("data-nav-base") || "./";
    var currentValue = "";
    sel.innerHTML = "";
    CATALOG.forEach(function (item) {
      var opt = document.createElement("option");
      opt.value = resolveHref(base, item.file);
      opt.textContent = item.icon + " 切换笔记：" + item.optLabel;
      if (item.id === currentId) {
        opt.selected = true;
        currentValue = opt.value;
      }
      sel.appendChild(opt);
    });
    sel.removeAttribute("onchange");
    sel.addEventListener("change", function () {
      var dest = sel.value;
      if (currentValue) sel.value = currentValue;
      if (dest && dest !== currentValue) {
        window.location.href = dest;
      }
    });
  }

  function initNotesNav() {
    var hubs = document.querySelectorAll("[data-nav-hub]");
    for (var i = 0; i < hubs.length; i++) renderHub(hubs[i]);

    var footers = document.querySelectorAll("[data-nav-footer]");
    for (var j = 0; j < footers.length; j++) renderFooterLinks(footers[j]);

    var switchers = document.querySelectorAll("[data-nav-switcher]");
    for (var k = 0; k < switchers.length; k++) renderSwitcher(switchers[k]);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initNotesNav);
  } else {
    initNotesNav();
  }
})();

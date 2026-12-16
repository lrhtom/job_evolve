const form = document.getElementById("configForm");
const notice = document.getElementById("notice");
const startButton = document.getElementById("startButton");
const stopButton = document.getElementById("stopButton");
const saveButton = document.getElementById("saveButton");
const runMode = document.getElementById("runMode");
const gatePreset = document.getElementById("gatePreset");
const manualControls = document.getElementById("manualControls");
const loginOverlay = document.getElementById("loginOverlay");
const loginForm = document.getElementById("loginForm");
const loginPassword = document.getElementById("loginPassword");
const loginError = document.getElementById("loginError");
const logoutButton = document.getElementById("logoutButton");
let pollTimer = null;
let authRequired = false;

function stopPolling() {
  if (pollTimer !== null) {
    window.clearInterval(pollTimer);
    pollTimer = null;
  }
}

function showLogin(message = "") {
  stopPolling();
  loginOverlay.hidden = false;
  logoutButton.hidden = true;
  if (message) {
    loginError.textContent = message;
    loginError.hidden = false;
  } else {
    loginError.hidden = true;
  }
  loginPassword.focus();
}

function hideLogin() {
  loginOverlay.hidden = true;
  loginError.hidden = true;
  loginPassword.value = "";
  logoutButton.hidden = !authRequired;
}

async function request(path, options = {}) {
  const response = await fetch(path, { cache: "no-store", credentials: "same-origin", ...options });
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("当前页面不是由 MY_IPC 的 Go 服务提供。请运行 go run ./backend/cmd，再通过服务地址访问");
  }
  const body = await response.json();
  if (response.status === 401 && path !== "/api/login") {
    authRequired = true;
    showLogin(body.error || "会话已失效，请重新登录");
    throw new Error(body.error || "请先登录控制台");
  }
  if (!response.ok) {
    throw new Error(body.error || `请求失败 (${response.status})`);
  }
  return body;
}

function showNotice(message, success = false) {
  notice.textContent = message;
  notice.classList.toggle("success", success);
  notice.hidden = false;
}

function syncGatePresetFromInputs() {
  if (!gatePreset) return;
  const host = form.elements.gateHost.value.trim();
  const port = form.elements.gatePort.value.trim();
  const value = host && port ? `${host}:${port}` : "";
  const matched = [...gatePreset.options].some((opt) => opt.value === value);
  gatePreset.value = matched ? value : "";
}

function fillConfig(config) {
  for (const name of ["gateHost", "gatePort", "ticketBase", "clientId", "passTimeoutSeconds"]) {
    form.elements[name].value = config[name];
  }
  syncGatePresetFromInputs();
  form.elements.clientSecret.value = "";
  form.elements.apiKey.value = "";
  form.elements.clientSecret.placeholder = config.hasClientSecret ? "已保存，留空则沿用" : "请输入 Client Secret";
  form.elements.apiKey.placeholder = config.hasApiKey ? "已保存，留空则沿用" : "可选";
}

if (gatePreset) {
  gatePreset.addEventListener("change", () => {
    if (!gatePreset.value) return;
    const sep = gatePreset.value.lastIndexOf(":");
    if (sep > 0) {
      form.elements.gateHost.value = gatePreset.value.slice(0, sep);
      form.elements.gatePort.value = gatePreset.value.slice(sep + 1);
    }
  });
  form.elements.gateHost.addEventListener("input", syncGatePresetFromInputs);
  form.elements.gatePort.addEventListener("input", syncGatePresetFromInputs);
}

function renderState(state) {
  document.getElementById("phaseValue").textContent = state.phase;
  document.getElementById("doorValue").textContent = state.door;
  document.getElementById("ticketValue").textContent = state.ticket;
  document.getElementById("phaseDetail").textContent = state.running ? "上位机正在处理事件" : "上位机未连接闸机";
  document.getElementById("connectionLabel").textContent = state.running ? "运行中" : state.phase;
  document.getElementById("connectionDot").classList.toggle("running", state.running);
  startButton.disabled = state.running;
  stopButton.disabled = !state.running;
  saveButton.disabled = state.running;
  if (gatePreset) gatePreset.disabled = state.running;
  runMode.disabled = state.running;
  if (state.running) {
    runMode.value = state.mode;
  }
  manualControls.hidden = runMode.value !== "manual";
  document.querySelector(".status-grid").classList.toggle("manual", runMode.value === "manual");
  document.getElementById("autoFlow").hidden = runMode.value === "manual";
  document.getElementById("doorBCard").hidden = runMode.value !== "manual";
  document.getElementById("doorBValue").textContent = state.doors?.["2"] || "未知";
  for (const button of manualControls.querySelectorAll("button[data-action]")) {
    button.disabled = !state.running || state.mode !== "manual";
  }
  const countsA = state.counts?.["1"] || { enter: 0, leave: 0 };
  const countsB = state.counts?.["2"] || { enter: 0, leave: 0 };
  document.getElementById("countAEnter").textContent = countsA.enter;
  document.getElementById("countALeave").textContent = countsA.leave;
  document.getElementById("countBEnter").textContent = countsB.enter;
  document.getElementById("countBLeave").textContent = countsB.leave;
  for (const [id, key, label] of [
    ["safetyAlert", "safety", "安全区"],
    ["verificationAlert", "verification", "验证区"],
    ["mantrapAlert", "mantrap", "Mantrap"],
    ["intrusionAlert", "intrusion", "Intrusion"],
  ]) {
    const active = Boolean(state.alerts?.[key]);
    const indicator = document.getElementById(id);
    indicator.textContent = `${label} · ${active ? "告警" : "正常"}`;
    indicator.classList.toggle("active", active);
  }

  const eventList = document.getElementById("eventList");
  if (state.logs.length === 0) {
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const entry of [...state.logs].reverse()) {
    const row = document.createElement("div");
    row.className = `event-row ${entry.kind}`;
    const time = document.createElement("span");
    time.className = "event-time";
    time.textContent = entry.time;
    const kind = document.createElement("span");
    kind.className = "event-kind";
    kind.textContent = ({ system: "系统", scan: "扫码", ticket: "票务", gate: "闸机", error: "错误", warning: "警告" })[entry.kind] || entry.kind;
    const message = document.createElement("span");
    message.className = "event-message";
    message.textContent = entry.message;
    row.append(time, kind, message);
    fragment.append(row);
  }
  eventList.replaceChildren(fragment);
}

async function refreshState() {
  try {
    renderState(await request("/api/state"));
  } catch (error) {
    showNotice(`无法读取上位机状态：${error.message}`);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(form));
  values.gatePort = Number(values.gatePort);
  values.passTimeoutSeconds = Number(values.passTimeoutSeconds);
  try {
    const config = await request("/api/config", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values),
    });
    fillConfig(config);
    showNotice("连接设置已保存", true);
    await refreshState();
  } catch (error) {
    showNotice(error.message);
  }
});

startButton.addEventListener("click", async () => {
  try {
    await request("/api/start", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: runMode.value }),
    });
    showNotice("IPC 已启动，正在连接闸机", true);
    await refreshState();
  } catch (error) {
    showNotice(error.message);
  }
});

runMode.addEventListener("change", () => {
  manualControls.hidden = runMode.value !== "manual";
  document.querySelector(".status-grid").classList.toggle("manual", runMode.value === "manual");
  document.getElementById("autoFlow").hidden = runMode.value === "manual";
  document.getElementById("doorBCard").hidden = runMode.value !== "manual";
});

document.getElementById("monitorIntrusion").addEventListener("change", async (event) => {
  try {
    await request("/api/manual", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "intrusion-monitor", enabled: event.target.checked }),
    });
    showNotice(event.target.checked ? "入侵事件监测已开启" : "入侵事件监测已关闭", true);
  } catch (error) {
    event.target.checked = !event.target.checked;
    showNotice(error.message);
  }
});

function updateLEDColors() {
  const led = Number(document.getElementById("ledGroup").value);
  const colors = led === 4 || led === 8
    ? [[0, "灭"], [1, "绿"], [2, "红"], [4, "黄"], [5, "绿 + 黄"], [8, "蓝"], [15, "全亮"]]
    : [[0, "灭"], [1, "绿"], [2, "红"], [3, "绿 + 红"]];
  document.getElementById("ledColor").replaceChildren(...colors.map(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = `${value} · ${label}`;
    return option;
  }));
}

document.getElementById("ledGroup").addEventListener("change", updateLEDColors);
updateLEDColors();

manualControls.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button || button.disabled) {
    return;
  }
  const input = {
    action: button.dataset.action,
    door: Number(button.dataset.door || document.getElementById("frDoor").value),
    status: Number(button.dataset.status || 0),
    direct: Number(document.getElementById("openDirect").value),
    variant: button.dataset.variant || "",
    led: Number(document.getElementById("ledGroup").value),
    color: Number(document.getElementById("ledColor").value),
    preset: Number(document.getElementById("ledPreset").value),
    cardless: document.getElementById("cardlessOption").checked,
    frChecked: document.getElementById("frOption").checked,
    enterMode: Number(document.getElementById("entryMode").value),
    frMode: Number(document.getElementById("frMode").value),
    frSignal: document.getElementById("frSignal").value,
    voice: Number(document.getElementById("voice").value),
  };
  if (input.action === "pass-direct") {
    input.direct = Number(document.getElementById("passDirect").value);
  }
  if (input.action === "demo-door" && input.status === 1) {
    const label = input.door === 2 ? "B 门" : "A 门";
    if (!window.confirm(`确认远程开启 ${label}？请确保现场通道安全。`)) {
      return;
    }
  }
  if (input.action === "alarm-clear") {
    if (!window.confirm("确认清除设备告警？若现场存在安全区占用，请先确认无人被夹。")) {
      return;
    }
  }
  button.disabled = true;
  try {
    const result = await request("/api/manual", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (input.action === "pass-mode-query" && result.enter_mode) {
      document.getElementById("entryMode").value = result.enter_mode;
      document.getElementById("frMode").value = result.fr_mode;
    }
    showNotice(Array.isArray(result) || result.enter_mode ? JSON.stringify(result) : result.message, true);
    await refreshState();
  } catch (error) {
    showNotice(error.message);
  } finally {
    button.disabled = false;
  }
});

stopButton.addEventListener("click", async () => {
  try {
    await request("/api/stop", { method: "POST" });
    showNotice("正在停止 IPC", true);
    await refreshState();
  } catch (error) {
    showNotice(error.message);
  }
});

async function startConsole() {
  fillConfig(await request("/api/config"));
  await refreshState();
  stopPolling();
  pollTimer = window.setInterval(refreshState, 1000);
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginError.hidden = true;
  const submitBtn = document.getElementById("loginSubmit");
  submitBtn.disabled = true;
  try {
    await request("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: loginPassword.value }),
    });
    hideLogin();
    await startConsole();
  } catch (error) {
    loginError.textContent = error.message;
    loginError.hidden = false;
    loginPassword.select();
  } finally {
    submitBtn.disabled = false;
  }
});

logoutButton.addEventListener("click", async () => {
  try {
    await request("/api/logout", { method: "POST" });
  } catch {
    // 忽略退出时的网络异常，直接切回登录框
  }
  showLogin("已退出登录");
});

async function initialize() {
  try {
    const auth = await request("/api/auth");
    authRequired = Boolean(auth.required);
    if (authRequired && !auth.authenticated) {
      showLogin();
      return;
    }
    hideLogin();
    await startConsole();
  } catch (error) {
    showNotice("请运行 go run ./backend/cmd，并通过服务提供的地址访问控制台。");
  }
}

initialize();

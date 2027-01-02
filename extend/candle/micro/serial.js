import { decorate } from "./art.js?modes=1";
import { SerialSession, encodeMessage, normalizeSerialOptions } from "./serial-core.js";
import { SerialLog } from "./serial-log.js";
import { Scope } from "./scope.js";

const $ = (id) => document.getElementById(id);
const storageKey = "micro-terminal-1:settings";
const rates = [
  300, 600, 1200, 2400, 4800, 9600, 14400, 19200, 38400, 57600, 115200, 128000, 230400, 256000, 460800,
  500000, 576000, 921600, 1000000, 1500000, 2000000, 3000000,
];
const terminal = new SerialLog($("terminalLog"));
const scope = new Scope($("scope"));
const serial = navigator.serial;
const encoder = new TextEncoder();
const separator = new Intl.NumberFormat("en-US");
const fields = {
  baud: "baudRate",
  bits: "dataBits",
  stopBits: "stopBits",
  parity: "parity",
  flow: "flowControl",
};
let ports = [],
  demo = false,
  paused = false,
  chart = false,
  txMode = "text",
  rxMode = "text";
let openedAt,
  rateTime,
  timer,
  lastRx = 0,
  lastTx = 0,
  invalid = false,
  sending = false;
const history = { rx: [], tx: [] };
const drafts = { text: "", hex: "" };

function notice(message, bad = false) {
  $("alert").hidden = !message;
  $("alert").classList.toggle("bad", bad);
  $("alert").querySelector("span").textContent = message;
}
function fault(error) {
  if (error?.name === "NotFoundError" || error?.name === "AbortError") {
    notice("已取消连接。");
    return;
  }
  const description = {
    NetworkError: "请确认设备仍在线，串口未被占用，参数与驱动匹配。",
    SecurityError: "浏览器未授予串口访问权限，请在独立窗口打开并选择设备。",
    InvalidStateError: "串口可能已被占用，请先关闭其他串口窗口。",
    NotSupportedError: "操作系统或设备不支持当前参数。",
  }[error?.name];
  notice([description, error?.message || String(error)].filter(Boolean).join(" "), true);
}
function act(fn) {
  return async (e) => {
    try {
      await fn(e);
    } catch (error) {
      fault(error);
    }
  };
}
function label(id, text) {
  $(id).querySelector("span").textContent = text;
}
function toggle(id, yes) {
  $(id).setAttribute("aria-pressed", String(yes));
}
function putOptions(options) {
  for (const [id, name] of Object.entries(fields)) $(id).value = options[name];
  settings();
}
function options() {
  return normalizeSerialOptions(
    Object.fromEntries(Object.entries(fields).map(([id, name]) => [name, $(id).value])),
  );
}
function settings() {
  try {
    const o = options();
    $("config").textContent =
      o.baudRate +
      " · " +
      o.dataBits +
      o.parity[0].toUpperCase() +
      o.stopBits +
      (o.flowControl === "hardware" ? " · RTS/CTS" : "");
    $("baud").removeAttribute("aria-invalid");
    try {
      localStorage.setItem(storageKey, JSON.stringify(o));
    } catch {}
  } catch {
    $("config").textContent = "检查波特率";
    $("baud").setAttribute("aria-invalid", "true");
  }
}
function portName(port, index) {
  const info = port?.getInfo?.() || {};
  const hex = (n) =>
    Number(n ?? 0)
      .toString(16)
      .padStart(4, "0")
      .toUpperCase();
  if (info.usbVendorId != null) return "USB " + hex(info.usbVendorId) + ":" + hex(info.usbProductId);
  return (info.bluetoothServiceClassId ? "蓝牙串口" : "串口") + (index >= 0 ? " " + (index + 1) : "");
}
async function refreshPorts() {
  if (!serial?.getPorts || session.state !== "closed") return;
  const old = ports[$("port").value];
  let next;
  try {
    next = await serial.getPorts();
  } catch {
    return;
  }
  if (session.state !== "closed") return;
  ports = next;
  $("port").replaceChildren(new Option("连接时选择设备…", "new"));
  ports.forEach((port, i) => $("port").add(new Option(i + 1 + " · " + portName(port, i), String(i))));
  $("port").value = old && ports.includes(old) ? String(ports.indexOf(old)) : "new";
}
function duration(seconds) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
function count(n) {
  if (n < 1024) return separator.format(n) + " B";
  if (n < 1048576) return (n / 1024).toFixed(1) + " KiB";
  return (n / 1048576).toFixed(2) + " MiB";
}
function graph(dir, speed) {
  const points = history[dir];
  points.push(speed);
  if (points.length > 45) points.shift();
  const max = Math.max(1, ...points);
  const path = Array.from({ length: 45 }, (_, i) => {
    const v = points[points.length - 45 + i] || 0;
    return (i ? "L" : "M") + ((i * 112) / 44).toFixed(1) + " " + (24 - (21 * v) / max).toFixed(1);
  }).join(" ");
  $(dir + "Graph").firstElementChild.setAttribute("d", path);
  $(dir + "Rate").textContent = count(Math.round(speed)) + "/s";
}
function counters(idle = false) {
  const s = terminal.stats,
    now = performance.now();
  const seconds = Math.max(0.001, (now - rateTime) / 1000);
  if (openedAt != null) $("elapsed").textContent = duration(Math.floor((now - openedAt) / 1000));
  $("rxTotal").textContent = count(s.rxBytes);
  $("txTotal").textContent = count(s.txBytes);
  $("rxTotal").title = separator.format(s.rxBytes) + " B";
  $("txTotal").title = separator.format(s.txBytes) + " B";
  $("packets").textContent = separator.format(s.rxPackets) + " / " + separator.format(s.txPackets);
  $("dropped").textContent = separator.format(s.dropped);
  graph("rx", idle ? 0 : (s.rxBytes - lastRx) / seconds);
  graph("tx", idle ? 0 : (s.txBytes - lastTx) / seconds);
  rateTime = now;
  lastRx = s.rxBytes;
  lastTx = s.txBytes;
}
function feed(dir, bytes) {
  terminal.append(dir, bytes);
  if (dir === "RX") scope.append(bytes);
  if (!$("blank").hidden) $("blank").hidden = true;
}
function clearCapture() {
  terminal.clear();
  scope.clear();
  pause(false);
  history.rx.length = history.tx.length = 0;
  $("filter").value = "";
  configureLog();
  counters(true);
  $("blank").hidden = false;
}
function status() {
  const open = session.state === "open";
  const sources = { opening: "正在连接…", closing: "正在断开…", closed: "未连接" };
  $("portState").classList.toggle("on", open);
  $("portState").classList.toggle("mock", open && demo);
  const info = demo ? "演示串口" : portName(session.port, ports.indexOf(session.port));
  $("portLabel").textContent = open ? (demo ? "演示中" : info) : sources[session.state];
  $("status").textContent =
    (open ? (demo ? "演示数据 · 未访问硬件" : "串口已连接") : sources[session.state]) +
    (session.auto ? " · 每 " + $("interval").value + " ms 发送" : "") +
    (paused ? " · 显示已暂停" : "");
  $("blankText").textContent = open
    ? "已连接，可以发送指令。设备返回的数据将在这里显示。"
    : "设置串口参数后连接设备，或先用演示数据体验波形。";
}
function compose() {
  let n = 0;
  invalid = false;
  try {
    if ($("payload").value || $("ending").value !== "none") n = makeMessage().length;
    $("byteCount").textContent = separator.format(n) + " B · " + (txMode === "text" ? "UTF-8" : "HEX");
  } catch (e) {
    invalid = true;
    $("byteCount").textContent = e.message;
  }
  $("byteCount").classList.toggle("invalid", invalid);
  const ready = session.state === "open" && !invalid && n > 0 && !sending;
  $("txSend").disabled = !ready || session.auto;
  $("auto").disabled = !ready && !session.auto;
  $("payload").readOnly = session.auto;
  for (const id of ["ending", "interval", "txText", "txHex"]) $(id).disabled = session.auto;
  label("auto", session.auto ? "停止发送" : "自动发送");
  $("auto").classList.toggle("on", session.auto);
  toggle("auto", session.auto);
  $("shortcut").textContent = session.auto ? "切换到后台将停止" : "Ctrl + Enter 发送";
}
function makeMessage() {
  return encodeMessage($("payload").value, txMode, $("ending").value);
}
function update() {
  const state = session.state,
    open = state === "open",
    idle = state === "closed";
  $("settings").disabled = $("defaults").disabled = !idle;
  $("connect").disabled = !(open || idle) || (!open && !serial);
  $("support").hidden = !!serial;
  $("resetHint").hidden = !serial || !idle;
  $("signals").hidden = !open || demo;
  if (!open) {
    $("signals").open = false;
    $("controlStatus").textContent = $("inputSignals").textContent = "";
    $("signalChange").value = "";
    $("applySignal").disabled = true;
  }
  for (const item of $("signalChange").options) {
    item.disabled = item.value.startsWith("requestToSend:") && $("flow").value === "hardware";
  }
  $("connect").classList.toggle("on", open);
  label(
    "connect",
    open ? "断开串口" : state === "opening" ? "正在连接" : state === "closing" ? "正在断开" : "连接串口",
  );
  $("demo").disabled = !idle && !(open && demo);
  label("demo", open && demo ? "结束演示" : "演示串口");
  $("demo").classList.toggle("on", open && demo);
  $("sample").hidden = !idle;
  compose();
  status();
}
function changeState(state) {
  if (state === "open") {
    openedAt = performance.now();
    clearCapture();
    timer = setInterval(counters, 500);
    notice("");
  } else if (state === "closed") {
    clearInterval(timer);
    counters(true);
    openedAt = null;
    demo = false;
    refreshPorts();
  }
  update();
}
const session = new SerialSession({
  onState: changeState,
  onError: fault,
  onBytes: (bytes) => feed("RX", bytes),
  onSent: (bytes) => feed("TX", bytes),
  onAuto: () => {
    compose();
    status();
  },
});

// A loopback device uses the same transport, packet history and export path as USB.
function demoPort() {
  let ticks, stream;
  return {
    getInfo: () => ({}),
    async open() {
      const start = performance.now();
      this.readable = new ReadableStream({
        start(controller) {
          stream = controller;
        },
        cancel() {
          clearInterval(ticks);
          stream = null;
        },
      });
      this.writable = new WritableStream({
        write(bytes) {
          stream?.enqueue(bytes.slice());
        },
      });
      ticks = setInterval(() => {
        if (!stream || stream.desiredSize <= 0) return;
        const t = (performance.now() - start) * 0.001;
        const value = (n) => n.toFixed(3);
        const line =
          "X:" +
          value(2 * Math.sin(t * 3.8)) +
          ", Y:" +
          value(1.4 * Math.cos(t * 3.8)) +
          ", Z:" +
          value(0.56 * Math.sin(t * 9.5) + 0.3 * Math.sin(t * 2.2)) +
          "\n";
        stream.enqueue(encoder.encode(line));
      }, 30);
    },
    async close() {
      clearInterval(ticks);
      stream = null;
      this.readable = this.writable = null;
    },
  };
}

async function connect(simulated) {
  if (session.state === "open") {
    await session.disconnect();
    return;
  }
  if (session.state !== "closed") return;
  const config = simulated ? normalizeSerialOptions() : options();
  const s = terminal.stats;
  if ((s.rxBytes || s.txBytes) && !confirm("新连接将清空上次的日志和波形。继续？")) return;
  notice("");
  demo = simulated;
  const selected = simulated ? demoPort() : (ports[$("port").value] ?? null);
  await session.connect(config, selected);
  if (simulated) {
    scope.setFormat("text");
    selectView(true);
  }
}
function configureLog() {
  terminal.configure({
    mode: rxMode,
    encoding: $("encoding").value,
    direction: $("direction").value,
    filter: $("filter").value,
    follow: $("follow").checked,
    paused,
    timestamps: $("timestamps").checked,
  });
  $("encoding").disabled = rxMode === "hex";
  toggle("rxHex", rxMode === "hex");
  toggle("rxText", rxMode === "text");
}
function selectView(showChart) {
  chart = showChart;
  $("scope").hidden = !chart;
  $("terminal").hidden = chart;
  toggle("logTab", !chart);
  toggle("scopeTab", chart);
  label("saveData", chart ? "导出 CSV" : "导出");
  if (chart) scope.resize();
  else configureLog();
}
function pause(value) {
  paused = value;
  toggle("pauseView", paused);
  $("pauseView").classList.toggle("on", paused);
  $("pauseView").querySelector("i").replaceChildren();
  $("pauseView").querySelector("i").dataset.i = paused ? "play" : "pause";
  decorate();
  label("pauseView", paused ? "继续显示" : "暂停显示");
  configureLog();
  scope.setPaused(paused);
  status();
}
function exportHint() {
  const format = $("format").value;
  $("exportHint").textContent =
    format === "trace"
      ? "按通道导出最近 16,384 行采样，时间为相对毫秒。"
      : format === "binary"
        ? "仅下载保留的原始 RX 字节，保留二进制内容。"
        : "日志最多保留 2 MiB 或 8,192 次收发。较早记录可能已被淘汰。";
}
function save() {
  const fmt = $("format").value;
  let file;
  if (fmt === "trace") {
    const samples = scope.exportCSV();
    if (!samples) {
      $("exportHint").textContent = "还没有数值样本，请检查波形输入格式。";
      return;
    }
    file = new Blob([samples], { type: "text/csv;charset=utf-8" });
  } else file = terminal.exportData(fmt);
  const stats = terminal.stats;
  if (!file.size || (fmt !== "trace" && !(stats.rxBytes || stats.txBytes))) {
    $("exportHint").textContent = "当前没有可导出的记录。";
    return;
  }
  const link = document.createElement("a");
  const ext = { trace: "csv", text: "txt", hex: "txt", csv: "csv", binary: "bin" }[fmt];
  link.download =
    "Candle-" + fmt + "-" + new Date().toISOString().slice(0, 19).replaceAll(":", "-") + "." + ext;
  link.href = URL.createObjectURL(file);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
  $("exportBox").close();
}
function init() {
  decorate();
  for (const rate of rates) $("preset").add(new Option(rate, rate));
  let stored;
  try {
    stored = normalizeSerialOptions(JSON.parse(localStorage.getItem(storageKey) || "{}"));
  } catch {}
  putOptions(stored || normalizeSerialOptions());
  $("preset").onchange = () => {
    if ($("preset").value) $("baud").value = $("preset").value;
    $("preset").value = "";
    settings();
  };
  $("settings").oninput = settings;
  $("defaults").onclick = () => putOptions(normalizeSerialOptions());
  $("connect").onclick = act(() => connect(false));
  $("readSignals").onclick = act(async () => {
    const s = await session.getSignals();
    $("inputSignals").textContent = Object.entries({
      CTS: s.clearToSend,
      DSR: s.dataSetReady,
      DCD: s.dataCarrierDetect,
      RI: s.ringIndicator,
    })
      .map(([key, value]) => key + " " + (value === undefined ? "—" : Number(value)))
      .join(" · ");
  });
  $("signalChange").onchange = () => {
    $("applySignal").disabled = !$("signalChange").value;
  };
  $("applySignal").onclick = act(async () => {
    const select = $("signalChange");
    if (!select.value) return;
    const action = select.selectedOptions[0].text;
    const [key, value] = select.value.split(":");
    select.value = "";
    $("applySignal").disabled = true;
    $("controlStatus").textContent = "";
    if (!confirm(action + " 可能让设备复位，确认继续？")) return;
    const port = session.port;
    await session.setSignals({ [key]: value === "1" });
    if (session.port === port) $("controlStatus").textContent = "已执行 · " + action;
  });
  $("demo").onclick = $("sample").onclick = act(() => connect(true));
  $("help").onclick = () => $("manual").showModal();
  $("dismiss").onclick = () => notice("");
  $("logTab").onclick = () => selectView(false);
  $("scopeTab").onclick = () => selectView(true);
  $("rxText").onclick = () => {
    rxMode = "text";
    configureLog();
  };
  $("rxHex").onclick = () => {
    rxMode = "hex";
    configureLog();
  };
  for (const key of ["encoding", "direction", "timestamps", "follow", "filter"])
    $(key).oninput = configureLog;
  $("pauseView").onclick = () => pause(!paused);
  $("clearAll").onclick = () => {
    const s = terminal.stats;
    if (!(s.rxBytes || s.txBytes) || confirm("清空日志、波形和收发统计？")) clearCapture();
  };
  $("saveData").onclick = () => {
    $("format").value = chart ? "trace" : rxMode;
    exportHint();
    $("exportBox").showModal();
  };
  $("format").onchange = exportHint;
  $("download").onclick = act(save);
  $("txText").onclick = $("txHex").onclick = (e) => {
    drafts[txMode] = $("payload").value;
    txMode = e.currentTarget.id === "txHex" ? "hex" : "text";
    toggle("txText", txMode === "text");
    toggle("txHex", txMode === "hex");
    $("payload").value = drafts[txMode];
    $("payload").placeholder = txMode === "text" ? "输入要发送的文本" : "输入十六进制字节，例如 70 0A";
    compose();
    $("payload").focus();
  };
  $("ending").onchange = $("payload").oninput = compose;
  $("payload").onkeydown = (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.repeat) {
      e.preventDefault();
      $("txSend").click();
    }
  };
  $("txSend").onclick = act(async () => {
    const bytes = makeMessage();
    sending = true;
    compose();
    try {
      await session.send(bytes);
      notice("");
    } finally {
      sending = false;
      compose();
    }
  });
  $("auto").onclick = act(() => {
    if (session.auto) session.stopAuto();
    else {
      if (document.hidden) throw Error("请在当前可见页面操作");
      session.startAuto(makeMessage(), Number($("interval").value));
      notice("");
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && session.auto) {
      session.stopAuto();
      notice("页面切到后台，已停止自动发送。");
    }
  });
  $("devMode").onclick = act(async (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    const s = terminal.stats;
    if (session.state === "closed" && !(s.rxBytes || s.txBytes)) return;
    e.preventDefault();
    if (!confirm("切换至开发模式会断开连接并清空本页数据，请确认已导出所需日志。继续？")) return;
    await session.disconnect();
    location.assign($("devMode").href);
  });
  window.addEventListener("pagehide", () => {
    session.stopAuto();
    session.disconnect().catch(() => {});
  });
  serial?.addEventListener?.("connect", refreshPorts);
  serial?.addEventListener?.("disconnect", refreshPorts);
  refreshPorts();
  counters(true);
  configureLog();
  update();
  $("desk").inert = false;
}
init();

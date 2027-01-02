// Serial telemetry is measured at the host. Samples delivered in the same USB
// packet share a timestamp; "按序号" exposes their order without inventing a rate.
const COLORS = [
  "#64e0b6",
  "#ff9b66",
  "#80baff",
  "#d4a0ff",
  "#ffe18a",
  "#fb8fa8",
  "#53d9f7",
  "#a7e784",
  "#b2b2ff",
  "#f79ee5",
  "#ffc896",
  "#e4eaf5",
];
const FORMATS = {
  text: ["文本行"],
  u8: ["UInt8", 1, "getUint8"],
  i16le: ["Int16 LE", 2, "getInt16"],
  i16be: ["Int16 BE", 2, "getInt16"],
  u16le: ["UInt16 LE", 2, "getUint16"],
  u16be: ["UInt16 BE", 2, "getUint16"],
  f32le: ["Float32 LE", 4, "getFloat32"],
  f32be: ["Float32 BE", 4, "getFloat32"],
};
const LIMIT = 16384;
const MAX_LINE = 4096;
const label = /^[\p{L}_][\p{L}\p{M}\p{N}_.%°/-]{0,39}$/u;
const pair =
  /^(?:([\p{L}_][\p{L}\p{M}\p{N}_.%°/-]{0,39})[:=])?([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)$/u;

// Only accept entire numeric records, never mine numbers from diagnostic text.
export function parseSample(line) {
  if (line.length > MAX_LINE || line.includes("\uFFFD")) return null;
  line = line.trim();
  if (!line) return null;
  if (line.startsWith("{")) {
    let object;
    try {
      object = JSON.parse(line);
    } catch {
      return null;
    }
    const rows = Object.entries(object).filter(
      ([name, value]) => label.test(name) && Number.isFinite(value),
    );
    return rows.length ? rows : null;
  }
  const tokens = line.replace(/[ \t]*([:=])[ \t]*/g, "$1").split(/[ \t]*[,;][ \t]*|[ \t]+/);
  const sample = [],
    keys = new Set();
  let named;
  for (const token of tokens) {
    const fields = token.match(pair);
    if (!fields) return null;
    named ??= !!fields[1];
    const key = fields[1] || "CH" + (sample.length + 1);
    const number = Number(fields[2]);
    if (named !== !!fields[1] || keys.has(key) || !Number.isFinite(number)) return null;
    sample.push([key, number]);
    keys.add(key);
  }
  return sample;
}

// One circular time column shared by every signal. NaN is the missing marker;
// strings, empty fields and absent JSON keys never silently turn into zeros.
export class TraceBuffer {
  constructor(capacity = LIMIT) {
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > LIMIT) throw RangeError("无效的采样容量");
    this.capacity = capacity;
    this.format = "text";
    this.clear();
  }
  clear() {
    this.decoder = new TextDecoder();
    this.tail = new Uint8Array(0);
    this.partial = "";
    this.discard = false;
    this.origin = undefined;
    this.total = 0;
    this.time = new Float64Array(this.capacity);
    this.channels = new Map();
    this.truncated = false;
  }
  setFormat(format) {
    if (!Object.hasOwn(FORMATS, format)) throw RangeError("不支持的数据格式");
    if (this.format === format) return false;
    this.format = format;
    this.clear();
    return true;
  }
  get start() {
    return Math.max(0, this.total - this.capacity);
  }
  get size() {
    return this.total - this.start;
  }
  at(i) {
    return this.time[i % this.capacity];
  }
  // Freeze a view only on explicit pause. Data capture can continue in place.
  snapshot() {
    const result = Object.assign(Object.create(TraceBuffer.prototype), this);
    result.time = this.time.slice();
    result.channels = new Map([...this.channels].map(([k, v]) => [k, v.slice()]));
    return result;
  }
  _column(name) {
    let column = this.channels.get(name);
    if (column) return column;
    if (this.channels.size === COLORS.length) {
      this.truncated = true;
      return null;
    }
    column = new Float64Array(this.capacity).fill(NaN);
    this.channels.set(name, column);
    return column;
  }
  _row(stamp) {
    this.origin ??= stamp;
    const slot = this.total % this.capacity;
    const prev = this.total ? this.at(this.total - 1) : 0;
    this.time[slot] = Math.max(prev, stamp - this.origin);
    this.total++;
    return slot;
  }
  _record(sample, stamp) {
    let slot;
    for (const [key, value] of sample) {
      const column = this._column(key);
      if (!column) continue;
      if (slot === undefined) {
        slot = this._row(stamp);
        for (const data of this.channels.values()) data[slot] = NaN;
      }
      column[slot] = value;
    }
  }
  append(bytes, stamp = performance.now()) {
    if (!Number.isFinite(stamp)) throw RangeError("无效的采样时间");
    const before = this.total;
    if (this.format !== "text") {
      const [name, stride, getter] = FORMATS[this.format];
      const little = this.format.endsWith("le");
      if (this.tail.byteLength) {
        const joined = new Uint8Array(this.tail.byteLength + bytes.byteLength);
        joined.set(this.tail);
        joined.set(bytes, this.tail.byteLength);
        bytes = joined;
      }
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const end = view.byteLength - (view.byteLength % stride);
      this.tail = new Uint8Array(bytes.subarray(end));
      const signal = this._column(name);
      for (let p = 0; p < end; p += stride) {
        const number = view[getter](p, little);
        if (Number.isFinite(number)) signal[this._row(stamp)] = number;
      }
      return this.total - before;
    }
    const text = this.decoder.decode(bytes, { stream: true });
    let start = 0;
    for (let i = 0; i <= text.length; i++) {
      if (i < text.length && text[i] !== "\r" && text[i] !== "\n") continue;
      if (i - start + this.partial.length > MAX_LINE) this.discard = true;
      if (!this.discard) this.partial += text.slice(start, i);
      if (i === text.length) break;
      if (!this.discard && this.partial) {
        const sample = parseSample(this.partial);
        if (sample) this._record(sample, stamp);
      }
      this.partial = "";
      this.discard = false;
      start = i + 1;
    }
    return this.total - before;
  }
  lowerBound(time) {
    let lo = this.start,
      hi = this.total;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (this.at(mid) < time) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  statistics(values, first = this.start) {
    let count = 0,
      min = Infinity,
      max = -Infinity,
      last,
      mean = 0;
    for (let i = Math.max(this.start, first); i < this.total; i++) {
      const v = values[i % this.capacity];
      if (!Number.isFinite(v)) continue;
      count++;
      min = Math.min(v, min);
      max = Math.max(v, max);
      last = v;
      const delta = v - mean;
      mean = Number.isFinite(delta) ? mean + delta / count : mean * ((count - 1) / count) + v / count;
    }
    return count ? { count, min, max, last, mean } : { count };
  }
  exportCSV() {
    if (!this.size) return "";
    const output = [
      ["sample", "elapsed_ms", ...[...this.channels.keys()].map((k) => '"' + k + '"')].join(","),
    ];
    for (let i = this.start; i < this.total; i++) {
      const row = [i + 1, Number(this.at(i).toFixed(6))];
      for (const col of this.channels.values()) {
        const value = col[i % this.capacity];
        row.push(Number.isFinite(value) ? value : "");
      }
      output.push(row.join(","));
    }
    return output.join("\r\n") + "\r\n";
  }
}

const markup = `
<style>
 :host{display:block;min-width:0;min-height:0;height:100%;color-scheme:dark}
 :host([hidden]),[hidden]{display:none!important}
 *{box-sizing:border-box}
 .scope{--text:#dfe6ee;--line:#29323e;--mute:#99a9bd;--ink:#0e131a;--numeric:var(--mono,Consolas,monospace);display:flex;flex-direction:column;container-type:inline-size;height:100%;min-height:0;overflow:auto;background:#10151d;color:var(--text);font:12px/1.45 "Segoe UI","Microsoft YaHei",sans-serif;scrollbar-color:#384458 transparent;scrollbar-width:thin}
 .top,.controls,.count,label{display:flex;align-items:center;gap:8px}
 .top{justify-content:space-between;flex-wrap:wrap;padding:8px 14px;background:#131a23;border-bottom:1px solid var(--line)}
 .count{gap:6px;color:var(--mute);white-space:nowrap}
 #points{color:#e6ecf4;font:600 13px var(--numeric)}
 #rate{padding-left:10px;margin-left:4px;border-left:1px solid #394555;font:12px var(--numeric)}
 #limit{color:#ffb883}
 .controls{gap:10px;white-space:nowrap;flex-wrap:wrap}
 input{accent-color:#64e0b6;cursor:pointer;margin:0}
 select{font:inherit;background:#10151d;color:var(--text);padding:4px 7px;border:1px solid #34404e;border-radius:6px;min-width:72px;cursor:pointer}
 select:hover{border-color:#657d92}
 select:focus-visible,input:focus-visible,button:focus-visible,.canvas:focus-visible{outline:1px solid #ff9b66;outline-offset:1px}
 label{gap:5px;cursor:pointer;color:#bcc8d6}
 .plot{position:relative;flex:1 0 128px;min-height:128px;overflow:hidden;background:#0d1219}
 .canvas{display:block;position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y}
 .guide{position:absolute;inset:0;pointer-events:none;display:grid;align-content:center;text-align:center;justify-items:center;gap:7px;padding:8px;background:radial-gradient(ellipse at center,#0e151e 5%,#0e151ed4 28%,transparent 76%)}
 .guide strong{font-size:14px;letter-spacing:.02em;font-weight:550}
 .guide span{color:var(--mute);max-width:95%;font-size:12px}
 .guide code{color:#83d9bd;font:12px var(--numeric)}
 #tip{position:absolute;pointer-events:none;background:#1b2532f7;border:1px solid #39485a;border-radius:7px;box-shadow:0 5px 16px #0005;max-width:min(235px,80%);padding:7px 10px;color:#c0cddd;font:11px/1.5 var(--numeric);overflow:hidden}
 #tip>div{display:flex;gap:12px;align-items:center;justify-content:space-between}
 #tip span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 #tip b{font-weight:500;color:var(--text)}
 .stats{flex:0 0 auto;max-height:clamp(90px,28%,140px);overflow:auto;border-top:1px solid var(--line);scrollbar-width:thin;scrollbar-color:#384458 transparent}
 table{width:100%;text-align:right;border-spacing:0;table-layout:fixed;font-variant-numeric:tabular-nums;color:#cdd8e4}
 th,td{padding:5px 11px;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;line-height:18px}
 th{font-weight:450;color:var(--mute);background:#181f29;position:sticky;top:0;z-index:1}
 td{font-family:var(--numeric);border-top:1px solid #202934}
 th:first-child,td:first-child{width:24%;text-align:left;padding-left:15px}
 td:nth-child(2){color:var(--trace);font-weight:600}
 td:last-child,th:last-child{width:12%;padding-right:16px}
 tr:hover td{background:#19232f}
 tr[data-muted] td{color:#7a8a9c}
 tr[data-muted] button:before{background:transparent}
 button{display:flex;align-items:center;gap:7px;width:100%;font:inherit;color:inherit;border:0;padding:0;background:transparent;cursor:pointer;text-align:left}
 button:before{content:"";border:1.5px solid var(--trace);background:var(--trace);width:10px;height:10px;border-radius:3px;box-sizing:border-box;flex:none}
 button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 @container (max-width:650px){
  .top{padding:6px 9px;gap:6px}.controls{gap:6px}.count{gap:4px}#rate{display:none}
  th,td{padding:4px 6px} td:last-child,th:last-child{display:none}td:first-child,th:first-child{width:26%;padding-left:8px}
  label{gap:4px}select{padding:4px;min-width:63px}
 }
 @container (max-width:420px){
  .top{justify-content:center}.count{display:none}.controls{gap:6px;justify-content:center}
  th,td{font-size:11px;padding:4px 3px}button{gap:4px}td:first-child,th:first-child{width:24%}
 }
</style>
<div class="scope">
 <div class="top">
  <div class="count" title="当前窗口内的采样行数及其平均接收速率，最多保留 16,384 行"><span id="points">0</span> 个采样<span id="rate"></span><span id="limit"></span></div>
  <div class="controls">
   <select aria-label="波形数据格式" id="format" title="更改格式会清空波形数据，不影响串口日志"></select>
   <select aria-label="显示范围" id="range">
    <option value="2000">2 秒</option><option value="10000" selected>10 秒</option><option value="30000">30 秒</option>
    <option value="60000">1 分钟</option><option value="0">全部</option><option value="-1">按序号</option>
   </select>
   <label title="取消勾选以锁定当前纵轴范围"><input id="auto" type="checkbox" checked>自动缩放</label>
  </div>
 </div>
 <div class="plot">
  <canvas class="canvas" tabindex="0" aria-label="串口波形。使用方向键检查采样点，按 Esc 清除游标。"></canvas>
  <div id="tip" hidden></div>
  <div class="guide">
   <svg width="50" height="24" viewBox="0 0 50 24" fill="none" stroke="#64e0b6" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M1 13h8l4-6 5 11L24 2l6 20 5-13 4 4h10"/>
   </svg>
   <strong id="message"></strong><span id="how"></span><code id="example"></code>
  </div>
 </div>
 <div class="stats" hidden>
  <table aria-label="当前可见时间范围内的通道统计">
   <thead><tr><th title="单击通道显隐曲线">通道</th><th>最新值</th><th>最小值</th><th>最大值</th><th>平均值</th><th>样本数</th></tr></thead>
   <tbody></tbody>
  </table>
 </div>
</div>`;

function number(v, digits = 5) {
  if (!Number.isFinite(v)) return "—";
  if (!v) return "0";
  return Math.abs(v) >= 1e6 || Math.abs(v) < 1e-4
    ? v.toExponential(Math.min(3, digits - 1))
    : String(+v.toPrecision(digits));
}
function scale(min, max) {
  if (!(min <= max)) return [0, 1];
  const pad = min === max ? Math.max(0.5, Math.abs(min) * 0.1) : max * 0.08 - min * 0.08;
  const a = min - pad,
    b = max + pad;
  return [Number.isFinite(a) ? a : min, Number.isFinite(b) ? b : max];
}
// Align grid lines to readable units as the visible time window moves.
function grid(low, high, target, whole = false) {
  const raw = (high - low) / target;
  if (!Number.isFinite(raw) || raw <= 0) return [low, high];
  const unit = 10 ** Math.floor(Math.log10(raw));
  const factor = [1, 2, 2.5, 5, 10].find((x) => x * unit >= raw) ?? 10;
  const step = whole ? Math.max(1, Math.ceil(factor * unit)) : factor * unit;
  if (!step || !Number.isFinite(step)) return [low, high];
  const start = Math.ceil(low / step - 1e-9);
  const ticks = [];
  for (let i = 0; i <= target; i++) {
    const value = (start + i) * step;
    if (value > high + step * 1e-9) break;
    if (value >= low - step * 1e-9 && Number.isFinite(value)) ticks.push(value);
  }
  return ticks.length ? ticks : [low, high];
}
function setText(node, value) {
  const text = String(value);
  if (node.textContent !== text) node.textContent = text;
}

export class Scope {
  constructor(container) {
    this.container = container;
    this.trace = new TraceBuffer();
    this.hidden = new Set();
    this.rows = new Map();
    const root = (this.root = container.shadowRoot || container.attachShadow({ mode: "open" }));
    root.innerHTML = markup;
    this.q = (s) => root.querySelector(s);
    this.surface = this.q(".canvas");
    this.ctx = this.surface.getContext("2d");
    const format = this.q("#format");
    for (const [key, [title]] of Object.entries(FORMATS)) format.add(new Option(title, key));
    format.onchange = () => this.setFormat(format.value);
    this.q("#range").onchange = () => {
      this.pointer = null;
      this.resize();
    };
    this.q("#auto").onchange = () => this.resize();
    this.surface.onpointermove = this.surface.onpointerdown = (e) => {
      this.pointer = e.offsetX;
      this.resize();
    };
    this.surface.onpointerleave =
      this.surface.onpointercancel =
      this.surface.onblur =
        () => {
          this.pointer = null;
          this.resize();
        };
    this.surface.onkeydown = (e) => {
      if (!["ArrowLeft", "ArrowRight", "Escape"].includes(e.key)) return;
      e.preventDefault();
      if (e.key === "Escape") this.pointer = null;
      else if (this.window) {
        const v = this.window,
          i = Math.min(
            v.next - 1,
            Math.max(v.first, (v.nearest ?? v.next - 1) + (e.key === "ArrowLeft" ? -1 : 1)),
          );
        this.pointer = v.x(i);
      }
      this.resize();
    };
    this.observer = new ResizeObserver(([entry]) => {
      this.concealed = !entry.contentRect.width || !entry.contentRect.height;
      if (!this.concealed) this.resize();
    });
    this.observer.observe(this.surface);
    this.resize();
  }
  append(bytes, timestampMs = performance.now()) {
    if (this.disposed) return;
    const count = this.trace.append(bytes, timestampMs);
    if (count && !this.frozen && !this.concealed) this.resize();
    return count;
  }
  clear() {
    this.trace.clear();
    this._reset();
  }
  setFormat(format) {
    if (this.trace.setFormat(format)) {
      this.q("#format").value = format;
      this._reset();
    }
  }
  _reset() {
    this.hidden.clear();
    this.pointer = this.bounds = this.window = null;
    this.q("tbody").replaceChildren();
    this.rows.clear();
    if (this.frozen) this.frozen = this.trace.snapshot();
    this.resize();
  }
  setPaused(paused) {
    if (!!paused === !!this.frozen) return;
    this.frozen = paused ? this.trace.snapshot() : null;
    this.resize();
  }
  exportCSV() {
    return this.trace.exportCSV();
  }
  destroy() {
    this.disposed = true;
    if (this.frame) cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.root.replaceChildren();
    this.trace.clear();
    this.rows.clear();
    this.window = this.frozen = null;
  }
  resize() {
    if (this.frame || this.disposed) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this._draw();
    });
  }
  _stats(data, first, width) {
    let low = Infinity,
      high = -Infinity,
      index = 0;
    const signals = [];
    for (const [name, column] of data.channels) {
      const color = COLORS[index++];
      let row = this.rows.get(name);
      if (!row) {
        row = document.createElement("tr");
        row.style.setProperty("--trace", color);
        const button = document.createElement("button");
        button.type = "button";
        button.title = name + " · 点击切换显示";
        const label = document.createElement("span");
        label.textContent = name;
        button.append(label);
        button.onclick = () => {
          if (this.hidden.has(name)) this.hidden.delete(name);
          else this.hidden.add(name);
          this.resize();
        };
        row.insertCell().append(button);
        for (let n = 0; n < 5; n++) row.insertCell();
        this.rows.set(name, row);
        this.q("tbody").append(row);
      }
      const muted = this.hidden.has(name);
      row.toggleAttribute("data-muted", muted);
      row.querySelector("button").setAttribute("aria-pressed", String(!muted));
      const { min, max, mean, last, count } = data.statistics(column, first);
      [last, min, max, mean, count].forEach((v, k) => {
        const cell = row.cells[k + 1];
        setText(cell, number(v, width < 530 ? 4 : 5));
        const title = v === undefined ? "" : String(v);
        if (cell.title !== title) cell.title = title;
      });
      if (!muted && count) {
        signals.push({ name, column, color });
        low = Math.min(low, min);
        high = Math.max(high, max);
      }
    }
    if (!this.bounds || this.q("#auto").checked) this.bounds = low <= high ? scale(low, high) : null;
    return signals;
  }

  _draw() {
    const canvas = this.surface,
      ctx = this.ctx,
      data = this.frozen || this.trace;
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const table = this.q(".stats");
    if (table.hidden !== !data.size) table.hidden = !data.size;
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 4);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = '11px Consolas,"Microsoft YaHei",monospace';
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const duration = Number(this.q("#range").value);
    const last = data.total - 1;
    const end = data.size ? data.at(last) : 0;
    const first = duration > 0 ? data.lowerBound(end - duration) : data.start;
    const count = data.total - first;
    const elapsed = count ? end - data.at(first) : 0;
    setText(this.q("#points"), count.toLocaleString());
    setText(this.q("#rate"), elapsed > 0 ? number(((count - 1) * 1000) / elapsed, 4) + " Sa/s" : "");
    setText(this.q("#limit"), data.truncated ? "仅前 12 通道" : data.start ? "滚动记录" : "");
    const signals = this._stats(data, first, width);
    const [bottom, top] = this.bounds || [0, 1];
    const sequence = duration < 0 || (count > 1 && !elapsed);
    const axisStart = sequence
      ? first + 1
      : duration > 0
        ? Math.max(0, end - duration)
        : count
          ? data.at(first)
          : 0;
    const span = sequence ? Math.max(1, count - 1) : duration > 0 ? duration : elapsed || 1000;
    const w = width - (width < 450 ? 14 : 20),
      h = height - 23;
    const nY = Math.max(2, Math.min(8, Math.floor((h - 12) / 37)));
    const levels = grid(bottom, top, nY);
    const labels = levels.map((v) => number(v, 5));
    const left = Math.max(44, ...labels.map((s) => Math.ceil(ctx.measureText(s).width) + 14));
    const right = Math.max(left + 1, w),
      yTop = 13;
    const nX = Math.max(2, Math.min(12, Math.floor((right - left) / 88)));
    const x = (i) => left + ((right - left) * ((sequence ? i + 1 : data.at(i)) - axisStart)) / span;
    const div = Number.isFinite(top - bottom) ? 1 : 2;
    const y = (value) =>
      Math.min(
        h + height,
        Math.max(-height, yTop + (h - yTop) * ((top / div - value / div) / (top / div - bottom / div))),
      );
    const align = (v) => (Math.round(v * ratio) + 0.5) / ratio;
    ctx.fillStyle = "#8797ad";
    ctx.strokeStyle = "#25303e";
    ctx.lineWidth = 1 / ratio;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.beginPath();
    for (let i = 0; i < levels.length; i++) {
      const py = align(y(levels[i]));
      ctx.moveTo(left, py);
      ctx.lineTo(right, py);
      if (count) ctx.fillText(labels[i], left - 9, py);
    }
    for (const tick of grid(axisStart, axisStart + span, nX, sequence)) {
      const px = align(left + ((right - left) * (tick - axisStart)) / span);
      ctx.moveTo(px, yTop);
      ctx.lineTo(px, h);
      if (!count) continue;
      const text = sequence
        ? "#" + Math.round(tick)
        : duration === 0 && span < 1500
          ? number(tick, 6) + " ms"
          : number(tick / 1000, 6) + " s";
      ctx.textAlign = "center";
      const labelWidth = Math.min(ctx.measureText(text).width, Math.max(35, ((right - left) / nX) * 0.91));
      ctx.fillText(
        text,
        Math.min(right - labelWidth / 2, Math.max(left + labelWidth / 2, px)),
        h + 13,
        labelWidth,
      );
    }
    ctx.stroke();
    this.q(".guide").hidden = signals.length !== 0;
    this.q("#tip").hidden = true;
    this.window = null;
    if (!signals.length) {
      const text = data.format === "text";
      setText(this.q("#message"), count ? "所有通道已隐藏" : this.frozen ? "视图已暂停" : "等待采样数据");
      setText(
        this.q("#how"),
        count
          ? "点击下方通道名称以恢复曲线"
          : text
            ? "每行一组数值，支持逗号、空格、标签或 JSON"
            : "按 " + FORMATS[data.format][0] + " 连续解码单通道数据",
      );
      setText(this.q("#example"), !count && text ? "23.6,48.2   ·   T:23.6 H:48.2" : "");
      return;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(left - 3, yTop - 3, right - left + 6, h - yTop + 6);
    ctx.clip();
    for (const { column, color } of signals) {
      ctx.beginPath();
      ctx.strokeStyle = ctx.fillStyle = color;
      ctx.lineWidth = 1.75;
      // Min/max envelope preserves short spikes when many samples share a pixel.
      let pixel = -Infinity,
        min,
        max,
        final,
        px,
        points = 0;
      const flush = () => {
        if (min !== max) {
          ctx.lineTo(px, min);
          ctx.lineTo(px, max);
          ctx.lineTo(px, final);
        }
      };
      for (let i = first; i <= last; i++) {
        const value = column[i % data.capacity];
        if (!Number.isFinite(value)) continue;
        const sx = x(i),
          sy = y(value);
        const key = Math.floor(sx * ratio);
        if (key !== pixel) {
          if (points) flush();
          pixel = key;
          px = sx;
          min = max = final = sy;
          if (!points) ctx.moveTo(px, sy);
          else ctx.lineTo(px, sy);
          points++;
        } else {
          min = Math.min(min, sy);
          max = Math.max(max, sy);
          final = sy;
        }
      }
      if (points) {
        flush();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, final, 2.4, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.restore();
    this.window = { first, next: data.total, x };
    if (this.pointer == null || this.pointer < left - 3 || this.pointer > right + 3) return;
    let lo = first,
      hi = last;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (x(mid) < this.pointer) lo = mid + 1;
      else hi = mid;
    }
    const i = lo > first && this.pointer - x(lo - 1) < x(lo) - this.pointer ? lo - 1 : lo;
    this.window.nearest = i;
    const px = x(i);
    ctx.save();
    ctx.strokeStyle = "#a5b6c991";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(px, yTop);
    ctx.lineTo(px, h);
    ctx.stroke();
    ctx.restore();
    const tip = this.q("#tip");
    tip.hidden = false;
    tip.textContent = "#" + (i + 1) + "  ·  " + number(data.at(i) / 1000, 7) + " s";
    for (const { name, column, color } of signals) {
      const value = column[i % data.capacity];
      if (!Number.isFinite(value)) continue;
      const py = y(value);
      if (py >= yTop && py <= h) {
        ctx.fillStyle = color;
        ctx.strokeStyle = "#10151d";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }
      const item = document.createElement("div");
      const title = document.createElement("span");
      title.textContent = name;
      title.style.color = color;
      const reading = document.createElement("b");
      reading.textContent = number(value, 7);
      item.append(title, reading);
      tip.append(item);
    }
    tip.style.maxHeight = height - 12 + "px";
    tip.style.top = "6px";
    tip.style.left =
      Math.max(2, px + tip.offsetWidth + 14 < width ? px + 10 : px - 10 - tip.offsetWidth) + "px";
  }
}

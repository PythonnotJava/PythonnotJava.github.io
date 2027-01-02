// Universal terminal transport. It has no board profile, bootloader or text protocol.
const MAX_MESSAGE = 65536;
const HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0").toUpperCase());
const ENDINGS = { none: [], lf: [10], crlf: [13, 10], cr: [13] };
const encoder = new TextEncoder();
const defaults = {
  baudRate: 115200,
  dataBits: 8,
  parity: "none",
  stopBits: 1,
  flowControl: "none",
  bufferSize: 65536,
};

function integer(value, min, max, label) {
  if (typeof value === "string" && /^\d+$/.test(value.trim())) value = Number(value);
  if (!Number.isInteger(value) || value < min || value > max)
    throw new RangeError(label + "应为 " + min + " 至 " + max + " 的整数");
  return value;
}

export function normalizeSerialOptions(options = {}) {
  if (!options || typeof options !== "object" || Array.isArray(options))
    throw new TypeError("无效的串口配置");
  for (const key of Object.keys(options))
    if (!Object.hasOwn(defaults, key)) throw new TypeError("未知串口参数 " + key);
  const config = { ...defaults, ...options };
  config.baudRate = integer(config.baudRate, 1, 0xffffffff, "波特率");
  config.dataBits = integer(config.dataBits, 7, 8, "数据位");
  config.stopBits = integer(config.stopBits, 1, 2, "停止位");
  config.bufferSize = integer(config.bufferSize, 1, 16 * 1024 * 1024 - 1, "缓冲区大小");
  if (!["none", "even", "odd"].includes(config.parity))
    throw new RangeError("校验方式仅支持 none、even、odd");
  if (!["none", "hardware"].includes(config.flowControl)) throw new RangeError("流控仅支持 none、hardware");
  return config;
}

function bytesOf(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  throw new TypeError("需要字节数组");
}

function checkSize(size) {
  if (!size) throw new RangeError("请输入发送内容");
  if (size > MAX_MESSAGE) throw new RangeError("单次发送不能超过 65536 字节");
}

export function encodeMessage(text, mode = "text", ending = "none") {
  if (typeof text !== "string") throw new TypeError("发送内容应为字符串");
  if (!Object.hasOwn(ENDINGS, ending)) throw new RangeError("无效的行尾设置");
  const end = ENDINGS[ending];
  let data;
  if (mode === "text") {
    data = encoder.encode(text);
  } else if (mode === "hex") {
    const tokens = text.trim() ? text.trim().split(/\s+/) : [];
    const parts = tokens.map((token) => token.replace(/^0x/i, ""));
    if (parts.some((p) => p.length % 2 || !/^[0-9a-f]+$/i.test(p)))
      throw new RangeError("请输入完整的十六进制字节，例如 00 FF 0D 0A");
    const hex = parts.join("");
    checkSize(hex.length / 2 + end.length);
    data = new Uint8Array(hex.length / 2);
    for (let i = 0; i < data.length; i++) data[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  } else {
    throw new RangeError("发送模式仅支持 text、hex");
  }
  checkSize(data.length + end.length);
  if (!end.length) return data;
  const result = new Uint8Array(data.length + end.length);
  result.set(data);
  result.set(end, data.length);
  return result;
}

export function formatHex(input) {
  const bytes = bytesOf(input);
  const parts = new Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) parts[i] = HEX[bytes[i]];
  return parts.join(" ");
}

const cancelled = () => new DOMException("串口连接已关闭", "AbortError");
const asError = (e) => (e instanceof Error ? e : new Error(String(e)));

export class SerialSession {
  #connection = null;
  #state = "closed";
  #schedule = null;
  #events;

  constructor({ onState, onBytes, onSent, onError, onAuto } = {}) {
    this.#events = { onState, onBytes, onSent, onError, onAuto };
  }
  get state() {
    return this.#state;
  }
  get port() {
    return this.#connection?.port ?? null;
  }
  get auto() {
    return this.#schedule !== null;
  }

  #notify(name, value) {
    try {
      this.#events[name]?.(value);
    } catch (error) {
      // A rendering callback must never strand an open port or a stream lock.
      if (name === "onError") console.error(error);
      else this.#notify("onError", asError(error));
    }
  }
  #transition(state) {
    this.#state = state;
    this.#notify("onState", state);
  }
  #current(c) {
    return this.#connection === c && this.state === "open";
  }
  #active() {
    if (this.state !== "open") throw new Error("请先连接串口");
    return this.#connection;
  }
  #failed(c, error) {
    if (!this.#current(c)) return;
    this.disconnect().catch((e) => this.#notify("onError", asError(e)));
    this.#notify("onError", asError(error));
  }

  async connect(options = {}, port = null) {
    if (this.state !== "closed") throw new Error("串口已连接或正在切换");
    const config = normalizeSerialOptions(options);
    const c = { config, queue: [], pending: 0, writing: false };
    this.#connection = c;
    this.#transition("opening");
    try {
      if (!port) {
        const serial = globalThis.navigator?.serial;
        if (!serial) throw new Error("请在桌面 Chrome 或 Edge 通过 HTTPS 或 localhost 打开网页");
        // requestPort must run synchronously within the user's click gesture.
        port = await serial.requestPort();
      }
      if (this.#connection !== c || this.state !== "opening") throw cancelled();
      c.port = port;
      c.opening = port.open(config);
      await c.opening;
      c.owned = true;
      if (this.#connection !== c || this.state !== "opening") throw cancelled();
      if (!port.readable || !port.writable) throw new Error("此设备没有可用的双向串口");
      if (port.readable.locked || port.writable.locked) throw new Error("串口正在使用中");
      c.writer = port.writable.getWriter();
      c.unplug = () => this.#failed(c, new Error("串口设备已拔出"));
      port.addEventListener?.("disconnect", c.unplug);
      this.#transition("open");
      if (!this.#current(c)) throw cancelled();
      c.pump = this.#read(c).catch((e) => this.#failed(c, e));
      return port;
    } catch (error) {
      if (this.#connection === c) await this.disconnect();
      throw error;
    }
  }

  async #read(c) {
    while (this.#current(c)) {
      const stream = c.port.readable;
      if (!stream) throw new Error("串口输入流不可用");
      const reader = (c.reader = stream.getReader());
      try {
        while (this.#current(c)) {
          const { value, done } = await reader.read();
          if (!this.#current(c)) return;
          if (done) throw new Error("串口输入已结束");
          if (value?.byteLength) this.#notify("onBytes", bytesOf(value));
        }
      } catch (error) {
        if (!this.#current(c)) return;
        // A recoverable parity, framing or overrun error replaces the readable
        // stream. Never retry the same failed stream in a tight loop.
        const next = c.port.readable;
        if (!next || next === stream) throw error;
        this.#notify("onError", asError(error));
      } finally {
        reader.releaseLock();
        c.reader = null;
      }
    }
  }

  disconnect() {
    const c = this.#connection;
    if (!c) return Promise.resolve();
    if (c.closing) return c.closing;
    c.closing = Promise.resolve().then(() => this.#release(c));
    this.#transition("closing");
    this.stopAuto();
    return c.closing;
  }

  async #release(c) {
    try {
      // The chooser may still be visible. A late selection is ignored by
      // connect(). Once open() starts, wait for ownership before closing it.
      if (c.opening) await Promise.resolve(c.opening).catch(() => {});
      if (!c.owned) return;
      if (c.unplug) c.port.removeEventListener?.("disconnect", c.unplug);
      if (c.queue.length) {
        const reason = cancelled();
        for (const job of c.queue.splice(0)) job.reject(reason);
        // Hardware flow control can block an in-flight write indefinitely.
        // Invalidate it immediately and let the device discard buffered data.
        c.writer.abort(reason).catch(() => {});
      }
      c.writer?.releaseLock();
      if (c.reader) await c.reader.cancel().catch(() => {});
      await c.pump;
      await c.port.close();
    } finally {
      this.#connection = null;
      this.#transition("closed");
    }
  }

  async send(input) {
    const c = this.#active();
    const bytes = bytesOf(input);
    checkSize(bytes.length);
    if (c.queue.length >= 64 || c.pending + bytes.length > 1024 * 1024)
      throw new Error("发送队列已满，请等待设备接收");
    const data = new Uint8Array(bytes);
    return new Promise((resolve, reject) => {
      c.queue.push({ data, resolve, reject });
      c.pending += data.length;
      if (!c.writing) void this.#drain(c);
    });
  }

  async #drain(c) {
    c.writing = true;
    try {
      while (c.queue.length && this.#current(c)) {
        const job = c.queue[0];
        await c.writer.write(job.data);
        if (!this.#current(c)) break;
        c.queue.shift();
        c.pending -= job.data.length;
        job.resolve();
        this.#notify("onSent", job.data);
      }
    } catch (error) {
      if (this.#current(c)) {
        c.queue.shift().reject(error);
        this.#failed(c, error);
      }
    } finally {
      c.writing = false;
    }
  }

  startAuto(input, intervalMs) {
    const c = this.#active();
    const interval = integer(intervalMs, 10, 86400000, "发送间隔（毫秒）");
    const bytes = bytesOf(input);
    checkSize(bytes.length);
    const packet = new Uint8Array(bytes);
    this.stopAuto();
    const schedule = (this.#schedule = { next: performance.now() });
    const active = () => this.#schedule === schedule && this.#current(c);
    const tick = async () => {
      if (!active()) return;
      if (!c.queue.length) {
        try {
          await this.send(packet);
        } catch (error) {
          if (active()) this.#failed(c, error);
          return;
        }
      }
      if (!active()) return;
      const now = performance.now();
      // Keep the original cadence and skip missed deadlines after a blocked
      // write or a background tab. Never replay missed ticks in a burst.
      schedule.next += Math.max(1, Math.floor((now - schedule.next) / interval) + 1) * interval;
      schedule.timer = setTimeout(tick, Math.ceil(schedule.next - now));
    };
    this.#notify("onAuto", true);
    void tick();
  }

  stopAuto() {
    if (!this.#schedule) return;
    clearTimeout(this.#schedule.timer);
    this.#schedule = null;
    this.#notify("onAuto", false);
  }

  async getSignals() {
    const c = this.#active();
    if (!c.port.getSignals) throw new Error("此设备不支持读取控制信号");
    const signals = await c.port.getSignals();
    if (!this.#current(c)) throw cancelled();
    return signals;
  }

  async setSignals(values) {
    const c = this.#active();
    if (!c.port.setSignals) throw new Error("此设备不支持设置控制信号");
    if (!values || !Object.keys(values).length) throw new TypeError("请选择控制信号");
    for (const [key, value] of Object.entries(values)) {
      if (!["dataTerminalReady", "requestToSend", "break"].includes(key) || typeof value !== "boolean")
        throw new TypeError("无效的串口控制信号");
    }
    if (c.config.flowControl === "hardware" && Object.hasOwn(values, "requestToSend"))
      throw new Error("硬件流控已接管 RTS");
    await c.port.setSignals({ ...values });
  }
}

// A Web Serial read is a transport chunk. It need not end at a line or
// character boundary, and data from another direction can arrive in between.
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_PACKETS = 8192;
const BLOCK = 4096;
const HEX = Array.from({ length: 256 }, (_, n) => n.toString(16).padStart(2, "0").toUpperCase());
const emptyStats = () => ({ rxBytes: 0, txBytes: 0, rxPackets: 0, txPackets: 0, dropped: 0 });
const defaults = {
  mode: "text",
  encoding: "utf-8",
  timestamps: true,
  paused: false,
  follow: true,
  direction: "all",
  filter: "",
};

function hex(bytes) {
  const blocks = [];
  for (let pos = 0; pos < bytes.length; pos += BLOCK) {
    const end = Math.min(pos + BLOCK, bytes.length);
    let s = HEX[bytes[pos]];
    for (let i = pos + 1; i < end; i++) s += " " + HEX[bytes[i]];
    blocks.push(s);
  }
  return blocks.join(" ");
}

function decoder(encoding) {
  // The browser's ISO-8859-1 label actually selects Windows-1252.
  if (encoding === "iso-8859-1") {
    return (bytes) => {
      let text = "";
      for (let i = 0; i < bytes.length; i += BLOCK) {
        text += String.fromCharCode(...bytes.subarray(i, i + BLOCK));
      }
      return text;
    };
  }
  const stream = new TextDecoder(encoding, { ignoreBOM: true });
  return (bytes, final) => stream.decode(bytes, { stream: !final });
}

function visible(text) {
  return text.replace(/[\0-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069\ufeff]/gu, (c) => {
    const n = c.charCodeAt(0);
    return n < 256 ? "\\x" + HEX[n] : "\\u" + n.toString(16).toUpperCase();
  });
}

function csvCell(value) {
  // Treat device-supplied text as data even when opened by a spreadsheet.
  if (/^[\s\u0000-\u001f]*[=@+-]/.test(value)) value = "'" + value;
  return '"' + value.replaceAll('"', '""') + '"';
}

// Group consecutive fragments of a text line, but keep separate writes,
// complete packets and both directions distinguishable in the terminal.
class Formatter {
  constructor({ mode, encoding }) {
    this.hex = mode === "hex";
    // The encoding selector applies to incoming text. Text sends use UTF-8.
    this.read = { RX: decoder(encoding), TX: decoder("utf-8") };
    this.cr = { RX: false, TX: false };
    this.tail = null;
  }

  push(packet, emit, final = false) {
    const { id, direction, time, bytes } = packet;
    for (let pos = 0; pos < bytes.length; pos += BLOCK) {
      const part = bytes.subarray(pos, pos + BLOCK);
      let text;
      if (this.hex) {
        text = hex(part);
      } else {
        text = this.read[direction](part, final && pos + BLOCK >= bytes.length);
        if (!text) continue;
        if (this.cr[direction] && text.startsWith("\n")) text = text.slice(1);
        this.cr[direction] = text.endsWith("\r");
        if (!text) continue;
        text = visible(text.replace(/\r\n?/g, "\n"));
      }
      let row = this.tail;
      if (!row || row.direction !== direction || row.text.length + text.length > BLOCK) {
        row = { id, direction, time, text: "" };
      }
      const ended = text.endsWith("\n");
      row.text += ended ? text.slice(0, -1) : text;
      row.last = id;
      this.tail = !this.hex && !ended && direction === "RX" ? row : null;
      emit(row);
    }
  }
}

const template = `
  <style>
    :host { min-width:0;min-height:0;overflow:hidden;color-scheme:dark }
    * { box-sizing:border-box }
    .console {
      height:100%;width:100%;min-height:0;overflow:auto;position:relative;
      background:#0e1117;color:#dfe6ee;scrollbar-color:#394657 transparent;
      scrollbar-width:thin;overscroll-behavior:contain;container-type:inline-size;
      font:13px/1.72 var(--mono,Consolas,"Microsoft YaHei",monospace);
      font-variant-numeric:tabular-nums;font-variant-ligatures:none;
      user-select:text;cursor:text;padding:9px 0;
    }
    .console:focus-visible {outline:1px solid #64e0b666;outline-offset:-1px}
    .row {
      display:grid;grid-template-columns:91px 28px minmax(0,1fr);gap:10px;
      padding:3px 16px;align-items:baseline;
    }
    .row:hover {background:#161d26}
    time {color:#94a4b7;font-size:12px;white-space:nowrap}
    b {font-size:11px;letter-spacing:.04em;text-align:center;font-weight:600;
       border-radius:4px;line-height:18px;color:#64e0b6;background:#64e0b614}
    .TX b {color:#ff9b66;background:#ff9b6614}
    .TX span {color:#ffdbc8}
    span {white-space:pre-wrap;overflow-wrap:anywhere;tab-size:4;unicode-bidi:plaintext}
    .hex span {word-break:normal;letter-spacing:.03em}
    .no-time .row {grid-template-columns:28px minmax(0,1fr)}
    .no-time time, .empty[hidden] {display:none}
    .empty {height:100%;display:grid;place-content:center;justify-items:center;gap:12px;
      color:#94a4b7;font:13px/1.6 system-ui,"Microsoft YaHei",sans-serif;cursor:default}
    svg {color:#506071}
    ::selection {background:#34557d;color:#fff}
    @container (max-width:460px) {
      .row {grid-template-columns:76px 24px minmax(0,1fr);gap:7px;padding:3px 9px}
      time {font-size:10px}
      span {font-size:12px}
      .no-time .row {grid-template-columns:24px minmax(0,1fr)}
    }
  </style>
  <div class="console" role="log" aria-label="串口收发日志" aria-live="off" tabindex="0">
    <div class="empty" hidden>
      <svg aria-hidden="true" width="38" height="33" viewBox="0 0 38 33" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <rect x="2" y="2" width="34" height="29" rx="5"/>
        <path d="m10 11 5 5-5 5m10 0h8"/>
      </svg>
      <div>暂无匹配的日志</div>
    </div>
  </div>`;

function timestamp(ms) {
  const date = new Date(ms);
  return date.toTimeString().slice(0, 8) + "." + String(date.getMilliseconds()).padStart(3, "0");
}

// Keep history scrollable without laying out thousands of individual nodes.
// Off-screen groups retain their measured height. The active end of a log is
// mounted synchronously so a new packet never arrives on a blank frame.
class Scrollback {
  #observer;
  #pages = [];
  #panel;
  #selection;

  constructor(panel) {
    this.#panel = panel;
    this.#selection = () => panel.getRootNode().getSelection?.();
    if (typeof IntersectionObserver === "undefined") return;
    this.#observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const page = entry.target.page;
          if (page.el.parentElement !== panel) continue;
          page.visible = entry.isIntersecting;
          if (page.visible) this.#mount(page);
          else if (page !== this.#pages.at(-1)) this.#collapse(page, entry.boundingClientRect.height);
        }
      },
      { root: panel, rootMargin: "450px 0px" },
    );
  }

  #collapse(page, height) {
    if (!page.mounted || this.#selection()?.isCollapsed === false) return;
    page.mounted = false;
    if (height) page.average = height / page.rows.length;
    page.el.style.height = page.rows.length * page.average + "px";
    page.el.replaceChildren();
    for (const row of page.rows) row.el = null;
  }

  #mount(page) {
    if (!page || page.mounted) return;
    page.mounted = true;
    page.el.style.height = "";
    const nodes = document.createDocumentFragment();
    for (const row of page.rows) this.#draw(nodes, row);
    page.el.append(nodes);
  }

  #draw(parent, row) {
    const el = (row.el = document.createElement("div"));
    el.className = "row " + row.direction;
    const time = document.createElement("time");
    time.textContent = timestamp(row.time);
    time.dateTime = new Date(row.time).toISOString();
    const badge = document.createElement("b");
    badge.textContent = row.direction;
    const span = document.createElement("span");
    span.append(document.createTextNode(row.text));
    el.append(time, badge, span);
    parent.append(el);
  }

  append(row) {
    if (row.page) {
      const node = row.el?.lastElementChild.firstChild;
      if (node) node.appendData(row.text.slice(node.length));
      return;
    }
    let page = this.#pages.at(-1);
    if (!page || page.rows.length >= 80 || page.chars >= 16384) {
      if (page && this.#observer && !page.visible) this.#collapse(page);
      const el = document.createElement("div");
      page = el.page = { el, rows: [], chars: 0, average: 28, mounted: false, visible: false };
      this.#pages.push(page);
      this.#panel.append(el);
      this.#observer?.observe(el);
      if (!this.#observer) this.#mount(page);
    }
    row.page = page;
    page.rows.push(row);
    page.chars += row.text.length;
    if (page.mounted) this.#draw(page.el, row);
    else page.el.style.height = page.rows.length * page.average + "px";
  }

  remove(row) {
    const page = row.page;
    if (!page) return;
    page.rows.splice(page.rows.indexOf(row), 1);
    row.el?.remove();
    row.page = row.el = null;
    if (!page.rows.length) {
      this.#observer?.unobserve(page.el);
      page.el.remove();
      this.#pages.splice(this.#pages.indexOf(page), 1);
    } else if (!page.mounted) page.el.style.height = page.rows.length * page.average + "px";
  }

  finish(follow) {
    const panel = this.#panel;
    if (this.#pages.length === 1) this.#mount(this.#pages[0]);
    if (follow && this.#selection()?.isCollapsed !== false) {
      this.#mount(this.#pages.at(-1));
      panel.scrollTop = panel.scrollHeight;
    } else if (!panel.scrollTop) this.#mount(this.#pages[0]);
  }

  clear() {
    this.#observer?.disconnect();
    for (const page of this.#pages) {
      page.el.remove();
      for (const row of page.rows) row.page = row.el = null;
    }
    this.#pages = [];
  }
}

/** Bounded capture with an independent, optionally frozen display. */
export class SerialLog {
  #settings = { ...defaults };
  #packets = [];
  #head = 0;
  #bytes = 0;
  #stats = emptyStats();
  #snapshot = null;
  #root;
  #panel;
  #empty;
  #formatter;
  #queue = [];
  #next = 0;
  #frame = null;
  #visible = 0;
  #closed = false;
  #observer;
  #scrollback;
  #hidden = false;

  // A null container allows capture and export in headless applications.
  constructor(container) {
    if (!container) return;
    this.#root = container.shadowRoot || container.attachShadow({ mode: "open" });
    this.#root.innerHTML = template;
    this.#panel = this.#root.querySelector(".console");
    this.#scrollback = new Scrollback(this.#panel);
    this.#empty = this.#panel.firstElementChild;
    if (typeof ResizeObserver !== "undefined") {
      this.#observer = new ResizeObserver(([entry]) => {
        this.#hidden = !entry.contentRect.width || !entry.contentRect.height;
        this.#schedule();
      });
      this.#observer.observe(container);
    }
  }

  get stats() {
    return { ...this.#stats };
  }

  append(direction, bytes, epochMs = Date.now()) {
    if (this.#closed) return;
    if (direction !== "RX" && direction !== "TX") throw new TypeError("方向必须为 RX 或 TX");
    if (!(bytes instanceof Uint8Array)) throw new TypeError("需要 Uint8Array 数据");
    if (!Number.isFinite(epochMs) || Math.abs(epochMs) > 8640000000000000)
      throw new RangeError("无效的时间戳");
    if (!bytes.length) return;

    const stats = this.#stats;
    if (direction === "RX") {
      stats.rxBytes += bytes.length;
      stats.rxPackets++;
    } else {
      stats.txBytes += bytes.length;
      stats.txPackets++;
    }
    if (bytes.length > MAX_BYTES) {
      bytes = bytes.subarray(bytes.length - MAX_BYTES);
      stats.dropped++;
    }
    const packets = this.#packets;
    const id = stats.rxPackets + stats.txPackets;
    // Some serial drivers reuse the read buffer as soon as the callback returns.
    packets.push({ id, direction, time: epochMs, bytes: new Uint8Array(bytes) });
    this.#bytes += bytes.length;
    while (this.#bytes > MAX_BYTES || packets.length - this.#head > MAX_PACKETS) {
      this.#bytes -= packets[this.#head].bytes.length;
      packets[this.#head++] = null;
      stats.dropped++;
    }
    if (this.#head > 2048) {
      this.#packets = packets.slice(this.#head);
      this.#head = 0;
    }
    if (!this.#settings.paused) this.#schedule();
  }

  configure(changes = {}) {
    if (this.#closed) return;
    const old = this.#settings;
    const next = { ...old, ...changes };
    if (
      !["text", "hex"].includes(next.mode) ||
      !["utf-8", "gb18030", "iso-8859-1"].includes(next.encoding) ||
      !["all", "RX", "TX"].includes(next.direction) ||
      typeof next.filter !== "string"
    )
      throw new TypeError("无效的串口日志选项");
    if (next.paused !== old.paused) this.#snapshot = next.paused ? this.#packets.slice(this.#head) : null;
    if (next.mode !== old.mode || next.encoding !== old.encoding) this.#formatter = null;
    this.#settings = next;
    this.#schedule();
  }

  clear() {
    this.#packets = [];
    this.#head = this.#bytes = 0;
    this.#stats = emptyStats();
    this.#snapshot = this.#settings.paused ? [] : null;
    this.#resetView();
    this.#schedule();
  }

  destroy() {
    this.#closed = true;
    this.#observer?.disconnect();
    if (this.#frame !== null) cancelAnimationFrame(this.#frame);
    this.clear();
    this.#scrollback = null;
    this.#root?.replaceChildren();
    this.#root = this.#panel = this.#empty = null;
  }

  #schedule() {
    if (!this.#panel || this.#hidden || this.#frame !== null || this.#closed) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = null;
      this.#paint();
    });
  }

  #resetView() {
    this.#queue = [];
    this.#next = this.#visible = 0;
    this.#formatter = null;
    if (this.#panel) {
      this.#scrollback.clear();
      this.#empty.hidden = true;
    }
  }

  #matches(row, filter) {
    const dir = this.#settings.direction;
    return (dir === "all" || dir === row.direction) && (!filter || row.text.toLowerCase().includes(filter));
  }

  #lastFilter = "";
  #paint() {
    const items = this.#snapshot || this.#packets,
      start = this.#snapshot ? 0 : this.#head;
    const settings = this.#settings,
      panel = this.#panel;
    let filter = settings.filter.toLowerCase();
    if (settings.mode === "hex") {
      const compact = filter.replace(/\s/g, "");
      if (/^(?:[0-9a-f]{2})+$/.test(compact)) filter = compact.match(/../g).join(" ");
    }
    const filterKey = settings.direction + ":" + filter;
    const oldest = items[start]?.id ?? 1;
    if (!this.#formatter || this.#next < oldest) {
      this.#resetView();
      this.#formatter = new Formatter(settings);
      this.#next = oldest;
    }
    panel.classList.toggle("hex", settings.mode === "hex");
    panel.classList.toggle("no-time", !settings.timestamps);
    // Only retire expired nodes. Rows a user has selected stay in place.
    let expired = 0;
    while (expired < this.#queue.length && this.#queue[expired].last < oldest) {
      const row = this.#queue[expired++];
      if (row.page) this.#visible--;
      this.#scrollback.remove(row);
    }
    if (expired) this.#queue = this.#queue.slice(expired);
    if (this.#formatter.tail?.last < oldest) this.#formatter.tail = null;
    const display = (row) => {
      if (!this.#matches(row, filter)) {
        if (row.page) this.#visible--;
        this.#scrollback.remove(row);
        return;
      }
      if (!row.page) this.#visible++;
      this.#scrollback.append(row);
    };
    if (this.#lastFilter !== filterKey) {
      this.#lastFilter = filterKey;
      this.#scrollback.clear();
      this.#visible = 0;
      for (const row of this.#queue) display(row);
    }
    const updated = new Set();
    for (let i = start + this.#next - oldest; i < items.length; i++) {
      const packet = items[i];
      this.#formatter.push(packet, (row) => {
        if (this.#queue.at(-1) !== row) this.#queue.push(row);
        updated.add(row);
      });
      this.#next = packet.id + 1;
    }
    for (const row of updated) display(row);
    this.#empty.hidden =
      this.#visible > 0 || items.length === start || (!filter && settings.direction === "all");
    this.#scrollback.finish(settings.follow && !settings.paused);
  }

  /** Exports include all retained chunks, independent of display state. */
  exportData(format = "text") {
    if (!["text", "hex", "csv", "binary"].includes(format)) throw new TypeError("未知的导出格式");
    const items = this.#packets.slice(this.#head);
    if (format === "binary") {
      return new Blob(
        items.filter((p) => p.direction === "RX").map((p) => p.bytes),
        { type: "application/octet-stream" },
      );
    }
    const last = {};
    for (const p of items) last[p.direction] = p;
    const parts = [];
    if (format === "csv") {
      const read = { RX: decoder(this.#settings.encoding), TX: decoder("utf-8") };
      parts.push("\uFEFFtimestamp,direction,bytes,text,hex\r\n");
      for (const packet of items) {
        const { time, bytes, direction } = packet;
        const text = visible(read[direction](bytes, packet === last[direction]));
        parts.push(
          [new Date(time).toISOString(), direction, bytes.length, csvCell(text), csvCell(hex(bytes))].join(
            ",",
          ) + "\r\n",
        );
      }
      return new Blob(parts, { type: "text/csv;charset=utf-8" });
    }
    const formatter = new Formatter({ ...this.#settings, mode: format });
    let previous;
    const flush = () => {
      if (previous)
        parts.push(
          "[" +
            new Date(previous.time).toISOString() +
            "] " +
            previous.direction +
            "  " +
            previous.text +
            "\n",
        );
    };
    for (const packet of items) {
      formatter.push(
        packet,
        (row) => {
          if (row === previous) return;
          flush();
          previous = row;
        },
        packet === last[packet.direction],
      );
    }
    flush();
    return new Blob(parts, { type: "text/plain;charset=utf-8" });
  }
}

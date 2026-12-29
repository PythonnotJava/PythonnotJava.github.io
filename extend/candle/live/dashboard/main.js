/*! Copyright (c) 2010-2014 Emscripten authors, see AUTHORS file.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE. */
var Module = typeof Module != "undefined" ? Module : {};
var ENVIRONMENT_IS_WEB = typeof window == "object";
var ENVIRONMENT_IS_WORKER = typeof importScripts == "function";
var ENVIRONMENT_IS_NODE = typeof process == "object" && typeof process.versions == "object" && typeof process.versions.node == "string";
Module["cwInstance"] = function() {
  return wasmExports;
};
Module["cwHeap"] = function() {
  return HEAPU8;
};
var moduleOverrides = Object.assign({}, Module);
var arguments_ = [];
var thisProgram = "./this.program";
var quit_ = (status, toThrow) => {
  throw toThrow;
};
var scriptDirectory = "";
function locateFile(path) {
  if (Module["locateFile"]) {
    return Module["locateFile"](path, scriptDirectory);
  }
  return scriptDirectory + path;
}
var readAsync, readBinary;
if (ENVIRONMENT_IS_WEB || ENVIRONMENT_IS_WORKER) {
  if (ENVIRONMENT_IS_WORKER) {
    scriptDirectory = self.location.href;
  } else if (typeof document != "undefined" && document.currentScript) {
    scriptDirectory = document.currentScript.src;
  }
  if (scriptDirectory.startsWith("blob:")) {
    scriptDirectory = "";
  } else {
    scriptDirectory = scriptDirectory.substr(0, scriptDirectory.replace(/[?#].*/, "").lastIndexOf("/") + 1);
  }
  {
    if (ENVIRONMENT_IS_WORKER) {
      readBinary = url => {
        var xhr = new XMLHttpRequest;
        xhr.open("GET", url, false);
        xhr.responseType = "arraybuffer";
        xhr.send(null);
        return new Uint8Array(/** @type{!ArrayBuffer} */ (xhr.response));
      };
    }
    readAsync = url => fetch(url, {
      credentials: "same-origin"
    }).then(response => {
      if (response.ok) {
        return response.arrayBuffer();
      }
      return Promise.reject(new Error(response.status + " : " + response.url));
    });
  }
} else // end include: web_or_worker_shell_read.js
{}
var out = Module["print"] || console.log.bind(console);
var err = Module["printErr"] || console.error.bind(console);
Object.assign(Module, moduleOverrides);
moduleOverrides = null;
if (Module["arguments"]) arguments_ = Module["arguments"];
if (Module["thisProgram"]) thisProgram = Module["thisProgram"];
if (Module["quit"]) quit_ = Module["quit"];
var wasmBinary;
if (Module["wasmBinary"]) wasmBinary = Module["wasmBinary"];
var wasmMemory;
var ABORT = false;
var EXITSTATUS;
var /** @type {!Int8Array} */ HEAP8, /** @type {!Uint8Array} */ HEAPU8, /** @type {!Int16Array} */ HEAP16, /** @type {!Uint16Array} */ HEAPU16, /** @type {!Int32Array} */ HEAP32, /** @type {!Uint32Array} */ HEAPU32, /** @type {!Float32Array} */ HEAPF32, /* BigInt64Array type is not correctly defined in closure
/** not-@type {!BigInt64Array} */ HEAP64, /* BigUInt64Array type is not correctly defined in closure
/** not-t@type {!BigUint64Array} */ HEAPU64, /** @type {!Float64Array} */ HEAPF64;
function updateMemoryViews() {
  var b = wasmMemory.buffer;
  Module["HEAP8"] = HEAP8 = new Int8Array(b);
  Module["HEAP16"] = HEAP16 = new Int16Array(b);
  Module["HEAPU8"] = HEAPU8 = new Uint8Array(b);
  Module["HEAPU16"] = HEAPU16 = new Uint16Array(b);
  Module["HEAP32"] = HEAP32 = new Int32Array(b);
  Module["HEAPU32"] = HEAPU32 = new Uint32Array(b);
  Module["HEAPF32"] = HEAPF32 = new Float32Array(b);
  Module["HEAPF64"] = HEAPF64 = new Float64Array(b);
  Module["HEAP64"] = HEAP64 = new BigInt64Array(b);
  Module["HEAPU64"] = HEAPU64 = new BigUint64Array(b);
}
var __ATPRERUN__ = [];
var __ATINIT__ = [];
var __ATPOSTRUN__ = [];
var runtimeInitialized = false;
function preRun() {
  if (Module["preRun"]) {
    if (typeof Module["preRun"] == "function") Module["preRun"] = [ Module["preRun"] ];
    while (Module["preRun"].length) {
      addOnPreRun(Module["preRun"].shift());
    }
  }
  callRuntimeCallbacks(__ATPRERUN__);
}
function initRuntime() {
  runtimeInitialized = true;
  callRuntimeCallbacks(__ATINIT__);
}
function postRun() {
  if (Module["postRun"]) {
    if (typeof Module["postRun"] == "function") Module["postRun"] = [ Module["postRun"] ];
    while (Module["postRun"].length) {
      addOnPostRun(Module["postRun"].shift());
    }
  }
  callRuntimeCallbacks(__ATPOSTRUN__);
}
function addOnPreRun(cb) {
  __ATPRERUN__.unshift(cb);
}
function addOnInit(cb) {
  __ATINIT__.unshift(cb);
}
function addOnPostRun(cb) {
  __ATPOSTRUN__.unshift(cb);
}
var runDependencies = 0;
var runDependencyWatcher = null;
var dependenciesFulfilled = null;
function addRunDependency(id) {
  runDependencies++;
  Module["monitorRunDependencies"]?.(runDependencies);
}
function removeRunDependency(id) {
  runDependencies--;
  Module["monitorRunDependencies"]?.(runDependencies);
  if (runDependencies == 0) {
    if (runDependencyWatcher !== null) {
      clearInterval(runDependencyWatcher);
      runDependencyWatcher = null;
    }
    if (dependenciesFulfilled) {
      var callback = dependenciesFulfilled;
      dependenciesFulfilled = null;
      callback();
    }
  }
}
/** @param {string|number=} what */ function abort(what) {
  Module["onAbort"]?.(what);
  what = "Aborted(" + what + ")";
  err(what);
  ABORT = true;
  EXITSTATUS = 1;
  what += ". Build with -sASSERTIONS for more info.";
  /** @suppress {checkTypes} */ var e = new WebAssembly.RuntimeError(what);
  throw e;
}
var dataURIPrefix = "data:application/octet-stream;base64,";
/**
 * Indicates whether filename is a base64 data URI.
 * @noinline
 */ var isDataURI = filename => filename.startsWith(dataURIPrefix);
function findWasmBinary() {
  var f = "main.wasm";
  if (!isDataURI(f)) {
    return locateFile(f);
  }
  return f;
}
var wasmBinaryFile;
function getBinarySync(file) {
  if (file == wasmBinaryFile && wasmBinary) {
    return new Uint8Array(wasmBinary);
  }
  if (readBinary) {
    return readBinary(file);
  }
  throw "both async and sync fetching of the wasm failed";
}
function getBinaryPromise(binaryFile) {
  if (!wasmBinary) {
    return readAsync(binaryFile).then(response => new Uint8Array(/** @type{!ArrayBuffer} */ (response)), // Fall back to getBinarySync if readAsync fails
    () => getBinarySync(binaryFile));
  }
  return Promise.resolve().then(() => getBinarySync(binaryFile));
}
function instantiateArrayBuffer(binaryFile, imports, receiver) {
  return getBinaryPromise(binaryFile).then(binary => WebAssembly.instantiate(binary, imports)).then(receiver, reason => {
    err(`failed to asynchronously prepare wasm: ${reason}`);
    abort(reason);
  });
}
function instantiateAsync(binary, binaryFile, imports, callback) {
  if (!binary && typeof WebAssembly.instantiateStreaming == "function" && !isDataURI(binaryFile) && typeof fetch == "function") {
    return fetch(binaryFile, {
      credentials: "same-origin"
    }).then(response => {
      /** @suppress {checkTypes} */ var result = WebAssembly.instantiateStreaming(response, imports);
      return result.then(callback, function(reason) {
        err(`wasm streaming compile failed: ${reason}`);
        err("falling back to ArrayBuffer instantiation");
        return instantiateArrayBuffer(binaryFile, imports, callback);
      });
    });
  }
  return instantiateArrayBuffer(binaryFile, imports, callback);
}
function getWasmImports() {
  return {
    "env": wasmImports,
    "wasi_snapshot_preview1": wasmImports
  };
}
function createWasm() {
  var info = getWasmImports();
  /** @param {WebAssembly.Module=} module*/ function receiveInstance(instance, module) {
    wasmExports = instance.exports;
    wasmMemory = wasmExports["memory"];
    updateMemoryViews();
    wasmTable = wasmExports["__indirect_function_table"];
    addOnInit(wasmExports["__wasm_call_ctors"]);
    removeRunDependency("wasm-instantiate");
    return wasmExports;
  }
  addRunDependency("wasm-instantiate");
  function receiveInstantiationResult(result) {
    receiveInstance(result["instance"]);
  }
  if (Module["instantiateWasm"]) {
    try {
      return Module["instantiateWasm"](info, receiveInstance);
    } catch (e) {
      err(`Module.instantiateWasm callback failed with error: ${e}`);
      return false;
    }
  }
  if (!wasmBinaryFile) wasmBinaryFile = findWasmBinary();
  instantiateAsync(wasmBinary, wasmBinaryFile, info, receiveInstantiationResult);
  return {};
}
var ASM_CONSTS = {
  17396: () => {
    Module["candlePending"] = true;
  },
  17430: $0 => {
    Module["candleComplete"]($0);
  },
  17464: $0 => {
    const api = Module["cwWeb"];
    api.guard(() => api.get($0).cancel());
  },
  17536: ($0, $1) => {
    const jobs = Module["cwComputeJobs"];
    const cancel = jobs && jobs.get($1);
    if (cancel) {
      cancel.outer = $0;
      jobs.set($0, cancel);
    }
  },
  17672: $0 => {
    if (Module["cwPool"]) Module["cwPool"].resize($0);
  },
  17727: () => {
    const data = Module["cwInput"];
    Module["cwInput"] = null;
    return Module["cwWeb"].store(data);
  },
  17825: ($0, $1) => {
    Module["cwResult"] = HEAPU8.slice($0, $0 + $1);
  },
  17877: $0 => {
    if (!Module["cwProgress"]) return 0;
    Module["cwProgress"]($0);
    return 1;
  },
  17954: () => (Module["candleArgs"] || []).length,
  18002: $0 => Module["cwWeb"].string($0 ? Module["candleArgs"][$0 - 1] : "candle"),
  18081: $0 => Module["cwWeb"].get($0).byteLength,
  18128: $0 => {
    Module["cwWeb"].drop($0);
  },
  18158: ($0, $1) => {
    const api = Module["cwWeb"];
    HEAPU8.set(api.get($0), $1);
    api.drop($0);
  },
  18234: $0 => {
    Module["cwWeb"].drop($0);
  },
  18264: $0 => {
    const api = Module["cwWeb"];
    const result = api.get($0);
    const body = result.body;
    result.body = null;
    return api.store(body);
  }
};
/** @constructor */ function ExitStatus(status) {
  this.name = "ExitStatus";
  this.message = `Program terminated with exit(${status})`;
  this.status = status;
}
var callRuntimeCallbacks = callbacks => {
  while (callbacks.length > 0) {
    callbacks.shift()(Module);
  }
};
var noExitRuntime = Module["noExitRuntime"] || true;
var __abort_js = () => {
  abort("");
};
var nowIsMonotonic = 1;
var __emscripten_get_now_is_monotonic = () => nowIsMonotonic;
var readEmAsmArgsArray = [];
var readEmAsmArgs = (sigPtr, buf) => {
  readEmAsmArgsArray.length = 0;
  var ch;
  while (ch = HEAPU8[sigPtr++]) {
    var wide = (ch != 105);
    wide &= (ch != 112);
    buf += wide && (buf % 8) ? 4 : 0;
    readEmAsmArgsArray.push(// Special case for pointers under wasm64 or CAN_ADDRESS_2GB mode.
    ch == 112 ? HEAPU32[((buf) >> 2)] : ch == 106 ? HEAP64[((buf) >> 3)] : ch == 105 ? HEAP32[((buf) >> 2)] : HEAPF64[((buf) >> 3)]);
    buf += wide ? 8 : 4;
  }
  return readEmAsmArgsArray;
};
var runEmAsmFunction = (code, sigPtr, argbuf) => {
  var args = readEmAsmArgs(sigPtr, argbuf);
  return ASM_CONSTS[code](...args);
};
var _emscripten_asm_const_int = (code, sigPtr, argbuf) => runEmAsmFunction(code, sigPtr, argbuf);
var _emscripten_clear_timeout = clearTimeout;
var _emscripten_date_now = () => Date.now();
var _emscripten_get_now;
_emscripten_get_now = () => performance.now();
var getHeapMax = () => // Stay one Wasm page short of 4GB: while e.g. Chrome is able to allocate
2147483648;
var growMemory = size => {
  var b = wasmMemory.buffer;
  var pages = (size - b.byteLength + 65535) / 65536;
  try {
    wasmMemory.grow(pages);
    updateMemoryViews();
    return 1;
  } /*success*/ catch (e) {}
};
var _emscripten_resize_heap = requestedSize => {
  var oldSize = HEAPU8.length;
  requestedSize >>>= 0;
  var maxHeapSize = getHeapMax();
  if (requestedSize > maxHeapSize) {
    return false;
  }
  var alignUp = (x, multiple) => x + (multiple - x % multiple) % multiple;
  for (var cutDown = 1; cutDown <= 4; cutDown *= 2) {
    var overGrownHeapSize = oldSize * (1 + .2 / cutDown);
    overGrownHeapSize = Math.min(overGrownHeapSize, requestedSize + 100663296);
    var newSize = Math.min(maxHeapSize, alignUp(Math.max(requestedSize, overGrownHeapSize), 65536));
    var replacement = growMemory(newSize);
    if (replacement) {
      return true;
    }
  }
  return false;
};
var handleException = e => {
  if (e instanceof ExitStatus || e == "unwind") {
    return EXITSTATUS;
  }
  quit_(1, e);
};
var runtimeKeepaliveCounter = 0;
var keepRuntimeAlive = () => noExitRuntime || runtimeKeepaliveCounter > 0;
var _proc_exit = code => {
  EXITSTATUS = code;
  if (!keepRuntimeAlive()) {
    Module["onExit"]?.(code);
    ABORT = true;
  }
  quit_(code, new ExitStatus(code));
};
/** @suppress {duplicate } */ /** @param {boolean|number=} implicit */ var exitJS = (status, implicit) => {
  EXITSTATUS = status;
  _proc_exit(status);
};
var _exit = exitJS;
var maybeExit = () => {
  if (!keepRuntimeAlive()) {
    try {
      _exit(EXITSTATUS);
    } catch (e) {
      handleException(e);
    }
  }
};
var callUserCallback = func => {
  if (ABORT) {
    return;
  }
  try {
    func();
    maybeExit();
  } catch (e) {
    handleException(e);
  }
};
/** @param {number=} timeout */ var safeSetTimeout = (func, timeout) => setTimeout(() => {
  callUserCallback(func);
}, timeout);
var wasmTableMirror = [];
/** @type {WebAssembly.Table} */ var wasmTable;
var getWasmTableEntry = funcPtr => {
  var func = wasmTableMirror[funcPtr];
  if (!func) {
    if (funcPtr >= wasmTableMirror.length) wasmTableMirror.length = funcPtr + 1;
    wasmTableMirror[funcPtr] = func = wasmTable.get(funcPtr);
  }
  return func;
};
var _emscripten_set_timeout = (cb, msecs, userData) => safeSetTimeout(() => getWasmTableEntry(cb)(userData), msecs);
var _fd_close = fd => 52;
var INT53_MAX = 9007199254740992;
var INT53_MIN = -9007199254740992;
var bigintToI53Checked = num => (num < INT53_MIN || num > INT53_MAX) ? NaN : Number(num);
function _fd_seek(fd, offset, whence, newOffset) {
  offset = bigintToI53Checked(offset);
  return 70;
}
var printCharBuffers = [ null, [], [] ];
var UTF8Decoder = typeof TextDecoder != "undefined" ? new TextDecoder : undefined;
/**
     * Given a pointer 'idx' to a null-terminated UTF8-encoded string in the given
     * array that contains uint8 values, returns a copy of that string as a
     * Javascript String object.
     * heapOrArray is either a regular array, or a JavaScript typed array view.
     * @param {number} idx
     * @param {number=} maxBytesToRead
     * @return {string}
     */ var UTF8ArrayToString = (heapOrArray, idx, maxBytesToRead) => {
  var endIdx = idx + maxBytesToRead;
  var endPtr = idx;
  while (heapOrArray[endPtr] && !(endPtr >= endIdx)) ++endPtr;
  if (endPtr - idx > 16 && heapOrArray.buffer && UTF8Decoder) {
    return UTF8Decoder.decode(heapOrArray.subarray(idx, endPtr));
  }
  var str = "";
  while (idx < endPtr) {
    var u0 = heapOrArray[idx++];
    if (!(u0 & 128)) {
      str += String.fromCharCode(u0);
      continue;
    }
    var u1 = heapOrArray[idx++] & 63;
    if ((u0 & 224) == 192) {
      str += String.fromCharCode(((u0 & 31) << 6) | u1);
      continue;
    }
    var u2 = heapOrArray[idx++] & 63;
    if ((u0 & 240) == 224) {
      u0 = ((u0 & 15) << 12) | (u1 << 6) | u2;
    } else {
      u0 = ((u0 & 7) << 18) | (u1 << 12) | (u2 << 6) | (heapOrArray[idx++] & 63);
    }
    if (u0 < 65536) {
      str += String.fromCharCode(u0);
    } else {
      var ch = u0 - 65536;
      str += String.fromCharCode(55296 | (ch >> 10), 56320 | (ch & 1023));
    }
  }
  return str;
};
var printChar = (stream, curr) => {
  var buffer = printCharBuffers[stream];
  if (curr === 0 || curr === 10) {
    (stream === 1 ? out : err)(UTF8ArrayToString(buffer, 0));
    buffer.length = 0;
  } else {
    buffer.push(curr);
  }
};
/**
     * Given a pointer 'ptr' to a null-terminated UTF8-encoded string in the
     * emscripten HEAP, returns a copy of that string as a Javascript String object.
     *
     * @param {number} ptr
     * @param {number=} maxBytesToRead - An optional length that specifies the
     *   maximum number of bytes to read. You can omit this parameter to scan the
     *   string until the first 0 byte. If maxBytesToRead is passed, and the string
     *   at [ptr, ptr+maxBytesToReadr[ contains a null byte in the middle, then the
     *   string will cut short at that byte index (i.e. maxBytesToRead will not
     *   produce a string of exact length [ptr, ptr+maxBytesToRead[) N.B. mixing
     *   frequent uses of UTF8ToString() with and without maxBytesToRead may throw
     *   JS JIT optimizations off, so it is worth to consider consistently using one
     * @return {string}
     */ var UTF8ToString = (ptr, maxBytesToRead) => ptr ? UTF8ArrayToString(HEAPU8, ptr, maxBytesToRead) : "";
var _fd_write = (fd, iov, iovcnt, pnum) => {
  var num = 0;
  for (var i = 0; i < iovcnt; i++) {
    var ptr = HEAPU32[((iov) >> 2)];
    var len = HEAPU32[(((iov) + (4)) >> 2)];
    iov += 8;
    for (var j = 0; j < len; j++) {
      printChar(fd, HEAPU8[ptr + j]);
    }
    num += len;
  }
  HEAPU32[((pnum) >> 2)] = num;
  return 0;
};
var wasmImports = {
  grandeur_background:Module.candleHost?.grandeur_background ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_clip_push:Module.candleHost?.grandeur_clip_push ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_clip_pop:Module.candleHost?.grandeur_clip_pop ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_cursor:Module.candleHost?.grandeur_cursor ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_fill:Module.candleHost?.grandeur_fill ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_stroke:Module.candleHost?.grandeur_stroke ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_shadow:Module.candleHost?.grandeur_shadow ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_text:Module.candleHost?.grandeur_text ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_text_baseline:Module.candleHost?.grandeur_text_baseline ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_measure:Module.candleHost?.grandeur_measure ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_line:Module.candleHost?.grandeur_line ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_take_closed_window:Module.candleHost?.grandeur_take_closed_window ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_a11y_reset:Module.candleHost?.grandeur_a11y_reset ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_a11y_add:Module.candleHost?.grandeur_a11y_add ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_width:Module.candleHost?.grandeur_width ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_scale:Module.candleHost?.grandeur_scale ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_height:Module.candleHost?.grandeur_height ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_mouse_x:Module.candleHost?.grandeur_mouse_x ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_mouse_y:Module.candleHost?.grandeur_mouse_y ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_mouse_down:Module.candleHost?.grandeur_mouse_down ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_mouse_clicked:Module.candleHost?.grandeur_mouse_clicked ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_wheel:Module.candleHost?.grandeur_wheel ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_request_redraw:Module.candleHost?.grandeur_request_redraw ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_key_count:Module.candleHost?.grandeur_key_count ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_key_at:Module.candleHost?.grandeur_key_at ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_typed:Module.candleHost?.grandeur_typed ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_key_mods_at:Module.candleHost?.grandeur_key_mods_at ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_now:Module.candleHost?.grandeur_now ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_color_mix:Module.candleHost?.grandeur_color_mix ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_color_alpha:Module.candleHost?.grandeur_color_alpha ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_anim_begin:Module.candleHost?.grandeur_anim_begin ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_anim_drive:Module.candleHost?.grandeur_anim_drive ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_anim_active:Module.candleHost?.grandeur_anim_active ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_run:Module.candleHost?.grandeur_run ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_open_window:Module.candleHost?.grandeur_open_window ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_window_id:Module.candleHost?.grandeur_window_id ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_surface_begin:Module.candleHost?.grandeur_surface_begin ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_surface_vertex:Module.candleHost?.grandeur_surface_vertex ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_surface_end:Module.candleHost?.grandeur_surface_end ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_path_begin:Module.candleHost?.grandeur_path_begin ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_path_point:Module.candleHost?.grandeur_path_point ?? (()=>{throw Error('UI binding requires page thread')}),

  grandeur_path_fill:Module.candleHost?.grandeur_path_fill ?? (()=>{throw Error('UI binding requires page thread')}),

  /** @export */ _abort_js: __abort_js,
  /** @export */ _emscripten_get_now_is_monotonic: __emscripten_get_now_is_monotonic,
  /** @export */ emscripten_asm_const_int: _emscripten_asm_const_int,
  /** @export */ emscripten_clear_timeout: _emscripten_clear_timeout,
  /** @export */ emscripten_date_now: _emscripten_date_now,
  /** @export */ emscripten_get_now: _emscripten_get_now,
  /** @export */ emscripten_resize_heap: _emscripten_resize_heap,
  /** @export */ emscripten_set_timeout: _emscripten_set_timeout,
  /** @export */ fd_close: _fd_close,
  /** @export */ fd_seek: _fd_seek,
  /** @export */ fd_write: _fd_write,
};
var wasmExports = createWasm();
var ___wasm_call_ctors = () => (___wasm_call_ctors = wasmExports["__wasm_call_ctors"])();
var _cweb_string_buffer = Module["_cweb_string_buffer"] = a0 => (_cweb_string_buffer = Module["_cweb_string_buffer"] = wasmExports["cweb_string_buffer"])(a0);
var _cweb_browser_error = Module["_cweb_browser_error"] = a0 => (_cweb_browser_error = Module["_cweb_browser_error"] = wasmExports["cweb_browser_error"])(a0);
var _cweb_release_callback = Module["_cweb_release_callback"] = a0 => (_cweb_release_callback = Module["_cweb_release_callback"] = wasmExports["cweb_release_callback"])(a0);
var _cweb_settle_bytes = Module["_cweb_settle_bytes"] = (a0, a1, a2, a3) => (_cweb_settle_bytes = Module["_cweb_settle_bytes"] = wasmExports["cweb_settle_bytes"])(a0, a1, a2, a3);
var _cweb_dispatch = Module["_cweb_dispatch"] = (a0, a1, a2, a3) => (_cweb_dispatch = Module["_cweb_dispatch"] = wasmExports["cweb_dispatch"])(a0, a1, a2, a3);
var _cweb_resolve_response = Module["_cweb_resolve_response"] = (a0, a1) => (_cweb_resolve_response = Module["_cweb_resolve_response"] = wasmExports["cweb_resolve_response"])(a0, a1);
var _cweb_settle_call = Module["_cweb_settle_call"] = (a0, a1, a2) => (_cweb_settle_call = Module["_cweb_settle_call"] = wasmExports["cweb_settle_call"])(a0, a1, a2);
var _cweb_settle_compute = Module["_cweb_settle_compute"] = (a0, a1, a2, a3) => (_cweb_settle_compute = Module["_cweb_settle_compute"] = wasmExports["cweb_settle_compute"])(a0, a1, a2, a3);
var _cweb_settle_resource = Module["_cweb_settle_resource"] = (a0, a1, a2) => (_cweb_settle_resource = Module["_cweb_settle_resource"] = wasmExports["cweb_settle_resource"])(a0, a1, a2);
var _cw_json_bytes = Module["_cw_json_bytes"] = a0 => (_cw_json_bytes = Module["_cw_json_bytes"] = wasmExports["cw_json_bytes"])(a0);
var __emscripten_stack_restore = a0 => (__emscripten_stack_restore = wasmExports["_emscripten_stack_restore"])(a0);
var __emscripten_stack_alloc = a0 => (__emscripten_stack_alloc = wasmExports["_emscripten_stack_alloc"])(a0);
var _emscripten_stack_get_current = () => (_emscripten_stack_get_current = wasmExports["emscripten_stack_get_current"])();
var ___stack_pointer = Module["___stack_pointer"] = 4241184;
var calledRun;
dependenciesFulfilled = function runCaller() {
  if (!calledRun) run();
  if (!calledRun) dependenciesFulfilled = runCaller;
};
function run() {
  if (runDependencies > 0) {
    return;
  }
  preRun();
  if (runDependencies > 0) {
    return;
  }
  function doRun() {
    if (calledRun) return;
    calledRun = true;
    Module["calledRun"] = true;
    if (ABORT) return;
    initRuntime();
    Module["onRuntimeInitialized"]?.();
    postRun();
  }
  if (Module["setStatus"]) {
    Module["setStatus"]("Running...");
    setTimeout(function() {
      setTimeout(function() {
        Module["setStatus"]("");
      }, 1);
      doRun();
    }, 1);
  } else {
    doRun();
  }
}
if (Module["preInit"]) {
  if (typeof Module["preInit"] == "function") Module["preInit"] = [ Module["preInit"] ];
  while (Module["preInit"].length > 0) {
    Module["preInit"].pop()();
  }
}
run();

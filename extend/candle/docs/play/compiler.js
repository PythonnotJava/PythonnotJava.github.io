"use strict";
// The only inputs fetched here are immutable toolchain assets and public library files.
// User code is passed directly to an isolated, import-free compiler instance.
let compiler, sdk, manifest;
const dependencies = Object.create(null);
async function asset(name) {
  const fingerprints={compiler:"ade493d8748b",sdk:"0b096b616f2a"};
  const response = await fetch(name + ".bin?asset="+fingerprints[name]);
  if (!response.ok) throw Error(name + " 加载失败，请刷新后重试。");
  if (!self.DecompressionStream) throw Error("请使用支持 DecompressionStream 的新版浏览器。");
  return new Response(response.body.pipeThrough(new DecompressionStream("gzip")));
}
async function fetchSource(path, hash) {
  const key = "sdk/pkgs/grandeur/lib/" + path;
  if (dependencies[key]) return;
  const pin = manifest.commit;
  for (const prefix of [
    "https://raw.githubusercontent.com/PythonnotJava/grandeur/"+pin+"/lib/",
    "https://cdn.jsdelivr.net/gh/PythonnotJava/grandeur@"+pin+"/lib/"
  ]) {
    try {
      const r = await fetch(prefix+path,{credentials:"omit",referrerPolicy:"no-referrer",cache:"force-cache",signal:AbortSignal.timeout(10000)});
      if (!r.ok) continue;
      const src = (await r.text()).replace(/\r\n?/g,"\n");
      const digest = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(src));
      const hex = Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,"0")).join("");
      if (hex !== hash) continue;
      dependencies[key] = src;
      return;
    } catch {}
  }
  throw Error("无法加载或验证 Grandeur 模块 "+path+"。请检查 GitHub 连接，或还原示例使用内置预览。");
}
async function loadUI(chart) {
  manifest ??= await (await fetch("grandeur.json?asset=1ed4a5d3ae59")).json();
  const queue = Object.entries({...manifest.base,...(chart ? manifest.chart : {})});
  const count = queue.length;
  let loaded=0;
  async function next(){
    while (queue.length) {
      await fetchSource(...queue.pop());
      postMessage({progress:"正在加载 Grandeur · "+(++loaded)+" / "+count});
    }
  }
  await Promise.all(Array.from({length:8},next));
}
onmessage = async ({data})=>{
  try {
    if (!compiler || !sdk) {
      postMessage({progress:"正在加载编译器与标准库…"});
      [compiler,sdk] = await Promise.all([
        asset("compiler").then(r=>r.arrayBuffer()).then(b=>WebAssembly.compile(b)),
        asset("sdk").then(r=>r.json())
      ]);
    }
    const {files,entry,call,ui}=data;
    if (ui) await loadUI(ui==="dashboard");
    postMessage({progress:"正在编译…"});
    const request={files:{...sdk,...(ui ? dependencies : {})},entry:"project/"+entry,call};
    for (const [name,text] of Object.entries(files)) {
      if (!/^[\w-]+\.candle$/.test(name)) throw Error("文件名无效");
      request.files["project/"+name]=text;
    }
    const input = new TextEncoder().encode(JSON.stringify(request));
    const x = new WebAssembly.Instance(compiler).exports;
    const offset = x.reserve(input.length);
    if(!offset) throw Error("源文件太大。");
    new Uint8Array(x.memory.buffer,offset,input.length).set(input);
    const length=x.build();
    const bytes=new Uint8Array(x.memory.buffer,x.result(),Math.abs(length));
    if(length<=0) throw Error(new TextDecoder().decode(bytes) || "编译失败");
    const code=await WebAssembly.compile(bytes);
    const imports=WebAssembly.Module.imports(code);
    if(imports.some(i=>i.name.startsWith("web_") && !["web_json_parse","web_json_quote"].includes(i.name))) throw Error("在线示例限制浏览器设备和网络访问。请用本地 SDK 构建 Web 项目。");
    if (imports.some(i=>i.name.startsWith("grandeur_"))) {
      // Opaque sandbox frames cannot share a WebAssembly.Module across agent clusters.
      const copy=bytes.slice();
      postMessage({code:copy.buffer,canvas:true},[copy.buffer]);
    } else postMessage({code});
  } catch (e) {
    postMessage({error:e.message || String(e)});
  }
};

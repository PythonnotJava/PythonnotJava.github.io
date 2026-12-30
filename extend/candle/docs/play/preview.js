"use strict";
const englishUI = new URLSearchParams(self.location.search).get("lang") === "en";
const uiText = (zh, en) => englishUI ? en : zh;
// The parent embeds this document in a sandbox without same-origin privileges.
// Only the prebuilt Grandeur bindings can reach the DOM, inside this frame.
let deadline=0, aborted=false;
function report(error){
  if(aborted) return;
  aborted=true;
  parent.postMessage({error:String(error)},"*");
}
window.onerror=message=>report(message);
window.onunhandledrejection=e=>report(e.reason);
const nextFrame=window.requestAnimationFrame.bind(window);
window.requestAnimationFrame=fn=>nextFrame(time=>{
  if(aborted) return;
  deadline=performance.now()+1600;
  try {fn(time);} catch(e) {report(e.message);}
});
function checkTime(){
  const now=performance.now();
  if(now>deadline) {
    const message=uiText("图形预览单次执行超时，请检查循环。", "A preview frame timed out. Check your loops.");
    report(message);
    throw Error(message);
  }
  return now;
}
window.addEventListener("message",function start(event){
  if(event.source!==parent || !(event.data instanceof ArrayBuffer)) return;
  window.removeEventListener("message",start);
  const code=new WebAssembly.Module(event.data);
  window.Module={
    candleThreads:1,candleWorkers:[],parallelWorkers:[],candleExports:[],
    print:()=>{}, printErr:report, onAbort:report,
    instantiateWasm(imports,ready){
      try{
        imports.env.emscripten_get_now=checkTime;
        deadline=performance.now()+2400;
        const instance=new WebAssembly.Instance(code,imports);
        ready(instance);
        return instance.exports;
      } catch(e) { report(e); throw e; }
    },
    candleComplete:()=>{},
    onRuntimeInitialized(){
      deadline=performance.now()+2400;
      try {
        const code=Number(Module.cwInstance().candle_start());
        parent.postMessage({code},"*");
      } catch(e) {report(e.message);}
    }
  };
  Module.candleHost=window.candlePackageFactory(Module);
  const runtime=document.createElement("script");
  runtime.src="../../live/dashboard/main.js";
  runtime.onerror=()=>report(uiText("无法加载 Grandeur 运行时。", "Could not load the Grandeur runtime."));
  document.body.append(runtime);
});
parent.postMessage({ready:true},"*");

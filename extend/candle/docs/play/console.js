"use strict";
const englishUI = new URLSearchParams(self.location.search).get("lang") === "en";
const uiText = (zh, en) => englishUI ? en : zh;
// A fresh Worker runs exactly one program. No source eval, DOM access or host packages.
let output="", sent=false;
function finish(code,error){
  if(sent) return;
  sent=true;
  postMessage({output, code:Number(code),error:error && String(error)});
  close();
}
function write(line){
  if (output.length+String(line).length > 65536) {
    finish(1,uiText("输出超过 64 KiB，已停止运行。", "Stopped after 64 KiB of output."));
    throw Error("Output limit");
  }
  output+=line+"\n";
}
onunhandledrejection = e=>finish(1,e.reason);
onerror = message=>finish(1,message);
onmessage = ({data})=>{
  self.Module={
    candleThreads:1, candleWorkers:[], candleExports:[], parallelWorkers:[],
    print:write, printErr:write, onAbort:e=>finish(1,e),
    instantiateWasm(imports,ready){
      const instance=new WebAssembly.Instance(data,imports);
      ready(instance);
      return instance.exports;
    },
    candleComplete:code=>finish(code),
    onRuntimeInitialized(){
      try {
        const code=Module.cwInstance().candle_start();
        if(!Module.candlePending) finish(code);
      } catch(e){ finish(1,e); }
    }
  };
  try { importScripts("runtime.js?asset=bfc43b7aa2b8"); } catch(e){ finish(1,e); }
};

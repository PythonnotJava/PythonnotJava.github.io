"use strict";

const playground = (() => {
  const drafts = new Map();
  let compiler, running, timer, dispose, revision;
  function cancel() {
    clearTimeout(timer);
    if (running) {
      running.terminate();
      if (compiler===running) compiler=null;
      running=null;
    }
    if(dispose) dispose();
    dispose=null;
    revision++;
  }
  function panel(id,ex) {
    const hint=ex.tool?"浏览器直接调用工具并显示返回值，不启动网络服务。":
      ex.live?"原例可直接交互。修改后运行会从 GitHub 加载公开的 Grandeur 依赖。":
      ["signals","sections","reduction"].includes(id)?"此页使用单线程 Wasm，适合验证结果。多核性能请在本地测试。":
      "直接编辑代码，按 Ctrl / ⌘ + Enter 运行。源码留在浏览器中。";
    return '<section class="playground" aria-label="在线编程">'+
      '<div class="playbar"><button id="run" type="button"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 1.7v12.6L14 8z"/></svg>在线运行</button>'+
      '<button type="button" id="stop" hidden>停止</button><button id="reset" type="button" disabled>还原示例</button>'+
      '<span class="run-status" role="status" id="status">可编辑</span></div>'+
      '<p class="play-hint">'+hint+'</p>'+
      Object.entries(ex.files).map(([f,s],n)=>sourcePanel(f,s,n)).join("")+
      (ex.tool?'<label for="arguments">工具参数 · JSON</label><textarea id="arguments" spellcheck="false" rows="2"></textarea>':"")+
      '<div id="console" hidden><div><strong id="caption">运行结果</strong><button type="button" class="copy" data-copy="stdout">复制输出</button></div>'+
      '<pre tabindex="0"><samp id="stdout"></samp></pre></div></section>';
  }
  function mount(id,ex,auto){
    const run=$("#run"), stop=$("#stop"), reset=$("#reset"), status=$("#status"), box=$("#console");
    const fields=[...document.querySelectorAll(".editor-input")], args=$("#arguments");
    const params=ex.tool?JSON.parse(ex.request).params:null;
    const initial=ex.tool?JSON.stringify(params.arguments):"";
    const sources=()=>Object.fromEntries(fields.map(field=>[field.dataset.name,field.value]));
    const changed=()=>fields.some(f=>f.value!==ex.files[f.dataset.name]) || (args && args.value!==initial);
    const setBusy=busy=>{
      run.disabled=busy;
      stop.hidden=!busy;
      status.classList.toggle("busy",busy);
    };
    const demo=$(".demo");
    const original=demo?.querySelector("iframe").cloneNode();
    const restoreFrame=()=>{
      if(!demo) return;
      demo.querySelector("iframe").replaceWith(original.cloneNode());
      demo.querySelector("strong").textContent="WebAssembly · 在线运行";
    };
    const show=(title,text,error=false)=>{
      $("#caption").textContent=title;
      $("#stdout").textContent=text;
      box.classList.toggle("problem",error);
      box.hidden=false;
      if(box.getBoundingClientRect().bottom>innerHeight-12 || box.getBoundingClientRect().top<70)
        box.scrollIntoView({block:"nearest",behavior:"instant"});
    };
    function paint(field){
      const pre=field.previousElementSibling;
      pre.firstChild.innerHTML=highlight(field.value,active);
      field.parentElement.style.setProperty("--count",Math.min(22,Math.max(4,field.value.split("\n").length)));
      pre.scrollTop=field.scrollTop;
      pre.scrollLeft=field.scrollLeft;
    }
    function edit(){
      const redraw=running || dispose;
      cancel();
      setBusy(false);
      if(redraw && demo?.querySelector("iframe[sandbox]")) restoreFrame();
      reset.disabled=!changed();
      if(reset.disabled) drafts.delete(id);
      else drafts.set(id,{files:sources(),args:args?.value});
      status.textContent=reset.disabled?"可编辑":"已修改";
      box.hidden=true;
    }
    function init(saved){
      for(const field of fields) {
        field.value=(saved?.files || ex.files)[field.dataset.name];
        paint(field);
      }
      if(args) args.value=saved?.args ?? initial;
      reset.disabled=!changed();
      status.textContent=reset.disabled?"可编辑":"已修改";
    }
    for(const field of fields){
      field.addEventListener("scroll",()=>{
        field.previousElementSibling.scrollTop=field.scrollTop;
        field.previousElementSibling.scrollLeft=field.scrollLeft;
      });
      field.addEventListener("input",()=>{paint(field);edit();});
    }
    args?.addEventListener("input",edit);
    $(".playground").addEventListener("keydown",e=>{
      if(e.isComposing) return;
      if(e.key==="Enter" && (e.ctrlKey || e.metaKey)){e.preventDefault();run.click();}
      if(e.key==="Tab" && !e.shiftKey && e.target.classList.contains("editor-input")){
        e.preventDefault();
        const area=e.target;
        area.setRangeText("    ",area.selectionStart,area.selectionEnd,"end");
        area.dispatchEvent(new Event("input"));
      }
    });
    stop.onclick=()=>{cancel();setBusy(false);status.textContent="已停止";if(demo) restoreFrame();};
    reset.onclick=()=>{
      cancel(); setBusy(false);
      drafts.delete(id); init(); box.hidden=true;
      if(demo) restoreFrame();
    };
    run.onclick=()=>{
      cancel();
      const current=revision;
      const valid=()=>current===revision;
      const started=performance.now();
      box.hidden=true;
      status.textContent="正在准备…";
      setBusy(true);
      function fail(message) {
        if(!valid()) return;
        cancel();setBusy(false);
        if(demo?.querySelector("iframe[sandbox]")) restoreFrame();
        status.textContent="运行失败";
        show("诊断信息",message,true);
      }
      function done(code) {
        clearTimeout(timer);
        setBusy(false);
        status.textContent=(code===0?"已完成":"退出码 "+code)+" · "+Math.round(performance.now()-started)+" ms";
      }
      function preview(code){
        const iframe=document.createElement("iframe");
        iframe.title=ex.title;
        iframe.height=original.height;
        iframe.setAttribute("sandbox","allow-scripts");
        iframe.src="play/preview.html?asset=cbab60e8c343";
        function receive(e){
          if(!valid() || e.source!==iframe.contentWindow || !e.data) return;
          if(e.data.error) return fail(e.data.error);
          if(e.data.ready) iframe.contentWindow.postMessage(code,"*",[code]);
          if(e.data.code!==undefined) {
            done(e.data.code);
            demo.querySelector("strong").textContent="Grandeur · 编辑预览";
            demo.scrollIntoView({block:"nearest",behavior:"instant"});
          }
        }
        dispose=()=>window.removeEventListener("message",receive);
        window.addEventListener("message",receive);
        demo.querySelector("iframe").replaceWith(iframe);
      }
      try{
        if(ex.live && !changed()){
          restoreFrame();
          const frame=demo.querySelector("iframe");
          frame.onload=()=>{
            if(valid()) {
              done(0);
              demo.scrollIntoView({block:"nearest",behavior:"instant"});
            }
          };
          timer=setTimeout(()=>fail("预览加载超时，请重试。"),20000);
          return;
        }
        const files=sources();
        if(Object.values(files).some(s=>s.length>100000)) return fail("单个示例文件最多 100000 个字符。");
        let call;
        if(args){
          try { call={name:params.name,arguments:JSON.parse(args.value)}; }
          catch(e){ return fail("工具参数需要有效的 JSON。\n"+e.message); }
        }
        compiler ??= new Worker("play/compiler.js?asset=e93dca1ba970");
        running=compiler;
        timer=setTimeout(()=>fail("编译或依赖下载超时，已停止。"),ex.live?75000:30000);
        compiler.onerror=e=>fail(e.message || "无法加载编译器，请刷新后重试。");
        compiler.onmessage=({data})=>{
          if(!valid()) return;
          if(data.progress) {status.textContent=data.progress;return;}
          clearTimeout(timer);
          running=null;
          if(data.error) return fail(data.error);
          status.textContent="正在运行…";
          timer=setTimeout(()=>fail("运行超过 8 秒，已停止。请检查循环和等待条件。"),8000);
          if(data.canvas) return preview(data.code);
          const worker=running=new Worker("play/console.js?asset=55bb45aab2d7");
          worker.onerror=e=>fail(e.message || "无法启动运行环境。");
          worker.onmessage=({data:r})=>{
            if(!valid()) return;
            if(r.error) return fail((r.output||"")+r.error);
            cancel();
            done(r.code);
            let text=r.output.replace(/\n$/,"");
            if(args) {
              try {text=JSON.stringify(JSON.parse(text),null,2);} catch {}
            }
            show(args?"工具返回值":("运行结果 · 退出码 "+r.code),text || "（无输出）",r.code!==0);
          };
          worker.postMessage(data.code);
        };
        compiler.postMessage({entry:Object.keys(files)[0],files,call,ui:ex.live?id:null});
      } catch(e) {fail(e.message);}
    };
    init(auto?null:drafts.get(id));
    if(auto) run.click();
  }
  revision=0;
  return {panel,mount,cancel};
})();

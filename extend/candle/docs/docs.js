"use strict";

const $ = selector => document.querySelector(selector);
const main = $("#content");
const input = $("#q");
const sidebar = $("#sidebar");
const menu = $("#directory");
const exampleIds = Object.keys(examples);
const words = Object.keys(keywords);
const groups = [...new Set(Object.values(examples).map(item => item.group))];
const esc = str => String(str).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const navName = id => Object.hasOwn(examples,id) ? examples[id].title : id;
const icon = {
  copy:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="M8 8h12v13H8zM4 16H3V3h12v1"/></svg>', download:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>',
  prev:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="M20 12H4m6 6-6-6 6-6"/></svg>', next:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>'
};

function link(id, label, cls="") {
  return '<a class="'+cls+'" href="#'+id+'"'+(active===id?' aria-current="page"':'')+'>'+label+'</a>';
}
function wordLink(word) {
  return link(word, '<code>'+word+'</code>', 'word-link');
}
function topicLink(id) {
  const ex = examples[id];
  return link(id, '<strong>'+ex.title+' ↗</strong><span>'+ex.desc+'</span>', 'topic');
}
function navSection(title, content) {
  return '<section><h2>'+title+'</h2>'+content+'</section>';
}
function matches(text, query) {
  return text.toLowerCase().includes(query);
}
function renderNav() {
  const q = input.value.toLowerCase().trim();
  let html = '<div class="shortcuts">'+link("catalog","示例库 <b>"+exampleIds.length+"</b>")+link("keywords","关键字 <b>"+words.length+"</b>")+'</div>';
  if (q) {
    const keys = words.filter(k=>matches(k+" "+keywords[k].slice(1,4).join(" "),q));
    keys.sort((a,b)=>Number(matches(b,q))-Number(matches(a,q)));
    const demos = exampleIds.filter(id=>{
      const data=examples[id];
      return matches([id,data.group,data.title,data.note,data.desc,data.intro,...Object.values(data.files)].join(" "),q);
    });
    if (keys.length) html += navSection("关键字 · "+keys.length, keys.map(k=>link(k,'<code>'+k+'</code> '+keywords[k][1],"match")).join(""));
    if (demos.length) html += navSection("示例 · "+demos.length, demos.map(id=>link(id,examples[id].title)).join(""));
    if (!keys.length && !demos.length) html += '<p class="empty">没有找到相关内容。试试“并行”、await 或者“类”。</p>';
  } else {
    for (const group of groups) {
      const ids = exampleIds.filter(id => examples[id].group === group);
      html += navSection(group, ids.map(id => link(id, examples[id].title)).join(""));
    }
    html += navSection("关键字索引", '<div class="mini-index">'+words.map(wordLink).join("")+'</div>');
  }
  $("#list").innerHTML=html;
  const current=$("#list [aria-current]");
  if (!q && Object.hasOwn(keywords,active)) {
    sidebar.scrollTop = $("#list .mini-index").parentElement.offsetTop-118;
    if (current && current.getBoundingClientRect().bottom>innerHeight-25) sidebar.scrollTop+=current.getBoundingClientRect().bottom-innerHeight+60;
  } else if (!q && current && active!=="hello") {
    const box = current.getBoundingClientRect();
    if (box.top<145 || box.bottom>innerHeight-20) sidebar.scrollTop += box.top-innerHeight*0.42;
  } else sidebar.scrollTop=0;
}

function highlight(code, focus) {
  const tokens = /\/\/[^\n]*|"(?:[^"\\]|\\.)*"|@[A-Za-z]+|[A-Za-z_]\w*|\d+(?:\.\d+)?|[\s\S]/g;
  return code.split("\n").map(line=>{
    const formatted=(line.match(tokens)||[]).map(t=>{
      let cls="";
      if (t.startsWith("//")) cls="comment";
      else if (t.startsWith('"')) cls="string";
      else if (t.startsWith("@") || words.includes(t)) cls="keyword";
      else if (/^(int|double|bool|void|[A-Z]\w*)$/.test(t)) cls="type";
      else if (/^\d/.test(t)) cls="num";
      if (t===focus) cls+=" focus";
      return cls ? '<span class="'+cls+'">'+esc(t)+'</span>' : esc(t);
    }).join("");
    return '<span class="line">'+formatted+'</span>';
  }).join("\n");
}
function copyButton(id, title) {
  return '<button type="button" class="copy" data-copy="'+id+'" aria-label="复制'+title+'">'+icon.copy+'复制</button>';
}
function sourcePanel(filename, source, n) {
  const id="src"+n;
  return '<section class="source"><div class="filename"><span>'+filename+'</span><div>'+
    '<button type="button" class="copy" data-file="'+filename+'" data-id="'+id+'" aria-label="下载 '+filename+'">'+icon.download+'下载</button>'+
    copyButton(id,filename)+'</div></div><div class="edit-pane"><pre aria-hidden="true"><code></code></pre>'+
    '<textarea class="editor-input" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" wrap="off" id="'+id+'" aria-label="编辑 '+filename+'" data-name="'+filename+'"></textarea></div></section>';
}
function codeRow(id,value,title) {
  return '<div class="command"><code id="'+id+'">'+esc(value)+'</code>'+copyButton(id,title)+'</div>';
}
function output(id) {
  const example=examples[id];
  const unordered = ["sections","signals"].includes(id);
  const prefix = unordered ? "一次实测输出 · 顺序可能变化" : example.request ? "实测响应" : "实测输出";
  const value=example.request ? JSON.stringify(JSON.parse(example.out),null,2) : example.out;
  return '<section class="result"><h3><i></i>'+prefix+'</h3><pre tabindex="0"><samp>'+esc(value)+'</samp></pre></section>';
}
function command(id, native) {
  const mcp = examples[id].tool ? " --mcp --transport stdio" : "";
  return "candlec run "+id+".candle"+(native?" --release":" --backend interpreter")+mcp;
}
function pager(seq, id) {
  const i=seq.indexOf(id), prev=seq[i-1], next=seq[i+1];
  return '<div class="pager">'+(prev?link(prev,icon.prev+' '+navName(prev)):'<span></span>')+
    (next?link(next,navName(next)+' '+icon.next):link("catalog","浏览示例库 "+icon.next))+'</div>';
}
function indices(which) {
  const keys=which==="keywords";
  const title=keys?"关键字索引":"在线示例库";
  let text='<div class="eyebrow">CANDLE / DOCS</div><h1>'+title+'</h1><p class="summary">'+
    (keys?"按字母顺序查阅 "+words.length+" 个关键字。选择一个词，查看语法、注意事项和完整示例。":"共 "+exampleIds.length+" 个示例，涵盖语言语法、标准库与工具。选择案例即可修改代码、在线运行，也可以下载源码在本地测试。")+'</p>';
  if (keys) text+='<div class="allwords">'+words.map(w=>link(w,'<code>'+w+'</code><span>'+keywords[w][1]+'</span>')).join("")+'</div>';
  else for (const g of groups) text+='<h2>'+g+'</h2><div class="tiles">'+exampleIds.filter(k=>examples[k].group===g).map(topicLink).join("")+'</div>';
  return [title,text];
}
function mcpIntro(id,ex) {
  const pages=[
    ["mcp","直接注册"],["mcp-wrapper","复用函数"],["mcp-parallel","并行统计"]
  ];
  const nav='<div class="mcp-pages" role="navigation" aria-label="MCP 教程">'+
    pages.map(([key,label])=>link(key,label)).join("")+'</div>';
  const use=id==="mcp" ? '<p>在普通 Candle 程序里，仍然可以写 <code>add(20, 22)</code>。传入 <code>--mcp</code> 时，Candle 用函数签名生成工具接口，用 <code>///</code>、<code>@param</code> 和 <code>@return</code> 填写说明，并负责收发 JSON-RPC 消息。</p>' : "";
  return nav+use+'<h2>1. 写下函数</h2><p>'+esc(ex.intro)+'</p>';
}

function httpExample(id,ex) {
  const server=id+"-server.exe";
  const address=" --transport http --host 127.0.0.1 --port 8080";
  const launch="candlec run "+id+".candle --backend interpreter --mcp"+address;
  const build="candlec build "+id+".candle --release --mcp -o "+server+"\n.\\"+server+address;
  const request=[
    "$headers = @{",
    '    Accept = "application/json, text/event-stream"',
    '    "MCP-Protocol-Version" = "2026-07-28"',
    '    "Mcp-Method" = "tools/call"',
    '    "Mcp-Name" = "'+ex.tool.name+'"',
    '}',
    "$body = '"+ex.request+"'",
    "$url = 'http://127.0.0.1:8080/mcp'",
    '$r = Invoke-RestMethod -Uri $url -Method Post -Headers $headers -ContentType application/json -Body $body',
    '$r.result.structuredContent'
  ].join("\n");
  return '<details class="mcp-detail"><summary>通过 HTTP 调用，或编译为独立服务</summary>'+
    '<p>在本机的第一个 PowerShell 窗口选择一种启动方式。以下命令都监听回环地址，端口占用时可统一改成其他端口。</p>'+
    '<h3>用解释器启动</h3>'+codeRow("http-launch",launch,"HTTP 启动命令")+
    '<h3>编译后启动</h3>'+codeRow("http-build",build,"构建与启动命令")+
    '<h3>在第二个窗口调用</h3><p>将下面的请求发送到 <code>POST /mcp</code>。请求头中的工具名、方法名须与 JSON 正文一致。</p>'+
    codeRow("http-call",request,"PowerShell 请求")+
    '<p>两种方式都返回上方示例中的结构化结果。测试完成后，在服务窗口按 Ctrl+C 停止。</p></details>';
}

function mcpLocal(ex) {
  return '<h3 class="request">先试一次普通调用</h3>'+
    codeRow("local-call","candlec run mcp-wrapper.candle --backend interpreter","普通运行命令")+
    '<p class="hint">本地入口打印 750。下面加上 <code>--mcp</code> 后，Candle 跳过 main，改为等待客户端请求。</p>';
}

function mcpCall(id,ex) {
  const result=JSON.parse(ex.out).result.structuredContent;
  const tool=ex.tool;
  const properties=tool.inputSchema.properties;
  const fields=Object.entries(properties).map(([key,spec])=>{
    const type=spec.type==="array" ? spec.items.type+"[]" : spec.type;
    return '<dt><code>'+esc(key)+'</code></dt><dd>'+esc(spec.description)+' · '+esc(type)+(tool.inputSchema.required.includes(key)?" · 必填":"")+'</dd>';
  }).join("");
  const schema='<dl class="mcp-schema"><dt>工具名</dt><dd><code>'+esc(tool.name)+'</code> · '+esc(tool.description)+'</dd>'+
    fields+'<dt>返回值</dt><dd>'+esc(tool.outputSchema.description)+' · '+esc(tool.outputSchema.type)+'</dd></dl>';
  const listing='<details class="mcp-detail"><summary>查看 tools/list 返回的工具定义</summary><p>下面是实测响应中的 <code>result.tools[0]</code>。输入和输出的 JSON Schema 由 Candle 生成。</p><pre tabindex="0"><code>'+esc(JSON.stringify(tool,null,2))+'</code></pre></details>';
  return '<p>启动后，终端会等待输入。依次复制下面两条请求，每条各占一行，粘贴到同一个终端后按回车。这里使用 Candle 支持的 MCP 2026-07-28 消息格式。</p>'+
    '<h2>3. 发现工具</h2><p>发送 <code>tools/list</code>，查看客户端能发现哪些函数。</p>'+
    codeRow("discovery",ex.discovery,"工具清单请求")+schema+listing+
    '<h2>4. 调用 '+esc(tool.name)+'</h2><p>用 <code>tools/call</code> 指定工具名和参数。</p>'+
    codeRow("request",ex.request,"调用请求")+
    '<section class="result"><h3><i></i>实测结果 · result.structuredContent</h3><pre tabindex="0"><samp id="structured">'+esc(JSON.stringify(result,null,2))+'</samp></pre></section>'+
    '<p>'+esc(ex.note)+'</p>'+
    '<details class="mcp-detail"><summary>查看 JSON-RPC 响应（省略服务元数据）</summary>'+output(id)+'</details>'+
    '<details class="mcp-detail"><summary>漏传必填参数会怎样？</summary>'+
    '<p>把 arguments 设为空对象，再发送一次。检查响应的 <code>result.isError</code>，这次它的值为 <code>true</code>。</p>'+
    codeRow("bad-call",ex.invalid,"错误示例请求")+'<p>实测错误信息为 <code>'+esc(ex.error)+'</code>。</p></details>'+
    httpExample(id,ex)+
    '<h2>注册范围与限制</h2><p>Candle 只公开入口文件中显式注册的同步、非泛型顶层函数。类、实例方法和 main 不能直接注册。工具内部仍可以调用方法、使用并行库，或把数据类作为输入和输出。</p>'+
    '<p>每个工具都需要非空说明。用 <code>@register()</code> 为工具编写文档，用 <code>@registerWrapper</code> 复用原函数的文档。超时按毫秒计算，传输方式和端口通过启动命令选择。</p>'+
    '<a class="link" href="https://github.com/PythonnotJava/Candle/blob/main/spec/MCP.md">查看类型映射、句柄、超时与取消 ↗</a>'+
    '<h2>继续学习</h2><div class="tiles">'+exampleIds.filter(key=>key!==id && examples[key].tool).map(topicLink).join("")+'</div>';
}

function article() {
  const word = Object.hasOwn(keywords,active) ? keywords[active] : null;
  const id=word ? word[0] : active;
  const ex=examples[id];
  const title=word ? active+" · "+word[1] : ex.title;
  const code=Object.values(ex.files).join("\n");
  const related = [...new Set(code.match(/[a-zA-Z_]\w*/g))].filter(k=>words.includes(k) && k!==active);
  let text='<div class="crumb">'+link(word?"keywords":"catalog",word?"关键字":"示例库")+'<span>/</span>'+ex.group+'</div>';
  if (word) {
    text+='<h1><code>'+active+'</code> <span>'+word[1]+'</span></h1>'+
      '<p class="summary">'+word[3]+'</p><div class="syntax"><b>语法</b><code>'+esc(word[2])+'</code></div>'+
      '<h2>示例 · '+ex.title+'</h2>';
  } else {
    text+='<h1>'+title+'</h1>';
  }
  text+='<p class="summary">'+ex.desc+'</p>';
  if (ex.tool) text+=mcpIntro(id,ex);
  if (ex.live) {
    const page="../live/"+(id==="web-counter"?"counter":id)+"/";
    text+='<section class="demo"><div><strong>WebAssembly · 在线运行</strong><a class="link" href="'+page+'" target="_blank" rel="noopener">新窗口打开 ↗</a></div>'+
      '<iframe title="'+ex.title+'" src="'+page+'" height="'+(id==="web-counter"?160:480)+'"></iframe></section><p>'+ex.note+'</p>';
  }
  if (Object.keys(ex.files).length>1) text+='<p class="hint">两个文件都可以编辑。点击运行会一起编译，下载后请放在同一目录。</p>';
  text+=playground.panel(id,ex);
  if (id==="mcp-wrapper") text+=mcpLocal();
  if (ex.tool) text+='<p class="hint">保存后，在文件所在目录先检查工具声明。</p>'+codeRow("check","candlec check "+id+".candle --mcp","检查命令");
  if (ex.live) {
    text+='<h2>在本地构建</h2><p class="hint">在 <a href="https://github.com/PythonnotJava/grandeur/blob/main/WEB.md">安装 Grandeur 的 Candle 源码目录</a> 中保存 '+id+'.candle。运行以下命令，在浏览器打开 <a href="http://127.0.0.1:8080/">本地页面</a>。</p>';
    text+=codeRow("web-build","bin\\candlec.exe build "+id+".candle --target web --release -o build/"+id+"\npython scripts/serve-web.py build/"+id+" --port 8080","Web 构建命令");
    text+='<h2>构建桌面程序</h2>'+codeRow("desktop-build","bin\\candlec.exe build "+id+".candle --release -o build/"+id+".exe\n.\\build\\"+id+".exe","桌面构建命令");
  } else {
    text+='<div class="run-header"><h2>'+(ex.tool?"2. 启动 stdio 服务":"在本地运行")+'</h2><div class="modes" role="group" aria-label="选择运行后端"><button data-mode="native" aria-pressed="'+nativeMode+'">原生</button><button data-mode="interp" aria-pressed="'+(!nativeMode)+'">解释器</button></div></div>';
    text+=codeRow("cmd",command(id,nativeMode),"运行命令");
    text+='<p class="runtime"><a href="../#start">环境要求</a> · <span id="dependencies"></span></p>';
    if (ex.tool) text+=mcpCall(id,ex);
    else text+='<details class="reference"><summary>本地参考输出</summary>'+output(id)+'</details><h2>运行过程</h2><p>'+ex.note+'</p>';
  }
  if (related.length) text+='<h2>代码中的关键字</h2><div class="tagged">'+related.map(wordLink).join("")+'</div>';
  if (word && word.length>4) text+='<h2>更多用法</h2><div class="tiles">'+word.slice(4).map(topicLink).join("")+'</div>';
  if (id==="hello") text+='<div class="guide">'+link("catalog","浏览全部示例 ↗")+link("keywords","查阅所有关键字 ↗")+'</div>';
  text+=pager(word?words:exampleIds,active);
  return [title,text];
}
function setMode(value) {
  nativeMode=value;
  const id=Object.hasOwn(keywords,active) ? keywords[active][0] : active;
  if (!$("#cmd")) return;
  $("#cmd").textContent=command(id,value);
  $("#dependencies").textContent=value?"使用 LLVM Clang 和平台构建工具":"只需 Candle SDK";
  for (const button of main.querySelectorAll("[data-mode]")) button.setAttribute("aria-pressed",String((button.dataset.mode==="native")===value));
}
function toggleMenu(open) {
  sidebar.classList.toggle("opened",open);
  menu.setAttribute("aria-expanded",String(open));
  menu.setAttribute("aria-label",open?"关闭文档目录":"打开文档目录");
}
function render() {
  playground.cancel();
  let hash=location.hash.slice(1);
  const auto=hash.startsWith("run/") && exampleIds.includes(hash.slice(4));
  if(auto){
    hash=hash.slice(4);
    history.replaceState(null,"","#"+hash);
  }
  active=words.includes(hash) || exampleIds.includes(hash) || ["keywords","catalog"].includes(hash) ? hash : "hello";
  const [title,html]=["keywords","catalog"].includes(active)?indices(active):article();
  main.innerHTML=html;
  document.title=title+" · Candle";
  setMode(nativeMode);
  input.value="";
  toggleMenu(false);
  window.scrollTo({top:0,behavior:"instant"});
  renderNav();
  main.focus({preventScroll:true});
  const id=Object.hasOwn(keywords,active)?keywords[active][0]:active;
  if(Object.hasOwn(examples,id)) playground.mount(id,examples[id],auto);
}

let active, nativeMode=false, timer;
function toast(text) {
  clearTimeout(timer);
  $("#toast").textContent=text;
  timer=setTimeout(()=>{$("#toast").textContent="";},2000);
}
main.addEventListener("click",async event=>{
  const button=event.target.closest("button");
  if (!button) return;
  const data=button.dataset;
  if(data.mode) setMode(data.mode==="native");
  if(data.copy){
    const node=document.getElementById(data.copy);
    try {
      await navigator.clipboard.writeText(node.value ?? node.textContent);
      toast("已复制到剪贴板");
    } catch {
      if(node instanceof HTMLTextAreaElement){node.focus();node.select();toast("已选中内容，请手动复制");return;}
      const range=document.createRange();
      range.selectNodeContents(node);
      const sel=window.getSelection();
      sel.removeAllRanges(); sel.addRange(range);
      toast("已选中内容，请手动复制");
    }
  }
  if(data.file) {
    const blob=new Blob([document.getElementById(data.id).value.replace(/\n?$/,"\n")],{type:"text/plain;charset=utf-8"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download=data.file;
    document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }
});
menu.addEventListener("click",()=>toggleMenu(!sidebar.classList.contains("opened")));
input.addEventListener("input",renderNav);
input.addEventListener("keydown",e=>{
  if (e.key==="Enter" && !e.isComposing) $("#list section a")?.click();
});
document.addEventListener("keydown",e=>{
  if(e.target instanceof HTMLTextAreaElement) return;
  if(e.key==="/" && !e.ctrlKey && !e.metaKey && e.target!==input){
    e.preventDefault();
    if(menu.offsetWidth) toggleMenu(true);
    input.focus();
  }
  if(e.key==="Escape"){
    if(input.value) {input.value="";renderNav();}
    else {toggleMenu(false);input.blur();}
  }
});
document.addEventListener("click",e=>{
  const link=e.target.closest("a");
  if (link && link.classList.contains("skip")) {e.preventDefault();main.focus();return;}
  if (link && link.hash && link.hash==="#"+active && link.pathname===location.pathname) {
    e.preventDefault();render();
  } else if(!sidebar.contains(e.target) && !menu.contains(e.target)) toggleMenu(false);
});
window.addEventListener("hashchange",render);
render();

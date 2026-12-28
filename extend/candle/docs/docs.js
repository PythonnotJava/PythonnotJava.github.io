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
      return matches([id,data.group,data.title,data.note,data.desc,...Object.values(data.files)].join(" "),q);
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
    copyButton(id,filename)+'</div></div><pre tabindex="0"><code id="'+id+'">'+highlight(source,active)+'</code></pre></section>';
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
  const mcp = id==="mcp" ? " --mcp --transport stdio" : "";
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
  let text='<div class="eyebrow">CANDLE / 0.1.0</div><h1>'+title+'</h1><p class="summary">'+
    (keys?"按字母顺序查阅 "+words.length+" 个关键字。选择一个词，查看语法、注意事项和完整示例。":"共 "+exampleIds.length+" 个示例，均已使用 Candle 0.1.0 的解释器和原生后端验证。每个案例都提供源码、命令和实测输出。")+'</p>';
  if (keys) text+='<div class="allwords">'+words.map(w=>link(w,'<code>'+w+'</code><span>'+keywords[w][1]+'</span>')).join("")+'</div>';
  else for (const g of groups) text+='<h2>'+g+'</h2><div class="tiles">'+exampleIds.filter(k=>examples[k].group===g).map(topicLink).join("")+'</div>';
  return [title,text];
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
  if (id==="hello") text+='<p class="hint">还没有编译器？先<a href="../#start">安装 Windows SDK</a>，然后将下方代码保存为 <code>hello.candle</code>。</p>';
  if (Object.keys(ex.files).length>1) text+='<p class="hint">下载以下两个文件，放入同一目录。在第一个文件所在目录运行命令。</p>';
  text+=Object.entries(ex.files).map(([f,s],n)=>sourcePanel(f,s,n)).join("");
  text+='<div class="run-header"><h2>在本地运行</h2><div class="modes" role="group" aria-label="选择运行后端"><button data-mode="native" aria-pressed="'+nativeMode+'">原生</button><button data-mode="interp" aria-pressed="'+(!nativeMode)+'">解释器</button></div></div>';
  text+=codeRow("cmd",command(id,nativeMode),"运行命令");
  text+='<p class="runtime"><a href="../#start">环境要求</a> · <span id="dependencies"></span></p>';
  if(ex.request) text+='<h3 class="request">启动后，在标准输入发送这条请求</h3>'+codeRow("request",ex.request,"请求");
  text+=output(id)+'<h2>运行过程</h2><p>'+ex.note+'</p>';
  if (id==="mcp") text+='<a class="link" href="https://github.com/PythonnotJava/Candle/blob/v0.1.0/spec/MCP.md">查看 MCP 协议与参数说明 ↗</a>';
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
  const hash=location.hash.slice(1);
  active=words.includes(hash) || exampleIds.includes(hash) || ["keywords","catalog"].includes(hash) ? hash : "hello";
  const [title,html]=["keywords","catalog"].includes(active)?indices(active):article();
  main.innerHTML=html;
  document.title=title+" · Candle 0.1.0";
  setMode(nativeMode);
  input.value="";
  toggleMenu(false);
  window.scrollTo({top:0,behavior:"instant"});
  renderNav();
  main.focus({preventScroll:true});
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
      await navigator.clipboard.writeText(node.textContent);
      toast("已复制到剪贴板");
    } catch {
      const range=document.createRange();
      range.selectNodeContents(node);
      const sel=window.getSelection();
      sel.removeAllRanges(); sel.addRange(range);
      toast("已选中内容，请手动复制");
    }
  }
  if(data.file) {
    const blob=new Blob([document.getElementById(data.id).textContent+"\n"],{type:"text/plain;charset=utf-8"});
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

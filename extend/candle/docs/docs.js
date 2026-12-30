"use strict";

const $ = selector => document.querySelector(selector);
const main = $("#content");
const input = $("#q");
const sidebar = $("#sidebar");
const menu = $("#directory");
const docsEnglish = document.documentElement.lang === "en";
const docText = (zh, en) => docsEnglish ? en : zh;
const homeUrl = docText("../", "../?lang=en");
const languageSwitch = $(".doc-head .language");
const packageLabel = docText("使用库与 SKILL.md", "Packages and SKILL.md");
const packageTerms = [
  packageLabel, "import", "libraries", "library", "packages", "skill", "dependencies",
  "dependency", "manifest", "install", "candle init", "deps", "CANDLE_LIB", "GitHub",
  "pkgs", "standard library", "third-party", "complex", "cpu", "image", "sciple",
  "sqlite", "markdown", "svg", "high_math", "skill_parser", "grandeur_vitality", "cmedia",
  "第三方库", "标准库", "调用库", "安装", "导入", "依赖", "版本", "包管理"
].join(" ");
if (docsEnglish) {
  for (const item of document.querySelectorAll("[data-en]")) item.textContent=item.dataset.en;
  document.querySelector('meta[name="description"]').content =
    "Edit and run Candle examples, explore keywords, use packages and manage dependencies with SKILL.md. Learn async, parallel programming and MCP.";
  document.querySelector('link[rel="canonical"]').href = document.querySelector('link[hreflang="en"]').href;
  $(".brand").href=homeUrl;
  $('.toplinks a[href="../#start"]').href=homeUrl+"#start";
  input.placeholder="Search the manual";
  $("#list").setAttribute("aria-label", "Documentation");
  languageSwitch.textContent="中文";
  languageSwitch.lang=languageSwitch.hreflang="zh-CN";
}
function updateLanguageLink() {
  const target = new URL(location.href);
  if (docsEnglish) target.searchParams.delete("lang");
  else target.searchParams.set("lang","en");
  languageSwitch.href=target.href;
}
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
  return link(id, '<strong>'+ex.title+' ↗</strong><span>'+esc(ex.desc)+'</span>', 'topic');
}
function navSection(title, content) {
  return '<section><h2>'+title+'</h2>'+content+'</section>';
}
function matches(text, query) {
  return text.toLowerCase().includes(query);
}
function renderNav() {
  const q = input.value.toLowerCase().trim();
  let html = '<div class="shortcuts">'+
    link("catalog",docText("示例库","Examples")+" <b>"+exampleIds.length+"</b>")+
    link("keywords",docText("关键字","Keywords")+" <b>"+words.length+"</b>")+'</div>';
  if (q) {
    const packagesMatch = matches(packageTerms,q);
    const keys = words.filter(k=>matches(k+" "+keywords[k].slice(1,4).join(" "),q));
    keys.sort((a,b)=>Number(matches(b,q))-Number(matches(a,q)));
    const demos = exampleIds.filter(id=>{
      const data=examples[id];
      return matches([id,data.group,data.title,data.note,data.desc,data.intro,...Object.values(data.files)].join(" "),q);
    });
    const guideMatch = packagesMatch ? navSection(docText("指南","Guide"),link("packages",packageLabel)) : "";
    const keywordMatches = keys.length ? navSection(docText("关键字 · ","Keywords · ")+keys.length,
      keys.map(k=>link(k,'<code>'+k+'</code> '+keywords[k][1],"match")).join("")) : "";
    html += keys.some(k=>k.toLowerCase()===q) ? keywordMatches+guideMatch : guideMatch+keywordMatches;
    if (demos.length) html += navSection(docText("示例 · ","Examples · ")+demos.length, demos.map(id=>link(id,examples[id].title)).join(""));
    if (!keys.length && !demos.length && !packagesMatch) html += '<p class="empty">'+docText("没有找到相关内容。试试“并行”、await 或者“类”。","No results. Try parallel, await or class.")+'</p>';
  } else {
    html += link("packages",packageLabel,"package-link");
    for (const group of groups) {
      const ids = exampleIds.filter(id => examples[id].group === group);
      html += navSection(group, ids.map(id => link(id, examples[id].title)).join(""));
    }
    html += navSection(docText("关键字索引","Keyword index"), '<div class="mini-index">'+words.map(wordLink).join("")+'</div>');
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
  return '<button type="button" class="copy" data-copy="'+id+'" aria-label="'+docText("复制","Copy ")+title+'">'+icon.copy+docText("复制","Copy")+'</button>';
}
function sourcePanel(filename, source, n) {
  const id="src"+n;
  return '<section class="source"><div class="filename"><span>'+filename+'</span><div>'+
    '<button type="button" class="copy" data-file="'+filename+'" data-id="'+id+'" aria-label="'+docText("下载 ","Download ")+filename+'">'+icon.download+docText("下载","Download")+'</button>'+
    copyButton(id,filename)+'</div></div><div class="edit-pane"><pre aria-hidden="true"><code></code></pre>'+
    '<textarea class="editor-input" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" wrap="off" id="'+id+'" aria-label="'+docText("编辑 ","Edit ")+filename+'" data-name="'+filename+'"></textarea></div></section>';
}
function codeRow(id,value,title) {
  return '<div class="command"><code id="'+id+'">'+esc(value)+'</code>'+copyButton(id,title)+'</div>';
}
function output(id) {
  const example=examples[id];
  const unordered = ["sections","signals"].includes(id);
  const prefix = unordered ? docText("一次实测输出 · 顺序可能变化","Sample output · order may vary") :
    example.request ? docText("实测响应","Sample response") : docText("实测输出","Sample output");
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
    (next?link(next,navName(next)+' '+icon.next):link("catalog",docText("浏览示例库 ","Browse examples ")+icon.next))+'</div>';
}
function indices(which) {
  const keys=which==="keywords";
  const title=keys?docText("关键字索引","Keyword index"):docText("在线示例库","Interactive examples");
  let text='<div class="eyebrow">CANDLE / DOCS</div><h1>'+title+'</h1><p class="summary">'+
    (keys ? docText("按字母顺序查阅 "+words.length+" 个关键字。选择一个词，查看语法、注意事项和完整示例。",
      "Browse "+words.length+" keywords in alphabetical order. Select a keyword for syntax, notes and a working example.") :
      docText("共 "+exampleIds.length+" 个示例，涵盖语言语法、标准库与工具。选择案例即可修改代码、在线运行，也可以下载源码在本地测试。",
      "Explore "+exampleIds.length+" examples of Candle syntax, standard libraries and tools. Edit and run them in your browser or download the source for local testing."))+'</p>';
  if (keys) text+='<div class="allwords">'+words.map(w=>link(w,'<code>'+w+'</code><span>'+keywords[w][1]+'</span>')).join("")+'</div>';
  else for (const g of groups) text+='<h2>'+g+'</h2><div class="tiles">'+exampleIds.filter(k=>examples[k].group===g).map(topicLink).join("")+'</div>';
  return [title,text];
}
function mcpIntro(id,ex) {
  const pages=[
    ["mcp",docText("直接注册", "Register a tool")],["mcp-wrapper",docText("复用函数", "Wrap a function")],["mcp-parallel",docText("并行统计", "Parallel statistics")]
  ];
  const nav='<div class="mcp-pages" role="navigation" aria-label="'+docText("MCP 教程","MCP tutorial")+'">'+
    pages.map(([key,label])=>link(key,label)).join("")+'</div>';
  const use=id==="mcp" ? "<p>"+docText("在普通 Candle 程序里，仍然可以写 <code>add(20, 22)</code>。传入 <code>--mcp</code> 时，Candle 用函数签名生成工具接口，用 <code>///</code>、<code>@param</code> 和 <code>@return</code> 填写说明，并负责收发 JSON-RPC 消息。",
      "You can still call <code>add(20, 22)</code> in a regular program. With <code>--mcp</code>, Candle builds the tool interface from the function signature, reads descriptions from <code>///</code>, <code>@param</code> and <code>@return</code>, and handles JSON-RPC messages.")+"</p>" : "";
  return nav+use+"<h2>"+docText("1. 写下函数", "1. Write the function")+"</h2><p>"+esc(ex.intro)+'</p>';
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
  return '<details class="mcp-detail"><summary>'+docText("通过 HTTP 调用，或编译为独立服务", "Call over HTTP or build a standalone server")+"</summary>"+
    "<p>"+docText("在本机的第一个 PowerShell 窗口选择一种启动方式。以下命令都监听回环地址，端口占用时可统一改成其他端口。",
      "Choose one of these commands in a PowerShell window. Both servers listen on the loopback address. If the port is busy, change it in both the server and client commands.")+"</p>"+
    "<h3>"+docText("用解释器启动", "Start with the interpreter")+"</h3>"+codeRow("http-launch",launch,docText("HTTP 启动命令", "HTTP launch command"))+
    "<h3>"+docText("编译后启动", "Build and start the server")+"</h3>"+codeRow("http-build",build,docText("构建与启动命令", "build and launch commands"))+
    "<h3>"+docText("在第二个窗口调用</h3><p>将下面的请求发送到 <code>POST /mcp</code>。请求头中的工具名、方法名须与 JSON 正文一致。",
      "Call from a second window</h3><p>Send the following request to <code>POST /mcp</code>. The tool name and method in the headers must match the JSON body.")+"</p>"+
    codeRow("http-call",request,docText("PowerShell 请求", "PowerShell request"))+
    "<p>"+docText("两种方式都返回上方示例中的结构化结果。测试完成后，在服务窗口按 Ctrl+C 停止。",
      "Both servers return the structured result shown above. Press Ctrl+C in the server window when you finish.")+"</p></details>";
}

function mcpLocal(ex) {
  return '<h3 class="request">'+docText("先试一次普通调用", "Try a local call first")+"</h3>"+
    codeRow("local-call","candlec run mcp-wrapper.candle --backend interpreter",docText("普通运行命令", "local run command"))+
    '<p class="hint">'+docText("本地入口打印 750。下面加上 <code>--mcp</code> 后，Candle 跳过 main，改为等待客户端请求。",
      "The local entry point prints 750. When you add <code>--mcp</code> below, Candle skips main and waits for client requests.")+"</p>";
}

function mcpCall(id,ex) {
  const result=JSON.parse(ex.out).result.structuredContent;
  const tool=ex.tool;
  const properties=tool.inputSchema.properties;
  const fields=Object.entries(properties).map(([key,spec])=>{
    const type=spec.type==="array" ? spec.items.type+"[]" : spec.type;
    return '<dt><code>'+esc(key)+'</code></dt><dd>'+esc(spec.description)+' · '+esc(type)+(tool.inputSchema.required.includes(key)?docText(" · 必填", " · required"):"")+'</dd>';
  }).join("");
  const schema='<dl class="mcp-schema"><dt>'+docText("工具名", "Tool name")+"</dt><dd><code>"+esc(tool.name)+'</code> · '+esc(tool.description)+'</dd>'+
    fields+"<dt>"+docText("返回值", "Returns")+"</dt><dd>"+esc(tool.outputSchema.description)+' · '+esc(tool.outputSchema.type)+'</dd></dl>';
  const listing='<details class="mcp-detail"><summary>'+docText("查看 tools/list 返回的工具定义</summary><p>下面是实测响应中的 <code>result.tools[0]</code>。输入和输出的 JSON Schema 由 Candle 生成。",
      "Inspect the tool definition from tools/list</summary><p>This is <code>result.tools[0]</code> from the response. Candle generates JSON Schema definitions for the input and output.")+'</p><pre tabindex="0"><code>'+esc(JSON.stringify(tool,null,2))+'</code></pre></details>';
  return "<p>"+docText("启动后，终端会等待输入。依次复制下面两条请求，每条各占一行，粘贴到同一个终端后按回车。这里使用 Candle 支持的 MCP 2026-07-28 消息格式。",
      "The server waits for input in your terminal. Paste the next two requests into that same terminal, one at a time on separate lines. Press Enter after each one. These requests use the MCP 2026-07-28 message format supported by Candle.")+"</p>"+
    "<h2>"+docText("3. 发现工具</h2><p>发送 <code>tools/list</code>，查看客户端能发现哪些函数。",
      "3. Discover tools</h2><p>Send <code>tools/list</code> to find the functions available to a client.")+"</p>"+
    codeRow("discovery",ex.discovery,docText("工具清单请求", "tool discovery request"))+schema+listing+
    "<h2>"+docText("4. 调用 ", "4. Call ")+esc(tool.name)+"</h2><p>"+docText("用 <code>tools/call</code> 指定工具名和参数。", "Send the tool name and arguments with <code>tools/call</code>.")+"</p>"+
    codeRow("request",ex.request,docText("调用请求", "tool request"))+
    '<section class="result"><h3><i></i>'+docText("实测结果 · result.structuredContent", "Result · result.structuredContent")+'</h3><pre tabindex="0"><samp id="structured">'+esc(JSON.stringify(result,null,2))+'</samp></pre></section>'+
    '<p>'+esc(ex.note)+'</p>'+
    '<details class="mcp-detail"><summary>'+docText("查看 JSON-RPC 响应（省略服务元数据）", "View the JSON-RPC response without server metadata")+"</summary>"+output(id)+'</details>'+
    '<details class="mcp-detail"><summary>'+docText("漏传必填参数会怎样？", "What if a required argument is missing?")+"</summary>"+
    "<p>"+docText("把 arguments 设为空对象，再发送一次。检查响应的 <code>result.isError</code>，这次它的值为 <code>true</code>。",
      "Set <code>arguments</code> to an empty object and resend the request. Check <code>result.isError</code> in the response. It should now be <code>true</code>.")+"</p>"+
    codeRow("bad-call",ex.invalid,docText("错误示例请求", "invalid request"))+"<p>"+docText("实测错误信息为 ", "The server reports ")+"<code>"+esc(ex.error)+'</code>'+docText('。','.')+'</p></details>'+
    httpExample(id,ex)+
    "<h2>"+docText("注册范围与限制</h2><p>Candle 只公开入口文件中显式注册的同步、非泛型顶层函数。类、实例方法和 main 不能直接注册。工具内部仍可以调用方法、使用并行库，或把数据类作为输入和输出。",
      "Registration rules</h2><p>Candle exposes only synchronous, non-generic top-level functions explicitly registered in the entry file. Classes, instance methods and main cannot be registered directly. A tool can call methods, run parallel code and accept or return data classes.")+"</p>"+
    "<p>"+docText("每个工具都需要非空说明。用 <code>@register()</code> 为工具编写文档，用 <code>@registerWrapper</code> 复用原函数的文档。超时按毫秒计算，传输方式和端口通过启动命令选择。",
      "Each tool needs a description. Use <code>@register()</code> to document a tool or <code>@registerWrapper</code> to reuse the original function documentation. Set the timeout in milliseconds. Select the transport and port at launch.")+"</p>"+
    '<a class="link" href="https://github.com/Spiritst/Candle/blob/main/spec/MCP.md">'+docText("查看类型映射、句柄、超时与取消 ↗", "Type mapping, handles, timeouts and cancellation ↗")+"</a>"+
    "<h2>"+docText("继续学习", "Keep learning")+'</h2><div class="tiles">'+exampleIds.filter(key=>key!==id && examples[key].tool).map(topicLink).join("")+'</div>';
}

function article() {
  const word = Object.hasOwn(keywords,active) ? keywords[active] : null;
  const id=word ? word[0] : active;
  const ex=examples[id];
  const title=word ? active+" · "+word[1] : ex.title;
  const code=Object.values(ex.files).join("\n");
  const related = [...new Set(code.match(/[a-zA-Z_]\w*/g))].filter(k=>words.includes(k) && k!==active);
  let text='<div class="crumb">'+link(word?"keywords":"catalog",word?docText("关键字", "Keywords"):docText("示例库", "Examples"))+'<span>/</span>'+ex.group+'</div>';
  if (word) {
    text+='<h1><code>'+active+'</code> <span>'+word[1]+'</span></h1>'+
      '<p class="summary">'+word[3]+'</p><div class="syntax"><b>'+docText("语法", "Syntax")+"</b><code>"+esc(word[2])+'</code></div>'+
      "<h2>"+docText("示例 · ", "Example · ")+ex.title+'</h2>';
  } else {
    text+='<h1>'+title+'</h1>';
  }
  text+='<p class="summary">'+esc(ex.desc)+'</p>';
  if (ex.tool) text+=mcpIntro(id,ex);
  if (ex.live) {
    const page="../live/"+(id==="web-counter"?"counter":id)+docText("/","/?lang=en");
    text+='<section class="demo"><div><strong>WebAssembly · '+docText("在线运行","Live demo")+'</strong>'+
      '<a class="link" href="'+page+'" target="_blank" rel="noopener">'+docText("新窗口打开","Open in new tab")+' ↗</a></div>'+
      '<iframe title="'+ex.title+'" src="'+page+'" height="'+(id==="web-counter"?160:480)+'"></iframe></section><p>'+esc(ex.note)+'</p>';
  }
  if (Object.keys(ex.files).length>1) text+='<p class="hint">'+docText("两个文件都可以编辑。点击运行会一起编译，下载后请放在同一目录。",
      "Edit either file and run them together. If you download both files, keep them in the same directory.")+"</p>";
  text+=playground.panel(id,ex);
  if (id==="mcp-wrapper") text+=mcpLocal();
  if (ex.tool) text+='<p class="hint">'+docText("保存后，在文件所在目录先检查工具声明。", "Save the file, then check the tool declarations from its directory.")+"</p>"+codeRow("check","candlec check "+id+".candle --mcp",docText("检查命令", "check command"));
  if (ex.live) {
    text+="<h2>"+docText('在本地构建</h2><p class="hint">在 <a href="https://github.com/Spiritst/grandeur/blob/main/WEB.md">安装 Grandeur 的 Candle 源码目录</a> 中保存 ',
      'Build locally</h2><p class="hint">In a <a href="https://github.com/Spiritst/grandeur/blob/main/WEB.md">Candle workspace with Grandeur installed</a>, save the source as ')+id+docText('.candle。运行以下命令，在浏览器打开 <a href="http://127.0.0.1:8080/">本地页面</a>。',
      '.candle. Run these commands and open the <a href="http://127.0.0.1:8080/">local page</a> in a browser.')+"</p>";
    text+=codeRow("web-build","bin\\candlec.exe build "+id+".candle --target web --release -o build/"+id+"\npython scripts/serve-web.py build/"+id+" --port 8080",docText("Web 构建命令", "web build commands"));
    text+="<h2>"+docText("构建桌面程序", "Build a desktop application")+"</h2>"+codeRow("desktop-build","bin\\candlec.exe build "+id+".candle --release -o build/"+id+".exe\n.\\build\\"+id+".exe",docText("桌面构建命令", "desktop build commands"));
  } else {
    const heading=ex.tool?docText("2. 启动 stdio 服务", "2. Start the stdio server"):docText("在本地运行", "Run locally");
    text+='<div class="run-header"><h2>'+heading+'</h2>'+
      '<div class="modes" role="group" aria-label="'+docText("选择运行后端","Choose a backend")+'">'+
      '<button data-mode="native" aria-pressed="'+nativeMode+'">'+docText("原生","Native")+'</button>'+
      '<button data-mode="interp" aria-pressed="'+(!nativeMode)+'">'+docText("解释器","Interpreter")+'</button></div></div>';
    text+=codeRow("cmd",command(id,nativeMode),docText("运行命令", "run command"));
    text+='<p class="runtime"><a href="'+homeUrl+'#start">'+docText("环境要求","Requirements")+'</a> · <span id="dependencies"></span></p>';
    if (ex.tool) text+=mcpCall(id,ex);
    else text+='<details class="reference"><summary>'+docText("本地参考输出", "Reference output")+"</summary>"+output(id)+"</details><h2>"+docText("运行过程", "How it works")+"</h2><p>"+esc(ex.note)+'</p>';
  }
  if (related.length) text+="<h2>"+docText("代码中的关键字", "Keywords in this example")+'</h2><div class="tagged">'+related.map(wordLink).join("")+'</div>';
  if (word && word.length>4) text+="<h2>"+docText("更多用法", "More examples")+'</h2><div class="tiles">'+word.slice(4).map(topicLink).join("")+'</div>';
  if (["modules","namespace","hello"].includes(id)) {
    text+='<div class="guide">'+link("packages",packageLabel+" ↗");
    if (id==="hello") text+=link("catalog",docText("浏览全部示例 ↗", "Browse all examples ↗"))+
      link("keywords",docText("查阅所有关键字 ↗", "Explore all keywords ↗"));
    text+='</div>';
  }
  text+=pager(word?words:exampleIds,active);
  return [title,text];
}
function setMode(value) {
  nativeMode=value;
  const id=Object.hasOwn(keywords,active) ? keywords[active][0] : active;
  if (!$("#cmd")) return;
  $("#cmd").textContent=command(id,value);
  $("#dependencies").textContent=value?docText("使用 LLVM Clang 和平台构建工具", "Requires LLVM Clang and platform build tools"):docText("只需 Candle SDK", "Only the Candle SDK is required");
  for (const button of main.querySelectorAll("[data-mode]")) button.setAttribute("aria-pressed",String((button.dataset.mode==="native")===value));
}
function toggleMenu(open) {
  sidebar.classList.toggle("opened",open);
  menu.setAttribute("aria-expanded",String(open));
  menu.setAttribute("aria-label",open?docText("关闭文档目录", "Close navigation"):docText("打开文档目录", "Open navigation"));
}
function render() {
  playground.cancel();
  let hash=location.hash.slice(1);
  const auto=hash.startsWith("run/") && exampleIds.includes(hash.slice(4));
  if(auto){
    hash=hash.slice(4);
    history.replaceState(null,"","#"+hash);
  }
  active=words.includes(hash) || exampleIds.includes(hash) || ["keywords","catalog","packages"].includes(hash) ? hash : "hello";
  const [title,html]=active==="packages" ? packageGuide() :
    ["keywords","catalog"].includes(active) ? indices(active) : article();
  updateLanguageLink();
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
      toast(docText("已复制到剪贴板", "Copied to clipboard"));
    } catch {
      if(node instanceof HTMLTextAreaElement){node.focus();node.select();toast(docText("已选中内容，请手动复制", "Text selected. Copy it manually."));return;}
      const range=document.createRange();
      range.selectNodeContents(node);
      const sel=window.getSelection();
      sel.removeAllRanges(); sel.addRange(range);
      toast(docText("已选中内容，请手动复制", "Text selected. Copy it manually."));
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
  if (link && link.hash==="#"+active && link.origin===location.origin &&
      link.pathname===location.pathname && link.search===location.search) {
    e.preventDefault();render();
  } else if(!sidebar.contains(e.target) && !menu.contains(e.target)) toggleMenu(false);
});
window.addEventListener("hashchange",render);
render();

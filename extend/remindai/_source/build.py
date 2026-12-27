"""Generate bilingual static pages and tutorial files. Run with Python 3.10+ from any folder."""
from pathlib import Path
from html import escape
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo
from textwrap import dedent
import json

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://www.robot-shadow.cn/extend/remindai/'
GH = 'https://github.com/PythonnotJava/RemindAI'
RELEASE = GH + '/releases/tag/V2.0.1'
ZIP = GH + '/releases/download/V2.0.1/RemindAI.V2.0.1.zip'
SAMPLE = 'assets/v2/bookshop.zip'
SCREENS = 'assets/v2/'
PROMPT = '读取本周的销售记录，按分类汇总销量和收入。只做分析，先别改动文件。'
EN_PROMPT = 'Read this week’s sales records. Group copies sold and revenue by category. Only analyze the data. Do not change any files.'
SKILL = """---
name: weekly-report
description: 汇总书店每周销售记录，按分类核对销量和收入。用户要求制作销售周报时使用。
---

# 书店周报

1. 读取“销售记录”目录中的本周销售 CSV。只读原始文件。
2. 检查“分类、书名、册数、实收金额”四列。有缺列或非数字金额时，先列出问题行，请用户确认。
3. 按分类汇总册数与实收金额。单册收入等于分类收入除以册数，册数为零时标为“无数据”。
4. 先给总计，再给分类表，最后写明数据来源。除非用户明确要求，不创建或覆盖文件。
"""
def sample():
    sales='分类,书名,册数,实收金额\n文学,潮汐来信,128,5120\n艺术,海岸线,96,4800\n人文,街巷手记,76,3040\n'
    files={'海风书店/销售记录/本周销售.csv':'\ufeff'+sales,'海风书店/销售记录/库存.csv':'\ufeff书名,库存\n潮汐来信,40\n海岸线,25\n街巷手记,38\n',
      '海风书店/README.md':'# 海风书店 · RemindAI V2\n\n虚构的练习数据。导入「海风书店」作为工作区，发送以下任务。\n\n'+PROMPT+'\n\n预期为 300 册，12,960 元。\n\n'+EN_PROMPT+'\n\nExpected total: 300 copies, CNY 12,960. All records are fictional.\n'}
    for fn,entries in [(SAMPLE,files),('assets/v2/weekly-report.zip',{'weekly-report/SKILL.md':SKILL})]:
        with ZipFile(ROOT/fn,'w') as arc:
            for path,value in entries.items():
                z=ZipInfo(path,(2026,12,25,12,0,0))
                arc.writestr(z,value.encode(),compress_type=ZIP_DEFLATED)

def tr(zh,en): return en if EN else zh
def asset(file): return prefix+file
def icon(key,size=19):
    shapes={
      'arrow':'<path d="M4 12h15m-6-6 6 6-6 6"/>',
      'up':'<path d="M6 18 18 6M7 6h11v11"/>',
      'left':'<path d="M20 12H5m6-6-6 6 6 6"/>',
      'download':'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
      'book':'<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14"/>',
      'windows':'<path fill="currentColor" stroke="none" d="m2 4 9-1.3V11H2zm10.6-1.5 9.4-1.4V11h-9.4zM2 12.5h9v8.4l-9-1.3zm10.6 0H22v10l-9.4-1.4z"/>',
      'git':'<path d="M8.5 21.7v-3c-3 .8-4.3-1-4.8-2.4M15.5 21.7v-3.9c0-1.2-.4-1.9-.9-2.3 3.2-.4 6-1.7 6-6.1 0-1.4-.5-2.6-1.4-3.6.1-.6.5-2.1-.2-3.9-1.2-.2-3.4.9-4.3 1.6a14 14 0 0 0-5.4 0C8.4 2.8 6.2 1.7 5 1.9c-.7 1.8-.3 3.3-.2 3.9a5.3 5.3 0 0 0-1.4 3.6c0 4.4 2.8 5.7 6 6.1-.5.4-.9 1.1-.9 2.3v1"/>',
      'gear':'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 1v3m8-3v3M1 8h3m-3 8h3m4 4v3m8-3v3m4-15h3m-3 8h3"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
      'chat':'<path d="M3 6q0-3 3-3h12q3 0 3 3v9q0 3-3 3H9l-6 4z"/><path d="M8 9h8m-8 4h5"/>',
      'branch':'<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M6 8v8m0 0c0-6 12 0 12-8"/>',
      'folder':'<path d="M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zM3 10h18"/>',
      'shine':'<path d="M10 3Q10 13 1 13q9 0 9 9 0-9 9-9-9 0-9-10ZM18 2v6m-3-3h6"/>',
      'search':'<circle cx="10.5" cy="10.5" r="6.7"/><path d="m16 16 5 5"/>',
      'zoom':'<path d="M3 9V3h6M15 3h6v6M3 15v6h6m6 0h6v-6"/>',
      'close':'<path d="m5 5 14 14M19 5 5 19"/>',
      'menu':'<path d="M3 6h18M3 12h18M3 18h18"/>',
      'copy':'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 4q0-1-2-1H5q-2 0-2 2v8q0 2 2 2"/>',
      'check':'<path d="M4 12l5 5 11-11"/>',
      'globe':'<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c6 6 6 13 0 19-6-6-6-13 0-19Z"/>',
      'info':'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.1"/>',
      'terminal':'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m7 9 3 3-3 3m6 0h4"/>',
      'list':'<path d="M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13"/>'}
    return f'<svg class="ico" aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{shapes[key]}</svg>'
def url(page):
    return page if '.html' in page or page.startswith(('http','#','assets/','../')) else page+'.html'
def a(page,label,cls='',extra=''):
    return f'<a href="{url(page)}" class="{cls}" {extra}>{label}</a>'
def button(link,label,ic='arrow',cls='primary',down=False):
    return a(link,(icon(ic)+label if ic in ('windows','download','book') else label+icon(ic)),'btn '+cls,'download' if down else '')
def brand():
    return f'<a class="brand" href="./"><img src="{asset(SCREENS)}remindai.png" width="42" height="42" alt="">RemindAI</a>'
def nav(key):
    pages=[('index#features',tr('功能预览','Features')),('configure',tr('使用手册','Manual')),('skill-dev',tr('技能开发','Skills')),('changelog',tr('版本记录','Releases'))]
    items=''.join(a('index.html#features' if k.startswith('index') else k,v,'on' if key==k else '', 'aria-current="page"' if key==k else '') for k,v in pages)
    langlink=('../' if EN else 'en/')+key+'.html'
    return f'''<header class="header"><div class="wrap bar">{brand()}
<nav id="nav" aria-label="{tr('主导航','Main navigation')}">{items}</nav>
<div class="actions"><a class="lang" href="{langlink}" lang="{tr('en','zh-CN')}">{icon('globe',17)}{tr('EN','中文')}</a>
<a class="github" href="{GH}" aria-label="GitHub">{icon('git',21)}<span>GitHub</span></a>
<button type="button" class="hamb" aria-controls="nav" aria-expanded="false" aria-label="{tr('菜单','Menu')}">{icon('menu',24)}</button></div></div></header>'''
def foot():
    def group(title,links):
        return f'<div><b>{title}</b>'+''.join(a(p,n) for p,n in links)+'</div>'
    return f'''<footer><div class="wrap"><div class="foot-main"><div>{brand()}<p>{tr('开源桌面 AI 智能体','Open-source desktop AI agent')}</p></div>
{group(tr('产品','Product'),[('configure',tr('使用手册','Manual')),('changelog',tr('版本记录','Changelog')),(GH+'/releases',tr('下载中心','Downloads'))])}
{group(tr('深入了解','Explore'),[('ARCHITECTURE',tr('软件架构','Architecture')),('agent-workflow',tr('任务执行流程','Agent workflow')),('skill-dev',tr('编写技能','Build a skill'))])}
{group(tr('社区','Community'),[(GH,'GitHub'),(GH+'/issues',tr('问题反馈','Issues')),('sponsor',tr('支持作者','Support'))])}</div>
<div class="credit"><span>© 2026 {a('https://github.com/PythonnotJava','PythonnotJava')} · MIT License</span><span>{tr('章鱼形象设计','Mascot design')} · Yu</span></div></div></footer>
<dialog id="zoom" aria-label="{tr('截图预览','Screenshot preview')}"><form method="dialog"><button aria-label="{tr('关闭','Close')}">{icon('close',22)}</button></form><div class="zoomview"><img alt=""></div><div class="zoomline"><span></span><button type="button">{tr('查看原图','Original size')}</button></div></dialog>'''
def page(key,title,description,body,kind=''):
    alt=BASE+('' if EN else 'en/')+('' if key=='index' else key+'.html')
    canonical=BASE+('en/' if EN else '')+('' if key=='index' else key+'.html')
    markup=f'''<!doctype html>
<html lang="{tr('zh-CN','en')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)}</title>
<meta name="description" content="{escape(description)}">
<meta name="theme-color" content="#f7f9ff">
<link rel="canonical" href="{canonical}">
<link rel="alternate" hreflang="{tr('en','zh-CN')}" href="{alt}">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(description)}">
<meta property="og:image" content="{BASE}assets/v2/chat.png">
<meta property="og:url" content="{canonical}">
<link rel="icon" href="{asset(SCREENS)}remindai.png" type="image/png">
<link rel="stylesheet" href="{asset('assets/site.css')}">
<script src="{asset('assets/site.js')}" defer></script>
</head>
<body class="{kind}"><a href="#main" class="skip">{tr('跳到正文','Skip to content')}</a>
{nav(key)}
<main id="main">{body}</main>
{foot()}
</body></html>
'''
    (out/(key+'.html')).write_text(markup,encoding='utf8')
def shot(filename,label,eager=False):
    return f'''<button type="button" class="shot" aria-label="{tr('放大','Enlarge')} · {label}"><img src="{asset(SCREENS)}{filename}.png" width="1575" height="1128" loading="{'eager' if eager else 'lazy'}" alt="{label}"><span>{icon('zoom',17)}</span></button>'''
def prompt(txt):
    return f'''<div class="clipboard"><pre><code>{escape(txt)}</code></pre><button class="copy" type="button" aria-label="{tr('复制','Copy')}">{icon('copy',16)}<span>{tr('复制','Copy')}</span></button></div>'''


def home():
    title=tr('RemindAI · 开源桌面 AI 智能体','RemindAI · Open-source desktop AI agent')
    subtitle=tr('选好模型，让 RemindAI 整理文件、编写代码、执行命令。你能查看每一步操作，也能在中途补充要求。','Choose a folder and a model. Let RemindAI organize files, write code and run commands. Follow each step and add instructions as you go.')
    headline=tr('你的文件夹，<br>就是 AI 的<em>工作区</em>。','Your files.<br>Your <em>AI workspace.</em>')
    hero=f'''<div class="hero"><div class="wrap hero-in">
<div class="intro"><a class="release" href="changelog.html"><span>V2.0.1</span> {tr('开源桌面 AI 智能体','Open-source desktop agent')}{icon('arrow',15)}</a>
<h1>{headline}</h1><p>{subtitle}</p>
<div class="cta">{button(ZIP,tr('下载 Windows 版','Download for Windows'),'windows')}{button('configure',tr('使用手册','Read the manual'),'book','outline')}</div>
<div class="meta">{tr('便携版','Portable')} ZIP <i></i> 55.3 MB <i></i> MIT {tr('开源协议','License')}</div></div>
<div class="art" aria-hidden="true"><img class="orbit" src="{asset('assets/orbit.svg')}" alt=""><img class="mascot" src="{asset(SCREENS)}remindai.png" alt="" fetchpriority="high"></div></div>
<svg class="sea" preserveAspectRatio="none" viewBox="0 0 1600 125" aria-hidden="true"><path fill="#e4eaff" d="M0 62Q300 116 750 56T1600 62V125H0Z"/><path fill="#d5ddff" opacity=".8" d="M0 96 Q390 40 818 79T1600 11V125H0Z"/><path fill="white" d="M0 82 C360 18 550 133 961 86S1350 52 1600 86V125H0Z"/></svg></div>'''
    tabs=[
       ('chat','chat',tr('工作区对话','Workspace'),tr('从销售记录到分类报表','Follow a task from start to finish'),tr('展开工具卡片，核对读了哪些文件。结果可以直接复制，也可以导出整段对话。','Expand a tool card to check which files were read. Copy a table or export the conversation.'),'chat'),
       ('branch','branch',tr('对话分支','Branches'),tr('保留来路，换个方向试试','Try a second approach'),tr('用完整历史接着聊，或先生成摘要。原对话留在侧栏，随时可以回去对照。','Start from saved history or a summary. The original chat stays in the sidebar for comparison.'),'branches'),
       ('models','gear',tr('模型管理','Models'),tr('为不同任务选不同模型','Pick a model for each task'),tr('分别保存对话和嵌入模型。写代码、做分析、检索资料，各自选择合适的配置。','Save chat and embedding cards separately. Pick the right settings for coding, analysis and retrieval.'),'models'),
       ('knowledge','book',tr('知识库','Knowledge'),tr('把常用资料放在手边','Keep reference material close'),tr('把手册和项目文档导入知识库，在需要的对话中选用，减少重复上传。','Index manuals and project documents once. Select the collection in the chat where you need it.'),'knowledge'),
       ('skills','shine',tr('技能扩展','Skills'),tr('把重复流程写成技能','Make a workflow reusable'),tr('把周报格式、检查清单写进 SKILL.md，限定在当前工作区使用，或作为全局技能启用。','Save reporting rules and checklists in SKILL.md. Use a folder-specific skill or enable it globally.'),'skills')]
    tiles,panels=[],[]
    for i,(id,ic,name,head,text,anchor) in enumerate(tabs):
        tiles.append(f'<button role="tab" id="tab-{id}" aria-selected="{str(i==0).lower()}" aria-controls="show-{id}" tabindex="{0 if i==0 else -1}">{icon(ic)}{name}</button>')
        panels.append(f'''<div role="tabpanel" aria-labelledby="tab-{id}" id="show-{id}" {'' if i==0 else 'hidden'}>
<div class="screen">{shot(id,name+tr(' · 示例数据',' · Sample data'),i==0)}</div>
<div class="caption"><h3>{head}</h3><p>{text}</p>{a('configure.html#'+anchor,tr('查看操作步骤','See instructions')+icon('arrow',16),'link')}</div></div>''')
    feature=f'''<section class="wrap features" id="features">
<div class="section-head"><h2>{tr('看看 RemindAI 怎么用','Inside RemindAI')}</h2><div role="tablist" aria-label="{tr('界面预览','Interface preview')}">{''.join(tiles)}</div></div>
{''.join(panels)}
<p class="fine">{tr('截自 RemindAI V2.0.1 界面，使用虚构的书店数据。点击图片可放大。','Captured from the V2.0.1 interface with fictional bookstore data. Select an image to enlarge.')}</p></section>'''
    start=f'''<section class="practice" id="start"><div class="wrap practice-in"><div>
<span class="overline">{tr('动手练习','WALKTHROUGH')}</span><h2>{tr('用一张销售表，<br>跑通第一个任务。','Your first task,<br>with one CSV.')}</h2>
<p>{tr('下载「海风书店」示例，解压并导入工作区。你可以用同一份数据，复现上面的对话。','Unzip our sample bookstore and import the folder. Use the same data as in the screenshots.')}</p>
{button(asset(SAMPLE),tr('下载示例文件','Get sample files'),'download','primary',True)}
{a('configure.html#install',tr('从安装开始','Start with installation')+icon('arrow',16),'link')}</div>
<div class="example"><div class="example-title">{icon('folder')}<b>海风书店</b><span>/</span> 销售记录 <span>/</span> 本周销售.csv</div>
<div class="cells"><table><thead><tr><th>{tr('分类','Category')}</th><th>{tr('书名','Book')}</th><th>{tr('册数','Copies')}</th><th>{tr('实收金额','Revenue')}</th></tr></thead><tbody>
<tr><td>{tr('文学','Fiction')}</td><td>潮汐来信</td><td>128</td><td>¥5,120</td></tr><tr><td>{tr('艺术','Art')}</td><td>海岸线</td><td>96</td><td>¥4,800</td></tr><tr><td>{tr('人文','Humanities')}</td><td>街巷手记</td><td>76</td><td>¥3,040</td></tr>
</tbody></table></div>{prompt(tr(PROMPT,EN_PROMPT))}</div></div></section>'''
    faq=[
      (tr('需要自己准备模型吗？','Do I need my own model?'),tr('需要。RemindAI 提供桌面界面和工具。请准备可访问的模型服务、模型 ID 和所需的 API Key。模型调用费用由服务商决定。','Yes. RemindAI provides the interface and tools. Bring a model endpoint, its ID and any required API key. Your provider determines usage charges.')),
      (tr('第一次使用，怎样控制文件修改？','Can I review changes first?'),tr('在「设置 → 权限」选手动模式，用示例目录练习。审批时检查文件路径和命令。云端模型会收到对话和相关工具结果，请先移除敏感内容。','Start in Manual mode under Settings → Permissions and use the sample folder. Check commands and paths before approving. Remove sensitive material before sending chat or tool results to a cloud model.')),
      (tr('可以沿用 V1 的数据吗？','Can I reuse V1 data?'),tr('V2 不兼容 V1 的配置与对话记录。先用旧版保留需要的资料，再将新版解压到一个新目录。','V2 cannot load V1 settings or history. Save anything you need using V1 and extract V2 to a different folder.')),
      (tr('支持哪些系统？','Which systems are supported?'),tr('当前发布的是 Windows 便携版。其他平台需要根据项目依赖自行编译和验证。','The distributed build targets Windows. Other platforms require building from source and testing the dependencies.'))]
    faqs='<section class="wrap faq" id="faq"><div><h2>'+tr('常见问题','Common questions')+'</h2>'+a('configure.html#faq',tr('更多排查方法','Troubleshooting')+icon('arrow',16),'link')+'</div><div>'+''.join(f'<details><summary>{q}</summary><p>{r}</p></details>' for q,r in faq)+'</div></section>'
    page('index',title,subtitle,hero+feature+start+faqs,'home')


def p(zh,en):return '<p>'+tr(zh,en)+'</p>'
def h(zh,en):return '<h3>'+tr(zh,en)+'</h3>'
def ol(*pairs):return '<ol>'+''.join('<li>'+tr(z,e)+'</li>' for z,e in pairs)+'</ol>'
def note(z,e):return '<aside class="tip">'+icon('info')+'<p>'+tr(z,e)+'</p></aside>'
def figure(key,zh,en):
    label=tr(zh,en)
    return f'<figure>{shot(key,label)}<figcaption>{label}</figcaption></figure>'
def section(id,zh,en,*parts):return (id,tr(zh,en),'\n'.join(parts))
def guide(key,title,desc,rows,top='',kind='manual'):
    short=key=='configure'
    items,blocks=[],[]
    for i,(id,name,body) in enumerate(rows,1):
        items.append(f'<a href="#{id}"><span>{i:02}</span>{name}</a>')
        blocks.append(f'''<section class="chapter" id="{id}">
<div class="print-head">RemindAI · V2.0.1 <span>{title} / {i:02}</span></div>
<h2><a href="#{id}"><span>{i:02}</span>{name}</a></h2>
{body}
</section>''')
    issue=a(GH+'/issues',tr('反馈问题','Report an issue')+icon('up',15),'link')
    search=f'''<label class="find">{icon('search',17)}<input type="search" autocomplete="off" placeholder="{tr('搜索手册','Search manual')}" aria-label="{tr('搜索手册','Search manual')}"><kbd>/</kbd></label><p class="count" aria-live="polite" hidden></p>''' if short else ''
    pdf=button(asset('assets/v2/RemindAI-'+tr('zh','en')+'.pdf'),tr('下载 PDF','Download PDF'),'download','outline',True) if short else ''
    content=f'''<div class="wrap docs"><div class="toc">
<button class="sections" type="button" aria-expanded="false" aria-controls="tocbody">{icon('list')}{tr('本页目录','On this page')}<span>⌄</span></button>
<div id="tocbody">{search}<div class="toclist">{''.join(items)}</div>{issue}</div></div>
<article><div class="doc-intro"><div class="bread"><a href="./">RemindAI</a>　/　V2.0.1</div><div class="doc-title"><h1>{title}</h1>{pdf}</div><p>{desc}</p>{top}</div>
<div class="empty" hidden>{tr('没有匹配的章节。请换个关键词，或清空搜索框。','No results. Try a shorter phrase or clear the search box.')}</div>
{''.join(blocks)}
<div class="doc-end">{a('index',icon('left',16)+tr('回到首页','Home'),'link')}{a('#main',tr('回到顶部','Back to top')+' ↑','link')}</div>
</article></div>'''
    page(key,title+' · RemindAI V2',desc,content,kind)

def manual():
    samplebtn=button(asset(SAMPLE),tr('下载书店示例','Download sample'),'download','outline',True)
    rows=[
    section('install','安装与首次启动','Install and launch',
        p('准备 Windows 电脑和模型服务。下文截图取自 V2.0.1 前端，书店数据和对话均为示例。','You need Windows and access to a model provider. Screenshots show the V2.0.1 interface in Chinese with fictional bookstore data.'),
        '<div class="row">'+button(ZIP,tr('下载 Windows 版','Windows ZIP'),'windows')+samplebtn+'</div>',
        ol(('完整解压 <code>RemindAI.V2.0.1.zip</code>，让 <code>RemindAI.exe</code> 和 <code>resources</code> 文件夹保留在一起。不要在压缩包里直接运行。','Extract the entire ZIP before running it. Keep <code>RemindAI.exe</code> next to the <code>resources</code> folder.'),
           ('双击 <code>RemindAI.exe</code>，打开左侧「设置 → 权限」，先选「手动模式」。','Run <code>RemindAI.exe</code>. Open Settings → Permissions and choose Manual mode for this exercise.'),
           ('把示例包解压到自己的练习目录。后面要导入的是包含「销售记录」的「海风书店」文件夹。','Extract the sample separately. In a later step you will import the <code>海风书店</code> folder containing <code>销售记录</code>.')),
        note('V2 无法读取 V1 配置和对话。升级前请用旧版保存所需内容，把 V2 放到新目录。','V1 settings and history are incompatible. Save your old work in V1 and install V2 in a new folder.'),
        figure('settings','设置 → 权限。初次练习建议选择手动模式。','Settings → Permissions. Select Manual for your first task.')),
    section('models','添加第一张模型卡','Connect a chat model',
        ol(('打开「模型 → 添加模型卡」，给它起一个容易辨认的名字，例如「日常助手」。','Open Models → Add model card. Choose a recognizable name such as “Daily assistant”.'),
           ('按服务商文档选择 OpenAI、Anthropic 或 Gemini 协议，填写对应的 <b>Base URL</b> 和 <b>API Key</b>。','Choose OpenAI, Anthropic or Gemini as documented by your provider. Enter its Base URL and API key.'),
           ('点「获取模型列表」后选择模型。服务商没有列表接口时，可手填模型 ID。用途选「对话」，需要文件工具时请选择支持工具调用的模型。','Fetch the list or enter the exact model ID manually. Choose Chat and a model that supports tool calling.'),
           ('根据实际模型填写上下文窗口和最大输出。只有模型支持图片时才勾选视觉。点击「测试连接」，通过后保存。','Set the context and output limits to match the model. Enable vision only if it accepts images. Test the connection and save.')),
        figure('model-card','编辑模型卡。示例未填写密钥，窗口和输出上限请以服务商为准。','Model editor. The key is blank in this example. Check your provider’s limits.'),
        note('测试连接只验证短请求。正式任务还会带入历史、工具和文件内容，长请求可能超限。模型调用和索引费用由服务商决定。','A short connection test can pass even if a longer request exceeds the context limit. Check provider pricing for generation and indexing.')),
    section('chat','导入工作区，核对第一份结果','Run the sample task',
        ol(('在「对话」页点工作区旁的文件夹加号「导入工作区目录」，选择解压好的「海风书店」。','Open Chat, choose Import workspace folder and select the extracted <code>海风书店</code> directory.'),
           ('点工作区名称旁的「新建对话」，在顶栏选择刚保存的对话模型。将下面这句话复制到输入框，点击「发送」。','Create a new chat next to the workspace name. Select the saved card in the top bar, copy this prompt and send it.')),
        prompt(tr(PROMPT,EN_PROMPT)),
        figure('chat','展开 fs_list 或 fs_read 工具卡，查看访问的路径和读取结果。','Expand fs_list or fs_read to inspect the paths and results.'),
        p('核对结果应为 <b>300 册，实收 12,960 元</b>。文学 128 册、艺术 96 册、人文 76 册。若数字不对，请让模型列出参与计算的文件及列名，确认没有把库存算进销量。','Expect <b>300 copies and CNY 12,960</b>. The category totals are 128, 96 and 76. If they differ, check which columns were used and whether inventory was counted as sales.')),
    section('toolshell','查看执行过程与审批','Review actions and approvals',
        h('什么情况下需要确认？','When will I be asked?'),
        p('默认的「完全模式」允许直接写入、删除和执行命令。「手动模式」会在需要授权时显示工具与参数。点对话顶栏的权限按钮可以切换模式。','Full mode is the default and permits writes, deletion and command execution. Manual mode prompts for actions requiring approval. Use the permission control in the conversation toolbar to switch modes.'),
        ol(('先展开工具卡，核对实际路径、参数和命令。看不懂的操作先拒绝，请它解释影响或给出修改预览。','Inspect paths, arguments and commands. Decline anything unclear and ask for a preview or an explanation.'),
           ('优先只批准本次。选择「始终允许」前，确认你愿意让同类工具在后续任务中免确认执行。','Prefer one-time approvals. Use Always allow only if you accept future invocations of that tool without another prompt.'),
           ('任务中途有新要求，输入补充内容并点「插入发送」。当前步骤会先执行完，补充内容会在后续请求中生效。','For new requirements during a run, type a message and choose Insert. It will be considered after the current step.')),
        prompt(tr('补充要求：请列出每一类的单册收入，保留两位小数。','Also show revenue per copy for each category, rounded to two decimal places.')),
        h('并行工作时','Parallel chats'),
        p('不同对话分别维护历史。同一目录中的对话仍会读写同一批文件，也可能检索到相同的工作区记忆。让并行任务写到不同目录，或明确分配文件。','Chats keep separate histories. Chats in a shared workspace still access the same files and may retrieve the same memories. Assign different paths to concurrent writers.'),
        note('手动模式不能阻止所有读取。云端模型会收到相关对话和工具结果。请用不含密钥、个人信息和机密文件的目录练习。','Manual approvals do not block every read. Relevant messages and tool results can reach a remote model. Practice with a folder that contains no secrets or personal data.')),
    section('branches','新建对话与另起分支','Start a chat or branch',
        p('想从零开始，选「新建对话」。想沿用当前分析结果，点击对话右上角的「另起分支」。等正在运行的任务结束后分支，才能带上已完成的输出。','Use New chat to start fresh. To reuse previous results, wait for the task to finish and select Start a branch in the conversation toolbar.'),
        figure('branch','对话右上角 → 另起分支。未保存的输出不会自动补进已经建立的分支。','Start a branch. Later output will not be added to an existing snapshot.'),
        h('两种继承方式','Choose what to carry forward'),
        p('<b>继承完整历史</b>保留分支时已保存的消息与工具结果。创建时无需请求模型，后续发送仍有上下文窗口限制。','<b>Keep full history</b> retains saved messages and tool results. Creating it does not call the model. Later requests still have context limits.'),
        p('<b>压缩分支</b>会请求模型总结历史，适合换个角度接着做。摘要可能漏掉数字或原文，使用前请复核。','<b>Summarize first</b> calls the model to condense the history. Check the original for numbers and exact wording.'),
        note('分支不能单独删除，删除原对话会连同分支一起删除。分支也不会复制磁盘上的文件。','Branches cannot be deleted separately. Removing the original chat removes its branches. Branching does not duplicate files on disk.')),
    section('memory','管理长期记忆','Manage memory',
        p('长期记忆适合保存跨对话都适用的偏好，例如周报格式。先在「对话」中切到目标工作区，再打开「记忆」，检查标题旁的工作区名称。','Use memory for preferences that apply across chats. Switch to the workspace in Chat, open Memory and check the workspace name.'),
        ol(('点击「添加」，写入一条可单独理解的规则。','Add a self-contained preference.'),
           ('在对话输入区查看「自动召回记忆」和「自动存储长期记忆」的状态。前者查找旧记忆，后者允许 Agent 判断哪些内容值得记住。','Check the composer controls for auto-recall and auto-store. The former retrieves saved notes. The latter lets the agent decide what to retain.'),
           ('新建同一工作区的对话，请它按偏好写一段周报。规则过时后到「记忆」页移除。','Open a new chat in the same workspace and request a weekly report. Remove old preferences from Memory.')),
        figure('memory','记忆按工作区隔离，清空前请核对工作区。','Memories are scoped to the workspace. Check it before clearing any entries.'),
        note('不要把 API Key 或密码写进长期记忆。需要精确引用的资料请使用知识库，并和原文件对照。','Keep passwords and keys out of memory. Put reference documents in a knowledge base and verify quotes against the originals.')),
    section('knowledge','导入知识库和检索资料','Build a knowledge base',
        ol(('在「模型」页添加一张用途为「嵌入」的卡，填写支持向量化的模型和接口。多张卡时，在设置里指定「向量化模型」。','Add an Embedding card with a compatible endpoint. If you have several, choose the embedding model in Settings.'),
           ('进入「知识库 → 新建知识库」，创建并打开资料库。用「导入文件」或「导入目录」添加文档。首次练习可以选示例中的 README.md。','Create and open a knowledge base. Import a file or folder. Start with README.md from the sample.'),
           ('等索引完成后，在对话输入区的书本按钮选择该库。提问时要求同时列出依据和来源文件。','After indexing, use the book icon in the composer to select the collection. Ask for supporting passages and filenames.')),
        figure('knowledge','知识库列表会显示文档数、嵌入模型和向量维度。','The library lists the document count, embedding model and dimensions.'),
        note('若 PDF 或 Office 文件导入失败，先用纯文本验证流程，再检查文档提取依赖。云端嵌入服务需要接收待索引文本。','For PDF or Office import errors, try plain text first and check extraction dependencies. Cloud embedding services receive the text being indexed.')),


    section('skills','启用和编写技能','Use skills',
        p('技能适合保存可重复的做法，例如销售周报的计算步骤。知识库提供要查的资料，技能告诉 Agent 如何处理这些资料。','A skill describes a reusable procedure. A knowledge base supplies reference material. You can use the two together.'),
        ol(('点击「技能」，查看内置技能。开启后可在不同工作区使用。自行导入的全局技能需要单独启用。','Review built-in skills under Skills. Enabled global skills can be used across workspaces. Enable imported global skills separately.'),
           ('只想让书店使用时，把技能目录放入工作区的 <code>.toolshell/skills/</code>，确保目录内有 <code>SKILL.md</code>。','For the bookstore only, place the skill folder under <code>.toolshell/skills/</code> in that workspace. It must contain <code>SKILL.md</code>.'),
           ('在对话输入区查看技能列表，明确点名要使用的技能，再核对输出。','Check the skill list in the composer and ask for the skill by name. Verify the result.')),
        figure('skills','技能分为内置、用户全局和工作区三个来源。','Built-in, user-global and workspace skills.'),
        a('skill-dev',tr('下载并试用 weekly-report 技能','Try the weekly-report example')+icon('arrow',16),'link')),
    section('mcp','连接 MCP 服务','Connect MCP tools',
        p('MCP 可以把已有程序提供的工具交给 Agent 调用。先确认服务器来源和授权范围，再进入「MCP → 添加服务器」。','MCP makes external tools available to the agent. Verify the server and its permissions, then open MCP → Add server.'),
        ol(('本机程序选 <b>stdio</b>。按服务说明分别填写可执行程序、启动参数和需要的环境变量。','For local programs choose stdio. Enter the executable, its arguments and the required environment variables separately.'),
           ('远程服务按提供方要求选择 HTTP 或 SSE，输入完整的服务端点和必要的认证头。','For remote services select HTTP or SSE as instructed, then enter the endpoint and required headers.'),
           ('保存并点「连接」。查看返回的工具列表，先试一个只读操作。失败时核对端点、命令路径、运行环境和日志。','Save and connect. Check the returned tools, then try a read-only operation. For errors check the endpoint, executable path, runtime and logs.')),
        figure('mcp','MCP 服务器卡片。示例中的本地程序仅用于展示字段。','MCP server card. The displayed program path is illustrative.'),
        note('已连接的 MCP 服务可供不同工作区使用。移除不再需要的连接，避免把认证信息写进提示词。','A connected MCP server can be used across workspaces. Disconnect unused services and keep credentials out of prompts.')),
    section('server','配置对外 API 服务','Serve another client',
        p('仅在需要其他应用调用 RemindAI 时开启「服务 → 对外 API 服务」。连接模型本身不需要启动这个服务。','Start the external API service only when another application needs to call RemindAI. It is optional for regular chat.'),
        ol(('保留本机监听，关闭「绑定全部网卡」。设置访问令牌，选定需要的协议与上游模型或 Agent 模式。','Use loopback only. Keep Bind all interfaces off. Set an access token, select protocols and configure an upstream model or agent mode.'),
           ('点击「启动」并确认状态。按页面实际端口配置其他客户端。默认端口为 1228。','Start the service and confirm its status. Use the displayed port in your client. The default is 1228.'),
           ('OpenAI 兼容客户端的 Base URL 可填 <code>http://127.0.0.1:1228/v1</code>。令牌使用此服务的访问令牌。测试后可停止服务。','For OpenAI-compatible clients use <code>http://127.0.0.1:1228/v1</code> as the base URL and the service token as the key. Stop the service after testing.')),
        figure('server','对外 API 服务页。截图中的服务处于停止状态。','The external API page shows a stopped service.'),
        note('手动模式下，无人值守通道默认拒绝需要审批的工具。不要为排查连接问题而开启自动批准或全网卡监听。','In Manual mode, unattended channels deny actions requiring approval by default. Keep automatic approval and network-wide binding off when troubleshooting.')),
    section('pet','图片、桌面伙伴与通知','Images and desktop companion',
        h('看图与画图','Vision and image generation'),
        p('需要模型读懂图片时，选择支持视觉的对话模型，并在模型卡勾选「支持图片输入（视觉）」。需要生成图片时，在「模型」页下方单独配置画图模型，再从输入区的画图按钮选择。','To analyze images, use a vision-capable chat model and enable image input on its card. For generation, configure an image model at the bottom of Models and select it from the composer.'),
        h('桌面伙伴','Desktop companion'),
        p('在「宠物」中开启浮动宠物，选择形象和对话模型。自定义 Live2D 形象放到数据目录下的 <code>live2d/</code> 子文件夹，确认包含 <code>*.model3.json</code> 后刷新。','Enable the floating companion in Pet and choose a model. Place each Live2D folder containing a <code>*.model3.json</code> file under <code>live2d/</code> in the data directory, then refresh.'),
        figure('pet','宠物页面可配置形象、对话模型和语音。','The companion page contains appearance, chat and voice preferences.'),
        p('需要在切换到其他程序后收到提醒，可在「设置」打开「后台任务完成通知」。窗口失去焦点且任务正常完成时，应用会发出系统通知。','Enable background task notifications in Settings to receive a system alert when a task completes successfully while the app is unfocused.')),
    section('export','导出、备份与恢复','Export, back up and restore',
        h('分享一段结果','Share an answer'),
        p('点对话顶栏的「导出这个对话」选择格式，或点「导出长截图（PNG）」。发送给他人之前，用「全部折叠」或「全部展开」检查内容，移除隐私信息。','Use Export this chat or the long PNG screenshot control in the toolbar. Check the contents with Collapse all and Expand all. Remove private information before sharing.'),
        h('备份整个工作区的对话','Back up workspace chats'),
        ol(('点工作区名称旁的「备份该工作区的全部对话」。在工作区根目录找到 <code>RemindAI-*.json</code>。','Select Back up all chats beside the workspace name. Locate <code>RemindAI-*.json</code> in the workspace root.'),
           ('把 JSON 另存到安全位置。对话备份不包含整个项目文件夹，项目文件请另行备份。若使用版本控制，避免提交含私人对话的 JSON。','Store a copy securely and back up project files separately. Keep private backups out of version control.'),
           ('恢复时将备份放到目标工作区根目录，点「从备份恢复对话」并选中该文件。核对对话标题和消息。','To restore, place the file at the destination workspace root, choose Restore chats from backup and verify the conversations.')),
        h('更改数据位置','Move application data'),
        p('Windows 默认数据目录为 <code>%APPDATA%\\com.remindai.v2\\</code>。先备份，再通过「设置 → 数据 → 更改位置」迁移。请等迁移完成后再退出。','Windows uses <code>%APPDATA%\\com.remindai.v2\\</code> by default. Back up first. Use Settings → Data to move it and wait for migration to finish before closing the app.'),
        note('对话导出适合阅读，工作区 JSON 用于恢复。请在删除原工作区之前验证备份。','Use exports for reading and JSON backups for recovery. Verify the backup before removing the original workspace.')),
    section('faq','连接、上下文与常见问题','Troubleshooting',
        h('测试返回 200，长对话却失败','The connection passes but a long chat fails'),
        p('打开「日志」，按时间查找失败请求。若服务商明确报告 <code>maximum context length exceeded</code>，先校准模型卡的上下文与输出上限，减少附件，尝试压缩分支。完整历史分支仍可能触及同一上限。','Match the failure time in Logs. For a provider error saying <code>maximum context length exceeded</code>, verify context and output limits, reduce attachments or use a summarized branch. A full branch can hit the same limit.'),
        h('网络中断、524 或响应读到一半','Network errors, 524 or an interrupted stream'),
        p('单看 524 无法确定根因。核对服务商的请求记录和日志。恢复网络后，先看最后一张工具卡和文件实际状态，确认没有重复写入风险，再点「继续」。','A 524 alone does not identify the cause. Compare provider logs. Check the last tool result and the actual files before resuming so that side effects are not duplicated.'),
        h('模型列表为空或出现 401','The list is empty or returns 401'),
        p('检查协议、Base URL 和密钥权限。若服务商不提供模型列表，可以手填模型 ID。不要在错误截图中保留密钥。','Check the protocol, base URL and key permissions. Enter the model ID manually if listing is unavailable. Hide credentials before sharing screenshots.'),
        h('缓存命中率为什么是零？','Why are there no cache hits?'),
        p('对照「日志」和服务商的用量记录。明确返回命中数为 0，与响应中未提供缓存统计要分开判断。缺少统计时无法用这次响应确认命中率。','Compare Logs with the provider’s usage records. A reported zero and omitted cache statistics have different meanings. Missing data cannot establish a hit rate.'),
        h('找不到命令，或导出失败','A command or an export fails'),
        p('用设置里的工具链检测检查本机依赖，核对可执行文件路径。先尝试 Markdown 导出。仍有问题时，提交版本号、复现步骤与脱敏日志。','Check dependencies and executable paths with the toolchain check in Settings. Try Markdown first. If the issue persists, report your version, reproduction steps and redacted logs.'),
        a(GH+'/issues',tr('打开 GitHub Issues','Open GitHub Issues')+icon('up',16),'link'))]
    guide('configure',tr('使用手册','User manual'),tr('从解压到第一次对话，再到知识库、技能和备份。按顺序练习，或直接搜索遇到的问题。','Start with a sample task, then explore memory, tools and backups. Follow the chapters in order or search for a topic.'),rows)


def extras():
    t=tr
    guide('skill-dev',t('编写第一个技能','Build your first skill'),t('把书店周报写成一份可重复使用的 SKILL.md。示例只读取 CSV，在对话中给出汇总。','Turn a weekly bookstore report into a reusable SKILL.md file. This example reads a CSV and reports in chat.'),[
        section('overview','准备两个示例包','Prepare the example files',
          p('先用书店示例完成一次对话，再给这个工作区加上周报技能。你可以随时打开 SKILL.md 查看全部规则。','Run the sample once in chat before adding the reporting skill. You can inspect every rule in SKILL.md.'),
          '<div class="row">'+button(asset(SAMPLE),t('书店工作区','Bookstore'),'download','outline',True)+button(asset(SCREENS+'weekly-report.zip'),t('下载周报技能','Reporting skill'),'download','primary',True)+'</div>'),
        section('anatomy','放到正确的目录','Choose the scope',
          p('仅为一家书店使用时，把技能包解压到下方位置。留意开头的点，确保没有多套一层同名目录。','For folder-only use, extract the package into this layout. Keep the leading dot and avoid nesting two folders with the same name.'),
          prompt('海风书店/\n├─ 销售记录/\n│  ├─ 本周销售.csv\n│  └─ 库存.csv\n└─ .toolshell/\n   └─ skills/\n      └─ weekly-report/\n         └─ SKILL.md'),
          p('跨项目使用时，可以在「技能」页面导入 ZIP 作为全局技能，再手动启用。避免在同一工作区重复添加同名技能。','For use across projects, import the ZIP under Skills and enable it globally. Avoid adding duplicate names in one workspace.')),
        section('skillmd','阅读并修改 SKILL.md','Edit SKILL.md',
          p('文件从 YAML 头部开始。<code>name</code> 作为技能标识，<code>description</code> 说明什么时候应该使用。正文写具体输入、步骤、异常处理和输出格式。','Start with YAML front matter. Name the skill and explain its trigger in the description. The body describes inputs, steps, error handling and the expected response. The working example below uses Chinese column names.'),
          prompt(SKILL.strip()),
          note('不要把密钥直接写在技能里。导入第三方技能前检查正文和附带脚本，确认访问范围。','Keep credentials out of the file. Read third-party instructions and scripts before enabling a skill.')),
        section('tutorial','验证技能','Check the result',
          p('回到工作区，查看输入区技能列表，确认出现 weekly-report。如果刚复制文件后还没出现，重新打开应用并检查目录层级。','Check the skill list in the conversation. If weekly-report is missing after copying, reopen the app and check the directory structure.'),
          prompt(t('请用 weekly-report 制作本周销售周报，列出总计、分类明细与文件来源。','Use weekly-report to summarize this week’s sales. Include totals, categories and the source file.')),
          p('预期结果为 300 册、12,960 元。把副本中一行的册数改成文字，再运行一次。正确的处理方式是指出异常行并请你确认。','Expect 300 copies and CNY 12,960. On a copy of the file, replace a quantity with text. The skill should flag that row and ask for clarification.'),
          a('configure.html#mcp',t('还需要连接外部工具？了解 MCP','Connect external tools with MCP')+icon('arrow',16),'link'))],kind='reference')
    guide('ARCHITECTURE',t('软件架构','Architecture'),t('从桌面到模型服务，了解一条请求经过哪些组件，哪些数据会离开电脑。','Trace a request through the desktop client and understand what may leave your machine.'),[
        section('overview','桌面应用的三层结构','Inside the desktop app',
          flow([('chat','React · TypeScript',t('工作区、模型卡、消息界面','Workspaces, model cards, messages')),('branch','Agent',t('组织上下文、判断工具结果、继续请求','Context, tool results, next requests')),('terminal','Rust · Tauri 2',t('文件、进程、存储、网络、MCP','Files, processes, storage, network, MCP'))]),
          p('界面收集输入并展示流式响应。Agent 组织模型请求、处理工具调用和审批。桌面后端负责与操作系统交互。','The UI handles user input and streaming updates. The agent builds requests and routes tool calls and approval decisions. The desktop backend interacts with the operating system.')),
        section('context','会话与文件的边界','Chat and file boundaries',
          p('工作区对应磁盘目录。每个对话拥有自己的消息记录，工作区记忆则可被同目录的其他对话检索。模型卡决定调用哪个接口和模型。','A workspace points to a folder. Each chat has its own history, while other chats in the workspace can retrieve shared memories. The active model card selects the endpoint.'),
          p('建立分支时保留当时的上下文来源。文件仍是磁盘上的同一份，运行中的任务可能继续修改它。对同一项目并行改代码时，可以为不同任务提供单独的工作副本。','A branch captures the conversation context at that point. Files on disk are still shared. Give concurrent changes separate working copies when needed.')),
        section('storage','数据保存与传输','Storage and transmission',
          p('本机保存设置与会话。长期记忆支持关键词检索，向量化模型用于语义检索。便携包随附 Qdrant、ripgrep 和 RTK。','The desktop stores settings and chats. Memory supports keyword retrieval and embedding-based search. The Windows package includes Qdrant, ripgrep and RTK.'),
          note('模型服务可能收到提示词、工具结果和附件。向量化、搜索、语音、图像以及远程 MCP 会根据配置把相应内容发给所选服务。处理敏感资料前先确认服务范围。','Providers can receive prompts, tool results and attachments. Embeddings, search, voice, images and remote MCP can also involve external services. Check your configuration before using private files.')),
        section('links','继续阅读','Continue reading',a('agent-workflow',t('跟踪一次任务执行','Trace one task')+icon('arrow'),'link'),a(GH,t('查看项目源码','View the source')+icon('up'),'link'))],kind='reference')
    guide('agent-workflow',t('一次任务如何完成','How a task runs'),t('以书店周报为例，跟踪一次工具调用，并了解在哪一步可以介入。','Trace a weekly report from your prompt to the final table and see where you can intervene.'),[
        section('start','从任务到工具调用','From prompt to tool call',
            prompt(t(PROMPT,EN_PROMPT)),
            flow([('chat',t('组织请求','Prepare'),t('对话、技能、可用工具','Chat, skills, tools')),('folder',t('读取目录','Inspect'),t('列出文件并定位 CSV','Locate the CSV')),('terminal',t('返回结果','Return'),t('把工具结果交给模型','Supply tool results')),('check',t('核对汇总','Verify'),t('300 册 · ¥12,960','300 copies · ¥12,960'))]),
            p('模型决定是否请求工具。需要授权时，执行会停在审批处。工具结果回到当前对话后，模型可以继续读取资料，或直接给出回答。','The model chooses whether to request a tool. Required approvals pause execution. A result returns to the chat so the model can request more data or answer.')),
        section('review','在执行中改变方向','Steer a running task',
            p('点开工具卡片查看参数与返回值。发现统计口径不对时，用「插入发送」补充要求。若命令可能改错文件，请先停止并检查当前目录。','Open a card for its arguments and results. Use Insert to refine the brief. Stop and inspect the directory if an operation could modify the wrong files.'),
            figure('chat','示例展示列目录与读文件两次调用。','The example lists the directory and reads the sales file.')),
        section('recover','中断后如何接着做','Resume safely',
            p('对照日志、最后一个工具结果和磁盘文件。写文件的调用即使没有返回，也可能已经生效。确认状态后，把检查结果作为新的要求，或选择「继续」。','Compare the logs and the last tool result with the files on disk. A write can take effect even if no reply arrives. Verify the state before choosing Continue.'),
            a('configure.html#faq',t('排查网络和上下文问题','Diagnose network and context errors')+icon('arrow'),'link'))],kind='reference')
    old=[('1.0.5','2026-07-29'),('1.0.4','2026-07-13'),('1.0.3','2026-06-26'),('1.0.2','2026-06-21'),('1.0.1','2026-06-16')]
    guide('changelog',t('版本记录','Release notes'),t('按版本查阅功能变化，下载对应的 Windows 构建。','Browse published versions and find the matching Windows packages.'),[
        section('v201','V2.0.1 · 2026 年 12 月 25 日','V2.0.1 · December 25, 2026',
            p('长对话可以折叠单轮或全部内容，也能从已保存的历史另起分支。更新了任务结束提示、时间记录和日志计时。无人值守模式可以在达到单轮预算后自动继续。','Collapse one turn or the full history. Branch a saved conversation, review improved completion notices and timings, and continue automatically at a turn budget boundary in unattended mode.'),
            '<div class="row">'+button(ZIP,t('下载 Windows 版','Windows ZIP'),'windows')+a(RELEASE,t('发布详情','Release details')+icon('up',16),'link')+'</div>',
            figure('branch','V2.0.1 新增对话分支。','Conversation branching in V2.0.1.')),
        section('v200','V2.0.0 · 2026 年 12 月 17 日','V2.0.0 · December 17, 2026',
            p('桌面端改用 Rust 和 Tauri 2，重新组织工具执行和界面。首次从 V1 升级请重新配置模型。','The desktop app moved to Rust and Tauri 2 with a revised interface and tool execution. Set up your model again when moving from V1.'),
            note('V1 的配置与对话记录无法直接在 V2 中打开。','V1 settings and conversations cannot be opened directly in V2.'),
            a(GH+'/releases/tag/V2.0.0',t('查看 V2.0.0','View V2.0.0')+icon('up',16),'link')),
        section('legacy','V1 历史版本','V1 archive',
            '<div class="older">'+''.join(a(GH+'/releases/tag/V'+v,'V'+v+'<span>'+d+'</span>'+icon('up',16)) for v,d in old)+'</div>',
            a('https://github.com/PythonnotJava/PythonnotJava.github.io/blob/4c8a2d58d2b3b637181bf0052adfaf9cadd689ce/extend/remindai/changelog.html',t('旧版网页存档（源码）','Previous release page source')+icon('up',16),'link'))],kind='reference')
    qr='https://raw.githubusercontent.com/PythonnotJava/RemindAI/main/snapshots/sponsor/'
    name=t('支持 RemindAI','Support RemindAI')
    desc=t('欢迎提交问题、分享用法，或自愿赞助项目维护。','Report an issue, share your workflow or support maintenance with a voluntary contribution.')
    page('sponsor',name,desc,f'''<section class="wrap support"><h1>{name}</h1><p>{desc}</p>
<div class="payments">{''.join(f'<figure><img src="{qr}{pic}.jpg" alt="{label}" referrerpolicy="no-referrer"><figcaption>{label}</figcaption></figure>' for pic,label in [('wechat',t('微信赞赏','WeChat')),('alipay',t('支付宝','Alipay'))])}</div>
<p>{t('赞助完全自愿，付款前请核对收款人。','Contributions are optional. Check the recipient before paying.')}</p>{button(GH+'/issues',t('在 GitHub 反馈问题','Report an issue'),'up','outline')}</section>''')
def flow(items):
    return '<div class="flow">'+''.join(f'<div>{icon(ic,23)}<b>{name}</b><p>{body}</p></div>' for ic,name,body in items)+'</div>'
if __name__=='__main__':
    sample()
    for EN in (False, True):
        prefix='../' if EN else ''
        out=ROOT/'en' if EN else ROOT
        out.mkdir(exist_ok=True)
        home()
        manual()
        extras()

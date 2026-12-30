"use strict";

// Keep this guide outside the editor catalog. Its commands need a local SDK and Git.
function packageGuide() {
  const en = document.documentElement.lang === "en";
  const t = (zh, english) => en ? english : zh;
  const title = t("安装和调用库", "Using packages");
  const block = (id, name, code, source = false) => {
    const copy = t("复制", "Copy");
    return `<section class="source"><div class="filename"><span>${name}</span>
      <button type="button" class="copy" data-copy="${id}" aria-label="${copy} ${name}">${copy}</button></div>
      <pre tabindex="0"><code id="${id}">${source ? highlight(code) : esc(code)}</code></pre></section>`;
  };
  const repo = "https://github.com/Spiritst/pkgs";
  const example = `import complex;

int main() {
    Complex z = Complex(3.0, 4.0);
    print(z.abs());
    return 0;
}`;
  const setup = `git clone https://github.com/Spiritst/pkgs.git candle-pkgs
$env:CANDLE_LIB = (Resolve-Path ./candle-pkgs).Path
New-Item -ItemType Directory -Path magnitude
Set-Location magnitude`;
  const description = t("计算复数的模。", "Compute the magnitude of a complex number.");
  const commands = `candle init --description "${description}"
candle deps
candle check
candle run --backend interpreter`;
  const home = en ? "../?lang=en" : "../";
  const skill = repo + "/blob/main/complex/SKILL.md";
  const webExample = link("matrix", t("矩阵乘法", "matrix multiplication"));
  return [title, `
    <div class="eyebrow">CANDLE / PACKAGES</div>
    <h1>${title}</h1>
    <p class="summary">${t(
      '用 <code>import</code> 加载模块。标准库随 SDK 安装，第三方库放在包目录里。下面用 <code>complex</code> 计算复数 3 + 4i 的模。',
      'Use <code>import</code> to load a module. The SDK includes the standard library. Third-party packages live in a separate directory. Here you’ll use <code>complex</code> to find the magnitude of 3 + 4i.'
    )}</p>
    <div class="guide"><a href="${repo}">${t("浏览第三方库", "Browse packages")} ↗</a>
      <a href="${home}#start">${t("安装 SDK", "Install the SDK")} ↗</a></div>
    <h2>${t("标准库可以直接导入", "Import the standard library")}</h2>
    <p>${t(
      '例如 <code>import panum;</code> 可以直接使用张量与矩阵运算。只用标准库和项目内模块时，可以省略 <code>SKILL.md</code>。在线编辑器可以运行标准库案例，如 ' + webExample + '。以下第三方库步骤需要在本地执行。',
      'For example, <code>import panum;</code> gives you tensor and matrix operations. Projects using only local modules and the standard library can omit <code>SKILL.md</code>. Try ' + webExample + ' online. The third-party package steps below run locally.'
    )}</p>
    <h2>${t("1. 准备包目录", "1. Set up a package directory")}</h2>
    <p>${t(
      '安装 Git 并将 SDK 的 <code>bin</code> 加入 Path。打开 PowerShell，在空的工作目录中执行以下命令。整个示例使用同一个终端。',
      'Install Git and add the SDK’s <code>bin</code> directory to Path. Open PowerShell in an empty working directory. Use the same terminal for the rest of this example.'
    )}</p>
    ${block("package-setup", "PowerShell", setup)}
    <p>${t(
      '<code>CANDLE_LIB</code> 指向包含各个包的父目录。上面的设置仅对当前终端及其子进程有效。也可以把包文件夹复制到 <code>&lt;SDK&gt;/pkgs</code>，并让该变量保持未设置。',
      '<code>CANDLE_LIB</code> points to the parent directory of the packages. This setting applies to this shell and its child processes. Alternatively, copy the package directories into <code>&lt;SDK&gt;/pkgs</code> and leave the variable unset.'
    )}</p>
    <h2>${t("2. 在程序中调用库", "2. Call a library function")}</h2>
    <p>${t(
      '在刚创建的 <code>magnitude</code> 目录中，将以下代码保存为 <code>main.candle</code>。',
      'Save the following code as <code>main.candle</code> in the new <code>magnitude</code> directory.'
    )}</p>
    ${block("package-example", "main.candle", example, true)}
    <p>${t(
      '<code>import complex;</code> 加载 <code>complex/lib/complex.candle</code>。导入子模块时使用点分路径，例如 <code>import sciple.model;</code> 对应 <code>sciple/lib/model.candle</code>。',
      '<code>import complex;</code> loads <code>complex/lib/complex.candle</code>. Use dots for submodules. For instance, <code>import sciple.model;</code> resolves to <code>sciple/lib/model.candle</code>.'
    )}</p>
    <h2>${t("3. 生成清单，检查依赖并运行", "3. Create the manifest, check and run")}</h2>
    ${block("package-run", "PowerShell", commands)}
    <p>${t(
      '<code>candle init</code> 扫描导入并生成大写的 <code>SKILL.md</code>，已有文件会保留。<code>candle deps</code> 显示解析到的包和路径，<code>candle check</code> 再检查源码与类型。最后一条命令会输出 <samp>5</samp>。',
      '<code>candle init</code> scans imports and creates <code>SKILL.md</code> without overwriting an existing file. <code>candle deps</code> shows resolved packages and paths. <code>candle check</code> also checks names and types. The last command prints <samp>5</samp>.'
    )}</p>
    <h2>${t("4. 把自己的库作为 Skill 分发", "4. Share your library as a skill")}</h2>
    <p>${t(
      '把公开入口放在 <code>my_tool/lib/my_tool.candle</code>，在包根目录运行 <code>candle init --dry-run</code> 预览，然后执行 <code>candle init</code>。在生成的文件中保留 YAML 头部，在正文补上库的用途、调用示例、输入输出和限制。把清单和源码一起分发，支持 Skill 的助手就能读取这份使用说明。',
      'Place the entry point at <code>my_tool/lib/my_tool.candle</code>. Preview the manifest with <code>candle init --dry-run</code> at the package root, then run <code>candle init</code>. Keep the YAML header and describe use cases, calls, inputs, outputs and limits in the Markdown body. Distribute it with the source so skill-aware assistants can read the instructions.'
    )}</p>
    <p class="hint">${t(
      '头部的 <code>name</code> 和 <code>description</code> 用于识别 Skill。<code>metadata.package</code> 指定导入名，<code>metadata.sdk</code> 约束 SDK，<code>metadata.dependencies</code> 只列直接使用的第三方包。可以参考',
      'The header’s <code>name</code> and <code>description</code> identify the skill. <code>metadata.package</code> gives the import name, <code>metadata.sdk</code> constrains the SDK and <code>metadata.dependencies</code> lists direct third-party dependencies. See'
    )} <a href="${skill}">complex/SKILL.md ↗</a></p>
    <h2>${t("如果找不到依赖", "If a package is missing")}</h2>
    <p>${t(
      '先确认包名、<code>lib</code> 目录和清单。路径依赖相对于声明它的清单解析，例如 <code>complex: "../candle-pkgs/complex"</code>。已有清单需要手动补上新依赖。<code>candle deps</code> 检查本地文件，不会自动下载包。',
      'Check the directory name, the <code>lib</code> folder and the manifest. Path dependencies resolve relative to the declaring manifest, for example <code>complex: "../candle-pkgs/complex"</code>. Add new dependencies to existing manifests manually. <code>candle deps</code> checks local files and does not download packages.'
    )}</p>
    <p class="hint">${t(
      '设置 <code>CANDLE_LIB</code> 后不会自动回退到 SDK 的包目录。多个路径按顺序查找，Windows 用分号分隔，其他平台用冒号。图形库或原生扩展还需要按各自的 README 构建。',
      'When <code>CANDLE_LIB</code> is set, lookup does not fall back to the SDK package directory. List search paths in order, separated by semicolons on Windows or colons elsewhere. For GUI or native libraries, follow their build instructions.'
    )}</p>
    <div class="tiles">
      <a class="topic" href="https://github.com/Spiritst/grandeur"><strong>Grandeur ↗</strong><span>${t("桌面和 Web 界面", "Desktop and web interfaces")}</span></a>
      <a class="topic" href="https://github.com/Spiritst/vitality"><strong>Vitality ↗</strong><span>${t("二维与三维动画、视频导出", "2D and 3D animation and video export")}</span></a>
      <a class="topic" href="https://github.com/Spiritst/cmedia"><strong>cmedia ↗</strong><span>${t("音频读取与转换", "Audio processing and conversion")}</span></a>
      <a class="topic" href="${repo}"><strong>Spiritst/pkgs ↗</strong><span>${t("数学、图像、数据库等第三方库", "Math, images, databases and more")}</span></a>
    </div>
  `];
}

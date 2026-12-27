# RemindAI 网站维护

站点部署目录为 `extend/remindai/`。GitHub Pages 直接发布已经生成的 HTML、CSS、脚本、截图和下载文件，访问网站无需运行 Python。根目录是中文，`en/` 是英文。

## 版本更新

1. 在 `build.py` 中同步版本、发布日期、下载地址、大小、说明和中英文内容。保留已有文件名和章节锚点，以便旧书签继续工作。
2. 将使用示例数据的产品界面截图放在 `assets/v2/`，文件名与生成脚本中的名称对应。发布前检查密钥、路径、日志和聊天内容。示例截图来自 V2.0.1 版前端，使用海风书店演示数据，并非在线模型评测。
3. 在本目录运行以下命令，生成两种语言的页面、两个示例压缩包及可离线阅读的 PDF。

```sh
python build.py
python -m pip install playwright pypdf
python -m playwright install chromium
python manual_pdf.py
```

PDF 生成器使用本机临时 HTTP 服务打印说明书，将下载链接指向线上地址，并校验每章一页。使用安装了中文字体的环境生成，检查分页后将生成结果一并提交。

## 本地预览

在 `extend/remindai` 目录执行 `python -m http.server 8080 --bind 127.0.0.1`，打开 [本地站点](http://127.0.0.1:8080/)。检查桌面和窄屏的菜单、截图、复制、目录搜索、语言切换、下载链接及 PDF。页面样式与交互分别位于 `assets/site.css` 和 `assets/site.js`。

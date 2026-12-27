"""Generate both printable handbooks after build.py (Playwright Chromium + pypdf)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from pypdf import PdfReader
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
ROOT=Path(__file__).resolve().parents[1]
LIVE='https://www.robot-shadow.cn/extend/remindai/'
class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
def generate(page,lang,local):
    sub='en/' if lang=='en' else ''
    page.goto(local+sub+'configure.html')
    page.emulate_media(media='print')
    page.evaluate("""async ({base,local})=>{
        const imgs = Array.from(document.images).filter(x=>x.src);
        imgs.forEach(i=>i.loading='eager');
        await Promise.all(imgs.map(i=>i.decode()));
        for(const a of document.querySelectorAll('a[href]')){
            if(a.getAttribute('href').startsWith('#')) continue;
            a.href=a.href.replace(local,base);
        }
        await document.fonts.ready;
    }""",{'local':local,'base':LIVE})
    file=ROOT/'assets/v2'/('RemindAI-'+lang+'.pdf')
    page.pdf(path=file,format='A4',prefer_css_page_size=True,print_background=True,
             display_header_footer=True,header_template='<span></span>',
             footer_template='<div style="display:flex;justify-content:space-between;width:100%;padding:0 15mm 2mm;font:10px Arial;color:#607092"><span>www.robot-shadow.cn/extend/remindai/</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
             tagged=True,outline=True)
    doc=PdfReader(file)
    n=page.locator('.chapter').count()
    print(file.name,file.stat().st_size,len(doc.pages),'pages',n,'sections')
    for i,p in enumerate(doc.pages,1):
        body=p.extract_text().strip()
        print(i,len(body),body[:36].replace('\n',' '),body[-20:].replace('\n',' '))
    assert len(doc.pages)==n,'Review print layout'
if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT)))
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        browser=p.chromium.launch()
        for lang in ('zh','en'):
            page=browser.new_page()
            generate(page,lang,'http://127.0.0.1:%d/'%server.server_port)
            page.close()
        browser.close()
    server.shutdown()
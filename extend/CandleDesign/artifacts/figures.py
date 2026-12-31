"""Draw original vector figures using the included data. Requires ReportLab."""
from analyze import read
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor as col
from pathlib import Path
from statistics import median
import reportlab, sys
out=Path(sys.argv[1]) if len(sys.argv)>1 else Path.cwd()
fontpath=Path(reportlab.__file__).parent/"fonts"
for font,name in (("v","Vera.ttf"),("b","VeraBd.ttf")):
    pdfmetrics.registerFont(TTFont(font,str(fontpath/name)))
navy="#123245";teal="#006E71";amber="#A5491A";muted="#405E6E";faint="#D5E0E3"
def canvas(name,h):
    c=Canvas(str(out/name),pagesize=(460,h),invariant=1, initialFontName="v")
    c.setAuthor("Xincheng Ma (马新成)")
    c.setTitle(name)
    return c
def text(x,y,s,sz=9,ink=navy,f="v",anchor="l"):
    c.setFillColor(col(ink))
    c.setFont(f,sz)
    {"l":c.drawString,"m":c.drawCentredString,"r":c.drawRightString}[anchor](x,y,s)
def line(x,y,a,b,ink=muted,w=.7):
    c.setStrokeColor(col(ink));c.setLineWidth(w);c.line(x,y,a,b)
def arrow(x,y,a,b):
    line(x,y,a,b,muted,1)
    for p in (-1,1):
        line(a,b,a-4,b+p*2.5,muted,1)
def rect(x,y,w,h,bg):
    c.setFillColor(col(bg));c.rect(x,y,w,h,stroke=0,fill=1)
def finish():
    c.showPage();c.save()
c=canvas("interfaces.pdf",144)
for x,label in [(0,"AUTHOR"),(167,"CHECK OR TRANSFORM"),(335,"CONSUMER")]:
    text(x,132,label,8,muted,"b")
    line(x,126,x+125,126)
for j,(heading,detail,runner,middle,target,output) in enumerate([
    ("Function + types","remaining(budget, used)","--mcp compilation","Checked forwarding","MCP client","headroom + schema"),
    ("SKILL.md header","SDK and dependencies","candle deps","Resolved import graph","Build system","Verified local inputs"),
    ("SKILL.md body","When to use the tool","Read on demand","Instructions and limits","Agent or person","Choice of call")
]):
    y=89-42*j
    fg=[teal,navy,amber][j]
    bg=["#E6F4F2","#EDF2F5","#FCF0E8"][j]
    for i,(x,a,b) in enumerate([(0,heading,detail),(167,runner,middle),(335,target,output)]):
        rect(x,y,125,32,bg)
        if i==0:rect(x,y,2,32,fg)
        text(x+8,y+19,a,8.6,fg,"b");text(x+8,y+7,b,8.1,navy)
    for x in [131,298]:arrow(x,y+16,x+29,y+16)
finish()
c=canvas("measurements.pdf",166)
text(0,154,"A    Latency for 16 results",9.3,navy,"b")
text(231,154,"B    Service memory over 30,000 calls",9.3,navy,"b")
text(0,139,"Median per launch (ms)",8.25,muted)
text(231,139,"Broker + worker, private commit (MiB)",8.25,muted)
rows=read('calls.csv')
x0=27
def xmap(z):return x0+174*z/3.3
for z in range(4):
    x=xmap(z);line(x,24,x,123,faint,.65)
    text(x,12,str(z),8,muted,anchor="m")
for i in range(7):
    a,b=[median(int(r['ns']) for r in rows if int(r['run'])==i+1 and r['variant']==mode)/1e6 for mode in ["single","batch"]]
    y=113-i*13.1
    text(17,y-2.5,str(i+1),8,muted,anchor="r")
    line(xmap(b),y,xmap(a),y,"#98B0B9",.85)
    rect(xmap(a)-2.45,y-2.45,4.9,4.9,amber)
    c.setFillColor(col(teal));c.circle(xmap(b),y,2.75,stroke=0,fill=1)
text(xmap(.3),123,"1 batch",7.6,teal,"b","m")
text(xmap(3),123,"16 calls",7.6,amber,"b","m")
line(x0,26,xmap(3.3),26)
text(111,0.8,"Elapsed time",8,muted,anchor="m")
growth=read("growth.csv")
xmap=lambda z:254+195*z/30000
ymap=lambda z:26+94*z/14
for z in (0,4,8,12):
    x,y=xmap(0),ymap(z)
    line(x,y,xmap(30000),y,faint,.65)
    text(246,y-2.5,str(z),8,muted,anchor="r")
for z in (0,10000,20000,30000):
    text(xmap(z),12,str(z//1000)+"k" if z else "0",8,muted,anchor="m")
line(254,26,449,26)
last=None
for t in growth:
    x=xmap(int(t["requests"]));y=ymap((int(t["broker_private_bytes"])+int(t["worker_private_bytes"]))/2**20)
    if last:line(*last,x,y,teal,1.45)
    last=x,y
text(325,111,"12.87",8.7,teal,"b")
text(447,56,"3.59",8.7,teal,"b","r")
text(351,0.8,"Completed requests",8,muted,anchor="m")
finish()



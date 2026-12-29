"""Offline source-parameter layout guide. This is NOT an original UI screenshot.

No browser, HTML navigation, server, JS runtime, network or business data.
Original spacing, colours and structural order come from the three fixed files.
Text uses readable field descriptions and em-dash placeholders, not mock balances.
"""
from pathlib import Path
import hashlib, json, math, re
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parent
CSS=(ROOT/'src/styles.css').read_text()
S=2; W=440; H=1105
def colour(name):
    m=re.search(r'--'+re.escape(name)+r':\s*oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\)', CSS)
    L,C,h=map(float,m.groups()); a=C*math.cos(math.radians(h));b=C*math.sin(math.radians(h))
    l=(L+0.3963377774*a+0.2158037573*b)**3
    mm=(L-0.1055613458*a-0.0638541728*b)**3
    s=(L-0.0894841775*a-1.291485548*b)**3
    rgb=(4.0767416621*l-3.3077115913*mm+0.2309699292*s,-1.2684380046*l+2.6097574011*mm-0.3413193965*s,-0.0041960863*l-0.7034186147*mm+1.707614701*s)
    def enc(v):return round(255*max(0,min(1,12.92*v if v<=0.0031308 else 1.055*v**(1/2.4)-0.055)))
    return tuple(enc(x) for x in rgb)
BG=colour('background');FG=colour('foreground');SURFACE=colour('surface');MUTED=colour('muted-foreground');GREEN=colour('primary');BORDER=colour('border')
im=Image.new('RGB',(W*S,H*S),BG);d=ImageDraw.Draw(im)
regular='/System/Library/Fonts/Supplemental/Arial Unicode.ttf'
bold='/System/Library/Fonts/Supplemental/Arial Bold.ttf'
def text(x,y,value,size=14,fill=FG,strong=False,anchor=None):
    font=ImageFont.truetype(bold if strong and value.isascii() else regular,round(size*S))
    d.text((round(x*S),round(y*S)),value,font=font,fill=fill,anchor=anchor)
def rect(x,y,w,h,fill=SURFACE,r=18,border=None):
    d.rounded_rectangle((x*S,y*S,(x+w)*S,(y+h)*S),radius=r*S,fill=fill,outline=border,width=S)
def line(x1,y1,x2,y2,fill=BORDER,width=1):d.line((x1*S,y1*S,x2*S,y2*S),fill=fill,width=round(width*S))
def icon(x,y,label):
    # Textual field marker, deliberately not pretending to be a Lucide/browser render.
    rect(x,y,40,40,fill=tuple(round(c*.16+b*.84) for c,b in zip(GREEN,SURFACE)),r=16)
    text(x+20,y+20,label,size=17,fill=GREEN,anchor='mm')

rect(0,0,W,80,fill=(235,215,150),r=0)
text(20,12,'历史源码布局说明图 · 非原始页面截图',14,fill=(25,33,30))
text(20,36,'17b304 · 固定源码参数排版，不含业务数据',12,fill=(25,33,30))
text(20,56,'无浏览器渲染；字形、图标、阴影为说明性近似',11,fill=(25,33,30))

text(20,100,'9:41',11,fill=MUTED)
text(420,100,'●  ▰',11,fill=GREEN,anchor='ra')
rect(20,132,44,44,fill=GREEN,r=22);text(42,154,'FL',14,fill=BG,strong=True,anchor='mm')
text(76,133,'欢迎回来',11,fill=MUTED);text(76,151,'用户名称 / KYC 等级',15)
rect(376,132,44,44,r=16,border=BORDER);text(398,154,'通知',11,fill=MUTED,anchor='mm')

# mx-5 / fl-section; internal px-5 py-6; three fl-row min-height 64.
rect(20,200,400,360,r=24,border=BORDER)
text(40,224,'总资产',11,fill=MUTED);text(398,224,'显示',11,fill=MUTED,anchor='ra')
text(40,250,'—',30,strong=True);text(85,269,'计价单位',14,fill=MUTED)
text(40,294,'更新时间（由数据源提供）',10,fill=MUTED)
line(21,326,419,326)
for i,label in enumerate(['数字资产','法币钱包','卡片余额']):
    y=338+i*72
    rect(32,y,376,64,fill=BG,r=18)
    icon(48,y+12,['D','F','C'][i]);text(100,y+24,label,14)
    text(370,y+17,'—',14,anchor='ra');text(370,y+36,'币种',10,fill=MUTED,anchor='ra');text(390,y+24,'›',18,fill=MUTED)

text(20,586,'快捷操作',15)
for i,label in enumerate(['充值','提现','兑换','卡片']):
    x=20+i*102.5
    rect(x,616,92.5,88,r=16,border=BORDER)
    icon(x+26.25,626,['↓','↑','⇄','C'][i]);text(x+46.25,681,label,11,anchor='mm')

text(20,730,'最近交易',15);text(420,731,'查看全部  ›',11,fill=GREEN,anchor='ra')
for i in range(2):
    y=760+i*80
    rect(20,y,400,68,r=18,border=BORDER)
    icon(36,y+14,'↗' if i else '↙');text(88,y+11,'交易主信息',14)
    text(88,y+34,'链信息 / 时间',11,fill=MUTED)
    text(402,y+12,'—  币种',14,anchor='ra');text(402,y+38,'状态',10,fill=GREEN,anchor='ra')

text(20,935,'原代码：20px页边距 · 64px资产行 · 88px快捷入口',10,fill=MUTED)
text(20,954,'原币种/金额占位为“—”，不代表余额为0或接口已接通',10,fill=MUTED)
text(20,978,'官方记录：2026-08-11 16:59:45 UTC',11,fill=MUTED)
text(20,997,'只作布局识别；具体文字/字体以原组件运行结果为准',10,fill=MUTED)
rect(0,1030,440,75,r=0)
line(0,1030,440,1030)
for i,label in enumerate(['首页','兑换','支付','卡片','我的']):
    x=44+i*88
    if not i:rect(x-18,1038,36,32,fill=BG,r=16)
    text(x,1054,['⌂','⇄','▣','▤','○'][i],18,fill=GREEN if not i else MUTED,anchor='mm')
    text(x,1083,label,10,fill=GREEN if not i else MUTED,anchor='mm')
out=ROOT/'SOURCE-LAYOUT-GUIDE-880.png'
if out.exists():raise RuntimeError('OUTPUT_ALREADY_EXISTS')
im.save(out)
sources=[]
for f in ['src/routes/index.tsx','src/components/MobileShell.tsx','src/styles.css']:
    p=ROOT/f;sources.append({'path':f,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
receipt={'kind':'source-parameter layout guide, NOT original screenshot or browser render','commit':'17b304fb5575f7e91cef87aac435683b75f06080','officialTimeUTC':'2026-08-11T16:59:45Z','renderer':'bundled Pillow; original CSS spacing and OKLCH tokens; illustrative field labels and icon markers','limitations':['not pixel-exact browser rendering','original runtime font not loaded','icons represented by field markers','no original per-edit screenshot retrieved'],'width':880,'phoneLayoutCSSWidth':440,'businessData':False,'network':False,'sources':sources,'pngSHA256':hashlib.sha256(out.read_bytes()).hexdigest()}
(ROOT/'SOURCE-LAYOUT-GUIDE.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(receipt,ensure_ascii=False,indent=2))

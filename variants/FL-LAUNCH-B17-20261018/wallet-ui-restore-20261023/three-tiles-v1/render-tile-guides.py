"""Source-derived layout guides, NOT browser screenshots. No business data."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import re,math,json,hashlib
R=Path(__file__).resolve().parent;css=(R/'app/src/styles.css').read_text();S=2
def col(name):
 m=re.search(r'--'+name+r':\s*oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\)',css);L,C,h=map(float,m.groups());a=C*math.cos(math.radians(h));b=C*math.sin(math.radians(h));l=(L+.3963377774*a+.2158037573*b)**3;m=(L-.1055613458*a-.0638541728*b)**3;s=(L-.0894841775*a-1.291485548*b)**3
 def enc(x):return round(255*max(0,min(1,12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055)))
 return tuple(enc(x) for x in (4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s))
bg,fg,muted,green,surface,border=[col(k) for k in ['background','foreground','muted-foreground','primary','surface','border']]
fontpath='/System/Library/Fonts/Supplemental/Arial Unicode.ttf';records=[]
for w in [390,440]:
 h=815;im=Image.new('RGB',(w*S,h*S),bg);d=ImageDraw.Draw(im)
 def text(x,y,v,size=12,fill=fg,anchor=None):d.text((round(x*S),round(y*S)),v,font=ImageFont.truetype(fontpath,round(size*S)),fill=fill,anchor=anchor)
 def rect(x,y,ww,hh,fill=surface,r=16,stroke=None):d.rounded_rectangle((round(x*S),round(y*S),round((x+ww)*S),round((y+hh)*S)),radius=r*S,fill=fill,outline=stroke,width=S)
 rect(0,0,w,68,fill=(235,215,150),r=0)
 text(16,10,f'{w}px候选布局说明 · 非浏览器截图',13,fill=(25,33,30))
 text(16,33,'所有者新要求：同一行三个等宽方框',12,fill=(25,33,30))
 text(16,51,'源代码参数排版；图标/字形近似，不含业务数据',10,fill=(25,33,30))
 text(20,88,'9:41',11,fill=muted);text(w-20,88,'●  ▰',11,fill=green,anchor='ra')
 rect(20,121,44,44,fill=green,r=22);text(42,143,'FL',14,fill=bg,anchor='mm')
 text(76,122,'欢迎回来',11,fill=muted);text(76,142,'已授权用户',15)
 rect(w-64,121,44,44,r=16,stroke=border);text(w-42,143,'通知',10,fill=muted,anchor='mm')
 x=20;y=189;cw=w-40;inner=cw-32;tw=(inner-16)/3;th=tw
 rect(x,y,cw,141+th+16,r=24,stroke=border)
 text(x+16,y+18,'总资产',11,fill=muted);text(x+16,y+46,'—',30)
 text(x+16,y+99,'当前只读预览尚未接通余额，不显示金额。',11,fill=muted)
 for i,label in enumerate(['数字资产','法币钱包','卡片余额']):
  xx=x+16+i*(tw+8);yy=y+141
  rect(xx,yy,tw,th,fill=bg,r=16,stroke=border)
  mid=xx+tw/2;top=yy+(th-64)/2
  text(mid,top,label,11,anchor='ma');text(mid,top+26,'尚未接通',10,fill=muted,anchor='ma')
  text(mid,top+48,'查看卡片 ›' if i==2 else '查看明细 ›',10,fill=green,anchor='ma')
 qy=y+141+th+40;gap=10;qw=(w-40-gap*3)/4
 for i,label in enumerate(['资产','交易记录','身份认证','卡片']):
  xx=20+i*(qw+gap);rect(xx,qy,qw,88,r=16,stroke=border)
  rect(xx+(qw-40)/2,qy+10,40,40,fill=bg,r=16)
  text(xx+qw/2,qy+29,['◇','◴','✓','▤'][i],17,fill=green,anchor='mm')
  text(xx+qw/2,qy+67,label,11,anchor='mm')
 ry=qy+114;text(20,ry,'最近交易',15);text(w-20,ry+2,'查看全部',11,fill=green,anchor='ra')
 rect(20,ry+36,w-40,78,r=16,stroke=border)
 text(36,ry+53,'当前只读预览尚未接通交易记录。',11,fill=muted)
 text(36,ry+76,'卡片列表和基础详情可在卡片页查看。',11,fill=muted)
 text(20,719,'认证、代理、卡片查询保持原逻辑；尚未发布',10,fill=muted)
 rect(0,753,w,62,r=0)
 for i,label in enumerate(['首页','资产','交易记录','卡片','身份认证']):
  xx=(i+.5)*w/5;text(xx,770,['⌂','◇','◴','▤','✓'][i],17,fill=green if i==0 else muted,anchor='mm');text(xx,797,label,10,fill=green if i==0 else muted,anchor='mm')
 out=R/f'THREE-TILES-{w}-GUIDE.png'
 if out.exists():raise RuntimeError('OUTPUT_ALREADY_EXISTS')
 im.save(out)
 records.append({'path':out.name,'cssWidth':w,'imageWidth':w*S,'columns':3,'tileWidth':tw,'tileHeight':th,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()})
(R/'VISUAL-GUIDES.json').write_text(json.dumps({'kind':'source-parameter layout guide, NOT browser screenshot','ownerOverride':'three parallel square asset tiles, 9705375a-0843-5f7f-9d41-3783444090d9','data':'placeholders only, not Mock or current balances','limits':'Pillow geometry using actual CSS tokens; fonts/icons/shadows approximate','files':records},indent=2)+'\n')
print(json.dumps(records,indent=2))

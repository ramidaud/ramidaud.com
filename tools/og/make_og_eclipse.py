"""Eclipse share card (1200 x 630): the 2026 diamond ring merge on a night sky, serif title.
Run from the repo root: python3 tools/og/make_og_eclipse.py   Output: assets/img/og/eclipse.jpg"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
FD='tools/resume/fonts/'; W,H=1200,630
SR=ImageFont.truetype(FD+'InstrumentSerif-Regular.ttf',92); SI=ImageFont.truetype(FD+'InstrumentSerif-Italic.ttf',92)
MONO=ImageFont.truetype(FD+'GeistMono.ttf',18)
def man(s,w): f=ImageFont.truetype(FD+'Manrope.ttf',s); f.set_variation_by_axes([w]); return f
TEXT=(242,241,236); MUTED=(163,167,174)
# sky: near black at top right, deepening to the page's night blue at lower left
y,x=np.mgrid[0:H,0:W]/np.array([H,W])[:,None,None]
t=np.clip(.55*y+.45*(1-x),0,1)**1.6
top=np.array([4,6,12]); low=np.array([22,40,66])
sky=(top+(low-top)*t[...,None])
# ring: scale so the Moon sits right of center, screen-blend onto the sky
src=Image.open('assets/eclipse/diamond-ring.jpg').convert('RGB')
s=H*1.18/src.height; src=src.resize((int(src.width*s),int(src.height*s)),Image.LANCZOS)
ring=np.zeros((H,W,3)); ox=W-src.width+150; oy=(H-src.height)//2
a=np.asarray(src,float); xs,ys=max(0,ox),max(0,oy)
ring[ys:ys+min(H,a.shape[0]+oy-ys), xs:W]=a[ys-oy:ys-oy+min(H,a.shape[0]+oy-ys), xs-ox:W-ox]
ring=np.clip((ring-6)*255/249,0,255)
# feather the photo's left edge into the sky so no seam shows
fx=np.clip((np.arange(W)-max(0,ox))/320,0,1)**1.5; ring*=fx[None,:,None]
out=255-(255-sky)*(255-ring)/255
# dither to avoid banding in the sky
out+=np.random.default_rng(1).triangular(-1,0,1,out.shape)
im=Image.fromarray(np.clip(out,0,255).astype('uint8'))
d=ImageDraw.Draw(im)
def put(xy,s,f,fill,tr=0):
    x,y=xy
    for ch in s: d.text((x,y),ch,font=f,fill=fill); x+=d.textlength(ch,font=f)+tr*f.size
put((64,72),'NASA · JEFFERSON CITY, MO · AUG. 21, 2017',MONO,MUTED,.1)
d.text((60,112),'Eclipse',font=SR,fill=TEXT); d.text((60,200),'Across America',font=SI,fill=TEXT)
d.text((64,318),'Six cameras, one photographer,',font=man(24,500),fill=(201,204,209))
d.text((64,350),'and no second take.',font=man(24,500),fill=(201,204,209))
put((64,H-84),'ramidaud.com',man(26,600),TEXT,-.02); put((250,H-80),'RAMI DAUD',MONO,MUTED,.1)
im.save('assets/img/og/eclipse.jpg',quality=88,optimize=True,progressive=True); print('ok')

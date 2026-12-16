"""Link preview cards (1200 x 630) for story and section share pages.
Run from the repo root: python3 tools/og/make_og.py   Output: assets/img/og/<slug>.jpg"""
import os
from PIL import Image, ImageDraw, ImageFont
FD='tools/resume/fonts/'
def man(s,w): f=ImageFont.truetype(FD+'Manrope.ttf',s); f.set_variation_by_axes([w]); return f
MONO=ImageFont.truetype(FD+'GeistMono.ttf',19); SERI=ImageFont.truetype(FD+'InstrumentSerif-Italic.ttf',58)
BG=(11,12,14); TEXT=(242,241,236); MUTED=(163,167,174)
W,H=1200,630
def put(d,xy,s,f,fill,tr=0):
    x,y=xy
    if not tr: d.text(xy,s,font=f,fill=fill); return
    for ch in s: d.text((x,y),ch,font=f,fill=fill); x+=d.textlength(ch,font=f)+tr*f.size
def width(d,s,f,tr): return d.textlength(s,font=f)+tr*f.size*(len(s)-1)
def wrap(d,s,f,maxw,tr):
    out=[];cur=''
    for w in s.split():
        t=(cur+' '+w).strip()
        if width(d,t,f,tr)<=maxw: cur=t
        else: out.append(cur); cur=w
    out.append(cur); return out
def cover(im,cx=.5,cy=.5):
    iw,ih=im.size; r=W/H
    cw,ch=(iw,iw/r) if iw/ih<r else (ih*r,ih)
    bx=min(max(cx*iw-cw/2,0),iw-cw); by=min(max(cy*ih-ch/2,0),ih-ch)
    return im.resize((W,H),Image.LANCZOS,box=(bx,by,bx+cw,by+ch))
def card(slug,kicker,title,img=None,cx=.5,cy=.5,turn=None,solid=.0,maxw=640,right=False,foot=True):
    if img:
        src=Image.open(img).convert('RGB')
        if right:
            s_=H/src.height; src=src.resize((int(src.width*s_),H),Image.LANCZOS); from PIL import ImageChops; lo=min(src.resize((1,1),box=(0,0,8,src.height)).getpixel((0,0))); src=src.point(lambda v:max(0,int((v-lo-4)*255/(251-lo)))); blk=Image.new('RGB',(W,H),(0,0,0)); blk.paste(src,(W-src.width,0)); base=ImageChops.lighter(Image.new('RGB',(W,H),BG),blk)
        else: base=cover(src,cx,cy)
        g=Image.new('L',(W,1)); [g.putpixel((x,0),int(255*(min(1,max(0,(0.97-x/W*1.25))**1.1*1.08) if not solid else (1 if x<W*solid else max(0,1-(x-W*solid)/(W*.32))**1.6)))) for x in range(W)]
        g=g.resize((W,H)); base.paste(Image.new('RGB',(W,H),BG),(0,0),g)
        if foot:
            g2=Image.new('L',(1,H)); [g2.putpixel((0,y),int(200*max(0,(y-H*.55)/(H*.45)))) for y in range(H)]
            base.paste(Image.new('RGB',(W,H),BG),(0,0),g2.resize((W,H)))
    else: base=Image.new('RGB',(W,H),BG)
    d=ImageDraw.Draw(base); x=64; maxw=maxw if img else 1000
    put(d,(x,70),kicker.upper(),MONO,MUTED,.1)
    f=man(62,600); y=118
    for l in wrap(d,title,f,maxw,-.04): put(d,(x,y),l,f,TEXT,-.04); y+=66
    if turn: put(d,(x,y+10),turn,SERI,TEXT)
    put(d,(x,H-84),'ramidaud.com',man(26,600),TEXT,-.02)
    put(d,(x+186,H-80),'RAMI DAUD',MONO,MUTED,.1)
    os.makedirs('assets/img/og',exist_ok=True); base.save(f'assets/img/og/{slug}.jpg',quality=84,optimize=True,progressive=True)
CARDS=[
 ('cosmos','Essays','Framing the Cosmos','next/img/heart.jpg',.5,.45),
 ('proof','Case file · Proof','The caption was ridiculous.','assets/img/proof/draft.jpg',.62,.5),
 ('ace','Case file · ACE','One morning brief for a student’s scattered systems','assets/img/ace/flashline.jpg',.7,.5),
 # eclipse has its own card: tools/og/make_og_eclipse.py
 ('cedarblock','Case file · CedarBlock','What if you could walk through a photograph?','tools/og/cedarblock-backdrop.jpg',.5,.5),
 ('splat','Feature','Gaussian splatting','assets/img/splat/14-camera-ring.jpg',.6,.5),
 ('prompt-to-publish','Field guide','Prompt to Publish',None),
 ('quote-kit','Workshop kit','Checking AI-generated quotes',None),
 ('record','About','The full record.','assets/img/iotd/02-electric-propulsion.jpg',.6,.5),
 ('practice','AI in practice','I test AI tools on real work first.','next/ph/o-touchlab.jpg',.65,.5),
 ('work','Work','Projects, photography, motion and writing','next/ph/o-haptic.jpg',.65,.5),
 ('photography','Work · Photography','Four years at NASA Glenn, seven at Kent State.','next/ph/nasa-01.jpg',.6,.5),
 ('motion','Work · Motion & XR','Films, 360 tours and a Gaussian splat','assets/motion/360/tour-sec-poster.jpg',.6,.5),
 ('writing','Work · Writing','Essays, guides and notes','assets/ftc/covers/ftc-001-earthrise.jpg',.6,.45),
 ('about','About','Much of my work is driven by curiosity.','next/ph/nasa-14.jpg',.6,.5),
 ('contact','Contact','The tool suggests.',None),
]
OPT={'cedarblock':{'solid':.36,'maxw':500,'foot':False},'ace':{'solid':.5,'maxw':560},'practice':{'solid':.45},'eclipse':{'right':True,'maxw':420},'work':{'solid':.42}}
if __name__=='__main__':
    for c in CARDS:
        slug,k,t,*rest=c; img=rest[0] if rest else None; cx,cy=(rest[1],rest[2]) if len(rest)>2 else (.5,.5)
        card(slug,k,t,img,cx,cy,turn='A person decides.' if slug=='contact' else None,**OPT.get(slug,{}))
    print('ok',len(CARDS))

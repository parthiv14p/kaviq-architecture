"""finished frames -> site. Paper scenes go on the page's own ivory."""
from PIL import Image, ImageEnhance; import numpy as np, os, glob, sys
S='/home/claude/site/public/film/'; N={'wide':dict(rise=16,axo=16,sec=16),'tall':dict(rise=13,axo=12,sec=10)}; NAMES=[('rise',None),('axo',None),('sec',None),('plan1',0),('plan2',0)]; draft='draft' in sys.argv
def paper(im,ink=False):
    a=np.asarray(im.convert('RGBA'),float)/255; c=a[...,:3]
    if ink: c=.133+(c*(np.array([250,249,246])/255-.133))
    p=np.array([244,241,234])/255; return Image.fromarray(((c*a[...,3:]+p*(1-a[...,3:]))*255).round().astype('uint8'))
def save(src,dst,size,ink=False,q=80):
    im=Image.open(src); im=paper(im,ink) if im.mode=='RGBA' and np.asarray(im)[...,3].min()<255 else im.convert('RGB'); im=im.resize(size,Image.LANCZOS) if im.size!=size else im; im.save(dst,quality=q,method=6)
def find(d,s,i,n):
    f=f'{d}/{s}-{i:03d}.png'
    if os.path.exists(f): return f
    if not draft: return None
    m={'rise':[(0,0),(7/21,7),(12/21,12),(1,21)],'axo':[(0,0),(.6,9),(1,15)],'sec':[(.35,5),(1,15)]}.get(s)
    k=min(m,key=lambda q:abs(q[0]-i/max(1,n-1)))[1] if m else i; g=f'tst/{s}-{k:03d}.png'; return g if os.path.exists(g) else None
def pencil(im):
    import cv2; a=np.asarray(im.convert('RGB')); g=cv2.cvtColor(a,cv2.COLOR_RGB2GRAY); k=max(3,round(a.shape[1]/1440*9)|1); inv=255-g; bl=cv2.GaussianBlur(inv,(0,0),k/2.2); s=cv2.divide(g,255-bl,scale=256); e=np.clip((s.astype(float)/255-.62)/.36,0,1)**1.25
    n=np.random.default_rng(4).normal(0,1,g.shape); n=cv2.GaussianBlur(n,(0,0),.8)*.05; return np.clip(e+n*(1-e),0,1)
def wash(im,amt):
    a=np.asarray(im.convert('RGB'),float)/255; l=(a*[.3,.59,.11]).sum(-1,keepdims=True); lo,hi=np.percentile(l,(2,98)); t=np.clip((l-lo)/(hi-lo),0,1)**.75; sep=np.array([.52,.45,.38])*(1-t)+np.array([.955,.94,.91])*t; col=sep*.72+np.clip(a*1.5,0,1)*.28; p=np.array([.955,.942,.915]); return p*(1-amt)+col*amt
def builds(d,src,size):
    fin=find(src,'rise',0,2); fs=[find(src,'build',i,6) for i in range(6)]
    if not fin or not all(fs): return print(d,'build waits',sum(map(bool,fs)))
    F=Image.open(fin).convert('RGB').resize(size,Image.LANCZOS); line=pencil(F)[...,None]; ink=np.array([.23,.2,.18]); W,H=size
    y,x=np.mgrid[0:H,0:W]; vg=np.clip(1-((x/W-.6)**2*1.7+(y/H-.55)**2*2.6),0,1)[...,None]  # paper stays bare at the edges
    out=[]
    for i in range(8):
        if i==7: out.append(F); continue
        k=min(5,max(0,i-1)); R=Image.open(fs[k]).convert('RGB').resize(size,Image.LANCZOS); r=(np.asarray(R,float)/255)**.74; r=(r-.5)*1.06+.52
        full=(0,.10,.34,.58,.8,.94,1.)[i]; w=wash(R if i else F,.62*vg if i else (.5*vg**1.3)*np.clip((1.02-y/H)/.2,.1,1)[...,None]); L=line if i==0 else line*.65+pencil(R)[...,None]*.35
        L=1-(1-L)*np.clip(.12+1.5*vg**.8*(np.clip((y/H-.02)/.22,.25,1)*np.clip((1.0-y/H)/.36,.0,1)**1.3*(1-.7*np.clip((.6-x/W)/.22,0,1)*np.clip((.4-y/H)/.14,0,1)))[...,None],0,1); dr=w*(L*.94+.06)+ink*(1-(L*.94+.06)); c=dr*(1-full)+r*full; out.append(Image.fromarray((c.clip(0,1)*255).astype('uint8')))
    for i,im in enumerate(out): im.save(f'{S}{d}/build-{i:02d}.webp',quality=82,method=6)
    print(d,'build done')
for d,src,big in(('wide','f2w',(1920,1080)),('tall','f2t',(1080,1920))):
    os.makedirs(S+d,exist_ok=True); miss=[]
    jobs=[(s,i,N[d][s],f'{s}-{i:02d}',False) for s in('rise','axo','sec') for i in range(N[d][s])]+[(f'plan{k}',0,1,f'plan{k}-00',False) for k in(1,2)]+[('elev',i,1,f'elev{i}-00',False) for i in range(4)]+[('elevink',i,1,f'ink{i}-00',True) for i in range(4)]+[('int',i,1,f'int{i}-00',False) for i in range(4)]
    for s,i,n,name,ink in jobs:
        f=find(src,s,i,n)
        if s=='rise' and i==0 and d=='wide' and os.path.exists('f2h/rise-000.png'): f='f2h/rise-000.png'
        if not f: miss.append(name); continue
        t=S+d+'/'+name+'.webp'
        if os.path.exists(t) and os.path.getmtime(t)>os.path.getmtime(f) and not draft and 'all' not in sys.argv: continue
        im=Image.open(f); w=im.size
        size=(1440,810) if d=='wide' and s in('axo','rise') and i>0 and i<n-1 else ((1600,900) if d=='wide' and s in('sec','int') else big if d=='wide' else (720,1280) if s in('rise','axo','sec') else (900,1600)); 
        if draft and d=='tall' and f.startswith('tst') : size=big; im=im.convert('RGBA'); h=im.height; cw=round(h*9/16); im=im.crop(((im.width-cw)//2,0,(im.width-cw)//2+cw,h)); im.save('/tmp/c.png'); f='/tmp/c.png'
        save(f,t,size,ink,84 if s in('plan','elev','elevink') else 80)
    builds(d,src,(1600,900) if d=='wide' else (720,1280))
    print(d,'missing',miss,sum(os.path.getsize(x) for x in glob.glob(S+d+'/*'))//1024,'KB',len(os.listdir(S+d)))

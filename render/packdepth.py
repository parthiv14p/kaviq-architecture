"""depth maps for the page. R: closeness (square root, so far things keep detail). G: water. B: open sky"""
import numpy as np, json, os, cv2; from PIL import Image
S='/home/claude/site/public/film/'; O={'wide':{},'tall':{}}
EYE={'wide':{'hero':.6294},'tall':{'hero':.6365}}
for d_,m_ in(('wide',16/9),('tall',9/16)):
    J=json.load(open(f'gpu/{d_}_walk.json')); k_=len(J)//4
    for r in range(4): EYE[d_][f'walk{r}']=round(.5+J[r*k_+k_-1]['ch']['CAM'][1]['shift_y']*m_,4)
for d in O:
    for n in('hero','walk0','walk1','walk2','walk3'):
        a=np.load(f'dep/{d}-{n}.npz'); z=a['z']; near=float(np.percentile(z,.6)); w=np.clip(near/z,0,1); lake=np.abs(a['h']+1.45)<.03; pool=(np.abs(a['h']+.085)<.03)&(((a['x']>-15.4)&(a['x']<-11.4)&(a['y']>-9.2)&(a['y']<-5.2))|((a['x']>-20)&(a['x']<-7)&(a['y']>7.2)&(a['y']<11.2)))
        g=cv2.GaussianBlur((lake|pool).astype('f4'),(0,0),1.); im=np.dstack([np.sqrt(w),g*(lake|pool),(z>1e5)]); im=(im*255).round().astype('uint8')
        W=1920 if d=='wide' else 720; im=Image.fromarray(im); im=im.resize((W,round(im.height*W/im.width)),Image.NEAREST) if im.width!=W else im
        f=f'{S}{d}/{n}-depth.webp'; im.save(f,lossless=True,quality=100,method=6); O[d][n]=dict(near=round(near,3),lens=round(float(a['lens']),4),eye=EYE[d][n]); print(d,n,im.size,os.path.getsize(f)//1024,O[d][n])
json.dump(O,open(S+'depth.json','w'),separators=(',',':'))

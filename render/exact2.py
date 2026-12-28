"""Exact motion for the crane move and the exploded view: python exact2.py shot=rise n=16 dst=wide"""
import sys, os, json
A=dict(x.split('=') for x in sys.argv[1:]); shot,n,dst=A['shot'],int(A['n']),A['dst']; W0,H0=(1440,810) if dst=='wide' else (608,1080)
sys.argv=['x',f'shot={"rise" if shot=="rise" else "axo"}','f=',f'n={n}',f'res={W0}x{H0}','out=t2','force=1']
src=open('film2.py').read().replace("[int(q) for q in a['f'].split(',')] if 'f' in a else list(range(n))","[]").replace("if all(os.path.exists(f'{out}/{shot}-{i:03d}.png') for i in fr) and 'force' not in a: sys.exit()","")
exec(src); import cv2; from PIL import Image
AXO=shot=='axo'; gw=480 if dst=='wide' else 270; gh=round(gw*H0/W0); S='maps/'+dst+'/'; os.makedirs(S,exist_ok=True)
for o in list(s.objects):
    if o.name.startswith(('glass','glassU','gableglass','backglass','curt','clump','sc')): o.hide_viewport=True
fu=[]; 
if AXO:
    for o in s.objects:
        if o.get('furn') and o.get('layer')==2:
            r=o
            while r.parent: r=r.parent
            if r not in fu: fu.append(r); r['l0']=r.location.z
obs=[o for o in s.objects if o.type=='MESH']
def pose(i):
    u=i/(n-1)
    if not AXO: rise_cam(u,res)
    else:
        paper_cam('axo',0,0,lerp(84,104,ease(u)) if not tall else lerp(60,66,ease(u)),res,lerp(31,24,ease(u)),lerp(-40,-30,ease(u)),420,(-1.5,lerp(1.5,10.6,ease(u)) if not tall else lerp(-3,7,ease(u)),-1.5),(-.13 if not tall else 0,-.03 if not tall else -.06))
        for o in base:
            L=o.get('layer')
            if L in LIFT2 and not o.parent: o.location.z=base[o]+LIFT2[L]*(sm(.0,.8,u) if L==3 else sm(.18,1,u))
        for r in fu: r.location.z=r['l0']+LIFT2[2]*sm(.18,1,u)
    bpy.context.view_layer.update(); c=s.camera; c.data.clip_end=1e4
    fr=c.data.view_frame(scene=s); m=c.matrix_world.copy(); lift={o.name:o.matrix_world.translation.z for o in obs} if AXO else {}
    tr,br,bl,tl=[np.array(v) for v in fr]; R=np.array(m.to_3x3()); T_=np.array(m.translation); return dict(tl=tl,tr=tr,bl=bl,R=R,T=T_,lift=lift)
def project(P,c,inf):
    q=(P-(0 if inf is None else np.where(inf[...,None],0,1)*c['T']))@c['R']; z=c['tl'][2]; k=z/np.where(np.abs(q[...,2:])<1e-9,-1e-9,q[...,2:]); x=q[...,:1]*k; y=q[...,1:2]*k
    return np.concatenate([(x-c['tl'][0])/(c['tr'][0]-c['tl'][0])*W0,(c['tl'][1]-y)/(c['tl'][1]-c['bl'][1])*H0],-1)
mp='maps/motion.json'; out=[0]*(n-1); t0=time.time()
from PIL import Image
for i in range(n-1):
    a,b,c=pose(i),pose(i+1),pose(i+.5); dg=bpy.context.evaluated_depsgraph_get(); dg.update(); o0=Vector(c['T']); P=np.zeros((gh,gw,3)); inf=np.zeros((gh,gw),bool); da=np.zeros((gh,gw)); db=np.zeros((gh,gw)); R=c['R']
    xs=(np.arange(gw)+.5)/gw; ys=(np.arange(gh)+.5)/gh; X,Y=np.meshgrid(xs,ys); D=np.stack([c['tl'][0]+X*(c['tr'][0]-c['tl'][0]),c['tl'][1]+Y*(c['bl'][1]-c['tl'][1]),np.full(X.shape,c['tl'][2])],-1)@R.T; D/=np.linalg.norm(D,axis=-1,keepdims=True); rc=s.ray_cast
    near=0.
    for y in range(gh):
        Dy=D[y]
        for x in range(gw):
            d=Dy[x]; r=rc(dg,o0,d)
            if r[0]:
                P[y,x]=r[1]
                if AXO:
                    l=c['lift'].get(r[4].name)
                    if l is not None: da[y,x]=a['lift'][r[4].name]-l; db[y,x]=b['lift'][r[4].name]-l
            else: P[y,x]=d; inf[y,x]=True
    Pa,Pb=P.copy(),P.copy(); Pa[...,2]+=da; Pb[...,2]+=db; ua,ub=project(Pa,a,inf),project(Pb,b,inf); m=ub-ua
    def seen(k,cam_,Q,uv):
        pose(k); g_=bpy.context.evaluated_depsgraph_get(); g_.update(); o_=Vector(cam_['T']); vis=(uv[...,0]>=0)&(uv[...,0]<W0)&(uv[...,1]>=0)&(uv[...,1]<H0)
        V_=np.where(inf[...,None],Q,Q-cam_['T']); L=np.linalg.norm(V_,axis=-1); N_=V_/np.maximum(L,1e-9)[...,None]
        for y in range(gh):
            for x in range(gw):
                if not vis[y,x]: continue
                h=s.ray_cast(g_,o_,N_[y,x])
                if h[0]:
                    if inf[y,x]: vis[y,x]=False
                    elif (h[1]-o_).length < L[y,x]-max(.15,.004*L[y,x]): vis[y,x]=False
        return vis
    va,vb=seen(i,a,Pa,ua),seen(i+1,b,Pb,ub)
    src_='f2w' if dst=='wide' else 'f2t'; bg=lambda j:cv2.resize(cv2.imread(f'{src_}/axo-{j:03d}.png',cv2.IMREAD_UNCHANGED)[...,3],(gw,gh),interpolation=cv2.INTER_AREA)<30
    m[inf]=0; va=np.where(inf,bg(i),va); vb=np.where(inf,bg(i+1),vb)  # bare paper stays put
    blend=np.where(va==vb,128,np.where(va,0,255)).astype('uint8')
    m=np.clip(np.nan_to_num(m),-420,420)
    dep=np.where(inf,1e9,np.linalg.norm(P-c['T'],axis=-1)); best=dep.copy(); m0,b0=m.copy(),blend.copy()
    for dy in range(-2,3):
        for dx in range(-2,3):
            ys_=np.clip(np.arange(gh)+dy,0,gh-1); xs_=np.clip(np.arange(gw)+dx,0,gw-1); dd=dep[ys_][:,xs_]; w_=dd<best*.97; best=np.where(w_,dd,best); m=np.where(w_[...,None],m0[ys_][:,xs_],m); blend=np.where(w_,b0[ys_][:,xs_],blend)
    lo=np.percentile(m,.05,axis=(0,1)); hi=np.percentile(m,99.95,axis=(0,1)); of=(lo+hi)/2; r=np.maximum(.5,(hi-lo)/2*1.004); q=np.clip((m-of)/r*127+128,0,255).round().astype('uint8'); 
    Image.fromarray(np.dstack([q[...,0],q[...,1],blend])).save(f'{S}{shot}-{i:02d}.m.webp',lossless=True,quality=100,method=6); out[i]=[round(float(z),3) for z in(*r,*of)]
    print('flow',dst,shot,i,n,[round(float(z),1) for z in r],round(time.time()-t0),flush=True)
J=json.load(open(mp)) if os.path.exists(mp) else {}; J.setdefault(dst,{})[shot]=out; json.dump(J,open(mp,'w'),separators=(',',':'))

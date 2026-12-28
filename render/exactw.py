"""Exact motion for the crane move from the renderer's own position pass: python exact3.py n=16 dst=wide"""
import sys, os, json
A=dict(x.split('=') for x in sys.argv[1:]); n,dst=int(A['n']),A['dst']; W0,H0=(1440,810) if dst=='wide' else (608,1080); only=A.get('i')
room=int(A['r']); sys.argv=['x','shot=walk','f=',f'wn={n}',f'n={n}',f'res={W0}x{H0}','out=t2','force=1']
src=open('film2.py').read().replace("[int(q) for q in a['f'].split(',')] if 'f' in a else list(range(n))","[]").replace("[int(q) for q in a['f'].split(',')] if 'f' in a else list(range(4*WN))","[]").replace("if all(os.path.exists(f'{out}/{shot}-{i:03d}.png') for i in fr) and 'force' not in a: sys.exit()","")
exec(src); import OpenEXR; from PIL import Image; import cv2
S='maps/'+dst+'/'; os.makedirs(S,exist_ok=True); gw=960 if dst=='wide' else 400; gh=round(gw*H0/W0)
for o in s.objects:
    if o.name.startswith(('clump','sc')): o.hide_render=True
for m_ in bpy.data.materials:
    if m_.name.startswith(('rglass','sheer')):
        t_=m_.node_tree; k_=T(t_); d_=k_.n('BsdfDiffuse'); o_=next(q for q in t_.nodes if q.type=='OUTPUT_MATERIAL'); k_.l(d_.outputs[0],o_.inputs[0])
world(1.); vl=C.view_layer; vl.use_pass_position=True; vl.use_pass_z=True; s.cycles.use_denoising=False; s.cycles.use_adaptive_sampling=False; s.cycles.max_bounces=0; s.cycles.pixel_filter_type='BOX' if hasattr(s.cycles,'pixel_filter_type') else None; s.cycles.filter_width=.01; s.cycles.transparent_max_bounces=40
im=s.render.image_settings
if hasattr(im,'media_type'): im.media_type='MULTI_LAYER_IMAGE'
im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='32'
cache={}; TOL=(.99,.05)
def geo_(u):
    k=round(u,5)
    if k in cache: return cache[k]
    p_,l_,hf_=walk_at(room,u); cam(p_,l_,18/math.tan(math.radians(hf_)/2),(gw,gh)); bpy.context.view_layer.update(); c=s.camera; s.cycles.samples=1; f='/tmp/pos.exr'; s.render.filepath=f; bpy.ops.render.render(write_still=True)
    ch={f'{p.name()}|{kk}':v for p in OpenEXR.File(f,separate_channels=True).parts for kk,v in p.channels.items()}; g=lambda q:next(v.pixels for kk,v in ch.items() if 'Position' in kk and kk.endswith(q[-1])); P=np.stack([g('Position.X'),g('Position.Y'),g('Position.Z')],-1).astype(float); Z=next(v.pixels for kk,v in ch.items() if 'Depth' in kk).astype(float)
    fr=c.data.view_frame(scene=s); m=c.matrix_world.copy(); tr,br,bl,tl=[np.array(v) for v in fr]; R=np.array(m.to_3x3()); T_=np.array(m.translation); inf=(Z>5e4)|(np.abs(P).sum(-1)==0)
    X,Y=np.meshgrid((np.arange(gw)+.5)/gw,(np.arange(gh)+.5)/gh); D=np.stack([tl[0]+X*(tr[0]-tl[0]),tl[1]+Y*(bl[1]-tl[1]),np.full(X.shape,tl[2])],-1)@R.T; D/=np.linalg.norm(D,axis=-1,keepdims=True)
    dist=np.where(inf,1e9,np.linalg.norm(P-T_,axis=-1)); cache[k]=dict(tl=tl,tr=tr,bl=bl,R=R,T=T_,P=np.where(inf[...,None],D,P),inf=inf,d=dist); return cache[k]
def project(P,c,inf):
    q=(P-np.where(inf[...,None],0,1)*c['T'])@c['R']; z=c['tl'][2]; k=z/np.where(np.abs(q[...,2:])<1e-9,-1e-9,q[...,2:]); x=q[...,:1]*k; y=q[...,1:2]*k
    return np.concatenate([(x-c['tl'][0])/(c['tr'][0]-c['tl'][0])*W0,(c['tl'][1]-y)/(c['tl'][1]-c['bl'][1])*H0],-1)
def seen(c,cam_,uv):
    x=uv[...,0]/W0*gw-.5; y=uv[...,1]/H0*gh-.5; ok=(x>=-.5)&(x<gw-.5)&(y>=-.5)&(y<gh-.5); xi=np.clip(np.round(x),0,gw-1).astype(int); yi=np.clip(np.round(y),0,gh-1).astype(int)
    far=cv2.dilate(np.minimum(cam_['d'],1e8).astype('f4'),np.ones((3,3)))[yi,xi]; L=np.where(c['inf'],1e8,np.linalg.norm(c['P']-cam_['T'],axis=-1)); D_=np.minimum(cam_['d'],1e8).astype('f4'); near=cv2.erode(D_,np.ones((5,5)))[yi,xi]; return ((far>=L*TOL[0]-TOL[1])|~ok),((near>=L*TOL[0]-TOL[1])|~ok),ok
out=[0]*(n-1); t0=time.time(); NEAR=1.2
for i in (range(n-1) if only is None else [int(only)]):
    a,b,c=geo_(i/(n-1)),geo_((i+1)/(n-1)),geo_((i+.5)/(n-1)); ua,ub=project(c['P'],a,c['inf']),project(c['P'],b,c['inf']); m=np.clip(np.nan_to_num(ub-ua),-460,460); (va,sa_,oa),(vb,sb_,ob)=seen(c,a,ua),seen(c,b,ub); loose=np.where(va==vb,128,np.where(va,0,255)); blend=np.where(~(oa&ob),128,np.where(sa_==sb_,loose,np.where(sa_,0,255))).astype('uint8')
    X0,Y0=np.meshgrid((np.arange(gw)+.5)/gw*W0,(np.arange(gh)+.5)/gh*H0); from holes import fill; m,blend=fill(m,blend,ua,ub,sa_,sb_,oa,ob,np.where(c['inf'],1e6,c['d']),np.stack([X0,Y0],-1),va,vb)
    m=np.stack([cv2.medianBlur(m[...,k].astype('f4'),3) for k in(0,1)],-1); blend=cv2.medianBlur(blend,3)
    lo=np.percentile(m,.05,axis=(0,1)); hi=np.percentile(m,99.95,axis=(0,1)); of=(lo+hi)/2; r=np.maximum(.5,(hi-lo)/2*1.004); q=np.clip((m-of)/r*127+128,0,255).round().astype('uint8'); near=np.where(c['inf'],0,np.sqrt(np.clip(NEAR/np.maximum(c['d'],1e-3),0,1))); Image.fromarray(np.dstack([q[...,0],q[...,1],blend,np.clip(near*250,0,250).round().astype('uint8')+5])).save(f'{S}walk{room}-{i:02d}.m.webp',lossless=True,exact=True,quality=100,method=6); out[i]=[round(float(z),3) for z in(*r,*of)]
    print('flow3',dst,i,[round(float(z),1) for z in r],[round(float(z),1) for z in of],'hidden',round(float((blend!=128).mean()),3),'sky',round(float(c['inf'].mean()),2),round(time.time()-t0),flush=True)
if only is None:
    mp='maps/motion-w%s%d.json'%(dst,room); J=json.load(open(mp)) if os.path.exists(mp) else {}; J.setdefault(dst,{})[f'walk{room}']=out; json.dump(J,open(mp,'w'),separators=(',',':'))

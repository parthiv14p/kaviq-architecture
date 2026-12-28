from film import *
import mathutils, time
ease=lambda t:t*t*(3-2*t)
lerp=lambda a,b,t:a+(b-a)*t
def L3(a,b,t): return tuple(lerp(x,y,t) for x,y in zip(a,b))
def clumps(mat,n=7,blades=70,h=.34,seed=1,spread=.24):
    out=[]; r=np.random.default_rng(seed)
    for q in range(n):
        v=[];f=[]
        for _ in range(blades):
            a=r.uniform(0,6.283); d=spread*math.sqrt(r.uniform()); x,z=d*math.cos(a),d*math.sin(a); l=h*r.uniform(.45,1.25); b=r.uniform(.1,.75)*l; w=r.uniform(.0028,.0062); th=r.uniform(0,6.283); cx,cz=math.cos(th),math.sin(th); px,pz=-cz*w,cx*w; i=len(v)
            for s in(0,.4,.75): v+=[(x+cx*b*s*s-px*(1-s*.6),l*s*(1-.12*s),z+cz*b*s*s-pz*(1-s*.6)),(x+cx*b*s*s+px*(1-s*.6),l*s*(1-.12*s),z+cz*b*s*s+pz*(1-s*.6))]
            v.append((x+cx*b,l*.86,z+cz*b)); f+=[(i,i+1,i+3,i+2),(i+2,i+3,i+5,i+4),(i+4,i+5,i+6)]
        o=mesh('clump',v,f,mat); o['leaf']=1; out.append(o)
    return out
def scatter(objs,pts,seed=3,smin=.7,smax=1.5):
    """true instances: one small face carries each copy"""
    r=np.random.default_rng(seed); k=r.integers(0,len(objs),len(pts))
    for j,o in enumerate(objs):
        p=pts[k==j]; n=len(p)
        if not n: continue
        a=r.uniform(0,6.283,n); s=r.uniform(smin,smax,n)*.5; c=np.stack([np.cos(a),np.sin(a)],1)*s[:,None]; d=np.stack([-c[:,1],c[:,0]],1); q=np.stack([p[:,[0,2]]*[1,-1]+w for w in(c,d,-c,-d)],1); z=np.repeat(p[:,1][:,None],4,1); vv=np.concatenate([q,z[...,None]],2).reshape(-1,3)
        me=bpy.data.meshes.new('sc'); me.from_pydata(vv.tolist(),[],np.arange(n*4).reshape(-1,4).tolist()); me.update(); e=bpy.data.objects.new('sc',me); C.collection.objects.link(e); e.instance_type='FACES'; e.use_instance_faces_scale=True; e.instance_faces_scale=1/ math.sqrt(2)*1.0; e.show_instancer_for_render=False; e['leaf']=1
        o.parent=e
def sky(el,az,strength=.32,sunsize=1.2,exposure=0,disc=True,dust=1.4,tint=None,sunmul=1.):
    s=C.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; t=w.node_tree; t.nodes.clear(); k=T(t); o=k.n('OutputWorld'); b=k.n('Background',Strength=strength); n=t.nodes.new('ShaderNodeTexSky')
    try: n.sky_type='MULTIPLE_SCATTERING'
    except Exception: pass
    n.sun_disc=disc; n.sun_elevation=math.radians(el); n.sun_rotation=math.radians(180-az); n.sun_size=math.radians(sunsize); n.sun_intensity=sunmul; n.altitude=200
    for a,v in(('aerosol_density',dust),('dust_density',dust)):
        if hasattr(n,a): setattr(n,a,v)
    k.l(n.outputs[0],b.inputs[0]); k.l(b.outputs[0],o.inputs[0]); s.view_settings.exposure=exposure; return n
def build_full(night=0,interior=False):
    random.seed(4); P=villa.villa(); con=castconcrete(); cedar=wood('cedar',('#4f3b2b','#7a5d43','#9c7c5c'),'v',1,.62,1,.6); oak=wood('oak',('#80603f','#a98660','#c6a57c'),'v',1,.42,.8,.25); oakh=wood('oakh',('#80603f','#a98660','#c6a57c'),'h',1,.42,.8,.25)
    st=stone(); steel=simple('steel','#1b1a19',.38,.8); floor=stone('terr',('#9c968b','#b3ada2','#c6c0b4')); floor.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.28
    soil=simple('soil','#6d6350',.95,0,0,14,.8,1,.2); grav=simple('grav','#8f8a80',.95,0,0,70,1.,1,.2); gl=realglass(); wh=simple('wh','#d9d4c9',.9,0,.3,220,.25); rug=simple('rug','#8b8375',.98,0,.6,260,.5); wat=water('pool','#0f1c1c')
    mp=dict(concrete=con,roofTower=con,skyframe=steel,roofPav=simple('zinc','#3b3936',.45,.6),soffit=oak,gravelroof=grav,core=simple('dark','#2a2825',.9),skin=cedar,capUp=steel,reveal=steel,screen=cedar,floor=floor,slabUp=oakh,earth=soil,base=con,steps=st,stairDown=oakh,stairUp=oakh,landing=oakh,railing=steel,steel=steel,glass=gl,lining=oak,door=cedar,wallHall=con,shelves=oakh,pavers=st,path=st,poolrim=st,poolwall=stone('pw',('#3c4441','#4b5450','#59625d')),water=wat,table=oakh,bed=oakh,linen=wh,rug=rug,pend=steel,pendglow=glow('pg','#ffd7a6',14 if night else 5))
    for n,s in P.items():
        if isinstance(s,list): boards(n,s,mp[n],bevel=.004 if n in('pavers','path','soffit') else 0)
        else: put(n,s,mp[n],bevel=.006 if n in('concrete','table','poolrim','roofPav') else 0)
    for i,b in enumerate(villa.books()): put('book',b,simple('bk%d'%i,BOOKC[i],.85))
    # sheer curtain
    v=[];f=[]; N=260
    for i in range(N+1):
        x=-14.3+i*2.1/N; z=4.18+.055*math.sin(i*.52)+.02*math.sin(i*1.31); v+=[(x,.03,z),(x,3.02,z*.998+.01)]
        if i: f.append((2*i-2,2*i,2*i+1,2*i-1))
    m,t,b,o=nt('sheer'); k=T(t); a=k.n('BsdfTranslucent'); a.inputs[0].default_value=(.85,.82,.76,1); d=k.n('BsdfTransparent'); mx=k.n('MixShader'); mx.inputs[0].default_value=.42; k.l(a.outputs[0],mx.inputs[1]); k.l(d.outputs[0],mx.inputs[2]); k.l(mx.outputs[0],o.inputs[0]); mesh('curt',v,f,m)
    ch=glb(A+'SheenChair.glb',-5.0,-.72,0,.8,math.pi); fab=simple('fab','#b9ab95',.95,0,.5,240,.3)
    for o in C.scene.objects:
        if o.get('furn'):
            for q in o.material_slots:
                if q.material and 'fabric' in q.material.name.lower(): q.link='OBJECT'; q.material=fab
    
    for x,z,r in((-4.0,-.72,math.pi),(-3.0,-.72,math.pi),(-5.0,-2.66,0),(-4.0,-2.66,0),(-3.0,-2.66,0),(7.2,-2.6,0),(8.7,-2.6,0)): dup(ch,x,z,-3.7 if x>5 else 0,r+random.uniform(-.09,.09))
    glb(A+'SheenWoodLeatherSofa.glb',-11.9,-2.9,.015,.78,0); pl=glb(A+'DiffuseTransmissionPlant.glb',-13.7,-3.6,0,1.3,.6); dup(pl,4.0,.7,0,2.1) if False else None
    # planting
    ash=leafcard('ashl',EZ+'leaves/ash_color.png',(1.05,1.08,.8),.55,.72); asp=leafcard('aspl',EZ+'leaves/aspen_color.png',(.8,.95,.6),.5,.62,.6,.6); okl=leafcard('oakl',EZ+'leaves/oak_color.png',(1.1,1.12,.85),.55,.72); bo=barkmat('bo','oak'); bb=barkmat('bb','birch')
    plant('ash2',ash,bo,14.6,.6,8.2,.8,-3.7)
    for n,l,b_,x,z,h,r in(('aspen1',asp,bb,-20.5,-3,10.5,.3),('aspen2',asp,bb,-23.2,1.5,11.5,2.),('aspen1',asp,bb,-19.2,-8,9.,4.),('oak2',okl,bo,20.5,-9,12.5,1.),('ash1',ash,bo,-7,-13.5,12,2.2),('oak1',okl,bo,25,3,9,.4),('ash1',ash,bo,8,-17,14,.1),('aspen2',asp,bb,-29,-9,12,.9)): plant(n,l,b_,x,z,h,r)
    if not interior:
        r=random.Random(8)
        for i in range(150):
            z=-r.choice((r.uniform(26,42),r.uniform(42,80),r.uniform(60,150))); x=r.uniform(-1,1)*(60-z); n,l,b_=r.choice((('ash1',ash,bo),('oak2',okl,bo),('oak1',okl,bo),('aspen2',asp,bb))); plant(n,l,b_,x,z,r.uniform(7,13),r.uniform(0,6),max(0,(-z-24)*.09)-.6)
        for x,z,h in((-17.6,-2.2,1.4),(-17.9,.4,1.),(-17.3,-4.4,1.7),(10.9,2.4,1.2),(11.2,-1.2,1.5),(1.2,4.2,.7),(18.6,2.5,1.3),(18.9,-2,1.7)): plant('bush1' if h>1.1 else 'bush2',ash if h>1.1 else asp,bo,x,z,h,h*7,0,1.2)
        # rising ground behind
        N=90; v=[];f=[]
        for j in range(N):
            for i in range(N):
                x=-190+i*380/(N-1); z=-22-j*200/(N-1); y=max(0,(-z-24)*.09)+2.2*math.sin(x*.021+.6)*min(1,(-z-22)/50)+.9*math.sin(x*.06+z*.05)*min(1,(-z-22)/60)-.3; v.append((x,y,z))
                if i and j: a=j*N+i; f.append((a-N-1,a-1,a,a-N))
        mesh('hill',v,f,simple('hillm','#5f6040',1,0,0,1.2,.6,.6,.3))
        gm=nt('grass'); k=T(gm[1]); g=k.n('NewGeometry'); c=ramp(k,g.outputs['Random Per Island'],[(0.,'#3f4a29'),(.5,'#5f6638'),(.8,'#85804a'),(1.,'#a8986a')]); d=k.n('BsdfDiffuse'); k.l(c,d.inputs[0]); tl=k.n('BsdfTranslucent'); k.l(c,tl.inputs[0]); mx=k.n('MixShader'); mx.inputs[0].default_value=.4; k.l(d.outputs[0],mx.inputs[1]); k.l(tl.outputs[0],mx.inputs[2]); k.l(mx.outputs[0],gm[3].inputs[0])
        cl=clumps(gm[0]); rr=np.random.default_rng(5)
        def field(n,x0,x1,z0,z1): 
            p=np.stack([rr.uniform(x0,x1,n),np.full(n,-.13),rr.uniform(z0,z1,n)],1); x,z=p[:,0],p[:,2]
            bad=((x>-16.3)&(x<9.9)&(z>-5.8)&(z<9.6))|((x>-15.8)&(x<-2.2)&(z>9)&(z<14.2))|((x>1.9)&(x<5.1)&(z>4)&(z<16.6))|((x>9)&(x<17.6)&(z>-4.6)&(z<4.4)); q=np.sin(x*.55+z*.31)+np.sin(z*.8-x*.23)+rr.normal(0,.7,n); return p[~bad&(q>-1.3)]
        scatter(cl,np.concatenate([field(52000,-34,30,-5,24),field(26000,-60,60,-24,-5),field(9000,-60,-34,-5,24),field(8000,30,60,-5,24)]),smin=.75,smax=1.6)
        for q in(1,2,3):
            pass
    W=1.4 if not night else 6.5
    for x in(-11.8,-8.9): lamp((x,2.9,-.4),26*W,'#ffd9ae',1.2)
    lamp((-4,1.95,-1.68),34*W,'#ffd3a2',.5); lamp((-4,2.95,1.8),20*W,'#ffd9ae',1.4); lamp((2.2,2.8,-2.6),16*W,'#ffd9ae',.9); lamp((-1.5,2.95,-3.7),16*W,'#ffd9ae',.8); lamp((2.4,2.9,-3.6),18*W,'#ffd9ae',.8); lamp((-2.4,5.9,-3.4),14*W,'#ffd3a2',.6); lamp((.6,6.0,-1.2),40*W,'#ffd3a2',1.); lamp((8,-1.68,-1.65),24*W,'#ffd3a2',.5); lamp((4,-.6,.6),18*W,'#ffd9ae',1.2); lamp((7,9.5,-1),30*W if night else 1,'#ffd3a2',1.2); lamp((7.2,2.7,-3.9),8*W,'#ffd9ae',.4)
    return P
GROUP={'roofPav':1,'gravelroof':1,'soffit':1,'core':2,'skin':2,'capUp':2,'reveal':2,'screen':2,'bed':2,'linen':2,'slabUp':2,'roofTower':3,'skyframe':3}
LIFT={1:4.3,2:7.6,3:4.6}
def build_model(low=-7.2):
    random.seed(4); P=villa.villa(); simple('cutface','#242322',.75,0,0,9,.25)
    pl=stone('plaster',('#b3aea4','#c4beb4','#d3cdc3'),.16); bass=wood('bass',('#b08a5c','#cfae80','#e3c79d'),'v',.13,.62,.55,.2); bassh=wood('bassh',('#b08a5c','#cfae80','#e3c79d'),'h',.13,.62,.55,.2); waln=wood('waln',('#5d432e','#7d5d42','#977353'),'v',.13,.55,.55,.35)
    card=simple('card','#dcd6ca',.9,0,0,5,.18,.25,.03); grey=simple('grey','#8e8a83',.92,0,0,6,.25,.3,.06); blk=simple('blk','#201f1e',.6,0,0,8,.15); ac=realglass('acr',(.94,.96,.955)); wh=simple('print','#e9e5dc',.7,0,0,0); wt=simple('resin','#2c3a3a',.08)
    mp=dict(concrete=pl,roofTower=pl,skyframe=blk,roofPav=grey,soffit=bass,gravelroof=simple('sand','#b9b1a3',1,0,0,16,.9,.6,.2),core=card,skin=waln,capUp=grey,reveal=blk,screen=waln,floor=card,slabUp=bassh,base=pl,steps=pl,stairDown=bassh,stairUp=bassh,landing=bassh,railing=blk,steel=blk,glass=ac,lining=bass,door=waln,wallHall=pl,shelves=bassh,table=bassh,bed=bassh,linen=wh,rug=grey,pend=blk,pendglow=glow('pg','#ffdcae',5))
    obs={}
    for n,s in P.items():
        if n not in mp: continue
        o=boards(n,s,mp[n],0.0) if isinstance(s,list) else put(n,s,mp[n],0.0,0,.012 if n in('concrete','roofPav','roofTower') else 0)
        if o: obs[n]=o
    for i,b in enumerate(villa.books()): put('book',b,simple('bk%d'%i,('#e6e1d6','#b9a88f','#6a6762','#cfc8ba','#a08066','#8b8d86')[i],.9),0.0)
    g=box(-24,24,low,-.12,-12,0)-box(.99,12.2,-4.01,-.125,-4.31,1)-box(12.19,17.31,-4.01,1,-4.31,1)-box(.8,5.35,-1,1,-1.35,1); put('block',g,simple('mdf','#2b2927',.8,0,0,7,.2),0.0,0,.02)
    top=box(-24,24,-.12,-.05,-12,-.001)-box(-14.7,9.7,-1,1,-4.9,1)-box(12.15,17.05,-1,1,-4.05,1)-box(-.1,6,-1,1,-2,1); put('turf',top,simple('turfm','#b8ae9b',1,0,0,11,.8,.5,.1))
    ch=glb(A+'SheenChair.glb',-5.0,-.55,0,.8,math.pi)
    for x,z,r,y in((-4.0,-.55,math.pi,0),(-3.0,-.55,math.pi,0),(-5.0,-2.66,0,0),(-4.0,-2.66,0,0),(-3.0,-2.66,0,0),(7.2,-2.6,0,-3.7),(8.7,-2.6,0,-3.7),(7.4,-.75,3.1,-3.7),(8.9,-.75,3.2,-3.7)): dup(ch,x,z,y,r)
    glb(A+'SheenWoodLeatherSofa.glb',-11.9,-2.9,.015,.78,0)
    for o in C.scene.objects:
        if o.get('furn'): o.data=o.data.copy(); o.data.materials.clear(); o.data.materials.append(wh if 'sofa' not in o.name.lower() else grey); [setattr(p,'material_index',0) for p in o.data.polygons]
    lf=leafcard('drl',EZ+'leaves/ash_color.png',(1.,.93,.72),.5,.42,.47,1.5); tw=simple('twig','#6d5a45',.9)
    for q in plant('aspen1',lf,tw,14.7,-2.2,7.4,.8,-3.7): q['court']=1
    for n,x,z,h,r in(('aspen1',-19.6,-3.5,7.6,1.),('aspen2',-22.2,-8.5,8.6,2.),('ash2',20.8,-6,6.4,.2),('aspen2',18.6,-9.6,9.2,3.),('aspen1',-1.8,-9.4,8.8,.5)): plant(n,lf,tw,x,z,h,r)
    solid('tbl',box(-400,400,low-2,low,-200,200),simple('tbl','#d9d3c7',.7,0,0,0))
    solid('bg',box(-400,400,low-2,300,-90,-89),simple('bg','#ded8cc',1,0,0,0)); return obs
def studio(key=1.,led=0.,fill=.5):
    s=C.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=lin('#efe9df'); w.node_tree.nodes['Background'].inputs[1].default_value=fill*key
    def area(p,to,e,sz,c): L=bpy.data.lights.new('k','AREA'); L.energy=e; L.size=sz; L.color=lin(c)[:3]; o=bpy.data.objects.new('k',L); o.location=V(p); C.collection.objects.link(o); o.rotation_euler=(Vector(V(to))-Vector(V(p))).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; return o
    if key>0: area((-40,44,52),(0,2,-3),74000*key,12,'#fff1df'); area((50,26,46),(0,2,0),26000*key,34,'#e6edf5'); area((0,34,-60),(0,18,-90),30000*key,40,'#fff6ea')
    if led:
        for p,e in(((-11,2.9,-1.6),60),((-7,2.9,-1.6),50),((-4,1.95,-1.68),60),((-2,2.9,-1.8),50),((1,6,-1.6),80),((7.2,9.2,-1),150),((7.2,3,-2.),40),((8,-1.7,-1.7),60),((4,-.7,-2.5),70),((10.4,-.7,-2),70),((14.6,1.5,-1),45),((2.4,2.8,-1),34)): lamp(p,e*led,'#ffc98d',.7)
def cam(pos,look,lens,res,level=True,dof=None):
    for o in list(C.scene.objects):
        if o.type=='CAMERA': bpy.data.objects.remove(o,do_unlink=True)
    return camera(pos,look,lens,level,res,dof)

from shots import *
import vesper as vp
LAKE=-1.45; CUT='cutface'
def shore(x): 
    z=14.6+1.6*np.sin(x*.13+1.)+.9*np.sin(x*.31+.4)
    return z-np.maximum(0,-27.-x)*.62-np.maximum(0,x-26.)*(-.25)
def vnoise(x,z,seed=0):
    r=np.random.default_rng(seed); g=r.uniform(-1,1,(64,64)); xi=np.floor(x).astype(int); zi=np.floor(z).astype(int); fx=x-xi; fz=z-zi; fx=fx*fx*(3-2*fx); fz=fz*fz*(3-2*fz); q=lambda a,b:g[a%64,b%64]
    return (q(xi,zi)*(1-fx)+q(xi+1,zi)*fx)*(1-fz)+(q(xi,zi+1)*(1-fx)+q(xi+1,zi+1)*fx)*fz
def fbm(x,z,s,o=4,seed=0): return sum(vnoise(x/s*2**k,z/s*2**k,seed+k)*.5**k for k in range(o))
def ground(x,z):
    x=np.asarray(x,float); z=np.asarray(z,float); s=z-shore(x)
    h=-.28+fbm(x,z,9.,4,3)*.34; back=np.maximum(0,-z-24)*.11*(1+.5*np.sin(x*.02+.7)); h=h+back+fbm(x,z,60,3,9)*np.clip((-z-24)/40,0,1)*7+np.maximum(0,x-30)*.05
    d=np.where(s>-3.5,-(s+3.5)*.27*(1+.4*fbm(x,z,3.,3,5)),0); h=h+d
    pad=(np.clip((x+28)/3,0,1)*np.clip((24.5-x)/3,0,1)*np.clip((z+31)/3,0,1)*np.clip((14.2-z)/1.2,0,1)); return h*(1-pad)+np.minimum(h,-.3)*pad*0+(-.33)*pad-np.clip((8.2-np.abs(x))/1.2,0,1)*np.clip((z-12.2)/.8,0,1)*1.5
def rock(seed,mat):
    import bmesh; b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=4,radius=1); r=np.random.default_rng(seed); o=r.uniform(-9,9,3); planes=[(Vector(r.normal(size=3)).normalized(),r.uniform(.55,.85)) for _ in range(9)]
    for v in b.verts:
        p=v.co.copy(); 
        for n,d in planes:
            q=p.dot(n)-d
            if q>0: p-=n*q*.93
        k=mathutils.noise.fractal(p*1.7+Vector(o),1,2,4)*.11; v.co=p*(1+k); v.co.z*=.62
    me=bpy.data.meshes.new('rock'); b.to_mesh(me); b.free(); me.materials.append(mat); me.polygons.foreach_set('use_smooth',[False]*len(me.polygons)); return me
def rockmat():
    m,t,b,_=nt('rock'); k=T(t); oi=k.n('ObjectInfo').outputs['Random']; g=k.n('NewGeometry'); p=g.outputs['Position']; f=M2(k,'ADD',M2(k,'MULTIPLY',noise(k,p,1.6,9,.7),.8),M2(k,'ADD',M2(k,'MULTIPLY',noise(k,p,22.,5,.7),.25),M2(k,'MULTIPLY',oi,.1)))
    c=ramp(k,f,[(.38,'#5a5853'),(.56,'#88847c'),(.76,'#b0aaa0')]); s=k.n('SeparateXYZ'); k.l(g.outputs['Normal'],s.inputs[0]); mo=M2(k,'MULTIPLY',M2(k,'GREATER_THAN',M2(k,'ADD',s.outputs[2],M2(k,'MULTIPLY',noise(k,p,2.3,6,.7),.9)),1.22),.85); hh=k.n('SeparateXYZ'); k.l(p,hh.inputs[0]); mo=M2(k,'MULTIPLY',mo,M2(k,'GREATER_THAN',hh.outputs[2],LAKE+.55)); c=mixc(k,mo,c,'#3f432a')
    wet=M2(k,'LESS_THAN',M2(k,'ADD',hh.outputs[2],M2(k,'MULTIPLY',noise(k,p,3.,3,.6),.3)),LAKE+.42); c=mixc(k,M2(k,'MULTIPLY',wet,.4),c,'#33312e'); k.l(c,b.inputs['Base Color']); k.l(M2(k,'SUBTRACT',.85,M2(k,'MULTIPLY',wet,.55)),b.inputs['Roughness']); bump(k,b,noise(k,p,9.,8,.75),.6,.05); return m
def lakemat():
    m,t,b,_=nt('lake'); k=T(t); b.inputs['Base Color'].default_value=lin('#0b1113'); b.inputs['Roughness'].default_value=.035; b.inputs['Specular IOR Level'].default_value=.62; g=k.n('NewGeometry').outputs['Position']
    mp=k.n('Mapping'); mp.inputs['Scale'].default_value=(.55,1.5,1); k.l(g,mp.inputs[0]); n=M2(k,'ADD',noise(k,mp.outputs[0],1.1,3,.5),M2(k,'MULTIPLY',noise(k,mp.outputs[0],5.,3,.55),.22)); bump(k,b,n,.11,.12); return m
def zinc(name='zincs',c='#3a3b3c'):
    m,t,b,_=nt(name); k=T(t); u,v,p=surf(k); s=M2(k,'FLOOR',M2(k,'DIVIDE',u,.45)); wn=k.n('TexWhiteNoise',noise_dimensions='1D'); k.l(s,wn.inputs['W']); f=M2(k,'ADD',M2(k,'MULTIPLY',wn.outputs[0],.35),M2(k,'MULTIPLY',noise(k,p,.8,7,.65),.65)); k.l(ramp(k,f,[(.3,'#3a3c3e'),(.55,'#4a4c4e'),(.78,'#606263')]),b.inputs['Base Color']); b.inputs['Metallic'].default_value=.55; b.inputs['Roughness'].default_value=.46; bump(k,b,noise(k,p,1.4,3,.5),.12,.02); return m
def groundmat():
    m,t,b,_=nt('grd'); k=T(t); g=k.n('NewGeometry'); p=g.outputs['Position']; f=noise(k,p,.55,9,.7); c=ramp(k,f,[(.32,'#2d2c1c'),(.47,'#4a4a2b'),(.58,'#6a6140'),(.72,'#776a54')]); s=k.n('SeparateXYZ'); k.l(p,s.inputs[0]); lo=M2(k,'LESS_THAN',M2(k,'ADD',s.outputs[2],M2(k,'MULTIPLY',noise(k,p,1.3,5,.6),.6)),LAKE+1.05); c=mixc(k,lo,c,'#4c4841'); k.l(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95; bump(k,b,noise(k,p,16.,7,.8),.8,.05); return m
def mats(night):
    st=stone('stone',('#77726a','#938d83','#aca59a')); li=stone('lime',('#8f8a80','#a7a196','#bab4a8')); li.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.4
    return dict(zinc=zinc(),oak=wood('oak',('#8a7257','#ab9273','#c6b092'),'v',1,.45,.8,.2),oaks=wood('oaks',('#8a7257','#ab9273','#c6b092'),'h',1,.45,.8,.2),fireg=glow('fireg','#ff8a3c',14),rug2=simple('rug2','#6f6a61',.98,0,.6,260,.5),oakh=wood('oakh',('#6f573f','#927656','#b0957a'),'h',1,.42,.8,.25),cedar=wood('cedar',('#6b5038','#97754f','#b8946b'),'v',1,.62,1,.55),steel=simple('steel','#1b1a19',.38,.7),concrete=castconcrete('castcon','#c3beb4','#8b867e',.12),stone=st,limestone=li,pale=simple('pale','#c9c5bc',.7,0,0,30,.15),dark=simple('dark','#2a2825',.9),plaster=simple('plas','#d6d0c5',.9,0,0,40,.1),gravel=simple('grav','#7f7b73',.95,0,0,70,1.,1,.2),joint=simple('joint','#5e5a53',.9),
      glass=realglass(),linen=simple('linen','#ddd8cd',.9,0,.3,220,.25),wool=simple('wool','#8b8274',.98,0,.6,240,.4),rug=simple('rug','#a59c8c',.98,0,.6,260,.5),ceramic=simple('cer','#efece6',.2),bark=simple('bk_','#4a3728',.9),greywood=wood('gw',('#5c554b','#7e766a','#9a9184'),'h',1,.7,1,.5),water=water('wt','#16292b'),pool=water('pool','#2f5a5e'),soil=simple('soil','#4d4836',.95,0,0,14,.8,1,.2),pg=glow('pg','#ffd3a0',9 if night else 5))
SPLIT={'a':[(3.18,1,2)],'t':[(3.18,1,2),(4.96,2,3)],'b':[(6.69,2,3)],'c':[(3.18,1,2),(7.,2,3)]}
def halves(s,axis,at):
    """(below, above) along y or z"""
    n=[0,1,0] if axis=='y' else [0,0,1]
    if isinstance(s,list):
        a=[];b=[]
        for q in s:
            bb=q.bounding_box(); lo,hi=(bb[1],bb[4]) if axis=='y' else (bb[2],bb[5])
            if hi<=at: a.append(q)
            elif lo>=at: b.append(q)
            else: u,d=q.split_by_plane(n,at); a.append(d); b.append(u)
        return a,b
    u,d=s.split_by_plane(n,at); return d,u
def add(name,s,mat,layer,capy=None,capz=None,bevel=0):
    l=s if isinstance(s,list) else [s]; l=[q for q in l if not q.is_empty()]
    if not l: return
    v,f=joinboards(l); o=mesh(name,v,f,mat)
    import bmesh; b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.dissolve_limit(b,angle_limit=.004,verts=b.verts,edges=b.edges); b.to_mesh(o.data); b.free(); me=o.data
    if capy is not None or capz is not None:
        me.materials.append(bpy.data.materials[CUT])
        for p in me.polygons:
            c=me.vertices[p.vertices[0]].co
            if capy is not None and p.normal.z>.99 and abs(c.z-capy)<2e-3 or capz is not None and p.normal.y<-.99 and abs(c.y+capz)<2e-3: p.material_index=1
    if bevel: d=o.modifiers.new('b','BEVEL'); d.width=bevel; d.segments=2; d.limit_method='ANGLE'; d.angle_limit=.6
    o['part']=name; o['layer']=layer; return o
HB=dict(steel=0)
_P=None
def house(M_,cuty=None,cutz=None,split=False,only=None,skip=()):
    global _P
    if _P is None: _P=vp.vesper()
    P=_P; out=[]
    if CUT not in bpy.data.materials: simple(CUT,'#242322',.8,0,0,9,.2)
    for n,(s,m,ly) in P.items():
        if n in skip or (only and n not in only): continue
        parts=[(s,ly)]
        if ly in SPLIT:
            if split:
                rest=s; parts=[]
                for at,lo,hi in SPLIT[ly]: a,rest=halves(rest,'y',at); parts.append((a,lo)); last=hi
                parts.append((rest,last))
            else: parts=[(s,1)]
        for q,L in parts:
            if cuty is not None: q=halves(q,'y',cuty)[0]
            if cutz is not None and m!='glass' or cutz is not None: q=halves(q,'z',cutz)[0]
            o=add(n,q,M_[m],L,cuty,cutz)
            if o: out.append(o)
    if cuty is None or cuty>2.2:
        for i,b in enumerate(vp.books()):
            if cutz is not None: b=halves(b,'z',cutz)[0]
            o=add('book',b,simple('bk%d'%i,BOOKC[i],.85),1); 
            if o: out.append(o)
    return out
def furnish(cutz=None,cuty=None):
    pre=set(C.scene.objects); ch=glb(A+'SheenChair.glb',-15.6,1.2,0,.8,math.pi); fab=simple('fab','#a89a84',.95,0,.5,240,.3)
    for x,z,r,y in((-14.7,1.2,math.pi,0),(-13.7,1.2,math.pi,0),(-12.8,1.2,math.pi,0),(-15.6,-.95,0,0),(-14.7,-.95,0,0),(-13.7,-.95,0,0),(-12.8,-.95,0,0),(-2.5,-7.6,math.pi,0),(-21.2,-1.2,1.1,0),(-21.3,.9,2.1,0),(-1.2,-14.0,.2,0),(8.0,7.5,math.pi,-.03),(9.4,7.5,math.pi,-.03),(10.8,7.5,math.pi,-.03),(8.0,4.95,0,-.03),(9.4,4.95,0,-.03),(10.8,4.95,0,-.03),(2.6,-13.4,2.,3.5),(-2.7,-12.4,3.0,3.5),(18.9,-3.0,-1.9,3.5),(18.9,-.9,-1.2,3.5)): dup(ch,x,z,y,r)
    s1=glb(A+'SheenWoodLeatherSofa.glb',2.05,.8,.015,.8,-math.pi/2); dup(s1,-.5,4.1,.015,math.pi); dup(s1,-2.6,-7.8,3.515,math.pi/2)
    pl=glb(A+'DiffuseTransmissionPlant.glb',-3.5,4.6,0,1.5,.6); dup(pl,-17.6,2.6,0,2.1); dup(pl,3.4,-4.2,0,1.)
    bpy.context.view_layer.update()
    for o in set(C.scene.objects)-pre:
        if o.type!='MESH': continue
        o['furn']=1; o['layer']=2 if o.matrix_world.translation.z>3 else 1
        if o.name.startswith('Sheen') or True:
            for q in o.material_slots:
                if q.material and 'fabric' in q.material.name.lower(): q.link='OBJECT'; q.material=fab
        bb=[o.matrix_world@Vector(c) for c in o.bound_box]
        if cutz is not None and max(-p.y for p in bb)>cutz+.15 or cuty is not None and max(p.z for p in bb)>cuty+.4 : o.hide_render=True
LC='#ffd6ad'
def lamps(W,cutz=None,up=True):
    L=[((-1,6.0,1.2),70,.8),((-.6,8.4,3.5),60,.7),((0,2.9,-4.5),22,1.),((-1.7,2.95,-8),16,.8),((0,2.95,-12.7),26,1.2),((1.6,2.95,-9.6),10,.5),((-14.2,2.05,.12),30,.6),((-14.2,3.05,-1.8),16,1.),((-8.6,2.1,.2),26,.7),((-8.6,3.05,-1.6),18,1.),((-19.8,3.0,.3),30,1.),((-22,3.0,-7),16,.8),((-14,3.0,-11.7),20,.6),((-8,3.0,-11.7),14,.6),((-20.4,2.9,-14),14,.7),((-12.2,2.9,-14),14,.7),((-7,2.9,-14),10,.7),((9.8,2.9,-1.4),30,1.2),((6.5,2.9,-7),12,.7),((12,2.9,-7),12,.8),((6.4,2.9,-4.4),8,.5),
       ((0,8.0,-6),44,.9),((0,7.8,-12.2),40,1.2),((16.8,6.5,-4.6),90,1.4),((15,6.5,-.6),50,.8),((18.5,6.5,-.6),50,.8),((8,6.5,-1),70,1.),((7.5,6.5,-8),20,.9),((11.8,6.5,-1),16,.7),((11.8,6.5,-8),14,.7),((9,6.5,-5.4),12,.4)]
    for p,e,sz in L:
        if cutz is not None and p[2]>cutz: continue
        if not up and p[1]>3.4: continue
        lamp(p,e*W,LC,sz)
    if up is True and W>1:
        for x in(-22.5,-18,-13.5,-9): lamp((x,.05,5.3),1.6*W,'#ffc88f',.12)
        for z in(-16.4,): lamp((0,3.0,z),6*W,'#ffc88f',.4)
        lamp((-5.3,.9,.6),9*W,'#ff9a4a',.35)
def sheers():
    m,t,b,o=nt('sheer'); k=T(t); a=k.n('BsdfTranslucent'); a.inputs[0].default_value=(.88,.86,.81,1); d=k.n('BsdfTransparent'); d2=k.n('BsdfDiffuse'); d2.inputs[0].default_value=(.88,.86,.81,1); m0=k.n('MixShader'); m0.inputs[0].default_value=.5; k.l(a.outputs[0],m0.inputs[1]); k.l(d2.outputs[0],m0.inputs[2]); mx=k.n('MixShader'); mx.inputs[0].default_value=.72; k.l(d.outputs[0],mx.inputs[1]); k.l(m0.outputs[0],mx.inputs[2]); k.l(mx.outputs[0],o.inputs[0])
    def run(x0,z0,x1,z1,y0,y1):
        L=math.hypot(x1-x0,z1-z0); N=int(L*46); nx,nz=-(z1-z0)/L,(x1-x0)/L; v=[];f=[]
        for i in range(N+1):
            q=i/N; w=.05*math.sin(q*L*21)+.018*math.sin(q*L*53+1); x=x0+(x1-x0)*q+nx*w; z=z0+(z1-z0)*q+nz*w; v+=[(x,y0,z),(x,y1,z)]
            if i: f.append((2*i-2,2*i,2*i+1,2*i-1))
        o=mesh('curt',v,f,m); o['layer']=2 if y0>3 else 1
    run(20.12,-9.3,20.12,-8.2,3.52,6.66); run(20.12,-3.6,20.12,-2.4,3.52,6.66); run(13.4,.62,14.7,.62,3.52,6.66); run(19.0,.62,20.1,.62,3.52,6.66); run(-22.9,3.15,-21.2,3.15,.02,3.14); run(-18.4,3.15,-17.2,3.15,.02,3.14); run(-6.3,3.15,-5.0,3.15,.02,3.14)
def planttree(n,x,z,h,r,LM,y=None): return plant(n,*LM[n[:4]],x,z,h,r,float(ground(x,z))-.15 if y is None else y)
def leaves():
    pn=leafcard('pinel',EZ+'leaves/pine_color.png',(.8,.95,.78),.3,.62,.5,.75); ash=leafcard('ashl',EZ+'leaves/ash_color.png',(1.05,1.08,.8),.55,.7); asp=leafcard('aspl',EZ+'leaves/aspen_color.png',(.9,.95,.6),.5,.6,.55,.6); bp=barkmat('bp','pine'); bo=barkmat('bo','oak'); bb=barkmat('bb','birch')
    return {'pine':(pn,bp),'ash1':(ash,bo),'ash2':(ash,bo),'aspe':(asp,bb),'bush':(ash,bo)}
def landscape(night=1,far=True,topdown=False):
    LM=leaves(); xs=np.concatenate([np.linspace(-240,-60,50),np.linspace(-58,58,240),np.linspace(60,240,50)]); zs=np.concatenate([np.linspace(-330,-60,60),np.linspace(-58,34,190),np.linspace(35,60,10)]); X,Z=np.meshgrid(xs,zs); Y=ground(X,Z); n=len(xs); v=np.stack([X,Y,Z],-1).reshape(-1,3); i=np.arange(len(v)).reshape(X.shape); f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4)
    o=mesh('terrain',v.tolist(),f.tolist(),groundmat()); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); o['land']=1
    xs=np.linspace(-900,900,260); hv=[];hf=[]
    for j in range(8):
        for x_ in xs: hv.append((x_,LAKE-1+ (j/7)**.8*(34+22*math.sin(x_*.006+1)+12*math.sin(x_*.017)+3*math.sin(x_*.09)+2*math.sin(x_*.31)),520+j*26))
    for j in range(7):
        for i_ in range(259): a_=j*260+i_; hf.append((a_,a_+1,a_+261,a_+260))
    mesh('far',hv,hf,simple('farm','#3a4238',1,0,0,.8,1.,.05,.3))['land']=1
    lk=box(-900,900,LAKE-.5,LAKE,-250,900); solid('lake',lk,lakemat())['land']=1
    r=random.Random(5); rm=rockmat(); rk=[rock(s,rm) for s in range(8)]
    def putrock(x,z,s,sink=.25):
        if abs(x)<6.6+s*1.4 and 8<z<26: return
        o=bpy.data.objects.new('rock',r.choice(rk)); C.collection.objects.link(o); o.location=V((x,float(ground(x,z))+s*(.62*.5-sink),z)); o.scale=(s*r.uniform(.8,1.5),s*r.uniform(.7,1.2),s*r.uniform(.7,1.1)); o.rotation_euler=(r.uniform(-.2,.2),r.uniform(-.2,.2),r.uniform(0,6.28)); o['land']=1
    for q in range(420):
        x=r.uniform(-50,44); s0=r.uniform(-2.6,3.4); s=r.choice((.25,.3,.4,.5,.7,.9,1.2,1.7,2.3)); z=float(shore(np.array(x)))+s0
        if -7.4<x<7.4 and s0<1.5+0*s and s>.0: 
            if abs(x)<7.0+s*1.3: continue
        if -26<x<17 and z-s<13.6: continue
        putrock(x,z,s)
    for q in range(150):
        x=r.uniform(-28,18); s=r.choice((.25,.35,.5,.6,.8,1.)); z=13.35+s*.9+r.uniform(0,.9)
        if abs(x)<6.8+s*1.3: continue
        putrock(x,z,s,.12)
    for q in range(150):
        x=r.uniform(-60,60); z=r.uniform(-60,12); s=r.choice((.2,.3,.45,.7,1.1,1.6))
        if -28-s<x<25+s and z>-31: continue
        putrock(x,z,s)
    near=[('pine1',-31.5,5.5,17,.4),('pine2',-35.5,.5,14,2.),('pine3',-29.2,-6.5,20,3.3),('pine1',-38,-9,19,5.),('pine4',-28.6,2.6,7.5,1.),('pine3',25.5,6.,18.5,1.2),('pine2',29.5,1.5,15,.2),('pine1',27.4,-8.,21,2.7),('pine4',23.9,8.6,6.5,4.),('pine2',33.5,8.8,16.5,3.),('pine3',38,-2,20,.9),('pine4',31,11.5,5.5,2.)]
    near+=[('pine1',-22,-23,21,.5),('pine3',-15.5,-26.,18,1.9),('pine2',-9.,-22.5,15.5,4.),('pine1',7.8,-23,19.5,2.2),('pine3',13.5,-20.,22,5.1),('pine2',20,-17.5,17,.3),('pine1',2.,-31,22,3.),('pine3',-28,-19,23,2.6)]
    for q in range(26):
        x=r.uniform(-27,17); 
        if abs(x)>7.5: planttree(r.choice(('bush1','bush2')),x,13.7+r.uniform(0,.8),r.uniform(.45,.95),q,LM)
    for a,x,z,h,q in near: planttree(a,x,z,h,q,LM)
    planttree('aspen1',-7.6,-7.4,7.6,.6,LM,-.06)
    for a,x,z,h in(('bush1',-26.3,8.,1.2),('bush2',-26.6,11.,.9),('bush1',17.6,9.,1.3),('bush2',18.2,5.6,1.),('bush1',17.4,12.,.8),('bush2',-26.4,-1.,1.1),('bush1',22.2,3.6,1.5),('bush1',-9.2,14.2,.8),('bush2',9.4,14.,.7),('bush1',13.2,14.3,.9)): planttree(a,x,z,h,h*7,LM)
    if far:
        k=0
        for q in range(900):
            z=-r.choice((r.uniform(26,60),r.uniform(40,110),r.uniform(90,230))); x=r.uniform(-1,1)*(48-z*.95)
            if z>-44 and -30<x<30 and r.random()<.62: continue
            planttree(r.choice(('pine1','pine2','pine3')),x,z,r.uniform(12,22),r.uniform(0,6.28),LM); k+=1
        for q in range(110):
            x=r.choice((r.uniform(-110,-42),r.uniform(40,120))); z=r.uniform(-26,float(shore(np.array(x)))-4)
            planttree(r.choice(('pine1','pine2','pine3','pine4')),x,z,r.uniform(9,21),r.uniform(0,6.28),LM)
    gm=nt('grass'); k=T(gm[1]); g=k.n('NewGeometry'); c=ramp(k,g.outputs['Random Per Island'],[(0.,'#33391f'),(.45,'#565a30'),(.75,'#7d7446'),(1.,'#9a8a63')]); d=k.n('BsdfDiffuse'); k.l(c,d.inputs[0]); tl=k.n('BsdfTranslucent'); k.l(c,tl.inputs[0]); mx=k.n('MixShader'); mx.inputs[0].default_value=.4; k.l(d.outputs[0],mx.inputs[1]); k.l(tl.outputs[0],mx.inputs[2]); k.l(mx.outputs[0],gm[3].inputs[0]); cl=clumps(gm[0],7,64,.42,1,.26); rr=np.random.default_rng(5)
    n=90000; x=rr.uniform(-60,60,n); z=rr.uniform(-46,16,n); y=ground(x,z); s=z-shore(x); keep=(s<-.1)&(fbm(x,z,7,3,21)+rr.normal(0,.22,n)>-.12)&~((x>-26)&(x<17)&(z>-17)&(z<13.3))&~((x>14)&(x<24.4)&(z>-10)&(z<3.3))&~((np.abs(x)<2)&(z<-14)); scatter(cl,np.stack([x,y-.02,z],1)[keep],smin=.6,smax=1.5)
def world(d=0.,strength=None):
    """d 0: blue evening with a warm horizon. d 1: even, bright cloud"""
    s=C.scene
    for w in list(bpy.data.worlds): bpy.data.worlds.remove(w)
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; t=w.node_tree; t.nodes.clear(); k=T(t); o=k.n('OutputWorld'); b=k.n('Background',Strength=strength if strength is not None else lerp(.95,1.5,d)); g=k.n('NewGeometry').outputs['Incoming']; m=k.n('VectorMath',operation='SCALE'); m.inputs['Scale'].default_value=-1; k.l(g,m.inputs[0]); sp=k.n('SeparateXYZ'); k.l(m.outputs[0],sp.inputs[0])
    up=sp.outputs[2]; c=ramp(k,up,[(0.,'#d8bfa6'),(.1,'#c2b5ac'),(.27,'#8f9aa6'),(.62,'#5f6d7e')]); e=lin('#dfe3e6'); c=mixc(k,float(d),c,'#dfe3e6')
    z=M2(k,'ADD',M2(k,'MAXIMUM',up,0.),.16); uv=comb(k,M2(k,'DIVIDE',sp.outputs[0],z),M2(k,'MULTIPLY',M2(k,'DIVIDE',sp.outputs[1],z),1.7)); cl=noise(k,uv,.62,8,.58,.4); cr=ramp(k,cl,[(.36,'#6d757f'),(.52,'#b9b6b2'),(.66,'#f1e4d6')]); c=mixc(k,.62*(1-d*.75),c,cr,'OVERLAY'); k.l(c,b.inputs[0]); k.l(b.outputs[0],o.inputs[0])
def sun(e,az,el,ang=3.,c='#fff0dc'):
    for o in list(C.scene.objects):
        if o.name.startswith('sun_'): bpy.data.objects.remove(o,do_unlink=True)
    if e<=0: return
    L=bpy.data.lights.new('sun_','SUN'); L.energy=e; L.color=lin(c)[:3]; L.angle=math.radians(ang); o=bpy.data.objects.new('sun_',L); C.collection.objects.link(o); Az=math.radians(az);E=math.radians(el); d=Vector(V((math.sin(Az)*math.cos(E),math.sin(E),math.cos(Az)*math.cos(E)))); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
def fogall(D,c,cap=.93,start=42.,skip=('pg','rglass')):
    """air between the lens and everything else, reflections included. Goes on the solid part of a material only, never on see-through parts"""
    v=lin(c)[:3]
    for m in bpy.data.materials:
        if not m.use_nodes or m.name in skip: continue
        t=m.node_tree; o=next((n for n in t.nodes if n.type=='OUTPUT_MATERIAL'),None)
        if not o or not o.inputs[0].links: continue
        if m.get('fog'): t.nodes['FOGD'].outputs[0].default_value=D; t.nodes['FOGC'].inputs[0].default_value=(*v,1); continue
        k=T(t); dst=o.inputs[0]; src=dst.links[0].from_socket
        if src.node.type=='MIX_SHADER' and src.node.inputs[1].links and src.node.inputs[1].links[0].from_node.type=='BSDF_TRANSPARENT': dst=src.node.inputs[2]; src=dst.links[0].from_socket
        lp=k.n('LightPath'); d=k.n('Value'); d.name='FOGD'; d.outputs[0].default_value=D; e=k.n('Emission'); e.name='FOGC'; e.inputs[0].default_value=(*v,1)
        f=M2(k,'SUBTRACT',1.,M2(k,'EXPONENT',M2(k,'MULTIPLY',M2(k,'DIVIDE',M2(k,'MAXIMUM',M2(k,'SUBTRACT',k.n('CameraData').outputs['View Distance'],start),0.),d.outputs[0]),-1.))); f=M2(k,'MULTIPLY',M2(k,'MINIMUM',f,cap),M2(k,'MAXIMUM',lp.outputs['Is Camera Ray'],lp.outputs['Is Glossy Ray'])); mx=k.n('MixShader'); k.l(f,mx.inputs[0]); k.l(src,mx.inputs[1]); k.l(e.outputs[0],mx.inputs[2]); k.l(mx.outputs[0],dst); m['fog']=1

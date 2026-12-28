from bl import *; import villa, sys, os, json
A='/home/claude/assets/'
EZ=A+'node_modules/@dgreenheck/ez-tree/src/lib/assets/'
# ---------- materials in metres, projected along whichever way a face looks
def surf(k,scale=1.):
    """returns (u,v,pos) sockets: u along the wall, v up, both in metres"""
    g=k.n('NewGeometry'); s=k.n('SeparateXYZ'); 
    if scale!=1:
        m=k.n('VectorMath',operation='SCALE'); m.inputs['Scale'].default_value=scale; k.l(g.outputs['Position'],m.inputs[0]); pos=m.outputs[0]
    else: pos=g.outputs['Position']
    k.l(pos,s.inputs[0]); n=k.n('SeparateXYZ'); k.l(g.outputs['True Normal'],n.inputs[0])
    ax=k.n('Math',operation='ABSOLUTE'); k.l(n.outputs[0],ax.inputs[0]); az=k.n('Math',operation='ABSOLUTE'); k.l(n.outputs[2],az.inputs[0])
    sx=k.n('Math',operation='GREATER_THAN'); k.l(ax.outputs[0],sx.inputs[0]); sx.inputs[1].default_value=.7
    fl=k.n('Math',operation='GREATER_THAN'); k.l(az.outputs[0],fl.inputs[0]); fl.inputs[1].default_value=.7
    def pick(f,a,b):
        m=k.n('Mix',data_type='FLOAT'); k.l(f,m.inputs[0]); k.l(a,m.inputs[2]); k.l(b,m.inputs[3]); return m.outputs[0]
    u=pick(sx.outputs[0],s.outputs[0],s.outputs[1]); v=pick(fl.outputs[0],s.outputs[2],s.outputs[1]); return u,v,pos
def M2(k,op,a,b=None,c=None):
    m=k.n('Math',operation=op)
    for i,x in enumerate((a,b,c)):
        if x is None: continue
        if hasattr(x,'node'): k.l(x,m.inputs[i])
        else: m.inputs[i].default_value=x
    return m.outputs[0]
def ramp(k,f,stops):
    r=k.n('ValToRGB'); k.l(f,r.inputs[0]); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for x,(p,c) in zip(e,stops): x.position=p; x.color=lin(c)
    return r.outputs[0]
def noise(k,pos,sc,det=6,ro=.6,dis=0):
    n=k.n('TexNoise',Scale=sc,Detail=float(det),Roughness=ro,Distortion=float(dis)); k.l(pos,n.inputs['Vector']); return n.outputs[0]
def bump(k,b,h,st,d):
    n=k.n('Bump',Strength=st,Distance=d); k.l(h,n.inputs['Height']); k.l(n.outputs[0],b.inputs['Normal'])
def mixc(k,f,a,b,mode='MIX'):
    m=k.n('Mix',data_type='RGBA',blend_type=mode)
    if hasattr(f,'node'): k.l(f,m.inputs[0])
    else: m.inputs[0].default_value=f
    for i,x in((6,a),(7,b)):
        if hasattr(x,'node'): k.l(x,m.inputs[i])
        else: m.inputs[i].default_value=lin(x)
    return m.outputs[2]
def comb(k,x,y,z=0.):
    c=k.n('CombineXYZ')
    for i,q in enumerate((x,y,z)):
        if hasattr(q,'node'): k.l(q,c.inputs[i])
        else: c.inputs[i].default_value=q
    return c.outputs[0]
def castconcrete(name='castcon',light='#a5a097',dark='#746f68',tw=.2):
    """in-situ concrete: narrow vertical boards, pour lines, tie holes, water stains, pores"""
    m,t,b,_=nt(name); k=T(t); u,v,p=surf(k); g0=k.n('NewGeometry'); s0=k.n('SeparateXYZ'); k.l(g0.outputs['True Normal'],s0.inputs[0]); up=M2(k,'LESS_THAN',M2(k,'ABSOLUTE',s0.outputs[2]),.7) # boards only on upright faces
    bw=.145; bu=M2(k,'DIVIDE',u,bw); bi=M2(k,'FLOOR',bu); bf=M2(k,'FRACT',bu)
    pour=M2(k,'DIVIDE',v,2.75); pi=M2(k,'FLOOR',pour); pf=M2(k,'FRACT',pour)
    wn=k.n('TexWhiteNoise',noise_dimensions='2D'); k.l(comb(k,bi,pi),wn.inputs['Vector']); tone=M2(k,'ADD',M2(k,'MULTIPLY',wn.outputs[0],up),M2(k,'MULTIPLY',M2(k,'SUBTRACT',1.,up),.5))
    grain=noise(k,comb(k,M2(k,'MULTIPLY',u,46.),M2(k,'MULTIPLY_ADD',v,2.2,M2(k,'MULTIPLY',tone,40.))),1.,5,.65,.5)
    big=noise(k,p,.42,7,.62); streak=noise(k,comb(k,M2(k,'MULTIPLY',u,2.4),M2(k,'MULTIPLY',v,.17)),1.,6,.6)
    mott=noise(k,p,7.,6,.7)
    f=M2(k,'ADD',M2(k,'MULTIPLY',tone,tw),M2(k,'ADD',M2(k,'MULTIPLY',big,.42),M2(k,'ADD',M2(k,'MULTIPLY',streak,.34),M2(k,'ADD',M2(k,'MULTIPLY',mott,.14),M2(k,'MULTIPLY',grain,.1)))))
    c=ramp(k,f,[(.36,dark),(.5,'#8d8880'),(.66,light)])
    jt=M2(k,'LESS_THAN',M2(k,'ABSOLUTE',M2(k,'SUBTRACT',bf,.5)),.47); pj=M2(k,'GREATER_THAN',pf,.006)
    jo=M2(k,'MAXIMUM',M2(k,'MULTIPLY',jt,pj),M2(k,'SUBTRACT',1.,up)); c=mixc(k,M2(k,'MULTIPLY',M2(k,'SUBTRACT',1.,jo),.42),c,'#6b665f')
    # tie holes
    hu=M2(k,'SUBTRACT',M2(k,'FRACT',M2(k,'DIVIDE',u,1.16)),.5); hv=M2(k,'SUBTRACT',M2(k,'FRACT',M2(k,'DIVIDE',v,1.375)),.5)
    r=M2(k,'SQRT',M2(k,'ADD',M2(k,'POWER',M2(k,'MULTIPLY',hu,1.16),2.),M2(k,'POWER',M2(k,'MULTIPLY',hv,1.375),2.))); hole=M2(k,'MULTIPLY',M2(k,'LESS_THAN',r,.016),up)
    c=mixc(k,M2(k,'MULTIPLY',hole,.8),c,'#3a3733')
    vor=k.n('TexVoronoi',Scale=30.); k.l(p,vor.inputs['Vector']); pore=M2(k,'LESS_THAN',vor.outputs[0],.075); c=mixc(k,M2(k,'MULTIPLY',pore,.5),c,'#6f6a63')
    k.l(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.78; b.inputs['Specular IOR Level'].default_value=.35
    h=M2(k,'ADD',M2(k,'MULTIPLY',tone,.35),M2(k,'ADD',M2(k,'MULTIPLY',grain,.42),M2(k,'ADD',M2(k,'MULTIPLY',jo,.8),M2(k,'MULTIPLY',M2(k,'ADD',hole,pore),-1.))))
    bump(k,b,h,.55,.006); return m
def wood(name,c,along='v',scale=1.,rough=.5,ring=1.,var=.5):
    """c: dark, mid, light. Each separate board gets its own cut of the tree."""
    m,t,b,_=nt(name); k=T(t); u,v,p=surf(k,scale); g=k.n('NewGeometry').outputs['Random Per Island']
    a,o=(v,u) if along=='v' else (u,v); off=M2(k,'MULTIPLY',g,57.)
    q=comb(k,M2(k,'ADD',M2(k,'MULTIPLY',o,9.*ring),off),M2(k,'ADD',M2(k,'MULTIPLY',a,.55),off),off)
    w=noise(k,q,1.,3,.5,1.2); fig=M2(k,'FRACT',M2(k,'MULTIPLY',w,7.)); fig=M2(k,'ABSOLUTE',M2(k,'SUBTRACT',fig,.5))
    fib=noise(k,comb(k,M2(k,'ADD',M2(k,'MULTIPLY',o,150.),off),M2(k,'MULTIPLY',a,3.),off),1.,4,.7)
    f=M2(k,'ADD',M2(k,'MULTIPLY',fig,.62),M2(k,'ADD',M2(k,'MULTIPLY',fib,.42),M2(k,'MULTIPLY',M2(k,'SUBTRACT',g,.5),var)))
    col=ramp(k,f,[(.12,c[0]),(.42,c[1]),(.8,c[2])]); k.l(col,b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=.4
    bump(k,b,fib,.25,.0015/scale); return m
def stone(name='stone',c=('#8d877c','#a8a196','#beb7ab'),sc=1.):
    m,t,b,_=nt(name); k=T(t); u,v,p=surf(k,sc); g=k.n('NewGeometry').outputs['Random Per Island']
    f=M2(k,'ADD',M2(k,'MULTIPLY',noise(k,p,2.2,9,.68),.75),M2(k,'ADD',M2(k,'MULTIPLY',noise(k,p,45.,4,.7),.2),M2(k,'MULTIPLY',g,.16)))
    k.l(ramp(k,f,[(.38,c[0]),(.55,c[1]),(.75,c[2])]),b.inputs['Base Color']); b.inputs['Roughness'].default_value=.72; bump(k,b,noise(k,p,60.,5,.7),.25,.003); return m
def simple(name,c,rough=.8,metal=0.,sheen=0.,bs=0,bst=.2,sc=1.,var=.08):
    m,t,b,_=nt(name); k=T(t); u,v,p=surf(k,sc); c=lin(c); r=k.n('ValToRGB'); k.l(noise(k,p,3.,7,.62),r.inputs[0]); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.7
    r.color_ramp.elements[0].color=tuple(x*(1-2*var) for x in c[:3])+(1,); r.color_ramp.elements[1].color=c; k.l(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Sheen Weight'].default_value=sheen
    if bs: bump(k,b,noise(k,p,bs,5,.7),bst,.004)
    return m
def realglass(name='rglass',tint=(.93,.955,.945)):
    m,t,b,o=nt(name); k=T(t); tr=k.n('BsdfTransparent'); tr.inputs[0].default_value=(*tint,1); gl=k.n('BsdfGlossy',Roughness=.0); f=k.n('Fresnel'); bf=k.n('NewGeometry').outputs['Backfacing']; k.l(M2(k,'ADD',M2(k,'MULTIPLY',bf,1/1.52),M2(k,'MULTIPLY',M2(k,'SUBTRACT',1.,bf),1.52)),f.inputs['IOR']); mx=k.n('MixShader'); mm=M2(k,'MULTIPLY',f.outputs[0],1.5); k.l(mm,mx.inputs[0]); k.l(tr.outputs[0],mx.inputs[1]); k.l(gl.outputs[0],mx.inputs[2]); k.l(mx.outputs[0],o.inputs[0]); return m
def img(path,nc=False):
    i=bpy.data.images.load(path,check_existing=True)
    if nc: i.colorspace_settings.name='Non-Color'
    return i
def leafcard(name,tex,tint=(1,1,1),trans=.45,sat=.85,hue=.49,val=.65):
    m,t,b,o=nt(name); k=T(t); uv=k.n('UVMap'); im=k.n('TexImage'); im.image=img(tex); k.l(uv.outputs[0],im.inputs[0]); g=k.n('NewGeometry')
    hsv=k.n('HueSaturation'); r=M2(k,'MULTIPLY_ADD',g.outputs['Random Per Island'],.7,val); k.l(r,hsv.inputs['Value']); hsv.inputs['Saturation'].default_value=sat; hsv.inputs['Hue'].default_value=hue; k.l(im.outputs[0],hsv.inputs['Color'])
    tn=k.n('Mix',data_type='RGBA',blend_type='MULTIPLY'); tn.inputs[0].default_value=1; k.l(hsv.outputs[0],tn.inputs[6]); tn.inputs[7].default_value=(*tint,1); c=tn.outputs[2]
    d=k.n('BsdfDiffuse'); k.l(c,d.inputs[0]); tl=k.n('BsdfTranslucent'); k.l(c,tl.inputs[0]); mx=k.n('MixShader'); mx.inputs[0].default_value=trans; k.l(d.outputs[0],mx.inputs[1]); k.l(tl.outputs[0],mx.inputs[2])
    gs=k.n('BsdfGlossy',Roughness=.45); m2=k.n('MixShader'); m2.inputs[0].default_value=.05; k.l(mx.outputs[0],m2.inputs[1]); k.l(gs.outputs[0],m2.inputs[2])
    tr=k.n('BsdfTransparent'); al=k.n('MixShader'); k.l(M2(k,'GREATER_THAN',im.outputs[1],.4),al.inputs[0]); k.l(tr.outputs[0],al.inputs[1]); k.l(m2.outputs[0],al.inputs[2]); k.l(al.outputs[0],o.inputs[0]); return m
def barkmat(name,kind='oak'):
    m,t,b,_=nt(name); k=T(t); uv=k.n('UVMap'); mp=k.n('Mapping'); mp.inputs['Scale'].default_value=(1,.35,1); k.l(uv.outputs[0],mp.inputs[0])
    for nm,nc,s in(('color',0,'Base Color'),('roughness',1,'Roughness')):
        i=k.n('TexImage'); i.image=img(f'{EZ}bark/{kind}_{nm}_1k.jpg',nc); k.l(mp.outputs[0],i.inputs[0]); k.l(i.outputs[0],b.inputs[s])
    i=k.n('TexImage'); i.image=img(f'{EZ}bark/{kind}_normal_1k.jpg',1); k.l(mp.outputs[0],i.inputs[0]); n=k.n('NormalMap'); k.l(i.outputs[0],n.inputs['Color']); k.l(n.outputs[0],b.inputs['Normal']); return m
_tr={}
def treemesh(name,leaf,bark):
    if name in _tr: return _tr[name]
    d=np.load(A+name+'.npz'); out=[]
    for a,mt in(('b',bark),('l',leaf)):
        p=d[a+'p'].astype(float); H=d['bp'][:,1].max(); p=p/H; me=bpy.data.meshes.new(name+a); f=d[a+'i']; me.from_pydata([V(q) for q in p.tolist()],[],f.tolist()); uv=me.uv_layers.new(); li=np.empty(len(me.loops),'i4'); me.loops.foreach_get('vertex_index',li); uv.data.foreach_set('uv',d[a+'u'][li].ravel()); me.materials.append(mt); 
        if a=='b': me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
        me.update(); out.append(me)
    _tr[name]=out; return out
def plant(name,leaf,bark,x,z,h,rot=0,y=0,wide=1.):
    r=[]
    for i,me in enumerate(treemesh(name,leaf,bark)):
        o=bpy.data.objects.new(name,me); C.collection.objects.link(o); o.location=V((x,y,z)); o.rotation_euler.z=rot; o.scale=(h*wide,h*wide,h); o['leaf' if i else 'bark']=1; r.append(o)
    return r
def glb(path,x,z,y=0,h=None,rot=0,keep=None):
    pre=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); new=[o for o in bpy.data.objects if o not in pre]
    ms=[o for o in new if o.type=='MESH']; bpy.context.view_layer.update()
    pts=[o.matrix_world@Vector(c) for o in ms for c in o.bound_box]; lo=Vector([min(p[i] for p in pts) for i in range(3)]); hi=Vector([max(p[i] for p in pts) for i in range(3)])
    s=1 if not h else h/(hi.z-lo.z); e=bpy.data.objects.new('e',None); C.collection.objects.link(e)
    for o in new:
        if o.parent is None: 
            o.parent=e; o.location=o.location-Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z))
    e.scale=(s,)*3; e.location=V((x,y,z)); e.rotation_euler.z=rot
    for o in ms: o['furn']=1
    return e
def dup(e,x,z,y=0,rot=0):
    def cp(o,par):
        n=o.copy(); C.collection.objects.link(n); n.parent=par
        for c in o.children: cp(c,n)
        return n
    n=cp(e,None); n.location=V((x,y,z)); n.rotation_euler.z=rot; return n
def put(name,s,mat,cut=None,dy=0,bevel=0):
    """add a part (solid or list of boards). cut: keep only z<cut and paint the sliced faces"""
    if isinstance(s,list): s=M.compose(s) if hasattr(M,'compose') else None or joinboards(s)
    if cut is not None:
        if isinstance(s,tuple): s=(s[0],s[1])
        else: s=s-box(-500,500,-500,500,cut,500)
    if isinstance(s,tuple): v,f=s
    else:
        if s.is_empty(): return None
        v,f=arrays(s)
    o=mesh(name,v,f,mat)
    if not isinstance(s,tuple):
        import bmesh; b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.dissolve_limit(b,angle_limit=.005,verts=b.verts,edges=b.edges); b.to_mesh(o.data); b.free()
    if bevel: d=o.modifiers.new('b','BEVEL'); d.width=bevel; d.segments=2; d.limit_method='ANGLE'; d.angle_limit=.6
    o.location.z+=dy
    if cut is not None:
        me=o.data; me.materials.append(bpy.data.materials['cutface'])
        for p in me.polygons:
            if p.normal.y<-.99 and abs(me.vertices[p.vertices[0]].co.y+cut)<1e-3: p.material_index=1
    o['part']=name; return o
def joinboards(l,cut=None):
    V_=[];F=[];n=0
    for s in l:
        v,f=arrays(s); V_.append(v); F.append(f+n); n+=len(v)
    return np.concatenate(V_),np.concatenate(F)
def boards(name,l,mat,cut=None,dy=0,bevel=0):
    if cut is not None: l=[b-box(-500,500,-500,500,cut,500) for b in l]; l=[b for b in l if not b.is_empty()]
    if not l: return
    return put(name,joinboards(l),mat,None,dy,bevel) if cut is None else _cutboards(name,l,mat,cut,dy,bevel)
def _cutboards(name,l,mat,cut,dy,bevel):
    o=put(name,joinboards(l),mat,None,dy,bevel); me=o.data; me.materials.append(bpy.data.materials['cutface'])
    for p in me.polygons:
        if p.normal.y<-.99 and abs(me.vertices[p.vertices[0]].co.y+cut)<1e-3: p.material_index=1
    return o
BOOKC=('#d8cfbf','#7d6a55','#3f4144','#a9a396','#8a4b36','#59655c')

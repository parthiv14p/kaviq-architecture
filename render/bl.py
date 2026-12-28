import bpy, math, random, numpy as np, sys
from mathutils import Vector
from geo import *
C=bpy.context
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=C.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=7; c.diffuse_bounces=4; c.glossy_bounces=3; c.transmission_bounces=5; c.transparent_max_bounces=6
    c.caustics_reflective=c.caustics_refractive=False; c.use_adaptive_sampling=True; c.adaptive_threshold=.07
    s.render.use_persistent_data=True; s.render.threads_mode='FIXED'; s.render.threads=2
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    return s
def V(p): return (p[0],-p[2],p[1])
def nt(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear()
    o=t.nodes.new('ShaderNodeOutputMaterial'); b=t.nodes.new('ShaderNodeBsdfPrincipled'); t.links.new(b.outputs[0],o.inputs[0])
    return m,t,b,o
def lin(h): 
    v=[int(h[i:i+2],16)/255 for i in(1,3,5)]; return tuple(x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in v)+(1,)
class T:
    def __init__(s,t): s.t=t
    def n(s,k,**i):
        n=s.t.nodes.new('ShaderNode'+k)
        for a,v in i.items():
            if hasattr(n,a) and not a[0].isupper(): setattr(n,a,v)
            else: n.inputs[a.replace('_',' ')].default_value=v
        return n
    def l(s,a,b): s.t.links.new(a,b)
def concrete(name='concrete',c1='#b9b2a6',c2='#9c9488',board=.6,axis='Z',holes=True):
    m,t,b,_=nt(name); k=T(t); g=k.n('NewGeometry').outputs['Position']
    big=k.n('TexNoise',Scale=.55,Detail=6.,Roughness=.62); k.l(g,big.inputs['Vector'])
    fine=k.n('TexNoise',Scale=38.,Detail=4.,Roughness=.7); k.l(g,fine.inputs['Vector'])
    # board marks: tone steps by height
    sep=k.n('SeparateXYZ'); k.l(g,sep.inputs[0])
    dv=k.n('Math',operation='DIVIDE'); k.l(sep.outputs[axis],dv.inputs[0]); dv.inputs[1].default_value=board
    fl=k.n('Math',operation='FLOOR'); k.l(dv.outputs[0],fl.inputs[0])
    wn=k.n('TexWhiteNoise',noise_dimensions='1D'); k.l(fl.outputs[0],wn.inputs['W'])
    fr=k.n('Math',operation='FRACT'); k.l(dv.outputs[0],fr.inputs[0])
    joint=k.n('Math',operation='LESS_THAN'); k.l(fr.outputs[0],joint.inputs[0]); joint.inputs[1].default_value=.018/board*1.0
    a=k.n('Math',operation='MULTIPLY_ADD'); k.l(wn.outputs[0],a.inputs[0]); a.inputs[1].default_value=.22; k.l(big.outputs[0],a.inputs[2])
    r=k.n('ValToRGB'); k.l(a.outputs[0],r.inputs[0]); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[0].color=lin(c2); r.color_ramp.elements[1].position=.82; r.color_ramp.elements[1].color=lin(c1)
    mx=k.n('Mix',data_type='RGBA',blend_type='MULTIPLY'); k.l(joint.outputs[0],mx.inputs[0]); k.l(r.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(.62,.6,.57,1)
    k.l(mx.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.82
    h=k.n('Math',operation='MULTIPLY_ADD'); k.l(joint.outputs[0],h.inputs[0]); h.inputs[1].default_value=-1.2; k.l(fine.outputs[0],h.inputs[2])
    bp=k.n('Bump',Strength=.35,Distance=.02); k.l(h.outputs[0],bp.inputs['Height']); k.l(bp.outputs[0],b.inputs['Normal'])
    return m
def timber(name='timber',c1='#b59a78',c2='#7c6248',scale=(1.2,1.2,14)):
    m,t,b,_=nt(name); k=T(t); g=k.n('NewGeometry').outputs['Position']
    mp=k.n('Mapping'); mp.inputs['Scale'].default_value=scale; k.l(g,mp.inputs[0])
    n=k.n('TexNoise',Scale=2.2,Detail=8.,Roughness=.65,Distortion=.6); k.l(mp.outputs[0],n.inputs['Vector'])
    r=k.n('ValToRGB'); k.l(n.outputs[0],r.inputs[0]); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[0].color=lin(c2); r.color_ramp.elements[1].position=.72; r.color_ramp.elements[1].color=lin(c1)
    k.l(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.55
    bp=k.n('Bump',Strength=.2,Distance=.01); k.l(n.outputs[0],bp.inputs['Height']); k.l(bp.outputs[0],b.inputs['Normal'])
    return m
def plain(name,c,rough=.8,metal=0,var=.12,scale=3.,bump=.25,fs=60.):
    m,t,b,_=nt(name); k=T(t); g=k.n('NewGeometry').outputs['Position']
    n=k.n('TexNoise',Scale=scale,Detail=8.,Roughness=.65); k.l(g,n.inputs['Vector'])
    r=k.n('ValToRGB'); k.l(n.outputs[0],r.inputs[0]); c=lin(c)
    r.color_ramp.elements[0].position=.3; r.color_ramp.elements[0].color=tuple(x*(1-var*2) for x in c[:3])+(1,); r.color_ramp.elements[1].position=.7; r.color_ramp.elements[1].color=c
    k.l(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if bump:
        f=k.n('TexNoise',Scale=fs,Detail=5.,Roughness=.7); k.l(g,f.inputs['Vector']); bp=k.n('Bump',Strength=bump,Distance=.02); k.l(f.outputs[0],bp.inputs['Height']); k.l(bp.outputs[0],b.inputs['Normal'])
    return m
def water(name='water',c='#1c2422'):
    m,t,b,_=nt(name); k=T(t); b.inputs['Base Color'].default_value=lin(c); b.inputs['Roughness'].default_value=.02; b.inputs['Specular IOR Level'].default_value=1.
    g=k.n('NewGeometry').outputs['Position']; n=k.n('TexNoise',Scale=1.6,Detail=3.); k.l(g,n.inputs['Vector']); bp=k.n('Bump',Strength=.035,Distance=.1); k.l(n.outputs[0],bp.inputs['Height']); k.l(bp.outputs[0],b.inputs['Normal'])
    return m
def glass(name='glass'):
    m,t,b,o=nt(name); k=T(t); tr=k.n('BsdfTransparent'); tr.inputs[0].default_value=(.86,.88,.87,1); gl=k.n('BsdfGlossy',Roughness=.01); f=k.n('Fresnel',IOR=1.5); mx=k.n('MixShader')
    k.l(f.outputs[0],mx.inputs[0]); k.l(tr.outputs[0],mx.inputs[1]); k.l(gl.outputs[0],mx.inputs[2]); k.l(mx.outputs[0],o.inputs[0]); return m
def glow(name,c='#ffd9a3',e=8):
    m,t,b,_=nt(name); b.inputs['Emission Color'].default_value=lin(c); b.inputs['Emission Strength'].default_value=e; return m
def mesh(name,v,f,mat):
    me=bpy.data.meshes.new(name); me.from_pydata([V(p) for p in v],[],[tuple(map(int,q)) for q in f]); me.update()
    o=bpy.data.objects.new(name,me); C.collection.objects.link(o); me.materials.append(mat); return o
def solid(name,m,mat,bevel=0):
    v,f=arrays(m); o=mesh(name,v,f,mat)
    import bmesh; b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.dissolve_limit(b,angle_limit=.01,verts=b.verts,edges=b.edges); b.to_mesh(o.data); b.free()
    if bevel: d=o.modifiers.new('b','BEVEL'); d.width=bevel; d.segments=2; d.limit_method='ANGLE'; d.angle_limit=.6
    return o
def quad(name,pts,mat): return mesh(name,pts,[range(len(pts))],mat)
FIG=[[(-.09,0),(.02,0),(.04,.5),(.05,.82),(.07,.5),(.1,0),(.21,0),(.2,.5),(.19,.95),(.23,1.2),(.25,.85),(.31,.86),(.3,1.25),(.24,1.44),(.1,1.5),(.02,1.45),(-.05,1.3),(-.1,.9),(-.04,.88),(.0,1.15),(-.03,.9),(-.06,.5)]]
def figure(x,y,z,face=0,h=1.0,mat=None,flip=1):
    import mathutils
    pts=[((px-.09)*1.3*h*flip,py*h) for px,py in FIG[0]]
    a=math.radians(face); ca,sa=math.cos(a),math.sin(a)
    q=lambda px,py,t=0:(x+px*ca+t*sa,y+py,z-px*sa+t*ca)
    o=[]
    me=mesh('fig',[q(px,py) for px,py in pts],[range(len(pts))],mat); o.append(me)
    n=20; o.append(mesh('head',[q(.02*h*flip+.105*h*math.cos(i/n*6.2832),1.64*h+.13*h*math.sin(i/n*6.2832),.001) for i in range(n)],[range(n)],mat))
    for m_ in o: m_['fig']=1
    return o
def tree(x,y,z,h=6,r=2.2,seed=1,leaves=5200,mleaf=None,mbark=None,ls=.13):
    rnd=random.Random(seed); npr=np.random.default_rng(seed); v=[];f=[]
    tips=[]
    def limb(p,d,l,w,lev):
        q=p+d*l; 
        a=d.cross(Vector((.3,.2,.9))).normalized(); b=d.cross(a).normalized(); i=len(v)
        for c,ww in((p,w),(q,w*.62)):
            for k in range(6): v.append(tuple(c+(a*math.cos(k*1.0472)+b*math.sin(k*1.0472))*ww))
        for k in range(6): f.append((i+k,i+(k+1)%6,i+6+(k+1)%6,i+6+k))
        if lev==0: tips.append(q); return
        if lev<3: tips.append(q)
        for _ in range(3 if lev>1 else 3):
            nd=(d+Vector((rnd.uniform(-.8,.8),rnd.uniform(-.15,.55),rnd.uniform(-.8,.8)))).normalized(); limb(q,nd,l*rnd.uniform(.6,.82),w*.6,lev-1)
    limb(Vector((x,y,z)),Vector((rnd.uniform(-.08,.08),1,rnd.uniform(-.08,.08))).normalized(),h*.34,h*.017,4)
    o=mesh('bark',v,f,mbark); o['bark']=1
    t=np.array([tuple(p) for p in tips]); idx=npr.integers(0,len(t),leaves); c=t[idx]+npr.normal(0,h*.05,(leaves,3))
    u=npr.normal(size=(leaves,3)); u/=np.linalg.norm(u,axis=1)[:,None]; w=np.cross(u,npr.normal(size=(leaves,3))); w/=np.linalg.norm(w,axis=1)[:,None]
    s=npr.uniform(.6,1.2,(leaves,1))*ls; vv=np.stack([c-u*s,c+w*s*.45,c+u*s,c-w*s*.45],1).reshape(-1,3)
    l=mesh('leaf',vv.tolist(),np.arange(leaves*4).reshape(-1,4).tolist(),mleaf); l['leaf']=1
    return o,l
def leafmat(name='leafm',c='#5d6646'):
    m,t,b,_=nt(name); k=T(t); oi=k.n('NewGeometry'); r=k.n('ValToRGB'); k.l(oi.outputs['Random Per Island'],r.inputs[0]); c=lin(c)
    r.color_ramp.elements[0].color=tuple(x*.55 for x in c[:3])+(1,); r.color_ramp.elements[1].color=tuple(min(1,x*1.5) for x in c[:3])+(1,)
    k.l(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.6; b.inputs['Transmission Weight'].default_value=0
    return m
def light(sun_az,sun_el,strength=4.2,color='#ffe9cd',sky='#dcd6cb',amb=.75,angle=.6,horizon=None):
    s=C.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; t=w.node_tree; t.nodes.clear(); k=T(t)
    o=k.n('OutputWorld'); cam=k.n('Background',Strength=1.); cam.inputs[0].default_value=lin(sky); a=k.n('Background',Strength=amb); a.inputs[0].default_value=lin('#cfd8e2'); lp=k.n('LightPath'); mx=k.n('MixShader')
    g=k.n('TexCoord'); sp=k.n('SeparateXYZ'); k.l(g.outputs['Generated'],sp.inputs[0]); r=k.n('ValToRGB'); k.l(sp.outputs[2],r.inputs[0]); r.color_ramp.elements[0].color=lin(horizon or sky); r.color_ramp.elements[1].color=lin(sky); r.color_ramp.elements[1].position=.55; k.l(r.outputs[0],cam.inputs[0])
    k.l(lp.outputs['Is Camera Ray'],mx.inputs[0]); k.l(a.outputs[0],mx.inputs[1]); k.l(cam.outputs[0],mx.inputs[2]); k.l(mx.outputs[0],o.inputs[0])
    L=bpy.data.lights.new('sun','SUN'); L.energy=strength; L.color=lin(color)[:3]; L.angle=math.radians(angle); ob=bpy.data.objects.new('sun',L); C.collection.objects.link(ob)
    # az measured from +Z (viewer) towards +X
    A=math.radians(sun_az);E=math.radians(sun_el); d=Vector(V((math.sin(A)*math.cos(E),math.sin(E),math.cos(A)*math.cos(E)))); ob.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return ob
def lamp(p,e=60,c='#ffe3c2',size=.5):
    L=bpy.data.lights.new('l','AREA' if size>.3 else 'POINT'); L.energy=e; L.color=lin(c)[:3]
    if L.type=='AREA': L.size=size
    else: L.shadow_soft_size=size
    o=bpy.data.objects.new('l',L); o.location=V(p); C.collection.objects.link(o); o.visible_camera=o.visible_glossy=False; return o
def camera(pos,look,lens=32,level=True,res=(1600,1000),dof=None):
    s=C.scene; c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); C.collection.objects.link(o); s.camera=o; c.lens=lens; c.clip_end=600
    s.render.resolution_x,s.render.resolution_y=res; p=Vector(V(pos)); q=Vector(V(look)); o.location=p; c.sensor_width=36; c.sensor_fit='HORIZONTAL'
    if level:  # keep verticals vertical, as an architectural photographer does
        d=q-p; flat=Vector((d.x,d.y,0)); o.rotation_euler=flat.to_track_quat('-Z','Y').to_euler(); c.shift_y=(d.z/flat.length)*lens/36
    else: o.rotation_euler=(q-p).to_track_quat('-Z','Y').to_euler()
    if dof: c.dof.use_dof=True; c.dof.focus_distance=dof[0]; c.dof.aperture_fstop=dof[1]
    return o
def render(path,spp=64,scale=100):
    s=C.scene; s.cycles.samples=spp; s.render.resolution_percentage=scale; s.render.image_settings.file_format='PNG'; s.render.filepath=path; bpy.ops.render.render(write_still=True)
def flat(name,front,back):
    m,t,b,o=nt(name); k=T(t); g=k.n('NewGeometry'); a=k.n('Emission'); a.inputs[0].default_value=lin(front); c=k.n('Emission'); c.inputs[0].default_value=lin(back); mx=k.n('MixShader'); k.l(g.outputs['Backfacing'],mx.inputs[0]); k.l(a.outputs[0],mx.inputs[1]); k.l(c.outputs[0],mx.inputs[2]); k.l(mx.outputs[0],o.inputs[0]); return m
def swap(mat,skip=()):
    for o in C.scene.objects:
        if o.type=='MESH' and not o.get('fig'):
            o.data.materials.clear(); o.data.materials.append(mat)
def lines(thick=1.3,crease=134):
    s=C.scene; s.render.use_freestyle=True; s.render.line_thickness=1; vl=C.view_layer; vl.use_freestyle=True; fs=vl.freestyle_settings; fs.crease_angle=math.radians(crease)
    for ls in list(fs.linesets): fs.linesets.remove(ls)
    ls=fs.linesets.new('a'); ls.select_silhouette=ls.select_border=ls.select_crease=True; ls.linestyle.thickness=thick; ls.linestyle.color=lin('#222222')[:3]
def raw():
    s=C.scene; s.view_settings.view_transform='Standard'; s.view_settings.look='None'; s.cycles.use_denoising=False; s.cycles.use_adaptive_sampling=False
def hide(key,on=True):
    for o in C.scene.objects:
        if o.get(key): o.hide_render=on
def ortho(kind,cx,cy,w,cut,res,far=200):
    """kind 'plan': looking down, cut at height; 'section': looking back, cut at depth z"""
    s=C.scene; c=bpy.data.cameras.new('o'); o=bpy.data.objects.new('o',c); C.collection.objects.link(o); s.camera=o; c.type='ORTHO'; c.ortho_scale=w; c.clip_start=.001; c.clip_end=far
    s.render.resolution_x,s.render.resolution_y=res; c.sensor_fit='HORIZONTAL'
    if kind=='plan': o.location=V((cx,cut,cy)); o.rotation_euler=(0,0,0)
    else: o.location=V((cx,cy,cut)); o.rotation_euler=(math.pi/2,0,0)

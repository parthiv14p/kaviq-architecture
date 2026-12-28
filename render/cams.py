from vs import *
sm=lambda a,b,x: ease(max(0,min(1,(x-a)/(b-a))))
def aim(p,look,hfov,res,w=1.,roll=0,clip=(.1,3000)):
    """hfov in degrees. w 0: verticals stay vertical (shift lens), 1: plain tilt. Works straight down as well"""
    for o in list(C.scene.objects):
        if o.type=='CAMERA': bpy.data.objects.remove(o,do_unlink=True)
    s=C.scene; c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); C.collection.objects.link(o); s.camera=o; c.sensor_width=36; c.sensor_fit='HORIZONTAL'; c.lens=18/math.tan(math.radians(hfov)/2); c.clip_start,c.clip_end=clip; s.render.resolution_x,s.render.resolution_y=res
    o.location=V(p); return o,c
def rise_cam(u,res):
    tall=res[1]>res[0]; e=ease(u); el0=-5.3 if not tall else -8.5; az=lerp(-20.8 if not tall else -14.,0,sm(.0,.92,u)); 
    W0,W1=(47.,80.) if not tall else (22.5,57.); f0,f1=(65.,11.) if not tall else (34.,8.)
    fov=math.exp(lerp(math.log(f0),math.log(f1),ease(min(1,u*1.0))**1.25)); Wd=lerp(W0,W1,sm(.0,.8,u)); d=Wd/2/math.tan(math.radians(fov)/2)
    T0=(-2.2,4.3,0) if not tall else (-1.2,6.2,0); T1=(-1.6,0,-.6) if not tall else (-2.,0,2.); t=L3(T0,T1,sm(.1,.95,u))
    el=lerp(el0,90,u**1.35*(1-.0) if u<1 else 1); A_,E_=math.radians(az),math.radians(el); p=[t[0]+d*math.sin(A_)*math.cos(E_),t[1]+d*math.sin(E_),t[2]+d*math.cos(A_)*math.cos(E_)]
    floor=LAKE+2.25; lift=max(0,floor-p[1]); p[1]+=lift
    o,c=aim(p,t,fov,res); h=math.hypot(t[0]-p[0],t[2]-p[2]); pa=math.atan2(t[1]-p[1],h); w=sm(.02,.3,u); pitch=pa*w
    o.rotation_euler=(math.pi/2+pitch,0,A_); c.shift_y=math.tan(pa-pitch)*c.lens/36
    return d
def paper_cam(kind,x,y,w,res,e=0,a=0,dist=300,tgt=None,shift=(0,0)):
    """long lens from azimuth a and elevation e: near-parallel, as in a drawing"""
    fov=math.degrees(2*math.atan(w/2/dist)); t=tgt or (x,y,0); A_,E_=math.radians(a),math.radians(e); p=(t[0]+dist*math.sin(A_)*math.cos(E_),t[1]+dist*math.sin(E_),t[2]+dist*math.cos(A_)*math.cos(E_)); o,c=aim(p,t,fov,res,clip=(5,3000)); o.rotation_euler=(math.pi/2-E_,0,A_); c.shift_x,c.shift_y=shift; return o

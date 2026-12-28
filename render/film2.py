"""python film2.py shot=rise n=22 f=0,5 res=1600x900 out=f2w"""
from cams import *
a=dict(x.split('=') for x in sys.argv[1:]); shot=a['shot']; n=int(a.get('n',22)); fr=[int(q) for q in a['f'].split(',')] if 'f' in a else list(range(n)); res=tuple(int(q) for q in a.get('res','1600x900').split('x')); spp=int(a.get('spp',22)); out=a.get('out','f2w'); os.makedirs(out,exist_ok=True); t0=time.time(); tall=res[1]>res[0]
if all(os.path.exists(f'{out}/{shot}-{i:03d}.png') for i in fr) and 'force' not in a: sys.exit()
def setup():
    s=reset(); s.cycles.adaptive_threshold=float(a.get('th','.11')); s.cycles.transparent_max_bounces=24; s.cycles.sample_clamp_indirect=5; s.view_settings.look='AgX - Medium High Contrast'; return s
def light(u):
    d=sm(.12,.78,u); world(d); C.scene.view_settings.exposure=lerp(.55,-.35,d)+.35*math.sin(math.pi*min(1,u/.8)); sun(lerp(0,3.2,sm(.42,.95,u)),-48,46)
    for o in C.scene.objects:
        if o.type=='LIGHT' and not o.name.startswith('sun_'): 
            if 'e0' not in o: o['e0']=o.data.energy
            o.data.energy=o['e0']*lerp(1,.5,d)
def real(u,D):
    light(u); fogall(lerp(110,900,sm(.1,.7,u)),'#8b939b' if u<.3 else '#a9b0b5',start=42+(D-38)*1.02)
    for m in bpy.data.materials:
        q=m.node_tree and m.node_tree.nodes.get('FOGS')
s=setup()
def paper(cuty=None,cutz=None,split=False,trees=True,only=None,lampsW=1.6,block=True):
    global ob
    s.render.film_transparent=True; M_=mats(0); M_['pale']=simple('pale2','#e4e0d6',.8); M_['gravel']=simple('g2','#cfcabf',1,0,0,50,.4); M_['concrete']=castconcrete('cc2','#d2cdc3','#aaa59b',.1)
    vp_=__import__('vs'); vp_._P=vp_._P or vp_.vp.vesper(); q_=vp_._P['approach']; vp_._P['approach']=(halves(q_[0],'z',-19.3)[1],q_[1],q_[2])
    ob=house(M_,cuty=cuty,cutz=cutz,split=split,skip=('dock','piles','fire'),only=only); furnish(cutz=cutz,cuty=cuty)
    if block:
        e=box(-28,24.2,-2.6,-.33,-19.5,16.4)-box(-20.1,-6.9,-2,1,7.1,11.3)-box(9.25,14.15,-2,1,-2.85,-.45)
        if cutz is not None: e=halves(e,'z',cutz)[0]
        add('block',e,simple('blk','#8f8c78',1,0,0,9,.4,.6,.15),0,None,cutz)
        w=box(-28,24.2,-2.61,-.33,16.4,16.42)
    if trees:
        LM={'pine':(leafcard('pp',EZ+'leaves/pine_color.png',(.95,1.,.9),.4,.42,.5,1.05),simple('ptw','#6d6355',.9)),'aspe':(leafcard('ap',EZ+'leaves/aspen_color.png',(1.,1.,.8),.5,.55,.55,.8),simple('atw','#6d6355',.9))}
        for n_,x,z,h,r in(('aspen1',-7.6,-7.4,7.6,.6),('pine1',-26,-17,14,.4),('pine2',-15,-18.4,11.5,2.),('pine3',12.,-17.5,15,1.),('pine2',20.5,-15.5,11,3.),('pine4',22.6,6.5,6,.2),('pine1',-26.6,7.2,8.6,2.2)):
            if cutz is not None and z>cutz: continue
            for o in plant(n_,*LM[n_[:4]],x,z,h,r,-.33): o['layer']=0
    world(1,.95); sun(3.4,-52,42,2.); s.view_settings.exposure=-.25; lamps(lampsW,cutz=cutz,up=1) if lampsW else None
if shot=='axo':
    paper(split=True); base={o:o.location.z for o in s.objects if o.type=='MESH'}
    LIFT2={2:9.,3:18.5}
    for i in fr:
        u=i/(n-1); paper_cam('axo',0,0,lerp(84,104,ease(u)) if not tall else lerp(60,66,ease(u)),res,lerp(31,24,ease(u)),lerp(-40,-30,ease(u)),420,(-1.5,lerp(1.5,10.6,ease(u)) if not tall else lerp(-3,7,ease(u)),-1.5),(-.13 if not tall else 0,-.03 if not tall else -.06))
        for o in base:
            L=o.get('layer') 
            if o.type=='MESH' and L in LIFT2 or o.type=='EMPTY' and False: 
                if o.parent: continue
                o.location.z=base[o]+LIFT2[L]*(sm(.0,.8,u) if L==3 else sm(.18,1,u))
        for o in s.objects:
            if o.get('furn') and o.get('layer')==2:
                r=o
                while r.parent: r=r.parent
                r['l0']=r.get('l0',r.location.z); r.location.z=r['l0']+LIFT2[2]*sm(.18,1,u)
        render(f'{out}/axo-{i:03d}.png',spp); print('F',shot,i,round(time.time()-t0),flush=True)
if shot=='sec':
    for i in fr:
        u=i/(n-1); f=f'{out}/sec-{i:03d}.png'
        if os.path.exists(f) and 'force' not in a: continue
        s=setup(); import film; film._tr.clear(); paper(cutz=lerp(8.4,.55,u),lampsW=6); s.view_settings.exposure=0.; paper_cam('sec',0,0,66 if not tall else 60,res,0,0,420,(-1.8,4.2 if not tall else 3.,0)); render(f,spp); print('F',shot,i,round(time.time()-t0),flush=True)
if shot=='elev':
    paper(lampsW=3.2)
    for i,az in enumerate((0,90,180,270)):
        if i not in fr: continue
        sun(3.4,az-48,40,2.); paper_cam('elev',0,0,72 if not tall else 58,res,0,az,420,(-1.8,5.6,-3)); render(f'{out}/elev-{i:03d}.png',spp); print('F',shot,i,round(time.time()-t0),flush=True)
WALK=[((3.0,1.55,6.6),(1.6,1.65,5.0)),((-17.,1.5,3.),(-15.6,1.5,2.35)),((13.6,4.95,-1.2),(14.6,4.85,-2.6)),((-20.3,1.5,-11.),(-18.9,1.55,-9.6))]; YAW=[(-1.2,0,0),(.6,0,-1.2),(-1.,0,0),(0,0,1.4)]
if shot in('int','walk'):
    import vs; vs.LC='#ffeedb'; M_=mats(1); house(M_); furnish(); sheers(); lamps(4.2); landscape(1); world(.6,1.5); s.view_settings.exposure=.5; fogall(150,'#a5abb0')
    V4=[((2.45,1.6,6.55),(-2.6,2.9,-3.2),86),((-16.4,1.5,2.9),(-9.2,1.25,-1.0),76),((14.0,4.9,-1.5),(17.7,4.4,-8.2),76),((-19.9,1.5,-10.4),(-8.5,3.4,-4.6),76)]
    for i in (fr if shot=='int' else ()):
        p,l,hf=V4[i]; s.view_settings.exposure=(.35,.3,.35,.35)[i]; c=cam(p,l,18/math.tan(math.radians(hf)/2),res); render(f'{out}/int-{i:03d}.png',spp); print('F',shot,i,round(time.time()-t0),flush=True)
if shot=='walk': # a slow step into each room: four rooms, WN frames each, frame number = room*WN+k
    WN=int(a.get('wn',7)); fr=[int(q) for q in a['f'].split(',')] if 'f' in a else list(range(4*WN))
    def walk_at(r,u):
        A,B=WALK[r]; p=tuple(lerp(x,y,u) for x,y in zip(A,B)); l=V4[r][1]; q=1-u; return p,(l[0]+YAW[r][0]*q,l[1]+YAW[r][1]*q,l[2]+YAW[r][2]*q),V4[r][2]
    for i in fr:
        r,k=divmod(i,WN); p,l,hf=walk_at(r,k/(WN-1)); s.view_settings.exposure=(.35,.3,.35,.35)[r]; c=cam(p,l,18/math.tan(math.radians(hf)/2),res); render(f'{out}/walk{r}-{k:03d}.png',spp); print('F',shot,r,k,round(time.time()-t0),flush=True)
def scaffold(h,x0,x1,z0,z1,y0=0.):
    r=[]; nx=max(1,round((x1-x0)/2.4)); lv=[y for y in(2.,4.,6.,8.,10.,12.) if y<h+2.4]; top=(lv[-1] if lv else 2)+1.1; f=lambda *b:r.append(box(*b)); w=.03
    for i in range(nx+1):
        x=x0+(x1-x0)*i/nx
        for z in(z1,z1+.9): f(x-w,x+w,y0,top,z-w,z+w)
    for y in lv:
        f(x0,x1,y-.05,y,z1,z1+.9)
        for d in(.5,1.): f(x0,x1,y+d-.02,y+d+.02,z1+.88,z1+.92)
    for i in range(nx):
        a,b=x0+(x1-x0)*i/nx,x0+(x1-x0)*(i+1)/nx; L=math.hypot(b-a,2.); an=math.degrees(math.atan2(2.,b-a)); r.append(box(0,L,-.018,.018,-.018,.018).rotate([0,0,an]).translate([a,y0,z1+.9]))
    return r
if shot=='build':
    H_=(.06,1.5,3.45,5.2,7.6,99.)
    for i in fr:
        f=f'{out}/build-{i:03d}.png'
        if os.path.exists(f) and 'force' not in a: continue
        s=setup(); import film; film._tr.clear(); M_=mats(0); h=H_[i]
        sk=('gravel','boxgravel','linen','throws','rugs','flame','pend','pendglow','pend2','pend2g','stools','lounger','outtable','art','books')+(('glass','glassU','gableglass','backglass','skin','ceil','side','wingsoffit','boxunder','fins') if i<4 else ('glass','gableglass') if i==4 else ())
        house(M_,cuty=None if h>50 else h,skip=sk); 
        if 0<i<5:
            al=simple('alu','#a9a59c',.5,.4); add('sc1',scaffold(h,-24,-7,3.4,5.6),al,0); add('sc2',scaffold(h+1.5,-4.6,4.6,6,8.5),al,0); add('sc3',scaffold(h+.6,5,20.4,0,2.6),al,0)
        landscape(); D=rise_cam(0.,res); world(.55); s.view_settings.exposure=-.1; fogall(150,'#aab0b4',start=42); render(f,spp); print('F',shot,i,round(time.time()-t0),flush=True)
if shot in('rise','plan1','plan2'):
    M_=mats(1); cy={'plan1':1.35,'plan2':4.95}.get(shot); house(M_,cuty=cy); furnish(cuty=cy); sheers() if not cy else None
    lamps(16) if shot=='rise' else None
    landscape(); 
    if cy: # roof lights off, trees over the house kept clear
        for o in list(s.objects):
            if o.get('leaf') or o.get('bark'):
                x,y,z=o.location.x,o.location.z,-o.location.y
    for i in fr:
        f=f'{out}/{shot}-{i:03d}.png'
        if os.path.exists(f) and 'force' not in a: continue
        u=i/(n-1) if shot=='rise' else 1.; D=rise_cam(u,res); real(u,D)
        for m in bpy.data.materials:
            if m.get('fog'): 
                for nd in m.node_tree.nodes:
                    if nd.type=='MATH' and nd.operation=='SUBTRACT' and nd.inputs[0].links and nd.inputs[0].links[0].from_node.type=='CAMERA': nd.inputs[1].default_value=42+(D-38)*1.02
        render(f,spp); print('F',shot,i,round(time.time()-t0),flush=True)

if shot=='elevink':
    s=setup(); s.render.film_transparent=True; M_=mats(0); house(M_,skip=('dock','piles','fire','flame','approach','joints','gravel','boxgravel','linen','throws','stools','pend','pendglow','side','ceil','stair','wingsoffit','boxunder','oakthings','seats','shelf','rail','poolbox','poolw','plunge','plungew','steps','courtw','bedsoil','skin','fins','balrail','breast','pavers','lounger','outtable')); 
    for o in list(s.objects):
        if o.name.startswith('book'): bpy.data.objects.remove(o,do_unlink=True)
    raw(); fl=flat('fl','#ffffff','#ffffff'); 
    for o in s.objects:
        if o.type=='MESH': 
            for q in o.material_slots: q.material=fl
            if o.get('part') in('glass','glassU','gableglass','backglass'): o.hide_render=True
    w=bpy.data.worlds.new('w'); s.world=w; lines(1.15 if not tall else 1.)
    for i,az in enumerate((0,90,180,270)):
        if i not in fr: continue
        paper_cam('elev',0,0,72 if not tall else 58,res,0,az,420,(-1.8,5.6,-3)); render(f'{out}/elevink-{i:03d}.png',8); print('F',shot,i,round(time.time()-t0),flush=True)

if shot=='day': # the opening view through a day: morning, midday, night. The camera is the hero's
    M_=mats(1); house(M_); furnish(); sheers(); lamps(16); landscape(); D=rise_cam(0.,res); real(0.,D); E0={o.name:o.data.energy for o in s.objects if o.type=='LIGHT'}
    for i in fr:
        d,st,ex,sn,lm,fg,tn=[(.12,1.35,.0,(3.4,-78,11,2.,'#ffb877'),.4,(150,'#cdbcae'),'#ffe9da'),(.22,2.1,-.3,(4.6,-42,44,1.2,'#fff1dd'),.2,(420,'#b3c3d2'),'#c3dcff'),(0.,.30,.45,(.22,40,38,2.,'#9db8ff'),.6,(120,'#1b2636'),'#6f95dd')][i]
        world(d,st); w_=s.world.node_tree; bg=next(n for n in w_.nodes if n.type=='BACKGROUND'); k_=T(w_); sk_=bg.inputs[0].links[0].from_socket; k_.l(mixc(k_,1.,sk_,tn,'MULTIPLY'),bg.inputs[0])
        s.view_settings.exposure=ex; sun(*sn); fogall(fg[0],fg[1],start=42)
        for o in s.objects:
            if o.name in E0: o.data.energy=E0[o.name]*lm
        render(f'{out}/day-{i:03d}.png',spp); print('F',shot,i,round(time.time()-t0),flush=True)

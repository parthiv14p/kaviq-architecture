"""Runs on the PC: renders every job in jobs.json that is not there yet. Safe to stop and start again."""
import bpy,os,sys,time,json,traceback
from mathutils import Matrix
D=os.path.dirname(os.path.abspath(__file__)); L=open(os.path.join(D,'log.txt'),'a',buffering=1); CPU='cpu' in sys.argv
def device():
    s=bpy.context.scene
    if CPU: s.cycles.device='CPU'; return 'CPU'
    p=bpy.context.preferences.addons['cycles'].preferences
    for k in('OPTIX','CUDA'):
        try:
            p.compute_device_type=k; p.get_devices()
            for d in p.devices: d.use=d.type==k
            if any(d.use for d in p.devices): s.cycles.device='GPU'; return k
        except Exception as e: L.write(f'{k} {e}\n')
    raise SystemExit('no gpu')
def tree(kind,n): return bpy.data.materials[n].node_tree if kind=='M' else bpy.context.scene.world.node_tree
def apply(ch):
    s=bpy.context.scene
    for k,v in ch.items():
        p=k.split('|')
        if p[0]=='O': bpy.data.objects[p[1]].matrix_world=Matrix([v[i:i+4] for i in(0,4,8,12)])
        elif p[0]=='L':
            o=bpy.data.objects[p[1]].data; o.energy=v[0]; o.color=v[1:4]
            if hasattr(o,'angle'): o.angle=v[4]
        elif p[0] in 'MW':
            n=tree(p[0],p[1]).nodes[p[2]]
            if p[3][0]=='@': setattr(n,p[3][1:],v)
            else: n.inputs[int(p[3])].default_value=v
        elif p[0]=='CAM':
            s.camera.matrix_world=Matrix([v[0][i:i+4] for i in(0,4,8,12)])
            for a,b in v[1].items(): setattr(s.camera.data,a,b)
        elif p[0]=='EXP': s.view_settings.exposure=v
now=None; state={}
bad=set()
def todo():
    for j in json.load(open(os.path.join(D,'jobs.json'))): # read again every time, so the list can change while this runs
        if j['name']+str(j['w']) not in bad and not os.path.exists(os.path.join(D,'out',*j['name'].split('/'))+f"@{j['w']}.png") and os.path.exists(os.path.join(D,j['blend']+'.blend')): return j
while not os.path.exists(os.path.join(D,'STOP')):
    j=todo()
    if not j: break
    f=os.path.join(D,'out',*j['name'].split('/'))+f"@{j['w']}.png"
    b=os.path.join(D,j['blend']+'.blend')
    t=time.time()
    try:
        bpy.ops.wm.open_mainfile(filepath=b); dev=device(); apply(j['ch']) # a fresh file each time, so changes never add up
        s=bpy.context.scene; r=s.render; r.resolution_x,r.resolution_y=j['w'],j['h']; r.resolution_percentage=100; r.threads_mode='AUTO'; r.use_persistent_data=False
        c=s.cycles; c.samples=j['spp']; c.adaptive_threshold=j['th']; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.transparent_max_bounces=64
        if not CPU: c.denoising_use_gpu=True
        r.image_settings.file_format='PNG'; os.makedirs(os.path.dirname(f),exist_ok=True); r.filepath=f+'.part.png'; bpy.ops.render.render(write_still=True); os.replace(f+'.part.png',f)
        L.write(f"OK {j['name']} {j['w']} {dev} {time.time()-t:.0f}s {time.strftime('%H:%M:%S')}\n")
    except Exception as e: bad.add(j['name']+str(j['w'])); L.write(f"ERR {j['name']} {traceback.format_exc()}\n")
L.write('END '+time.strftime('%H:%M:%S')+'\n')

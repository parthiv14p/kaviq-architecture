"""True depth and water for the still cameras: python depth.py shot=rise|int dst=wide|tall"""
import sys, os
A=dict(x.split('=') for x in sys.argv[1:]); shot,dst=A['shot'],A['dst']; gw,gh=(1920,1080) if dst=='wide' else (720,1280)
sys.argv=['x',f'shot={"rise" if shot=="rise" else "int"}','f=','n=16',f'res={gw}x{gh}','out=t2','force=1']
src=open('film2.py').read().replace("[int(q) for q in a['f'].split(',')] if 'f' in a else list(range(n))","[]").replace("if all(os.path.exists(f'{out}/{shot}-{i:03d}.png') for i in fr) and 'force' not in a: sys.exit()","")
exec(src); import OpenEXR, json; from PIL import Image
for m_ in bpy.data.materials:
    if m_.name.startswith(('rglass','sheer')):
        t_=m_.node_tree; k_=T(t_); d_=k_.n('BsdfDiffuse'); o_=next(q for q in t_.nodes if q.type=='OUTPUT_MATERIAL'); k_.l(d_.outputs[0],o_.inputs[0])
world(1.); vl=C.view_layer; vl.use_pass_position=True; vl.use_pass_z=True; s.cycles.use_denoising=False; s.cycles.use_adaptive_sampling=False; s.cycles.max_bounces=0; s.cycles.filter_width=.01; s.cycles.transparent_max_bounces=40; s.cycles.samples=1
im=s.render.image_settings
if hasattr(im,'media_type'): im.media_type='MULTI_LAYER_IMAGE'
im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='32'; os.makedirs('dep',exist_ok=True)
def shoot(name):
    f='/tmp/d.exr'; s.render.filepath=f; bpy.ops.render.render(write_still=True)
    ch={f'{p.name()}|{k}':v for p in OpenEXR.File(f,separate_channels=True).parts for k,v in p.channels.items()}; g=lambda q:next(v.pixels for k,v in ch.items() if 'Position' in k and k.endswith(q)); P=np.stack([g('X'),g('Y'),g('Z')],-1); Z=next(v.pixels for k,v in ch.items() if 'Depth' in k)
    c=s.camera; R=np.array(c.matrix_world.to_3x3()); z=-((P-np.array(c.matrix_world.translation))@R)[...,2]; z=np.where((Z>5e4)|(np.abs(P).sum(-1)==0),1e6,z); np.savez_compressed(f'dep/{dst}-{name}.npz',z=z.astype('f4'),h=P[...,2].astype('f4'),x=P[...,0].astype('f4'),y=(-P[...,1]).astype('f4'),lens=c.data.lens/36); print('D',dst,name,round(float(np.percentile(z,1)),2),round(float(np.percentile(z,50)),1),flush=True)
if shot=='rise': rise_cam(0.,(gw,gh)); shoot('hero')
else:
    for i in range(4): p,l,hf=WALK[i][1],V4[i][1],V4[i][2]; c=cam(p,l,18/math.tan(math.radians(hf)/2),(gw,gh)); shoot(f'walk{i}')

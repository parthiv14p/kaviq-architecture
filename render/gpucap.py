"""Instead of rendering, writes the scene as a .blend plus, for each further frame, only what changed."""
import bpy,json,os,shutil,re
O='/home/claude/render/gpu'; os.makedirs(O+'/tex',exist_ok=True); base={}; cur=[None]; last=[0]
val=lambda v: list(v) if hasattr(v,'__len__') and not isinstance(v,str) else v
def nodes(t,pre,d):
    for n in t.nodes:
        for i,k in enumerate(n.inputs):
            if hasattr(k,'default_value') and not k.is_linked:
                v=val(k.default_value)
                if isinstance(v,(int,float,list)): d[f'{pre}|{n.name}|{i}']=v
        if n.type=='TEX_SKY':
            for a in('sun_elevation','sun_rotation','sun_intensity','altitude'): 
                if hasattr(n,a): d[f'{pre}|{n.name}|@{a}']=getattr(n,a)
def state():
    s=bpy.context.scene; bpy.context.view_layer.update(); d={}
    for o in s.objects:
        if o.type!='CAMERA': d[f'O|{o.name}']=[x for r in o.matrix_world for x in r] if not o.parent else 0
        if o.type=='LIGHT': d[f'L|{o.name}']=[o.data.energy,*o.data.color,getattr(o.data,'angle',0)]
    for m in bpy.data.materials:
        if m.users and m.node_tree: nodes(m.node_tree,'M|'+m.name,d)
    nodes(s.world.node_tree,'W|w',d)
    c=s.camera; d['CAM']=[[x for r in c.matrix_world for x in r],{k:getattr(c.data,k) for k in('type','lens','ortho_scale','shift_x','shift_y','sensor_width','sensor_fit','clip_start','clip_end')}]
    d['EXP']=s.view_settings.exposure; return d
jobs=[]
def render(path,spp=64,scale=100):
    name=os.path.basename(path)[:-4]; shot=os.environ['SHOT']; s=bpy.context.scene; new=cur[0] is None or os.environ.get('EACH')
    d=state()
    if new:
        bid=os.environ.pop('TAG0',None) or os.environ['TAG']+('-'+name if os.environ.get('EACH') else ''); cur[0]=bid; base.clear(); base.update(d)
        for im in bpy.data.images:
            if im.users and not im.filepath and im.size[0]:
                n=re.sub(r'\W+','_',im.name)+'.png'; g=f'{O}/tex/{n}'
                if not os.path.exists(g): im.filepath_raw=g; im.file_format='PNG'; im.save()
                print('IMG',im.name,im.source,list(im.size),bool(im.packed_file),im.is_float,im.colorspace_settings.name)
                if im.packed_file: im.unpack(method='REMOVE')
                im.source='FILE'; im.filepath='//tex/'+n; continue
            if im.source=='FILE' and im.users and not im.filepath.startswith('//'):
                f=bpy.path.abspath(im.filepath); n=re.sub(r'\W+','_',f.split('/ez')[-1].split('/render/')[-1]).strip('_'); n=re.sub('_(png|jpg|jpeg|exr|hdr|webp)$',r'.\1',n)
                if not os.path.exists(f): print('NOFILE',f); continue
                if not os.path.exists(f'{O}/tex/{n}'): shutil.copy(f,f'{O}/tex/{n}')
                im.filepath='//tex/'+n
        bpy.ops.wm.save_as_mainfile(filepath=f'{O}/{bid}.blend',compress=True,relative_remap=False,copy=True); ch={}
    else:
        ch={k:v for k,v in d.items() if base.get(k)!=v}; miss=set(base)-set(d); extra=set(d)-set(base)
        if miss or extra: # something appeared or left: this frame starts a new file
            cur[0]=None; os.environ['TAG0']=os.environ['TAG']+'-'+name; return render(path,spp,scale)
    jobs.append(dict(blend=cur[0],name=os.environ['TAG'].split('_')[0]+'/'+name,ch=ch)); json.dump(jobs,open(f"{O}/{os.environ['TAG']}.json",'w'))
    print('CAP',name,cur[0],len(ch),sorted({k.split('|')[0]+'|'+(k.split('|')+[''])[1] for k in ch})[:14],flush=True)

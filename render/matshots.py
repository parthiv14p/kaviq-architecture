from vs import *
s=reset(); s.view_settings.look='AgX - Medium High Contrast'; M_=mats(0); X=2.2
for i,(n,e) in enumerate((('zinc',4.2),('cedar',3.6),('concrete',3.4),('oak',3.4),('limestone',3.4))):
    for o in list(s.objects): bpy.data.objects.remove(o,do_unlink=True)
    r=random.Random(i+2)
    if n=='zinc':
        add('a',[box(-3,3,-3,3,-.02,0)],M_['zinc'],0); add('b',[box(-3+k*.45-.012,-3+k*.45+.012,-3,3,0,.032) for k in range(14)],M_['zinc'],0,bevel=.004)
    if n in('cedar','oak'):
        w=.1415 if n=='cedar' else .14; add('a',[box(-3+k*w,-3+k*w+w-.008,-3,3,-.03,r.uniform(-.003,.003)) for k in range(44)],M_[n],0,bevel=.003); add('b',box(-3,3,-3,3,-.05,-.031),M_['dark'],0)
    if n=='concrete': add('a',box(-3,3,-3,3,-.05,0),castconcrete('cx','#c3beb4','#8b867e',.12),0)
    if n=='limestone': add('a',[box(-3.1+k*.9,-3.1+k*.9+.892,-3+j*.6+(k%2)*.3,-3+j*.6+(k%2)*.3+.592,-.03,0) for k in range(7) for j in range(11)],M_['limestone'],0,bevel=.003); add('b',box(-3,3,-3,3,-.05,-.02),M_['joint'],0)
    world(1,.5); sun(e,-64,30,1.2); s.view_settings.exposure=.15
    # a soft shadow of leaves gives the surface some daylight
    LM=leafcard('sh%d'%i,EZ+'leaves/ash_color.png',(1,1,1),0,.5); 
    for o in plant('ash1',LM,simple('sb%d'%i,'#443a30'),-4.6,2.6,6.,1.+i,-3.2): o.visible_camera=False
    c=cam((0,0,6),(0,0,0),18/math.tan(math.asin(X/2/6.1)),(900,1125),False); render(f'mt/v-{n}.png',20)
    s.render.use_persistent_data=False
    from PIL import Image
    im=Image.open(f'mt/v-{n}.png').convert('RGB'); D='/home/claude/site/public/img/mat-'+n; im.save(D+'.webp',quality=80,method=6); im.crop((190,300,710,820)).resize((360,360),Image.LANCZOS).save(D+'-s.webp',quality=80,method=6); print(n,flush=True)

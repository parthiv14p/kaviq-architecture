import json,os,glob; from PIL import Image
S='/home/claude/site/public/film/'; J=json.load(open('maps/motion.json')); O={'wide':{},'tall':{}}
for d in J:
    for s,r in J[d].items():
        W=(960 if s[0]=='w' else 720 if s=='rise' else 480) if d=='wide' else (400 if s in('rise','walk0','walk1','walk2','walk3') else 270); ims=[Image.open(f'maps/{d}/{s}-{i:02d}.m.webp') for i in range(len(r))]; h=round(ims[0].height*W/ims[0].width); ims=[i.resize((W,h),Image.NEAREST) for i in ims]
        sh=Image.new(ims[0].mode,(W,h*len(ims))); [sh.paste(im,(0,k*h)) for k,im in enumerate(ims)]; f=f'{S}{d}/{s}-motion.webp'; sh.save(f,lossless=True,exact=True,quality=100,method=6); O[d][s]=dict(w=W,h=h,r=r); print(d,s,sh.size,os.path.getsize(f)//1024)
json.dump(O,open(S+'motion.json','w'),separators=(',',':'))

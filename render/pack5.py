"""Finished GPU frames -> site. python pack5.py SRC   (SRC holds wide/ and tall/ with name@width.png)"""
import sys,os,glob,re; from PIL import Image
sys.argv,SRC=[sys.argv[0],'none'],sys.argv[1]
src=open('pack4.py').read(); exec(src[:src.index("def builds(")]) # paper(), save(), pencil(), wash()
bs=src[src.index("def builds("):src.index("for d,src,big in")]; exec(bs)
P=S; have={}
for f in glob.glob(SRC+'/*/*@*'):
    if '.part' in f: continue
    d,n=f.split('/')[-2],os.path.basename(f); m=re.match(r'(\w+?)-(\d+)@(\d+)\.(?:png|webp)$',n); have.setdefault((d,m[1],int(m[2])),{})[int(m[3])]=f
os.makedirs(P+'4k',exist_ok=True); done=0
def name(s,i): return f'{s}{i}-00' if s in('int','elev') else (f'{s}-00' if s.startswith('plan') else f'{s}-{i:02d}')
flatpaper=lambda s:s in('axo','sec','elev')
for (d,s,i),w in sorted(have.items()):
    if s=='build': continue
    f=w[max(w)]; o=f'{P}{d}/{name(s,i)}.webp'
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f) and os.environ.get('ALL') is None: continue
    q=86 if flatpaper(s) else 80
    save(f,o,(1920,1080) if d=='wide' else (Image.open(f).size),False,q); done+=1
    if 3840 in w: save(w[3840],f'{P}4k/{name(s,i)}.webp',(3840,2160),False,84 if flatpaper(s) else 78)
print('written',done)
b=[have.get(('wide','build',i)) for i in range(6)]; h=have.get(('wide','rise',0))
if all(b) and h:
    def find(d,s,i,n): return h[max(h)] if s=='rise' else b[i][max(b[i])]
    builds('wide','x',(1920,1080))
for t in('build-07','build-08','build-09'):
    for d in('wide','tall'):
        g=f'{P}{d}/{t}.webp'
        if os.path.exists(g): os.remove(g)
print({k:sum(os.path.getsize(x) for x in glob.glob(P+k+'/*'))//1024 for k in('wide','tall','4k')},'KB')

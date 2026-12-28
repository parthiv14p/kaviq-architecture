"""Exact drawings from the model: walls cut at a height, everything lower seen from above. Metres, x right, z down the page."""
import json, math, random, numpy as np, sys
import vesper as vp; from geo import *
P=vp.vesper(); up=lambda m:m.rotate([90,0,0])
def polys(cs,mn=.004):
    out=[]
    for q in cs.simplify(.012).to_polygons():
        a=np.asarray(q)
        if abs(np.sum(a[:,0]*np.roll(a[:,1],-1)-np.roll(a[:,0],-1)*a[:,1])/2)<mn: continue
        out.append('M'+'L'.join(f'{x:.2f} {-y:.2f}' for x,y in a)+'Z')
    return ''.join(out)
def one(n): s=P[n][0]; return union(s) if isinstance(s,list) else s
def cut(names,y): return polys(union([one(n) for n in names]).rotate([90,0,0]).slice(y))
def below(names,y0,y1,each=False):
    r=[]
    for n in names:
        l=P[n][0]; l=l if isinstance(l,list) else ([l] if not each else l.decompose())
        for m in l:
            q=m^box(-99,99,y0,y1,-99,99)
            if not q.is_empty(): r.append(polys(up(q).project()))
    return ''.join(r)
D={}
D['g']=dict(walls=cut(['tube','back','chimney','wing','partW','base','partE','basecol','partG','breast','kwall'],1.2),glass=cut(['frames','gable'],1.2),
  furn=below(['kitchen','worktop','stools','bench','seats'],.0,1.1,True)+''.join(below([n],0.02,1.2,True) for n in('oakthings','linen','throws','tubs','table') if n in P)+below(['shelf'],0,1.19),
  stair=below(['stair'],0,3.5),rug=below(['rugs'],0,1),out=below(['terrace','court'],-.2,0)+below(['steps','dock','approach'],-3,0),water=below(['poolw','courtw','plungew'],-2,0),lounge=below(['lounger','outtable'],-.1,1.1))
D['f']=dict(walls=cut(['tube','back','chimney','boxcore','partU'],4.75),glass=cut(['framesU','gable'],4.75)+below(['fins','balrail'],3.5,4.6),furn=''.join(below([n],3.52,4.7,True) for n in('oakthings','linen','throws','tubs','bench2')),stair=below(['stair'],2.2,3.5),rug=below(['rugs'],3.5,4.5),roof=below(['wingroof'],3.3,3.7),out=below(['terrace'],-.2,0)+below(['steps','dock','approach'],-3,0),water=below(['poolw','courtw'],-2,0),slab=below(['slab'],3.2,3.5),rail=below(['rail'],3.5,4.6),lounge=below(['lounger','outtable'],-.1,1.1))
D['r']=dict(roof=below(['wingroof','boxroof','skylight'],3.3,8)+below(['chimney'],7,13)+polys(up(one('tube')).project())+'M0 -15.5L0 8.2',seam=''.join(f'M{-4.5} {-15.4+i*.45:.2f}L4.5 {-15.4+i*.45:.2f}' for i in range(0,53)))
# loose furniture that came as ready-made models
def sym(x,z,r,w,d,back=.12):
    c,s=math.cos(r),math.sin(r); q=lambda a,b:f'{x+a*c+b*s:.2f} {z-a*s+b*c:.2f}'; return f'M{q(-w/2,-d/2)}L{q(w/2,-d/2)}L{q(w/2,d/2)}L{q(-w/2,d/2)}ZM{q(-w/2,-d/2+back)}L{q(w/2,-d/2+back)}'
import re
src=open('vs.py').read(); 
G=[(-15.6,1.2,math.pi,0)]+[eval(t,{'math':math}) for t in re.findall(r'\(-?[\d.]+,-?[\d.]+,(?:-?math\.pi|-?[\d.]+),-?[\d.]+\)',src[src.index('for x,z,r,y in(('):src.index('dup(ch,x,z,y,r)')])]
for x,z,r,y in G: D['f' if y>3 else 'g']['lounge' if y==-.03 else 'furn']+=sym(x,z,r,.62,.66)
D['g']['furn']+=sym(2.05,.8,-math.pi/2,2.0,.9,.22)+sym(-.5,4.1,math.pi,2.0,.9,.22); D['f']['furn']+=sym(-2.6,-7.8,math.pi/2,2.,.9,.22)
D['f']['out']=D['f']['out']
# land
sys.argv=['x']; 
import types
ns={}; s0=src[src.index('def shore'):src.index('def rock(')]; exec('import numpy as np\nLAKE=-1.45\n'+s0,ns)
from contourpy import contour_generator
xs=np.linspace(-46,42,400); zs=np.linspace(-54,60,500); X,Z=np.meshgrid(xs,zs); Y=ns['ground'](X,Z); cg=contour_generator(X,Z,Y)
def ln(l,step=2): return ''.join('M'+'L'.join(f'{a:.1f} {b:.1f}' for a,b in q[::step]) for q in l if len(q)>14)
D['land']=dict(shore=ln(cg.lines(-1.45),2),lines=[ln(cg.lines(v),3) for v in(-.9,-.1,.35,.9,1.6,2.4,3.2,4.0,4.8)])
# trees as seen from above, at their true places
tr=eval(re.search(r'near=(\[.*?\])\n',src).group(1))+eval(re.search(r'near\+=(\[.*?\])\n',src).group(1)); r=random.Random(3); t=[]
for n,x,z,h,q in tr:
    R=h*.21; N=22; p='';
    for k in range(N):
        a=k/N*6.2832+r.uniform(-.1,.1); l=R*r.uniform(.72,1.05); p+=f'M{x+.12*l*math.cos(a):.2f} {z+.12*l*math.sin(a):.2f}L{x+l*math.cos(a):.2f} {z+l*math.sin(a):.2f}'
    t.append(p)
D['trees']=''.join(t); p=''
for k in range(26): a=k/26*6.2832; l=1.9*r.uniform(.6,1.); p+=f'M{-7.6+.2*math.cos(a):.2f} {-7.4+.2*math.sin(a):.2f}L{-7.6+l*math.cos(a):.2f} {-7.4+l*math.sin(a):.2f}'
D['tree']=p
json.dump(D,open('/home/claude/site/lib/plan.json','w'),separators=(',',':'))
print({k:({a:len(b) for a,b in v.items()} if isinstance(v,dict) else len(v)) for k,v in D.items()})
# measured areas
A=lambda m,y:up(m).slice(y).area()
print('ground slab',round(A(one('floor'),-.1),1),'first slab',round(A(one('slab'),3.4),1))

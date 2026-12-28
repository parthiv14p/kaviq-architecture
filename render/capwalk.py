import sys,os,json
res,wn,d=sys.argv[1],sys.argv[2],sys.argv[3]
sys.argv=['x','shot=walk',f'wn={wn}',f'res={res}','out=gpu/none','force=1']
src=open('film2.py').read().replace('from cams import *','from cams import *\nimport gpucap\nJ=[]\ndef render(path,spp=64,scale=100):\n    st=gpucap.state(); J.append(dict(blend="wide_int",name="%s/"+os.path.basename(path)[:-4],ch={k:st[k] for k in("CAM","EXP")}))'%d,1)
exec(compile(src,'f','exec')); json.dump(J,open(f'gpu/{d}_walk.json','w')); print('W',len(J),J[0]['name'],J[-1]['name'])

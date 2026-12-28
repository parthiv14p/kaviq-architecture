"""Spots halfway between two frames that neither frame really shows: borrow the nearest background at the same distance or farther."""
import numpy as np, cv2
def fill(m,blend,ua,ub,sa,sb,oa,ob,d,here,va,vb):
    A,B=sa&oa,sb&ob; good=A|B; sky=d>9e5; hole=~np.where(sky,good,(va&oa)|(vb&ob)); n=0 # a floor seen at a flat angle is not hidden
    if not hole.any(): return m,blend
    good=cv2.erode(good.astype('uint8'),np.ones((3,3)))>0; ld=np.log(np.clip(d,.05,1e6)); m=m.copy(); blend=blend.copy()
    edges=np.unique(np.concatenate([np.quantile(ld[hole],np.linspace(0,1,9)),[np.log(9e5)]])); 
    H,W=hole.shape
    for k in range(len(edges)):
        lo=edges[k]; hi=edges[k+1] if k+1<len(edges) else 1e9; h=hole&(ld>=lo)&(ld<hi if k+1<len(edges) else True)
        src=good&(ld>=lo-.06)
        if not h.any() or src.sum()<30: continue
        _,lab=cv2.distanceTransformWithLabels((~src).astype('uint8'),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
        idx=np.zeros(lab.max()+1,int); idx[lab[src]]=np.flatnonzero(src.ravel()); g=idx[lab[h]]; side=A.ravel()[g]
        pa,pb=ua.reshape(-1,2)[g],ub.reshape(-1,2)[g]; hh=here[h]
        m[h]=np.where(side[:,None],2*(hh-pa),2*(pb-hh)); blend[h]=np.where(side,0,255); n+=h.sum()
    return np.clip(m,-460,460),blend.astype('uint8')

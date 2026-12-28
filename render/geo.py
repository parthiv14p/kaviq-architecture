"""Small solid-modelling helpers. Units are metres, Y is up, +Z faces the viewer."""
import numpy as np, manifold3d as m3
M=m3.Manifold
def box(x0,x1,y0,y1,z0,z1): return M.cube([x1-x0,y1-y0,z1-z0]).translate([x0,y0,z0])
def prism(poly,z0,z1):
    """extrude an x,y polygon along z"""
    a=np.array(poly,float)
    if np.sum(a[:,0]*np.roll(a[:,1],-1)-np.roll(a[:,0],-1)*a[:,1])<0: a=a[::-1]
    return m3.CrossSection([a]).extrude(z1-z0).translate([0,0,z0])
def union(l): return M.batch_boolean(l,m3.OpType.Add)
def arrays(m):
    g=m.to_mesh(); return np.asarray(g.vert_properties)[:,:3], np.asarray(g.tri_verts)
def stair(x0,y0,n,run,rise,z0,z1,d=-1,thick=.32):
    """solid flight going down from (x0,y0); d=-1 runs to the left"""
    p=[(x0,y0)]
    x,y=x0,y0
    for i in range(n):
        y-=rise; p.append((x,y)); x+=d*run; p.append((x,y))
    p.append((x,y-thick*.4)); p.append((x-d*run*1.6,y-thick*.4)); p.append((x0,y0-rise-thick*1.6))
    return prism(p,z0,z1)

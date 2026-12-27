"""Draws a carved face of the tower straight from bake_facades.py. python3 plotf.py out.png west -8 8 13 27"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import sys; sys.path.insert(0,ROOT+'/tools')
import bake_facades as b, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, numpy as np
from matplotlib.path import Path; from matplotlib.patches import PathPatch
n=sys.argv[2]; _,_,F,regs,D=b.build(n); x0,x1,y0,y1=map(float,sys.argv[3:7])
fig,a=plt.subplots(figsize=(13,13*(y1-y0)/(x1-x0))); a.set_facecolor('#e8c890')
for d,r in zip(D,regs):
    for p in getattr(r,'geoms',[r]):
        rs=[p.exterior,*p.interiors]; v=np.concatenate([np.array(c.coords) for c in rs]); k=np.concatenate([[1]+[2]*(len(c.coords)-2)+[79] for c in rs]); s=max(.05,1-d*1.4); a.add_patch(PathPatch(Path(v,k),fc=(.9*s,.75*s,.5*s),ec=(.3,.2,.1),lw=.3))
a.set_xlim(x0,x1); a.set_ylim(y0,y1); a.set_aspect('equal'); plt.tight_layout(); fig.savefig(sys.argv[1],dpi=75)
print(D,[round(r.area,1) for r in regs])

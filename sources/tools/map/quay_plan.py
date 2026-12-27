"""Plan of the river bank with heights, roads and piers. Needs the baked grids (near.bin, far.bin). python3 quay_plan.py x0 x1 y0 y1 out.png"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
HERE = os.getcwd()
import sys, json, numpy as np; sys.path.insert(0,ROOT+'/tools'); os.chdir(ROOT)
from frame import *
from collections import Counter
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
S,L,W,I=(raw(k) for k in ('segment','land_use','water','infra'))
near=np.fromfile('data/raw/near.bin','<i2').reshape(512,512)/100
far=np.fromfile('data/raw/far.bin','<i2').reshape(1000,1000)/10
near_=lambda o,R=900:(lambda P:min(np.hypot(p[0],p[1]) for p in P)<R)(o.get('line') or o.get('ring') or [o['pt']])
print(Counter((o.get('class')) for o in S if near_(o)))
print(Counter((o.get('class'),o.get('subtype')) for o in L if near_(o)))
print(Counter((o.get('class'),'ring' if 'ring' in o else 'line' if 'line' in o else 'pt') for o in I if near_(o,1400)))
print(S[0].keys(),L[0].keys(),W[0].keys(),I[0].keys())
x0,x1,v0,v1=map(float,sys.argv[1:5])
fig,ax=plt.subplots(figsize=(14,14*(v1-v0)/(x1-x0)))
ax.imshow(far,extent=(-10000,10000,-10000,10000),vmin=-32,vmax=5,cmap='terrain'); ax.imshow(near,extent=(-512,512,-512,512),vmin=-32,vmax=5,cmap='terrain')
xs=np.linspace(-512,512,512); ax.contour(xs,xs[::-1],near,levels=[-31.9,-31,-30,-28,-26,-24,-20,-15,-10,-5,-2],colors='k',linewidths=.4)
for o in W:
    if 'ring' in o: r=np.array(o['ring']); ax.plot(r[:,0],r[:,1],'b-',lw=1.2)
col=dict(trunk='r',primary='r',secondary='orange',tertiary='gold',residential='w',service='c',footway='m',pedestrian='m',steps='m',path='m',tram='k')
for o in S:
    if 'line' in o and near_(o,2000): l=np.array(o['line']); ax.plot(l[:,0],l[:,1],color=col.get(o.get('class'),'gray'),lw=1.2)
for o in L:
    if o.get('class') in('parking',) and 'ring' in o: r=np.array(o['ring']); ax.fill(r[:,0],r[:,1],color='lime',alpha=.5)
for o in I:
    if o.get('class') in('pier','quay','parking','breakwater','retaining_wall','wall','city_wall') : r=np.array(o.get('ring') or o.get('line') or [o['pt']]); ax.plot(r[:,0],r[:,1],'-',color='deeppink' if o['class']!='city_wall' else 'brown',lw=2)
ax.set_xlim(x0,x1); ax.set_ylim(v0,v1); ax.grid(alpha=.3); ax.set_xticks(np.arange(x0,x1,50)); ax.set_yticks(np.arange(v0,v1,50)); ax.tick_params(labelsize=6); plt.tight_layout(); plt.savefig(os.path.join(HERE,sys.argv[5]),dpi=95)

"""Walls, gates, minarets, bridges and piers in site metres. python3 map.py [x0 x1 y0 y1 name.png]"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import sys; sys.path.insert(0,ROOT+'/tools')
from frame import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.patches import Polygon as P
I,B,W,R,L=(raw(k) for k in('infra','building','water','segment','land'))
def draw(x0,x1,y0,y1,name,sz=14,roads=True):
    f,a=plt.subplots(figsize=(sz,sz*(y1-y0)/(x1-x0)))
    inn=lambda g: max(p[0] for p in g)>x0 and min(p[0] for p in g)<x1 and max(p[1] for p in g)>y0 and min(p[1] for p in g)<y1
    for o in W:
        if 'ring' in o and inn(o['ring']) and o.get('class') in('river','ocean','canal','water','stream'):
            a.add_patch(P(o['ring'],color='#9cf'))
            for h in o['holes']: a.add_patch(P(h,color='white'))
    for o in B:
        if inn(o['ring']): a.add_patch(P(o['ring'],color='#ddd' if 'osqu' not in o.get('name','') and o.get('class')!='mosque' else '#7c7'))
    if roads:
        for o in R:
            if 'line' in o and inn(o['line']) and o.get('class') not in('footway','steps','unknown','path','service'): a.plot(*zip(*o['line']),color='orange' if o.get('class')!='tram' else 'purple',lw=.6)
    for o in I:
        c=o.get('class'); g=o.get('ring') or o.get('line') or [o['pt']]
        if not inn(g): continue
        if c in('city_wall','defensive','watchtower','minaret','sally_port','pier','bridge_support','viaduct','retaining_wall','aqueduct') or (c=='bridge') or c=='wall':
            col=dict(city_wall='r',defensive='k',watchtower='k',minaret='m',sally_port='b',pier='#850',bridge_support='c',viaduct='#070',bridge='#0a0',retaining_wall='#c80',wall='#c8c',aqueduct='r')[c]
            if len(g)==1: a.plot(*g[0],'o',color=col,ms=5)
            elif 'ring' in o: a.add_patch(P(g,fill=False,ec=col,lw=1))
            else: a.plot(*zip(*g),color=col,lw=1.6,ls='-')
        n=o.get('name'); 
        if n and c in('sally_port','minaret','defensive','entrance'): a.text(*g[0],n[:20],fontsize=6)
    a.set_xlim(x0,x1);a.set_ylim(y0,y1);a.set_aspect('equal');a.grid(alpha=.3); f.tight_layout(); f.savefig(WORK+'/'+name,dpi=75); plt.close(f)
if len(sys.argv)>2:
    x0,x1,y0,y1=map(float,sys.argv[1:5]); draw(x0,x1,y0,y1,sys.argv[5])
else:
    draw(-2900,2600,-2500,2700,'m_all.png',18,False)

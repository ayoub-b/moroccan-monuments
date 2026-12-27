"""Cuts across the river bank: heights, roads and walls met every few metres. python3 quay_section.py"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import sys,numpy as np; sys.path.insert(0,ROOT+'/tools'); os.chdir(ROOT)
from frame import *
from shapely.geometry import LineString,Polygon,Point
from shapely.ops import unary_union
W,S,I=raw('water'),raw('segment'),raw('infra')
river=unary_union([Polygon(o['ring'],o.get('holes',[])).buffer(0) for o in W if o.get('class') in('river','ocean') and 'ring' in o])
near=np.fromfile('data/raw/near.bin','<i2').reshape(512,512)/100
def h(u,v):
    i,j=int((512-v)/2),int((u+512)/2); return near[i,j] if 0<=i<512 and 0<=j<512 else np.nan
print(river.geom_type, [round(g.area) for g in getattr(river,'geoms',[river])][:6])
b=max(getattr(river,'geoms',[river]),key=lambda g:g.area).exterior
a0,a1=b.project(Point(345,165)),b.project(Point(-600,1380)); print(b.length,a0,a1, b.is_ccw)
for u,v in [(320,175),(250,195),(180,220),(100,255),(60,275),(0,305),(-60,345),(-110,390),(-150,430),(-200,470),(-240,505),(-300,555),(-380,615),(-450,665)]:
    s=b.project(Point(u,v)); p=np.array(b.interpolate(s).coords[0]); q=np.array(b.interpolate(s+6).coords[0])-np.array(b.interpolate(s-6).coords[0]); q/=np.linalg.norm(q); n=np.array([-q[1],q[0]])
    if river.contains(Point(p+n*8)): n=-n
    ray=LineString([p-n*25,p+n*140]); hit=[]
    for o in S:
        c=o.get('class')
        if 'line' in o and c in('primary','secondary','trunk','tertiary','service','footway','steps','tram','pedestrian','cycleway','path'):
            x=ray.intersection(LineString(o['line']))
            for g in ([x] if x.geom_type=='Point' else getattr(x,'geoms',[])):
                if g.geom_type=='Point': hit.append((round(float(np.dot(np.array(g.coords[0])-p,n)),1),c))
    for o in I:
        if o['class'] in('retaining_wall','wall','city_wall','pier','breakwater'):
            x=ray.intersection(LineString(o.get('ring') or o.get('line') or [(0,0),(0,0)]))
            for g in ([x] if x.geom_type=='Point' else getattr(x,'geoms',[])):
                if g.geom_type=='Point': hit.append((round(float(np.dot(np.array(g.coords[0])-p,n)),1),o['class'].upper()))
    print((u,v),p.round(1),n.round(2)); print('   h',[(d,round(float(h(*(p+n*d))),1)) for d in range(0,110,10)]); print('   ',sorted(hit))

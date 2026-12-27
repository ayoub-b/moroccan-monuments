"""Adds "street" to public/data/quay.json: kerbs, lane lines and crossings of the streets round the esplanade, for whoever walks there with his eyes a hand above the ground.
Centre lines, crossings and buildings are mapped (Overture Maps / OpenStreetMap, ODbL); widths go by the class of the street, as in bake_ground.py. Run after bake_quay.py. Viewer coordinates (x = u, z = -v) in centimetres, stored as steps."""
import sys, json, numpy as np; sys.path.insert(0, 'tools')
from frame import *
from shapely.geometry import LineString, Polygon, Point, box
from shapely.ops import unary_union, nearest_points, linemerge
from shapely.strtree import STRtree
S, I, B, U = (raw(k) for k in ('segment', 'infra', 'building', 'land_use')); rng = np.random.default_rng(12)
WD = dict(trunk=15, primary=12, secondary=11, tertiary=9, residential=7, living_street=6, service=5, unclassified=7)
AREA = box(-345, -295, 330, 345)
# not here: the river road and its ramps (quay.js builds them), the bridge and its approach, the walled precinct
O, T = np.array([-52.5, 354.2]), np.array([-.77384619, .63337357]); N = np.array([-.63337357, -.77384619]); q = lambda s, d: tuple(O + T * s + N * d)
OUT = unary_union([Polygon([q(-150, -60), q(600, -60), q(600, 75), q(-150, 60)]), box(196, -60, 400, 200), Polygon([(-71, 8), (76.5, 8), (76.5, -224), (-71, -224)])]); LAND = AREA.difference(OUT)
lines = [(o['class'], LineString(o['line'])) for o in S if o.get('class') in WD and 'line' in o]; lines = [(c, l) for c, l in lines if l.intersects(AREA)]
road = unary_union([l.buffer(WD[c] / 2, cap_style=1, resolution=6) for c, l in lines]).buffer(1.2).buffer(-2.4).buffer(1.2)
build = unary_union([Polygon(o['ring']).buffer(0) for o in B if 'ring' in o and Polygon(o['ring']).intersects(AREA)])
walls = unary_union([LineString(o['line']) for o in I if o.get('class') in ('wall', 'fence', 'city_wall') and 'line' in o])
road = road.difference(build.buffer(.4)); road = unary_union([p for p in getattr(road, 'geoms', [road]) if p.area > 60])
cross = []
for o in I:
    if o.get('class') != 'crossing' or 'pt' not in o: continue
    p = Point(o['pt']); 
    if not LAND.contains(p): continue
    c, l = min(lines, key=lambda e: e[1].distance(p))
    if l.distance(p) > 3 or c == 'service' or any(np.hypot(p.x - a[0], p.y - a[1]) < 7 for a in cross): continue
    s = l.project(p); a, b = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); t = np.array([b.x - a.x, b.y - a.y]); t /= np.linalg.norm(t); n = np.array([-t[1], t[0]])
    r = LineString([np.array([p.x, p.y]) - n * 14, np.array([p.x, p.y]) + n * 14]).intersection(road); r = min(getattr(r, 'geoms', [r]), key=lambda g: g.distance(p)); e = [(np.array(v) - (p.x, p.y)) @ n for v in r.coords]
    cross.append((p.x, p.y, t[0], t[1], min(e), max(e)))
low = lambda x, y: min([1.] + [max(0., (abs((x - a) * tx + (y - b) * ty) - 1.9) / 1.2) for a, b, tx, ty, e0, e1 in cross if abs((x - a) * -ty + (y - b) * tx) < max(-e0, e1) + 1.5])
kerbs = []; total = 0
for pol in getattr(road, 'geoms', [road]):
    for ring in [pol.exterior, *pol.interiors]:
        L = LineString(ring.coords).simplify(.06).intersection(LAND); L = linemerge(L) if L.geom_type == 'MultiLineString' else L
        for l in getattr(L, 'geoms', [L]):
            if l.length < 3: continue
            C = {0., l.length} | {l.project(Point(c)) for c in l.coords} | set(np.arange(0, l.length, 3.)); C = sorted(C); C = [c for i, c in enumerate(C) if i == 0 or c - C[i - 1] > .35 or c == l.length]; K = []
            for s in C:
                a, b, p = l.interpolate(max(0, s - .4)), l.interpolate(min(l.length, s + .4)), l.interpolate(s); t = np.array([b.x - a.x, b.y - a.y]); t /= np.linalg.norm(t) or 1; n = np.array([-t[1], t[0]])
                if road.contains(Point(p.x + n[0] * .3, p.y + n[1] * .3)): n = -n
                ray = LineString([(p.x + n[0] * .25, p.y + n[1] * .25), (p.x + n[0] * 5, p.y + n[1] * 5)]); w = 2.3
                h = ray.intersection(build); w = min(w, Point(p).distance(h) - .02) if not h.is_empty else w
                h = ray.intersection(road); w = min(w, Point(p).distance(h) / 2) if not h.is_empty else w
                h = ray.intersection(walls); w = min(w, Point(p).distance(h) - .2) if not h.is_empty else w
                K.append((p.x, p.y, n[0], n[1], max(.2, w), .035 + .085 * min(1, low(p.x, p.y))))
            total += l.length; kerbs.append(K)
cm = lambda v: int(round(v * 100)); steps = lambda a: np.vstack([a[:1], np.diff(a, axis=0)]).ravel().tolist()
out = dict(kerb=[], dash=[], cross=[[cm(a), cm(-b), round(tx, 3), round(-ty, 3), cm(e0), cm(e1)] for a, b, tx, ty, e0, e1 in cross], road=[])
for K in kerbs: out['kerb'].append(steps(np.array([[cm(x), cm(-y), round(np.degrees(np.arctan2(-ny, nx))), cm(w), cm(h)] for x, y, nx, ny, w, h in K])))
for pol in getattr(road, 'geoms', [road]):
    pol = pol.intersection(LAND.buffer(6)); 
    for p in getattr(pol, 'geoms', [pol]):
        if p.geom_type == 'Polygon' and p.area > 20: out['road'].append([steps(np.array([[cm(x), cm(-y)] for x, y in r.simplify(.08).coords])) for r in (p.exterior, *p.interiors)])
for c, l in lines:
    if c not in ('trunk', 'primary', 'secondary', 'tertiary'): continue
    for g in getattr(l.intersection(LAND), 'geoms', [l.intersection(LAND)]):
        if g.geom_type != 'LineString' or g.length < 12: continue
        for s in np.arange(5, g.length - 4, 7.5):
            a, b = g.interpolate(s), g.interpolate(s + 3); m = g.interpolate(s + 1.5)
            if any(np.hypot(m.x - x, m.y - y) < 6 for x, y, *_ in cross) or sum(l2.distance(m) < 3.4 for c2, l2 in lines if l2 is not l and l2.project(m) > 1 and l2.project(m) < l2.length - 1) > 0: continue
            out['dash'].append([cm(a.x), cm(-a.y), cm(b.x - a.x), cm(a.y - b.y)])
D = json.load(open('public/data/quay.json')); D['street'] = out; s = json.dumps(D, separators=(',', ':')); open('public/data/quay.json', 'w').write(s)
print('kerb', round(total), 'm in', len(kerbs), 'crossings', len(cross), 'dashes', len(out['dash']), 'roads', len(out['road']), 'street bytes', len(json.dumps(out, separators=(',', ':'))), 'file', len(s))

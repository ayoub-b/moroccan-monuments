"""Adds "street" to public/data/quay.json: kerbs, lane lines and crossings of the streets round the esplanade, for whoever walks there with his eyes a hand above the ground.
Centre lines, crossings and buildings are mapped (Overture Maps / OpenStreetMap, ODbL); widths go by the class of the street, as in bake_ground.py. Run after bake_quay.py. Viewer coordinates (x = u, z = -v) in centimetres, stored as steps."""
import sys, json, numpy as np; sys.path.insert(0, 'tools')
from frame import *
from shapely.geometry import LineString, Polygon, Point, box
from shapely.ops import unary_union, nearest_points, linemerge
from shapely.strtree import STRtree
S, I, B, U = (raw(k) for k in ('segment', 'infra', 'building', 'land_use')); rng = np.random.default_rng(12)
from shy import shy; S = shy(S, B)
WD = dict(trunk=15, primary=12, secondary=11, tertiary=9, residential=7, living_street=6, service=5, unclassified=7)
AREA = box(-345, -295, 330, 345)
# not here: the river road and its ramps (quay.js builds them), the bridge and its approach, the walled precinct
O, T = np.array([-52.5, 354.2]), np.array([-.77384619, .63337357]); N = np.array([-.63337357, -.77384619]); q = lambda s, d: tuple(O + T * s + N * d)
OUT = unary_union([Polygon([q(-150, -60), q(600, -60), q(600, 75), q(-150, 60)]), box(196, -60, 400, 200), Polygon([(-71, 8), (76.5, 8), (76.5, -224), (-71, -224)])]); LAND = AREA.difference(OUT)
lines = [(o['class'], LineString(o['line'])) for o in S if o.get('class') in WD and 'line' in o]; lines = [(c, l) for c, l in lines if l.intersects(AREA)]
# what runs along the deck of the Hassan II bridge is not on the ground
DECK = unary_union([LineString([(q[0] / 10, -q[1] / 10) for q in np.array(d['p'], float).reshape(-1, 5)]).buffer(8.5, cap_style=2) for d in json.load(open('public/data/landmarks.json'))['decks'] if d['n'] in ('A', 'B')])
lines = [(c, g) for c, l in lines for g in getattr(l if l.intersection(DECK).length < 40 else l.difference(DECK), 'geoms', [l if l.intersection(DECK).length < 40 else l.difference(DECK)]) if g.length > 1]
road = unary_union([l.buffer(WD[c] / 2, cap_style=1, resolution=6) for c, l in lines]).buffer(1.2).buffer(-2.4).buffer(1.2)
build = unary_union([Polygon(o['ring']).buffer(0) for o in B if 'ring' in o and Polygon(o['ring']).intersects(AREA)])
walls = unary_union([LineString(o['line']) for o in I if o.get('class') in ('wall', 'fence', 'city_wall') and 'line' in o])
# a street gives way to two metres and more of pavement before the houses, as long as six and a half metres are left to drive on
core = unary_union([l.buffer(min(WD[c], 6.4) / 2, cap_style=1, resolution=6) for c, l in lines]); homes = unary_union([p for p in getattr(build, 'geoms', [build]) if p.area > 60])
road = unary_union([road.difference(homes.buffer(2.4, join_style=2)), core.intersection(road)]).buffer(.8).buffer(-1.6).buffer(.8).difference(build.buffer(.4)); road = unary_union([p for p in getattr(road, 'geoms', [road]) if p.area > 60])
cross = []
# mapped crossings, and one more straight out of each gate of the esplanade that stands open
gates = [Point(l.interpolate(l.project(Point(x, v)))) for x, v in ((-123, -76.6), (-123, -45.1), (93, -74.8)) for l in [min((l for c, l in lines if c != 'service'), key=lambda l: l.distance(Point(x, v)))]]
for p in gates + [Point(o['pt']) for o in I if o.get('class') == 'crossing' and 'pt' in o]: 
    if not LAND.contains(p): continue
    c, l = min(lines, key=lambda e: e[1].distance(p))
    if l.distance(p) > 3 or c == 'service' or any(np.hypot(p.x - a[0], p.y - a[1]) < 7 for a in cross): continue
    s = l.project(p); a, b = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); t = np.array([b.x - a.x, b.y - a.y]); t /= np.linalg.norm(t); n = np.array([-t[1], t[0]])
    r = LineString([np.array([p.x, p.y]) - n * 14, np.array([p.x, p.y]) + n * 14]).intersection(road); r = min(getattr(r, 'geoms', [r]), key=lambda g: g.distance(p)); e = [(np.array(v) - (p.x, p.y)) @ n for v in r.coords]
    h = WD[c] / 2; cross.append((p.x, p.y, t[0], t[1], min(e) if min(e) > -11.5 else -h, max(e) if max(e) < 11.5 else h))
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
                h = ray.intersection(build); w = min(5, Point(p).distance(h) - .02) if not h.is_empty else w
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
# garden paths and the low stone edging between them and the lawns
foot = unary_union([LineString(o['line']).buffer(1.3, cap_style=2, resolution=4) for o in S if o.get('class') == 'footway' and 'line' in o and LineString(o['line']).intersects(AREA) and not (o.get('subclass') or '').startswith('cross')])
foot = foot.difference(unary_union([road.buffer(2.35), build.buffer(.3)])).intersection(LAND.intersection(box(-126, -240, 180, 235))).buffer(-.3).buffer(.3); foot = unary_union([p for p in getattr(foot, 'geoms', [foot]) if p.area > 12])
lawn = unary_union([Polygon(o['ring']).buffer(0) for o in U if 'ring' in o and len(o['ring']) > 3 and o.get('class') in ('grass', 'garden', 'park', 'flowerbed') and Polygon(o['ring']).intersects(AREA)])
out['path'], out['edge'] = [], []; ed = 0
for p in getattr(foot, 'geoms', [foot]):
    out['path'].append([steps(np.array([[cm(x), cm(-y)] for x, y in r.simplify(.06).coords])) for r in (p.exterior, *p.interiors)])
    for r in (p.exterior, *p.interiors):
        L = LineString(r.coords).simplify(.06).intersection(lawn.buffer(.6)).intersection(LAND.buffer(-.6)).difference(road.buffer(2.6)); L = linemerge(L) if L.geom_type == 'MultiLineString' else L
        for l in getattr(L, 'geoms', [L]):
            if l.geom_type != 'LineString' or l.length < 1.5: continue
            C = sorted({l.project(Point(c)) for c in l.coords} | set(np.arange(0, l.length, 2.)) | {0., l.length}); out['edge'].append(steps(np.array([[cm(q.x), cm(-q.y)] for q in (l.interpolate(s) for i, s in enumerate(C) if i == 0 or s - C[i - 1] > .3)]))); ed += l.length
# two metres of tiles along every house, and dry earth in what is left over between the houses of the town: courts, corners, a mapped lawn that houses close in on
rings = lambda G, tol, small: [[steps(np.array([[cm(x), cm(-y)] for x, y in r.simplify(tol).coords])) for r in (p.exterior, *p.interiors)] for p in getattr(G, 'geoms', [G]) if p.geom_type == 'Polygon' and p.area > small]
house = homes.difference(Polygon([(-71, 8), (76.5, 8), (76.5, -224), (-71, -224)])); town = unary_union([box(-345, -295, -117, 345), box(-117, -295, 62, -226)]).difference(OUT)
out['front'] = rings(house.buffer(2.3, join_style=2).difference(unary_union([build.buffer(-.3), road.buffer(.2)])).intersection(town), .05, 1)
kept = [p for p in getattr(lawn, 'geoms', [lawn]) if p.boundary.intersection(build.buffer(.8)).length < .3 * p.boundary.length]
out['plot'] = rings(town.difference(unary_union([build.buffer(-.3), road.buffer(.5), *[p.buffer(.4) for p in kept]])).buffer(-.4).buffer(.4), .15, 6)
for c, l in lines:
    if c not in ('trunk', 'primary', 'secondary', 'tertiary'): continue
    for g in getattr(l.intersection(LAND), 'geoms', [l.intersection(LAND)]):
        if g.geom_type != 'LineString' or g.length < 12: continue
        for s in np.arange(5, g.length - 4, 7.5):
            a, b = g.interpolate(s), g.interpolate(s + 3); m = g.interpolate(s + 1.5)
            if any(np.hypot(m.x - x, m.y - y) < 6 for x, y, *_ in cross) or sum(l2.distance(m) < 3.4 for c2, l2 in lines if l2 is not l and l2.project(m) > 1 and l2.project(m) < l2.length - 1) > 0: continue
            out['dash'].append([cm(a.x), cm(-a.y), cm(b.x - a.x), cm(a.y - b.y)])
D = json.load(open('public/data/quay.json')); D['street'] = out; s = json.dumps(D, separators=(',', ':')); open('public/data/quay.json', 'w').write(s)
print('fronts', len(out['front']), 'plots', len(out['plot']), 'paths', len(out['path']), 'edging', round(ed), 'm; kerb', round(total), 'm in', len(kerbs), 'crossings', len(cross), 'dashes', len(out['dash']), 'roads', len(out['road']), 'street bytes', len(json.dumps(out, separators=(',', ':'))), 'file', len(s))

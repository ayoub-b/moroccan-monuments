"""The fabric of the medina, written into public/data/marrakech/city.json after bake_site.py city; its lanes go to lanes.json.
Inside the walls the map knows the lanes well and the houses badly: most footprints there are loose pieces of roof found by a machine on a satellite picture, so the old town stood as single towers on an empty floor.
Here every block between the mapped lanes is filled the way it really is, wall to wall: large mapped buildings stay, the rest of the block is cut into plots with party walls, long blocks get a blind alley (derb).
Parks, gardens, cemeteries, squares and whatever is green from the satellite stay open. Which house stands on which plot is invented; lanes, blocks, large buildings and open ground are mapped.
usage: bake_site.py city, then bake_medina.py      (once: it works on the houses of the map, not on its own result)"""
import sys, os, json, base64, struct, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frame import *
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import unary_union, split
from shapely.prepared import prep
from shapely import STRtree
FILE = f'{ROOT}/public/data/marrakech/city.json'; rng = np.random.default_rng(1071)
b = base64.b64decode(json.load(open(FILE))); site_ = json.load(open(f'{ROOT}/public/data/marrakech/site.json'))
MED = Polygon(site_['medina']).buffer(0)
recs = []; o = 0
while o < len(b):
    k, g0, g1, h = struct.unpack_from('<HhhH', b, o); R = np.frombuffer(b, '<i2', 2 * k, o + 8).reshape(-1, 2) / 10; recs.append((g0, g1, h, R)); o += 8 + 4 * k
polys = [Polygon(r[3]).buffer(0) for r in recs]; print('before', len(recs))
WIDTH = dict(primary=20, secondary=17, tertiary=11, residential=6.0, unclassified=6.5, living_street=3.6, service=3.0, unknown=2.6, track=3, pedestrian=4.0, footway=2.3, path=2.0, steps=2.6, cycleway=2)
S = [o for o in raw('segment') if o.get('subtype') == 'road' or o.get('class') in WIDTH]; U = raw('land_use')
near_med = lambda L: any(-900 < x < 2300 and -1900 < y < 1800 for x, y in L)
lanes = unary_union([LineString(o['line']).buffer(WIDTH.get(o['class'], 3) / 2, cap_style=2, join_style=1, quad_segs=2) for o in S if near_med(o['line']) and len(o['line']) > 1])
import re   # the lanes the traffic and the carriages keep to (src/marrakech/traffic.js) stay free too
drive = []
for t in open(f'{ROOT}/src/marrakech/traffic.js').read().split('\n')[2:18]:
    q = [(float(a), -float(c)) for a, c in re.findall(r'\[(-?[\d.]+), (-?[\d.]+)\]', t)]; drive += [LineString([a, c]).buffer(3.4) for a, c in zip(q, q[1:]) if 0 < math.dist(a, c) < 160]
lanes = unary_union([lanes, *drive]); OPEN = ('garden', 'grass', 'park', 'village_green', 'orchard', 'farmland', 'golf_course', 'pitch', 'recreation_ground', 'cemetery', 'plaza', 'playground', 'greenfield', 'construction', 'brownfield', 'landfill')
space = [Polygon(o['ring']).buffer(0) for o in U if 'ring' in o and (o['class'] in OPEN or o['class'] == 'pedestrian') and near_med(o['ring'])]
ram = [LineString(w).buffer(5) for w in site_['ramparts'] if len(w) > 1]
hand = [box(-125, -340, 118, 340), box(40, -262, 536, 40)]                          # drawn with care already: monument, gardens, the avenue, the quarter south of the square
SQ = Polygon([(352, -4), (478, -12), (532, -16), (562, 18), (604, 46), (586, 66), (521, 30), (484, 104), (462, 126), (428, 152), (404, 146), (396, 76)]).buffer(7)
cafe = []   # the four houses with cafés on the square (src/marrakech/cafes.js), with a gap at their sides where a cat gets to the lattices
for x, z, a, c, l, d in re.findall(r'x: (-?[\d.]+), z: (-?[\d.]+), t: norm\((-?[\d.]+), (-?[\d.]+)\), l: ([\d.]+), d: ([\d.]+)', open(f'{ROOT}/src/marrakech/cafes.js').read()):
    x, z, a, c, l, d = map(float, (x, z, a, c, l, d)); n = math.hypot(a, c); a /= n; c /= n
    cafe.append(Polygon([(x + u * a - v * c, -(z + u * c + v * a)) for u, v in ((-2.6, 3), (l + 2.6, 3), (l + 2.6, -d - .3), (-2.6, -d - .3))]))
assert len(cafe) == 4
land = MED.difference(unary_union([lanes, *space, *ram, *hand, SQ, *cafe]))
s2 = np.load(f'{RAW}/s2.npz')['a'].astype(float); n2 = s2.shape[1]
def green(x, y):
    i, j = int((10000 - y) / 20000 * n2), int((x + 10000) / 20000 * n2); r, g, bl = s2[:, i, j]; return g > r * .97 and r + g + bl < 420
tree = STRtree(polys)
DERBS = []
def obb(p):
    q = p.minimum_rotated_rectangle
    if q.geom_type != 'Polygon': return None
    c = list(q.exterior.coords); e0, e1 = math.dist(c[0], c[1]), math.dist(c[1], c[2])
    if e0 < e1: c = c[1:4] + [c[1]]; e0, e1 = e1, e0
    return c, e0, e1
def cut(p, wide):
    """across the longer side, near the middle; wide > 0 leaves a bent lane"""
    q = obb(p)
    if not q: return None
    c, L, W = q; ux, uy = (c[1][0] - c[0][0]) / L, (c[1][1] - c[0][1]) / L; vx, vy = -uy, ux
    if (c[2][0] - c[1][0]) * vx + (c[2][1] - c[1][1]) * vy < 0: vx, vy = -vx, -vy
    t = .5 + (rng.random() - .5) * .22; sk = (rng.random() - .5) * .10 * W; pt = lambda a, b_: (c[0][0] + ux * a + vx * b_, c[0][1] + uy * a + vy * b_); m = L * t
    if wide:
        j = (rng.random() - .5) * 9; k = W * (.35 + .3 * rng.random()); line = LineString([pt(m - sk, -3), pt(m, k), pt(m + j, k + 1.5), pt(m + j + sk, W + 3)]); r = p.difference(line.buffer(wide / 2, join_style=2, cap_style=2)); DERBS.append((wide, line.intersection(p)))
    else: r = split(p, LineString([pt(m - sk, -3), pt(m + sk, W + 3)]))
    return [g for g in getattr(r, 'geoms', [r]) if g.geom_type == 'Polygon']
def divide(p, want, out, d=0):
    if p.area < 9: return
    q = obb(p)
    if not q: return
    _, L, W = q
    if d < 14:
        if p.area > want * 16 and W > 30: r = cut(p, 1.9 + .8 * rng.random())
        elif p.area > want * 1.55 and L > 9: r = cut(p, 0)
        else: r = None
        if r and len(r) > 1:
            for g in r: divide(g, want, out, d + 1)
            return
    out.append(p)
wave = [(rng.random() * 6.28, .008 + .012 * rng.random(), rng.random() * 6.28) for _ in range(5)]
quarter = lambda x, y: sum(math.sin((x * math.cos(a) + y * math.sin(a)) * f + q) for a, f, q in wave) / 5
drop = set(); new = []; g_all = lambda i: (recs[i][0], recs[i][1]); kept = blocks = 0; gx = np.array([p.centroid.coords[0] if not p.is_empty else (9e9, 9e9) for p in polys]); from scipy.spatial import cKDTree; KD = cKDTree(gx)
for B in getattr(land, 'geoms', [land]):
    if B.area < 30: continue
    idx = [int(i) for i in tree.query(B) if polys[i].intersection(B).area > .5 * polys[i].area]; cov = sum(polys[i].area for i in idx) / B.area
    if cov > .80: kept += 1; continue
    blocks += 1; c = B.centroid; D = math.hypot(c.x - 250, c.y); want = 105 if D < 700 else 135 if D < 1100 else 210
    big = [i for i in idx if polys[i].area > 330 and D < 1500]; [drop.add(i) for i in idx if i not in big]
    rest = B.difference(unary_union([polys[i] for i in big])) if big else B
    if big: rest = rest.buffer(-.4, join_style=2).buffer(.4, join_style=2)
    for p in getattr(rest, 'geoms', [rest]):
        if p.geom_type != 'Polygon': continue
        L = []; divide(p, want, L)
        for q in L:
            w = q.buffer(-1.1)
            if w.is_empty or q.area < 14: continue
            e = q.representative_point()
            if q.area > 30 and green(e.x, e.y): continue
            q = q.simplify(.15)
            if q.geom_type != 'Polygon': continue
            r = list(q.exterior.coords)[:-1]
            if not q.exterior.is_ccw: r.reverse()
            if not 3 <= len(r) <= 60: continue
            z = .8 * quarter(e.x, e.y); u = rng.random(); h = (3.7 + .8 * rng.random() if u < .13 or q.area < 24 else 9.4 + 2.2 * rng.random() if u > .90 else 5.5 + 3.4 * rng.random()) + z
            near = KD.query((e.x, e.y), 3)[1]; g0 = min(recs[i][0] for i in near); g1 = max(recs[i][1] for i in near); new.append((int(g0), int(g1), int(round(h * 10)), np.array(r)))
# the lanes themselves, for doors, lamps, flowers and bridges (src/marrakech/medina.js): [width in decimetres, x, y, x, y ... in decimetres]
no = unary_union([*hand, SQ]); L = []; mid_ = Point(330, 60).buffer(820)
for w, l in [(WIDTH[o['class']], LineString(o['line'])) for o in S if o['class'] in ('living_street', 'service', 'footway', 'path', 'pedestrian', 'steps', 'residential', 'unknown') and len(o['line']) > 1] + DERBS:
    if not l.intersects(mid_) or not l.intersects(MED): continue
    l = l.intersection(mid_).intersection(MED).difference(no)
    for q in getattr(l, 'geoms', [l]):
        if q.geom_type == 'LineString' and q.length > 6: L.append([round(w * 10)] + [int(round(v * 10)) for c in q.simplify(.2).coords for v in c])
json.dump(L, open(f'{ROOT}/public/data/marrakech/lanes.json', 'w'), separators=(',', ':')); print('lanes', len(L), 'km', round(sum(LineString(np.array(l[1:]).reshape(-1, 2) / 10).length for l in L) / 1000, 1))
print('blocks kept', kept, 'filled', blocks, 'pieces of roof dropped', len(drop), 'houses made', len(new))
out = bytearray()
for g0, g1, h, R in [r for i, r in enumerate(recs) if i not in drop] + new: out += struct.pack('<HhhH', len(R), g0, g1, h) + (R * 10).clip(-32767, 32767).round().astype('<i2').tobytes()
json.dump(base64.b64encode(bytes(out)).decode(), open(FILE, 'w')); print('after', len(recs) - len(drop) + len(new), os.path.getsize(FILE) // 1024, 'KB')

"""public/data/quay.json: the river bank below the Hassan Tower, its traffic and its people. Lines come from Overture Maps / OpenStreetMap (ODbL, data/raw from fetch_overture.py).
Viewer coordinates (x = u, z = -v) in whole decimetres; long lists are stored as steps. Measured: shore, jetties, roads, retaining wall, car parks, footways, landing stages.
Placed by rule with a fixed seed: every parked car, moving car, person, boat, and the levels of the quay (est. from photographs: promenade 3 m above the water)."""
import sys, heapq, numpy as np; sys.path.insert(0, 'tools')
from frame import *
from shapely.geometry import LineString, Polygon, Point, box, MultiPolygon
from shapely.ops import unary_union, linemerge
from shapely.strtree import STRtree
from shapely import affinity
W, S, I, B = (raw(k) for k in ('water', 'segment', 'infra', 'building')); rng = np.random.default_rng(35); out = {}
from shy import shy; S = shy(S, B)
D = lambda q: int(round(q * 10)); near_ = lambda P, r: min(np.hypot(p[0], p[1]) for p in P) < r
def pack(P):                                                              # [x0, z0, dx, dz, ...]
    a = np.round(np.array([(p[0], -p[1]) for p in P]) * 10).astype(int); a[1:] = np.diff(a, axis=0); return a.ravel().tolist()
unit = lambda a, b: (np.subtract(b, a)) / max(1e-6, np.linalg.norm(np.subtract(b, a)))
# ---- the shore. Mapped water, plus a strip of water on both sides of the outer jetty, which the mapped shore (low tide sand) leaves dry
river = unary_union([Polygon(o['ring'], o.get('holes', [])).buffer(0) for o in W if o.get('class') in ('river', 'ocean') and 'ring' in o])
brk = {tuple(np.round(o['ring'][0]).astype(int)): Polygon(o['ring']).buffer(0) for o in I if o['class'] == 'breakwater' and 'ring' in o}
jet = lambda u, v: min(brk.values(), key=lambda p: p.distance(Point(u, v)))
JA, JB = jet(-405, 768), jet(-200, 602); JA2, JB2 = (p.intersection(b).buffer(1.5) for p, b in ((JA, box(-420, 740, -292, 830)), (JB, box(-215, 595, -140, 670))))
wet = river.union(JA.intersection(box(-420, 700, -330, 860)).buffer(34).difference(box(-322, 700, -200, 900))).union(JB2.intersection(box(-215, 595, -166, 660)).buffer(15)).difference(JA2).difference(JB2)
wet = wet.buffer(-1.5).buffer(3).buffer(-1.5).simplify(.5); wet = max(wet.geoms, key=lambda g: g.area) if wet.geom_type != 'Polygon' else wet
AREA = box(-900, -260, 1020, 1480); ring = wet.exterior; ccw = ring.is_ccw
print('shore', round(ring.length), 'holes', len(wet.interiors))
parts = ring.intersection(AREA); parts = linemerge(parts) if parts.geom_type == 'MultiLineString' else parts; parts = list(getattr(parts, 'geoms', [parts]))
parts += [LineString(h.coords) for h in wet.interiors if LineString(h.coords).within(AREA) and LineString(h.coords).length > 25]
# kinds: 0 bare bank with rubble, 1 paved quay behind riprap, 2 jetty or riprap bank, 3 masonry wall of the marina basin, 4 rock and sand under the kasbah
def kind(u, v):
    p = Point(u, v)
    if (JA2.distance(p) < 4) or (JB2.distance(p) < 4): return 2
    if u < -590 and v > 985: return 4
    d = np.array([u + 52.5, v - 354.2]); s = d @ (-.7738, .6334); q = d @ (-.6334, -.7738)
    if q > -35 - max(0, s - 600) * .5 and s > -128 and u > -640 and v < 985 and q < 40 + max(0, s - 500) * .3 and u < 50: return 1
    if 60 < u < 440 and 100 < v < 215: return 2
    if 85 < u < 262 and 340 < v < 440 and v < 480 - .42 * (u - 90): return 2
    if 300 < u < 440 and 262 < v < 330: return 2
    if 160 < u < 480 and 325 < v < 690: return 3
    return 0
out['shore'] = []; tot = {}
for L in parts:
    P = list(L.coords); a = ring.project(Point(P[0])); 
    if len(P) < 2: continue
    # water on the left of the walk, land on the right
    m = L.interpolate(L.length * .37); m2 = L.interpolate(L.length * .37 + .5); t = unit(m.coords[0], m2.coords[0])
    if not wet.contains(Point(m.x - t[1] * .4, m.y + t[0] * .4)): L = LineString(P[::-1])
    n = max(2, int(L.length / 3)); Q = [L.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)]; K = [kind(*q) for q in Q]; i0 = 0
    for i in range(1, n + 1):
        if i == n or K[i] != K[i0]:
            s = LineString(Q[i0:i + 1]).simplify(.45); k = K[i0]
            if s.length > 8: out['shore'].append([k] + pack(s.coords)); tot[k] = tot.get(k, 0) + s.length
            i0 = i
print('shore by kind', {k: round(v) for k, v in tot.items()}, 'pieces', len(out['shore']))
# ---- the works on the Rabat bank: distances from a straight base line, every 10 m: shore, two carriageways, upper road, foot of the town wall
O, T = np.array([-52.5, 354.2]), np.array([-.77384619, .63337357]); N = np.array([-T[1], T[0]]) * (1 if -T[1] < 0 else -1); N = N if N @ (-.63, -.77) > 0 else -N
def cross(s, L, lo=-40, hi=165):
    r = LineString([O + T * s + N * lo, O + T * s + N * hi]); h = []
    for l in L:
        x = r.intersection(l); h += [float((np.array(q.coords[0]) - O - T * s) @ N) for q in ([x] if x.geom_type == 'Point' else getattr(x, 'geoms', [])) if q.geom_type == 'Point']
    return sorted(h)
C_ = lambda *k: [LineString(o['line']) for o in S if o.get('class') in k and 'line' in o and near_(o['line'], 1200)]
prim, trunk = C_('primary'), C_('trunk'); town = [LineString(o.get('ring') or o['line']) for o in I if o['class'] == 'city_wall' and 'pt' not in o and near_(o.get('ring') or o['line'], 900)]; rows = []
for s in range(-260, 621, 10):
    sh = [h for h in cross(s, [LineString(ring.coords)]) if h < 20]; r = [h for h in cross(s, prim) if 15 < h < 160][:2]; w = [h for h in cross(s, town) if h > 40]; t = [h for h in cross(s, trunk) if 36 < h < 62]
    rows.append([D(sh[-1]) if sh else -300, D(r[0]), D(r[1]), D(t[0]) if t and 60 <= s <= 262 else 0, D(w[0]) if w and s > 105 else 0])
out['works'] = dict(o=[D(O[0]), D(-O[1])], t=[round(T[0], 5), round(-T[1], 5)], s0=-260, rows=rows)
print('works', [(-260 + 10 * i, *r) for i, r in enumerate(rows)][::4])
# ---- roads. Mapped one-way lines are drawn the way the traffic goes (checked: their twin carriageway lies on the left in 405 cases of 433)
WIDE = ('trunk', 'primary', 'secondary', 'tertiary'); STREET = ('residential', 'unclassified', 'living_street', 'service'); R = [(o['class'], np.array(o['line'])) for o in S if o.get('class') in WIDE + ('residential', 'unclassified') and 'line' in o and near_(o['line'], 1700)]
big = [(c, l) for c, l in R if c in WIDE]; tree = STRtree([LineString(l) for _, l in big])
def oneway(i):                                                            # +1 along the line, -1 against it, 0 both ways
    c, l = big[i]; L = LineString(l); vote = 0
    for q in np.arange(.5, max(1, L.length // 12)) / max(1, L.length // 12):
        p = np.array(L.interpolate(q, normalized=True).coords[0]); p2 = np.array(L.interpolate(min(L.length, q * L.length + 1)).coords[0]); p1 = np.array(L.interpolate(max(0, q * L.length - 1)).coords[0]); t = unit(p1, p2); n = np.array([-t[1], t[0]])
        ray = LineString([p - n * 26, p + n * 26]); best = None
        for j in tree.query(ray):
            if j == i: continue
            l2 = LineString(big[j][1]); x = ray.intersection(l2)
            for g in ([x] if x.geom_type == 'Point' else getattr(x, 'geoms', [])):
                if g.geom_type != 'Point': continue
                d = float((np.array(g.coords[0]) - p) @ n); s = l2.project(g); t2 = unit(l2.interpolate(max(0, s - 1)).coords[0], l2.interpolate(min(l2.length, s + 1)).coords[0])
                if abs(d) > 3 and abs(t2 @ t) > .92 and (best is None or abs(d) < abs(best)): best = d
        if best is not None: vote += 1 if best > 0 else -1
    return 1 if c != 'tertiary' or vote > 0 else 0
way = {}; G = {}; XY = {}; key = lambda p: (round(p[0], 1), round(p[1], 1))
def edge(a, b, c, both):
    n = int(np.hypot(*(b - a)) // 12) + 1
    if n > 1:
        for i in range(n): edge(a + (b - a) * i / n, a + (b - a) * (i + 1) / n, c, both)
        return
    ka, kb = key(a), key(b); XY[ka], XY[kb] = a, b; l = np.hypot(*(b - a)); G.setdefault(ka, []).append((kb, l, c, both)); G.setdefault(kb, [])
for i, (c, l) in enumerate(big):
    w = oneway(i); way[i] = w
    for a, b in zip(l, l[1:]):
        if w >= 0: edge(a, b, c, w == 0)
        if w <= 0: edge(b, a, c, w == 0)
for c, l in R:
    if c not in WIDE:
        for a, b in zip(l, l[1:]): edge(a, b, c, True); edge(b, a, c, True)
def path(*wp, cl=WIDE):
    full = []; start = None
    for a, b in zip(wp, wp[1:]):
        src = [k for k in G if np.hypot(k[0] - a[0], k[1] - a[1]) < 16 and any(e[2] in cl for e in G[k])] if start is None else [start]; dst = {k for k in XY if np.hypot(k[0] - b[0], k[1] - b[1]) < 14}
        Q = [(0 if start is not None else np.hypot(k[0] - a[0], k[1] - a[1]) * .5, k, None, None) for k in src]; heapq.heapify(Q); seen = {}
        while Q:
            d, k, p, pe = heapq.heappop(Q)
            if k in seen: continue
            seen[k] = (p, pe)
            if k in dst: break
            for (n, l, c, both) in G[k]:
                if c in cl and n not in seen:
                    turn = 0
                    if p is not None: t = unit(XY[p], XY[k]) @ unit(XY[k], XY[n]); turn = 400 if t < -.6 else 20 * (1 - t)
                    heapq.heappush(Q, (d + l + turn, n, k, both))
        else: raise SystemExit(f'no way {a} -> {b}')
        r = []
        while k is not None: r.append((k, seen[k][1])); k = seen[k][0]
        r = r[::-1]; ln = sum(np.hypot(*(XY[p[0]] - XY[q[0]])) for p, q in zip(r, r[1:]))
        if ln > 1.35 * np.hypot(a[0] - b[0], a[1] - b[1]) + 30: print('    detour', a, b, round(ln))
        full += r[1:] if full else r; start = full[-1][0]
    P = [XY[k] for k, _ in full]; both = [bool(b) for _, b in full[1:]]; return P, both
def lane(P, both):                                                        # keep right: 1.9 m off a line shared by two directions; smooth the corners
    o = []; P = [np.array(p) for p in P]; keep = [0] + [i for i in range(1, len(P)) if np.hypot(*(P[i] - P[i - 1])) > .3]; both = [both[max(0, i - 1)] for i in keep]; P = [P[i] for i in keep]; both[0] = both[min(1, len(both) - 1)]
    for i, p in enumerate(P): a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; t = unit(a, b); f = 1.9 if both[i] else 0; o.append(p + np.array([t[1], -t[0]]) * f)
    L = LineString(o); n = max(2, int(L.length / 4)); q = np.array([L.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)])
    for _ in range(3): z = q.copy(); z[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4; q = z
    return q
ROUTES = [('river, seaward', [(140, -330), (182, -140), (224, 50), (150, 115), (-120, 385), (-480, 600), (-600, 745), (-700, 900), (-745, 985)], 9), ('river, inland', [(-755, 985), (-690, 850), (-620, 745), (-480, 590), (-100, 350), (60, 222), (190, 75), (186, 0), (165, -150), (125, -350), (102, -480)], 9),
          ('ramp and bridge', [(-690, 850), (-480, 590), (-300, 500), (-200, 430), (-140, 350), (-20, 215), (100, 100), (250, -12), (378, 85), (518, 335), (640, 480)], 10), ('bridge and avenue, west', [(640, 495), (505, 340), (365, 90), (170, 25), (-60, 262), (-250, 361), (-600, 372), (-900, 372)], 11),
          ('avenue, east', [(-900, 365), (-450, 355), (-200, 345), (-60, 235), (100, 85), (160, -40), (145, -190), (250, -268), (395, -320), (560, -445)], 9), ('esplanade, north', [(-100, -610), (22, -420), (98, -50), (-10, 130), (-160, 222), (-230, -20), (-330, -220), (-560, -340), (-740, -385)], 8),
          ('esplanade, south', [(-740, -395), (-480, -330), (-290, -170), (-185, 100), (-160, 222), (-60, 165), (90, 0), (92, -120), (20, -420), (-100, -605)], 8)]
LM = json.load(open('public/data/landmarks.json')); deck = [np.array(d['p'], float).reshape(-1, 5) for d in LM['decks'] if d['n'] in ('A', 'B')]; lanes = []; cars = []
for name, wp, k in ROUTES:
    try: P, both = path(*wp)
    except SystemExit as e: print('  ', name, e); continue
    q = lane(P, both); lanes.append(q); cars.append(k); L = LineString(q).length; print(f'  {name}: {L:.0f} m, {len(q)} points, shared {np.mean(both):.2f}, beeline {sum(np.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(wp, wp[1:])):.0f}')
def height(q):                                                            # deck level in decimetres where the lane runs on the Hassan II bridge, else null
    h = []
    for u, v in q:
        best = None
        for d in deck:
            a, b = d[:-1], d[1:]; e = b[:, [0, 1]] - a[:, [0, 1]]; p = np.array([u * 10, -v * 10]); t = np.clip(((p - a[:, :2]) * e).sum(1) / (e ** 2).sum(1), 0, 1); r = np.hypot(*(p - a[:, :2] - e * t[:, None]).T); i = int(r.argmin())
            if r[i] < 85 and (best is None or r[i] < best[0]): best = (r[i], a[i, 2] + (b[i, 2] - a[i, 2]) * t[i], max(a[i, 3], b[i, 3]))
        h.append(None if best is None or best[2] == 0 else int(round(best[1])))
    return h
def dense(q):                                                             # a point every 8 m wherever the lane is on the bridge or about to be
    o = [q[0]]
    for a, b in zip(q, q[1:]):
        n = max(1, int(np.ceil(np.hypot(*(b - a)) / 8))); m = np.array([a + (b - a) * i / n for i in range(1, n + 1)]); o += list(m) if n > 1 and sum(v is not None for v in height(m)) > 0 else [b]
    return np.array(o)
# timetable: everything moves at one speed in slots 60 m apart; shift the lanes so that cars meet at crossings as seldom as possible
SLOT = 60.; X = []
for i in range(len(lanes)):
    for j in range(i):
        a, b = lanes[i], lanes[j]; hit = LineString(a).intersection(LineString(b)); d = np.hypot(a[:, None, 0] - b[None, :, 0], a[:, None, 1] - b[None, :, 1]); m = np.argwhere(d < 3.2)
        for g in m: X.append((i, j, g[0] * 4. - g[1] * 4.))
ph = np.zeros(len(lanes)); best = None; X = [(i, j, d) for i, j, d in X]
A_ = np.array([x[0] for x in X], int); B_ = np.array([x[1] for x in X], int); C2 = np.array([x[2] for x in X])
for t in range(6000):
    p = rng.random(len(lanes)) * SLOT if t < 3000 or best is None else (best[1] + rng.normal(0, 5, len(lanes))) % SLOT; g = (C2 - (p[A_] - p[B_])) % SLOT; g = np.minimum(g, SLOT - g); c = float(np.maximum(0, 9 - g).sum())
    if best is None or c < best[0]: best = (c, p)
print('crossing cost', best[0] if best else 0, 'of', len(X)); out['lanes'] = []
for q, k, p in zip(lanes, cars, best[1]):
    h = height(q); n = int(len(q) * 4 // SLOT); fill = sorted(rng.choice(n, min(n, k), replace=False).tolist()); s = LineString(q).simplify(.12); sp = dense(np.array(s.coords)); hh = height(sp); hh = hh if sum(v is not None for v in hh) >= 12 else [None] * len(hh); out['lanes'].append(dict(p=pack(sp), h=hh if any(v is not None for v in hh) else 0, s=round(float(p), 1), n=n, c=fill))
# ---- parked cars [x, z, heading in 1/100 rad, kind]: 0 car, 1 van, 2 bus
houses = [Polygon(o['ring']).buffer(0) for o in B if 'ring' in o and near_(o['ring'], 1000)]; ht = STRtree(houses); lines = [LineString(l) for c, l in R] + C_('tram'); lt = STRtree(lines); parked = []; taken = {}
def free(u, v, a, gap=2.2, road=2.0):
    p = Point(u, v); k = (int(u // 8), int(v // 8))
    if any((u - x) ** 2 + (v - y) ** 2 < gap * gap for i in (-1, 0, 1) for j in (-1, 0, 1) for x, y in taken.get((k[0] + i, k[1] + j), [])): return False
    if any(lines[i].distance(p) < road for i in lt.query(p.buffer(road))): return False
    f = affinity.translate(affinity.rotate(box(-2.3, -1., 2.3, 1.), a, origin=(0, 0), use_radians=True), u, v)
    if any(houses[i].intersects(f) for i in ht.query(f)) or wet.buffer(3).intersects(p): return False
    taken.setdefault(k, []).append((u, v)); return True
def put(u, v, a, vans=.07, **k):
    d = np.hypot(u, v); marina = -760 < u < -560 and 780 < v < 1010
    if -72 < u < 80 and -225 < v < 60 or (not marina and (d > 700 or (d > 420 and v < 330 and rng.random() < .45))) or not free(u, v, a, **k): return
    parked.append((u, v, a, 1 if rng.random() < vans else 0))
lots = [Polygon(o['ring']).buffer(0) for o in I if o['class'] == 'parking' and 'ring' in o and near_(o['ring'], 950)]; aisles = [LineString(o['line']) for o in S if o.get('class') == 'service' and 'line' in o and near_(o['line'], 1000)]
ang = lambda t, flip=.4: float(np.arctan2(t[1], t[0])) + rng.normal(0, .02) + (np.pi if rng.random() < flip else 0)
for P in lots:
    c = P.centroid; e = np.array(P.minimum_rotated_rectangle.exterior.coords); a, b = e[1] - e[0], e[2] - e[1]; (a, b) = (a, b) if np.hypot(*a) > np.hypot(*b) else (b, a); la, lb = np.hypot(*a), np.hypot(*b)
    if lb < 9:                                                            # a strip beside a street: nose to tail, or side by side when deep enough
        t = a / la; n = b / lb; m = e[:4].mean(0); deep = lb > 4.2; step = 2.7 if deep else 5.7
        for s in np.arange(-la / 2 + step * .6, la / 2 - step * .5, step):
            if rng.random() < .6: put(*(m + t * (s + rng.normal(0, .12))), ang(n if deep else t))
        continue
    big_ = P.area > 9000; ins = [g for l in aisles for g in getattr(l.intersection(P), 'geoms', [l.intersection(P)]) if g.length > 14]
    for l in ins:                                                         # rows either side of each aisle, fuller at one end
        g0 = rng.random()
        for s in np.arange(4, l.length - 3, 2.65):
            p, q = (np.array(l.interpolate(x).coords[0]) for x in (s, s + .5)); t = unit(p, q); n = np.array([-t[1], t[0]]); f = (.6 if np.hypot(c.x, c.y) < 700 else .3) * (np.clip(.9 - 2.4 * abs(s / l.length - g0), .02, .7) if big_ else 1)
            for side in (-1, 1):
                if P.contains(Point(p + n * side * 5.4)) and rng.random() < f: put(*(p + n * side * (5.3 + rng.normal(0, .15))), ang(n * side, .35), road=0)
n_lot = len(parked)
q = lanes[0]                                                              # the long row on the river side of the riverside road
L = LineString(q); 
for s in np.arange(0, L.length - 1, 5.5):
    p, p2 = (np.array(L.interpolate(x).coords[0]) for x in (s, s + 1)); t = unit(p, p2)
    if p[0] < 165 and p[0] > -640 and p[1] > 150 and p[1] < 790 and rng.random() < .8: put(*(p + np.array([t[1], -t[0]]) * 5.0), ang(t, 0), vans=.12)
n_riv = len(parked) - n_lot
for c, l in R:
    if c not in ('residential', 'unclassified', 'tertiary'): continue
    L = LineString(l); side_ = rng.random()
    for side in (-1, 1):
        run = rng.random()
        for s in np.arange(9, L.length - 8, 5.7):
            if rng.random() < .16: run = rng.random()
            p, p2 = (np.array(L.interpolate(x).coords[0]) for x in (s, s + .5)); d = np.hypot(*p)
            if d > 620 or run > (.6 if d < 330 else .34) or rng.random() < .15: continue
            t = unit(p, p2); put(*(p + np.array([t[1], -t[0]]) * side * (2.75 if c != 'tertiary' else 3.6)), ang(t, 0 if side > 0 else 1))
print('parked', len(parked), 'in car parks', n_lot, 'by the river', n_riv)
parked.sort(key=lambda p: (p[0] // 60, p[1] // 60)); a = np.array([(D(u), D(-v), int(round(h * 100)) % 628, k) for u, v, h, k in parked]); a[:, :2] = np.diff(a[:, :2], axis=0, prepend=[[0, 0]]); out['parked'] = a.ravel().tolist()
# ---- landing stages: a gangway from the quay to each mapped pontoon
gang = []; pont = []
for o in I:
    if o['class'] != 'pier' or 'ring' not in o: continue
    P = Polygon(o['ring']); c = P.centroid
    if min(np.hypot(c.x - x, c.y - y) for x, y in ((-251, 538), (-484, 708), (-222, 630), (-421, 785))) > 16: continue
    pont.append(P); land = Polygon(wet.exterior.coords).exterior; far_ = max((Point(p) for p in P.exterior.coords), key=lambda p: -land.distance(p)); s = land.project(far_); a = np.array(land.interpolate(s).coords[0]); t = unit(land.interpolate(s - 2).coords[0], land.interpolate(s + 2).coords[0]); n = np.array([-t[1], t[0]]); n = n if wet.contains(Point(a + n * 2)) else -n
    x = LineString([a - n * 2.2, a + n * 14]); g = P.intersection(x); e = a + n * 9
    if not g.is_empty: e = a + n * min(14, max(8.5, a_ if (a_ := float((np.array(g.centroid.coords[0]) - a) @ n)) else 9))
    gang.append([D(v) for v in (*((a - n * 1.6) * [1, -1]), *(e * [1, -1]))])
out['gang'] = gang
# ---- painted fishing boats [x, z, heading, livery]: rafted at the landing stages, in pairs in the stream, under the quay
old = [(b[0] / 10, -b[1] / 10) for b in LM['boats']] + [(b[0] / 10, -b[1] / 10) for b in LM['yachts']]; ways = unary_union([LineString([(c[0] / 10, -c[1] / 10), (c[2] / 10, -c[3] / 10)]).buffer(7) for c in LM['cross']]); spots = []
def boat(u, v, a, gap=4.4):
    f = affinity.translate(affinity.rotate(box(-4.6, -1.5, 4.6, 1.5), a, origin=(0, 0), use_radians=True), u, v)
    if not wet.buffer(-5.2).contains(f) or ways.intersects(f) or any(np.hypot(u - x, v - y) < 7 for x, y in old) or any(q.intersects(f) for q in pont) or any(f.intersects(g) for g in spots): return
    spots.append(f); out.setdefault('boats', []).append([D(u), D(-v), int(round(a * 100)) % 628, int(rng.integers(0, 6))])
for c0, da in (((-262, 566), .2), ((-226, 552), .1), ((-300, 590), -.1), ((-196, 500), .15), ((-140, 470), 0), ((-330, 640), .1), ((-420, 705), .2), ((-90, 420), .1), ((-236, 640), 0), ((-445, 740), .1), ((-520, 800), .1), ((-10, 345), 0), ((-540, 900), .2)):
    a = np.arctan2(T[1], T[0]) + da + rng.normal(0, .12) + (np.pi if rng.random() < .3 else 0); p = np.array(c0) + rng.normal(0, 3, 2); k = 2 if rng.random() < .55 else 1
    for j in range(k): boat(*(p + np.array([-np.sin(a), np.cos(a)]) * 3.3 * j), a + rng.normal(0, .05) * j)
print('boats', len(out['boats']))
# ---- people. Walks: [pace on the map, count, x0, z0, ...]; standing: [x, z, heading, level in dm or 0 for the ground]
walks = []; stand = []
def stroll(P, n): 
    L = LineString(P)
    if L.length > 25: walks.append([n] + pack(L.simplify(.4).coords))
fr = lambda s, d: O + T * s + N * d
bank = [s for s in out['shore'] if s[0] == 1]
def poly(s): a = np.array(s[1:], float).reshape(-1, 2).cumsum(0) / 10; return a * [1, -1]
for s in bank:
    P = poly(s); L = LineString(P); g = L.offset_curve(-5.6 if not wet.contains(L.offset_curve(-5.6).interpolate(.5, normalized=True)) else 5.6, join_style=1); g = max(getattr(g, 'geoms', [g]), key=lambda q: q.length)
    for a in np.arange(0, g.length - 40, 170): stroll([g.interpolate(x).coords[0] for x in np.arange(a, min(g.length, a + 185), 6)], 9)
    for x in np.arange(6, g.length - 4, 1):                               # talkers and anglers along the edge, thick round the landing stage
        p = np.array(g.interpolate(x).coords[0]); w = .030 + .16 * np.exp(-(np.hypot(p[0] + 268, p[1] - 530) / 45) ** 2)
        if rng.random() < w and len(stand) < 120:
            for j in range(rng.integers(1, 5)): q = p + rng.normal(0, 1.5, 2); stand.append([*q, rng.random() * 6.28, 0])
works = np.array(rows, float) / 10; wd = lambda s, k: float(np.interp(s, np.arange(-260, 621, 10), works[:, k]))
stroll([fr(s, wd(s, 1) - 8.0) for s in range(-110, 80, 10)], 7); stroll([fr(s, wd(s, 1) - 8.0) for s in range(80, 270, 10)], 9)
stroll([fr(s, wd(s, 3) - 5.4) for s in range(66, 236, 10)], 8); stroll([fr(s, wd(s, 3) + 5.0) for s in range(66, 236, 10)], 5)
for J, n in ((JA2, 7), (JB2, 5)):
    e = np.array(J.minimum_rotated_rectangle.exterior.coords); a, b = e[1] - e[0], e[2] - e[1]; (a, b) = (a, b) if np.hypot(*a) > np.hypot(*b) else (b, a); m = e[:4].mean(0); stroll([m + a * f for f in (-.4, 0, .4)], n)
    for i in range(16): stand.append([*(m + a * (rng.random() - .5) * .8 + b * (rng.random() - .5) * .3), rng.random() * 6.28, 0])
P = pont[int(np.argmin([p.centroid.distance(Point(-251, 538)) for p in pont]))].buffer(-.5); k = 0
while k < 22:
    p = np.array([rng.uniform(-277, -228), rng.uniform(520, 556)])
    if P.contains(Point(p)): stand.append([*p, rng.random() * 6.28, -315]); k += 1
foot = [np.array(o['line']) for o in S if o.get('class') in ('footway', 'pedestrian') and 'line' in o and near_(o['line'], 520)]; foot = [l for l in foot if LineString(l).length > 55 and not LineString(l).intersects(box(-72, -226, 80, 12)) and not wet.intersects(LineString(l)) and LineString(l).distance(LineString(P.exterior.coords)) > 60]
for i in rng.permutation(len(foot))[:16]: stroll(foot[i], int(rng.integers(2, 5)))
out['walks'] = walks; out['stand'] = [[D(u), D(-v), int(h * 100), y] for u, v, h, y in stand]; print('walks', len(walks), sum(w[0] for w in walks), 'walkers; standing', len(stand))
json.dump(out, open('public/data/quay.json', 'w'), separators=(',', ':')); print(os.path.getsize('public/data/quay.json') // 1024, 'KB', {k: len(json.dumps(v)) // 1024 for k, v in out.items()})
import subprocess; subprocess.run([sys.executable, 'tools/bake_street.py'], check=True)   # the streets are written into the same file

"""public/data/kasbah.json: the Kasbah of the Udayas. Footprints, lanes, walls, garden beds, paths and steps: OpenStreetMap through Overture Maps (ODbL, data/raw/*.json).
Heights are not published: the 20 m ground model is drawn down by the river, so levels inside the walls are set here by hand (LEVEL), after photographs and the mapped flights of steps; est. everywhere.
Site frame, x = u, z = -v, metres; whole centimetres in the file. The ground is a net of triangles; the third number of a point is its own height, the fourth how much of it counts (100 = all, 0 = the old ground)."""
import sys, os, json, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frame import *
import shapely
from shapely.geometry import Polygon, LineString, Point, MultiPolygon, box
from shapely.ops import unary_union, linemerge
I, B, W, S, U, L = (raw(k) for k in ('infra', 'building', 'water', 'segment', 'land_use', 'land'))
xz = lambda P: [(round(p[0], 2), round(-p[1], 2)) for p in P]
AREA = [(-822,-1008),(-800,-1006),(-772,-1004),(-744,-1008),(-742,-1036),(-738,-1062),(-722,-1074),(-706,-1084),(-700,-1098),(-700,-1120),(-694,-1142),(-672,-1180),(-654,-1196),(-634,-1240),(-632,-1262),(-626,-1290),(-606,-1322),(-590,-1350),(-584,-1385),(-590,-1412),(-606,-1432),(-626,-1446),(-652,-1438),(-690,-1422),(-694,-1404),(-735,-1381),(-800,-1352),(-838,-1336),(-872,-1322),(-890,-1300),(-893,-1283),(-890,-1205),(-886,-1186),(-858,-1122),(-843,-1108),(-830,-1060),(-822,-1030)]
area = Polygon(AREA)
far = np.fromfile(ROOT + '/data/raw/far.bin', '<i2').reshape(1000, 1000) / 10
def old(x, z):
    X, Y = (x + 10000) / 20 - .5, (10000 + z) / 20 - .5; i, j = int(X), int(Y); a, b = X - i, Y - j
    return float((far[j, i] * (1 - a) + far[j, i + 1] * a) * (1 - b) + (far[j + 1, i] * (1 - a) + far[j + 1, i + 1] * a) * b)
sm = lambda t: (lambda s: s * s * (3 - 2 * s))(min(1, max(0, t)))
lerp = lambda a, b, t: a + (b - a) * t
poly = lambda P: Polygon(P).buffer(0)
big = lambda g: max(g.geoms, key=lambda q: q.area) if hasattr(g, 'geoms') else g
def parts_of(g):
    if g.geom_type == 'Polygon': yield g
    elif hasattr(g, 'geoms'):
        for q in g.geoms: yield from parts_of(q)
hits = lambda o, k, x, z, r=1: any(math.hypot(p[0] - x, p[1] + z) < r for p in o.get(k, []))

# ---- mapped outlines, picked by a point on them
wall = next(o for o in I if o['class'] == 'city_wall' and hits(o, 'line', -648, -1395.9)); KW = xz(wall['line']); kas = big(poly(KW))          # the kasbah's own circuit, outside of the towers
gw = next(o for o in I if o['class'] == 'city_wall' and o is not wall and hits(o, 'line', -830.1, -1138.5)); GW = xz(gw['line'])
at = lambda P, x, z: min(range(len(P)), key=lambda i: math.hypot(P[i][0] - x, P[i][1] - z)); i0, i1 = at(GW, -825.2, -1147.2), at(GW, -747.8, -1071.5); GW = GW[i0:i1 + 1] if i0 < i1 else GW[i1:i0 + 1][::-1]
gar = big(poly(GW + [(-751.4, -1070.3), (-757.2, -1091.5), (-761.0, -1105.1), (-763.7, -1115.1), (-768.7, -1133), (-771.9, -1144.3), (-776, -1158.1), (-824.7, -1145.1)]).difference(kas))
use = lambda c, x, z: big(poly(xz(next(o for o in U if o.get('class') == c and 'ring' in o and len(o['ring']) < 400 and Polygon(o['ring']).buffer(0).contains(Point(x, -z)))['ring'])))
bld = lambda x, z: next(i for i, o in enumerate(B) if Polygon(o['ring']).buffer(0).contains(Point(x, -z)))
sqala = poly([(-630.5, -1434.3), (-682, -1415.4), (-682.2, -1394.5), (-639.9, -1410.5), (-626, -1415.8), (-615, -1420)])
corsair = big(poly(xz(next(o for o in U if len(o.get('ring', [])) < 40 and hits(o, 'ring', -602.7, -1386.1, .5))['ring']))); CC = (-604.3, -1392.9, 7.1)
sem = use('pedestrian', -660, -1370); bench = use('pedestrian', -625, -1370); green = use('grass', -640, -1385)
rock = poly(xz(next(o for o in L if o['class'] == 'bare_rock' and hits(o, 'ring', -663.2, -1197.6, .5))['ring']))

land = unary_union([rock, kas, sqala, corsair, bench, green, poly([(-742, -1138), (-707, -1147), (-712, -1120), (-719, -1097), (-742, -1097)]), poly([(-640, -1364), (-634, -1412), (-612, -1420), (-606, -1398), (-616, -1376)])]).buffer(6).buffer(-6)

# ---- levels inside the kasbah
LEVEL = [(-845,-1228,-4.1),(-838,-1212,-4.3),(-835,-1232,-4.2),(-828,-1245,-4.3),(-812,-1243,-4.7),(-800,-1250,-5.1),(-767,-1267,-6.3),(-735,-1280,-7.4),(-715,-1288,-8.1),(-690,-1302,-9.6),(-665,-1312,-11.2),
 (-668,-1335,-11.8),(-650,-1322,-12),(-680,-1370,-11.8),(-645,-1385,-12),(-640,-1350,-12),(-720,-1360,-11.2),(-858,-1300,-6),(-840,-1278,-4.8),(-815,-1300,-6.2),(-800,-1320,-7.4),(-770,-1335,-8.4),(-740,-1345,-9.6),(-767,-1325,-7.8),(-730,-1325,-9),(-700,-1330,-10.2),
 (-715,-1310,-8.8),(-812,-1280,-5.3),(-830,-1200,-4.6),(-815,-1165,-5.4),(-780,-1168,-6.3),(-805,-1200,-5),(-770,-1200,-6.5),(-760,-1230,-6.7),(-740,-1210,-8),(-752,-1180,-8.2),(-751,-1164,-9.2),(-720,-1160,-10.6),(-715,-1180,-10.4),(-700,-1200,-11.2),(-685,-1215,-11.6),
 (-710,-1218,-9.9),(-690,-1235,-10.9),(-670,-1245,-11.7),(-715,-1232,-9.2),(-730,-1255,-8.1),(-700,-1265,-9.3),(-680,-1265,-10.8),(-655,-1280,-12.4),(-675,-1285,-11.4),(-746,-1121,-17),(-742,-1105,-17.8),(-755,-1108,-17.4),(-750,-1085,-18.8),(-735,-1095,-18.6),(-715,-1092,-18.9),(-757,-1130,-14.6),(-740,-1135,-14.6),(-763,-1142,-11.6)]
def spline(L, soft=1.5):                                                                # thin plate through the levels
    Q = np.array(L, float); X = (Q[:, :2] - (-750, -1240)) / 100; n = len(Q); r2 = ((X[:, None] - X[None]) ** 2).sum(-1); K = np.where(r2 > 0, .5 * r2 * np.log(np.maximum(r2, 1e-30)), 0) + np.eye(n) * soft * 1e-4
    G = np.hstack([np.ones((n, 1)), X]); w = np.linalg.solve(np.block([[K, G], [G.T, np.zeros((3, 3))]]), np.concatenate([Q[:, 2], np.zeros(3)])); w = np.round(w, 9)
    def f(x, z): a, b = (x + 750) / 100, (z + 1240) / 100; d = np.maximum((X[:, 0] - a) ** 2 + (X[:, 1] - b) ** 2, 1e-30); return float((.5 * d * np.log(d)) @ w[:n] + w[n] + w[n + 1] * a + w[n + 2] * b)
    return f
kin = spline(LEVEL)
# the garden falls in steps to the south; along its west side a higher walk runs from the door
def west(z): return -809.5 + .16 * (z + 1115) if z > -1116 else -786 if z < -1121 else lerp(-786, -809.5, (z + 1121) / 5)
TER = [(-99, 9.6, -12.9), (9.6, 17.2, -13.7), (17.2, 38.4, -14.5), (38.4, 200, -15.3)]
def high(z): return lerp(-9.75, -10.9, sm((z + 1136) / 10)) - 2.4 * sm((z + 1100) / 60)
def garden(x, z):
    if x < west(z): return high(z)
    v = .25 * (x + 800) + .968 * (z + 1100); return next(y for a, b, y in TER if v < b)
# ---- the gate in its own metres: x along the outer face, z out of it (as oudaia() in landmarks.js)
OM, TX, TZ = (-848.2, -1209.0), .97486, -.22283
P = lambda x, z: (OM[0] + TX * x - TZ * z, OM[1] + TZ * x + TX * z)
def loc(x, z): a, b = x - OM[0], z - OM[1]; return a * TX + b * TZ, -a * TZ + b * TX
GY, LOW, NST = -5.0, -9.7, 24
Lz = []; z_ = 5.5
for i in range(NST + 1): Lz.append((round(z_, 2), round(GY - (GY - LOW) / NST * i, 3))); z_ += 3.12 if i % 4 == 3 else 1.11
lf = lambda z: -6.8 - 3.4 * sm((z - 5) / 17) - 1.6 * sm((z - 24) / 22)
rt = lambda z: 5.2 - 5.7 * sm((z - 7) / 12) + 1.0 * sm((z - 28) / 18)
stairs = Polygon([P(lf(z), z) for z in np.arange(-2.2, Lz[-1][0], 1.5)] + [P(rt(z), z) for z in np.arange(Lz[-1][0], -2.2, -1.5)])
def slope(z):                                                                           # the flight, smoothed: what the lawns beside it follow
    if z <= Lz[0][0]: return GY
    for a, b in zip(Lz, Lz[1:]):
        if z < b[0]: return lerp(a[1], b[1], (z - a[0]) / (b[0] - a[0]))
    return LOW
square = poly([(-853, -1164), (-832.3, -1166), (-828.3, -1140), (-826.8, -1120), (-846, -1112), (-851, -1124), (-848, -1142)])
def outside(x, z):                                                                      # own height and how much it counts
    u, v = loc(x, z); d = square.distance(Point(x, z)); w = 1 - sm(d / 16); y = LOW
    if -44 < v < Lz[-1][0] and u < 10:
        left = -7.2 if v < 0 else lf(v) - .55
        if u < left: k = 1 - sm((left - u - 1.5) / 24); y, w = max((slope(v) + .25 if v > 0 else GY - .1), old(x, z)), max(k * (1 - sm((-v - 2) / 36)), w)
        elif v > -2: y, w = slope(v) + (.25 if u > rt(v) else 0), 1
    return y, w
# ---- flights of steps along mapped lines: line, width, [distance, level], height of a step
DOWN = LineString([(-638.6, -1364.0), (-635.5, -1368.0), (-632.5, -1374.5), (-630.2, -1380.5), (-629.6, -1390.5), (-631.5, -1397), (-633, -1404), (-632.6, -1410), (-629, -1412.4), (-626.6, -1411), (-625, -1404), (-623.4, -1399), (-619, -1394.6), (-613.2, -1391.0), (-610.6, -1390.2)])
BAZ = LineString([(-751.0, -1164), (-753.6, -1156.5), (-755.2, -1143), (-753.6, -1133.5), (-746.6, -1121.5)])
FL = [[DOWN, 2.6, [(0, -12), (18, -16.45), (22, -16.55), (43, -21.15), (47.5, -21.15), (DOWN.length, -29.15)], .17, 'down'],
 [BAZ, 3.2, [(0, -9.25), (BAZ.length, -17.0)], .165, 'bazzou'], [LineString([(-684.2, -1304.9), (-675.9, -1294)]), 2.6, [(0, -10.0), (13.7, -11.2)], .16, 'zirara'],
 [LineString([(-775.6, -1148.2), (-770.4, -1149.2)]), 2.0, [(0, -8.3), (5.3, -9.3)], .16, 'wall']]
def prof(PR, s):
    for (a, p), (b, q) in zip(PR, PR[1:]):
        if s <= b: return lerp(p, q, (s - a) / (b - a))
    return PR[-1][1]
def steps(l, w, pr, r):                                                                 # quads [x, z] * 4 with a level each, treads split evenly over each slope
    out = []
    for (a, p), (b, q) in zip(pr, pr[1:]):
        n = max(1, round(abs(q - p) / r))
        for i in range(n):
            s0, s1 = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; g = shapely.ops.substring(l, max(0, s0 - .04), min(l.length, s1 + .04)); A, C = np.array(g.coords[0]), np.array(g.coords[-1])
            def nor(s): e = .6; u = np.array(l.interpolate(min(l.length, s + e)).coords[0]) - np.array(l.interpolate(max(0, s - e)).coords[0]); u /= np.linalg.norm(u); return np.array([-u[1], u[0]]) * w / 2
            out.append([A + nor(s0), A - nor(s0), C - nor(s1), C + nor(s1), p + (q - p) * i / n if q < p else p + (q - p) * (i + 1) / n])
    return out
def cliff(x, z):
    p = Point(x, z); a = min(kas.distance(p), bench.distance(p), corsair.distance(p) + 6); q = kas.exterior.interpolate(kas.exterior.project(p)); foot = max(-29.6, kin(q.x, q.y) - 6.5)
    if z < -1340: foot = lerp(-17.5, -22, sm((-z - 1378) / 30)); foot = lerp(foot, -29, sm((x + 626) / 9)) if z < -1386 else foot
    d = DOWN.distance(p)
    b = land.boundary.distance(p) if land.contains(p) else -land.distance(p)
    if b <= 0: y = lerp(-31.7, -34, sm(-b / 9))
    else: y = lerp(foot, -31.7, (a / (a + b)) ** .72)
    if d < 5: s = DOWN.project(p); y = lerp(min(y, prof(FL[0][2], s) - .3), y, sm((d - 1.6) / 3.4))
    d = math.hypot(x - CC[0], z - CC[1]) - CC[2]
    if d < 4: y = lerp(min(y, -30.2), y, sm(d / 4))
    return y

# ---- houses
HO = []; SPECIAL = {bld(-800, -1140): 'palace', bld(-812, -1052): 'hall', bld(-753, -1300): 'mosque', bld(-636, -1336): 'store', bld(-779, -1018): 'bastion', bld(-646, -1412): 'sqala'}
for i, o in enumerate(B):
    c = np.mean(o['ring'], 0)
    if not (-905 < c[0] < -580 and 1000 < c[1] < 1450): continue
    p = big(poly(xz(o['ring'])))
    if SPECIAL.get(i) in ('sqala', 'bastion') or not kas.union(gar).buffer(1).contains(p.representative_point()) or p.area < 9 or o.get('class') == 'roof': continue
    HO.append([i, p.simplify(.12), SPECIAL.get(i)])
steep = unary_union([f[0].buffer(f[1] / 2 + .05, cap_style=2) for f in FL]); HO.sort(key=lambda h: -h[1].area); taken = None
for h in HO:                                                                            # no two overlap, none stands in a flight of steps
    q = big(h[1].difference(steep)); q = q if taken is None else big(q.difference(taken)); q = big(shapely.set_precision(Polygon(q.exterior), .01).simplify(.06)); h[1] = q; taken = q.buffer(.01, join_style=2) if taken is None else taken.union(q.buffer(.01, join_style=2))
HO = [h for h in HO if h[1].area > 8]; HO.sort(key=lambda h: h[0]); houses = unary_union([h[1] for h in HO])

# ---- the ground: zones, each with a paving and a rule for its height
COBBLE, SLAB, GRASS, ROCK, PEBBLE, SOIL, TERRACE, BATTERY, JAMAA, SQUARE, HIDDEN, EARTH, DARK = range(13)
inring = Polygon([(p[0], -p[1]) for p in gar.exterior.coords]); beds = [big(poly(xz(o['ring'])).intersection(gar)) for o in U if o.get('class') == 'flowerbed' and 'ring' in o and Polygon(o['ring']).buffer(0).representative_point().within(inring)]
jam = [LineString(xz(o['line'])) for o in S if o.get('name') and 'Jamae' in o['name'] and any(kas.contains(Point(*p)) for p in xz(o['line']))]; jam = linemerge(unary_union(jam)) if len(jam) > 1 else jam[0]; jam = big(jam) if not hasattr(jam, 'geoms') else max(jam.geoms, key=lambda g: g.length); jam = jam.intersection(kas)
jam = max(jam.geoms, key=lambda g: g.length) if hasattr(jam, 'geoms') else jam
zones = []; left = area
def zone(p, m, f, cell=4.0):
    global left
    q = p.intersection(left); left = left.difference(p)
    q = MultiPolygon(list(parts_of(q)))
    if not q.is_empty: zones.append([q, m, f, cell])
own = lambda f: (lambda x, z: (f(x, z), 1))
zone(Polygon([P(-7.2, 0), P(7.2, 0), P(7.2, -39), P(-7.2, -39)]), HIDDEN, own(lambda x, z: -5.4))
for h in HO: zone(h[1], HIDDEN, own(garden if h[2] in ('palace', 'hall') else kin), 8)
for l, w, pr, r, n in FL: zone(l.buffer(w / 2, cap_style=2, join_style=2), HIDDEN, own(lambda x, z, l=l, pr=pr: prof(pr, l.project(Point(x, z))) - .45), 2)
cafe = big(poly([(-742.5, -1106.5), (-738.7, -1121), (-737.5, -1121), (-738.8, -1105), (-733, -1101.7), (-729.6, -1098), (-719.7, -1097.9), (-710.9, -1096.9), (-713.2, -1088.7), (-717.4, -1086.6), (-719.5, -1090), (-727.5, -1084.6), (-734, -1093)]).intersection(kas))
zone(cafe, TERRACE, own(kin), 3)
zone(sem.union(poly([(-667, -1315), (-637, -1324), (-631, -1326), (-645, -1300)])).intersection(kas).buffer(.05), SLAB, own(kin), 6)
street = jam.buffer(6.5, cap_style=2).union(poly([(-848, -1246), (-846, -1206), (-832, -1206), (-822, -1246), (-836, -1250)])).intersection(kas)
zone(shapely.ops.substring(jam, *((13, jam.length) if jam.coords[0][0] < jam.coords[-1][0] else (0, jam.length - 13))).buffer(.36, cap_style=2), DARK, own(kin), 3); zone(street, JAMAA, own(kin), 3); zone(kas, COBBLE, own(kin), 3)
for b in beds: c = b.representative_point(); y = garden(c.x, c.y) + .12; zone(b, SOIL, own(lambda x, z, y=y: y if x > west(z) else high(z) + .12), 6)
W_ = Polygon([(-840, -1170), (-786, -1170), (-786, -1121), (-809.3, -1116)] + [(west(z) - .001, z) for z in range(-1115, -1015, 5)] + [(-793, -1010), (-840, -1010)]); zone(gar.intersection(W_), PEBBLE, own(lambda x, z: high(z)), 4)
for a, b, y in TER: zone(gar.intersection(Polygon([(x, (v - .25 * (x + 800)) / .968 - 1100) for x, v in ((-840, a), (-730, a), (-730, b), (-840, b))])), PEBBLE, own(lambda x, z, y=y: y), 4)
zone(sqala, BATTERY, own(lambda x, z: -21), 6); zone(Point(CC[0], CC[1]).buffer(CC[2], 8), TERRACE, own(lambda x, z: -29.2), 4)
zone(bench, SLAB, own(lambda x, z: -16.6), 5); zone(green, GRASS, own(lambda x, z: lerp(-13, -20.8, sm((-z - 1364) / 34))), 4)
zone(poly([(-692, -1392), (-680, -1386), (-648, -1396), (-636, -1400), (-626, -1412), (-640, -1410), (-682, -1394.5), (-692, -1400)]), SQUARE, lambda x, z: (-21.15, 1 if x > -668 else 1 - sm((-668 - x) / 22)), 4)
zone(poly([(-692, -1400), (-682, -1394), (-682, -1418), (-630, -1437), (-613, -1421), (-606, -1432), (-626, -1446), (-690, -1425)]).difference(sqala), ROCK, lambda x, z: (0, 0), 4)
zone(poly([(-740, -1100), (-714, -1089), (-690, -1092), (-690, -1120), (-700, -1140), (-560, -1200), (-560, -1440), (-625, -1440), (-637, -1405), (-648, -1396), (-632, -1340), (-655, -1260), (-740, -1140)]).difference(kas), ROCK, lambda x, z: (cliff(x, z), 1), 4)
zone(stairs, HIDDEN, own(lambda x, z: slope(loc(x, z)[1]) - .5), 3); zone(square, SQUARE, own(lambda x, z: LOW), 6)
zone(poly([(-893, -1283), (-869, -1291.5), (-853, -1245), (-866, -1244), (-856, -1206), (-876, -1201), (-890, -1205)]), EARTH, lambda x, z: (0, 0), 5); zone(area, GRASS, outside, 4)

IX = {}; V = []; T = {}; rim = area.exterior
def vert(k, x, z, f):
    key = (k, round(x * 100), round(z * 100))
    if key not in IX: y, w = f(x, z); w *= sm(rim.distance(Point(x, z)) / 6.5); IX[key] = len(V); V.append((key[1], key[2], round(y * 100), round(w * 100)))
    return IX[key]
def cells(q, c):                                                                        # cut along a square net, by halves
    x0, z0, x1, z1 = q.bounds; i0, i1, j0, j1 = math.floor(x0 / c + 1e-9), math.ceil(x1 / c - 1e-9), math.floor(z0 / c + 1e-9), math.ceil(z1 / c - 1e-9)
    if i1 - i0 <= 1 and j1 - j0 <= 1: yield q; return
    a = (i0 + i1) // 2 * c if i1 - i0 >= j1 - j0 else None; b = (j0 + j1) // 2 * c
    for h in ((box(x0 - 1, z0 - 1, a, z1 + 1), box(a, z0 - 1, x1 + 1, z1 + 1)) if a is not None else (box(x0 - 1, z0 - 1, x1 + 1, b), box(x0 - 1, b, x1 + 1, z1 + 1))):
        for g in parts_of(shapely.set_precision(q.intersection(h), .01)):
            if g.area > .004: yield from cells(g, c)
for k, (q, m, f, c) in enumerate(zones):
    for r in cells(q, c):
        for g in parts_of(r):
            if g.area < .004: continue
            for t in shapely.constrained_delaunay_triangles(g).geoms:
                a, b, d = [vert(k, *p[:2], f) for p in t.exterior.coords[:3]]; (ax, az), (bx, bz), (dx, dz) = (V[n][:2] for n in (a, b, d)); s = (bx - ax) * (dz - az) - (bz - az) * (dx - ax)
                if s: T.setdefault(m, []).extend((a, d, b) if s > 0 else (a, b, d))           # facing up
tri = np.concatenate([np.array(T[m]).reshape(-1, 3) for m in sorted(T)]); BK = {}
for n, (a, b, d) in enumerate(tri):
    X = [V[k][0] / 100 for k in (a, b, d)]; Z = [V[k][1] / 100 for k in (a, b, d)]
    for i in range(math.floor(min(X) / 4), math.floor(max(X) / 4) + 1):
        for j in range(math.floor(min(Z) / 4), math.floor(max(Z) / 4) + 1): BK.setdefault((i, j), []).append(n)
def floor(x, z):                                                                        # the same net read back, for whatever stands on it
    for n in BK.get((math.floor(x / 4), math.floor(z / 4)), ()):
        a, b, d = (V[k] for k in tri[n]); ax, az, bx, bz, dx, dz = a[0] / 100, a[1] / 100, b[0] / 100, b[1] / 100, d[0] / 100, d[1] / 100
        D = (bx - ax) * (dz - az) - (bz - az) * (dx - ax); s = ((x - ax) * (dz - az) - (z - az) * (dx - ax)) / D; t = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / D
        if s > -1e-3 and t > -1e-3 and s + t < 1.001: h = [lerp(old(q[0] / 100, q[1] / 100), q[2] / 100, q[3] / 100) for q in (a, b, d)]; return h[0] + s * (h[1] - h[0]) + t * (h[2] - h[0])
    return old(x, z)
# ---- houses again: which side looks on what. A run is [neighbour or -1 lane or -2 rampart, from, to along the edge, ground at both ends]
R_ = np.random.default_rng(1150); STR = shapely.STRtree([h[1] for h in HO]); hs = lambda *k: (math.sin(sum(v * q for v, q in zip(k, (12.9898, 78.233, 37.719)))) * 43758.5453) % 1
paths = unary_union([LineString(xz(o['line'])) for o in S if 'line' in o and hits(o, 'line', -745, -1225, 260)]).intersection(kas.union(gar).buffer(-1.2))
def who(x, z, me):
    for j in STR.query(Point(x, z)):
        if j != me and HO[j][1].contains(Point(x, z)): return int(j)
    return -1 if kas.buffer(-1.4).contains(Point(x, z)) else -2
OUT = []
for k, (i, p, kind) in enumerate(HO):
    P0 = list(p.exterior.coords)[:-1]; ar = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P0, P0[1:] + P0[:1])); P0 = P0[::-1] if ar > 0 else P0; runs = []       # out of the house = (-tz, tx)
    for a, b in zip(P0, P0[1:] + P0[:1]):
        l = math.hypot(b[0] - a[0], b[1] - a[1]); t = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); n = max(1, round(l / .5)); w = [who(a[0] + t[0] * l * (j + .5) / n - t[1] * .22, a[1] + t[1] * l * (j + .5) / n + t[0] * .22, k) for j in range(n)]; e = []; j = 0
        while j < n:
            q = j
            while q < n and w[q] == w[j]: q += 1
            e.append([w[j], l * j / n, l * q / n]); j = q
        while len(e) > 1 and min(r[2] - r[1] for r in e) < .9: m = min(range(len(e)), key=lambda m: e[m][2] - e[m][1]); g = m - 1 if m and (m == len(e) - 1 or e[m - 1][2] - e[m - 1][1] > e[m + 1][2] - e[m + 1][1]) else m + 1; e[g][1] = min(e[g][1], e[m][1]); e[g][2] = max(e[g][2], e[m][2]); e.pop(m)
        runs.append([[r[0], r[1], r[2]] + [floor(a[0] + t[0] * s - t[1] * .3, a[1] + t[1] * s + t[0] * .3) if r[0] < 0 else 0 for s in (r[1] + .05, r[2] - .05)] for r in e])
    g = [v for e in runs for r in e if r[0] == -1 for v in r[3:]]; c = p.representative_point(); g = g or [kin(c.x, c.y)]; r1 = hs(i, 1); two = r1 < .62 and p.area > 26; fl = {'mosque': 5.2, 'store': 5.0, 'palace': 6.0, 'hall': 4.2}.get(kind) or (6.3 + 1.5 * hs(i, 2) if two else 3.9 + 1.1 * hs(i, 3))
    lo, hi = min(g), max(g); top = max(lo + fl, hi + (2.9 if not kind else fl)) if not kind else hi + fl; OUT.append(dict(i=i, k=kind, P=P0, runs=runs, lo=lo, hi=hi, top=top, d=jam.distance(p), a=p.area, two=two))
def convex(P):                                                                          # corners of convex pieces, for walking on roofs and against walls
    key = {(round(x, 2), round(z, 2)): n for n, (x, z) in enumerate(P)}; q = [[key[(round(c[0], 2), round(c[1], 2))] for c in t.exterior.coords[:3]] for t in shapely.constrained_delaunay_triangles(Polygon(P)).geoms]; crs = lambda a, b, c: (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); q = [t if crs(*t) < 0 else t[::-1] for t in q]; go = True
    while go:
        go = False
        for i in range(len(q)):
            for j in range(i + 1, len(q)):
                A, B_ = q[i], q[j]; e = next(((m, B_.index(A[m])) for m in range(len(A)) if A[m] in B_ and B_[(B_.index(A[m]) - 1) % len(B_)] == A[(m + 1) % len(A)]), None)
                if e is None: continue
                m, n = e; C_ = A[m + 1:] + A[:m + 1]; C_ = C_[:-1] + [B_[(n + h) % len(B_)] for h in range(len(B_) - 1)]
                if len(set(C_)) == len(C_) and all(crs(C_[h - 2], C_[h - 1], C_[h]) < 1e-3 for h in range(len(C_))): q[i] = C_; q.pop(j); go = True; break
            if go: break
    return q
TOP = [o['top'] for o in OUT]
# ---- fronts: a door for every house that looks on a lane, windows, lamps, plants
DOORS, WINS, LAMPS, POTS, CLIMB = [], [], [], [], []
blk = unary_union([houses, steep.buffer(-.2)])
for k, o in enumerate(OUT):
    if o['k']: continue
    c = []
    for e, (a, b) in enumerate(zip(o['P'], o['P'][1:] + o['P'][:1])):
        l = math.hypot(b[0] - a[0], b[1] - a[1]); t = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); n = (-t[1], t[0])
        for r in o['runs'][e]:
            if r[0] != -1 or r[2] - r[1] < 1.0: continue
            m = (r[1] + r[2]) / 2; x, z = a[0] + t[0] * m, a[1] + t[1] * m; clear = LineString([(x + n[0] * .15, z + n[1] * .15), (x + n[0] * 9, z + n[1] * 9)]).intersection(blk); free = 9 if clear.is_empty else clear.distance(Point(x, z)); c.append((e, r, a, t, n, free, paths.distance(Point(x + n[0], z + n[1]))))
    main = o['d'] < 7.5; cand = sorted([q for q in c if q[1][2] - q[1][1] > 1.9 and q[5] > 1.15 and q[6] < 7], key=lambda q: -(min(q[1][2] - q[1][1], 6) + min(q[5], 4) - q[6]))
    done = []
    for e, r, a, t, n, free, pd in cand[:2]:
        L_ = r[2] - r[1]; many = 2 if L_ > 12 else 1
        if done and (L_ < 5 or hs(o['i'], e) > .5): continue
        for j in range(many):
            s = r[1] + L_ * ((j + .5) / many + (hs(o['i'], e, j) - .5) * .4 / many); s = min(r[2] - 1.0, max(r[1] + 1.0, s)); x, z = a[0] + t[0] * s, a[1] + t[1] * s; q = hs(o['i'], e + 3, j)
            if steep.distance(Point(x + n[0] * .5, z + n[1] * .5)) < .3 and False: continue
            y = floor(x + n[0] * .35, z + n[1] * .35); grand = (free > 2.2 and L_ > 3.0); kind = (0 if q < .30 else 1 if q < .62 else 4 if q < .72 else 7 if q < .86 else 2) if grand else (1 if q < .14 else 2 if q < .34 else 5 if q < .60 else 3 if q < .74 else 7 if q < .9 else 4)
            DOORS.append([k, e, s, y, kind, int(hs(o['i'], 7, j) * 6), int(hs(o['i'], 8, j) * 8)]); done.append((e, s))
            if free > 1.9 and hs(o['i'], 11, j) < (.35 if main else .62):
                for sd in (-1, 1):
                    if hs(o['i'], 12 + sd, j) < .68: u = s + sd * (1.05 + .25 * hs(o['i'], 14, sd)); (r[1] + .3 < u < r[2] - .3) and POTS.append([a[0] + t[0] * u + n[0] * .36, a[1] + t[1] * u + n[1] * .36, 0, int(hs(u, x) * 6)])
    for e, r, a, t, n, free, pd in c:
        L_ = r[2] - r[1]; hfl = o['top'] - max(r[3], r[4]); ds = [s for f, s in done if f == e]
        for f in range(2 if hfl > 5.6 else 1):
            m = max(1, int(L_ / 3.0)); y0 = max(r[3], r[4]) + (1.62 if f == 0 else 3.75)
            for j in range(m):
                s = r[1] + L_ * (j + .5) / m; q = hs(o['i'] + j, e, f)
                if q > (.55 if f else .5) or s - r[1] < .7 or r[2] - s < .7 or (not f and any(abs(s - d) < 1.75 for d in ds)) or y0 + 1.3 > o['top']: continue
                w = int(hs(o['i'], e + f, 5) * 6); WINS.append([k, e, s, y0, w if f or w not in (4,) else 1, int(hs(o['i'], 21) * 5)])
        if L_ > 1.4 and pd < 5:
            for j in range(max(1, int(L_ / 7))):
                s = r[1] + L_ * (j + .5) / max(1, int(L_ / 7)); x, z = a[0] + t[0] * s, a[1] + t[1] * s; s = s if all(abs(s - d) > .2 for d in ds) else s + .1
                if hfl > 3.6 and all(math.hypot(x - q[5], z - q[6]) > (9.5 if main else 12.5) for q in LAMPS): LAMPS.append([k, e, s, lerp(r[3], r[4], .5) + 3.05, int(main), x, z])
        if free > 2 and L_ > 2.4 and not main and hs(o['i'], e, 31) < .17: s = r[1] + .9 if hs(o['i'], e) < .5 else r[2] - .9; all(abs(s - d) > 1.4 for d in ds) and CLIMB.append([k, e, s, int(hs(o['i'], 33) * 4)])

    if o['P'][0][0] > -775:                                                             # over the river: wide windows above the rampart
        for e, (a, b) in enumerate(zip(o['P'], o['P'][1:] + o['P'][:1])):
            for r in o['runs'][e]:
                if r[0] != -2 or r[2] - r[1] < 1.8: continue
                m = max(1, int((r[2] - r[1]) / 2.4))
                for f in range(2 if o['top'] - o['lo'] > 5.6 else 1):
                    for j in range(m): hs(o['i'], j, f + 40) < .72 and WINS.append([k, e, r[1] + (r[2] - r[1]) * (j + .5) / m, o['lo'] + (1.9 if f == 0 else 4.3), int(hs(o['i'], f + 6) * 3) + 1 if hs(o['i'], f + 6) < .67 else 5, int(hs(o['i'], 21) * 5)])

# ---- ramparts: the mapped line follows the outside of the towers; square bumps become towers and the curtain runs straight behind them (as in bake_landmarks.py)
def split(P):
    P = [np.array(p) for p in P]; keep, tw, i = [], [], 0
    while i < len(P):
        if i + 3 < len(P):
            a, b, c, d = P[i:i + 4]; e, f, g = b - a, c - b, d - c; le, lf_, lg = map(np.linalg.norm, (e, f, g))
            if .8 < le < 5 and .8 < lg < 5 and 2 < lf_ < 7.5 and np.dot(e, g) < -.6 * le * lg and abs(np.dot(e, f)) < .5 * le * lf_: w = d - a; n = (e / le - g / lg); n /= np.linalg.norm(n); tw.append([a - n * 1.4, b, c, d - n * 1.4]); keep.append(a); i += 3; continue
        keep.append(P[i]); i += 1
    return keep, tw
STONE, RENDER, RUBBLE, PARAPET = range(4); WALLS, TOWERS = [], []
def spec(x, z, ring):                                                                   # what, thickness, height over the ground inside, battlements
    if ring == 'g':
        if z > -1030 and x > -800 or x > -770: return RENDER, 1.3, 2.3, 1
        return RENDER, 1.5, 5.3, 1
    if x > -649 and z < -1300: return PARAPET, .95, 1.0, 0
    if z < -1343 and x > -735: return PARAPET, 1.1, 1.05, 0
    if z < -1248: return RENDER, 2.0, 3.4, 0
    if x < -823: return STONE, 2.2, 4.4, 1
    if x < -770: return STONE, 2.2, 2.9, 1
    if z > -1147 and x < -750: return STONE, 1.6, 5.2, 1
    if x > -731 and z > -1101.5: return PARAPET, .7, 1.0, 0
    return RUBBLE, 1.4, 1.2, 0
GAPS = [(-840.6, -1206.6, 2.3, 2.5, 'bahr'), (-830.1, -1138.5, 2.3, 2.6, 'garden'), (-761.4, -1106.7, 1.7, 2.3, 'cafe'), (-773.9, -1151.4, 1.9, 2.4, 'steps'), (-638.4, -1363.2, 3.0, 0, 'down')]; GATES = []
BEST = {}
for pass_, ring, line, own_ in ((0, 'k', KW, kas), (0, 'g', GW, gar), (1, 'k', KW, kas), (1, 'g', GW, gar)):
    keep, tw = split(line)
    for a, b in zip(keep, keep[1:] + ([keep[0]] if ring == 'k' else [])):
        l = float(np.linalg.norm(b - a))
        if l < .25: continue
        t = (b - a) / l; m = (a + b) / 2; n = np.array([-t[1], t[0]]); n = n if not own_.contains(Point(*(m + n * .4))) else -n; u, v = loc(*m)
        if ring == 'k' and (-41 < v < 1.2 and -9.5 < u < 7.4 or math.hypot(u - 4.5, v - 23) < 3.7): continue                       # the gate stands here
        cuts = [0]; gs = []
        for g in GAPS:
            s = float(np.dot(np.array(g[:2]) - a, t)); d = abs(float(np.dot(np.array(g[:2]) - a, n)))
            if -.2 < s < l + .2 and d < .9 and l > 1.5 and pass_ == 0: BEST[g[4]] = max(BEST.get(g[4], (0,)), (l, ring, *map(float, a)))
            if -.2 < s < l + .2 and d < .9 and l > 1.5 and pass_ and BEST[g[4]] == (l, ring, *map(float, a)): s = min(l - g[2] / 2 - .1, max(g[2] / 2 + .1, s)) if l > g[2] + .3 else l / 2; gs.append((s, g))
        if not pass_: continue
        parts = []; p0 = 0
        for s, g in sorted(gs, key=lambda q: q[0]): parts.append((p0, max(p0, s - g[2] / 2), None)); parts.append((max(p0, s - g[2] / 2), min(l, s + g[2] / 2), g)); p0 = min(l, s + g[2] / 2)
        parts.append((p0, l, None)); k, th, h, cr = spec(*m, ring)
        for s0, s1, g in parts:
            if s1 - s0 < .05: continue
            c = max(1, round((s1 - s0) / 8)) if g is None else 1
            for j in range(c):
                q0, q1 = a + t * lerp(s0, s1, j / c), a + t * lerp(s0, s1, (j + 1) / c); mm = (q0 + q1) / 2; ins = mm - n * (th + .8); y = floor(*ins); y = kin(*ins) if ring == 'k' and any(HO[z_][1].contains(Point(*ins)) for z_ in STR.query(Point(*ins))) else y; foot = min(floor(*(q + n * .5)) for q in (q0, q1, mm)); foot = min(foot, y)
                if ring == 'k' and k == RUBBLE: y += .5 * hs(q0[0], q0[1])
                if g and g[4] == 'down': continue
                WALLS.append([k, th, cr, *q0, *q1, *n, y + h, foot, 1 if g else 0])
                if g: GATES.append([g[4], *mm, *t, *n, g[2], g[3], floor(*(mm + n * .9)), floor(*(mm - n * (th + .4))), th, y + h])
    for r in tw if pass_ else []:
        c = np.mean(r, 0); k, th, h, cr = spec(*c, ring)
        if ring == 'k' and (loc(*c)[1] > -41 and -8 < loc(*c)[0] < 8): continue
        ins = r[0] + (r[0] - r[1]) / np.linalg.norm(r[0] - r[1]) * 1.6; y = kin(*ins) if ring == 'k' else floor(*ins); foot = min(floor(*(q + (q - c) / np.linalg.norm(q - c) * .4)) for q in r); TOWERS.append([k, cr if k != PARAPET else 0, y + h + (2.4 if k in (STONE, RENDER) else .5), foot, *[v for q in r for v in q]])
# whole bastions: the seven-sided one, the square one behind the garden, the two at the river
for ring, k, h, cr in ((poly([(-808.8, -1022.4), (-812.6, -1022.5), (-815.2, -1020.2), (-815.2, -1015.6), (-811.6, -1012.9), (-807.7, -1013.9), (-805.9, -1016.5), (-806, -1019.6)]), STONE, 7.5, 1), (poly([(-771.1, -1025.4), (-768.2, -1012.8), (-752.8, -1015.9), (-753.7, -1027.7)]), STONE, 7.0, 1)):
    P0 = list(ring.exterior.coords)[:-1]; TOWERS.append([k, cr, garden(P0[0][0] + 3, P0[0][1] - 6) + h - 1.5, min(old(*p) for p in P0), *[v for q in P0 for v in q]])

cm = lambda v: int(round(v * 100))
def flat(o): return [cm(v) for v in o]
def main():
    tri_ = {}; used = {}; pts = []
    for m in sorted(T):                                                                 # nothing of the lawn lies across the gate
        if m == HIDDEN: continue
        q = [T[m][i:i + 3] for i in range(0, len(T[m]), 3)]; in_ = lambda t: (lambda u, v: abs(u) < 7.15 and -38.9 < v < .3)(*loc(*[sum(V[i][a] for i in t) / 3 for a in (0, 1)])); T[HIDDEN] += [i for t in q if in_(t) for i in t]; T[m] = [i for t in q if not in_(t) for i in t]
    for m in sorted(T):
        if m == HIDDEN: continue
        for n in T[m]:
            if n not in used: used[n] = len(pts); pts.append(V[n])
        tri_[m] = [used[n] for n in T[m]]
    n0 = len(pts)
    for n in T[HIDDEN]:
        if n not in used: used[n] = len(pts); pts.append(V[n])
    tri_[HIDDEN] = [used[n] for n in T[HIDDEN]]
    d = lambda L: [a - b for a, b in zip(L, [0] + L[:-1])]
    out = dict(about='Kasbah of the Udayas. Outlines: OpenStreetMap contributors through Overture Maps, ODbL. Levels, heights and fronts are estimates. tools/bake_kasbah.py', area=AREA,
        ground=dict(x=d([p[0] for p in pts]), z=d([p[1] for p in pts]), y=d([p[2] for p in pts]), w=d([p[3] for p in pts]), t={str(m): d(t) for m, t in tri_.items()}, shown=n0),
        houses=[dict(i=o['i'], c=convex(o['P']), k=o['k'] or 0, p=flat([v for q in o['P'] for v in q]), r=[[[r[0], *flat(r[1:])] for r in e] for e in o['runs']], y=flat((o['lo'], o['hi'], o['top'])), j=1 if o['d'] < 7.5 else 0) for o in OUT],
        doors=[[k, e, cm(s), cm(y), a, b, c] for k, e, s, y, a, b, c in DOORS], windows=[[k, e, cm(s), cm(y), a, b] for k, e, s, y, a, b in WINS], lamps=[[k, e, cm(s), cm(y), m] for k, e, s, y, m, *_ in LAMPS], pots=[[cm(x), cm(z), cm(floor(x, z)), q] for x, z, _, q in POTS], climb=[[k, e, cm(s), q] for k, e, s, q in CLIMB],
        walls=[[w[0], cm(w[1]), w[2], *flat(w[3:7]), round(w[7] * 1000), round(w[8] * 1000), cm(w[9]), cm(w[10]), w[11]] for w in WALLS], towers=[[t[0], t[1], *flat(t[2:])] for t in TOWERS], gates=[[g[0], *flat(g[1:3]), *[round(v * 1000) for v in g[3:7]], *flat(g[7:])] for g in GATES],
        flights=[dict(n=n, q=[flat([*a, *b, *c, *e, y]) for a, b, c, e, y in steps(l, w, pr, r)]) for l, w, pr, r, n in FL], beds=[flat([v for p in b.simplify(.1).exterior.coords[:-1] for v in p]) + [cm(garden(b.representative_point().x, b.representative_point().y))] for b in beds], jamaa=flat([v for p in jam.coords for v in p]))
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False); open(ROOT + '/public/data/kasbah.json', 'w').write(s)
    print('zones', len(zones), 'points', len(V), 'shown', n0, 'triangles', {m: len(t) // 3 for m, t in T.items()}, 'houses', len(HO), 'doors', len(DOORS), 'windows', len(WINS), 'lamps', len(LAMPS), 'pots', len(POTS), 'climbers', len(CLIMB), 'walls', len(WALLS), 'towers', len(TOWERS), 'gates', [g[0] for g in GATES], 'steps', sum(len(f['q']) for f in out['flights']), 'KB', len(s) // 1024)
if __name__ == '__main__': main()

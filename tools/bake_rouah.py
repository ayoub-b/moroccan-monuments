"""Bab Rouah: writes public/data/rouah.json. Ground as exact polygons (asphalt, pavement, lawn, rough ground), kerbs, walls, hedges, posts, from the Overture extract; local frame: origin x -1757, z 568 of the site, axes as in the viewer.
The outlines are mapped; road widths, pavements and the planting along them are drawn from the 1 m picture (satellogic.tif) and from photographs.
The carving comes from bake_rouah_relief.py. Lanes, their paint and the crossings are laid by src/site/rouah_traffic.js on the asphalt cut here."""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frame import raw, ROOT
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import unary_union, linemerge
import shapely
X0, Z0 = -1757, 568
CORE = Polygon([(-120, -60), (-120, 74), (-58, 74), (-46, 50), (-6, 50), (28, 44), (112, 56), (112, -14), (80, -21), (76, -36), (60, -44), (46, -46), (22, -46), (23.5, -112), (-70, -112)])      # the square itself, in squares of 4 m; what lies round it in squares of 8 m
AREA = [(-215, -46), (-215, 54), (-192, 50), (-168, 52), (-168, 72), (-188, 100), (-176, 113), (-150, 118), (-60, 118), (-49, 110), (-46, 50), (-6, 50), (28, 44), (112, 56), (112, 36), (140, 40), (202, 50), (202, -11), (184, -28), (166, -31), (147, -50), (117, -77), (123, -88), (111, -109), (88, -122), (80, -100), (66, -92), (52, -118), (41, -104), (40.6, -46), (22, -46), (23.5, -112), (18.2, -113.5), (24, -150), (29, -184), (-26, -184), (-37, -160), (-57, -136), (-76, -108), (-120, -60), (-134, -47)]
ring = Polygon(AREA); assert ring.is_valid; L = lambda P: [(u - X0, -v - Z0) for u, v in P]
seg, use = raw('segment'), raw('land_use')
# ---- the block of the gate and its own frame: origin in the middle of the recessed outer face, s to the south along it, e to the inside
A = math.atan2(4.7, 28.2); E, S, O = (math.cos(A), math.sin(A)), (-math.sin(A), math.cos(A)), (-11.5, 13.6)
at = lambda u, d: (O[0] + S[0] * u + E[0] * d, O[1] + S[1] * u + E[1] * d)
# ---- roads
half = {'primary': 5.2, 'tertiary': 4.6, 'residential': 3.4, 'service': 2.9}
roads = []
for o in seg:
    if o.get('subtype') != 'road' or o['class'] not in half: continue
    l = LineString(L(o['line']))
    if l.distance(ring) > 5: continue
    roads.append(l.buffer(half[o['class']], quad_segs=6))
asph = unary_union(roads).buffer(7, quad_segs=6).buffer(-7, quad_segs=6)
gar = [Polygon(L(o['ring'])).buffer(0) for o in use if o.get('class') in ('garden', 'grass') and 'ring' in o and Polygon(L(o['ring'])).distance(ring) < 5]
gar = unary_union(gar)
isle = [g for g in getattr(gar, 'geoms', [gar])]
front = Polygon([at(-14, -5), at(-14, -13), at(-9.5, -27.2), at(9, -27.2), at(17, -20), at(17, -5)])   # forecourt with its beds
asph = asph.difference(unary_union([g.buffer(.25) for g in isle if g.area > 60])).difference(front.buffer(2.2)).difference(Polygon([at(-15.2, -7), at(15, -7), at(15, 24.6), at(-15.2, 24.6)]))
asph = asph.buffer(-.8).buffer(1.6, quad_segs=5).buffer(-.8, quad_segs=5).intersection(ring.buffer(1)).simplify(.06)
asph = unary_union([g for g in getattr(asph, 'geoms', [asph]) if g.area > 30])
lane = Polygon([(9, 27), (34, 27), (34, 35.0), (20, 34.0), (9, 33.0)])                     # the lane behind the garden wall ends at that wall
asph = asph.difference(lane)
foot = unary_union([LineString(L(o['line'])).buffer(1.7, quad_segs=4) for o in seg if o.get('subtype') == 'road' and o['class'] in ('footway', 'cycleway', 'pedestrian') and LineString(L(o['line'])).distance(ring) < 3])
path = LineString([at(0, 36.6), at(0, 44), (60, 17.5), (112, 25.5)]).buffer(2.3, quad_segs=4)                 # from the foot of the garden stair to the east, between two lawns
HOUSE = {13336: 5, 13325: 5, 13337: 5, 13295: 5, 13338: 5, 13335: 5, 13331: 5, 13334: 5, 13332: 4, 13333: 4, 13330: 4, 13382: 4}     # row in the extract: storeys (mapped; the two small ones without a number have their neighbours' height less one)
blds = raw('building'); house = [(Polygon(L(blds[k]['ring'])).buffer(0).simplify(.3), n) for k, n in HOUSE.items()]; hall = unary_union([h.buffer(.05) for h, _ in house])
lawn = gar.difference(hall.buffer(6)).difference(asph.buffer(1.1)).difference(foot).difference(path)
lawn = unary_union([lawn, Polygon([at(-14, 23.4), at(-14, 40), at(14, 46), at(14.6, 23.4)]).difference(asph.buffer(2.6))]).difference(path).buffer(-.2).buffer(.2)
pave = unary_union([asph.buffer(3.4, quad_segs=5), foot, path, front.buffer(3), hall.buffer(8.5).difference(hall)]).difference(asph).difference(lawn).difference(lane.difference(path))
lawn = unary_union([lawn, ring.buffer(1).difference(unary_union([asph, pave, lawn])).intersection(lawn.buffer(2.2))]).difference(Polygon([at(-15, -6), at(15, -6), at(15, 23.3), at(-15, 23.3)]))
stand = unary_union([Polygon([at(-14.2, -5.2), at(14.2, -5.2), at(14.2, 23.2), at(-14.2, 23.2)]), Polygon([at(-6.5, -26), at(6.5, -26), at(6.5, -5), at(-6.5, -5)]), Polygon([at(-7.5, 23), at(8.1, 23), at(8.1, 30.9), at(-7.5, 30.9)]), Polygon([at(-3.9, 30.8), at(3.9, 30.8), at(3.9, 36.6), at(-3.9, 36.6)])])   # gate, forecourt, terrace, stair
green = ring.buffer(1).difference(unary_union([asph, pave, lawn])).intersection(box(-230, -60, -50, 130)); lawn = unary_union([lawn, green])          # the planted squares west of the junction: grass between their paths
rough = ring.buffer(1).difference(unary_union([asph, pave, lawn]))
layers = [g.intersection(ring).simplify(.05).difference(stand).difference(hall.buffer(-.6)) for g in (asph, pave, lawn, rough)]
# ---- what lies round the square, out to about 300 m: streets, courts, gardens, houses and trees, more simply cut. The ring runs along streets and never through a house
ROUGH = Polygon([(-330, 75), (-330, -180), (-215, -330), (24, -330), (46, -252), (262, -252), (336, -165), (336, 120), (300, 235), (-235, 235), (-262, 160)])
allb = [(k, o, Polygon(L(o['ring'])).buffer(0).difference(unary_union([q for q in (Polygon(L(r)).buffer(0) for r in o.get('holes', [])) if q.area > 25]))) for k, o in enumerate(blds) if 'ring' in o]; allb = [(k, o, p) for k, o, p in allb if p.area > 9 and p.distance(ROUGH) < 40 and k not in (13327,)]
isin = [(k, o, p) for k, o, p in allb if p.intersection(ROUGH).area > p.area * .5]; out = [p for k, o, p in allb if p.intersection(ROUGH).area <= p.area * .5 and p.distance(ROUGH) < 6]
wide = unary_union([ROUGH, ring, *[p.buffer(2.5, join_style=2) for _, _, p in isin]]).difference(unary_union([p.buffer(.6, join_style=2) for p in out])).buffer(-1, join_style=2).buffer(1, join_style=2)
wide = max(getattr(wide, 'geoms', [wide]), key=lambda g: g.area); wide = Polygon(wide.exterior).simplify(.5); assert wide.contains(ring.buffer(-.1)) and wide.is_valid
rest = wide.difference(ring); W = {'primary': 5.2, 'secondary': 5, 'tertiary': 4.6, 'residential': 3.4, 'service': 2.6, 'unclassified': 3.2, 'unknown': 2.6}
rail = unary_union([LineString(L(o['line'])).buffer(3.2, cap_style=2) for o in seg if o.get('subtype') == 'rail' and o.get('class') == 'standard_gauge' and LineString(L(o['line'])).distance(wide) < 3]).buffer(3).buffer(-3)
way = unary_union([LineString(L(o['line'])).buffer(W[o['class']], quad_segs=2) for o in seg if o.get('subtype') == 'road' and o['class'] in W and LineString(L(o['line'])).distance(wide) < 5]).buffer(4, quad_segs=3).buffer(-4, quad_segs=3)
solid = unary_union([p for _, _, p in isin]); way = way.difference(solid.buffer(.8)); walkw = unary_union([LineString(L(o['line'])).buffer(1.2, quad_segs=1) for o in seg if o.get('subtype') == 'road' and o['class'] in ('footway', 'cycleway', 'pedestrian') and LineString(L(o['line'])).distance(wide) < 3])
clay = unary_union([Polygon(L(o['ring'])).buffer(0) for o in use if o.get('class') == 'pitch' and str(o.get('name', '')).startswith('Court')]); court = unary_union([p.buffer(5, quad_segs=1) for _, _, p in isin])
newtown = Polygon([(29, -184), (46, -252), (262, -252), (340, -165), (340, 8), (202, -11), (120, -60), (41, -104), (22, -46)]).buffer(1).difference(ring)      # closed blocks: what is not street is paved court
farm = [rest.intersection(g) for g in (way, unary_union([way.buffer(2.6, quad_segs=2), walkw, court, newtown]).difference(way).difference(rail).difference(clay), rest)]; farm[2] = farm[2].difference(unary_union([farm[0], farm[1], rail, clay]))
farm = [g.difference(solid.buffer(-.5)).buffer(-.15).buffer(.15, quad_segs=1).simplify(.3) for g in farm] + [rest.intersection(clay)]                    # 0 asphalt, 1 paving, 2 garden, 4 clay courts and the bed of the railway
farm[3] = unary_union([farm[3], rest.intersection(rail).difference(way.buffer(.1)).difference(newtown)]).simplify(.4)
# ---- cut into squares of 4 m and into triangles
V, I, key = [], [], {}
def vert(x, z, k):
    q = (round(x * 100), round(z * 100), k)
    if q not in key: key[q] = len(V) // 4; V.extend([q[0], q[1], k, min(255, round(wide.exterior.distance(Point(x, z)) * 20))])
    return key[q]
def cells(g, k, C):
    x0, z0, x1, z1 = g.bounds
    for i in range(int(x0 // C), int(x1 // C) + 1):
        col = g.intersection(box(i * C, z0 - 1, i * C + C, z1 + 1))
        if col.is_empty: continue
        for j in range(int(z0 // C), int(z1 // C) + 1):
            c = col.intersection(box(i * C, j * C, i * C + C, j * C + C))
            for p in getattr(c, 'geoms', [c]):
                if p.geom_type != 'Polygon' or p.area < .002: continue
                for t in shapely.constrained_delaunay_triangles(p).geoms:
                    a = list(t.exterior.coords)[:3]
                    if t.area < 1e-4: continue
                    s = (a[1][0] - a[0][0]) * (a[2][1] - a[0][1]) - (a[1][1] - a[0][1]) * (a[2][0] - a[0][0])
                    if s > 0: a = [a[0], a[2], a[1]]                                                  # counter-clockwise seen from above (z runs south)
                    n = [vert(x, z, k) for x, z in a]
                    if len(set(n)) == 3: I.extend(n)
near = unary_union([box(i * 8, j * 8, i * 8 + 8, j * 8 + 8) for i in range(-30, 30) for j in range(-30, 30) if box(i * 8, j * 8, i * 8 + 8, j * 8 + 8).intersects(CORE)])
for k, g in enumerate(layers):
    g = shapely.make_valid(g)
    for part, C in ((g.intersection(near), 4), (g.difference(near), 8)):
        if not part.is_empty: cells(part, k, C)
for k, g in zip((0, 1, 2, 4), farm): cells(shapely.make_valid(g), k, 24)
# ---- kerbs: where the asphalt ends, the raised side on the left hand
K = []
inner = ring.buffer(-.05)
for g in getattr(layers[0], 'geoms', [layers[0]]):
    if g.geom_type != 'Polygon': continue
    g = shapely.geometry.polygon.orient(g, 1)
    for r in [g.exterior, *g.interiors]:
        l = LineString(r.coords).intersection(inner)
        if l.geom_type == 'MultiLineString': l = linemerge(l)
        for q in getattr(l, 'geoms', [l]):
            if q.length > .5: K.append([round(v * 100) for p in q.simplify(.04).coords for v in p])
# ---- the houses along the streets towards the new town: storeys, then the outline in cm, counter-clockwise seen from above
B = []
for h, n in house:
    c = [round(v * 100) for p in list(shapely.geometry.polygon.orient(h, -1).exterior.coords)[:-1] for v in p]; B.append([n, *c])
# ---- the houses beyond: storeys where the map gives them, else by quarter (villas 2-3, offices and schools 3-4, blocks of flats 5; halls 2, sheds 1); tone of the roof (0 grey, 1 red, 2 pale) from the picture from above
import bake_rouah_above as pic
near_ = set(HOUSE); T_ = []
HIGH = {13391: 2, 13390: 3, 13389: 4, 13393: 4, 13510: 5, 13513: 4, 13512: 4, 13504: 4, 13505: 4, 13416: 4, 13499: 3, 12235: 3, 13514: 3}      # read off the surface model (30 m), beside blocks whose storeys are known: about one storey right or wrong
def storeys(k, o, p):
    n, c = o.get('num_floors'), p.centroid; a = p.area; r = (int(abs(c.x) * 7 + abs(c.y) * 13)) % 3
    if n: return n
    if k in HIGH: return HIGH[k]
    if a < 45 or o.get('class') == 'roof': return 1
    if newtown.buffer(3).contains(c): return 5 + (r == 0) if a > 90 else 3
    if math.hypot(c.x, c.y) > 200 and not (a > 3500 and c.x < 135):      # farther out nothing is mapped: a storey more than near the gate (assumed), since the surface model stands there as high above the ground as over the four storeys near by
        if c.x > 150 and c.y < 20: return 5 + (r == 0) if a > 150 else 4
        if c.y < -205 and c.x < 40: return 3 + (r > 0 and a > 170)
        return 4 + (r == 0) if a > 300 else 3 + (r > 0) if a > 110 else 2 + (r > 0)
    if c.y < -205 and c.x < 40: return 2 + (r == 0)                      # the villas beyond the railway
    if a > 3500 and c.x < 135: return 2                                    # the great hall behind the garden wall
    if a > 600: return 4 if c.x > -60 else 3 + (r == 0)
    return 2 + (r > 0)
from shapely.ops import split
def simple(p):            # without inner courts: cut through each of them
    if not p.interiors: return [p]
    c = Polygon(p.interiors[0]).centroid; x0, z0, x1, z1 = p.bounds; l = LineString([(c.x, z0 - 9), (c.x, z1 + 9)]) if x1 - x0 > z1 - z0 else LineString([(x0 - 9, c.y), (x1 + 9, c.y)])
    return [r for q in split(p, l).geoms if q.geom_type == 'Polygon' for r in simple(q)]
for k, o, p in isin:
    if k in near_: continue
    n, h = storeys(k, o, p), pic.tone(p); p = Polygon(p.exterior, [r for r in p.interiors if Polygon(r).area > 25] if p.geom_type == 'Polygon' else []) if p.geom_type == 'Polygon' else max(p.geoms, key=lambda g: g.area)
    for q in [Polygon(L(r)) for r in o.get('holes', [])]:
        if q.area > 25: p = p.difference(q.buffer(0))
    for q in getattr(p.simplify(.5), 'geoms', [p.simplify(.5)]):
        for r in simple(q):
            if r.area < 12: continue
            T_.append([n, h, *[round(v * 10) for t in list(shapely.geometry.polygon.orient(Polygon(r.exterior), -1).exterior.coords)[:-1] for v in t]])
tones = [pic.tone(h) for h, _ in house]
trees = pic.trees(rest.difference(solid.buffer(2.4)).difference(way.buffer(1.2)).difference(rail.buffer(1)).difference(clay.buffer(1)), way, newtown, solid)
R_ = [round(v, 1) for p in list(shapely.geometry.polygon.orient(wide, -1).exterior.coords)[:-1] for v in p]
open(os.environ.get('RING') or f'{ROOT}/src/site/rouah_ring.js', 'w').write('// The ground Bab Rouah takes over, metres from X0, Z0: x, z, x, z ... Written by tools/bake_rouah.py\nexport const RING = ' + json.dumps(R_, separators=(',', ':')) + ';\n')
import bake_rouah_relief as relief
D = {**relief.make(), 'houses': B, 'tones': tones, 'town': T_, 'trees': trees, 'v': V, 'i': I, 'kerb': K}
f = os.environ.get('OUT') or f'{ROOT}/public/data/rouah.json'; json.dump(D, open(f, 'w'), separators=(',', ':')); print(os.path.getsize(f) // 1024, 'KB', len(V) // 4, 'vertices', len(I) // 3, 'triangles', len(K), 'kerbs', [round(g.area) for g in layers])
if len(sys.argv) > 1:
    from PIL import Image, ImageDraw
    s = 3; m = Image.new('RGB', (int(424 * s), int(310 * s))); d = ImageDraw.Draw(m); q = lambda p: ((p[0] + 218) * s, (p[1] + 188) * s); col = [(70, 72, 78), (190, 175, 150), (80, 130, 60), (150, 130, 95), (170, 90, 60)]
    for n in range(0, len(I), 3): t = I[n:n + 3]; d.polygon([q((V[i * 4] / 100, V[i * 4 + 1] / 100)) for i in t], fill=col[V[t[0] * 4 + 2]])
    for k in K: d.line([q((k[i] / 100, k[i + 1] / 100)) for i in range(0, len(k), 2)], fill=(255, 255, 255))
    blk = [at(-14.3, -5.3), at(14.3, -5.3), at(14.3, 23.3), at(-14.3, 23.3)]; d.polygon([q(p) for p in blk], outline=(255, 0, 0)); d.polygon([q(p) for p in front.exterior.coords], outline=(255, 160, 0)); [d.polygon([q((b[i] / 100, b[i + 1] / 100)) for i in range(1, len(b), 2)], fill=(225, 170, 150), outline=(120, 40, 40)) for b in B]; m.save(sys.argv[1])
if len(sys.argv) > 2:       # the wider ground, the same way
    from PIL import Image, ImageDraw
    s = 2; m = Image.new('RGB', (1500, 1500)); d = ImageDraw.Draw(m); q = lambda p: ((p[0] + 360) * s, (p[1] + 360) * s); col = [(70, 72, 78), (190, 175, 150), (80, 130, 60), (150, 130, 95), (170, 90, 60)]
    for n in range(0, len(I), 3): t = I[n:n + 3]; d.polygon([q((V[i * 4] / 100, V[i * 4 + 1] / 100)) for i in t], fill=col[V[t[0] * 4 + 2]])
    for b in T_: d.polygon([q((b[i] / 10, b[i + 1] / 10)) for i in range(2, len(b), 2)], fill=[(150, 150, 150), (200, 110, 90), (235, 230, 220)][b[1]], outline=(40, 40, 40)); d.text(q((b[2] / 10, b[3] / 10)), str(b[0]), fill=(255, 0, 255))
    for i in range(0, len(trees), 3): x, y = q((trees[i] / 10, trees[i + 1] / 10)); d.ellipse((x - 5, y - 5, x + 5, y + 5), outline=(0, 255, 0))
    d.polygon([q((R_[i], R_[i + 1])) for i in range(0, len(R_), 2)], outline=(255, 0, 0)); m.save(sys.argv[2])
    print(len(T_), 'houses beyond', len(trees) // 3, 'trees', len(R_) // 2, 'corners of the ring')
    import numpy as np; v = np.array(pic.V_); print('red', np.percentile(v[:, 0], [10, 25, 50, 75, 90]), 'light', np.percentile(v[:, 1], [10, 25, 50, 75, 90]))

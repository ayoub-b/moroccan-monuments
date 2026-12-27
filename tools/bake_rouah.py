"""Bab Rouah: writes public/data/rouah.json. Ground as exact polygons (asphalt, pavement, lawn, rough ground), kerbs, walls, hedges, posts, from the Overture extract; local frame: origin x -1757, z 568 of the site, axes as in the viewer.
The outlines are mapped; road widths, pavements and the planting along them are drawn from the 1 m picture (satellogic.tif) and from photographs."""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frame import raw, ROOT
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import unary_union, linemerge
import shapely
X0, Z0 = -1757, 568
AREA = [(-120, -60), (-120, 74), (-58, 74), (-46, 50), (-6, 50), (28, 44), (112, 56), (112, -14), (80, -21), (76, -36), (60, -44), (46, -46), (22, -46), (23.5, -112), (-70, -112)]
ring = Polygon(AREA); L = lambda P: [(u - X0, -v - Z0) for u, v in P]
seg, use = raw('segment'), raw('land_use')
# ---- the block of the gate and its own frame: origin in the middle of the recessed outer face, s to the south along it, e to the inside
A = math.atan2(4.7, 28.2); E, S, O = (math.cos(A), math.sin(A)), (-math.sin(A), math.cos(A)), (-11.5, 13.6)
at = lambda u, d: (O[0] + S[0] * u + E[0] * d, O[1] + S[1] * u + E[1] * d)
# ---- roads
half = {'primary': 5.2, 'tertiary': 4.6, 'residential': 3.4, 'service': 2.9}
roads = []
for o in seg:
    if o.get('subtype') != 'road' or o['class'] not in half: continue
    l = LineString(L(o['line'])); 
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
lawn = gar.difference(asph.buffer(1.1)).difference(foot).difference(path)
lawn = unary_union([lawn, Polygon([at(-14, 23.4), at(-14, 40), at(14, 46), at(14.6, 23.4)]).difference(asph.buffer(2.6))]).difference(path).difference(box(-200, -200, -120, 200)).buffer(-.2).buffer(.2)
pave = unary_union([asph.buffer(3.4, quad_segs=5), foot, path, front.buffer(3)]).difference(asph).difference(lawn).difference(lane.difference(path))
lawn = unary_union([lawn, ring.buffer(1).difference(unary_union([asph, pave, lawn])).intersection(lawn.buffer(2.2))]).difference(Polygon([at(-15, -6), at(15, -6), at(15, 23.3), at(-15, 23.3)]))
stand = unary_union([Polygon([at(-14.2, -5.2), at(14.2, -5.2), at(14.2, 23.2), at(-14.2, 23.2)]), Polygon([at(-6.5, -26), at(6.5, -26), at(6.5, -5), at(-6.5, -5)]), Polygon([at(-7.5, 23), at(8.1, 23), at(8.1, 30.9), at(-7.5, 30.9)]), Polygon([at(-3.9, 30.8), at(3.9, 30.8), at(3.9, 36.6), at(-3.9, 36.6)])])   # gate, forecourt, terrace, stair
rough = ring.buffer(1).difference(unary_union([asph, pave, lawn]))
layers = [g.intersection(ring).simplify(.05).difference(stand) for g in (asph, pave, lawn, rough)]
# ---- cut into squares of 4 m and into triangles
V, I, key = [], [], {}
def vert(x, z, k):
    q = (round(x * 100), round(z * 100), k)
    if q not in key: key[q] = len(V) // 4; V.extend([q[0], q[1], k, min(255, round(ring.exterior.distance(Point(x, z)) * 20))])
    return key[q]
x0, z0, x1, z1 = ring.bounds; C = 4
for k, g in enumerate(layers):
    g = shapely.make_valid(g)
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
# ---- paint on the road: crossings (stripes along the road, laid across it) and broken lines between lanes: four corners in cm
cross, big = [], [(o, LineString(L(o['line']))) for o in seg if o.get('subtype') == 'road' and o['class'] in ('primary', 'tertiary')]
P = []
def quad(c, t, a, b):                                                                             # centre, unit direction, half length, half width
    q = [(c[0] + t[0] * i * a - t[1] * j * b, c[1] + t[1] * i * a + t[0] * j * b) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    if layers[0].contains(Polygon(q)): P.append([round(v * 100) for p in q for v in p])
for o in raw('infra'):
    if o.get('class') != 'crossing' or 'pt' not in o: continue
    c = L([o['pt']])[0]
    if not ring.contains(Point(c)): continue
    near = min((l for _, l in big), key=lambda l: l.distance(Point(c))); s = near.project(Point(c)); a, b = near.interpolate(max(0, s - 1)), near.interpolate(s + 1); n = math.hypot(b.x - a.x, b.y - a.y); t = ((b.x - a.x) / n, (b.y - a.y) / n); cross.append(c)
    for i in range(-14, 15): quad((c[0] - t[1] * i, c[1] + t[0] * i), t, 1.6, .25)
for o, l in big:
    if not l.intersects(ring): continue
    s = 2.
    while s < l.length - 2:
        a, b = l.interpolate(s - .5), l.interpolate(s + .5); t = (b.x - a.x, b.y - a.y); c = l.interpolate(s); s += 7.5
        if ring.contains(c) and min([math.hypot(c.x - q[0], c.y - q[1]) for q in cross] + [99]) > 6: quad((c.x, c.y), t, 1.5, .06)
import rouah_relief
D = {**rouah_relief.make(), 'paint': P, 'area': AREA, 'v': V, 'i': I, 'kerb': K}
f = f'{ROOT}/public/data/rouah.json'; json.dump(D, open(f, 'w'), separators=(',', ':')); print(os.path.getsize(f) // 1024, 'KB', len(V) // 4, 'vertices', len(I) // 3, 'triangles', len(K), 'kerbs', [round(g.area) for g in layers])
if len(sys.argv) > 1:
    from PIL import Image, ImageDraw
    s = 5; m = Image.new('RGB', (int(240 * s), int(190 * s))); d = ImageDraw.Draw(m); q = lambda p: ((p[0] + 122) * s, (p[1] + 114) * s); col = [(70, 72, 78), (190, 175, 150), (80, 130, 60), (150, 130, 95)]
    for n in range(0, len(I), 3): t = I[n:n + 3]; d.polygon([q((V[i * 4] / 100, V[i * 4 + 1] / 100)) for i in t], fill=col[V[t[0] * 4 + 2]])
    for k in K: d.line([q((k[i] / 100, k[i + 1] / 100)) for i in range(0, len(k), 2)], fill=(255, 255, 255))
    blk = [at(-14.3, -5.3), at(14.3, -5.3), at(14.3, 23.3), at(-14.3, 23.3)]; d.polygon([q(p) for p in blk], outline=(255, 0, 0)); d.polygon([q(p) for p in front.exterior.coords], outline=(255, 160, 0)); m.save(sys.argv[1])

"""Everything of the Marrakech site that is measured, in the site frame (frame.py), written to public/data/marrakech/.
ground.json   heights of the ground, decimetres: +-512 m by 4 m, +-10 km by 50 m. Flat within 330 m of the minaret, where the map has no levels
cover.webp    what the ground is made of, 0.36 m a pixel; mid.webp the same at 1.5 m. red: 0 earth, 128 paving, 255 asphalt; green: planted; blue: with paving a garden path, with earth the brick floor of the ruins
far.webp      colours of the plain, Sentinel-2
city.json     footprints with heights and a style (0 medina, 1 modern town, 2 special). Heights: mapped, else floors, else a guess from the surface model and the district
site.json     stumps, trees, lamps, benches, hedges, kerbs, walls, ramparts, roads, parterres, basins
atlas.json    the High Atlas as it stands over the horizon
usage: bake_site.py [ground cover mid far city site atlas]   (all of them without a name)"""
import sys, os, json, base64, struct, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frame import *
from PIL import Image, ImageDraw
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import unary_union, linemerge
from shapely.prepared import prep
from scipy.ndimage import grey_opening, gaussian_filter, maximum_filter
OUT = f'{ROOT}/public/data/marrakech/'; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(1158)
WANT = set(sys.argv[1:]) or {'ground', 'cover', 'mid', 'far', 'city', 'site', 'atlas'}
b64 = lambda a: base64.b64encode(a.tobytes() if hasattr(a, 'tobytes') else bytes(a)).decode()
def dump(n, o):
    if n[:-5] not in WANT: return
    json.dump(o, open(OUT + n, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, os.path.getsize(OUT + n) // 1024, 'KB')
r1 = lambda v: round(float(v), 1); r2 = lambda v: round(float(v), 2)
MEDINA = Polygon([(-620, 705), (-380, 700), (-370, 1010), (200, 1580), (1200, 1370), (1640, 900), (1570, 830), (1650, 560), (1940, 180), (1980, -650), (1160, -720), (1150, -1030), (780, -1060), (790, -1580), (-200, -1520), (-80, -640), (-540, -570), (-560, 110)])
# ---- ground
dem = np.load(f'{RAW}/dem.npz')['a'][0]; bare = gaussian_filter(grey_opening(gaussian_filter(dem, .6), 9), 3.2); i0 = 500; base = float(bare[i0 - 6:i0 + 6, i0 - 6:i0 + 6].mean()); bare = bare - base
def dem_at(u, v): x, y = np.clip((np.asarray(u) + 10000) / 20 - .5, 0, 998.9), np.clip((10000 - np.asarray(v)) / 20 - .5, 0, 998.9); i, j = x.astype(int), y.astype(int); a, b = x - i, y - j; return (bare[j, i] * (1 - a) + bare[j, i + 1] * a) * (1 - b) + (bare[j + 1, i] * (1 - a) + bare[j + 1, i + 1] * a) * b
def ground(u, v): u, v = np.asarray(u, float), np.asarray(v, float); d = np.maximum(np.hypot(np.maximum(np.abs(u - 130) - 420, 0), np.maximum(np.abs(v) - 290, 0)), 0) / 420; k = np.clip(d, 0, 1); k = k * k * (3 - 2 * k); return dem_at(u, v) * k       # level from the gardens to the great square, then the lie of the land
g = lambda half, n: np.meshgrid((np.arange(n) + .5) / n * 2 * half - half, -((np.arange(n) + .5) / n * 2 * half - half))
near, far = ground(*g(512, 256)), ground(*g(10000, 400)); print('ground', base, near.min(), near.max(), far.min(), far.max())
dump('ground.json', dict(near=b64((near * 100).round().astype('<i2')), far=b64((far * 10).round().astype('<i2')), base=r1(base)))
# ---- map
B, S, I, U, W, L = (raw(k) for k in ('building', 'segment', 'infra', 'land_use', 'water', 'land')); [o.setdefault('class', '') for o in S]
cen = lambda r: (sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r)); hyp = lambda p: math.hypot(*p)
WIDTH = dict(primary=14, secondary=11.5, tertiary=8.5, residential=6.2, unclassified=6.5, living_street=4.6, service=4.4, unknown=3.4, track=3.4, pedestrian=5, footway=2.5, path=2.0, steps=2.6, cycleway=2)
def cover(x0, x1, y0, y1, px, name, fine):
    if name[:-5] not in WANT: return [x0, -y1, x1 - x0, y1 - y0]
    k = 2; w, h = int((x1 - x0) / px), int((y1 - y0) / px); chan = [Image.new('L', (w * k, h * k), 0) for _ in range(3)]; D = [ImageDraw.Draw(c) for c in chan]; X = lambda p: ((p[0] - x0) / px * k, (y1 - p[1]) / px * k); win = box(x0 - 50, y0 - 50, x1 + 50, y1 + 50)
    def area(r, *v):
        for d, q in zip(D, v):
            if q is not None: d.polygon([X(p) for p in r], fill=q)
    def line(r, wd, *v):
        for d, q in zip(D, v):
            if q is None: continue
            t = max(1, round(wd / px * k)); d.line([X(p) for p in r], fill=q, width=t, joint='curve')
            if t > 3:
                for p in (r[0], r[-1]): a, b = X(p); d.ellipse([a - t / 2, b - t / 2, a + t / 2, b + t / 2], fill=q)
    D[0].polygon([X(p) for p in MEDINA.exterior.coords], fill=96)                    # packed earth and old paving between the houses of the medina
    see = lambda r: win.intersects(LineString(r) if len(r) > 1 else Point(r[0]))
    for o in U:
        if 'ring' not in o or not see(o['ring']): continue
        c = o['class']
        if c in ('garden', 'grass', 'park', 'village_green', 'orchard', 'farmland', 'golf_course', 'pitch', 'recreation_ground'): area(o['ring'], 0, 255 if c != 'farmland' else 150, 0)
        elif c in ('cemetery',): area(o['ring'], 0, 46, 0)
        elif c in ('pedestrian', 'plaza'): area(o['ring'], 128, 0, 0)
        elif c in ('construction', 'brownfield', 'greenfield'): area(o['ring'], 0, 20, 0)
        for q in o.get('holes', []): area(q, 128, 0, 0)
    roads = [o for o in S if o['subtype'] == 'road' and see(o['line'])]; big = [o for o in roads if o['class'] in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service')]
    for o in big: line(o['line'], WIDTH[o['class']] + (6 if o['class'] in ('primary', 'secondary', 'tertiary') else 1.6), 128, 0, 0)
    for o in I:
        if o['class'] == 'parking' and 'ring' in o and see(o['ring']): area(o['ring'], 235, 0, 0)
    for o in U:                                                                       # plots inside a garden stay green
        if o.get('class') == 'grass' and see(o['ring']): area(o['ring'], 0, 255, 0)
    gardens = [Polygon(o['ring']).buffer(0) for o in U if o['class'] in ('garden', 'grass', 'park', 'village_green') and see(o['ring'])]; gu = prep(unary_union(gardens)) if gardens else None
    for o in roads:
        if o['class'] in ('footway', 'path', 'pedestrian', 'steps', 'cycleway'): m = LineString(o['line']).interpolate(.5, normalized=True); line(o['line'], WIDTH[o['class']] * (1 if fine else 1.4), 128, 0, 255 if gu and gu.contains(m) else 0)
    for o in big: line(o['line'], WIDTH[o['class']], 255 if o['class'] not in ('living_street',) else 200, 0, 0)
    if fine: area(RUINS, 0, 0, 255); area(KSAR, 0, 0, 0); [area(r, 0, 0, 255) for r in ()]
    im = Image.merge('RGB', chan).resize((w, h), Image.LANCZOS); im.save(OUT + name, quality=88 if fine else 80, method=6); print(name, im.size, os.path.getsize(OUT + name) // 1024, 'KB'); return [x0, -y1, x1 - x0, y1 - y0]
RUINS = [(-84.2, -2), (-88, 59), (-4, 65), (-4, 58), (-1, 57.6), (-3.4, 6.8), (-6.3, 6.8), (-10, 6.4)]
ksar = min((o for o in B if abs(cen(o['ring'])[0] + 68) < 3 and abs(cen(o['ring'])[1] - 44) < 4), key=lambda o: -Polygon(o['ring']).area); KSAR = ksar['ring']
boxes = dict(cover=cover(-310, 611, -307, 307.4, .36, 'cover.webp', True), mid=cover(-1536, 1536, -1536, 1536, 1.5, 'mid.webp', False))
if 'far' in WANT: a = np.load(f'{RAW}/s2.npz')['a'].transpose(1, 2, 0).astype(float); a = np.clip(a / 255, 0, 1); Image.fromarray((np.clip(a * 1.04, 0, 1) * 255).astype('u1')).save(OUT + 'far.webp', quality=74, method=6); print('far.webp', os.path.getsize(OUT + 'far.webp') // 1024, 'KB')
# ---- houses
out = bytearray(); n = 0; special = []; op = grey_opening(gaussian_filter(dem, .5), 9)
HAND = [box(-90, -66, 13, 70), box(-60, -86, -24, -58)]                              # drawn by hand: mosque with its outbuildings, ruins
NAMED = {'Lalla Zahra Bin Alkouch': 'koubba', 'Dar Moulay Ali': 'dar'}
for b in B:
    if 'city' not in WANT and b.get('name', '') not in NAMED: continue
    p = Polygon(b['ring'], b.get('holes', [])).buffer(0)
    if p.is_empty or p.area < 7: continue
    c = p.centroid; nm = b.get('name', '')
    if any(h.contains(c) for h in HAND) or nm.startswith('Mosquée de la Koutoubia'): continue
    if nm in NAMED: special.append([NAMED[nm], [[r2(x), r2(y)] for x, y in list(p.exterior.coords)[:-1]], b.get('height')]); continue
    d = math.hypot(c.x, c.y); med = MEDINA.contains(c)
    for q in (p.geoms if p.geom_type != 'Polygon' else [p]):
        q = q.simplify(.25 if d < 900 else .7)
        if q.geom_type != 'Polygon' or q.area < 7: continue
        r = list(q.exterior.coords)[:-1]
        if len(r) < 3 or len(r) > 220: continue
        if not q.exterior.is_ccw: r.reverse()
        i, j = int(500 - c.y / 20), int(500 + c.x / 20); ds = float(dem[max(0, i - 1):i + 2, max(0, j - 1):j + 2].max() - op[i, j]) if 1 < i < 998 and 1 < j < 998 else 5; u = rng.random()
        if b.get('height'): h = b['height']
        elif b.get('num_floors'): h = b['num_floors'] * 3.2 + .9
        elif med: f = 1 if q.area < 26 or u < .10 else 2 if u < .62 else 3; h = f * (3.1 + .35 * rng.random()) + .9 + (1.5 * rng.random() if q.area > 300 else 0)     # nothing in the medina may stand higher than a palm
        else: f = int(np.clip(round(ds * 1.1 / 3.2 + rng.normal(.4, .8)), 1, 6)); f = min(f, 1 if q.area < 40 else 2 if q.area < 110 else 6); h = f * 3.2 + .9
        gs = ground([x for x, _ in r], [y for _, y in r]); out += struct.pack('<HhhH', len(r), int(round(gs.min() * 10)), int(round(gs.max() * 10)), int(round(h * 10))) + (np.array(r) * 10).clip(-32767, 32767).round().astype('<i2').tobytes(); n += 1
print('houses', n)
if 'city' in WANT: json.dump(b64(out), open(OUT + 'city.json', 'w')); print('city.json', os.path.getsize(OUT + 'city.json') // 1024, 'KB')
# ---- site
if not WANT & {'site', 'atlas'}: sys.exit()
houses = [Polygon(b['ring']).buffer(0) for b in B if hyp(cen(b['ring'])) < 1100]; HU = prep(unary_union([h.buffer(.6) for h in houses]))
stumps = []
for o in I:
    if o['class'] == 'wall' and 'ring' in o and Polygon(o['ring']).area < 4:
        q = Polygon(o['ring']).minimum_rotated_rectangle; c = list(q.exterior.coords); e = [math.dist(c[0], c[1]), math.dist(c[1], c[2])]; k = q.centroid
        if hyp((k.x, k.y)) < 130: stumps.append([r2(k.x), r2(k.y), r2(e[0]), r2(e[1]), r2(math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]))])
pts = lambda cl, R=1500: [[r1(o['pt'][0]), r1(o['pt'][1])] for o in I if o['class'] == cl and 'pt' in o and hyp(o['pt']) < R]
lines = lambda cl, R: [[[r2(x), r2(y)] for x, y in (o.get('line') or o['ring'])] for o in I if o['class'] == cl and ('line' in o or ('ring' in o and Polygon(o['ring']).area > 4)) and min(hyp(p) for p in (o.get('line') or o['ring'])) < R]
roads = [[o['class'], [[r1(x), r1(y)] for x, y in o['line']], o.get('name', '')] for o in S if o['subtype'] == 'road' and o['class'] in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service') and min(hyp(p) for p in o['line']) < 900]
walks = [[[r1(x), r1(y)] for x, y in o['line']] for o in S if o['class'] in ('footway', 'path', 'pedestrian', 'steps') and min(hyp(p) for p in o['line']) < 520]
strong = [o for o in S if o['subtype'] == 'road' and o['class'] in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'service') and min(hyp((p[0] - 120, p[1])) for p in o['line']) < 520]
RU = unary_union([LineString(o['line']).buffer(WIDTH[o['class']] / 2, cap_style=2, join_style=1) for o in strong] + [Point(p).buffer(WIDTH[o['class']] / 2 * .98, 6) for o in strong for p in (o['line'][0], o['line'][-1])]).buffer(1.4).buffer(-1.4); lane = unary_union([LineString(o['line']).buffer(2.3) for o in S if o['class'] in ('living_street',) and min(hyp(p) for p in o['line']) < 700]); kerb = []
for p in getattr(RU, 'geoms', [RU]):
    for ring in [p.exterior, *p.interiors]:
        l = LineString(ring.coords).simplify(.12).difference(unary_union([lane, *[h.buffer(.5) for h in houses if h.distance(Point(120, 0)) < 560 and h.area > 5]])); l = linemerge(l) if l.geom_type == 'MultiLineString' else l
        for q in getattr(l, 'geoms', [l]):
            if q.geom_type == 'LineString' and q.length > 3 and q.distance(Point(120, 0)) < 480: kerb.append([[r2(x), r2(y)] for x, y in q.coords])
def at_road(x, y): return RUP.contains(Point(x, y))
RUP = prep(RU.buffer(.4))
# trees: mapped ones, rows, and the peaks of the canopy raster
trees = []; taken = []
def tree(x, y, h, src):
    if any((x - a) ** 2 + (y - b) ** 2 < 5.3 for a, b in taken[-1400:]) : return
    if at_road(x, y) or HU.contains(Point(x, y)): return
    taken.append((x, y)); trees.append([r1(x), r1(y), r1(h), src])
canopy = np.load(f'{RAW}/canopy.npz')['a'][0]; ch = lambda x, y: float(canopy[int(np.clip(1000 - y, 3, 1996)) - 3:int(np.clip(1000 - y, 3, 1996)) + 4, int(np.clip(1000 + x, 3, 1996)) - 3:int(np.clip(1000 + x, 3, 1996)) + 4].max())
court = [[r1(o['pt'][0]), r1(o['pt'][1])] for o in L if o['class'] == 'tree' and 'pt' in o and -66 < o['pt'][0] < -18 and -20 < o['pt'][1] < -4]
for o in L:
    if o['class'] == 'tree' and 'pt' in o and hyp(o['pt']) < 1200 and [r1(o['pt'][0]), r1(o['pt'][1])] not in court: tree(*o['pt'], max(4, ch(*o['pt'])), 0)
for o in L:
    if o['class'] == 'tree_row' and 'line' in o and min(hyp(p) for p in o['line']) < 900:
        l = LineString(o['line'])
        for k in range(int(l.length / 7) + 1): p = l.interpolate(k * 7); tree(p.x, p.y, max(4, ch(p.x, p.y)), 1)
sm = gaussian_filter(canopy, 1.1); pk = (sm == maximum_filter(sm, 7)) & (sm > 2.4); ys, xs = np.nonzero(pk); order = np.argsort(np.hypot(xs - 1000, ys - 1000))
for k in order:
    x, y = xs[k] - 999.5, 999.5 - ys[k]
    if math.hypot(x, y) < 1000 and len(trees) < 5200: tree(x + rng.normal(0, .4), y + rng.normal(0, .4), float(canopy[ys[k], xs[k]]) + .6, 2)
print('trees', len(trees), 'stumps', len(stumps), 'kerb lines', len(kerb), 'court', len(court))
plots = [[o['class'], [[r2(x), r2(y)] for x, y in o['ring']]] for o in U if o['class'] in ('grass', 'garden', 'park') and min(hyp(p) for p in o['ring']) < 330]
basins = [[o.get('class'), [[r2(x), r2(y)] for x, y in o['ring']]] for o in W if 'ring' in o and min(hyp(p) for p in o['ring']) < 700]
foun = [[[r2(x), r2(y)] for x, y in o['ring']] for o in I if o['class'] == 'fountain' and 'ring' in o and min(hyp(p) for p in o['ring']) < 700]
ram = [[[r1(x), r1(y)] for x, y in (o.get('line') or o['ring'])] for o in I if o['class'] == 'city_wall']
cem = [[[r1(x), r1(y)] for x, y in o['ring']] for o in U if o['class'] == 'cemetery' and min(hyp(p) for p in o['ring']) < 700]
dump('site.json', dict(boxes=boxes, medina=[[x, y] for x, y in MEDINA.exterior.coords[:-1]], stumps=stumps, court=court, trees=trees, lamps=pts('street_lamp'), benches=pts('bench'), signals=pts('traffic_signals'), stops=pts('bus_stop', 700), taps=pts('drinking_water', 700), bins=pts('waste_basket', 700), post=pts('post_box', 900), jets=pts('fountain', 900), hedges=lines('hedge', 700), fences=lines('fence', 420), walls=lines('wall', 600), ramparts=ram, kerbs=kerb, roads=roads, walks=walks, plots=plots, basins=basins, fountains=foun, cemeteries=cem, special=special, ksar=[[r2(x), r2(y)] for x, y in KSAR], ruins=RUINS))
# ---- the High Atlas: true bearing and height over the horizon of every point of the raster, ridges kept, what is hidden dropped
z = np.load(f'{RAW}/atlas.npz'); A, az, R = z['a'], z['az'], z['r']; hole = np.isnan(A); print('atlas holes', hole.mean())
for j in range(1, A.shape[1]): A[:, j] = np.where(hole[:, j], A[:, j - 1], A[:, j])                 # a gap between two sheets takes the height before it
if True:
    eye = base + 6; Re = 6371000 / .87; elev = np.arctan2(A - eye - R[None, :] ** 2 / (2 * Re), R[None, :])
front = np.maximum.accumulate(np.concatenate([np.full((len(az), 1), -1.), elev[:, :-1]], 1), 1); seen = elev > front - .0012
AZ, RR = 3, 3; az2 = az[::AZ]; A2 = A[::AZ]; cols = np.unique(np.concatenate([np.arange(0, 420, RR), [419]])); print('atlas top', np.degrees(elev.max()), 'at bearing', np.degrees(az[np.unravel_index(elev.argmax(), elev.shape)[0]]), 'km', R[np.unravel_index(elev.argmax(), elev.shape)[1]] / 1000, A.max())
H = np.stack([A2[:, max(0, c - 1):c + 2].max(1) for c in cols], 1); dump('atlas.json', dict(n=[len(az2), len(cols)], az=[float(az2[0]), float(az2[-1])], r=[r1(v) for v in R[cols]], h=b64(H.round().astype('<i2')), eye=r1(eye)))

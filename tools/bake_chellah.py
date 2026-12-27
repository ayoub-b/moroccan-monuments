"""public/data/chellah.json: Chellah from above. python3 tools/bake_chellah.py
Outer walls, towers, paths, stairs and small buildings: Overture Maps / OpenStreetMap (ODbL, data/raw/*.json, landmarks.json).
Ground cover and trees: the 1 m picture of Satellogic EarthView, 12 November 2022 (CC BY 4.0; two tiles, fetched once into data/raw/chellah.tif); tree heights from the surface model in dem.npz less the bare ground in far.bin.
Roman town: read off the plan "Chellah Roman ruins plan" on Wikimedia Commons (picture 0321 of the reference set). It has no scale: the capitol, 48 x 26 m, gives .39 m to a pixel, the room between the baths and the east wall .36; .375 is used;
turn and place come from the mapped main street (12.5 degrees) and the stumps of the arch. Heights of walls are estimates.
Coordinates are viewer coordinates (x = u, z = -v) in decimetres."""
import base64, json, os, sys, urllib.request, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frame import *
os.chdir(ROOT)
TIF, B = 'data/raw/chellah.tif', 'https://satellogic-earthview.s3.us-west-2.amazonaws.com/'
import rasterio
from rasterio.merge import merge
from rasterio.warp import transform
from scipy.ndimage import map_coordinates, gaussian_filter, maximum_filter
def fetch():
    import re, tempfile, xml.etree.ElementTree as X
    d = tempfile.mkdtemp(); fs = []
    for east in ('700775', '701159'):
        x = X.fromstring(urllib.request.urlopen(f'{B}?list-type=2&prefix=data/tif/zone=29N/region={east}_', timeout=60).read())
        for k in (e.text for e in x.iter() if e.tag.endswith('}Key')):
            q = re.search(r'region=(\d+)_(\d+)/date=2022-11-12/.+_VISUAL\.tif$', k)
            if q and q[2] in ('3765095', '3765479'): f = f'{d}/{q[1]}_{q[2]}.tif'; urllib.request.urlretrieve(B + k, f); fs.append(f)
    ds = [rasterio.open(f) for f in sorted(fs)]; m, tr = merge(ds)
    with rasterio.open(TIF, 'w', driver='GTiff', height=m.shape[1], width=m.shape[2], count=3, dtype='uint8', crs=ds[0].crs, transform=tr, compress='deflate') as o: o.write(m[:3])
if not os.path.exists(TIF): fetch()
X0, Z0, NX, NZ = -880, 1645, 420, 305                                 # one metre grid of the ground cover
uu, vv = np.meshgrid(X0 + np.arange(NX) + .5, -(Z0 + np.arange(NZ) + .5))
t = rasterio.open(TIF); a = t.read().astype(float); lo, la = lonlat(uu, vv); x, y = transform('EPSG:4326', t.crs, lo.ravel(), la.ravel()); inv = ~t.transform; x, y = np.array(x), np.array(y)
im = np.stack([map_coordinates(b, [inv.d * x + inv.e * y + inv.f - .5, inv.a * x + inv.b * y + inv.c - .5], order=1, mode='nearest').reshape(NZ, NX) for b in a], -1)
R, G, Bl = (im[..., i] for i in range(3)); lum = im.mean(-1)
far = np.fromfile('data/raw/far.bin', '<i2').reshape(1000, 1000) / 10; dem = np.load('data/raw/dem.npz')['a'][0] - BASE
at = lambda A, u, v: map_coordinates(A, [(10000 - np.asarray(v, float)) / 20 - .5, (np.asarray(u, float) + 10000) / 20 - .5], order=1)
# bare ground is lighter and redder than its surroundings; the two tiles differ in tone, so each point is judged against a wide mean
mean = gaussian_filter(lum, 30); red = R / (Bl + 1); bare = np.clip((lum / mean - .98) * 1.5 + (red - np.median(red)) * .8, 0, 1); bare = gaussian_filter(bare, .8)
dark = np.clip(1 - gaussian_filter(lum, 1.2) / mean, -1, 1)
cover = (bare * 255).astype('u1')
# ---- walls and towers as they already stand in landmarks.json
D = json.load(open('public/data/landmarks.json')); ring = [w[1:] for w in D['walls'] if w[2] > 15000 and w[1] > -10000][0]; towers = [w[1:] for w in D['towers'] if w[0] == 4]
RING = [(ring[i] / 10, ring[i + 1] / 10) for i in range(0, len(ring), 2)]
# the outer line only (the mapped outline runs back along itself in one corner)
LINE = [(-733.5, 1917.5), (-690, 1922.3), (-645.5, 1929.4), (-560, 1881.2), (-517, 1857.5), (-477.5, 1834.0), (-493, 1794.5), (-508.5, 1753.5), (-525, 1711.6), (-541.6, 1672.4), (-586, 1668.6), (-630, 1671.4), (-674.4, 1674), (-719, 1677), (-764.5, 1682), (-808, 1687.6), (-849.6, 1699.0), (-829.9, 1736.6), (-823.2, 1746.6), (-803.2, 1783), (-786, 1816), (-769, 1848.6), (-751.5, 1881.6)]
from shapely.geometry import Polygon, Point, LineString
P = Polygon(LINE)
# ---- paths: [width dm, steps?, x, z, ...]
paths = []
for o in raw('segment'):
    l = o.get('line')
    if not l or o.get('class') not in ('footway', 'steps', 'path', 'pedestrian', None): continue
    s = LineString([(u, -v) for u, v in l])
    if s.intersection(P.buffer(2)).length < 3: continue
    c = s.intersection(P.buffer(-1.5))
    for g in (c.geoms if hasattr(c, 'geoms') else [c]):
        if g.length > 2: paths.append([o.get('class') == 'steps' and 1 or 0] + [round(q * 10) for p in g.coords for q in p[:2]])
# ---- the Roman town, from the pixels of its plan
A0, K, TH = (-608.0, 1809.8), .375, math.radians(12.5); rx, rz, dx, dz = math.cos(TH), -math.sin(TH), math.sin(TH), math.cos(TH)
def pl(px, py): e, f = (px - 190) * K, (py - 208) * K; return A0[0] + e * rx + f * dx, A0[1] + e * rz + f * dz
walls = []                                                            # [kind, height dm, thickness dm, x, z, ...]  kind 0 rubble, 1 cut stone
def W(h, th, *p, k=0): walls.append([k, round(h * 10), round(th * 10)] + [round(q * 10) for s in p for q in pl(*s)])
def grid(cx, cy, w, h, deg, nx, ny, H, th=.55, k=0, skip=()):           # a block of rooms: outer walls, then partitions with a doorway in each
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); q = lambda x, y: (cx + x * c - y * s, cy + x * s + y * c); g = .7 / K; n = 0
    def part(a, b, inner):
        nonlocal n; n += 1; hh = H * (.55 + .75 * ((n * 7919 + int(cx * 13)) % 97) / 97); l = math.hypot(b[0] - a[0], b[1] - a[1])
        if n in skip: return
        if inner and l > 2.6 * g: t = .5 - g / l; m = [(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) for f in (t, 1 - t)]; W(hh, th, q(*a), q(*m[0]), k=k); W(hh * .8, th, q(*m[1]), q(*b), k=k)
        else: W(hh, th, q(*a), q(*b), k=k)
    for j in range(ny + 1):
        for i in range(nx): y = -h / 2 + h * j / ny; part((-w / 2 + w * i / nx, y), (-w / 2 + w * (i + 1) / nx, y), 0 < j < ny or j == ny)
    for i in range(nx + 1):
        for j in range(ny): x = -w / 2 + w * i / nx; part((x, -h / 2 + h * j / ny), (x, -h / 2 + h * (j + 1) / ny), 0 < i < nx and ny > 1)
# capitol: the wall of its podium with a rounded west end, inner court, the row of nine vaulted shops on the street below
W(1.5, .8, (242, 148), (242, 105), (138, 105), (129, 109), (123.5, 117), (122, 127), k=1); W(1.6, .8, (122, 127), (122, 150), (124, 160), (132, 171), k=1)
W(.8, .6, (128, 125), (170, 125)); W(.6, .5, (128, 136), (170, 136)); W(.6, .5, (150, 125), (150, 148)); W(1.1, .8, (170, 115), (230, 115), (230, 148), k=1); W(1.0, .8, (170, 115), (170, 148), k=1); W(.7, .6, (196, 124), (221, 124), (221, 140), (196, 140), (196, 124), k=1)
W(3.4, .9, (132, 149), (242, 149), k=1)
for i in range(10): W((1.9, 1.2, 1.6, .9)[i % 4], .65, (132 + i * 12.2, 149), (132 + i * 12.2, 171), k=1)
# the building over the way by the arch, the baths with their round basin, blocks along the street
grid(151, 217, 32, 42, 8, 2, 4, .8); grid(227, 254, 88, 42, -15, 4, 2, 1.0, .75, 1, (6, 7)); grid(311, 230, 58, 33, -5, 5, 3, .8)
# the small baths and the narrow house beside them
grid(341, 288, 42, 40, 12, 2, 2, 1.1, .6); grid(371, 280, 14, 50, 6, 1, 3, .8)
# forum: the temple with its cells to the north, the row of nine shops to the south
grid(404, 121, 58, 36, -21, 5, 1, 1.2, .7, 1); grid(442, 99, 24, 24, -21, 2, 2, .8); grid(425, 205, 92, 18, -25, 9, 1, 1.5, .65, 1); grid(374, 213, 28, 16, -25, 1, 1, .6)
# houses of the upper terrace
grid(34, 53, 42, 27, 20, 3, 2, .8); grid(66, 66, 36, 46, 20, 2, 3, .9); grid(109, 62, 48, 52, 2, 3, 3, .7); grid(154, 37, 36, 48, 2, 3, 3, 1.0); W(1.3, .6, (175, 12), (175, 62)); W(1.2, .6, (184, 12), (184, 62)); W(.8, .5, (190, 12), (222, 12)); W(.7, .5, (190, 46), (226, 50)); grid(187, 76, 100, 27, 0, 7, 1, 1.0)
grid(271, 79, 37, 58, 1, 1, 3, 1.0, .7); grid(332, 76, 40, 42, -4, 2, 3, .8); grid(277, 143, 29, 30, 1, 1, 1, .7)
bath = [round(q * 10) for q in pl(229, 250)]
arch = [[round(q * 10) for q in pl(190, y)] for y in (188, 200, 216, 228)]
street = [round(q * 10) for x in (60, 120, 190, 280, 366) for q in pl(x, 208)] ; cross = [round(q * 10) for y in (60, 120, 208) for q in pl(247, y)]; forum = [round(q * 10) for p in ((384, 154), (446, 128), (463, 172), (386, 208)) for q in pl(*p)]
# ---- trees: dark crowns in the picture inside the walls, kept off paths, ruins and the necropolis
N0 = np.array([-579.5, 1832.5]); ax, az = np.array([.89, -.456]), np.array([.456, .89]); r = np.random.default_rng(1339)
near_path = [LineString([(p[i] / 10, p[i + 1] / 10) for i in range(1, len(p), 2)]) for p in paths] + [LineString([(-(-w[i]) / 10, w[i + 1] / 10) for i in range(3, len(w), 2)]) for w in walls]
from shapely.strtree import STRtree
T1, T2 = STRtree(near_path[:len(paths)]), STRtree(near_path[len(paths):]); keep = P.buffer(-5); trees = []; pts = np.empty((0, 2))
score = dark + .25 * gaussian_filter(r.normal(size=dark.shape), 1.5) * 4 * .25; peak = (score == maximum_filter(score, 5)) & (dark > -.02) & (bare < .35)
js, is_ = np.nonzero(peak); order = np.argsort(-score[js, is_])
for o in order:
    x, z = X0 + is_[o] + r.random(), Z0 + js[o] + r.random(); q = Point(x, z)
    if not keep.contains(q): continue
    e = np.array([x, z]) - N0; la_, lb = e @ ax, e @ az
    if -50 < la_ < 6 and -5 < lb < 35: continue
    if q.distance(near_path[T1.nearest(q)]) < 2.6 or q.distance(near_path[len(paths) + T2.nearest(q)]) < 2.2: continue
    h = float((at(dem, [x], [-z]) - at(far, [x], [-z]))[0]); north = z < 1745 and x > -775; sp = 7.0 if north else 5.6
    if len(pts) and np.min(np.hypot(*(pts - [x, z]).T)) < sp: continue
    pts = np.vstack([pts, [x, z]]); trees.append([round(x * 10), round(z * 10), round(10 * (min(15, max(6, h * .85 + 1)) * (.8 + .3 * r.random()) if north else 3.4 + 4.6 * r.random() ** 1.4)), int(north)])
    if len(trees) >= 420: break
# the colour of the land around, from the picture the distant ground is drawn with: the place fades into it at its edge
from PIL import Image
AX, AZ, AW, AH, AS = -970, 1620, 112, 74, 5
im = np.asarray(Image.open('public/data/ground_far.webp').convert('RGB')).astype(float); n = im.shape[0]
gx, gz = np.meshgrid(AX + AS * (np.arange(AW) + .5), AZ + AS * (np.arange(AH) + .5)); around = np.stack([map_coordinates(im[..., i], [(gz / 20000 + .5) * n - .5, (gx / 20000 + .5) * n - .5], order=1) for i in range(3)], -1).round().astype(np.uint8)
out = dict(around=dict(x=AX, z=AZ, w=AW, h=AH, s=AS, d=base64.b64encode(around.tobytes()).decode()), cover=dict(x=X0, z=Z0, w=NX, h=NZ, d=base64.b64encode(cover.tobytes()).decode()), line=[round(q * 10) for p in LINE for q in p], towers=towers, paths=paths, walls=walls, bath=bath, arch=arch, street=street, cross=cross, forum=forum, trees=trees)
json.dump(out, open('public/data/chellah.json', 'w'), separators=(',', ':')); print({k: len(v) for k, v in out.items()}, os.path.getsize('public/data/chellah.json'))

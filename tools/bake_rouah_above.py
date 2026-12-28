"""What the 1 m picture from above (Satellogic EarthView, CC BY 4.0, data/raw/satellogic.tif) tells bake_rouah.py: which roofs are grey, red or pale, and where trees stand. Local metres as there: x east, z south, origin at the gate."""
import numpy as np, rasterio
from rasterio.warp import transform
from scipy.ndimage import gaussian_filter
from shapely.geometry import Point
from shapely.prepared import prep
from shapely.strtree import STRtree
from frame import ROOT, lonlat
X0, Z0, R = -1757, 568, 420
g = np.arange(-R, R) + .5; X, Z = np.meshgrid(g, g); lon, lat = lonlat(X + X0, -(Z + Z0))
with rasterio.open(f'{ROOT}/data/raw/satellogic.tif') as T:
    a = T.read()[:3].astype(float); e, n = transform('EPSG:4326', T.crs, lon.ravel().tolist(), lat.ravel().tolist()); c, r = ~T.transform * (np.array(e), np.array(n))
    P = a[:, np.clip(r.astype(int), 0, a.shape[1] - 1), np.clip(c.astype(int), 0, a.shape[2] - 1)].reshape(3, 2 * R, 2 * R)
P = P * 255 / np.percentile(P, 99.5); S = np.stack([gaussian_filter(q, 1.4) for q in P])
def at(x, z): return S[:, int(np.clip(z + R, 0, 2 * R - 1)), int(np.clip(x + R, 0, 2 * R - 1))]
V_ = []
def tone(p):
    q = prep(p.buffer(-1) if p.buffer(-1).area > 8 else p); x0, z0, x1, z1 = p.bounds
    v = [P[:, int(z + R), int(x + R)] for x in np.arange(x0 + .5, x1, 1.5) for z in np.arange(z0 + .5, z1, 1.5) if abs(x) < R - 1 and abs(z) < R - 1 and q.contains(Point(x, z))]
    if not v: return 0
    m = np.median(v, 0); red = m[0] - .5 * (m[1] + m[2]); V_.append((round(red), round(m.mean()))); return 1 if red > -5 else 2 if m.mean() > 114 else 0
def trees(free, way, town, houses, gap=8.2):
    """crowns: x, z (dm), height (dm). Dark green in the picture, no nearer to each other than a crown is wide; along the streets of the new town one every 11 m"""
    rng = np.random.default_rng(1197); q = prep(free); x0, z0, x1, z1 = free.bounds; out, cell = [], {}
    def put(x, z, h, d):
        i, j = int(x // 10), int(z // 10)
        if any((x - u) ** 2 + (z - v) ** 2 < d * d for a in (-1, 0, 1) for b in (-1, 0, 1) for u, v in cell.get((i + a, j + b), [])): return
        cell.setdefault((i, j), []).append((x, z)); out.extend([round(x * 10), round(z * 10), round(h * 10)])
    for l in getattr(way.buffer(1.6, quad_segs=2).intersection(town).boundary, 'geoms', []):
        for s in np.arange(3, l.length, 11):
            p = l.interpolate(s)
            if q.contains(p) and houses.distance(p) > 2.2: put(p.x, p.y, 4.6 + 1.8 * rng.random(), 8)
    for _ in range(26000):
        x, z = rng.uniform(x0, x1), rng.uniform(z0, z1)
        if not (abs(x) < R - 2 and abs(z) < R - 2): continue
        c = at(x, z)
        if c[0] < 50 and c.mean() < 74 and q.contains(Point(x, z)): put(x, z, 6 + 4.5 * rng.random() ** 1.4, gap)
    return out

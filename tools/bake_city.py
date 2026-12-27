"""city.bin: footprints (int16 decimetres) with heights. Heights: mapped height, else floors, else the surface model minus the bare ground, else a guess by district."""
import sys, struct, numpy as np; sys.path.insert(0, 'tools')
from frame import *
from shapely.geometry import Polygon
from scipy.ndimage import grey_opening, gaussian_filter
rng = np.random.default_rng(3); dem = np.load('data/raw/dem.npz')['a'][0]; op = gaussian_filter(grey_opening(gaussian_filter(dem, .5), 7), 1.6)
far = np.fromfile('public/data/far.bin', '<i2').reshape(1000, 1000) / 10; near = np.fromfile('public/data/near.bin', '<i2').reshape(512, 512) / 100
def ground(u, v): return near[int(256 - v / 2), int(256 + u / 2)] if abs(u) < 500 and abs(v) < 500 else far[int(500 - v / 20), int(500 + u / 20)]
SKIP = ('Tour Hassan', 'Mausol', 'Mosquée Hassan', 'Tour Mohamed VI', 'Théâtre royal'); out = bytearray(); n = 0; special = {}
src = dict(mapped=0, floors=0, dsm=0)
for b in raw('building'):
    nm = b.get('name', ''); p = Polygon(b['ring'], b.get('holes', [])).buffer(0); c = p.centroid
    if any(s in nm for s in SKIP): special[nm] = dict(ring=[[round(x, 1), round(y, 1)] for x, y in b['ring']], h=b.get('height'), g=round(float(ground(c.x, c.y)), 1)); continue
    if p.is_empty or p.area < 9: continue
    if -64 < c.x < 78 and -222 < c.y < 9: continue            # on the esplanade: modelled by hand
    p = p.simplify(.35 if np.hypot(c.x, c.y) < 1200 else .9)
    for q in (p.geoms if p.geom_type != 'Polygon' else [p]):
        r = list(q.exterior.coords)[:-1]
        if len(r) < 3 or len(r) > 200: continue
        if q.exterior.is_ccw is False: r.reverse()
        if b.get('height'): h = b['height']; src['mapped'] += 1
        elif b.get('num_floors'): h = b['num_floors'] * 3.15 + .9; src['floors'] += 1
        else:
            i, j = int(500 - c.y / 20), int(500 + c.x / 20); d = float(dem[max(0, i - 1):i + 2, max(0, j - 1):j + 2].max() - op[i, j]) if 1 < i < 998 and 1 < j < 998 else 6
            h = 3.2 * max(1, round(np.clip(d * 1.15 + rng.normal(0, 1.4), 3.2, 24) / 3.2)) + .8; src['dsm'] += 1
        gs = [ground(x, y) for x, y in r]; out += struct.pack('<HhhH', len(r), int(round(min(gs) * 10)), int(round(max(gs) * 10)), int(round(h * 10))) + np.array(r).__mul__(10).clip(-32767, 32767).round().astype('<i2').tobytes(); n += 1
open('public/data/city.bin', 'wb').write(bytes(out)); json.dump(special, open('public/data/special.json', 'w'), ensure_ascii=False); print(n, src, len(out) // 1024, 'KB', {k: (v['h'], v['g']) for k, v in special.items()})

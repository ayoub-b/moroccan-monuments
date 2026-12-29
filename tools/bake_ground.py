"""Terrain heights and ground pictures. near.bin 2 m grid +-512 m, far.bin 20 m grid +-10 km (int16 centimetres / decimetres);
ground_near.webp (+-256 m), ground_mid.webp (+-1228 m), ground_far.webp (+-10 km)."""
import sys, numpy as np; sys.path.insert(0, 'tools')
from frame import *
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import grey_opening, gaussian_filter, map_coordinates, zoom, distance_transform_edt
rng = np.random.default_rng(7)
W, U, L, R, B, I = (raw(k) for k in ('water', 'land_use', 'land', 'segment', 'building', 'infra'))
def mask(polys, half, n, ss=1, width=0):
    N = n * ss; im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); k = N / (2 * half); P = lambda g: [((x + half) * k, (half - y) * k) for x, y in g]
    for o in polys:
        g = o.get('ring'); 
        if not g or max(p[0] for p in g) < -half or min(p[0] for p in g) > half or max(p[1] for p in g) < -half or min(p[1] for p in g) > half: continue
        d.polygon(P(g), fill=255)
        for h in o.get('holes', []): d.polygon(P(h), fill=0)
    return np.asarray(im.resize((n, n), Image.BOX) if ss > 1 else im, 'f4') / 255
def lines(half, n, ss=2):
    N = n * ss; k = N / (2 * half); road = Image.new('L', (N, N)); walk = Image.new('L', (N, N)); path = Image.new('L', (N, N)); mark = Image.new('L', (N, N))
    wd = dict(trunk=15, primary=12, secondary=11, tertiary=9, residential=7, living_street=6, service=5, unclassified=7, unknown=6)
    P = lambda g: [((x + half) * k, (half - y) * k) for x, y in g]
    for o in R:
        if 'line' not in o: continue
        c = o.get('class'); g = P(o['line'])
        if c in wd:
            ImageDraw.Draw(walk).line(g, fill=255, width=max(1, round((wd[c] + 4.5) * k)), joint='curve'); ImageDraw.Draw(road).line(g, fill=255, width=max(1, round(wd[c] * k)), joint='curve')
            if c in ('trunk', 'primary', 'secondary', 'tertiary') and k > 1.5: ImageDraw.Draw(mark).line(g, fill=255, width=max(1, round(.18 * k)))
        elif c in ('footway', 'pedestrian', 'steps', 'path', 'cycleway'): ImageDraw.Draw(path).line(g, fill=255, width=max(1, round(2.6 * k)), joint='curve')
    return [np.asarray(m.resize((n, n), Image.BOX), 'f4') / 255 for m in (road, walk, path, mark)]
# ---- heights
wat = [o for o in W if o.get('class') in ('river', 'ocean', 'canal', 'water') and 'ring' in o and (o.get('class') != 'water')]
dem = np.load('data/raw/dem.npz')['a'][0]
op = gaussian_filter(grey_opening(gaussian_filter(dem, .5), 7), 1.6)
wf = mask(wat, 10000, 1000, 4)
far = op - BASE; sea = -BASE
far = np.where(wf > .5, sea - 2.5, np.maximum(far, sea + 1.2)); np.save('data/raw/wf.npy', wf)
(far * 10).round().astype('<i2').tofile('data/raw/far.bin')
n, half = 512, 512
s = (np.arange(n) + .5) * 2 - half; uu, vv = np.meshgrid(s, -s)
h = map_coordinates(op, [(10000 - vv) / 20 - .5, (uu + 10000) / 20 - .5], order=1) - BASE
m = mask(wat, half, n, 4); 
def blend(h, u0, u1, v0, v1, z, soft):
    d = np.maximum(np.maximum(u0 - uu, uu - u1), np.maximum(v0 - vv, vv - v1)); w = np.clip(1 - d / soft, 0, 1); w = w * w * (3 - 2 * w); return h * (1 - w) + (z if np.isscalar(z) else z) * w
plate = np.interp(vv, [-300, -225, 0, 60, 130, 200], [1, .0, -.3, -5.5, -9.5, -14])
low = np.clip((uu * .713 + vv * .701 - 166) / 14, 0, 1); h = blend(h, -125, 98, -235, 190, plate * (1 - low) + h * low, 26)     # the hill ends at the avenue; beyond it the bank falls to the river road
h = blend(h, -118, 78, 8.5, 60, -6 - np.clip((vv - 40) / 22, 0, 1) * .6, 2.2)
h = blend(h, -73, 77.5, -224, 7, 0, 3.0); 
bank = distance_transform_edt(m < .5) * 2
h = np.where(m > .5, sea - 2.5, np.maximum(h, sea + 1.4)); h = np.where((m <= .5) & (bank < 5), np.minimum(h, sea + 1.4 + bank * .3), h)
from grade import grade                                                     # the roads get levels of their own (grade.py)
keep = ((uu > -76) & (uu < 80.5) & (vv > -227) & (vv < 10)) | ((uu > -121) & (uu < 81) & (vv > 6) & (vv < 62)) | (m > .5) | (bank < 5); h, _ = grade(h, uu, vv, R, keep); h = np.where(m > .5, h, np.maximum(h, sea + 1.4))
(h * 100).clip(-32000, 32000).round().astype('<i2').tofile('data/raw/near.bin'); np.save('data/raw/near.npy', h)
# ---- pictures
def noise(n, sc, amp):
    a = gaussian_filter(rng.standard_normal((n, n)).astype('f4'), sc, mode='wrap'); return a / a.std() * amp
col = lambda *c: np.array(c, 'f4')
cls = lambda k, *c: [o for o in (U if k == 'u' else L) if o.get('class') in c and 'ring' in o]
def paint(half, n, name, q):
    road, walk, path, mark = lines(half, n, 2); M = lambda p: mask(p, half, n, 2)[..., None]
    a = np.ones((n, n, 3), 'f4') * col(172, 158, 136) + noise(n, 6, 5)[..., None]
    lay = lambda a, m, c, nz=5, sc=3: a * (1 - m) + (c + noise(n, sc, nz)[..., None]) * m
    a = lay(a, M(cls('u', 'residential', 'commercial', 'retail', 'industrial')), col(176, 164, 146))
    a = lay(a, M(cls('u', 'park', 'garden', 'recreation_ground', 'village_green', 'golf_course') + cls('l', 'scrub', 'wood', 'forest', 'grassland', 'heath')), col(97, 108, 56), 8)
    a = lay(a, M(cls('u', 'grass', 'garden', 'flowerbed') + cls('l', 'grass')), col(93, 109, 52), 6, 2)   # close to the parks' colour: the outlines on the map are straight, lawns are not
    a = lay(a, M(cls('l', 'wood', 'forest')), col(74, 82, 46), 9)
    a = lay(a, M(cls('l', 'wetland')), col(116, 114, 82), 9); a = lay(a, M(cls('l', 'sand', 'beach', 'bare_rock', 'shingle')), col(205, 184, 146), 6)
    a = lay(a, M(cls('u', 'pitch', 'playground')), col(120, 124, 84)); a = lay(a, M(cls('u', 'cemetery')), col(178, 172, 158))
    a = lay(a, M(cls('u', 'pedestrian', 'plaza')), col(186, 168, 142)); a = lay(a, walk[..., None], col(184, 172, 154), 4); a = lay(a, path[..., None], col(190, 170, 142), 4)
    a = lay(a, M([o for o in I if o.get('class') == 'parking' and 'ring' in o]), col(118, 114, 110), 4)
    a = lay(a, road[..., None], col(96, 93, 91), 4, 2); a = lay(a, mark[..., None] * .8, col(215, 212, 204), 1)
    a = a * (1 - M(wat)) + col(74, 84, 74) * M(wat)
    Image.fromarray(a.clip(0, 255).astype('u1')).save(f'public/data/{name}.webp', quality=q, method=4)
paint(256, 2048, 'ground_near', 84); paint(1228, 4096, 'ground_mid', 78)
s2 = np.load('data/raw/s2.npz')['a'].transpose(1, 2, 0).astype('f4'); s2 = (s2 / 255) ** .82 * 255; g = s2.mean(-1, keepdims=True); s2 = g + (s2 - g) * 1.05
Image.fromarray(s2.clip(0, 255).astype('u1')).save('public/data/ground_far.webp', quality=82, method=4)
for n in ('mid', 'far'):      # small stand-ins, shown until the large ones have arrived
    Image.open(f'public/data/ground_{n}.webp').convert('RGB').resize((768, 768), Image.LANCZOS).save(f'public/data/ground_{n}_s.webp', quality=70, method=6)
print('near', h.min(), h.max(), [round(float(h[int(256 - v / 2), int(256 + u / 2)]), 1) for u, v in ((0, 0), (90, -100), (130, -60), (160, -60), (0, 30), (0, 150), (0, 250), (-150, -100), (300, 200))])

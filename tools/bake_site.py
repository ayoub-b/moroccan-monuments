"""site.json: pillars, walls, fences, gates, lamps, benches, trees and boats, all in the site frame (metres).
Pillars: positions, radii and most heights are from OpenStreetMap; Caillé's 1949 plan gives the bays they stand in. Heights OSM leaves out are filled in and flagged."""
import sys, numpy as np; sys.path.insert(0, 'tools')
from frame import *
from scipy.ndimage import maximum_filter, gaussian_filter
from shapely.geometry import Polygon, Point, LineString, box
from shapely.strtree import STRtree
rng = np.random.default_rng(1195)
I, L, U, W, B, R = (raw(k) for k in ('infra', 'land', 'land_use', 'water', 'building', 'segment'))
r2 = lambda g: [[round(float(x), 2), round(float(y), 2)] for x, y in g]
pillars = []
for o in I:
    if o.get('class') != 'artwork' or 'ring' not in o: continue
    c = np.mean(o['ring'][:-1], 0)
    if not(-75 < c[0] < 80 and -160 < c[1] < -40): continue
    r = float(np.mean([np.hypot(*(np.array(q) - c)) for q in o['ring']])); h = o.get('height') or 0; known = h > 0
    if not known: h = float(np.clip(rng.gamma(5, .62), 1.2, 6))
    h += rng.uniform(-.3, .3) * (not known)   # recorded heights stay as recorded
    pillars.append([round(float(c[0]), 2), round(float(c[1]), 2), round(r, 3), round(max(1.1, h), 2), int(h > 4.2 or (h > 2.9 and rng.random() < .45)), int(known)])
near = lambda p: -130 < p[0] < 140 and -270 < p[1] < 200
get = lambda c: [dict(line=r2(o.get('line') or o['ring']), h=o.get('height') or 0) for o in I if o.get('class') == c and ('line' in o or 'ring' in o) and near((o.get('line') or o['ring'])[0])]
pts = lambda src, c, rad: r2([o['pt'] for o in src if o.get('class') == c and 'pt' in o and np.hypot(*o['pt']) < rad])
# trees: mapped ones first, then crowns read off the canopy height map
trees = [[p[0], p[1], 0, 1] for p in pts(L, 'tree', 1500)]
a = np.load('data/raw/canopy.npz')['a'][0]; g = gaussian_filter(a, 1.6); pk = (g == maximum_filter(g, 7)) & (g > 2.6)
rr, cc = np.nonzero(pk); bt = STRtree([Polygon(b['ring']).buffer(0) for b in B]); bp = bt.geometries
have = {(round(t[0] / 5), round(t[1] / 5)) for t in trees}
for y, x in zip(rr, cc):
    u, v = x + .5 - 1500, 1500 - y - .5
    if -71 < u < 77 and -222 < v < 8: continue
    if (round(u / 5), round(v / 5)) in have or any(bp[i].contains(Point(u, v)) for i in bt.query(Point(u, v))): continue
    trees.append([u, v, round(float(a[max(0, y - 2):y + 3, max(0, x - 2):x + 3].max()), 1), 0])
for t in trees:
    if not t[2]:
        i, j = int(1500 - t[1]), int(t[0] + 1500); t[2] = round(float(a[max(0, i - 3):i + 4, max(0, j - 3):j + 4].max()), 1) if 3 < i < 2996 and 3 < j < 2996 else 6
print('pillars', len(pillars), 'known', sum(p[5] for p in pillars), 'trees', len(trees))
json.dump(dict(pillars=pillars, walls=get('wall'), fences=get('fence'), gates=pts(I, 'gate', 300), benches=pts(I, 'bench', 260), lamps=pts(I, 'street_lamp', 900), fountains=pts(I, 'fountain', 300),
    steps=[dict(line=r2(o['line'])) for o in R if o.get('class') == 'steps' and near(o['line'][0])], trees=trees), open('public/data/site.json', 'w'), separators=(',', ':'))

"""Step 0 of the playbook, second half: prints, for each site fetched by fetch.py, what is mapped within 350 m and every feature whose name matches the site's words."""
import json, math, sys, numpy as np
from collections import Counter
from shapely.geometry import Polygon, Point, LineString
from sites import SITES
def geom(o):
    if 'ring' in o:
        try: return Polygon(o['ring'], o.get('holes', [])).buffer(0)
        except Exception: return Polygon(o['ring']).buffer(0)
    if 'line' in o: return LineString(o['line'])
    return Point(o['pt'])
def rect(r):
    m = Polygon(r).minimum_rotated_rectangle; c = list(m.exterior.coords); a = math.dist(c[0], c[1]); b = math.dist(c[1], c[2]); return f'{max(a, b):.0f}x{min(a, b):.0f}'
only = sys.argv[1:]
for k, (lon, lat, kw) in SITES.items():
    if only and k not in only: continue
    D = {t: json.load(open(f'raw/{k}/{t}.json')) for t in ('building', 'part', 'infra', 'land', 'land_use', 'water')}
    c0 = Point(0, 0); near = lambda o, r: geom(o).distance(c0) < r
    B = [o for o in D['building'] if near(o, 350)]; P = [o for o in D['part'] if near(o, 350)]; I = [o for o in D['infra'] if near(o, 350)]; L = [o for o in D['land'] if near(o, 350)]; U = [o for o in D['land_use'] if near(o, 350) and geom(o).area < 3e6]; W = [o for o in D['water'] if near(o, 600)]
    print(f'\n=== {k}  ({lat}, {lon})')
    print(f'  within 350 m: {len(B)} buildings, {sum(1 for o in B if o.get("height"))} with height, {sum(1 for o in B if o.get("num_floors"))} with floors; {len(P)} building parts; median footprint {np.median([geom(o).area for o in B]) if B else 0:.0f} m2')
    print('  infra:', dict(Counter(o.get('class') for o in I).most_common(14)))
    print('  land:', dict(Counter(o.get('class') for o in L).most_common(8)), '| land use:', dict(Counter(o.get('class') for o in U).most_common(8)))
    print('  water within 600 m:', dict(Counter(o.get('class') for o in W).most_common(6)), [o['name'] for o in W if o.get('name')][:5])
    seen = set()
    for t in ('building', 'part', 'infra', 'land_use', 'land', 'water'):
        for o in D[t]:
            n = o.get('name', '')
            if not n or not any(w.lower() in n.lower() for w in kw) or not near(o, 600): continue
            g = geom(o); key = (n, round(g.centroid.x), round(g.centroid.y))
            if key in seen: continue
            seen.add(key)
            d = f'{t}/{o.get("class")}'
            if 'ring' in o: d += f' {rect(o["ring"])} m, {g.area:.0f} m2, {len(o["ring"]) - 1} pts, {len(o.get("holes", []))} holes'
            elif 'line' in o: d += f' line {g.length:.0f} m, {len(o["line"])} pts'
            else: d += ' point'
            if o.get('height'): d += f', h {o["height"]}'
            print(f'   * {n[:58]} | {d} | at {g.centroid.x:.0f},{g.centroid.y:.0f}')
    big = sorted([o for o in B if 'ring' in o], key=lambda o: -geom(o).area)[:4]
    print('  largest footprints:', [(o.get('name', '-')[:30], rect(o['ring']), len(o.get('holes', []))) for o in big])
    print('  wall length mapped:', round(sum(geom(o).length for o in I if o.get('class') == 'city_wall')), 'm city wall;', round(sum(geom(o).length for o in I if o.get('class') == 'wall')), 'm wall')

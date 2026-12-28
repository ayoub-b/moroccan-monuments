"""Buildings, water, roads, trees and land use round the Koutoubia, Marrakech, from Overture Maps (ODbL / CDLA).
Metres, origin at the centre of the minaret, x east, y north (frame.py turns them to the site's axes). Run from the repo root.
usage: tools/marrakech/fetch_overture.py building|water|land_use|segment|infra|land|place [radius in metres] [release]
Release 2026-12-16.0. Overture keeps only its latest releases online; when that one is gone, use the copies in sources/data/marrakech."""
import os, sys, json, math
import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc
from shapely import wkb
LON, LAT = -7.99359, 31.62412
KX, KY = 111320 * math.cos(math.radians(LAT)), 110870
RADIUS = {'building': 2600, 'water': 4000, 'land_use': 3200, 'segment': 2200, 'infra': 2200, 'land': 2600}
if len(sys.argv) < 2 or sys.argv[1] not in RADIUS: sys.exit(__doc__)
kind = sys.argv[1]; radius = float(sys.argv[2]) if len(sys.argv) > 2 else RADIUS[kind]
REL = f'overturemaps-us-west-2/release/{sys.argv[3] if len(sys.argv) > 3 else "2026-12-16.0"}/'
PATH = {'building': 'theme=buildings/type=building', 'water': 'theme=base/type=water', 'land_use': 'theme=base/type=land_use',
        'segment': 'theme=transportation/type=segment', 'infra': 'theme=base/type=infrastructure', 'land': 'theme=base/type=land'}[kind]
COLS = {'building': ['height', 'num_floors', 'class', 'names', 'min_height'], 'water': ['class', 'subtype', 'names'], 'land_use': ['class', 'subtype', 'names'],
        'segment': ['class', 'subtype', 'names'], 'infra': ['class', 'subtype', 'names', 'height'], 'land': ['class', 'subtype', 'names']}[kind]
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
d = ds.dataset(REL + PATH, filesystem=s3, format='parquet')
dx, dy = radius / KX, radius / KY
f = (pc.field('bbox', 'xmax') > LON - dx) & (pc.field('bbox', 'xmin') < LON + dx) & (pc.field('bbox', 'ymax') > LAT - dy) & (pc.field('bbox', 'ymin') < LAT + dy)
t = d.to_table(filter=f, columns=['geometry'] + COLS).to_pylist()
loc = lambda c: [[round((p[0] - LON) * KX, 2), round((p[1] - LAT) * KY, 2)] for p in c]
out = []
for r in t:
    g = wkb.loads(r['geometry'])
    for p in (g.geoms if g.geom_type.startswith('Multi') else [g]):
        o = {k: r[k] for k in COLS if k != 'names' and r[k] is not None}
        n = (r.get('names') or {}).get('primary')
        if n: o['name'] = n
        if p.geom_type == 'Polygon': o['ring'] = loc(p.exterior.coords); o['holes'] = [loc(i.coords) for i in p.interiors]
        elif p.geom_type == 'LineString': o['line'] = loc(p.coords)
        else: o['pt'] = loc(p.coords)[0]
        out.append(o)
os.makedirs('data/raw/marrakech', exist_ok=True); json.dump(out, open(f'data/raw/marrakech/{kind}.json', 'w'), ensure_ascii=False)
print(kind, len(out))

"""Step 0 of the playbook, first half: what is mapped round each site in sites.py.
One scan of each Overture Maps theme (ODbL) for all sites at once. Writes raw/<site>/<theme>.json in metres, x east and y north of the site's centre.
Needs: pip install pyarrow shapely numpy.   usage: python fetch.py [theme ...]   then: python report.py [site ...]"""
import os, sys, json, math, functools, operator, time
import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc
from shapely import wkb
from sites import SITES
R = 600
REL = 'overturemaps-us-west-2/release/2026-12-16.0/'
PATH = {'building': 'theme=buildings/type=building', 'part': 'theme=buildings/type=building_part', 'water': 'theme=base/type=water', 'land_use': 'theme=base/type=land_use',
        'infra': 'theme=base/type=infrastructure', 'land': 'theme=base/type=land'}
COLS = {'building': ['height', 'num_floors', 'class', 'names', 'subtype'], 'part': ['height', 'num_floors', 'names'], 'water': ['class', 'subtype', 'names'], 'land_use': ['class', 'subtype', 'names'],
        'infra': ['class', 'subtype', 'names', 'height'], 'land': ['class', 'subtype', 'names']}
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
box = {}
for k, (lon, lat, _) in SITES.items():
    kx, ky = 111320 * math.cos(math.radians(lat)), 110922; box[k] = (lon - R / kx, lon + R / kx, lat - R / ky, lat + R / ky, kx, ky)
f = functools.reduce(operator.or_, [(pc.field('bbox', 'xmax') > b[0]) & (pc.field('bbox', 'xmin') < b[1]) & (pc.field('bbox', 'ymax') > b[2]) & (pc.field('bbox', 'ymin') < b[3]) for b in box.values()])
for kind in sys.argv[1:] or PATH:
    t0 = time.time()
    try:
        d = ds.dataset(REL + PATH[kind], filesystem=s3, format='parquet'); t = d.to_table(filter=f, columns=['geometry', 'bbox'] + COLS[kind]).to_pylist()
    except Exception as e:
        print(kind, 'FAILED', str(e)[:300], flush=True); continue
    out = {k: [] for k in SITES}
    for r in t:
        bb = r['bbox']
        for k, b in box.items():
            if not (bb['xmax'] > b[0] and bb['xmin'] < b[1] and bb['ymax'] > b[2] and bb['ymin'] < b[3]): continue
            lon, lat, _ = SITES[k]; loc = lambda c: [[round((p[0] - lon) * b[4], 2), round((p[1] - lat) * b[5], 2)] for p in c]
            g = wkb.loads(r['geometry'])
            for p in (g.geoms if g.geom_type.startswith('Multi') else [g]):
                o = {c: r[c] for c in COLS[kind] if c != 'names' and r[c] is not None}; n = (r.get('names') or {}).get('primary')
                if n: o['name'] = n
                if p.geom_type == 'Polygon': o['ring'] = loc(p.exterior.coords); o['holes'] = [loc(i.coords) for i in p.interiors]
                elif p.geom_type == 'LineString': o['line'] = loc(p.coords)
                else: o['pt'] = loc(p.coords)[0]
                out[k].append(o)
    for k, v in out.items():
        os.makedirs(f'raw/{k}', exist_ok=True); json.dump(v, open(f'raw/{k}/{kind}.json', 'w'), ensure_ascii=False, default=str)
    print(kind, len(t), 'rows', round(time.time() - t0), 's', flush=True)

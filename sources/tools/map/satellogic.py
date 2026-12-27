"""Rebuilds data/raw/satellogic.tif (1 m satellite picture of the tower, 12 November 2022, Satellogic EarthView, CC BY 4.0, 25 MB).
It was used to check positions by eye; no bake script reads it. python3 satellogic.py"""
import os, re, urllib.parse as U, urllib.request, xml.etree.ElementTree as X
import rasterio
from rasterio.merge import merge
ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
B = 'https://satellogic-earthview.s3.us-west-2.amazonaws.com/'; E, N, DAY = 701012, 3766966, '2022-11-12'   # the tower, UTM zone 29N
os.environ['GDAL_DISABLE_READDIR_ON_OPEN'] = 'EMPTY_DIR'
def keys(prefix):
    more = ''
    while more is not None:                                          # a thousand names at a time
        x = X.fromstring(urllib.request.urlopen(f'{B}?list-type=2&prefix={prefix}' + (f'&continuation-token={U.quote(more, safe="")}' if more else ''), timeout=60).read())
        yield from (e.text for e in x.iter() if e.tag.endswith('}Key')); more = next((e.text for e in x.iter() if e.tag.endswith('}NextContinuationToken')), None)
fs = []
for east in (699, 700, 701, 702):                                    # tiles are named after their upper left corner, 384 m wide
    for k in keys(f'data/tif/zone=29N/region={east}'):
        q = re.search(r'region=(\d+)_(\d+)/date=([\d-]+)/.+_VISUAL\.tif$', k)
        if q and q[3] == DAY and abs(int(q[1]) + 192 - E) < 1750 and abs(int(q[2]) - 192 - N) < 1750: fs.append('/vsicurl/' + B + k)
print(len(fs), 'tiles'); ds = [rasterio.open(f) for f in sorted(fs)]; m, tr = merge(ds); os.makedirs(ROOT + '/data/raw', exist_ok=True)
with rasterio.open(ROOT + '/data/raw/satellogic.tif', 'w', driver='GTiff', height=m.shape[1], width=m.shape[2], count=3, dtype='uint8', crs=ds[0].crs, transform=tr, compress='deflate') as o: o.write(m[:3])
print(m.shape, o.bounds)

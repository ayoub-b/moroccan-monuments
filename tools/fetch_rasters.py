"""Rasters for the ground, each resampled into the site frame and written to data/raw/<name>.npz with the address it came from:
dem: Copernicus DEM GLO-30 (free licence). canopy: tree heights, Meta/WRI (CC BY 4.0). s2: ground colours, one Sentinel-2 scene of 15 April 2024 (Copernicus).
usage: fetch_rasters.py dem|canopy|s2 [scene]     s2 search: look for a cloudless scene again instead of the fixed one (the ground colours will change)"""
import os, sys, json, numpy as np, rasterio, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rasterio.windows import from_bounds
from pyproj import Transformer
from scipy.ndimage import map_coordinates
from frame import *
os.environ['GDAL_DISABLE_READDIR_ON_OPEN'] = 'EMPTY_DIR'
def sample(url, half, n, bands=1, order=1):
    s = (np.arange(n) + .5) / n * 2 * half - half
    uu, vv = np.meshgrid(s, -s); lo, la = lonlat(uu, vv)
    out = None
    with rasterio.open(url) as r:
        X, Y = Transformer.from_crs(4326, r.crs, always_xy=True).transform(lo, la)
        w = from_bounds(X.min() - 50 * r.res[0], Y.min() - 50 * r.res[1], X.max() + 50 * r.res[0], Y.max() + 50 * r.res[1], r.transform).intersection(rasterio.windows.Window(0, 0, r.width, r.height)).round_offsets().round_lengths()
        px = 2 * half / n / (abs(r.res[0]) * (KX if r.crs.is_geographic else 1)); f = max(1, int(px / 1.01))
        a = r.read(list(range(1, bands + 1)), window=w, out_shape=(bands, w.height // f, w.width // f), resampling=rasterio.enums.Resampling.average).astype('f4')
        c, l = ~r.window_transform(w) * (X, Y); c, l = c / f - .5, l / f - .5
        out = np.stack([map_coordinates(b, [l, c], order=order, mode='nearest') for b in a])
    return out
os.makedirs(f'{ROOT}/data/raw', exist_ok=True); k = (sys.argv + [''])[1]
DEM = 'https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N34_00_W007_00_DEM/Copernicus_DSM_COG_10_N34_00_W007_00_DEM.tif'
CANOPY = 'https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/033112310.tif'
S2 = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
SCENE = 'sentinel-s2-l2a-cogs/29/S/PT/2024/4/S2A_29SPT_20240415_0_L2A'   # 15 April 2024, cloud 0.05 %; the scene public/data/ground_*.webp are made from
def search():
    """the first scene with under 1 % cloud that covers the site: how SCENE was found"""
    import re
    best = None
    for sq in ('QT', 'PT', 'QU', 'PU'):
        for y, m in ((2024, 5), (2024, 6), (2023, 5), (2024, 4), (2023, 6)):
            u = f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/?list-type=2&delimiter=/&prefix=sentinel-s2-l2a-cogs/29/S/{sq}/{y}/{m}/'
            for d in re.findall(r'<Prefix>([^<]+L2A)/</Prefix>', urllib.request.urlopen(u, timeout=20).read().decode()):
                j = json.load(urllib.request.urlopen(f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/{d}/{d.split("/")[-1]}.json', timeout=20))
                p = j['properties']; cc, nod = p.get('eo:cloud_cover', 99), p.get('s2:nodata_pixel_percentage', p.get('sentinel:data_coverage', 0))
                bb = j['bbox']
                if bb[0] < LON - .1 and bb[2] > LON + .1 and bb[1] < LAT - .09 and bb[3] > LAT + .09 and cc < 1: best = (cc, d); break
            if best: break
        if best: break
    print(best); return best[1]
if k == 'dem': url = DEM; a = sample('/vsicurl/' + url, 10000, 1000)
elif k == 'canopy': url = CANOPY; a = sample('/vsicurl/' + url, 1500, 3000)
elif k == 's2':
    scene = sys.argv[2] if len(sys.argv) > 2 else SCENE; url = S2 + (search() if scene == 'search' else scene) + '/TCI.tif'; a = sample('/vsicurl/' + url, 10000, 2048, 3)
else: sys.exit(__doc__)
np.savez_compressed(f'{ROOT}/data/raw/{k}.npz', a=a.astype('f4' if k != 's2' else 'u1'), source=url); print(k, a.shape, float(a.min()), float(a.max()))

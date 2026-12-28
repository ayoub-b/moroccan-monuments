"""Rasters for Marrakech, written to data/raw/marrakech/<name>.npz with the address each came from.
dem: Copernicus DEM GLO-30 (free licence), +-10 km in the site frame. canopy: tree heights, Meta/WRI (CC BY 4.0). s2: ground colours, Sentinel-2 of 16 March 2024 (Copernicus), four tiles.
atlas: the same height model as seen from the esplanade: for every bearing between east and west by way of south, the ground from 9 to 95 km.
usage: tools/marrakech/fetch_rasters.py dem|canopy|s2|atlas"""
import os, sys, numpy as np, rasterio
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rasterio.windows import from_bounds, Window
from pyproj import Transformer
from scipy.ndimage import map_coordinates
from frame import *
CA = os.environ.get('CURL_CA_BUNDLE'); OPT = dict(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', **({'CURL_CA_BUNDLE': CA, 'GDAL_CURL_CA_BUNDLE': CA} if CA else {}))
def pull(url, lo, la, px, bands=1, order=1, pad=50):
    """values of one raster at the points lo, la; nan where it has none. px: how coarse, in metres, the reading may be"""
    with rasterio.Env(**OPT), rasterio.open('/vsicurl/' + url) as r:
        X, Y = Transformer.from_crs(4326, r.crs, always_xy=True).transform(lo, la); full = Window(0, 0, r.width, r.height); W = from_bounds(X.min() - pad * r.res[0], Y.min() - pad * r.res[1], X.max() + pad * r.res[0], Y.max() + pad * r.res[1], r.transform)
        try: w = W.intersection(full).round_offsets().round_lengths()
        except rasterio.errors.WindowError: return None
        if w.width < 2 or w.height < 2: return None
        f = max(1, int(px / (abs(r.res[0]) * (KX if r.crs.is_geographic else 1)) / 1.01)); a = r.read(list(range(1, bands + 1)), window=w, out_shape=(bands, max(2, w.height // f), max(2, w.width // f)), resampling=rasterio.enums.Resampling.average).astype('f4')
        c, l = ~r.window_transform(w) * (X, Y); c, l = c / (w.width / a.shape[2]) - .5, l / (w.height / a.shape[1]) - .5
        o = np.stack([map_coordinates(b, [l, c], order=order, mode='nearest') for b in a]); o[:, (c < -.6) | (l < -.6) | (c > a.shape[2] - .4) | (l > a.shape[1] - .4)] = np.nan; return o
def grid(half, n): s = (np.arange(n) + .5) / n * 2 * half - half; u, v = np.meshgrid(s, -s); return lonlat(u, v)
def mosaic(urls, lo, la, px, bands=1):
    out = None
    for u in urls:
        a = pull(u, lo, la, px, bands)
        if a is None: continue
        if bands == 3: a[:, a.sum(0) == 0] = np.nan
        out = a if out is None else np.where(np.isnan(out), a, out)
    return out
DEM = lambda n, w: f'https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N{n}_00_W{w:03d}_00_DEM/Copernicus_DSM_COG_10_N{n}_00_W{w:03d}_00_DEM.tif'
S2 = [f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/29/{b}/{s}/2024/3/S2A_29{b}{s}_20240316_0_L2A/TCI.tif' for b, s in (('R', 'NQ'), ('S', 'NR'), ('R', 'PQ'), ('S', 'PR'))]
CANOPY = ['https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/033130100.tif']
k = (sys.argv + [''])[1]; os.makedirs(RAW, exist_ok=True)
if k == 'dem': url = [DEM(31, 8), DEM(31, 9)]; a = mosaic(url, *grid(10000, 1000), 20)
elif k == 'canopy': url = CANOPY; a = mosaic(url, *grid(1000, 2000), 1)
elif k == 's2': url = S2; a = mosaic(url, *grid(10000, 2048), 10, 3)
elif k == 'atlas':
    url = [DEM(n, w) for n in (31, 30) for w in (8, 9)] + [DEM(31, 7), DEM(30, 7)]
    az = np.radians(np.arange(88, 262, .1)); r = np.geomspace(9000, 95000, 420); R, A = np.meshgrid(r, az); lo = LON + (TE + R * np.sin(A)) / KX; la = LAT + (TN + R * np.cos(A)) / KY   # true bearings, clockwise from north
    a = mosaic(url, lo, la, 90); np.savez_compressed(f'{RAW}/atlas.npz', a=a[0].astype('f4'), az=az, r=r, source=url); print('atlas', a.shape, np.nanmin(a), np.nanmax(a), float(np.isnan(a).mean())); sys.exit()
else: sys.exit(__doc__)
print(k, a.shape, 'missing', float(np.isnan(a).mean()), float(np.nanmin(a)), float(np.nanmax(a))); a = np.nan_to_num(a, nan=float(np.nanmedian(a)))
np.savez_compressed(f'{RAW}/{k}.npz', a=a.astype('f4' if k != 's2' else 'u1'), source=url)

"""A window of a remote GeoTIFF as a picture. python3 crop.py name https://.../x.tif lon lat dlon dlat"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import sys,rasterio,numpy as np
from rasterio.windows import from_bounds
from rasterio.warp import transform_bounds
from PIL import Image
name,u,x,y,dx,dy=sys.argv[1],sys.argv[2],*map(float,sys.argv[3:7])
with rasterio.open('/vsicurl/'+u) as r:
    b=transform_bounds('EPSG:4326',r.crs,x-dx,y-dy,x+dx,y+dy);a=r.read(window=from_bounds(*b,r.transform),boundless=True)
    print(name,r.crs,r.res,a.shape,a.dtype,'nonzero',round(float((a[0]>0).mean()),3))
    Image.fromarray(np.moveaxis(a[:3],0,2).astype('uint8')).save(f'{WORK}/{name}.png')

"""First look at the terrain: heights of a few points round the tower. python3 dem.py"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import os,math,numpy as np,rasterio
os.environ['GDAL_DISABLE_READDIR_ON_OPEN']='EMPTY_DIR'
from rasterio.windows import from_bounds
LON,LAT=-6.8229,34.0241;KX,KY=111320*math.cos(math.radians(LAT)),110922
rs=[]
for lo in ('W007',):
    r=rasterio.open(f'/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N34_00_{lo}_00_DEM/Copernicus_DSM_COG_10_N34_00_{lo}_00_DEM.tif')
    d=7000;w=from_bounds(LON-d/KX,LAT-d/KY,LON+d/KX,LAT+d/KY,r.transform).round_offsets().round_lengths();a=r.read(1,window=w);t=r.window_transform(w)
np.savez(WORK+'/dem.npz',a=a,t=np.array(t)[:6]);print(a.shape,a.min(),a.max())
import sys
inv=~t
for name,e,n in [('tower',10,4),('espl mid',45,-90),('mausoleum',135,-160),('north 40',-5,45),('north100',-30,100),('east60',120,-40),('east 150',250,-80),('east 300',400,-100),('river',560,100),('NE',200,250)]:
    c,l=inv*(LON+e/KX,LAT+n/KY);print(name,round(float(a[int(l),int(c)]),1))

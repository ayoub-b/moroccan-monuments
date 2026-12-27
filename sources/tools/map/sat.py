"""A crop of the satellite picture in site metres. Needs satellogic.py first. python3 sat.py x0 x1 y0 y1 metres-per-pixel name.png"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import sys; sys.path.insert(0,ROOT+'/tools')
from frame import *
import rasterio,numpy as np
from pyproj import Transformer
from scipy.ndimage import map_coordinates
from PIL import Image
r=rasterio.open(ROOT+'/data/raw/satellogic.tif'); a=r.read()
T=Transformer.from_crs(4326,r.crs,always_xy=True)
def crop(x0,x1,y0,y1,px,name):
    u,v=np.meshgrid(np.arange(x0,x1,px),np.arange(y1,y0,-px)); lo,la=lonlat(u,v); X,Y=T.transform(lo,la); c,l=~r.transform*(X,Y)
    Image.fromarray(np.stack([map_coordinates(b,[l-.5,c-.5],order=1,cval=0) for b in a],-1).astype('u1')).save(WORK+'/'+name)
c=list(map(float,sys.argv[1:6])); crop(*c,sys.argv[6])

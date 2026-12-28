"""Lays the plan (red) and the mapped buildings (blue) over the satellite picture. Needs satellogic.py and plan.py first. python3 overlay.py"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import json,math,numpy as np,rasterio
from pyproj import Transformer
from PIL import Image,ImageDraw
LON,LAT=-6.8229,34.0241;KX,KY=111320*math.cos(math.radians(LAT)),110922
A=math.radians(24.3);TC=(10.15,3.9)
def site2ll(u,v):
    e=TC[0]+u*math.cos(A)-v*math.sin(A);n=TC[1]+u*math.sin(A)+v*math.cos(A);return LON+e/KX,LAT+n/KY
def loc2site(e,n):
    e-=TC[0];n-=TC[1];return e*math.cos(A)+n*math.sin(A),-e*math.sin(A)+n*math.cos(A)
r=rasterio.open(ROOT+'/data/raw/satellogic.tif');m=r.read();print(m.shape,r.bounds)
T=Transformer.from_crs(4326,r.crs,always_xy=True)
R=6;U0,U1,V0,V1=-110,110,-250,40;W,H=(U1-U0)*R,(V1-V0)*R
uu,vv=np.meshgrid(U0+(np.arange(W)+.5)/R,V1-(np.arange(H)+.5)/R)
e=TC[0]+uu*math.cos(A)-vv*math.sin(A);n=TC[1]+uu*math.sin(A)+vv*math.cos(A)
X,Y=T.transform(LON+e/KX,LAT+n/KY);inv=~r.transform;c,l=inv*(X,Y)
from scipy.ndimage import map_coordinates as mc
im=np.stack([mc(b.astype(float),[l-.5,c-.5],order=1) for b in m],-1);im=np.clip((im-10)*1.15,0,255).astype('uint8')
im=Image.fromarray(im);im.save(WORK+'/site_plain.png');d=ImageDraw.Draw(im);P=lambda u,v:((u-U0)*R,(V1-v)*R)
D=np.load(WORK+'/dots.npy')
for x,y,*_ in D:
    u,v=-(x-1650)/18.35,(y-4037)/18.35;q=P(u,v);d.ellipse([q[0]-2,q[1]-2,q[0]+2,q[1]+2],outline=(255,0,0))
for b in json.load(open(ROOT+'/data/raw/building.json')):
    p=[P(*loc2site(*c)) for c in b['ring']]
    if any(0<a<W and 0<b_<H for a,b_ in p): d.line(p,fill=(0,255,255))
for k in range(-240,40,20): d.text((2,P(0,k)[1]),str(k),fill=(255,255,0))
for k in range(-100,110,20): d.text((P(k,0)[0],2),str(k),fill=(255,255,0))
im.save(WORK+'/overlay.png')

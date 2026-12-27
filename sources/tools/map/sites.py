"""Tree cover, terrain and buildings of the two sites, side by side. Run overture.py first. python3 sites.py"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import json,rasterio,numpy as np
from rasterio.windows import from_bounds
from rasterio.warp import transform_bounds
from shapely import wkt
from shapely.affinity import scale,translate
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
S={'Bahia':(-7.9822,31.6216,'033130100','N31_00_W008_00'),'Hassan':(-6.8229,34.0241,'033112310','N34_00_W007_00')}
fig,ax=plt.subplots(1,2,figsize=(18,9))
for a,(n,(x,y,q,d)) in zip(ax,S.items()):
    w,h=.0105,.009
    with rasterio.open(f'/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/{q}.tif') as r:
        b=transform_bounds('EPSG:4326',r.crs,x-w,y-h,x+w,y+h);c=r.read(1,window=from_bounds(*b,r.transform))
        c=c.astype(float);print(n,'canopy',c.shape,'res',r.res,'max',np.nanmax(c),'share>3m',round((c>3).mean(),3),'>8m',round((c>8).mean(),3))
    X,Y=x,y
    with rasterio.open(f'/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_{d}_DEM/Copernicus_DSM_COG_10_{d}_DEM.tif') as r:
        e=r.read(1,window=from_bounds(x-w,y-h,x+w,y+h,r.transform));print(n,'elevation',e.shape,e.min(),e.max())
    a.imshow(np.where(c>3,c,np.nan),extent=[x-w,x+w,y-h,y+h],cmap='Greens',vmin=0,vmax=15)
    for r in json.load(open(WORK+'/'+n+'_buildings.json')):
        g=wkt.loads(r['wkt']);hot=r['name'] and any(k in r['name'] for k in('Bahia','Hassan','Mausol'))
        for p in ([g] if g.geom_type=='Polygon' else g.geoms):
            a.plot(*p.exterior.xy,color='red' if hot else '#555',lw=1.6 if hot else .4)
            for i in p.interiors:a.plot(*i.xy,color='red' if hot else '#555',lw=.6)
        if hot:
            m=translate(g,-x,-y);m=scale(m,111320*np.cos(np.radians(y)),110900,origin=(0,0));q_=m.minimum_rotated_rectangle
            xs,ys=q_.exterior.xy;L=sorted({round(float(np.hypot(xs[i+1]-xs[i],ys[i+1]-ys[i])),1) for i in range(4)});print('  ',r['name'],'rect',L,'m area',round(m.area),'holes',len(g.interiors) if g.geom_type=='Polygon' else '-', 'h',r['height'])
    a.set_title(n);a.set_aspect(1/np.cos(np.radians(y)))
plt.tight_layout();plt.savefig(WORK+'/sites.png',dpi=75)

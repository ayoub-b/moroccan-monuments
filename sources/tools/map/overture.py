"""First look at the Overture buildings round two sites. The files the site uses come from tools/fetch_overture.py. python3 overture.py"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import os,collections,json
import pyarrow.fs as fs,pyarrow.dataset as ds,pyarrow.compute as pc
from shapely import wkb
p=os.environ.get('HTTPS_PROXY')
s=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=p)
R='overturemaps-us-west-2/release/2026-12-16.0/'
sites={'Bahia':(-7.9822,31.6216),'Hassan':(-6.8229,34.0241)}
d=ds.dataset(R+'theme=buildings/type=building',filesystem=s,format='parquet')
print(d.schema.names)
for n,(x,y) in sites.items():
    w=.0105;h=.009
    f=(pc.field('bbox','xmin')>x-w)&(pc.field('bbox','xmax')<x+w)&(pc.field('bbox','ymin')>y-h)&(pc.field('bbox','ymax')<y+h)
    t=d.to_table(filter=f,columns=['id','geometry','height','num_floors','names','sources','class','subtype'])
    L=t.to_pylist();print('\n##',n,'buildings in ~2x2 km:',len(L),'height',sum(r['height'] is not None for r in L),'floors',sum(r['num_floors'] is not None for r in L))
    print(collections.Counter(r['sources'][0]['dataset'] for r in L))
    for r in L:
        nm=(r['names'] or {}).get('primary')
        g=wkb.loads(r['geometry']);c=g.centroid
        if nm and abs(c.x-x)<.004 and abs(c.y-y)<.003: print('  ',nm,'|',r['class'],r['height'],round(g.area*111320*111320*.84),'m2',len(g.exterior.coords) if g.geom_type=='Polygon' else g.geom_type)
    json.dump([{**{k:r[k] for k in('height','num_floors','class')},'name':(r['names'] or {}).get('primary'),'wkt':wkb.loads(r['geometry']).wkt} for r in L],open(WORK+'/'+n+'_buildings.json','w'))

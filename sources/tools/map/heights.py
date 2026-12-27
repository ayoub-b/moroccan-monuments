"""Building heights from the Open Buildings 2.5D dataset (CC BY 4.0). Neither site is covered. python3 heights.py"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import json,subprocess,rasterio,numpy as np
from rasterio.windows import Window
from PIL import Image
m=json.loads(subprocess.run(['curl','-sS','-m','30','https://storage.googleapis.com/open-buildings-temporal-data/v1/manifests/0d_EPSG_32629_2023_06_30.json'],capture_output=True,text=True).stdout)
print([(b['id'],b.get('tilesetBandIndex')) for b in m['bands']])
for n,X,Y in [('Bahia',596532,3498944),('Hassan',701012,3766966)]:
    for s in [q for t in m['tilesets'] for q in t['sources']]:
        a=s['affineTransform'];d=s['dimensions'];c=(X-a['translateX'])*2;r=(a['translateY']-Y)*2
        if 0<=c<d['width'] and 0<=r<d['height']:
            u=m['uriPrefix'].replace('gs://','https://storage.googleapis.com/')+s['uris'][0]
            with rasterio.open('/vsicurl/'+u) as f:
                w=Window(int(c)-400,int(r)-400,800,800);A=f.read(window=w,boundless=True);print(n,f.count,f.descriptions,f.res,[(round(float(np.nanmin(b)),2),round(float(np.nanpercentile(b,95)),2),round(float(np.nanmax(b)),2)) for b in A])
                h=A[[i for i,b in enumerate(A) if np.nanmax(b)>1.5][0]] if any(np.nanmax(b)>1.5 for b in A) else A[0]
                Image.fromarray((np.clip(np.nan_to_num(h)/max(np.nanmax(h),1e-6),0,1)*255).astype('uint8')).save(f'{WORK}/h_{n}.png')
            break
    else: print(n,'no tile')

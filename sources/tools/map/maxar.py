"""Which Maxar Open Data pictures (CC BY-NC 4.0) cover the two sites? Nothing from Maxar is used in the model. python3 maxar.py"""
import json,subprocess,concurrent.futures as cf,posixpath
B='https://maxar-opendata.s3.amazonaws.com/events/'
def get(u):
    r=subprocess.run(['curl','-sS','-m','60',u],capture_output=True,text=True)
    try:return json.loads(r.stdout)
    except Exception:return None
sites={'Bahia':(-7.9822,31.6216),'Hassan':(-6.8229,34.0241)}
for ev in ['Morocco-Earthquake-Sept-2023','Morocco-Flooding-Dec-2025']:
    c=get(B+ev+'/collection.json')
    kids=[posixpath.normpath(ev+'/'+l['href']) for l in c['links'] if l['rel']=='child']
    print('\n##',ev,len(kids),'acquisitions; licence',c.get('license'),c['extent']['spatial']['bbox'][0])
    with cf.ThreadPoolExecutor(8) as ex: cols=list(ex.map(lambda k:(k,get(B+k)),kids))
    items=[]
    for k,a in cols:
        if not a: print('miss',k);continue
        for n,(x,y) in sites.items():
            b=a['extent']['spatial']['bbox'][0]
            if b[0]<=x<=b[2] and b[1]<=y<=b[3]:
                for l in a['links']:
                    if l['rel']=='item': items.append((n,x,y,posixpath.normpath(posixpath.dirname(k)+'/'+l['href'])))
    with cf.ThreadPoolExecutor(16) as ex: res=list(ex.map(lambda t:(t,get(B+t[3])),items))
    for (n,x,y,p),i in res:
        if not i: continue
        b=i['bbox']
        if b[0]<=x<=b[2] and b[1]<=y<=b[3]:
            q=i['properties'];print(n,q.get('datetime'),'gsd',q.get('gsd'),'cloud',q.get('tile:clouds_percent'),'offnadir',q.get('view:off_nadir'),q.get('platform') or q.get('vehicle_name'),posixpath.normpath(posixpath.dirname(p)+'/'+i['assets']['visual']['href']) if 'visual' in i['assets'] else list(i['assets']))

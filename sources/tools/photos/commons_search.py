"""Search Commons and save small previews. python3 commons_search.py outdir "name|how many|words" ...   Waits a minute between searches; stop when it prints 429 and try much later."""
import time,sys,json,urllib.request,urllib.parse,os
UA={'User-Agent':'heritage-photo-survey/1.0 (generic research client)'}; out=sys.argv[1]; os.makedirs(out,exist_ok=True)
for a in sys.argv[2:]:
  k,n,q=a.split('|'); time.sleep(45); u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','generator':'search','gsrnamespace':6,'gsrlimit':int(n)+4,'gsrsearch':q+' filetype:bitmap','prop':'imageinfo','iiprop':'url|size','iiurlwidth':500})
  time.sleep(20)
  try: d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30))
  except Exception as e: print(k,e); continue
  i=0
  for p in sorted(d.get('query',{}).get('pages',{}).values(),key=lambda p:p['index']):
    if i>=int(n): break
    try:
      time.sleep(3)
      b=urllib.request.urlopen(urllib.request.Request(p['imageinfo'][0]['thumburl'],headers=UA),timeout=30).read(); open(f'{out}/{k}{i}.jpg','wb').write(b); print(k,i,p['title'],flush=True); i+=1
    except Exception as e: print(k,e)

"""List the files of Wikimedia Commons categories with size, licence and author. python3 commons_list.py out.json "Hassan Tower" "Mausoleum of Mohammed V" ..."""
import json,subprocess,time,urllib.parse as U,sys
def g(p):
    for k in range(5):
        s=subprocess.run(['curl','-sS','-m','12','-A','heritage-photo-survey/1.0 (generic research client)','https://commons.wikimedia.org/w/api.php?format=json&formatversion=2&'+p],capture_output=True,text=True).stdout
        if s.startswith('{'): return json.loads(s)
        time.sleep(60*(k+1))
out={}
for c in sys.argv[2:]:
    d=g('action=query&generator=categorymembers&gcmtype=file&gcmlimit=250&prop=imageinfo&iiprop=size|extmetadata|url&iiurlwidth=1280&iiextmetadatafilter=LicenseShortName|Artist|DateTimeOriginal&gcmtitle='+U.quote('Category:'+c))
    P=(d or {}).get('query',{}).get('pages',[]);print('##',c,len(P),flush=True)
    for p in P:
        i=p.get('imageinfo',[{}])[0];out[p['title']]={'c':c,'w':i.get('width'),'h':i.get('height'),'t':i.get('thumburl'),'l':i.get('extmetadata',{}).get('LicenseShortName',{}).get('value'),'a':i.get('extmetadata',{}).get('Artist',{}).get('value')}
    time.sleep(60)
json.dump(out,open(sys.argv[1],'w'),ensure_ascii=False)
for k,v in out.items(): print(v['w'],v['h'],(v['l'] or '')[:12],k[5:110])

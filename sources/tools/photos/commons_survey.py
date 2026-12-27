"""How many files, how large and under which licences, in a category and the ones below it. python3 commons_survey.py "Hassan Tower" ..."""
import json,subprocess,urllib.parse,collections,sys
def api(**p):
    p.update(format='json',formatversion=2)
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(p)
    import time
    for k in range(8):
        r=subprocess.run(['curl','-sS','-m','40','-A','heritage-photo-survey/1.0 (generic research client)',u],capture_output=True,text=True)
        if r.stdout.startswith('{'): time.sleep(1.2); break
        time.sleep(15*(k+1))
    return json.loads(r.stdout)
def walk(root,depth=3):
    seen={root};q=[(root,0)];files={}
    while q and len(seen)<150:
        c,d=q.pop(0);cont={}
        while True:
            r=api(action='query',generator='categorymembers',gcmtitle='Category:'+c,gcmlimit=200,gcmtype='file|subcat',prop='imageinfo',iiprop='size|extmetadata|mime',iiextmetadatafilter='LicenseShortName',**cont)
            for p in r.get('query',{}).get('pages',[]):
                if p['ns']==14:
                    t=p['title'][9:]
                    if t not in seen and d<depth: seen.add(t);q.append((t,d+1))
                elif 'imageinfo' in p:
                    i=p['imageinfo'][0];files[p['title']]=(i['width']*i['height']/1e6,i.get('extmetadata',{}).get('LicenseShortName',{}).get('value','?'),i['mime'],c)
            if 'continue' in r: cont=r['continue']
            else: break
    return files,seen
for c in sys.argv[1:]:
    f,s=walk(c)
    print('\n##',c,'files',len(f),'cats',len(s),'>=8MP',sum(v[0]>=8 for v in f.values()),'>=20MP',sum(v[0]>=20 for v in f.values()))
    print(' licences',collections.Counter(v[1] for v in f.values()).most_common(8))
    print(' mimes',collections.Counter(v[2] for v in f.values()).most_common(6))
    for k,n in collections.Counter(v[3] for v in f.values()).most_common(30): print('   ',n,k)
    json.dump(f,open(c.replace(' ','_')+'.json','w'))

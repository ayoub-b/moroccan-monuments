"""Author, licence and size of pictures on Wikimedia Commons. python3 commons_licences.py titles.txt out.json   titles.txt: as for commons_get.py, or one title a line.
Fifty titles in one request, a minute between requests; after a refusal it waits 1, 5, then 15 minutes, and stops if it is still refused. Run it again to go on where it stopped."""
import html, json, os, re, subprocess, sys, time, urllib.parse as U
UA = 'heritage-photo-survey/1.0 (generic research client)'; out = json.load(open(sys.argv[2])) if os.path.exists(sys.argv[2]) else {}
T = [l.strip().split('|')[-1] for l in open(sys.argv[1], encoding='utf-8') if l.strip()]; T = [t if t.startswith('File:') else 'File:' + t for t in T]; T = [t for t in dict.fromkeys(T) if t not in out]
clean = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', ' ', s or ''))).strip(); waits = [60, 300, 900]
while T:
    q = U.urlencode(dict(action='query', format='json', formatversion=2, maxlag=5, prop='imageinfo', iiprop='extmetadata|url|size', titles='|'.join(T[:50])))
    r = subprocess.run(['curl', '-sS', '-m', '60', '-A', UA, '-w', '%{http_code}', '--data', q, 'https://commons.wikimedia.org/w/api.php'], capture_output=True, text=True); s, code = r.stdout[:-3], r.stdout[-3:]
    if code != '200' or '"error"' in s[:100]:
        if not waits: sys.exit('still refused: try again much later')
        print(code, 'waiting', waits[0], 's', flush=True); time.sleep(waits.pop(0)); continue
    j = json.loads(s)['query']; same = {n['to']: n['from'] for n in j.get('normalized', [])}; waits = [60, 300, 900]
    for p in j['pages']:
        if 'imageinfo' not in p: print('not found:', p['title']); continue
        i = p['imageinfo'][0]; e = {k: clean(str(v['value'])) for k, v in i['extmetadata'].items()}
        out[same.get(p['title'], p['title'])] = dict(author=e.get('Artist'), licence=e.get('LicenseShortName'), licence_url=e.get('LicenseUrl'), credit=e.get('Credit'), attribution=e.get('Attribution'), page=i['descriptionurl'], width=i['width'], height=i['height'])
    json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1); T = T[50:]
    if T: time.sleep(60)
print(len(out), 'pictures')

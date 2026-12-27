"""Save pictures from Wikimedia Commons by title. python3 commons_get.py outdir titles.txt [width]   titles.txt: one "name.jpg|Title on Commons.jpg" a line.
One picture every few seconds; after a refusal (429) it waits 1, 5, then 15 minutes, and stops if it is still refused. Pictures already there are kept."""
import json, os, subprocess, sys, time, urllib.parse as U
UA = 'heritage-photo-survey/1.0 (generic research client)'; out, W = sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 1600; os.makedirs(out, exist_ok=True)
todo = [l.strip().split('|', 1) for l in open(sys.argv[2], encoding='utf-8') if '|' in l]; todo = [(f, t if t.startswith('File:') else 'File:' + t) for f, t in todo if not os.path.exists(f'{out}/{f}')]
def curl(*a):
    for wait in (60, 300, 900, None):
        r = subprocess.run(['curl', '-sS', '-L', '-m', '60', '-A', UA, '-w', '%{http_code}', *a], capture_output=True, text=True); s, code = r.stdout[:-3], r.stdout[-3:]
        if code != '429' and '"error"' not in s[:100]: return s, code
        print('refused, waiting', wait, 's', flush=True)
        if wait is None: sys.exit('still refused: try again much later')
        time.sleep(wait)
for i in range(0, len(todo), 50):
    b = todo[i:i + 50]; q = U.urlencode(dict(action='query', format='json', formatversion=2, maxlag=5, prop='imageinfo', iiprop='url|size', iiurlwidth=W, titles='|'.join(t for _, t in b)))
    s, code = curl('--data', q, 'https://commons.wikimedia.org/w/api.php'); j = json.loads(s)['query']; same = {n['to']: n['from'] for n in j.get('normalized', [])}
    url = {same.get(p['title'], p['title']): p['imageinfo'][0].get('thumburl') or p['imageinfo'][0]['url'] for p in j['pages'] if 'imageinfo' in p}
    for f, t in b:
        if t not in url: print('not found:', t); continue
        time.sleep(4); _, code = curl('-o', f'{out}/{f}.part', url[t]); print(f, code, t, flush=True)
        if code == '200': os.replace(f'{out}/{f}.part', f'{out}/{f}')
        elif os.path.exists(f'{out}/{f}.part'): os.remove(f'{out}/{f}.part')
    if i + 50 < len(todo): time.sleep(60)

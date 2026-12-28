# All captions side by side, English and Arabic, for somebody who reads Arabic to check: writes sources/captions-ar.txt
import os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
S='src/'; out=[]; n=0
for f in ['places.js','site/kasbah_spots.js','site/chellah_spots.js','site/rouah_spots.js']:
    s=open(S+f).read(); out.append('## '+f.split('/')[-1])
    # triples en/fr/ar
    q=r"(?:'((?:[^'\\]|\\.)*)'|`((?:[^`\\]|\\.)*)`|\"((?:[^\"\\]|\\.)*)\")"
    for m in re.finditer(r"en:\s*"+q+r",\s*fr:\s*"+q+r",\s*ar:\s*"+q,s):
        g=[x for x in m.groups() if x is not None]; n+=1; out.append(f"[{n}] EN: {g[0]}\n[{n}] AR: {g[-1]}")
i=open(S+'places.js').read()
for l in i.split('\n'):
    if re.match(r"\s*ar:\s*[\[{]",l): out.append('## interface / about (Arabic only)\n'+l.strip())
t='\n'.join(out); open('sources/captions-ar.txt','w').write(t); print(n,len(t))

"""Draws a carved panel from royal.json in grey. python3 prev.py public/data/royal.json name,x0,y0,x1,y1,pixels-per-metre,out.png ...   ("name_" draws the light version)"""
import json,sys
from PIL import Image, ImageDraw
F=json.load(open(sys.argv[1])); S=F['shapes']
def ring(i,x,y):
    r=[(x/1000,y/1000)]; s=S[i]
    for k in range(0,len(s),2): x+=s[k]; y+=s[k+1]; r.append((x/1000,y/1000))
    return r
def draw(n,x0,y0,x1,y1,sc,out,lo=False):
    f=F[n]; f=f['lo'] if lo else f; W,H=int((x1-x0)*sc),int((y1-y0)*sc); im=Image.new('L',(W,H),20)
    for d,ps in zip(f['depths'],f['caps']):
        for p in ps:
            m=Image.new('1',(W,H)); D=ImageDraw.Draw(m)
            for i in range(0,len(p),3): D.polygon([((x-x0)*sc,(y1-y)*sc) for x,y in ring(*p[i:i+3])],fill=1 if i==0 else 0)
            im.paste(int(255-min(1,d/.3)*200) if d>.03 or d==0 else 235 if d<.03 else 150,mask=m)
    im.save(out)
for a in sys.argv[2:]:
    n,*b,o=a.split(','); draw(n.rstrip('_'),*map(float,b),o,n.endswith('_'))

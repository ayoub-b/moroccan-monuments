"""Triangles of each carved panel: all, faces, walls; then the light version. python3 cost.py public/data/royal.json"""

import json,sys
F=json.load(open(sys.argv[1]));SH=F['shapes']
n=lambda i:len(SH[i])//2+1
def c(v):
    cap=[sum(sum(n(p[i]) for i in range(0,len(p),3))+2*(len(p)//3-1)-2 for p in ps) for ps in v['caps']]; w=v['walls']; W=sum(2*n(w[i+3]) for i in range(0,len(w),6)); return sum(cap)+W,sum(cap),W
for k,v in F.items():
    if isinstance(v,dict): print(k,c(v),c(v['lo']) if 'lo' in v else '')

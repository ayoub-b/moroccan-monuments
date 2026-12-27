"""Everything mapped round the tower, coloured by kind. python3 plot.py -> WORK/osm_site.png, osm_wide.png"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import json,math,sys
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
A=math.radians(24.3)
def s(p):
    e=p[0]-10.15;n=p[1]-3.9;return e*math.cos(A)+n*math.sin(A),-e*math.sin(A)+n*math.cos(A)
def go(x0,x1,y0,y1,out,sz,lab=True):
    fig=plt.figure(figsize=sz,dpi=100);ax=fig.add_axes([.03,.03,.96,.96]);cm=plt.cm.tab20;seen={}
    for f in('land_use','land','water','building','segment','infra'):
        for o in json.load(open(f'{ROOT}/data/raw/{f}.json')):
            g=[s(p) for p in (o.get('ring') or o.get('line') or [o['pt']])]
            if not any(x0<x<x1 and y0<y<y1 for x,y in g):continue
            c=f[:4]+':'+str(o.get('class'));
            if f=='building':c='building'
            if c in('infr:crossing','infr:waste_basket','infr:kerb'):continue
            i=seen.setdefault(c,len(seen));col=cm(i%20)
            xs,ys=zip(*g)
            if len(g)==1:
                ax.plot(xs,ys,'o',ms=3,color=col)
            else:
                if 'ring' in o: ax.fill(xs,ys,color=col,alpha=.12)
                ax.plot(xs,ys,'-',lw=1.1,color=col)
            X,Y=xs[len(xs)//2],ys[len(ys)//2]
            if lab and x0<X<x1 and y0<Y<y1: ax.text(X,Y,(c.split(':')[-1][:10]+(' '+o['name'][:14] if o.get('name','').isascii() and o.get('name') else '')),fontsize=6,color=col)
    ax.set_xlim(x0,x1);ax.set_ylim(y0,y1);ax.set_aspect('equal');ax.grid(alpha=.3);fig.savefig(out)
S=WORK+'/'
go(-110,135,-260,70,S+'osm_site.png',(14,18.5));go(-700,1000,-800,600,S+'osm_wide.png',(18,15),False)

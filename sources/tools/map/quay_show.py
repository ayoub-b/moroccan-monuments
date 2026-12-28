"""Draws what is in public/data/quay.json: shore, lanes, parked cars, people, boats. python3 quay_show.py"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import json,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
q=json.load(open(ROOT+'/public/data/quay.json')); fig,ax=plt.subplots(figsize=(17,14.5))
c=['g','k','brown','purple','olive']
for k,*p in q['shore']:
    a=np.array(p).reshape(-1,2).cumsum(0)/10; ax.plot(a[:,0],-a[:,1],color=c[k],lw=2)
for l in q['lanes']:
    a=np.array(l['p']).reshape(-1,2).cumsum(0)/10; ax.plot(a[:,0],-a[:,1],lw=.8)
a=np.array(q['parked']).reshape(-1,4); a[:,:2]=a[:,:2].cumsum(0); ax.scatter(a[:,0]/10,-a[:,1]/10,s=2,c=a[:,3],cmap='cool')
for w in q['walks']: b=np.array(w[1:]).reshape(-1,2).cumsum(0)/10; ax.plot(b[:,0],-b[:,1],'m--',lw=1)
s=np.array(q['stand']); ax.scatter(s[:,0]/10,-s[:,1]/10,s=4,c='r')
b=np.array(q['boats']); ax.quiver(b[:,0]/10,-b[:,1]/10,np.cos(b[:,2]/100),np.sin(b[:,2]/100),color='b',scale=100)
for g in q['gang']: ax.plot([g[0]/10,g[2]/10],[-g[1]/10,-g[3]/10],'c-',lw=3)
ax.set_xlim(-920,1040); ax.set_ylim(-300,1480); ax.grid(alpha=.3); ax.set_aspect('equal'); plt.tight_layout(); plt.savefig(WORK+'/quay.png',dpi=90)

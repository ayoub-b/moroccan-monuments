"""Finds the pillars on the scanned plan in Caille 1949 (page 78 at 250 dpi, not included). python3 plan.py page.png -> WORK/dots.npy"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
a=np.array(Image.open(sys.argv[1]).convert('L'));H,W=a.shape;print(a.shape)
b=a<110
lab,n=nd.label(b);obj=nd.find_objects(lab);ar=nd.sum(b,lab,range(1,n+1));cm=nd.center_of_mass(b,lab,range(1,n+1))
s=np.array([(cm[i][1],cm[i][0],ar[i],obj[i][1].stop-obj[i][1].start,obj[i][0].stop-obj[i][0].start) for i in range(n)])
big=[(obj[i][1].start,obj[i][1].stop,obj[i][0].start,obj[i][0].stop,int(ar[i])) for i in np.argsort(-ar)[:8]];print('big',big)
h=np.histogram(s[(s[:,2]>20)&(s[:,2]<800)][:,2],bins=20);print(h[0],h[1].astype(int))
d=s[(s[:,2]>35)&(s[:,2]<700)&(s[:,3]<45)&(s[:,4]<45)&(s[:,3]>6)&(s[:,4]>6)&(s[:,1]>.13*H)&(s[:,1]<.85*H)&(s[:,0]>.13*W)&(s[:,0]<.86*W)]
def cl(v,g):
    v=np.sort(v);k=np.split(v,np.where(np.diff(v)>g)[0]+1);return [(round(float(x.mean()),1),len(x)) for x in k if len(x)>3]
print(len(d));print('X',cl(d[:,0],8));print('Y',cl(d[:,1],8))
np.save(WORK+'/dots.npy',d)
Image.fromarray(a[int(.55*H):int(.93*H),int(.0*W):W]).save(WORK+'/planlow.png')

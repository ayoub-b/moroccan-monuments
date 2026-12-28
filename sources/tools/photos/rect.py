"""Turns the photograph of a face of the tower into a straight view in metres (six measured points -> plane -> camera), with a grid. python3 rect.py -> WORK/meas/"""
import os; ROOT = os.environ.get('REPO') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')); WORK = os.environ.get('WORK') or ROOT + '/shots'; os.makedirs(WORK, exist_ok=True)
import sys, numpy as np
from PIL import Image, ImageDraw
S=WORK+'/'; os.makedirs(S+'meas',exist_ok=True); PHOTO=ROOT+'/sources/photos/tower-face-from-below.jpg'; k=Image.open(PHOTO).width/2355
P=[((-8,14.05),(322,1286)),((8,14.05),(2254,1322)),((-8,26.85),(788,770)),((8,26.85),(1850,766)),((-8,43.9),(975,528)),((8,43.9),(1684,519))]
A=[]
for (x,y),(u,v) in P:
    A+=[[x,y,1,0,0,0,-u*x,-u*y,-u],[0,0,0,x,y,1,-v*x,-v*y,-v]]
H=np.linalg.svd(np.array(A,float))[2][-1].reshape(3,3)
for (x,y),(u,v) in P:
    q=H@[x,y,1]; print((x,y),(u,v),(q[:2]/q[2]).round(1))
im=np.asarray(Image.open(PHOTO).convert('RGB')); s=100
def view(x0,x1,y0,y1,out):
    X,Y=np.meshgrid(np.arange(x0,x1,1/s),np.arange(y1,y0,-1/s)); q=np.einsum('ij,jkl->ikl',H,np.stack([X,Y,np.ones_like(X)])); u=(q[0]/q[2]*k).clip(0,im.shape[1]-1).astype(int); v=(q[1]/q[2]*k).clip(0,im.shape[0]-1).astype(int); o=Image.fromarray(im[v,u]); d=ImageDraw.Draw(o)
    for x in range(int(x0),int(x1)+1): d.line([((x-x0)*s,0),((x-x0)*s,o.height)],fill=(255,0,0) if x==0 else (90,200,255)); d.text(((x-x0)*s+3,3),str(x),fill=(255,255,255))
    for y in range(int(y0)+1,int(y1)+1): d.line([(0,(y1-y)*s),(o.width,(y1-y)*s)],fill=(90,200,255)); d.text((3,(y1-y)*s+2),str(y),fill=(255,255,255))
    o.save(out,quality=90)
view(-8,8,13,26.9,S+'meas/west_mid.jpg'); view(-8,8,26.5,44,S+'meas/west_top.jpg')
# full camera from the plane homography (square pixels, centre of the picture)
cx,cy=2355/2,im.shape[0]/k/2; T=np.array([[1,0,-cx],[0,1,-cy],[0,0,1]]); h=T@H; h1,h2,h3=h.T
f2=-(h1[0]*h2[0]+h1[1]*h2[1])/(h1[2]*h2[2]); f=np.sqrt(f2); Ki=np.diag([1/f,1/f,1]); a,b,c=Ki@h1,Ki@h2,Ki@h3; s_=2/(np.linalg.norm(a)+np.linalg.norm(b)); a,b,c=a*s_,b*s_,c*s_
if c[2]<0: a,b,c=-a,-b,-c
n=np.cross(a,b); R=np.stack([a,b,n],1); C=-np.linalg.inv(R)@c; print('f',f,'fov',2*np.degrees(np.arctan(cy/f)),'camera (x along face, y up, out of face)',C.round(2),'ratio',np.linalg.norm(a)/np.linalg.norm(b)); fw=np.linalg.inv(R)@np.array([0,0,1.]); print('forward',fw.round(3))
def deep(x0,x1,y0,y1,d,out):
    X,Y=np.meshgrid(np.arange(x0,x1,1/s),np.arange(y1,y0,-1/s)); p=np.stack([X,Y,np.full_like(X,-d*np.sign(C[2]))]); q=np.einsum('ij,jkl->ikl',R,p)+c[:,None,None]; u=((q[0]/q[2]*f+cx)*k).clip(0,im.shape[1]-1).astype(int); v=((q[1]/q[2]*f+cy)*k).clip(0,im.shape[0]-1).astype(int); o=Image.fromarray(im[v,u]); dr=ImageDraw.Draw(o)
    for x in range(int(np.ceil(x0)),int(x1)+1): dr.line([((x-x0)*s,0),((x-x0)*s,o.height)],fill=(255,0,0) if x==0 else (90,200,255)); dr.text(((x-x0)*s+3,3),str(x),fill=(255,255,255))
    for y in range(int(y0)+1,int(y1)+1): dr.line([(0,(y1-y)*s),(o.width,(y1-y)*s)],fill=(90,200,255)); dr.text((3,(y1-y)*s+2),str(y),fill=(255,255,255))
    o.save(out,quality=90)
s=130; deep(-3.2,3.2,14,23.5,.5,S+'meas/deep_mid.jpg')

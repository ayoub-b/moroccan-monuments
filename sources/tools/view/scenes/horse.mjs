// a guard horse; env V=prof,front,head,legs,chest, X, Z, Y for the other one
const q='?shot&only=site,people&q=high&cam=0,2,0&to=1,1,0&t=.05&hour='+(process.env.HR||9.5);
const X=process.env.X?+process.env.X:-65.4, Z=process.env.Z?+process.env.Z:72.6, Y=process.env.Y?+process.env.Y:1.35;
// along = horse's forward
const at=(f,s,h,tf,ts,th,fov)=>`(w)=>{ const c=Math.cos(${Y}),n=Math.sin(${Y}); const P=(f,s)=>[${X}+n*f+c*s, ${Z}+c*f-n*s]; const a=P(${f},${s}),b=P(${tf},${ts}); look(a[0],${h},a[1],b[0],${th},b[1],${fov}); }`;
const V={ prof:[.2,4.2,1.5,.2,0,1.05,38], profl:[.2,-4.2,1.5,.2,0,1.05,38], front:[4.4,.5,1.6,0,0,1.05,32], head:[1.3,1.6,1.65,1.15,0,1.55,28], headf:[2.9,.5,1.6,1.1,0,1.5,24], legs:[.9,1.7,.6,.42,.1,.36,28], hind:[-1.0,2.0,.7,-.65,.1,.42,28], chest:[2.6,.3,1.1,.3,0,.95,30], q34:[3.2,2.6,1.6,.2,0,1.05,34], headr:[1.6,-1.4,1.55,1.15,0,1.5,26] };
export default (process.env.V||'prof,head,headf,legs').split(',').map(k=>({q,W:+(process.env.W||760),H:+(process.env.HT||560),cols:+(process.env.C||2),n:1,step:at(...V[k])}));

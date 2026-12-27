// storks circling high up
const q = '?shot&only=site,birds&q=high&mode=cat&cat=14,0,40,0&t=.05';
const f=(k,d,h,s,fov)=>({ q, W: 760, H: 420, cols: 2, n: 1, setup:'(w)=>{run(.5)}', step: `(w)=>{ const m=w.birds.flocks.storks.instanceMatrix.array,o=${k}*16,P=[m[o+12],m[o+13],m[o+14]]; look(P[0]+${d},P[1]+${h},P[2]+${s},...P,${fov}); }` });
export default [ f(1,.3,-3.4,.5,24), f(0,2.4,2.6,2,26) ];

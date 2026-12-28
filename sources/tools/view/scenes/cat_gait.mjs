// the cat walking or running; env K=walk|run|stroll, CAM=side|top|back|front34, N, DT
const K = process.env.K || 'walk', q = '?shot&only=site&q=' + (process.env.Q || 'low') + '&mode=cat&cat=14,0,60,0&t=.05', cam = process.env.CAM || 'side', N = +(process.env.N || 8), DT = +(process.env.DT || .05);
const C = { side: `side(c,1.45,.30,.15,30)`, top: `look(c.p.x+.05,c.p.y+1.4,c.p.z+.35,c.p.x,c.p.y+.15,c.p.z-.02,30)`, back: `look(c.p.x+Math.sin(c.yaw)*1.3,c.p.y+.55,c.p.z+Math.cos(c.yaw)*1.3,c.p.x,c.p.y+.17,c.p.z,30)`, front34: `side(c,1.0,.35,.17,34,.9)` }[cam];
const keys = { walk: `I.k.add('KeyW');`, run: `I.k.add('KeyW');I.k.add('ShiftLeft');`, stroll: `I.stick={x:0,y:-.5};` }[K];
export default [{ q, W: 480, H: 300, cols: 4, n: N, setup: `(w)=>{ const P=w.player,c=P.c,I=w.input; c.p.set(5,0,150); c.yaw=P.camYaw=0; ${keys} run(2); }`, step: `(w)=>{ const c=w.player.c; run(${DT}); ${C}; return [+c.v.toFixed(2), +w.cat.phase.toFixed(2)]; }` }];

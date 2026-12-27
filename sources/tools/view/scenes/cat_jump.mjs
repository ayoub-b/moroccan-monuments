// run, jump, land, sit
const q = '?shot&only=site&q=high&mode=cat&cat=14,0,60,0&t=.05';
export default [{ q, W: 480, H: 300, cols: 4, n: 16, setup: `(w)=>{ const P=w.player,c=P.c,I=w.input; c.p.set(-60,0,15); c.yaw=P.camYaw=-Math.PI/2; I.k.add('KeyW');I.k.add('ShiftLeft'); run(2); }`,
 step: `(w,i)=>{ const P=w.player,c=P.c,I=w.input; if(i===6) I.hit.add('Space'); if(i===12){ I.k.clear(); run(1.2); c.still=20; } run(i<6?.04:i<12?.13:i===12?.1:i<15?.3:5.6); const D=i<6?1.7:i<12?2.4:1.35, h=c.p.y; look(c.p.x-(i>13?.5:0),.40+h*.4,c.p.z+D,c.p.x+(i>11?0:.02),.17+h*.75+(i>5&&i<12?.06:0),c.p.z,i>11?30:32); return [+c.v.toFixed(2),+c.p.y.toFixed(2)]; }` }];

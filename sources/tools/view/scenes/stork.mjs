// the stork; env K=off|land|ground|walk
const q = '?shot&only=site,royal&q=' + (process.env.Q||'low') + '&mode=stork&stork=-20,9,118,0&t=.05';
const pre = `const P=w.player,s=P.s,I=w.input; window.toStand=()=>{ let n=0; I.k.clear(); while(n++<1200&&!(P.near&&s.state==='fly')) run(1/60); I.hit.add('KeyE'); run(1/60); }; `;
const kind = process.env.K || 'off', dt = +(process.env.DT || .1), n = +(process.env.N || 12), D = +(process.env.D || 4.2), H = +(process.env.HH || .2);
const info = `const f=P.stork.legs.map(l=>l.at.clone().applyMatrix4(P.stork.group.matrixWorld)); return [s.state, +s.v.toFixed(2), +(s.gv||0).toFixed(2), f.map(p=>[+(p.x).toFixed(3),+(p.y).toFixed(3),+(p.z).toFixed(3)]), +s.p.y.toFixed(3)]`;
const S = {
  off: { setup: `(w)=>{${pre} toStand(); let n=0; while(n++<900&&s.state!=='stand') run(1/60); run(1.5); I.hit.add('Space'); I.k.add('Space'); }`, step: `(w,i)=>{ const P=w.player,s=P.s; if(i) run(${dt}); side(s,${D},${H},${process.env.TH || 0}); ${info} }` },
  land: { setup: `(w)=>{${pre} toStand(); let n=0; while(n++<900&&!(s.path&&s.path.T*(1-s.path.t)<${process.env.B || 1.0})) run(1/60); }`, step: `(w,i)=>{ const P=w.player,s=P.s; if(i) run(${dt}); side(s,${D},${H},${process.env.TH || 0}); ${info} }` },
  ground: { setup: `(w)=>{${pre} s.p.set(5,1.6,150); s.yaw=0; s.v=9; s.pitch=0; s.state='fly'; I.k.clear(); let n=0; while(n++<900&&!s.flare) run(1/60); }`, step: `(w,i)=>{ const P=w.player,s=P.s; if(i) run(${dt}); side(s,${D},${H},${process.env.TH || 0}); ${info} }` },
  walk: { setup: `(w)=>{${pre} s.p.set(5,.586,140); s.yaw=0; P.stand(5,0,140,0); run(.5); I.k.add('KeyW'); run(1.5); }`, step: `(w,i)=>{ const P=w.player,s=P.s; if(i) run(${dt}); side(s,${D},${H},${process.env.TH || 0}); ${info} }` } };
export default { q, W: +(process.env.W || 480), H: +(process.env.HT || 320), cols: 4, n, ...S[kind] };

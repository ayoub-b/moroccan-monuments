// pigeons; env V=side,top,close,q34,open,under,flock
const q = '?shot&only=site,birds&q=high&mode=cat&cat=14,0,40,0&t=.05';
const sel = `const B=w.birds.doves; `;
const one = (cond, dx, dy, dz, ty, fov, pre = '') => `(w,i)=>{ ${sel} ${pre} let b=null,n=0; while(!b&&n++<300){ run(1/30); b=B.slice(0,26).find(b=>${cond}); } if(!b) return 'none'; const y=b.yaw; const X=b.x+Math.cos(y)*${dx}-Math.sin(y)*${dz}, Z=b.z-Math.sin(y)*${dx}-Math.cos(y)*${dz}; look(X, b.y-.09+${dy}, Z, b.x, b.y+${ty}, b.z, ${fov}); return [b.m,+b.pit.toFixed(2),+b.fold.toFixed(2)]; }`;
const fly = (sec,d,h,sd,fov) => `(w,i)=>{ ${sel} const b=B[3]; w.player.c.p.set(b.x+.3,0,b.z+.4); run(.08); w.player.c.p.set(60,0,60); run(${sec}); const y=b.yaw, X=b.x-Math.sin(y)*${d}+Math.cos(y)*${sd}, Z=b.z-Math.cos(y)*${d}-Math.sin(y)*${sd}; look(X,b.y+${h},Z,b.x,b.y,b.z,${fov}); return [+b.fold.toFixed(2),b.y]; }`;
const std="b.m==='look'&&b.amp<.02&&b.peck<.05";
const all = { side:one(std,.62,.13,.0,.005,24), top:one(std,.30,.42,.25,.005,24), close:one(std,.34,.13,.10,.005,24), q34:one(std,.45,.2,-.5,.005,24),
 open:fly(.5,-.3,.9,.35,30), under:fly(.02,.2,-.7,.4,34), openb:fly(.03,-.9,.35,.2,34), flock:`(w)=>{ ${sel} let b=B[3]; look(b.x+.2,1.5,b.z+4.4,b.x,.1,b.z,42); }`, flock2:`(w)=>{ ${sel} let b=B[3]; w.player.c.p.set(b.x+.3,0,b.z+.4); run(.10); window.bb=[b.x,b.z]; w.player.c.p.set(60,0,60); run(.35); look(bb[0]+.5,.6,bb[1]+4,bb[0],1.,bb[1],46); }` };
export default (process.env.V||'side,top,close,open').split(',').map((k,i)=>({ q, W: 760, H: 540, cols: 2, n: 1, setup: i?null:'(w)=>{run(3)}', step: all[k] }));

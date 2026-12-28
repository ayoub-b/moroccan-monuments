// the seated cat from six sides
const q = '?shot&only=site&q=' + (process.env.Q || 'high') + '&mode=cat&cat=14,0,60,0&t=.05';
const cam = (dx, dy, dz, ty, tz, fov) => `{const c=w.player.c,y=c.yaw; look(c.p.x+Math.cos(y)*${dx}+Math.sin(y)*${dz}, c.p.y+${dy}, c.p.z-Math.sin(y)*${dx}+Math.cos(y)*${dz}, c.p.x+Math.sin(y)*${tz}, c.p.y+${ty}, c.p.z+Math.cos(y)*${tz}, ${fov});}`;
const drv = `const P=w.player,c=P.c; `;
export default [
 { q, W: 640, H: 420, cols: 3, n: 1, setup: `(w)=>{ w.player.c.yaw=Math.PI*.9; run(.6); }`, step: `(w)=>{ ${cam(1.0,.28,0,.17,.03,30)} }` },
 { q, n: 1, step: `(w)=>{ ${cam(-1.0,.28,0,.17,.03,30)} }` },
 { q, n: 1, step: `(w)=>{ ${cam(.35,.32,-.75,.2,-.1,30)} }` },
 { q, n: 1, step: `(w)=>{ ${cam(.16,.33,-.62,.29,-.2,20)} }` },
 { q, n: 1, step: `(w)=>{ ${cam(.5,.4,.8,.18,.05,30)} }` },
 { q, n: 1, step: `(w)=>{ ${cam(.05,1.15,.3,.1,0.02,32)} }` } ];

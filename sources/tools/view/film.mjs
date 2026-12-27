// One contact sheet from a scenario played in the site. node film.mjs scenes/dove.mjs out.jpg : a scenario exports {q, W, H, cols, n, setup, step}; both run in the page with (w, i)
import { WORK, createServer, chromium, GL } from '../lib.mjs'; import fs from 'fs'; import { execFileSync } from 'child_process'; import path from 'path'; const PORT = +(process.env.PORT || 5301), F0=path.resolve(process.argv[2]), OUT0=path.resolve(process.argv[3]); const SV = await createServer({ server: { port: PORT, strictPort: true, hmr: false, watch: null }, logLevel: 'error' }); await SV.listen();
const S = (await import(F0)), list = S.default instanceof Array ? S.default : [S.default], out = OUT0;
const b = await chromium.launch({ args: GL });
let k = 0; const files = []; const W = list[0].W || 480, H = list[0].H || 300; let p, lastq = null;
for (const s of list) { if (s.q !== lastq) { if (p) await p.close(); p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', (e) => console.log('ERR', String(e.stack || e).slice(0, 500))); p.on('console', (m) => { if (m.type() === 'error') console.log('CON', m.text().slice(0, 900)); }); await p.goto(`http://localhost:${PORT}/` + s.q); await p.waitForFunction('window.__ready', null, { timeout: 80000 }); lastq = s.q;
    await p.evaluate(() => { const w = window.__world; window.run = (sec, f) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { w.player.update(1 / 60); if (w.birds) { w.birds.at[0].copy(w.player.c.p); w.birds.at[1].copy(w.player.s.p); w.birds.tick(1 / 60, w.cam); } if (w.folk) w.folk.tick(1 / 60, w.cam); f?.(i); } };
      window.look = (x, y, z, X, Y, Z, fov = 32) => { const c = w.cam; c.up.set(0, 1, 0); c.position.set(x, y, z); c.fov = fov; c.lookAt(X, Y, Z); c.updateProjectionMatrix(); c.updateMatrixWorld(); w.frusta(); };
      window.side = (A, d, h, th = 0, fov = 32, ang = 0) => { const y = A.yaw + ang; look(A.p.x + Math.cos(y) * d, A.p.y + h, A.p.z - Math.sin(y) * d, A.p.x, A.p.y + th, A.p.z, fov); };
      window.shoot = () => { w.cam.updateMatrixWorld(); for (const o of w.tick) if (o !== w.birds) o.tick?.(1e-5, w.cam); const u = w.player.update; w.player.update = () => {}; const bt = w.birds?.tick; if (bt) w.birds.tick = () => {}; const ft = w.folk?.tick; if (ft) w.folk.tick = () => {}; w.shot = true; w.frame(1e-5); w.frame(1e-5); w.player.update = u; if (bt) w.birds.tick = bt; if (ft) w.folk.tick = ft; return w.r.domElement.toDataURL('image/jpeg', .92); }; }); }
  if (s.setup) { const r = await p.evaluate(`(${s.setup})(window.__world)`); if (r !== undefined && r !== null) console.log('setup', JSON.stringify(r)); }
  for (let i = 0; i < s.n; i++) { const u = await p.evaluate(`(() => { const r = (${s.step})(window.__world, ${i}); return [shoot(), r ?? null]; })()`); if (u[1]) console.log(i, JSON.stringify(u[1])); const f = `${WORK}/_${process.pid}_${String(k++).padStart(3, '0')}.jpg`; fs.writeFileSync(f, Buffer.from(u[0].split(',')[1], 'base64')); files.push(f); } }
await b.close(); execFileSync('python3', ['-c', `
import sys
from PIL import Image
c=int(sys.argv[1]); o=sys.argv[2]; f=[Image.open(x).convert('RGB') for x in sys.argv[3:]]; w,h=f[0].size; r=(len(f)+c-1)//c
I=Image.new('RGB',(w*c,h*r))
for i,x in enumerate(f): I.paste(x,((i%c)*w,(i//c)*h))
I.save(o,quality=90)`, String(list[0].cols || 4), out, ...files]); for (const f of files) fs.unlinkSync(f);

await SV.close(); process.exit(0);

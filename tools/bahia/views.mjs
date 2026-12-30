// The council's fixed views of the Bahia, so that every round is judged on the same pictures.
// node tools/bahia/views.mjs out-dir [first letters or names ...]   env: W, H, PORT, ONLY (parts, for a quick look: palace), N (browsers at a time), MORE (trials: { name: [hour, [cam], [to], fov] }), Q (more of the address, as low)
import { createRequire } from 'module'; import { createServer } from 'vite'; import { mkdirSync } from 'fs'; const { chromium } = createRequire(import.meta.url)('playwright');
// name: [hour, id of an arrival as the cat | [camera, to, fov] ...]
const V = {
  // the rooms, seen by a visitor standing in them
  r01: [8, [-97.6, 1.6, 2.2], [-91.6, 1.9, 4.6], 68], r02: [11.2, [-75.8, 1.6, 9.4], [-63, 2.2, 4.2], 66], r03: [16.9, [-59.6, 1.6, 3.2], [-72, 2.4, 8.4], 66], r04: [8, [-26.4, 1.6, 5.8], [-31.4, 2.3, -3.2], 68], r05: [8.6, [-31.2, 1.6, 0.4], [-20, 1.6, 0], 62], r06: [16.9, [26.4, 1.6, -6.0], [31.2, 2.4, 3.6], 68], r07: [11.2, [-7.6, 1.6, 16.4], [6, 2.3, 19.6], 66], r08: [9.5, [-34.2, 1.6, -30.0], [-37.6, 2.2, -41], 68], r09: [15, [-20.2, 1.6, -18.9], [-6, 2.0, -16.6], 66], r10: [11.2, [-39.8, 1.5, 9.9], [-26, 1.5, 9.8], 60], r11: [10, [-89.4, 1.6, -4.4], [-80, 2.4, -7.2], 68], r12: [21.5, [-75.8, 1.6, 9.4], [-63, 2.2, 4.2], 66],
  // looked at closely: tile, plaster, ceiling, floor
  d01: [11.2, [-67.4, 1.2, 4.6], [-67.4, .85, 2.0], 40], d02: [8, [-28.8, 1.7, 1.6], [-29.2, 5.7, -.6], 62], d03: [8.6, [-28.6, .5, 1.0], [-26.6, .02, -.4], 50], d04: [16.9, [29.8, 2.3, -4.6], [31.9, 2.9, -3.0], 45], d05: [10, [-36.6, 1.7, -36], [-36.6, 5.5, -38.2], 66], d06: [11.2, [-22.9, 1.5, 6.4], [-24.9, 1.3, 4.6], 48],
  // courts and gardens
  c01: [8, [-19.4, 1.6, 9.4], [6, 1.6, -4], 62], c02: [16.9, [18.8, 1.6, 10.6], [-10, 2, -6], 62], c03: [9.5, [-23.4, 1.6, 11.2], [-23.4, 2.0, -8], 60], c04: [9.5, [-11.5, 1.6, -24.6], [-11.5, 2.2, -42], 64], c05: [16.9, [-19.8, 1.6, -40.6], [-9, 1.8, -36], 62], c06: [10, [-88.2, 1.6, 9.8], [-82.6, 1.8, 1.2], 66], c07: [21.5, [-19.4, 1.6, 9.4], [6, 1.6, -4], 62], c08: [6.4, [-11.5, 1.6, -24.6], [-11.5, 2.2, -42], 64],
  // as the stork sees it
  s01: [9, [26, 20, 34], [-14, 0, -12], 55], s02: [17.3, [30, 15, -2], [-900, 26, -520], 40], s03: [10, [-120, 34, 40], [-50, 0, -12], 55],
  // as the player sees it: where the cat is set down
  a01: [8, 'vestibule'], a02: [11.2, 'council'], a03: [8, 'west'], a04: [9.5, 'riad'], a05: [8.5, 'great'], a06: [11.2, 'pass'], a07: [16.9, 'east'], a08: [11.2, 'south']
};
if (process.env.MORE) Object.assign(V, JSON.parse(process.env.MORE));
const [out, ...only] = process.argv.slice(2); mkdirSync(out, { recursive: true }); const W = +(process.env.W || 1200), H = +(process.env.H || 675), todo = Object.keys(V).filter((k) => !only.length || only.some((o) => k.startsWith(o)));
const s = await createServer({ server: { port: +(process.env.PORT || 5250), hmr: false }, logLevel: 'error' }); await s.listen(); let bad = 0; const url = s.resolvedUrls.local[0];
const page = async () => { if (!todo.length) return; const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => { bad++; console.log('page:', String(e.stack || e).slice(0, 400)); }); p.on('console', (m) => { if (m.type() === 'error') { bad++; console.log('console:', m.text().slice(0, 400)); } });
  await p.goto(`${url}bahia.html?shot&t=0${process.env.ONLY ? '&only=' + process.env.ONLY : ''}${process.env.Q ? '&' + process.env.Q : ''}`); await p.waitForFunction(() => window.__ready || window.__bad, null, { timeout: 170000 });
  while (todo.length) { const k = todo.shift(), v = V[k]; try { const i = await p.evaluate(async ([v]) => { const w = window.__world, P = w.player, own = Array.isArray(v[1]) ? v : null; w.setHour(v[0]); w.input.k.clear(); w.input.hit.clear(); P.become('cat');
      if (own) { w.cam.position.set(...own[1]); w.cam.fov = own[3]; w.cam.updateProjectionMatrix(); w.cam.lookAt(...own[2]); w.cam.updateMatrixWorld(); w.frusta(); } else { w.q.set('mode', 'cat'); await w.travel(v[1]); P.cut = 1; w.sim(3); }
      for (let i = 0; i < 4; i++) { w.fresh = true; w.r.info.reset(); w.frame(1 / 60); if (own) { w.cam.position.set(...own[1]); w.cam.fov = own[3]; w.cam.updateProjectionMatrix(); w.cam.lookAt(...own[2]); w.cam.updateMatrixWorld(); } } if (!own) w.q.delete('mode'); return [P.c.p.x, P.c.p.y, P.c.p.z, w.cam.fov, w.r.info.render.triangles, w.r.info.render.calls].map((x) => +x.toFixed(1)); }, [v]);
    await p.screenshot({ path: `${out}/${k}.png`, timeout: 90000 }); console.log(k, JSON.stringify(i)); } catch (e) { bad++; console.log(k, String(e).slice(0, 300)); } } await b.close(); };
await Promise.all(Array.from({ length: +(process.env.N || 3) }, page)); await s.close(); process.exit(bad ? 1 : 0);

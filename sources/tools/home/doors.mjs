// The doors of the front page: one upright photograph for each place where one can start, taken in the running models by day, in the golden hour and at night.
// node sources/tools/home/doors.mjs <out folder> [door ...]   env: W, H, HOURS=day,golden,night, MORE='{"name": ["page", "place or empty", [cam], [to], fov]}' for trials, SPOTS=kasbah,chellah (every sight of these districts, to look for a viewpoint)
// Then: python3 sources/tools/home/doors.py <out folder> home/pictures
import { createRequire } from 'module'; import { createServer } from 'vite'; import { mkdirSync } from 'fs'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
export const DOORS = {
  hassan: ['index.html', '', [-15, 1.6, 17], [-1, 25, 0], 62], chellah: ['index.html', 'chellah', [-855.9, 26.5, 1755.3], [-846, 28, 1751], 55], kasbah: ['index.html', 'kasbah', [-805.5, -1.7, -1188.1], [-814.2, -.6, -1183.1], 60], rouah: ['index.html', 'rouah', [-1797, 7, 572], [-1768, 12.5, 586], 56],
  koutoubia: ['marrakech.html', '', [-30, 1.7, 128], [0, 24, 0], 45], jemaa: ['marrakech.html', '', [505, 9, -7.5], [440, 0, -60], 60], bahia: ['bahia.html', '', [29, 1.2, -6], [28.6, 4.2, 3], 72], badi: ['badi.html', '', [-22, 1.4, 13.6], [-62, 5, -2], 48]
};
const HOURS = { day: 10, golden: 16.9, night: 20.5 }, [out, ...only] = process.argv.slice(2), L = process.env.MORE ? JSON.parse(process.env.MORE) : DOORS, W = +(process.env.W || 400), H = +(process.env.H || 600), hours = (process.env.HOURS || 'day,golden,night').split(','); mkdirSync(out, { recursive: true });
const s = await createServer({ server: { port: 5470 + process.pid % 20, hmr: false }, logLevel: 'error' }); await s.listen(); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const all = Object.entries(L).filter(([k]) => !only.length || only.includes(k)), pages = [...new Set(all.map(([, d]) => d[0]))];
await Promise.all(pages.map(async (page) => {
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(400000); p.on('pageerror', (e) => console.log('page:', e.message.slice(0, 200))); await p.goto(`${s.resolvedUrls.local[0]}${page}?shot&t=0`); await p.waitForFunction(() => window.__ready || window.__bad, null, { timeout: 400000 });
  let list = all.filter(([, d]) => d[0] === page);
  if (process.env.SPOTS && page === 'index.html') for (const k of process.env.SPOTS.split(',')) list.push(...(await p.evaluate(async (k) => { const w = window.__world; await w.places.open(k, true); return w.places.here.g.spots.map((o) => [`${k}_${o.id}`, ['', k, [o.p[0], o.p[1] + 1.6, o.p[2]], [o.p[0] - 10 * Math.sin(o.yaw || 0), o.p[1] + 3, o.p[2] - 10 * Math.cos(o.yaw || 0)], 60]]); }, k)));
  for (const [name, [, at, cam, to, fov]] of list) for (const h of hours) { try { await p.evaluate(async ([at, cam, to, fov, hour]) => { const w = window.__world; if (at) await w.places.open(at, true); w.setHour(hour);
    const aim = () => { w.cam.position.set(...cam); w.cam.fov = fov; w.cam.aspect = innerWidth / innerHeight; w.cam.updateProjectionMatrix(); w.cam.lookAt(...to); w.cam.updateMatrixWorld(); w.frusta(); }; aim(); for (const g of [w.stork.group, w.cat.group]) g.traverse((o) => o.layers.disableAll()); for (let i = 0; i < 4; i++) { aim(); w.fresh = true; w.frame(1 / 60); } }, [at, cam, to, fov, HOURS[h]]); await p.screenshot({ path: `${out}/${name}-${h}.png` }); console.log(name, h, JSON.stringify([cam, to].map((v) => v.map((x) => +x.toFixed(1))))); } catch (e) { console.log(name, h, String(e).slice(0, 200)); } }
}));
await b.close(); await s.close(); process.exit(0);

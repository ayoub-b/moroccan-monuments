// Pictures of the title at given seconds after the start. node title.mjs outprefix W H lang [1,4,8] [query]   env: PORT, TOUCH=1, THEN=code to run at the end
import { ROOT, createServer, chromium, GL } from '../lib.mjs'; const [out, W, H, lang, times = '1,4,8', q = ''] = process.argv.slice(2), port = process.env.PORT || 5194; const s = await createServer({ root: ROOT, server: { port: +port, hmr: false }, logLevel: 'error' }); await s.listen();
const b = await chromium.launch({ args: GL }); const p = await b.newPage({ viewport: { width: +W, height: +H }, ...(process.env.TOUCH ? { hasTouch: true, isMobile: true } : {}) }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CON', m.text().slice(0, 300)));
await p.addInitScript((l) => localStorage.setItem('lang', l), lang); await p.goto(s.resolvedUrls.local[0] + q); await p.waitForFunction('window.__ready||window.__bad', null, { timeout: 170000 });
// the drawing loop is stopped, the clock driven by hand
await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); await p.waitForTimeout(1500); let at = 0;
for (const t of times.split(',').map(Number)) { await p.evaluate((n) => { const w = window.__world; for (let i = 0; i < n; i++) { w.player.update(1 / 30); } w.ui?.update?.(.1); w.frame(1 / 60); w.n = 0; w.frame(1 / 60); }, Math.round((t - at) * 30)); at = t; await p.waitForTimeout(100); await p.screenshot({ path: `${out}_${t}.png` }); }
if (process.env.THEN) { console.log(await p.evaluate(process.env.THEN)); await p.waitForTimeout(400); await p.screenshot({ path: `${out}_then.png` }); }
await b.close(); await s.close();

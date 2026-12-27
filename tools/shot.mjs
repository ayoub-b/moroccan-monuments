// Screenshots of the running page. node tools/shot.mjs out-dir name '?query' [name '?query' ...]   env: PAGE, W, H, PORT
import { createRequire } from 'module'; import { createServer } from 'vite'; import { mkdirSync } from 'fs';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const [out, ...rest] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const W = +(process.env.W || 1280), H = +(process.env.H || 720), page0 = process.env.PAGE || 'index.html';
const server = await createServer({ server: { port: +(process.env.PORT || 0) || undefined, hmr: false }, logLevel: 'error' }); await server.listen(); const base = server.resolvedUrls.local[0];
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
for (let i = 0; i < rest.length; i += 2) {
  const p = await b.newPage({ viewport: { width: W, height: H } }); const t = Date.now(); const err = [];
  p.on('console', m => { if (m.type() === 'error') err.push(m.text().slice(0, 1500)); }); p.on('pageerror', e => err.push(String(e.stack || e).slice(0, 1500)));
  try { await p.goto(base + page0 + rest[i + 1]); await p.waitForFunction(() => window.__ready === true, null, { timeout: +(process.env.WAIT || 170000), polling: 400 }); } catch (e) { err.push(String(e).slice(0, 300)); }
  try { await p.screenshot({ path: `${out}/${rest[i]}.png`, timeout: 90000 }); } catch (e) { err.push('shot ' + String(e).slice(0, 200)); }
  const info = await p.evaluate(() => window.__info || null).catch(() => null);
  console.log(rest[i], ((Date.now() - t) / 1000).toFixed(1) + 's', JSON.stringify(info), err.length ? '\n  ' + [...new Set(err)].join('\n  ') : ''); bad += err.length; await p.close();
}
await b.close(); await server.close(); process.exit(bad ? 1 : 0);

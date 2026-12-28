// Checks that a phone can keep the model: builds, opens the build on a phone-sized screen, stops the server, cuts the network and opens it again. node tools/offline_check.mjs
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs'; import { join } from 'node:path'; import { tmpdir } from 'node:os';

const { createRequire } = await import('node:module'), require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const { build, preview } = await import('vite'), out = mkdtempSync(join(tmpdir(), 'offline-')), bad = [], ok = (t, what) => { console.log((t ? 'ok    ' : 'FAIL  ') + what); if (!t) bad.push(what); };
await build({ build: { outDir: out, emptyOutDir: true }, logLevel: 'error' });
const sw = readFileSync(join(out, 'sw.js'), 'utf8'), rows = JSON.parse(sw.match(/FILES = (\[.*\]);$/m)[1]), man = JSON.parse(readFileSync(join(out, 'manifest.webmanifest'), 'utf8'));
ok(rows.length > 20 && rows.some(([p]) => p === 'index.html') && rows.some(([p]) => p.startsWith('data/')) && rows.some(([p]) => p.startsWith('audio/')), `the worker lists ${rows.length} files of the build`);
ok(man.icons.every((i) => existsSync(join(out, i.src))) && man.start_url === './' && man.display === 'standalone', 'the manifest names a start address, a display and icons that exist');
ok(/<link rel="manifest" href="\.\/manifest\.webmanifest">/.test(readFileSync(join(out, 'index.html'), 'utf8')), 'the page points to the manifest by a relative address');
const server = await preview({ build: { outDir: out }, preview: { port: +(process.env.PORT || 5196), strictPort: true }, logLevel: 'error' }), url = server.resolvedUrls.local[0];
const b = await pw.chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const c = await b.newContext({ viewport: { width: 200, height: 360 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }), p = await c.newPage()   /* a very small touch screen and the low setting: a test machine draws in software, slowly */, lost = []; p.on('requestfailed', (r) => lost.push(r.url())); p.on('pageerror', (e) => lost.push('error: ' + e.message)); if (process.env.LOUD) p.on('console', (m) => console.log('   page:', m.text().slice(0, 200)));
const up = async () => { await p.waitForFunction(() => document.body.classList.contains('ready') || window.__bad, null, { timeout: 180000 }); return p.evaluate(() => window.__bad || ''); };
try {
  await p.goto(url + '?q=low'); ok(!(await up()), 'first visit: the model starts');
  await p.waitForFunction(() => /Saved on this device/.test(document.querySelector('#kept')?.textContent || ''), null, { timeout: 180000 }); ok(true, 'first visit: the opening screen says the model is saved on the device');
  const held = await p.evaluate(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length; return { n, mb: ((await navigator.storage.estimate()).usage || 0) / 1e6 }; });
  ok(held.n === rows.length, `the device holds ${held.n} files, about ${held.mb.toFixed(0)} MB of storage in use`);
  server.httpServer.closeAllConnections?.(); await new Promise((r) => server.httpServer.close(r)); await c.setOffline(true); lost.length = 0;   // the server is gone and the network is cut
  await p.reload(); ok(!(await up()), 'server stopped and network cut: the model starts again');
  await p.click('#fly'); await p.waitForFunction(() => document.body.dataset.mode === 'stork', null, { timeout: 60000 }); await p.waitForTimeout(6000);
  ok(await p.evaluate(() => !window.__bad && document.body.dataset.mode === 'stork'), 'offline: the stork flies'); ok(!lost.length, 'offline: nothing was asked of the network and failed' + (lost.length ? ': ' + lost.slice(0, 5).join(', ') : ''));
} catch (e) { ok(false, String(e).split('\n')[0]); }
await b.close(); server.httpServer.closeAllConnections?.(); server.httpServer.close(); rmSync(out, { recursive: true, force: true }); console.log(bad.length ? `${bad.length} failed` : 'all passed'); process.exit(bad.length ? 1 : 0);

// Has every material of every model built by the graphics chip, and fails if it refuses one: the other checks run without drawing and would not notice that a building is missing.
// npm run check:draw   or: node tools/draws.mjs [rabat chellah kasbah rouah marrakech bahia badi]   env: Q=low (as on a phone), OUT=folder for pictures, N=pages at a time
import { createRequire } from 'module'; import { createServer } from 'vite'; import { mkdirSync } from 'fs'; let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const ALL = { marrakech: 'marrakech', chellah: 'index', kasbah: 'index', rouah: 'index', rabat: 'index', bahia: 'bahia', badi: 'badi' }, todo = Object.keys(ALL).filter((k) => process.argv.length < 3 || process.argv.includes(k)), out = process.env.OUT; if (out) mkdirSync(out, { recursive: true });
const s = await createServer({ server: { port: 5520 + process.pid % 40, hmr: false }, logLevel: 'silent' }); await s.listen(); let bad = 0;
const one = async (name) => {
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] }), t0 = Date.now(), faults = new Set(), p = await b.newPage({ viewport: { width: 240, height: 160 } }); p.setDefaultTimeout(300000);
  const note = (x) => faults.add(x.replace(/\s+/g, ' ').slice(0, 300)); p.on('pageerror', (e) => note(String(e))); p.on('console', (m) => { if (m.type() === 'error') note(m.text()); }); let n = 0, from = 0;
  try {
    // a district of Rabat alone: the rest of the town has its own page
    await p.goto(`${s.resolvedUrls.local[0]}${ALL[name]}.html?shot&t=0${ALL[name] === 'index' && name !== 'rabat' ? '&at=' + name : ''}${process.env.Q ? '&q=' + process.env.Q : ''}`); await p.waitForFunction(() => window.__ready || window.__bad); const no = await p.evaluate(() => window.__bad); if (no) note(no);
    // every material there is, seen or not; asking for its inputs makes three.js say what went wrong with it. In portions: a chip that does not answer for long is taken for dead
    await p.evaluate(() => { const w = window.__world; w.r.compile(w.scene, w.cam); }); do { n = from; from = await p.evaluate((i) => { const L = window.__world.r.info.programs, t = performance.now(); while (i < L.length && performance.now() - t < 800) L[i++].getUniforms(); return i; }, from); } while (from > n); if (out) await p.screenshot({ path: `${out}/${name}.png` });
  } catch (e) { note(String(e)); }
  console.log(faults.size ? 'FAIL' : 'pass', ` ${name}: ${n} materials`, `${Math.round((Date.now() - t0) / 1000)} s`); for (const k of faults) { bad++; console.log('     ', k); } await b.close(); };
await Promise.all(Array.from({ length: +(process.env.N || 3) }, async () => { while (todo.length) await one(todo.shift()); })); await s.close(); console.log(bad ? `${bad} faults` : 'all pass'); process.exit(bad ? 1 : 0);

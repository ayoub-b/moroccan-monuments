// What the sound engine hears of the walls: at every spot of the three places, what `shelter` finds round the ears of a cat standing there (walls near by, a ceiling), and for every sound point of the places whether it can be heard at all from close by. PORT=.. node acoustics.mjs [place] [map]: with `map`, also a drawing of the walls (#), of the ground under a roof (c) and in the open (.), a metre to a letter, round the first spot
import { createRequire } from 'module'; import { createServer } from 'vite'; const { chromium } = createRequire(import.meta.url)('playwright');
const s = await createServer({ root: process.env.ROOT || process.cwd(), server: { port: +(process.env.PORT || 5291), hmr: false, watch: null }, logLevel: 'silent' }); await s.listen(); const b = await chromium.launch({ executablePath:process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 160, height: 100 } }); p.setDefaultTimeout(110000); p.on('pageerror', (e) => console.log('ERR', e.message)); const at = process.argv[2] || 'kasbah'; await p.goto(s.resolvedUrls.local[0] + '?shot&q=low&at=' + at); await p.waitForFunction('window.__ready');
const r = await p.evaluate(async ([at, map]) => {
  const w = __world, S = w.solid, { shelter } = await import('/src/audio/depth.js'), { blocked, transmission } = await import('/src/audio/space.js'), out = []; let bad = 0; const spots = (w.places.spots || []), ears = w.places.here?.ears || [];
  if (at === 'rouah') {
    const { P, SILL } = await import('/src/site/rouah.js');
    for (const [id,u,d] of [['shell',.1,6.85],['second',-7,6.85],['court',-6.7,15.1],['last',.5,15.1]]) {
      const [x,z] = P(u,d);
      const ear = {x,y:SILL+.5,z,rx:1,rz:0};
      const h = shelter(S,ear);
      if (h.ceiling !== (id !== 'court')) throw Error('Wrong overhead clearance in '+id);
      out.push(id+' cover '+h.cover.toFixed(2)+' ceiling '+h.ceiling);
    }
  }
  for (const o of spots) { const [id, x, y, z] = o, e = { x, y: S.top(x, z, y + .6) + .5, z, rx: 1, rz: 0 }, h = shelter(S, e); out.push(`${id} ${JSON.stringify(h, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v))}${S.inside(e.x, e.y, e.z) ? '  EAR INSIDE A SOLID' : ''}`); }
  for (const e of ears) { let ok = 0, spill = 0, n = 0; for (const r of [3, 6, 10]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r, y = Math.max(e.y, S.base(x, z) + 1); if (S.inside(x, y, z)) continue; n++; const q = { x, y, z }; const d = Math.hypot(x - e.x, y - e.y, z - e.z); if (!blocked(S, q, e, d)) ok++; else if (transmission(S, q, e, d).level > .38) spill++; } if (!ok) bad++; if (ok < n * .5 || !ok) out.push(`${ok ? 'partly ' : 'NEVER  '} direct ${ok}/${n}, over rim ${spill}: ${e.kind} ${e.name || ''} at ${[e.x, e.y, e.z].map((v) => v.toFixed(1))}`); }
  if (map) { const [, x0, y0, z0] = spots[0], R = 26; for (let j = -R; j <= R; j++) { let l = ''; for (let i = -R; i <= R; i++) { const x = x0 + i, z = z0 + j, y = S.top(x, z, y0 + .9) + .5; l += S.inside(x, y0 + .6, z) ? '#' : [1.6, 2.7, 4.2, 6.4, 8].some((d) => S.inside(x, y + d, z)) ? 'c' : '.'; } out.push(l); } }
  out.push(`${ears.length} sound points, ${bad} never heard`); return out; }, [at, process.argv[3] === 'map']); console.log(r.join('\n')); await b.close(); await s.close(); process.exit();

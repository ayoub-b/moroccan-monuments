// Run from the repository root with Playwright installed. Each sample uses a fresh browser context.
import { chromium, webkit } from 'playwright';
import { createServer } from 'vite';
const engine = process.env.ENGINE || 'chromium';
const roots = process.env.REFERENCE ? [process.env.REFERENCE, process.cwd()] : [process.cwd()];
const servers = [];
for (const root of roots) {
  const server = await createServer({ root, server: { host: '127.0.0.1', hmr: false }, logLevel: 'error',
    plugins: [{ name: 'blank', configureServer(s) { s.middlewares.use('/blank.html', (_, res) => {
      res.setHeader('Content-Type', 'text/html'); s.transformIndexHtml('/blank.html', '<!doctype html><html><head></head><body></body></html>').then(html => res.end(html));
    }); } }] });
  await server.listen();
  servers.push(server);
}
const b = await ({ chromium, webkit })[engine].launch(engine === 'chromium' && process.env.CHROME ? { executablePath: process.env.CHROME } : {});
try {
  console.error(engine, b.version());
  const session = engine === 'chromium' && await b.newBrowserCDPSession();
  async function cpu() {
    if (!session) return 0;
    const { processInfo } = await session.send('SystemInfo.getProcessInfo');
    return processInfo.reduce((total, p) => total + p.cpuTime, 0) * 1000;
  }
  for (let i = 0; i < +(process.env.RUNS || 3); i++) {
    for (const test of process.argv.slice(2).length ? process.argv.slice(2) : ['rabat', 'marrakech', 'bahia-low', 'badi-low', 'bahia', 'badi']) {
      for (const index of (i % 2 ? [...servers.keys()].reverse() : servers.keys())) {
        const server = servers[index];
        const p = await b.newPage();
        if (process.env.JS_INFLATE) await p.addInitScript(() => { globalThis.DecompressionStream = undefined; });
        await p.goto(server.resolvedUrls.local[0] + 'blank.html');
        // Browser CPU time, including decode workers, but excluding the digest.
        await p.exposeFunction('readCpu', cpu);
        const result = await p.evaluate(async ([test, expand]) => {
          const [city, tier] = test.split('-'), low = tier === 'low';
          document.documentElement.dataset.city = city;
          const arrays = new Set(), times = {};
          let group, begin;
          if (city === 'rabat' || city === 'marrakech') {
            await import('/src/site/esplanade.js');
            const { faces } = await import('/src/core/data.js');
            const { LOD } = await import('/src/core/lod.js');
            if (low) LOD.k = .4;
            const rabat = city === 'rabat';
            const build = rabat ? (await import('/src/site/tower.js')).towerSteps : (await import('/src/marrakech/minaret.js')).minaretSteps;
            begin = await window.readCpu();
            const t = performance.now();
            const F = await faces(rabat ? 'facades.json' : 'minaret.json');
            const gen = build(F), start = performance.now();
            let last = start, worst = 0;
            for (;;) {
              const step = gen.next(), now = performance.now();
              worst = Math.max(worst, now - last);
              last = now;
              if (step.done) { group = step.value; break; }
            }
            times.total = last - t; times.build = last - start; times.longest = worst;
          } else {
            const { pictures, palace } = await import('/src/bahia/palace.js');
            const { breath, nextSheet = breath } = await import('/src/core/steps.js');
            begin = await window.readCpu();
            const t = performance.now(), D = await pictures(low, nextSheet), start = performance.now();
            group = palace(D, { low });
            times.total = performance.now() - t; times.pictures = start - t;
            arrays.add(D.floor);
            for (const a of Object.values(D.tex)) arrays.add(a.value.image.data);
          }
          if (begin) times.cpu = (await window.readCpu()) - begin;
          let texture;
          if (expand && (city === 'rabat' || city === 'marrakech')) {
            const relief = city === 'rabat' ? await import('/src/site/relief.js') : await import('/src/marrakech/carving.js');
            texture = relief.uCarve.value.image.data;
          }
          group.traverse(o => {
            if (o.geometry) for (const a of [o.geometry.index, ...Object.values(o.geometry.attributes)]) if (a) arrays.add(a.array);
          });
          // Hash after timing. Include the ordered index buffers and every vertex attribute.
          const hash = async a => new Uint8Array(await crypto.subtle.digest('SHA-256', a));
          const digests = new Uint8Array(arrays.size * 32);
          let bytes = 0;
          for (const [j, a] of [...arrays].entries()) {
            bytes += a.byteLength;
            digests.set(await hash(a), j * 32);
          }
          // Vertex numbering can change. Compare the actual ordered primitive stream,
          // including every component (even signed zero) and the culling spheres.
          const ordered = texture ? [...await hash(texture)] : [], meshes = new Set();
          if (expand) group.traverse(o => { if (o.geometry) meshes.add(o.geometry); });
          for (const g of meshes) {
            const ids = g.index?.array, sphere = g.boundingSphere;
            if (sphere) ordered.push(...await hash(new Float64Array([...sphere.center, sphere.radius])));
            for (const attr of Object.values(g.attributes)) {
              if (!ids) { ordered.push(...await hash(attr.array)); continue; }
              const size = attr.itemSize, out = new attr.array.constructor(ids.length * size);
              for (let i = 0, k = 0; i < ids.length; i++) {
                const start = ids[i] * size;
                if (ids[i] >= attr.count) throw new Error('Invalid index');
                for (let j = 0; j < size; j++) out[k++] = attr.array[start + j];
              }
              ordered.push(...await hash(out));
            }
          }
          const stream = expand ? Array.from(await hash(new Uint8Array(ordered)), x => x.toString(16).padStart(2,'0')).join('') : undefined;
          return { ...times, bytes, stream, digest: Array.from(await hash(digests), x => x.toString(16).padStart(2,'0')).join('') };
        }, [test, !!process.env.EXPANDED]);
        console.log(JSON.stringify({ engine, test, i, index, ...result }));
        await p.close();
      }
    }
  }
} finally { await b.close(); for (const server of servers) await server.close(); }

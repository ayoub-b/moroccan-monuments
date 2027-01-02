// Compare deterministic frames from two Pages trees. See PERFORMANCE.md for invocation.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
const [root, ...cities] = process.argv.slice(2);
if (!root || !cities.length || !process.env.OUT) throw new Error('OUT=prefix node tools/frames.mjs pages-directory city ...');
const s = createServer((req,res) => {
  const url = new URL(req.url, 'http://localhost');
  const reference = process.env.REFERENCE && url.pathname.startsWith('/reference/');
  const dir = reference ? process.env.REFERENCE : root;
  const file = resolve(dir, '.' + (reference ? url.pathname.slice(10) : url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : ''));
  if (!file.startsWith(resolve(dir) + '/') || file.includes('/.git')) return res.writeHead(403).end();
  try {
    const data = readFileSync(file);
    res.setHeader('Content-Type', ({'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.webp':'image/webp'})[extname(file)] || 'application/octet-stream');
    res.end(data);
  } catch { res.writeHead(404).end(); }
});
await new Promise(r=>s.listen(0,'127.0.0.1',r));
const b = await chromium.launch({executablePath:process.env.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog']});
try {
  for (const city of cities) {
    const pages = [];
    for (const prefix of process.env.REFERENCE ? ['reference/', ''] : ['']) {
      const p = await b.newPage({viewport:{width:320,height:180}});
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      p.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0,360)); });
      const url = 'http://127.0.0.1:'+s.address().port+'/'+prefix+city+'/?shot&t=0&q='+(process.env.Q || 'low');
      await p.goto(url + (process.env.ONLY ? '&only=' + encodeURIComponent(process.env.ONLY) : ''),{waitUntil:'domcontentloaded',timeout:300000});
      await p.waitForFunction(()=>window.__ready || window.__bad,null,{timeout:300000});
      if (process.env.REFERENCE) {
        const png = await p.evaluate(() => {
          if (window.__bad) throw new Error(window.__bad);
          return window.__world.r.domElement.toDataURL();
        });
        writeFileSync(process.env.OUT+'-'+(prefix ? 'reference-' : '')+city+'.png', Buffer.from(png.split(',')[1],'base64'));
        pages.push({p, errors});
        continue;
      }
      const stats = await p.evaluate(async compare => {
        if (window.__bad) throw new Error(window.__bad);
        const w = window.__world, gl = w.r.getContext();
        const sync = () => gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
        sync();
        const ready = performance.now(), png=w.r.domElement.toDataURL();
        const times=[];
        if (compare) {
          // Keep the original camera, light and surface programs. Optionally draw just the
          // affected solid, alternating both submission paths in one WebGL context.
          const mesh = w.palace.children.find(m => m.name === 'palace');
          const test = mesh.intersectsFrustum, materials = mesh.material;
          if (!Array.isArray(materials)) throw new Error('Expected section-enabled palace');
          if (compare === 'isolated') w.scene.traverse(o => { if (o.geometry && o !== mesh) o.layers.mask = 0; });
          for (const split of [false,true, true,false, false,true, true,false, false,true]) {
            mesh.material = split ? materials : materials[0];
            if (split) mesh.intersectsFrustum = test;
            else delete mesh.intersectsFrustum;
            for (const l of w.csm.lights) l.shadow.needsUpdate = true;
            w.r.info.reset();
            const t = performance.now();
            w.r.setRenderTarget(w.post.main);
            w.r.render(w.scene, w.cam);
            w.r.setRenderTarget(null);
            sync();
            times.push([split, performance.now()-t, w.r.info.render.triangles, w.r.info.render.calls]);
          }
        } else for(let i=0;i<3;i++){
          w.r.info.reset();const t=performance.now();w.frame(1/60);sync();
          times.push([performance.now()-t,w.r.info.render.triangles,w.r.info.render.calls]);
        }
        return {ready,png,times};
      }, process.env.COMPARE);
      if (errors.length) throw new Error(errors.join('\n'));
      writeFileSync(process.env.OUT+'-'+city+'.png',Buffer.from(stats.png.split(',')[1],'base64'));
      console.log(city,stats.ready,JSON.stringify(stats.times));
      await p.close();
    }
    if (pages.length) {
      // Draw the same scene without advancing simulation. Alternate first
      // draw to spread changes in host load across the two builds.
      for (const index of [0,1,1,0,0,1,1,0]) {
        const {p, errors} = pages[index];
        const sample = await p.evaluate(() => {
          const w = window.__world, r = w.r, gl = r.getContext();
          for (const l of w.csm.lights) l.shadow.needsUpdate = true;
          r.info.reset();
          const t = performance.now();
          r.setRenderTarget(w.post.main);
          r.render(w.scene, w.cam);
          r.setRenderTarget(null);
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
          return [performance.now() - t, r.info.render.triangles, r.info.render.calls];
        });
        if (errors.length) throw new Error(errors.join('\n'));
        console.log(city, index, ...sample);
      }
      for (const {p} of pages) await p.close();
    }
  }
} finally { await b.close(); s.close(); }

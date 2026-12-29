// The cat of the front page: seated, seen from behind, its head turning from one city to the other. node sources/tools/home/cat.mjs <out folder>
// Drawn once on black and once on white; the difference gives the transparent edge of every hair.
import { createRequire } from 'module'; import { mkdirSync, writeFileSync } from 'fs'; import { tmpdir } from 'os'; import { resolve } from 'path'; import { createServer } from 'vite';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const out = process.argv[2], N = +(process.env.N || 13), W = 640, H = 960; mkdirSync(out, { recursive: true });
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0}</style><script type="module">
import * as THREE from 'three'; import { Cat } from '/src/cat.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(${W}, ${H}); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; document.body.append(r.domElement);
const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xc4d6f0, 0xb59a78, 1.7)); const sun = new THREE.DirectionalLight(0xffdcae, 3.4); sun.position.set(1.7, 1.7, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -.6, right: .6, top: .6, bottom: -.6, near: .1, far: 8 }); sun.shadow.normalBias = .0015; sun.shadow.bias = -.0006; s.add(sun);
const cat = new Cat({ shells: 28 }); s.add(cat.group); for (const o of cat.group.children) if (o.name === 'contact') o.visible = false;
const cam = new THREE.PerspectiveCamera(12.6, ${W / H}, .02, 60); cam.position.set(${process.env.CAM || '0.12, .42, 1.95'}); cam.lookAt(${process.env.TO || '0, .20, .03'});
window.pose = (yaw, pitch) => { for (let i = 0, n = window.on ? 40 : 170; i < n; i++) cat.update(1 / 30, { speed: 0, turn: 0, air: 0, vy: 0, sit: 1, look: { yaw, pitch }, meow: 0, slope: 0, quiet: 1 }); window.on = 1; };
window.shoot = (c) => { s.background = new THREE.Color(c); r.render(s, cam); return r.domElement.toDataURL('image/png'); }; window.ok = 1;
</script>`;
const s = await createServer({ cacheDir: resolve(tmpdir(), 'home-photos-cat'), server: { port: 5910, hmr: false, watch: null }, logLevel: 'error', plugins: [{ name: 'page', configureServer(v) { v.middlewares.use('/home-cat', async (q, a) => { a.setHeader('content-type', 'text/html'); a.end(await v.transformIndexHtml('/home-cat', html)); }); } }] }); await s.listen();
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(s.resolvedUrls.local[0] + 'home-cat'); await p.waitForFunction('window.ok', null, { timeout: 90000 });
for (let i = 0; i < N; i++) { const k = N > 1 ? i / (N - 1) * 2 - 1 : 0; await p.evaluate(`pose(${-k * 1.25}, .12)`); for (const [n, c] of [['k', 0], ['w', 0xffffff]]) writeFileSync(`${out}/cat-${i}-${n}.png`, Buffer.from((await p.evaluate(`shoot(${c})`)).split(',')[1], 'base64')); }
await b.close(); await s.close(); process.exit(0);

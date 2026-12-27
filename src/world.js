import * as THREE from 'three';
import { CSM } from 'three/addons/csm/CSM.js';
import { U, makeNoise, setCSM, light } from './core/shade.js';
import { Sky } from './core/sky.js'; import { Post } from './core/post.js';
import { tower } from './site/tower.js'; import { paving } from './site/stone.js';
import { ground, city } from './site/land.js'; import { esplanade } from './site/esplanade.js'; import { royal } from './site/royal.js'; import { plants } from './site/plants.js';
const json = (f) => fetch(`data/${f}`).then((r) => r.json()), bin = (f) => fetch(`data/${f}`).then((r) => r.arrayBuffer());
const v3 = (s, d) => (s ? new THREE.Vector3(...s.split(',').map(Number)) : d);
export const HOURS = { dawn: 6.12, morning: 7.35, noon: 11.2, golden: 16.9, dusk: 18.0, night: 21.5 };
export class World {
  constructor(el, q) {
    this.q = q; this.shot = q.has('shot'); this.low = q.get('q') === 'low'; const r = this.r = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: this.shot }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(+q.get('fov') || 55, 1, .12, 16000); this.exposure = 1; this.tick = [];
  }
  async start() {
    const { scene, cam, r, q } = this, t0 = performance.now(); makeNoise();
    this.csm = new CSM({ camera: cam, parent: scene, cascades: 3, mode: 'custom', maxFar: 900, shadowMapSize: 2048, lightDirection: new THREE.Vector3(-1, -1, -1).normalize(), lightIntensity: 1, lightNear: 1, lightFar: 1500, lightMargin: 420, customSplitsCallback: (n, near, far, out) => { out.push(26 / far, 150 / far, 1); } }); this.csm.fade = true; setCSM(this.csm);
    this.csm.lights.forEach((l, i) => { l.shadow.normalBias = [.022, .07, .3][i]; l.shadow.bias = [-.00006, -.00012, -.0003][i]; l.shadow.radius = [2.2, 1.6, 1.2][i]; });
    this.sky = new Sky(r); scene.add(this.sky.dome); this.post = new Post(r, { samples: this.low ? 0 : 4, ao: !this.low });
    const [F, site, near, far, cityB, special] = await Promise.all([json('facades.json'), json('site.json'), bin('near.bin'), bin('far.bin'), bin('city.bin'), json('special.json')]);
    const only = q.get('only'), on = (k) => !only || only.split(',').includes(k); const add = (o) => { if (o) { scene.add(o.group || o); if (o.tick) this.tick.push(o); } return o; };
    this.site = site; if (on('tower')) add(tower(F)); this.land = add(ground(near, far, special)); if (on('site')) add(esplanade(site, F)); if (on('royal')) await add(royal(F, site)).ready; if (on('city')) add(city(cityB, special, this.land)); if (on('plants')) add(plants(site, this.land));
    scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) light(m); });
    this.setHour(HOURS[q.get('time')] ?? (+q.get('hour') || HOURS.morning)); cam.position.copy(v3(q.get('cam'), new THREE.Vector3(26, 7, 62))); cam.lookAt(v3(q.get('to'), new THREE.Vector3(0, 20, 0)));
    addEventListener('resize', () => this.size()); this.size(); await this.land.ready; this.load = performance.now() - t0;
    if (this.shot) { for (let i = 0; i < 2; i++) this.frame(1 / 60); r.info.reset(); this.frame(1 / 60); window.__info = { load: Math.round(this.load), tris: r.info.render.triangles, calls: r.info.render.calls }; window.__ready = true; } else { let last = performance.now(); const loop = (t) => { const dt = Math.min(.05, (t - last) / 1000); last = t; this.frame(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); window.__ready = true; }
  }
  size() { const w = innerWidth, h = innerHeight, d = this.shot ? +(this.q.get('dpr') || 1) : Math.min(devicePixelRatio, 1.75); this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.post.size(Math.round(w * d), Math.round(h * d)); this.csm.updateFrustums(); }
  setHour(h) {
    this.sky.set(h, this.scene); const s = this.sky, y = s.sun.y; this.csm.lightDirection.copy(s.dir).negate(); for (const l of this.csm.lights) { l.color.copy(s.power); l.intensity = 1; }
    this.exposure = THREE.MathUtils.lerp(.50, 1.05, THREE.MathUtils.smoothstep(.35 - y, 0, .35)) * THREE.MathUtils.lerp(1, 5.2, THREE.MathUtils.smoothstep(-y, -.02, .14)); if (this.q.get('ev')) this.exposure *= 2 ** +this.q.get('ev'); for (const o of this.tick) o.night?.(U.uNight.value);
  }
  frame(dt) { U.uTime.value += dt; for (const o of this.tick) o.tick?.(dt, this.cam); this.cam.updateMatrixWorld(); this.csm.update(); this.post.render(this.scene, this.cam, this.exposure); }
}

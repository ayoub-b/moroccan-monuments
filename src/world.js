import * as THREE from 'three';
import { CSM } from 'three/addons/csm/CSM.js';
import { U, makeNoise, setCSM, light, bakeLamps } from './core/shade.js';
import { Sky } from './core/sky.js'; import { Post } from './core/post.js';
import { tower } from './site/tower.js'; import { paving } from './site/stone.js';
import { Player, Input } from './player.js'; import { Solid } from './core/solid.js'; import { Sound } from './sound.js'; import { UI } from './ui.js'; import { Stork } from './stork.js'; import { Cat } from './cat.js';
import { ground, city } from './site/land.js'; import { esplanade } from './site/esplanade.js'; import { royal } from './site/royal.js'; import { plants } from './site/plants.js'; import { birds } from './site/birds.js';
const json = (f) => fetch(`data/${f}`).then((r) => r.json()), bin = (f) => fetch(`data/${f}`).then((r) => r.arrayBuffer());
const v3 = (s, d) => (s ? new THREE.Vector3(...s.split(',').map(Number)) : d);
export const HOURS = { dawn: 6.12, morning: 7.6, noon: 11.2, golden: 16.9, dusk: 17.8, night: 21.5 };
export class World {
  constructor(el, q) {
    this.q = q; this.shot = q.has('shot'); this.low = q.get('q') === 'low'; const r = this.r = new THREE.WebGLRenderer({ canvas: el, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: this.shot }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(+q.get('fov') || 55, 1, .12, 16000); this.exposure = 1; this.tick = [];
  }
  async start() {
    const { scene, cam, r, q } = this, t0 = performance.now(); makeNoise();
    this.csm = new CSM({ camera: cam, parent: scene, cascades: 3, mode: 'custom', maxFar: 900, shadowMapSize: 2048, lightDirection: new THREE.Vector3(-1, -1, -1).normalize(), lightIntensity: 1, lightNear: 1, lightFar: 1500, lightMargin: 420, customSplitsCallback: (n, near, far, out) => { out.push(26 / far, 150 / far, 1); } }); this.csm.fade = true; setCSM(this.csm);
    this.csm.lights.forEach((l, i) => { l.shadow.normalBias = [.022, .07, .3][i]; l.shadow.bias = [-.00006, -.00012, -.0003][i]; l.shadow.radius = [2.2, 1.6, 1.2][i]; l.shadow.autoUpdate = false; l.shadow.camera.userData.k = i; l.keep = [new THREE.Vector3(), new THREE.Vector3()]; }); this.n = 0;
    this.sky = new Sky(r); scene.add(this.sky.dome); this.post = new Post(r, { samples: this.low ? 0 : 4, ao: !this.low });
    const [F, site, near, far, cityB, special] = await Promise.all([json('facades.json'), json('site.json'), bin('near.bin'), bin('far.bin'), bin('city.bin'), json('special.json')]);
    const only = q.get('only'), on = (k) => !only || only.split(',').includes(k); const add = (o) => { if (o) { scene.add(o.group || o); if (o.tick) this.tick.push(o); } return o; };
    this.site = site; if (on('tower')) add(tower(F)); bakeLamps([]); this.land = add(ground(near, far, special)); if (on('site')) bakeLamps(add(esplanade(site, F)).lamps); if (on('royal')) await add(royal(F, site)).ready; if (on('city')) add(city(cityB, special, this.land)); if (on('plants')) add(plants(site, this.land));
    this.solid = new Solid(site, this.land); if (on('city')) this.solid.city(cityB); this.stork = new Stork(); this.cat = new Cat({ shells: this.low ? 8 : 20 }); scene.add(this.stork.group, this.cat.group); this.sound = new Sound(); if (on('birds')) this.birds = add(birds(site, this.solid, this.sound)); this.input = new Input(r.domElement); this.player = new Player(cam, this.solid, this.stork, this.cat, this.input, this.sound); if (!this.shot || q.has('ui')) this.ui = new UI(this); const at = q.get('stork')?.split(',').map(Number), ct = q.get('cat')?.split(',').map(Number); if (at) { this.player.s.p.set(at[0], at[1], at[2]); this.player.s.yaw = at[3] || 0; } if (ct) { this.player.c.p.set(ct[0], ct[1], ct[2]); this.player.c.yaw = ct[3] || 0; }
    scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) light(m); });
    this.setHour(HOURS[q.get('time')] ?? (+q.get('hour') || HOURS.morning)); cam.position.copy(v3(q.get('cam'), new THREE.Vector3(26, 7, 62))); cam.lookAt(v3(q.get('to'), new THREE.Vector3(0, 20, 0)));
    addEventListener('resize', () => this.size()); this.scale = 1; this.size(); await this.land.ready; this.load = performance.now() - t0;
    if (q.get('mode')) { this.player.become(q.get('mode')); this.player.cut = 1; } if (this.shot) { this.sim(+q.get('t') || 0); for (let i = 0; i < 2; i++) this.frame(1 / 60); r.info.reset(); this.frame(1 / 60); window.__info = { load: Math.round(this.load), tris: r.info.render.triangles, calls: r.info.render.calls }; this.ui?.ready(); window.__ready = true; } else { let last = performance.now(); const loop = (t) => { const dt = Math.min(.05, (t - last) / 1000); last = t; if (!document.hidden) this.pace(dt); this.frame(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); window.__ready = true; this.ui.ready(); }
  }
  size() { const w = innerWidth, h = innerHeight, d = this.shot ? +(this.q.get('dpr') || 1) : Math.min(devicePixelRatio, 1.75) * (this.scale ?? 1); this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.post.size(Math.round(w * d), Math.round(h * d)); this.frusta(); }
  frusta() { this.csm.updateFrustums(); this.csm.lights.forEach((l, i) => { if (!i) return; const c = l.shadow.camera; for (const k of ['left', 'right', 'top', 'bottom']) c[k] *= i === 1 ? 1.08 : 1.15; c.updateProjectionMatrix(); }); this.fresh = true; }
  setHour(h) { this.fresh = true;
    this.sky.set(h, this.scene); const s = this.sky, y = s.sun.y; this.csm.lightDirection.copy(s.dir).negate(); for (const l of this.csm.lights) { l.color.copy(s.power); l.intensity = 1; }
    this.exposure = THREE.MathUtils.lerp(.50, 1.05, THREE.MathUtils.smoothstep(.35 - y, 0, .35)) * THREE.MathUtils.lerp(1, 5.2, THREE.MathUtils.smoothstep(-y, -.07, .12)); if (this.q.get('ev')) this.exposure *= 2 ** +this.q.get('ev'); for (const o of this.tick) o.night?.(U.uNight.value);
  }
  pace(dt) { const p = this.pc ||= { n: 0, s: 0, up: 0 }; p.n++; p.s += dt; if (p.n < 45) return; const ms = p.s / p.n * 1000; p.n = p.s = 0; if (!p.warm) { p.warm = 1; return; }
    const least = .55 / Math.min(1, devicePixelRatio / 1.3); if (ms > 24 && this.scale > least) { this.scale = Math.max(least, this.scale * (ms > 38 ? .75 : .87)); p.up = 0; this.size(); } else if (ms > 30 && this.scale <= least) { if (this.post.ao) this.post.ao = false; else if (this.cat.setShells && !p.fur) { p.fur = 1; this.cat.setShells(8); } } else if (ms < 14 && this.scale < 1 && ++p.up > 6) { p.up = 0; this.scale = Math.min(1, this.scale * 1.12); this.size(); } }
  goHour(i) { this.setHour(Object.values(HOURS)[i]); }
  // run the animals without drawing, for repeatable pictures; keys=KeyW,Space holds keys down
  sim(t) { const P = this.player; for (const k of (this.q.get('keys') || '').split(',')) if (k) this.input.k.add(k); for (let a = 0; a < t; a += 1 / 60) { P.update(1 / 60); if (this.birds) { this.birds.at[0].copy(P.c.p); this.birds.at[1].copy(P.s.p); this.birds.tick(1 / 60); } } }
  frame(dt) { U.uTime.value += dt; const free = !this.shot || this.q.get('mode'); if (this.shot && !free) { const c = this.cam, p = c.position.clone(), q = c.quaternion.clone(), f = c.fov; this.player.update(dt); c.position.copy(p); c.quaternion.copy(q); c.fov = f; c.updateProjectionMatrix(); } else this.player.update(dt); if (this.player.refov) { this.player.refov = false; if (Math.abs(this.cam.fov - (this.lf || 0)) > 1.5) { this.lf = this.cam.fov; this.frusta(); } } this.sound.update(dt, this.player, U.uNight.value); this.ui?.update(dt); if (this.birds) { this.birds.at[0].copy(this.player.c.p); this.birds.at[1].copy(this.player.s.p); } for (const o of this.tick) o.tick?.(dt, this.cam); this.cam.updateMatrixWorld(); this.csm.update(); this.n++; this.csm.lights.forEach((l, i) => { if (this.shot || this.n < 4 || this.fresh || this.n % [1, 2, 5][i] === (i === 2 ? 1 : 0)) { l.shadow.needsUpdate = true; l.keep[0].copy(l.position); l.keep[1].copy(l.target.position); } else { l.position.copy(l.keep[0]); l.target.position.copy(l.keep[1]); } }); this.fresh = false; this.post.render(this.scene, this.cam, this.exposure); }
}

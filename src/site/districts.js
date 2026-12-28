import * as THREE from 'three'; import { release } from '../core/geo.js'; import { U, light, bakeLamps, cutOf, cutShadow } from '../core/shade.js'; import { LOD } from './esplanade.js'; import { json } from '../core/data.js'; import { steps, whole, rest } from '../core/steps.js';
// Places far from the tower. Each is a module of its own (rules: sources/council/DISTRICTS.md), built a little in every frame when a visitor comes near and thrown away when they leave, so that a phone never holds two of them.
const CODE = import.meta.glob('./{chellah,kasbah,rouah}.js');
export const SITES = [{ id: 'chellah', x: -690, z: 1790, r: 190, n: 100 }, { id: 'kasbah', x: -745, z: -1225, r: 250, n: 100 }, { id: 'rouah', x: -1757, z: 568, r: 215, n: 100 }], OPEN = 430, SHUT = 640, WIDE = 260;
const inRing = (R, x, z) => { let q = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [ax, az] = R[j], [bx, bz] = R[i]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) q = !q; } return q; };
export class Districts {
  constructor(w) { this.w = w; this.here = null; this.busy = null; this.n = 0; this.spots = []; this.bad = new Set(); }
  has(id) { return !!CODE[`./${id}.js`] && !this.bad.has(id); }
  at(x, z) { const h = this.here; return !!h && h.in(x, z); }
  // where the cat can be set down near a point in the air above a place: on ground that can be walked to from its spots, with room for the eye behind the cat. [x, y, z, yaw]
  floor(x, z, yaw) {
    const h = this.here, S = this.w.solid; if (!h || !h.in(x, z)) return null; const P = h.paths, L = []; if (P) for (let i = 0; i < P.length; i += 3) { const d = Math.hypot(P[i] - x, P[i + 2] - z); if (d < 90) L.push([d, i]); } L.sort((a, b) => a[0] - b[0]);
    for (const [d, i] of L.slice(0, 160)) for (const o of [0, .5, -.5, 1, -1, 1.57, -1.57]) { let ok = true; for (let q = .5; q < 1.7 && ok; q += .3) ok = !S.inside(P[i] + Math.sin(yaw + o) * q, P[i + 1] + .3 + q * .22, P[i + 2] + Math.cos(yaw + o) * q, .14); if (ok) return [P[i], P[i + 1], P[i + 2], yaw + o]; }
    let b = null, bd = 1e9; for (const o of h.g.spots || []) { const d = Math.hypot(o.p[0] - x, o.p[2] - z); if (d < bd) { bd = d; b = o; } } return b && [...b.p, b.yaw || 0];
  }
  // which one is wanted from here
  update(p) {
    if (!this.w.full || this.busy || this.n++ % 12) return; const h = this.here; if (h && Math.hypot(p.x - h.s.x, p.z - h.s.z) - h.s.r > SHUT) this.shut();
    for (const s of SITES) if (this.here?.s !== s && this.has(s.id) && Math.hypot(p.x - s.x, p.z - s.z) - s.r < OPEN) { this.open(s.id).catch((e) => { console.warn(e); this.bad.add(s.id); }); return; }
  }
  open(id, now = false) {
    if (this.here?.s.id === id) return Promise.resolve(this.here); if (this.busy) return this.busy.id === id ? this.busy.p : this.busy.p.catch(() => 0).then(() => this.open(id, now)); if (this.here) this.shut(); const job = { id }; this.busy = job; job.p = this.make(SITES.find((s) => s.id === id), now).finally(() => { this.busy = null; }); return job.p;
  }
  async make(s, now) {
    const w = this.w; if (!w.full) await (w.whole || new Promise((r) => setTimeout(r, 50)).then(() => w.whole)); let step = 0; const low = w.low || w.slow, H0 = w.land.heightAt, blocks = w.q.has('bare') ? null : json(`air_${s.id}.json`).catch(() => null), wait = now ? () => 0 : () => { w.ui?.trip(Math.min(.97, ++step / s.n), s.id); return new Promise((r) => (w.dark || document.hidden ? setTimeout(r) : requestAnimationFrame(r))); }, M = await CODE[`./${s.id}.js`](), { area, far = [] } = M.place, g = await M.build({ low, H: (x, z) => H0(x, z), wait });
    // the ground it takes over, as a picture: 1 inside
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of area) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } x0 -= 2; z0 -= 2; x1 += 2; z1 += 2; const n = 512, cx = new OffscreenCanvas(n, n).getContext('2d', { willReadFrequently: true }), sx = n / (x1 - x0), sz = n / (z1 - z0); cx.fillStyle = '#fff'; cx.beginPath(); for (const [x, z] of area) cx.lineTo((x - x0) * sx, (z - z0) * sz); cx.fill(); const px = cx.getImageData(0, 0, n, n).data, d = new Uint8Array(n * n); for (let i = 0; i < d.length; i++) d[i] = px[i * 4 + 3];
    const cut = new THREE.DataTexture(d, n, n, THREE.RedFormat); cut.unpackAlignment = 1; cut.magFilter = cut.minFilter = THREE.LinearFilter; cut.needsUpdate = true;
    const h = { s, g, cut, blocks: await blocks, H0, area, box: [x0, z0, x1, z1], in: (x, z) => x > x0 && x < x1 && z > z0 && z < z1 && d[Math.min(n - 1, (z - z0) * sz | 0) * n + Math.min(n - 1, (x - x0) * sx | 0)] > 127, far: w.marks ? w.marks.children.filter((o) => far.includes(o.name)) : [] };
    g.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) light(m); }); if (!w.shot) { await w.r.compileAsync(g, w.cam, w.scene); await wait(); }
    // everything of the old scene that reaches into the area gets the twin of its material, with the hole in it
    h.twins = []; const box = new THREE.Box3(), ball = new THREE.Sphere(), apart = new Set([g, w.tomb, w.stork?.group, w.cat?.group, w.sky?.dome]); for (const top of w.scene.children) if (!apart.has(top)) top.traverse((o) => { if (!o.isMesh || Array.isArray(o.material) || !o.material.userData.from || h.far.includes(o)) return; if (o.isInstancedMesh) { if (o.frustumCulled && o.boundingSphere) { ball.copy(o.boundingSphere).applyMatrix4(o.matrixWorld); if (Math.hypot(Math.max(x0 - ball.center.x, 0, ball.center.x - x1), Math.max(z0 - ball.center.z, 0, ball.center.z - z1)) > ball.radius) return; } } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (box.max.x < x0 || box.min.x > x1 || box.max.z < z0 || box.min.z > z1) return; } const twin = cutOf(o.material); if (twin) h.twins.push([o, o.material, twin]); });
    if (!w.shot) { const T = new THREE.Group(), one = new Map(); for (const [o, , twin] of h.twins) if (!one.has(twin)) one.set(twin, o); for (const [twin, o] of one) { const c = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, twin, 1) : new THREE.Mesh(o.geometry, twin); if (o.isInstancedMesh && o.instanceColor) c.instanceColor = o.instanceColor; c.receiveShadow = o.receiveShadow; T.add(c); } await w.r.compileAsync(T, w.cam, w.scene); await wait(); }
    this.enter(h); const walk = w.solid.reach((g.spots || []).map((o) => o.p), h.in); if (w.shot) h.paths = whole(walk); else steps(walk, { slice: 3, pause: rest, stop: () => this.here !== h }).then((p) => { h.paths = p; }).catch((e) => console.warn(e)); if (!w.shot) { release(g); s.n = step; w.ui?.trip(1, s.id); } return h;
  }
  enter(h) {
    const w = this.w, { g, s, box: [x0, z0, x1, z1] } = h, S = w.solid, P = w.player; this.here = h; w.scene.add(g); if (g.tick) w.tick.push(g); for (const o of h.far) o.visible = false; for (const e of h.twins) { e[0].material = e[2]; if (e[0].castShadow && !e[0].customDepthMaterial) { e[0].customDepthMaterial = cutShadow(); e[3] = 1; } }
    U.uCut.value = h.cut; U.uCutAt.value.set(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)); const { H0 } = h, floor = g.floor; w.land.heightAt = (x, z) => (h.in(x, z) ? floor(x, z, H0(x, z)) : H0(x, z));
    S.cut = S.air.cut = h.in; S.air.here = g; { const T = []; g.traverse((o) => { if (o.crowns) for (const c of o.crowns) { c.own = g; T.push(c); } }); const A = [S.air.trees(T)]; if (g.moving) { S.air.moving.push(g.moving); A.push(() => { S.air.moving = S.air.moving.filter((f) => f !== g.moving); }); } if (h.blocks) A.push(S.air.add(h.blocks, g)); h.airy = () => { for (const f of A) f(); S.air.cut = S.air.here = null; }; } h.back = S.lend(h, w.cityRaw, WIDE); S.fence = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2 + WIDE - 20 };
    if (g.lamps?.length) { h.lamps = [U.uLamps.value, U.uLampAt.value.clone(), U.uLampY.value.clone()]; bakeLamps(g.lamps.map(([x, y, z, small]) => ({ x, y, z, small })), { x0, z0, size: Math.max(x1 - x0, z1 - z0), H: w.land.heightAt }); }
    h.ears = (g.sounds || []).map((o) => ({ ...o, g: o.g ?? .2, r: o.r ?? 5 })); w.sound?.basins.push(...h.ears.filter((o) => o.kind === 'fountain' || o.kind === 'water')); this.spots = (g.spots || []).map((o) => [`${s.id}:${o.id}`, ...o.p, o.r || 9, o.name, o.text]);
    if (w.plants) w.plants.skip = h.in; const G0 = w.land.green; h.G0 = G0; w.land.green = (x, z) => (h.in(x, z) ? g.green?.(x, z) || 0 : G0(x, z)); LOD.rev++; w.fresh = true; g.night?.(U.uNight.value);
    // whoever is already there is set on the new ground
    const c = P?.c; if (c && h.in(c.p.x, c.p.z)) { const y = S.top(c.p.x, c.p.z, Math.max(c.p.y, S.base(c.p.x, c.p.z)) + .6); if (Math.abs(y - c.p.y) > .05) { c.p.y = y; c.ground = true; c.vy = 0; } } const q = P?.s; if (q?.state === 'stand' && h.in(q.base.x, q.base.z)) { const y = q.base.y - P.stork.footOffset; if (Math.abs(S.top(q.base.x, q.base.z, y + .3) - y) > .2) { q.state = 'fly'; q.v = 7; q.up = 1; q.path = null; } }
  }
  shut() {
    const w = this.w, h = this.here; if (!h) return; this.here = null; const { g } = h; w.scene.remove(g); w.tick = w.tick.filter((o) => o !== g); for (const o of h.far) o.visible = true; for (const [o, m, , d] of h.twins) { o.material = m; if (d) o.customDepthMaterial = undefined; } U.uCutAt.value.set(0, 0, 0, 0); U.uCut.value = null; h.cut.dispose(); w.land.heightAt = h.H0; w.land.green = h.G0; h.airy(); h.back(); w.solid.fence = w.solid.cut = null;
    if (h.lamps) { U.uLamps.value.dispose(); U.uLamps.value = h.lamps[0]; U.uLampAt.value.copy(h.lamps[1]); U.uLampY.value.copy(h.lamps[2]); } if (w.sound) w.sound.basins = w.sound.basins.filter((o) => !h.ears.includes(o)); this.spots = []; if (w.plants) w.plants.skip = null; LOD.rev++; w.fresh = true;
    const seen = new Set(), drop = (o) => { if (o && !seen.has(o) && !o.userData?.shared) { seen.add(o); o.dispose?.(); } }, own = new Set(Object.values(U).map((u) => u.value)); g.traverse((o) => { drop(o.geometry); if (o.isInstancedMesh) drop(o); for (const m of [].concat(o.material || [], o.customDepthMaterial || [])) { if (seen.has(m) || m.userData.shared) continue; for (const v of [...Object.values(m), ...Object.values(m.uniforms || {}).map((u) => u?.value), ...Object.values(m.userData.from?.[3] || {}).map((u) => u?.value)]) if (v?.isTexture && !own.has(v) && !v.userData.shared) drop(v); w.csm.shaders.delete(m); drop(m); } }); g.dispose?.();
  }
  // the cat is carried there: built first, then set down at the way in
  async visit(id) { const h = await this.open(id), P = this.w.player, a = h.g.spots?.[0]; if (!a) return; P.put(...a.p, a.yaw || 0, a.up); }
}
export { inRing };

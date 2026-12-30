import * as THREE from 'three'; import { M } from './palace.js';
// What tiles, brass and polished floors give back. Two pictures: the room we stand in, taken once from its middle into a small cube and read at the true distance of its walls, and the view from below a level floor, taken every picture.
const V = new THREE.Vector3(), Q = new THREE.Vector4(), PL = new THREE.Plane(), CP = new THREE.Vector4(), BLANK = new THREE.WebGLCubeRenderTarget(1), NONE = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); NONE.needsUpdate = true;
export class Mirrors {
  constructor(W, rooms, { low }) {
    this.W = W; this.rooms = rooms.map((r) => ({ ...r, lo: new THREE.Vector3(r.x0, r.y ?? 0, r.z0), hi: new THREE.Vector3(r.x1, r.h, r.z1) })); this.low = low; const o = { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter };
    this.cubes = [0, 1].map(() => new THREE.WebGLCubeRenderTarget(low ? 64 : 128, o)); this.cc = new THREE.CubeCamera(.08, 400, this.cubes[0]); this.cc.coordinateSystem = W.r.coordinateSystem; this.cc.updateCoordinateSystem(); this.now = null; this.step = -1; this.k = 0; this.cam = new THREE.PerspectiveCamera();
    this.flat = low ? null : new THREE.WebGLRenderTarget(4, 4, o); M.uCube.value = BLANK.texture; M.uMir.value = NONE; this.stale = false;
  }
  room(p) { let b = null; for (const r of this.rooms) if (p.x > r.x0 - .35 && p.x < r.x1 + .35 && p.z > r.z0 - .35 && p.z < r.z1 + .35 && p.y < r.h + .1 && p.y > (r.y ?? 0) - .3) if (!b || (r.x1 - r.x0) * (r.z1 - r.z0) < (b.x1 - b.x0) * (b.z1 - b.z0)) b = r; return b; }
  // nothing may be read from a picture while it is being painted
  paint(hide, f) { const { r } = this.W, was = [M.uCube.value, M.uMir.value, M.uCubeK.value, M.uMirK.value, M.uIn.value], lo = M.uLo.value.clone(), hi = M.uHi.value.clone(), au = r.shadowMap.autoUpdate, t = r.getRenderTarget(), seen = hide.filter((o) => o?.visible); for (const o of seen) o.visible = false; M.uMir.value = NONE; M.uMirK.value = 0; r.shadowMap.autoUpdate = false; try { f(r, was); } finally { r.setRenderTarget(t); r.shadowMap.autoUpdate = au; [M.uCube.value, M.uMir.value, M.uCubeK.value, M.uMirK.value, M.uIn.value] = was; M.uLo.value.copy(lo); M.uHi.value.copy(hi); for (const o of seen) o.visible = true; } }
  face(i) { const w = this.W, T = this.cubes[1 - (this.at || 0)]; T.texture.generateMipmaps = i === 5; this.paint([w.stork.group, w.cat.group, w.mark_], (r) => { M.uCube.value = BLANK.texture; M.uCubeK.value = 0; M.uIn.value = 1; M.uLo.value.copy(this.want.lo); M.uHi.value.copy(this.want.hi); r.setRenderTarget(T, i); r.render(w.scene, this.cc.children[i]); }); }
  // once a picture, after the camera has moved and before it is drawn
  update(dt, whole) {
    const w = this.W, C = w.cam, R = this.room(C.position); if (R !== this.want) { this.want = R; this.step = R ? 0 : -1; this.old = this.now; } else if (this.stale && this.step < 0 && R) { this.step = 0; } this.stale = false;
    if (this.step === 0 && R) { this.cc.position.set((R.x0 + R.x1) / 2, (R.y ?? 0) + Math.min(1.7, (R.h - (R.y ?? 0)) * .45), (R.z0 + R.z1) / 2); this.cc.updateMatrixWorld(true); }
    if (this.step >= 0 && R) do { this.face(this.step++); if (this.step === 6) { this.step = -1; this.at = 1 - (this.at || 0); this.now = R; if (R !== this.old) this.k = 0; M.uCube.value = this.cubes[this.at].texture; M.uCubeAt.value.copy(this.cc.position); M.uLo.value.copy(R.lo); M.uHi.value.copy(R.hi); } } while (whole && this.step >= 0);
    this.k = whole ? 1 : Math.min(1, this.k + dt * 3); M.uCubeK.value = R && this.now === R ? this.k : 0; this.level(C);
  }
  level(C) {
    if (!this.flat || this.W.slow || (this.y0 = this.plane(C.position)) === null) { M.uMirK.value = 0; return; } const w = this.W, m = this.cam, B = w.post.main, T = this.flat, W = Math.max(4, B.width >> 1), H = Math.max(4, B.height >> 1); if (T.width !== W || T.height !== H) T.setSize(W, H);
    // the eye, turned over at the floor; the near plane is laid a little under it, always above the turned eye, so that nothing below is seen
    const y0 = this.y0; m.position.set(C.position.x, 2 * y0 - C.position.y, C.position.z); V.set(0, 0, -1).applyQuaternion(C.quaternion); const tx = C.position.x + V.x, ty = 2 * y0 - C.position.y - V.y, tz = C.position.z + V.z; m.up.set(0, 1, 0).applyQuaternion(C.quaternion); m.up.y *= -1; m.up.multiplyScalar(-1); m.lookAt(tx, ty, tz); m.near = C.near; m.far = C.far; m.fov = C.fov; m.updateMatrixWorld(); m.projectionMatrix.copy(C.projectionMatrix); m.projectionMatrixInverse.copy(C.projectionMatrixInverse);
    M.uMirM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse); PL.set(V.set(0, 1, 0), Math.min(.55, (C.position.y - y0) * .55) - y0).applyMatrix4(m.matrixWorldInverse); CP.set(PL.normal.x, PL.normal.y, PL.normal.z, PL.constant); const e = m.projectionMatrix.elements; Q.set((Math.sign(CP.x) + e[8]) / e[0], (Math.sign(CP.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); CP.multiplyScalar(2 / CP.dot(Q)); e[2] = CP.x; e[6] = CP.y; e[10] = CP.z + 1 - .003; e[14] = CP.w;
    const K = w.palace?.skirt; if (K) K.visible = true; this.paint([w.mark_, w.far, this.sheet], (r) => { r.setRenderTarget(T); r.render(w.scene, m); }); if (K) K.visible = false; M.uMir.value = T.texture; M.uMirY.value = y0; M.uMirK.value = 1;
  }
  // the level of the floor or the water that shows what is above it, for an eye at p; null where there is none
  plane(p) { return p.y > .06 && p.y < 7 && p.x > -112 && p.x < 34 && p.z > -56 && p.z < 25 ? 0 : null; }
}

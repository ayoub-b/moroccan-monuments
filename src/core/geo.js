import * as THREE from 'three';
// Seeded random numbers, value noise and a small mesh builder. Every vertex carries: position, normal, uv (metres on its own surface), ao, seed.
export const rand = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const hash = (x, y = 0, z = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 - 94); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k), h = (a, b, c) => hash(i + a, j + b, k + c);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w) * 2 - 1;
}
export const fbm = (x, y, z, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s; };

export class Mesher {
  constructor() { this.p = []; this.n = []; this.t = []; this.a = []; this.i = []; this.m = null; this.seed = 0; this.nm = new THREE.Matrix3(); this.v3 = new THREE.Vector3(); }
  at(m) { this.m = m; if (m) this.nm.getNormalMatrix(m); return this; }
  v(x, y, z, nx, ny, nz, u, v, ao = 1) {
    const q = this.v3;
    if (this.m) { q.set(x, y, z).applyMatrix4(this.m); x = q.x; y = q.y; z = q.z; q.set(nx, ny, nz).applyMatrix3(this.nm).normalize(); nx = q.x; ny = q.y; nz = q.z; }
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.t.push(u, v); this.a.push(ao, this.seed); return this.p.length / 3 - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  // a, b, c, d counter-clockwise seen from outside
  quad(a, b, c, d, uv, ao) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (Math.hypot(nx, ny, nz) < 1e-10) { const p = c[0] - a[0], q = c[1] - a[1], r = c[2] - a[2], s = d[0] - b[0], t = d[1] - b[1], w = d[2] - b[2]; nx = q * w - r * t; ny = r * s - p * w; nz = p * t - q * s; } const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const w = Math.hypot(ux, uy, uz), h = Math.hypot(vx, vy, vz), t = uv || [0, 0, w, 0, w, h, 0, h], o = ao || [1, 1, 1, 1];
    const i = this.v(...a, nx, ny, nz, t[0], t[1], o[0]); this.v(...b, nx, ny, nz, t[2], t[3], o[1]); this.v(...c, nx, ny, nz, t[4], t[5], o[2]); this.v(...d, nx, ny, nz, t[6], t[7], o[3]); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  box(x0, y0, z0, x1, y1, z1, skip = '') {
    const q = (s, a, b, c, d, u0, v0, u1, v1, lo = 1) => skip.includes(s) || this.quad(a, b, c, d, [u0, v0, u1, v0, u1, v1, u0, v1], [lo, lo, 1, 1]);
    q('s', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], x0, y0, x1, y1); q('n', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], -x1, y0, -x0, y1);
    q('e', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], -z1, y0, -z0, y1); q('w', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], z0, y0, z1, y1);
    q('t', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], x0, -z1, x1, -z0); q('b', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], x0, z0, x1, z1);
  }
  // profile [[r, y, ao?], ...] from bottom to top, turned round the y axis
  lathe(pr, seg = 24, { wob = null, close = false, smooth = true, a0 = 0, a1 = Math.PI * 2 } = {}) {
    const nr = pr.map((_, i) => { const a = pr[Math.max(0, i - 1)], b = pr[Math.min(pr.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
    const rows = []; for (let j = 0; j < pr.length; j++) { const row = []; for (let i = 0; i <= seg; i++) { const t = a0 + (a1 - a0) * i / seg, c = Math.cos(t), s = Math.sin(t), w = wob ? 1 + wob(t, pr[j][1]) : 1, r = pr[j][0] * w, dw = wob ? (wob(t + .004, pr[j][1]) - wob(t - .004, pr[j][1])) / .008 / w : 0; row.push(this.v(c * r, pr[j][1], -s * r, (c + dw * s) * nr[j][0], nr[j][1], (dw * c - s) * nr[j][0], t * pr[0][0], pr[j][1], pr[j][2] ?? 1)); } rows.push(row); }
    for (let j = 1; j < pr.length; j++) for (let i = 0; i < seg; i++) { const a = rows[j - 1][i], b = rows[j - 1][i + 1], c = rows[j][i + 1], d = rows[j][i]; this.i.push(a, b, c, a, c, d); }
  }
  // flat polygon with holes, facing +z before the transform; rings are flat [x, y, x, y, ...]
  poly(rings, z, ao = 1) {
    const f = (r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], r[i + 1])); return o; }, o = f(rings[0]), h = rings.slice(1).map(f); if (THREE.ShapeUtils.isClockWise(o)) o.reverse(); for (const q of h) if (!THREE.ShapeUtils.isClockWise(q)) q.reverse();
    const all = [o, ...h].flat(), b = this.p.length / 3, aof = typeof ao === 'function' ? ao : () => ao; for (const q of all) this.v(q.x, q.y, z, 0, 0, 1, q.x, q.y, aof(q.x, q.y)); for (const t of THREE.ShapeUtils.triangulateShape(o, h)) this.i.push(b + t[0], b + t[1], b + t[2]);
  }
  // sides of a cut: the ring seen from the front, going from z0 (front) down to z1; smooth across small angles
  rim(ring, z0, z1, hole = true, ao0 = 1, ao1 = 1) {
    const n = ring.length / 2; let ar = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += ring[i * 2] * ring[j * 2 + 1] - ring[j * 2] * ring[i * 2 + 1]; } const ccw = ar > 0, dir = ccw === hole ? 1 : -1; let u = 0; const N = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = ring[j * 2] - ring[i * 2], dy = ring[j * 2 + 1] - ring[i * 2 + 1], l = Math.hypot(dx, dy) || 1; N.push([-dy / l * dir, dx / l * dir, l]); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = N[(i + n - 1) % n], b = N[i], c = N[j], na = a[0] * b[0] + a[1] * b[1] > .75 ? [a[0] + b[0], a[1] + b[1]] : b, nc = c[0] * b[0] + c[1] * b[1] > .75 ? [c[0] + b[0], c[1] + b[1]] : b;
      const nn = (q) => { const l = Math.hypot(q[0], q[1]); return [q[0] / l, q[1] / l, 0]; }, x0 = ring[i * 2], y0 = ring[i * 2 + 1], x1 = ring[j * 2], y1 = ring[j * 2 + 1], n0 = nn(na), n1 = nn(nc), k = Math.abs(b[1]) > .7 ? 0 : 1;
      const A = this.v(x0, y0, z0, ...n0, k ? x0 + z0 * 0 : x0, k ? y0 : y0, ao0), B = this.v(x1, y1, z0, ...n1, x1, y1, ao0), C = this.v(x1, y1, z1, ...n1, x1 + (k ? z1 - z0 : 0), y1 + (k ? 0 : z1 - z0), ao1), D = this.v(x0, y0, z1, ...n0, x0 + (k ? z1 - z0 : 0), y0 + (k ? 0 : z1 - z0), ao1); u += b[2];
      if (dir > 0) this.i.push(A, B, C, A, C, D); else this.i.push(A, C, B, A, D, C); }
  }
  // the lists are handed over once and then let go: kept, they are most of what a phone runs out of. Whatever still adds to them afterwards fails loudly.
  geometry() {
    if (this.g) return this.g; const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('aSurf', new THREE.Float32BufferAttribute(this.a, 2));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); this.p = this.n = this.t = this.a = this.i = DONE; return g;
  }
}
const DONE = Object.freeze([]);
// Once a shape is on the graphics chip its copy here is of no use, unless something moves its points. Shapes first drawn later let go of theirs then.
export function release(root) {
  const drop = function () { this.array = new this.array.constructor(0); }; root.traverse((o) => { const g = o.geometry; if (!g || g.userData.keep) return; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); for (const a of [g.index, ...Object.values(g.attributes)]) if (a && a.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage) a.onUpload(drop); });
}

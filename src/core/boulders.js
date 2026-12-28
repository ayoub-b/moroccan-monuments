// Boulders as they are drawn: convex blocks, each a set of flat faces. The cat walks over the low ones, jumps onto the others and is kept out of all of them.
// Faces come from the shape (unit normals and distances); a block is that shape turned, stretched and set down by a matrix. Its faces in the world are worked out when somebody first comes near.
const CELL = 4, key = (i, j) => (i + 3072) * 8192 + j + 3072, NONE = [];
export class Boulders {
  constructor() { this.map = new Map(); this.n = 0; }
  // P: [[nx, ny, nz, d], ...] of the shape, reach: its farthest corner, A: sixteen numbers for each block
  add(P, reach, A) {
    for (let i = 0; i + 15 < A.length; i += 16) {
      const e = Array.from(A.slice(i, i + 16)), l = (k) => Math.hypot(e[k], e[k + 1], e[k + 2]), R = reach * Math.max(l(0), l(4), l(8)), b = { P, e, x: e[12], y: e[13], z: e[14], R, F: null, cut: new Map() }; this.n++;
      for (let u = Math.floor((b.x - R - .4) / CELL); u <= Math.floor((b.x + R + .4) / CELL); u++) for (let v = Math.floor((b.z - R - .4) / CELL); v <= Math.floor((b.z + R + .4) / CELL); v++) { const k = key(u, v); let L = this.map.get(k); if (!L) this.map.set(k, L = []); L.push(b); }
    }
  }
  near(x, z) { return this.map.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || NONE; }
  // outward faces in the world, distances from the middle of the block
  faces(b) {
    if (b.F) return b.F; const e = b.e, s = [0, 4, 8].map((k) => e[k] ** 2 + e[k + 1] ** 2 + e[k + 2] ** 2);
    return (b.F = b.P.map(([x, y, z, d]) => { const a = x / s[0], c = y / s[1], g = z / s[2], X = e[0] * a + e[4] * c + e[8] * g, Y = e[1] * a + e[5] * c + e[9] * g, Z = e[2] * a + e[6] * c + e[10] * g, l = Math.hypot(X, Y, Z); return [X / l, Y / l, Z / l, d / l]; }));
  }
  // height of the top of a block over a point; -99 beside it
  over(b, x, z) { x -= b.x; z -= b.z; if (x * x + z * z > b.R * b.R) return -99; let lo = -1e9, hi = 1e9; for (const [a, c, g, d] of this.faces(b)) { const r = d - a * x - g * z; if (c > 1e-6) hi = Math.min(hi, r / c); else if (c < -1e-6) lo = Math.max(lo, r / c); else if (r < 0) return -99; } return hi > lo ? b.y + hi : -99; }
  top(x, z, max) { let h = -99; for (const b of this.near(x, z)) { const y = this.over(b, x, z); if (y <= max && y > h) h = y; } return h; }
  inside(x, y, z, r = 0) { for (const b of this.near(x, z)) { const X = x - b.x, Y = y - b.y, Z = z - b.z, m = b.R + r; if (X * X + Y * Y + Z * Z < m * m && this.faces(b).every(([a, c, g, d]) => a * X + c * Y + g * Z < d + r)) return true; } return false; }
  // the outline of a block cut level at a height (to the nearest five centimetres)
  slice(b, y) {
    const k = Math.round((y - b.y) * 20); let P = b.cut.get(k); if (P !== undefined) return P; const h = k / 20, R = b.R * 1.01; P = [[-R, -R], [R, -R], [R, R], [-R, R]];
    for (const [a, c, g, d] of this.faces(b)) { const o = [], r = d - c * h; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = a * p[0] + g * p[1] - r, v = a * q[0] + g * q[1] - r; if (u <= 0) o.push(p); if (u * v < 0) { const t = u / (u - v); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } P = o; if (P.length < 3) { P = null; break; } }
    if (P) P = P.map(([u, v]) => [u + b.x, v + b.z]); b.cut.set(k, P); return P;
  }
  // the last word after a step: whoever still has the body (.16 above the feet p) or the head (f ahead of it, .22 up) in a block is set on top of it when it is low, and beside it when not
  free(p, fx, fz, f, edge) {
    const h = this.top(p.x, p.z, p.y + .32); if (h > p.y + .16) p.y = h - .16;
    for (let k = 0; k < 3; k++) { let hit = false; for (const [q, up, in_] of [[0, .16, .01], [f, .22, .05]]) { const x = p.x + fx * q, z = p.z + fz * q, y = p.y + up; for (const b of this.near(x, z)) { const X = x - b.x, Y = y - b.y, Z = z - b.z; if (X * X + Y * Y + Z * Z > b.R * b.R || !this.faces(b).every(([a, c, g, d]) => a * X + c * Y + g * Z < d - in_)) continue; const P = this.slice(b, y); if (!P) continue; const [d, nx, nz] = edge(P, x, z); if (d < -in_) { p.x += nx * Math.min(.25, -d - in_ + .005); p.z += nz * Math.min(.25, -d - in_ + .005); hit = true; break; } } } if (!hit) return; }
  }
  // push a disc of radius r out of whatever of a block lies between lo and hi.
  slide(p, r, lo, hi, edge) { let hit = false; for (const b of this.near(p.x, p.z)) { const m = b.R + r; if (lo > b.y + b.R || hi < b.y - b.R || (p.x - b.x) ** 2 + (p.z - b.z) ** 2 > m * m) continue; const h = Math.min(hi, Math.max(lo, b.y)); { const P = this.slice(b, h); if (!P) continue; const [d, nx, nz] = edge(P, p.x, p.z); if (d < r) { p.x += nx * (r - d); p.z += nz * (r - d); hit = true; } } } return hit; }
}

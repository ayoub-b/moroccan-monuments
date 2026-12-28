// What stops a bird in the air and is not in solid.js: the crowns of the trees, everything that is drawn but has no outline of its own there (boats and their masts, balconies, lamps, the steel of the bridges), and whatever moves.
// Drawn things come from public/data/air_*.json, blocks of one metre baked from the scene itself by sources/tools/tests/through.mjs; the same test fails when something drawn is open.
// Crowns: middle, half height and radius, in units of the model of each kind (plants.js); ox: how far a leaning palm carries its crown to the side
const CROWN = { date: [6.9, 3.4, 3.0], date2: [3.6, 3.2, 2.95], fan: [13.2, 1.0, 1.2], broad: [.74, .20, .44], broad2: [.66, .18, .50], ball: [.75, .20, .25], cyp: [.5, .46, .11], leanA: [6.2, 3.3, 3.0, 1.55], leanB: [3.0, 2.6, 2.45, 1.07], nor: [.42, .48, .23], olive: [.70, .18, .50], orange: [.75, .20, .26] };
const C = 8, key = (i, j) => (i + 4096) * 8192 + j + 4096, NONE = [];
export const crownOf = (k, x, y, z, w, h, r) => { const c = CROWN[k]; return { x: x + Math.cos(r) * (c[3] || 0) * w, z: z - Math.sin(r) * (c[3] || 0) * w, y: y + c[0] * h, ry: c[1] * h, r: c[2] * w, x0: x, z0: z, y0: y, h1: h, lean: !!c[3], s: Math.min(.3, .04 * c[0] * h) }; };
// blocks: number of the column (row by row) times 256 plus height above Y0; runs upwards, as steps from run to run in bytes of seven bits
export const Y0 = -40;
export function pack(box, cells) {
  const [x0, z0, nx] = box, K = [...new Set(cells.map(([x, y, z]) => ((Math.floor(z) - z0) * nx + Math.floor(x) - x0) * 256 + Math.floor(y) - Y0))].sort((a, b) => a - b), out = [], put = (v) => { while (v > 127) { out.push(v & 127 | 128); v = Math.floor(v / 128); } out.push(v); }; let at = 0;
  for (let i = 0; i < K.length;) { let n = 1; while (i + n < K.length && K[i + n] === K[i] + n && n < 250) n++; put(K[i] - at); put(n); at = K[i] + n; i += n; } let s = ''; for (const v of out) s += String.fromCharCode(v); return { box, n: K.length, d: btoa(s) };
}
class Blocks {
  constructor({ box, d }) { this.box = box; const s = atob(d), a = [], n = []; let i = 0, at = 0; const get = () => { let v = 0, m = 1, b; do { b = s.charCodeAt(i++); v += (b & 127) * m; m *= 128; } while (b > 127); return v; }; while (i < s.length) { at += get(); a.push(at); const k = get(); n.push(k); at += k; } this.a = Float64Array.from(a); this.n = Uint8Array.from(n); }
  has(x, y, z) { const [x0, z0, nx, nz] = this.box, i = Math.floor(x) - x0, j = Math.floor(z) - z0, h = Math.floor(y) - Y0; if (i < 0 || j < 0 || i >= nx || j >= nz || h < 0 || h > 255) return false; const k = (j * nx + i) * 256 + h, A = this.a; let lo = 0, hi = A.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (A[m] > k) hi = m - 1; else lo = m + 1; } return hi >= 0 && k < A[hi] + this.n[hi]; }
}
export class Air {
  constructor() { this.map = new Map(); this.sets = []; this.moving = []; }
  // trees = [crownOf(…), …]; the function returned takes them out again
  trees(L) { const came = []; for (const o of L) { const R = Math.max(o.r, .5) + 1, X = [Math.min(o.x, o.x0) - R, Math.max(o.x, o.x0) + R], Z = [Math.min(o.z, o.z0) - R, Math.max(o.z, o.z0) + R]; for (let i = Math.floor(X[0] / C); i <= Math.floor(X[1] / C); i++) for (let j = Math.floor(Z[0] / C); j <= Math.floor(Z[1] / C); j++) { const k = key(i, j); let a = this.map.get(k); if (!a) this.map.set(k, a = []); a.push(o); came.push([a, o]); } } return () => { for (const [a, o] of came) { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); } }; }
  // blocks baked for a place; within: a place of its own hides what the city has there
  add(data, own) { const b = new Blocks(data); b.own = own; this.sets.push(b); return () => { this.sets = this.sets.filter((o) => o !== b); }; }
  crown(x, y, z, m = 0) { for (const o of this.map.get(key(Math.floor(x / C), Math.floor(z / C))) || NONE) { if (o.own !== this.here && this.cut?.(o.x0, o.z0)) continue; const dx = x - o.x, dz = z - o.z, dy = y - o.y, r = o.r + m, h = o.ry + m; if ((dx * dx + dz * dz) / (r * r) + dy * dy / (h * h) < 1) return o; if (y > o.y0 && y < o.y && !o.lean && (x - o.x0) ** 2 + (z - o.z0) ** 2 < (o.s + m * .5) ** 2) return o; } return null; }
  block(x, y, z) { for (const b of this.sets) if (b.has(x, y, z) && !(b.own !== this.here && this.cut?.(x, z))) return true; return false; }
  // things under way: { x, y, z, ux, uz, form: [[from, to, half width, foot, top], …] }, lying along (ux, uz)
  tick(p) { const L = this.now = []; for (const f of this.moving) for (const o of f(p)) if (Math.abs(o.x - p.x) < 30 && Math.abs(o.z - p.z) < 30) L.push(o); }
  mover(x, y, z, m = 0) { for (const o of this.now || NONE) { const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > 100 || y < o.y - 1 || y > o.y + 7) continue; const a = dx * o.ux + dz * o.uz, b = Math.abs(dz * o.ux - dx * o.uz), h = y - o.y; for (const [p, q, w, lo, hi] of o.form) if (a > p - m && a < q + m && b < w + m && h > lo - m && h < hi + m) return o; } return null; }
  hit(x, y, z, m = .35) { return this.block(x, y, z) || !!this.crown(x, y, z, m) || !!this.mover(x, y, z, m); }
}

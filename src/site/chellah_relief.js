import { lerp, clamp, sm, PI, TAU } from './chellah_kit.js';
// Carving that stands out from its wall: straps that cross each other round the arches of the gate (0483, 0490, 0492), shells, frames.
// Where a ring runs: d0 and d1 are its inner and outer edge outside the opening, at the foot and at the crown (it swells upwards); n lobes on each half
export const RING1 = { foot: [.44, .76], crown: [.50, .98], n: 9, w: .066 }, RING2 = { foot: [.80, 1.10], crown: [1.03, 1.44], n: 9, w: .082 }, RINGB = { foot: [.56, .98], crown: [.60, 1.12], n: 13, w: .070 };
export const ringPt = (q, d, t) => { const f0 = -Math.acos((q.aj + q.e) / (q.a + q.e)), f1 = Math.acos(q.e / (q.a + q.e + d)), f = lerp(f0, f1, t); return [-q.e + (q.a + q.e + d) * Math.cos(f), q.yc + (q.a + q.e + d) * Math.sin(f), f]; };
export const edges = (R, t) => { const u = t * t; return [lerp(R.foot[0], R.crown[0], u), lerp(R.foot[1], R.crown[1], u)]; };
// share of the ring's width at which a strand runs: lobes that swell outwards, the same turned inside out, and a stair that climbs and falls
const lobe = (x) => Math.pow(Math.abs(Math.sin(x * PI)), .55), tre = (x) => { const s = Math.abs(Math.sin(x * PI)); return clamp(.62 * Math.pow(s, .5) + .38 * Math.pow(Math.abs(Math.sin(x * PI * 3)), .7) * sm(s, .2, .8) + .16 * sm(s, .8, 1)); }, stair = (x) => { const s = 1 - Math.abs(Math.sin(x * PI)), q = s * 3; return clamp((Math.floor(q) + sm(q % 1, .30, .70)) / 3); };
const WAYS = { lobe, eye: (x) => 1 - lobe(x), tre, stair };
// a strap along points [x, y, z]: sides that slope a little and a top face
export function strap(M, P, w, h, foot = .0, close = false) {
  const n = P.length, N = P.map((p, i) => { const a = P[close ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[close ? (i + 1) % n : Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; }), at = (i, s, k) => { const p = P[i], u = N[i], o = s * w * (k ? .36 : .5); return [p[0] + u[0] * o, p[1] + u[1] * o, k ? (p[2] || 0) + h : foot]; };
  let v = 0; for (let i = 0; i < (close ? n : n - 1); i++) { const j = (i + 1) % n, l = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]), T = [v, 0, v + l, 0, v + l, w, v, w]; v += l; M.quad(at(i, -1, 1), at(j, -1, 1), at(j, 1, 1), at(i, 1, 1), T, [1, 1, 1, 1]); M.quad(at(i, -1, 0), at(j, -1, 0), at(j, -1, 1), at(i, -1, 1), T, [.35, .35, .9, .9]); M.quad(at(j, 1, 0), at(i, 1, 0), at(i, 1, 1), at(j, 1, 1), T, [.35, .35, .9, .9]); }
}
// one ring: two strands that run over and under each other, mirrored in the middle
export function* ring(b, q, R, z, h, ways, { step = 9, t0 = 0, top = 1 } = {}) {
  const M = b.M, m = R.n * step; for (const [k, name] of ways.entries()) { const f = WAYS[name]; for (const s of [1, -1]) { const P = []; for (let i = Math.ceil(t0 * m); i <= m * top; i++) { const t = i / m, [d0, d1] = edges(R, t), v = f(t * (R.n + .5)), [x, y] = ringPt(q, lerp(d0 + R.w * .5, d1 - R.w * .5, v), t); P.push([s * x, y, z + (k ? -1 : 1) * .010 * Math.cos(t * (R.n + .5) * TAU)]); } if (s < 0) P.reverse(); strap(M, P, R.w, h, z - .012); yield; } }
}
// the loop above the crown, a knot of four lobes, and the stem on which it stands
export function knotAt(b, x, y, r, z, h, w) { const M = b.M, P = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * TAU, k = r * (.74 + .26 * Math.cos(a * 4)); return [x + Math.sin(-a) * k, y + Math.cos(a) * k * 1.18, z]; }); strap(M, P, w, h, z - .012, true); strap(M, [[x, y - r * 1.1, z], [x, y - r * 1.75, z]], w * 1.5, h, z - .012); }
// a shell: nine ribs that spread from two small scrolls
export function shellAt(b, x, y, r, z, d = .05) { const M = b.M; for (let i = -4; i <= 4; i++) { const a = i * .34, c = Math.cos(a), s = Math.sin(a), l = r * (1.62 - .055 * Math.abs(i) * 1.4), y0 = y - r * .66, w = l * .175, p = (u, v, e) => [x + s * u + c * v, y0 + c * u - s * v, z + e], A = p(l * .16, 0, d * .35), B = p(l * .72, w, d * .30), C = p(l, 0, d * .62), D = p(l * .72, -w, d * .30), E = p(l * .68, 0, d); M.quad(A, E, C, D, null, [.5, 1, 1, .7]); M.quad(B, C, E, A, null, [.7, 1, 1, .5]); }
  for (const s of [-1, 1]) strap(M, Array.from({ length: 15 }, (_, i) => { const a = i / 14 * 7.6, k = r * .27 * (1 - .74 * i / 14); return [x + s * (r * .34 + Math.cos(a) * k * -1), y - r * .62 + Math.sin(a) * k, z]; }), r * .13, d * .7, z - .004); }
// a frame round a field whose corners step in twice, as on the outer portal
export function stepped(b, X, y0, Y, w, z, h) { const M = b.M, s = .13; for (const g of [1, -1]) { const P = [[X, y0], [X, Y - s * 2], [X - s, Y - s * 2], [X - s, Y - s], [X - s * 2, Y - s], [X - s * 2, Y], [0, Y]].map(([x, y]) => [g * x, y, z]); if (g < 0) P.reverse(); for (let i = 0; i < P.length - 1; i++) { const a = P[i], c = P[i + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]), e = w * .5 / l, q = [[lerp(a[0], c[0], -e), lerp(a[1], c[1], -e), z], [lerp(a[0], c[0], 1 + e), lerp(a[1], c[1], 1 + e), z]]; strap(M, q, w, h + .0008 * i, z - .004); } } }

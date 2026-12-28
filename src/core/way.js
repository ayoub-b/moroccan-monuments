// The way on foot from the cat to the sights of a place, over the ground that Solid.reach has found: nodes a step apart, joined where a cat can go from one to the other.
// Each sight has a field: how many steps it is away from every node. The fields are made once, a little at a time; to go there is then to step down from node to node.
export class Way {
  // P: [x, y, z, …] and P.edge: pairs of node numbers; q: the step in metres
  constructor(P, q = 1.5) {
    const n = P.length / 3, E = P.edge || []; this.P = Float32Array.from(P); this.q = q; this.n = n; this.fields = new Map(); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < n; i++) { const x = Math.round(P[i * 3] / q), z = Math.round(P[i * 3 + 2] / q); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); }
    this.a = a; this.c = c; this.w = n ? b - a + 1 : 0; this.h = n ? d - c + 1 : 0; if (this.w * this.h > 4e6) throw new Error('far out'); this.head = new Int32Array(this.w * this.h).fill(-1); this.more = new Int32Array(n); for (let i = 0; i < n; i++) { const k = (Math.round(P[i * 3 + 2] / q) - c) * this.w + Math.round(P[i * 3] / q) - a; this.more[i] = this.head[k]; this.head[k] = i; }
    const at = this.at = new Int32Array(n + 1); for (const e of E) at[e + 1]++; for (let i = 0; i < n; i++) at[i + 1] += at[i]; const fill = at.slice(), to = this.to = new Int32Array(E.length); for (let i = 0; i < E.length; i += 2) { to[fill[E[i]]++] = E[i + 1]; to[fill[E[i + 1]]++] = E[i]; } P.edge = null;
  }
  // the node nearest to a point, at its own level; -1 when there is none within r steps
  node(x, y, z, r = 2) { const I = Math.round(x / this.q) - this.a, J = Math.round(z / this.q) - this.c; let b = -1, bs = 1e9; for (let i = Math.max(0, I - r); i <= Math.min(this.w - 1, I + r); i++) for (let j = Math.max(0, J - r); j <= Math.min(this.h - 1, J + r); j++) for (let k = this.head[j * this.w + i]; k >= 0; k = this.more[k]) { const e = Math.abs(this.P[k * 3 + 1] - y), s = Math.hypot(this.P[k * 3] - x, this.P[k * 3 + 2] - z) + e * 2.5; if (e < 2.2 && s < bs) { bs = s; b = k; } } return b; }
  // the field of a sight; a generator (steps.js)
  *field(id, x, y, z) { const s = this.node(x, y, z, 3), { n, at, to } = this; if (s < 0) return; const d = new Uint16Array(n).fill(65535), line = new Int32Array(n); d[s] = 0; line[0] = s; for (let a = 0, b = 1; a < b; a++) { const i = line[a], e = d[i] + 1; for (let k = at[i]; k < at[i + 1]; k++) { const j = to[k]; if (d[j] === 65535) { d[j] = e; line[b++] = j; } } if (a % 400 === 399) yield; } this.fields.set(id, { d, x, y, z }); }
  *all(spots) { for (const p of spots) { yield* this.field(p[0], p[1], p[2], p[3]); yield; } }
  // from node s to a sight: { m: metres on foot, x, y, z: a point about `ahead` metres along the way, straight: nothing to go round }; null when it cannot be walked to
  lead(id, s, ahead = 9) {
    const F = this.fields.get(id); if (!F || s < 0 || F.d[s] === 65535) return null; const { P, at, to } = this, d = F.d, D = (a, b) => Math.hypot(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]); let m = 0, a = s, k = s, w = -1, was = -1;
    for (let c = 1; d[k] > 0; c++) { let b = -1, alt = -1; for (let e = at[k]; e < at[k + 1]; e++) if (d[to[e]] === d[k] - 1) { if (b < 0) b = to[e]; else alt = to[e]; } if (alt >= 0 && was >= 0 && Math.abs(P[b * 3] - P[k * 3] - (P[k * 3] - P[was * 3])) + Math.abs(P[b * 3 + 2] - P[k * 3 + 2] - (P[k * 3 + 2] - P[was * 3 + 2])) < .1) b = alt; /* take turns: a slanting way is not two long sides */ was = k; k = b; if (c % 5 === 0 || d[k] === 0) { m += D(a, k); a = k; if (w < 0 && m >= ahead) w = k; } }
    const e = Math.hypot(F.x - P[s * 3], F.z - P[s * 3 + 2]), i = w < 0 ? k : w; return { m, straight: w < 0 || m < e * 1.12 + 2, x: P[i * 3], y: P[i * 3 + 1], z: P[i * 3 + 2] };
  }
}
// Narrow doors and steps that have to be jumped fall between the nodes. Lines over them come from public/data/way_<place>.json (steps in centimetres), found by sources/tools/tests/way.mjs; they are joined to every node they pass.
export function mend(P, lines, q = 1.5) {
  if (!lines?.length || !P.edge) return P; const cells = new Map(), key = (i, j) => i * 8192 + j, n = P.length / 3; for (let i = 0; i < n; i++) { const k = key(Math.round(P[i * 3] / q), Math.round(P[i * 3 + 2] / q)), L = cells.get(k); if (L) L.push(i); else cells.set(k, [i]); }
  const near = (x, y, z, r) => { let b = -1, bs = r; const I = Math.round(x / q), J = Math.round(z / q), m = Math.ceil(r / q); for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) for (const k of cells.get(key(I + i, J + j)) || []) { const d = Math.hypot(P[k * 3] - x, P[k * 3 + 2] - z); if (d < bs && Math.abs(P[k * 3 + 1] - y) < .4) { bs = d; b = k; } } return b; };
  for (const L of lines) for (let i = 0, a = 0, b = 0, c = 0; i < L.length; i += 3) { const x = (a += L[i]) / 100, y = (b += L[i + 1]) / 100, z = (c += L[i + 2]) / 100, me = P.length / 3, o = near(x, y, z, i && i < L.length - 3 ? .7 : 2.2); P.push(x, y, z); if (i) P.edge.push(me - 1, me); if (o >= 0) P.edge.push(o, me); } return P;
}

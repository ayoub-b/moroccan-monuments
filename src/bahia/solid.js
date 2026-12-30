import { Firm } from '../core/firm.js';
// What can be walked on and what stops you in the palace. Its walls, roofs, columns and basins come from the same plan as its picture (tools/bahia/build.py). In the rooms the cat walks; it runs in the courts, the galleries and the gardens.
export class Solid extends Firm {
  constructor(J, land) {
    super(land); this.skin = J.base ? 'pise' : 'plaster'; this.brims_ = J.solids.filter((s) => !s.r && !s.ring && s.y > 7.6 && s.y < 9.3 && Math.min(s.x1 - s.x0, s.z1 - s.z0) < .8); this.rooms = J.rooms.filter((r) => r.name !== 'gallery' && !r.name.startsWith('port_')).map((r) => ({ ...r, y1: r.h })); this.roofed = J.rooms;
    for (const s of J.solids) { if (s.ring) { const o = this.shape(s.ring, s.y0, s.y); o.m = 'marble'; if (s.hollow) { this.pull(o); this.rim(s); } } else this.put({ ...s, ...(s.r && { m: 'marble' }) }); }
    for (const p of J.pools) this.pools.push(p.ring ? { ...p, ...box(p.ring) } : p.r ? p : { ring: [[p.x0, p.z0], [p.x1, p.z0], [p.x1, p.z1], [p.x0, p.z1]], y: p.y, x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1 }); this.roost();
  }
  // where the stork comes down: along the parapets, every three metres, and on the rims of the two marble bowls
  roost() { for (const s of this.brims_) { const lx = s.x1 - s.x0 > s.z1 - s.z0, L = lx ? s.x1 - s.x0 : s.z1 - s.z0, n = Math.max(1, Math.round(L / 3)); if (L < 1.2) continue; for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lx ? s.x0 + L * t : (s.x0 + s.x1) / 2, z = lx ? (s.z0 + s.z1) / 2 : s.z0 + L * t; if (Math.abs(this.top(x, z, s.y + 2) - s.y) < .02 && !this.perches.some((p) => Math.hypot(p[0] - x, p[2] - z) < 1.6)) this.perches.push([x, s.y, z, 'parapet']); } } }
  // an eight-sided basin: its edge stands up, its floor lies low
  rim({ ring, y0, y, hollow }) { const n = ring.length, c = ring.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), R = Math.max(...ring.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]))), k = Math.max(.6, (hollow * 1.08) / R), q = ring.map(([a, b]) => [c[0] + (a - c[0]) * k, c[1] + (b - c[1]) * k]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.shape([ring[i], ring[j], q[j], q[i]], y0, y, 'marble'); } this.shape(q, y0, .03, 'marble'); }
  // the room a point is in, or null under the sky and in the galleries
  roomAt(p, m = 0) { for (const r of this.rooms) if (p.x > r.x0 - m && p.x < r.x1 + m && p.z > r.z0 - m && p.z < r.z1 + m && p.y < r.y1 && p.y > (r.y ?? 0) - .5) return r; return null; }
  calm(p) { return !!this.roomAt(p); }
  bed(x, z) { for (const R of this.beds || []) if (within(R, x, z)) return true; return false; }
  closed(x, z) { return (Math.abs(x) < 25 && Math.abs(z) < 15) || (x > -91 && x < -77.5 && z > -4 && z < 12) || (x > -34 && x < 11 && z > -53 && z < -22); }   // a court with walls all round
  covered(x, z) { for (const r of this.roofed) if (x > r.x0 - .3 && x < r.x1 + .3 && z > r.z0 - .3 && z < r.z1 + .3) return r; return null; }
  // the stork keeps to the courts and the roofs: it does not go under a ceiling
  inside(x, y, z, r = 0) { if (r >= .5) { const c = this.covered(x, z); if (c && y < c.h + 1) return true; } return super.inside(x, y, z, r); }
  take(o) { for (const s of o.solids || []) this.shape(s.ring, s.y0, s.y1, s.m || o.skin); this.perches.push(...(o.perches || [])); this.pools.push(...(o.pools || [])); for (const [x, z, r, h] of o.trunks || []) this.put({ x, z, r, y: h, y0: -1, m: 'bark' }); }
}
const within = (R, x, z) => { let q = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [a, b] = R[i], [c, d] = R[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) q = !q; } return q; };
const box = (R) => ({ x0: Math.min(...R.map((p) => p[0])), x1: Math.max(...R.map((p) => p[0])), z0: Math.min(...R.map((p) => p[1])), z1: Math.max(...R.map((p) => p[1])) });

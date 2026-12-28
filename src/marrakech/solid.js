import { Firm } from '../core/firm.js'; import { insideOf } from './kit.js'; import { DIG } from './mosque.js';
// The level ground of the Koutoubia with the dig of the first mosque let into it, on top of what holds for any place (core/firm.js).
export class Solid extends Firm {
  constructor(site, land) {
    super(land); this.dig = site.ruins.map(([x, y]) => [x, -y]); const R = (x0, x1, z0, z1, y, y0 = -5, o = {}) => this.put({ x0, x1, z0, z1, y, y0, ...o });
    R(-6.38, 6.38, -6.38, 6.38, 51.4); for (const [a, b, c, d] of [[-6.38, 6.38, 5.48, 6.38], [-6.38, 6.38, -6.38, -5.48], [-6.38, -5.48, -5.48, 5.48], [5.48, 6.38, -5.48, 5.48]]) R(a, b, c, d, 52.72, 50); R(-3.35, 3.35, -3.35, 3.35, 62.16, 50); R(-2, 2, -2, 2, 64.2, 62);
    this.perches.push(...[[-5.9, 5.9], [5.9, 5.9], [5.9, -5.9], [-5.9, -5.9]].map(([x, z]) => [x, 52.72, z, 'parapet']));
  }
  take(o) { for (const s of o.solids || []) { this.shape(s.ring, s.y0, s.y1); if (s.hush || s.rail) { const L = this.near(s.ring.reduce((a, p) => a + p[0], 0) / s.ring.length, s.ring.reduce((a, p) => a + p[1], 0) / s.ring.length), t = L.find((q) => q.ring === s.ring); if (t) { t.hush = s.hush; t.rail = s.rail; } } } this.perches.push(...(o.perches || [])); this.pools.push(...(o.pools || [])); for (const [x, z, r, h] of o.trunks || []) this.put({ x, z, r, y: this.land.heightAt(x, z) + h, y0: this.land.heightAt(x, z) - 1 }); }
  base(x, z) { return x > -88.5 && x < 0 && z > -65.2 && z < 2 && insideOf(this.dig, x, z) ? (insideOf(DIG.COURTYARD, x, z) ? DIG.LOW : DIG.PIT) : this.land.heightAt(x, z); }
}

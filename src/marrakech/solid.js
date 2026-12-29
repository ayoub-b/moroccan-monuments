import { Firm } from '../core/firm.js'; import { insideOf } from './kit.js'; import { DIG } from './mosque.js';
// The level ground of the Koutoubia with the dig of the first mosque let into it, on top of what holds for any place (core/firm.js).
export class Solid extends Firm {
  constructor(site, land) {
    super(land); this.dig = site.ruins.map(([x, y]) => [x, -y]); const R = (x0, x1, z0, z1, y, y0 = -5, o = {}) => this.put({ x0, x1, z0, z1, y, y0, ...o });
    R(-6.38, 6.38, -6.38, 6.38, 51.4); for (const [a, b, c, d] of [[-6.38, 6.38, 5.48, 6.38], [-6.38, 6.38, -6.38, -5.48], [-6.38, -5.48, -5.48, 5.48], [5.48, 6.38, -5.48, 5.48]]) R(a, b, c, d, 52.72, 50); R(-3.35, 3.35, -3.35, 3.35, 62.16, 50); R(-2, 2, -2, 2, 64.2, 62);
    // the merlons: three steps a cat can climb
    for (const [half, y] of [[.68, 53.30], [.50, 53.75], [.28, 54.21]]) for (let i = 0; i < 6; i++) { const c = (i - 2.5) * 1.74; for (const s of [-1, 1]) { const a = s > 0 ? 5.82 : -6.28, b = a + .46; R(c - half, c + half, a, b, y, 52); R(a, b, c - half, c + half, y, 52); } }
    for (const [l, y] of [[.98, 53.30], [.74, 53.75], [.46, 54.21]]) for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = [s * 6.28, s * (6.28 - l)].sort((p, q) => p - q), z = [t * 6.28, t * 5.82].sort((p, q) => p - q), x2 = [s * 6.28, s * 5.82].sort((p, q) => p - q), z2 = [t * 6.28, t * (6.28 - l)].sort((p, q) => p - q); R(...x, ...z, y, 52); R(...x2, ...z2, y, 52); }
    for (const s of [-1, 1]) for (const t of [-1, 1]) for (const [l, y] of [[.72, 62.62], [.50, 62.90], [.32, 63.14]]) { const e = 3.30, x = [s * e, s * (e - l)].sort((p, q) => p - q), z = [t * e, t * (e - .34)].sort((p, q) => p - q), x2 = [s * e, s * (e - .34)].sort((p, q) => p - q), z2 = [t * e, t * (e - l)].sort((p, q) => p - q); R(...x, ...z, y, 62); R(...x2, ...z2, y, 62); }
    this.perches.push(...[[-6.05, 6.05], [6.05, 6.05], [6.05, -6.05], [-6.05, -6.05]].map(([x, z]) => [x, 54.21, z, 'parapet']));
  }
  // what is only there from the afternoon on: the kitchens of the square
  evening(open) { if (this.isOpen === open) return; this.isOpen = open; for (const o of this.eve || []) open ? this.put(o) : this.pull(o); }
  take(o) { for (const s of o.solids || []) { const S = this.shape(s.ring, s.y0, s.y1); if (s.claw) S.claw = true; if (s.vine) S.vine = true; if (s.eve) { (this.eve ||= []).push(S); this.isOpen = true; } if (s.hush || s.rail) { const L = this.near(s.ring.reduce((a, p) => a + p[0], 0) / s.ring.length, s.ring.reduce((a, p) => a + p[1], 0) / s.ring.length), t = L.find((q) => q.ring === s.ring); if (t) { t.hush = s.hush; t.rail = s.rail; } } } this.perches.push(...(o.perches || [])); this.pools.push(...(o.pools || []));
    // The trunk list also holds bins, benches and lamps. Match the grove by
    // position, since grove() sorts by species before building its cylinders.
    const forks = new Map();
    for (const [kind,x,z,height] of o.trees || []) {
      if (height<5.6 || height>12) continue;
      // The upright date palm has a solid crown at the base of its fronds.
      if (kind==='date' && height<10) {
        forks.set(x+','+z,{height,top:height*6.78/8.4-.05});
        continue;
      }
      if (!['broad','broad2','olive'].includes(kind)) continue;
      // broad() forks at roughly one quarter of crown height. Its ordinary
      // collision extends halfway up the tree, above the visible trunk.
      forks.set(x+','+z,{height,top:height*(kind==='olive' ? .27 : .25)});
    }
    for (const [x,z,r,h] of o.trunks || []) {
      const base = this.land.heightAt(x,z), fork = forks.get(x+','+z);
      const trunk = { x,z,r,y:base+h,y0:base-1 };
      if (fork && r>=.19 && Math.abs(h*2-fork.height)<.01 &&
          !this.inside(x,base+.48,z,r+.27) && !this.inside(x,base+fork.top+.32,z,.26)) {
        Object.assign(trunk,{ pillar:true, shaft:r, bark:true, y:base+fork.top });
      }
      this.put(trunk);
    }
  }
  base(x, z) { return x > -88.5 && x < 0 && z > -65.2 && z < 2 && insideOf(this.dig, x, z) ? (insideOf(DIG.COURTYARD, x, z) ? DIG.LOW : DIG.PIT) : this.land.heightAt(x, z); }
}

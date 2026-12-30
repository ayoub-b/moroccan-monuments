import { HERE } from '../core/here.js'; import { Firm } from '../core/firm.js'; import { insideOf } from './kit.js'; import { DIG } from './mosque.js';
// The level ground of the Koutoubia with the dig of the first mosque let into it, on top of what holds for any place (core/firm.js).
export class Solid extends Firm {
  constructor(site, land) {
    super(land); this.skin = 'pise'; this.dig = site.ruins.map(([x, y]) => [x, -y]); const R = (x0, x1, z0, z1, y, y0 = -5, o = {}) => this.put({ x0, x1, z0, z1, y, y0, ...o });
    this.skin = 'stone'; R(-6.38, 6.38, -6.38, 6.38, 51.4); for (const [a, b, c, d] of [[-6.38, 6.38, 5.48, 6.38], [-6.38, 6.38, -6.38, -5.48], [-6.38, -5.48, -5.48, 5.48], [5.48, 6.38, -5.48, 5.48]]) R(a, b, c, d, 52.72, 50); R(-3.35, 3.35, -3.35, 3.35, 62.16, 50); R(-2, 2, -2, 2, 64.2, 62);
    // the merlons: three steps a cat can climb
    for (const [half, y] of [[.68, 53.30], [.50, 53.75], [.28, 54.21]]) for (let i = 0; i < 6; i++) { const c = (i - 2.5) * 1.74; for (const s of [-1, 1]) { const a = s > 0 ? 5.82 : -6.28, b = a + .46; R(c - half, c + half, a, b, y, 52); R(a, b, c - half, c + half, y, 52); } }
    for (const [l, y] of [[.98, 53.30], [.74, 53.75], [.46, 54.21]]) for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = [s * 6.28, s * (6.28 - l)].sort((p, q) => p - q), z = [t * 6.28, t * 5.82].sort((p, q) => p - q), x2 = [s * 6.28, s * 5.82].sort((p, q) => p - q), z2 = [t * 6.28, t * (6.28 - l)].sort((p, q) => p - q); R(...x, ...z, y, 52); R(...x2, ...z2, y, 52); }
    for (const s of [-1, 1]) for (const t of [-1, 1]) for (const [l, y] of [[.72, 62.62], [.50, 62.90], [.32, 63.14]]) { const e = 3.30, x = [s * e, s * (e - l)].sort((p, q) => p - q), z = [t * e, t * (e - .34)].sort((p, q) => p - q), x2 = [s * e, s * (e - .34)].sort((p, q) => p - q), z2 = [t * e, t * (e - l)].sort((p, q) => p - q); R(...x, ...z, y, 62); R(...x2, ...z2, y, 62); }
    this.perches.push(...[[-6.05, 6.05], [6.05, 6.05], [6.05, -6.05], [-6.05, -6.05]].map(([x, z]) => [x, 54.21, z, 'parapet']));
  }
  // Houses are marked, so that the lanes can find their walls. Their parapets (city.js, roofs) become solid only round a cat that has gone up there: nobody else could bump into them
  city(buf) { this.isHouse = true; super.city(buf); this.isHouse = false; }
  shape(ring, y0, y, m) { const o = super.shape(ring, y0, y, m); if (this.isHouse) o.house = true; return o; }
  town(x, z, r) { this.isHouse = true; super.town(x, z, r); this.isHouse = false; this.brims(x, z); }
  // where the houses themselves are solid, the rough map of heights has nothing more to say
  roof(x, z) { const L = this.last, T = HERE.town; return Math.hypot(x - T.x, z - T.z) < T.r - 40 || (L && Math.hypot(x - L[0], z - L[1]) < L[2] - 12) ? -99 : super.roof(x, z); }
  brims(x, z) {
    const c = this.land.cat; if (!this.tops || !c || c.y - this.land.heightAt(x, z) < 1.8 || (this.at && Math.hypot(x - this.at[0], z - this.at[1]) < 8)) return; this.at = [x, z]; const done = this.brimmed ||= new Set(), H = [];
    for (let i = -28; i <= 28; i += 4) for (let j = -28; j <= 28; j += 4) for (const o of this.near(x + i, z + j)) if (o.house && !done.has(o)) { done.add(o); H.push(o); }
    const V = this.lattices || [];   // a lattice of a café that starts from a roof: no parapet before it
    for (const o of H) { const t = this.tops.get(`${Math.round(o.ring[0][0] * 10)},${Math.round(-o.ring[0][1] * 10)}`); if (!t) continue; o.ring.forEach((a, i) => { const b = o.ring[(i + 1) % o.ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05 || V.some(([x, z]) => { const s = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l / l)); return Math.hypot(a[0] + (b[0] - a[0]) * s - x, a[1] + (b[1] - a[1]) * s - z) < 1.3; })) return; const u = (b[1] - a[1]) / l * .28, v = -(b[0] - a[0]) / l * .28; this.shape([a, b, [b[0] + u, b[1] + v], [a[0] + u, a[1] + v]], o.y - .2, o.y + t.par, 'render'); }); for (const [X, Z, w] of t.huts) this.shape([[X - w, Z - w * .8], [X + w, Z - w * .8], [X + w, Z + w * .8], [X - w, Z + w * .8]], o.y - .2, o.y + 2.3, 'render'); }
  }
  // what is only there from the afternoon on: the kitchens of the square
  evening(open) { if (this.isOpen === open) return; this.isOpen = open; for (const o of this.eve || []) open ? this.put(o) : this.pull(o); }
  take(o) { for (const s of o.solids || []) { const S = this.shape(s.ring, s.y0, s.y1, s.m || o.skin); if (s.deck) S.deck = true; if (s.claw) S.claw = true; if (s.vine) { S.vine = true; if (!s.bloom) (this.lattices ||= []).push([(S.x0 + S.x1) / 2, (S.z0 + S.z1) / 2]); } if (s.bloom) S.bloom = true; if (s.eve) { (this.eve ||= []).push(S); this.isOpen = true; } if (s.hush || s.rail) { const L = this.near(s.ring.reduce((a, p) => a + p[0], 0) / s.ring.length, s.ring.reduce((a, p) => a + p[1], 0) / s.ring.length), t = L.find((q) => q.ring === s.ring); if (t) { t.hush = s.hush; t.rail = s.rail; } } } this.perches.push(...(o.perches || [])); this.pools.push(...(o.pools || []));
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
      const trunk = { x,z,r,y:base+h,y0:base-1,m:'bark' };
      if (fork && r>=.19 && Math.abs(h*2-fork.height)<.01 &&
          !this.inside(x,base+.48,z,r+.27) && !this.inside(x,base+fork.top+.32,z,.26)) {
        Object.assign(trunk,{ pillar:true, shaft:r, bark:true, y:base+fork.top });
      }
      this.put(trunk);
    }
  }
  base(x, z) { return x > -88.5 && x < 0 && z > -65.2 && z < 2 && insideOf(this.dig, x, z) ? (insideOf(DIG.COURTYARD, x, z) ? DIG.LOW : DIG.PIT) : this.land.heightAt(x, z); }
}

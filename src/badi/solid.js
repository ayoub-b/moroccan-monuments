import { Solid as Rooms } from '../bahia/solid.js';
// El Badi goes below the ground: each hollow (garden, basin, pool, vaults) has a floor of its own, and what lies over it is a ceiling and a pavement at once.
export class Solid extends Rooms {
  constructor(J, land) { super(J, Object.assign(land, { heightAt: (x, z) => { let y = 0; for (const b of J.base) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) y = Math.min(y, b.y); return y; } })); this.vaults = J.base.filter((b) => b.y < -4); this.roofed = J.rooms.map((r) => ({ ...r, y: r.y ?? 0 })); }
  flights = true; lag = .085;   // long flights of steps: the eye stays above them; and it does not fall far behind a running cat
  // along the tops of the great walls
  roost() { for (const s of this.walls || []) this.perches.push(s); }
  covered(x, z, y = 0) { for (const r of this.roofed) if (x > r.x0 - .3 && x < r.x1 + .3 && z > r.z0 - .3 && z < r.z1 + .3 && y > r.y - .6 && y < (r.y < -1 ? Math.min(-.06, r.h + .6) : r.h + .6)) return r; return null; }
  closed(x, z) { return Math.abs(x) < 70 && Math.abs(z) < 55; }
  inside(x, y, z, r = 0) { if (r >= .5 && y < .6 && this.under(x, z)) return true; return super.inside(x, y, z, r); }   // the stork does not go down there
  deep(x, z) { return this.pools.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) && this.top(x, z, .4) < -.5; }   // no cat walks or jumps into the great pool
  under(x, z) { return this.vaults.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1); }
}

import '../site/esplanade.js'; import * as THREE from 'three'; import { World as Palace } from '../bahia/world.js'; import { land, houses, minaret } from '../bahia/town.js'; import { L } from '../bahia/palace.js'; import { life } from '../site/life.js'; import { flockAt } from '../site/rouah_life.js'; import { aeries } from '../marrakech/wild.js'; import { breath, rest } from '../core/steps.js';
import { Solid } from './solid.js'; import { garden } from './garden.js'; import { sounds } from './sounds.js'; import { WAYS, TRAILS } from './ways.js'; import { Ruin } from './tour.js'; import { skyline } from './skyline.js';
// El Badi: the same way of building as the Bahia (light traced beforehand, live sun, mirrors), turned inside out. Nearly all of it lies under the open sky; what is roofed lies under the ground, where the lamps burn by day.
export const KOUTOUBIA = [-511.6, -808.7], TURN = 21.4 - 15.25, NESTS = [[-71, -48], [-71, 28], [-40, -56], [20.6, -56], [68.4, -20], [68.4, 24], [-50, 56], [-65.6, -6.6], [30, 56]];
export class World extends Palace {
  trails = TRAILS; view = [[47, 1.6, -13.4], [0, 1.4, -4]]; kit = { Solid, garden, sounds, WAYS, Tour: Ruin, land, houses, minaret: () => { const g = minaret(KOUTOUBIA, TURN); g.add(skyline()); return g; }, dawn: 7.4, exact: true };
  async start() {
    L.cave.value.set(18, 50.02, 52, 90); L.caveK.value = .55; await super.start(); const M = this.mirrors, S = this.solid; if (M) { M.plane = (p) => (p.y > -.4 && p.y < 60 && !S.covered(p.x, p.z, p.y) && !(p.y < 3 && S.under(p.x, p.z) && p.y < 0) ? -.62 : null); M.sheet = this.garden.water; }
  }
  async raise(...a) {
    const S = this.solid; for (let x = -66; x < 67; x += 6) for (const z of [-56, 56]) this.perch(x, z); for (let z = -48; z < 50; z += 6) for (const x of [-71, 68.5]) this.perch(x, z); for (const [x, z] of [[-65.5, 6.5], [-52.5, 6.5], [-52.5, -6.5]]) this.perch(x, z);
    // whoever comes down over the vaults lands on the ruins, not in them
    this.player.inn = (x, z) => { if (!S.under(x, z)) return null; for (let r = 0; r < 14; r += .8) for (let i = 0; i < 12; i++) { const X = x + Math.cos(i / 12 * 6.283) * r, Z = z + Math.sin(i / 12 * 6.283) * r, y = S.top(X, Z, .4); if (Math.abs(y) < .05 && !S.stuck(X, y + .45, Z, .4)) return [X, y, Z]; } return null; };
    return super.raise(...a);
  }
  perch(x, z) { const y = this.solid.top(x, z, 20); if (y > 5 && !NESTS.some((n) => Math.hypot(n[0] - x, n[1] - z) < 2)) this.solid.perches.push([x, y, z, 'wall']); }
  async wildlife(add) {
    const S = this.solid, low = this.low, wait = this.shot ? undefined : () => (this.dark ? breath() : rest()), g = Object.assign(new THREE.Group(), { solids: [], pools: S.pools, trunks: this.garden.trunks, floor: (x, z, h) => h, sounds: [], perches: [] }); g.name = 'wild'; const N = NESTS.map(([x, z]) => [x, S.top(x, z, 20) + .10, z]).filter((n) => n[1] > 5).slice(0, low ? 4 : 9); this.join(aeries(N), add); g.perches = N.map(([x, y, z], i) => [x, y + .47, z, 'nest', N.length - i]);
    const cats = [{ x: 24.4, z: 60.6, h: .5, do: 'sit', coat: 3 }, { x: 5.6, z: -53.9, h: .4, do: 'sleep', coat: 1 }, { x: -49.4, z: 9.2, h: .4, do: 'loaf', coat: 5 }, { x: -5.0, z: 59.8, h: .7, do: 'sleep', coat: 6 }, { x: 12.2, z: 33, h: -2.2, do: 'wash', coat: 2 }, { x: 41.8, z: 70.8, h: -4.4, do: 'loaf', coat: 4 }, { x: 64, z: -63.4, h: 7.8, do: 'sit', coat: 0 }].map((c) => ({ ...c, h: S.top(c.x, c.z, c.h) }));
    this.life = await life(g, { low, wait, H: () => 0, cats, storks: low ? 7 : 16 }); this.wildEars = g.sounds; this.join(g, add);
    const B = new THREE.Group(), r = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), spots = (x, z, R, n, y = .3) => { const l = []; for (let i = 0; l.length < n && i < n * 20; i++) { const a = r() * 6.283, d = R * Math.sqrt(r()), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, Y = S.top(X, Z, y); if (S.inside(X, Y + .25, Z, .2) || S.level(X, Z, Y + .1) !== null || l.some((o) => Math.hypot(o[0] - X, o[2] - Z) < .42)) continue; l.push([X, Y, Z]); } return l; }, wall = (z, a, b) => { const l = []; for (let x = a; x < b; x += 1.1) l.push([x, S.top(x, z, 20), z]); return l; };
    this.wild = { flocks: [flockAt(B, { big: true, n: low ? 14 : 26, ground: spots(30, -13.8, 3.0, 60), ledges: wall(-56, 14, 44), name: 'pigeons by the pool' }), flockAt(B, { big: false, n: low ? 6 : 14, ground: spots(31, 65, 2.4, 24), ledges: wall(56, 22, 38), name: 'sparrows of the ruins' })] }; this.join(B, add);
    this.tick.push({ tick: (dt) => { const c = this.player.c.p; for (const f of this.wild.flocks) f.tick?.(dt, this.cam, [{ x: c.x, y: c.y, z: c.z, cat: true }]); } });
  }
}

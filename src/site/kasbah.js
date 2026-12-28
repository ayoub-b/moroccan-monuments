import * as THREE from 'three';
import { json } from '../core/data.js'; import { stone, lime, paving } from './kasbah_kit.js'; import { field, ground, ramparts } from './kasbah_walls.js'; import { lanes, many } from './kasbah_lanes.js'; import { gate, P } from './kasbah_gate.js'; import { dress, places } from './kasbah_places.js'; import { settle } from './kasbah_spots.js'; import { RING, shore, slope } from './kasbah_slope.js'; import { surf, gulls } from './kasbah_sea.js'; import { life } from './life.js'; import { folkOf, shifts } from './kasbah_folk.js'; import { U } from '../core/shade.js';
// The Kasbah of the Udayas, over the mouth of the Bou Regreg: the great gate, the lanes, the platform over the river, the stairs to the shore, the garden and the cafe. Data: tools/bake_kasbah.py.
const AREA = [[-822, -1008], [-800, -1006], [-772, -1004], [-744, -1008], [-742, -1036], [-738, -1062], [-722, -1074], [-706, -1084], [-700, -1098], [-700, -1120], [-694, -1142], [-672, -1180], [-654, -1196], [-634, -1240], [-632, -1262], [-626, -1290], [-606, -1322], [-590, -1350], [-584, -1385], [-590, -1412], [-606, -1432], [-626, -1446], [-652, -1438], [-690, -1422], [-694, -1404], [-735, -1381], [-800, -1352], [-838, -1336], [-872, -1322], [-890, -1300], [-893, -1283], [-890, -1205], [-886, -1186], [-858, -1122], [-843, -1108], [-830, -1060], [-822, -1030]];
// AREA: what the bake covers; RING: the same with the shore, made in kasbah_slope.js
export const place = { id: 'kasbah', area: RING, open: 420, shut: 620, far: ['gate', 'gate lawns', 'gate palms', 'gate palms far'] };
export async function build({ low, H, wait }) {
  const D = await json('kasbah.json'), g = new THREE.Group(); g.name = 'kasbah'; const F = field(D.ground, H); await wait(); const SH = shore(F, H, AREA); await wait();
  dress(D); const C = { D, gateP: P, low, H, F, floor: (x, z) => F.floor(x, z), kind: F.kind, g, ticks: [], gates: {}, trees: [], hedges: [], mats: { stn: stone(), lim: lime(), pav: paving() }, solid: (ring, y0, y1, o) => g.solids.push({ ring, y0, y1, ...o }), perch: (x, y, z, n) => g.perches.push([x, y, z, n]), lamp: (x, y, z, small) => g.lamps.push([x, y, z, small]), near: (o, [x, y, z], r) => C.ticks.push((cam) => { o.visible = Math.hypot(cam.position.x - x, cam.position.y - y, cam.position.z - z) < r; }) };
  Object.assign(g, { floor: F.floor, solids: [], pools: [], perches: [], trunks: [], lamps: [], sounds: [], spots: [], cats: [] });
  C.many = many(C); let t = performance.now(); const run = async (it) => { for (const _ of it) if (performance.now() - t > 7) { await wait(); t = performance.now(); } await wait(); t = performance.now(); };
  t = performance.now(); await run(ground(F, C.mats.pav, C)); await run(ramparts(D, C)); await run(gate(C)); await run(lanes(D, C)); await run(places(C)); await run(slope(C, SH)); await run(surf(C)); gulls(C); settle(C); await wait();
  g.life = await life(g, { low, wait, cats: g.cats, people: folkOf(low) }); const shift = shifts(g.life, folkOf(low));
  // landmarks.js shows its own fan palms before the gate again in every frame, though they are named in `far`: they stood inside ours and cast a second shadow
  let twice = null; const away = () => { let s = g.parent; if (!s) return; while (s.parent) s = s.parent; twice ||= ['gate palms', 'gate palms far'].map((n) => s.getObjectByName(n)).filter(Boolean); for (const o of twice) o.visible = false; };
  g.tick = (dt, cam) => { away(); for (const f of C.ticks) f(cam, dt); shift(U.uNight.value); g.life.tick(dt, cam); };
  return g;
}

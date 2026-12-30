import { THREE, Mesher, mat, castIn, rgb, rand, many, at, bar } from './souk_kit.js'; import { life } from '../site/life.js'; import { flockAt } from '../site/rouah_life.js'; import { shape, flock, soaring, PLUME, SWIFT, FAR } from '../site/birds.js'; import { HERE } from '../core/here.js';
import { PREY, HUNT } from '../hunt.js';
import { U } from '../core/shade.js';
// Storks at home on the walls of the town, the cats of the square and of the ruins, pigeons before the minaret and between the stalls.
const { sin, cos, PI, hypot } = Math, TAU = PI * 2;
// a nest: a platform of sticks from many springs with a cup of straw
function nest(L) { const M = new Mesher(), r = rand(5), n = L ? 34 : 150; M.seed = 0; M.lathe([[.34, -.12, .5], [.62, .02], [.80, .22], [.78, .36], [.55, .41], [.001, .43, .8]], L ? 9 : 18, { wob: (t, h) => .05 * sin(t * 5) + .04 * sin(t * 11 + h * 9) }); for (let i = 0; i < n; i++) { const a = r() * TAU, y = -.05 + .42 * r(), R = .50 + .36 * Math.min(1, (y + .12) * 2.4), t = a + PI / 2 + (r() - .5) * 1.1, l = .28 + .42 * r(), x = cos(a) * R, z = sin(a) * R, dy = (r() - .4) * .22; M.seed = 1; bar(M, [[x - cos(t) * l, y - dy, z - sin(t) * l], [x + (r() - .5) * .05, y + .02, z], [x + cos(t) * l, y + dy, z + sin(t) * l]], [.007, .011, .005], 3); }
  for (let i = 0; i < (L ? 12 : 110); i++) { const a = r() * TAU, R = .70 * Math.sqrt(r()), t = r() * TAU, l = .14 + .26 * r(), x = cos(a) * R, z = sin(a) * R, y = .435 - .09 * (R / .7) ** 4 + .02 * r(); M.seed = 1; bar(M, [[x - cos(t) * l, y - .03 * r(), z - sin(t) * l], [x, y + .012, z], [x + cos(t) * l, y - .03 * r(), z + sin(t) * l]], [.006, .010, .005], 3); } return M; }   // and the twigs they stand on
// all the nests of a place, near and far
export function aeries(nests, tall = 1) { const m = mat({ side: THREE.DoubleSide }, `vec4 a = tri(vWP, 2.1), b = tri(vWP, 9.); alb = mix(${rgb(.34, .27, .20)}, ${rgb(.60, .50, .38)}, a.r * .6 + b.g * .4) * (vSurf.y > .5 ? 1. : .62 + .3 * b.r); rgh = .95; hgt = b.r * .01;`), f = (L) => { const o = new THREE.Group(); o.add(new THREE.Mesh(nest(L).geometry(), m)); return o; }; return many(f(0), f(1), nests.map(([x, y, z], i) => at(x, y, z, i * 1.7).scale(new THREE.Vector3(1.08, tall, 1.08))), { R: 40, R2: 900, k: 1 }); }
export async function wild(W, { solid, city, gardens, mosque, square, traffic, low, wait }) {
  const G = new THREE.Group(), H = (x, z) => solid.base(x, z), sets = [mosque, gardens, square, traffic].filter(Boolean), g = Object.assign(new THREE.Group(), { solids: sets.flatMap((s) => s.solids || []), pools: sets.flatMap((s) => s.pools || []), trunks: gardens?.trunks || [], floor: (x, z, h) => h, sounds: [], perches: [] }); G.name = 'wild'; G.add(g);
  // nests on the towers of the old wall that are nearest, and on the mast of the square nobody climbs
  const tower = (city?.perches || []).filter((p) => p[3] === 'rampart').map((p) => [hypot(p[0], p[2]), p]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), nests = []; for (const p of tower) { if (nests.length > (low ? 3 : 6)) break; if (nests.every((q) => hypot(q[0] - p[0], q[2] - p[2]) > 55)) nests.push([p.nest[0], p[1] + .60, p.nest[1]]); }   // on a merlon of the corner, where one sees it from below
  const mast = (square?.perches || []).filter((p) => p[3] === 'mast')[2]; if (mast) nests.unshift([mast[0], mast[1] + .1, mast[2]]);
  let NS = null; if (nests.length) { G.add(NS = aeries(nests)); for (const [i, [x, y, z]] of nests.entries()) g.perches.push([x, y + .47, z, 'nest', i && hypot(x - 208, z - 330) < 40 ? nests.length - .5 : nests.length - i]);   // where one arrives at the ramparts somebody is at home
  } void castIn; await wait();
  const cats = [
    { x: -9.6, z: -32.6, h: .8, do: 'loaf', coat: 0 }, { x: 4.2, z: -57.6, h: 2.4, do: 'sleep', coat: 4 }, { x: 57, z: -9, h: .4, do: 'walk', way: [[62, -9], [66, -5], [70, -4]], coat: 1 }, { x: 112.2, z: 20.4, h: 1.9, do: 'sit', coat: 5 },
    { x: 389.4, z: -15.6, h: 2.2, do: 'wash', coat: 1 }, { x: 413.2, z: -48, h: 1.1, do: 'sit', coat: 3 }, { x: 437.6, z: -56.4, h: .2, do: 'sit', coat: 0 }, { x: 446.6, z: -55.4, h: 5.9, do: 'walk', way: [[449, -56], [453, -56.6], [457, -57.4]], coat: 4 }, { x: 471.8, z: -12.4, h: 3.0, do: 'sleep', coat: 6 }, { x: 498.6, z: -52, h: 1.4, do: 'loaf', coat: 2 }, { x: 453.2, z: -16.6, h: 2.8, do: 'sit', coat: 4 }, { x: 330, z: 9.4, h: 1.2, do: 'loaf', coat: 3 },
    { x: -33.9, z: 118.9, h: 2.0, do: 'sit', coat: 1 }, { x: -13.4, z: 120, h: .9, do: 'loaf', coat: 5 }, { x: -42.3, z: 134, h: 1.4, do: 'walk', way: [[-39, 134.5], [-40.4, 140], [-44, 146.6]], coat: 0 }, { x: -47.1, z: 159.4, h: 2.6, do: 'wash', coat: 2 }, { x: 214.5, z: 316, h: 2.8, do: 'sleep', coat: 4 },
  ]; // and those that live on the roofs of the medina: asleep on a parapet, washing beside the laundry
  for (const [x, z, what, coat] of [[437.4, -199.6, 'sleep', 1], [446.8, -190.6, 'wash', 5], [452.4, -203.4, 'sit', 2], [371.6, -309, 'loaf', 3], [428, -328, 'sleep', 0], [402, -222, 'sit', 6]]) { const y = solid.top(x, z, 12); if (y > 3) cats.push({ x, z, h: y, do: what, coat }); }
  const L = await life(g, { low, wait, H, cats, storks: Math.min(11, nests.length + 4) }); G.life = L;
  // The shared flock reserves both the old and new spots during flight.
  // Leave enough dry landing sites around the feeding patch for a mass departure.
  const pigeons = (x, z, radius, seed, n, perches, name) => {
    const random = rand(seed), ground = [], ledges = [];
    const busy = (square?.taken || []).filter(([u,v,r]) => hypot(x-u,z-v) < r+12);
    for (const [X,y,Z] of perches) {
      if (hypot(X-x,Z-z) > 60 || y < H(X,Z)+2) continue;
      if (Math.abs(solid.top(X,Z,y+.1)-y) < .15 && !solid.inside(X,y+.22,Z,.16)) ledges.push([X,y,Z]);
    }
    const scatter = (out, count, inner, outer) => {
      for (let i=0; out.length<count && i<count*12; i++) {
        const a = random()*TAU, r = Math.sqrt(inner*inner + random()*(outer*outer-inner*inner));
        const X = x+cos(a)*r, Z = z+sin(a)*r, y = solid.top(X,Z,H(X,Z)+.3);
        if (solid.inside(X,y+.28,Z,.24) || solid.level(X,Z,y+.1) !== null) continue;
        if (busy.some(([u,v,w]) => hypot(X-u,Z-v) < w+.4)) continue;
        if (out.some(([u,,v]) => hypot(X-u,Z-v) < .48)) continue;
        out.push([X,y,Z]);
      }
    };
    scatter(ground,80,0,radius);
    scatter(ledges,n+12,radius+1.5,radius+5);
    if (ground.length < n || !ledges.length) return null;
    // flockAt indexes ledges by bird number after the first 64% on the ground.
    // Seat the remaining birds on the original walls and cart roofs first.
    const first = Math.ceil(.64*n) % ledges.length;
    ledges.unshift(...ledges.splice(ledges.length-first));
    // Edges of roofs and high ledges round the place, where the flock sleeps.
    const roost = [];
    for (let i=0; roost.length<n && i<4000; i++) {
      const a = random()*TAU, r = 14+52*random(), X = x+cos(a)*r, Z = z+sin(a)*r, y = solid.top(X,Z,40);
      if (y < H(X,Z)+4.5 || y > H(X,Z)+16 || solid.inside(X,y+.28,Z,.16)) continue;
      const edge = [[.6,0],[-.6,0],[0,.6],[0,-.6]].some(([u,v]) => solid.top(X+u,Z+v,40) < y-2);
      if (edge && !roost.some(([u,,v]) => hypot(X-u,Z-v)<.4)) roost.push([X,y,Z]);
    }
    return flockAt(G,{big:true,n,ground,ledges,name,roost});
  };
  // Close enough together that a flock leaves as one.
  const F = [
    pigeons(27,-47,3.7,3,low ? 26 : 46,mosque?.perches || [],'pigeons at the minaret'),
    pigeons(91.6,-15.6,3.1,17,low ? 8 : 15,gardens?.perches || [],'pigeons of the esplanade'),
    pigeons(424,-19.5,3.7,5,low ? 22 : 40,(square?.perches || []).filter(p=>p[3]==='cart'),'pigeons of the square'),
    pigeons(-37,127,3.6,11,low ? 9 : 16,gardens?.perches || [],'doves in the gardens')
  ].filter(Boolean);
  await wait();

  // A single awake neighbour answers after the player's bill falls silent.
  let cooldown = 0, reply;
  const listening = () => W.player.mode === 'stork' && !W.player.tour && U.uNight.value <= .5;
  G.hear = (p, duration) => {
    if (cooldown > 0 || !listening()) return;
    let nearest = 70;
    for (const b of L.storks) {
      if (b.state !== 'home' || b.clip !== 'idle' || b.wait > 0) continue;
      const d = b.p.distanceTo(p);
      if (d < nearest) { nearest = d; reply = b; }
    }
    if (!reply) return;
    reply.wait = duration + .55;
    reply.left = Math.max(reply.left,reply.wait+1);
    cooldown = 24;
  };
  W.player.wild = G;

  const who = [], cat = { cat:true }, ahead = { cat:true };
  // swifts: they circle the head of the minaret by day, screaming (the sound has them at the same place), and are gone at night
  const SW = low ? 18 : 38, swifts = flock(shape(SWIFT), SW, `alb = ${rgb(.17, .145, .125)}; rgh = .8;`, false, FAR), ob = new THREE.Object3D(); ob.rotation.order = 'YXZ'; G.add(swifts); let air = 0;
  const swift = (i, t) => { const h = (i * .618) % 1, j = i * 2.399, a = t * (.40 + h * .24) + j, R = 21 + 9 * sin(t * .23 + j); const x = cos(a) * R + 4 * sin(t * .71 + h * 9), z = sin(a) * R + 4 * cos(t * .6 + h * 4), q = (1 + (14 / hypot(x, z)) ** 6) ** (1 / 6); return [x * q, 50 + 12 * sin(t * .29 + j * 1.7) + 4 * sin(t * .83 + h * 5), z * q]; };
  const wheel = (dt) => { swifts.visible = U.uNight.value < .5; if (!swifts.visible) return; air += dt; for (let i = 0; i < SW; i++) { const a = swift(i, air), b = swift(i, air + .05), c = swift(i, air + .1), y1 = Math.atan2(a[0] - b[0], a[2] - b[2]), y2 = Math.atan2(b[0] - c[0], b[2] - c[2]), d = y2 - y1 - TAU * Math.round((y2 - y1) / TAU), k = Math.max(0, Math.min(1, sin(air * 1.1 + i * 2.399) * 4)); ob.position.set(...a); ob.rotation.set(Math.atan2(b[1] - a[1], hypot(b[0] - a[0], b[2] - a[2])), y1, Math.max(-1.3, Math.min(1.3, d * 11))); ob.scale.setScalar(.42); ob.updateMatrix(); swifts.setMatrixAt(i, ob.matrix); swifts.a.setXYZW(i, sin(air * 60 + i) * .5 * k - .06 * (1 - k), 0, i / SW, 0); } swifts.instanceMatrix.needsUpdate = swifts.a.needsUpdate = true; };
  // Storks do not beat their way up: they ride columns of air that rises over warm paving and roofs, round and round without a stroke, and glide off from the top. The columns are real for the player's stork too (HERE.play.warm), and these birds show where they are
  const warm = HERE.play.warm || [], KN = warm.flatMap((c, i) => Array.from({ length: (low ? [10, 5] : [26, 13])[i] ?? 5 }, () => c)), kettle = KN.length && flock(soaring(), KN.length, PLUME, false, FAR); if (kettle) { kettle.frustumCulled = false; G.add(kettle); }
  const ride = ([x, z, R, , y0, y1], i, t) => { const h = (t / 150 + i * .381966) % 1, up = h < .72, e = up ? h / .72 : 1 - (h - .72) / .28, s = up ? 0 : Math.sin((h - .72) / .28 * PI), q = i * 2.399, r = R * (.30 + .22 * ((i * .618) % 1)) + 26 * s, a = -(t * 10.5 / (R * .42) + q); return [x + cos(a) * r + 5 * sin(t * .11 + q), y0 + 22 + (y1 - y0 - 44) * e * e * (3 - 2 * e), z + sin(a) * r + 5 * cos(t * .09 + q)]; };
  let blown = 0; const soar = (dt) => { if (!kettle) return; kettle.visible = U.uSunDir.value.y > .18; if (!kettle.visible) return; blown += dt; KN.forEach((c, i) => { const a = ride(c, i, blown), b = ride(c, i, blown + .1), d = ride(c, i, blown + .2), y1 = Math.atan2(a[0] - b[0], a[2] - b[2]), y2 = Math.atan2(b[0] - d[0], b[2] - d[2]), w = y2 - y1 - TAU * Math.round((y2 - y1) / TAU); ob.position.set(...a); ob.rotation.set(Math.atan2(b[1] - a[1], hypot(b[0] - a[0], b[2] - a[2])) * .6, y1, Math.max(-.7, Math.min(.7, w * 9))); ob.scale.setScalar(2.05); ob.updateMatrix(); kettle.setMatrixAt(i, ob.matrix); const f = Math.max(0, sin(blown * .21 + i * 1.7) - .93) * 14; kettle.a.setXYZW(i, .10 + f * .6 * sin(blown * 9 + i), 0, (i * .37) % 1, 0); }); kettle.instanceMatrix.needsUpdate = true; kettle.a.needsUpdate = true; };
  G.kettle = kettle;
  G.tick = (dt,cam) => {
    wheel(dt); soar(dt); if (cam) NS?.tick(dt, cam);
    cooldown -= dt;
    if (reply && (reply.wait <= 0 || reply.state !== 'home' || !listening())) {
      reply.wait = 0;
      reply = null;
    }
    L.tick(dt,cam);
    PREY.on = false;
    if (!cam) return;
    const P = W.player, c = P.c;
    cat.x = c.p.x; cat.y = c.p.y; cat.z = c.p.z;
    who.length = 0;
    who.push(cat);
    // A running cat scatters birds along its path a fraction of a second early.
    if (P.mode === 'cat' && c.v > 1.6) {
      const lead = .42*(c.v-1.6)*HUNT.lead;
      ahead.x = cat.x-sin(c.yaw)*lead; ahead.y = cat.y; ahead.z = cat.z-cos(c.yaw)*lead;
      who.push(ahead);
    }
    for (const f of W.folk?.figures || []) if (f.x < 60 || f.x > 400) who.push(f);
    let closest = 7;
    for (const flock of F) {
      flock.tick(dt,cam,who);
      if (!flock.visible || P.mode !== 'cat') continue;
      // Use the actual folded wings and positions, the same signals heard by the director.
      const wings = flock.geometry.attributes.iB, m = flock.instanceMatrix.array;
      for (let i=0; i<flock.count; i++) {
        if (wings.getY(i) < .96) continue;
        const j = i*16+12, x = m[j], y = m[j+1], z = m[j+2];
        const d = hypot(x-cat.x,z-cat.z);
        if (d >= closest || Math.abs(y-cat.y) > 2) continue;
        if ((x-cat.x)*sin(c.yaw) + (z-cat.z)*cos(c.yaw) > .6*d) continue;
        closest = d;
        PREY.x = x; PREY.y = y; PREY.z = z; PREY.on = true;
      }
    }
  };
  return Object.assign(G,{sounds:g.sounds,flocks:F});
}

import { strideOf } from '../site/people.js';
// What there is to hear in Marrakech, and where: only positions, movement and moments. The sounds themselves are chosen in src/audio; a kind that has no recording yet is silent. The list for the sound work is docs/audio/MARRAKECH.md.
export function sounds(W) {
  const life = { cats: [], storks: [] }, ears = [], here = { s: { id: 'marrakech' }, g: { life, spots: [], shine: null, ground: (x, z) => W.land.tread(x, z) }, in: () => true, ears: null }, T = () => W.traffic?.T, cars = [], carriages = [], mopeds = [], seen = new Set();
  const take = (g) => { for (const p of g?.sounds || []) if (!seen.has(p)) { seen.add(p); ears.push(p); } }, put = (kind, x, z, y, r, g, name, more) => ears.push({ kind, x, y: y + (W.solid?.base(x, z) || 0), z, r, g, name, ...more });
  const places = { here, spots: [], has: () => false, floor: () => null, carriages, mopeds, cars: () => cars,
    // Keep even passing voices away from the prayer hall and Lalla Zohra.
    // Above the roofs the distant square carries to the lantern.
    quietAt({ x, y, z }) {
      return y < 24 && ((x > -110 && x < 35 && z > -55 && z < 94) || Math.hypot(x - 56, z + 61) < 34);
    },
    // called once when the whole town is there
    settle() {
      for (const g of [W.gardens, W.square, W.wild]) take(g); Object.assign(life, W.wild?.life || {});
      if (W.square) { put('voices', 440, -28, 1.5, 34, .20, 'the square'); put('voices', 446, -88, 1.4, 22, .30, 'tables of the food stalls', { cafe: true }); put('juice', 402, -28, 1.2, 8, .3, 'juice carts, west row'); put('juice', 452, -9, 1.2, 8, .3, 'juice carts, south row'); }
      for (const f of W.folk?.figures || []) if (f.bell) put('sellers', f.x, f.z, 1.3, 9, .4, 'water seller', { of: f });
      put('traffic', 128, -14, .6, 26, .22, 'crossing by the gardens'); put('traffic', 330, 22, .6, 24, .20, 'avenue to the square'); put('traffic', -100, 210, .6, 24, .18, 'road south of the gardens');
      put('birds', 27, -47, .5, 12, .24, 'pigeons at the minaret'); put('birds', 424, -19.5, .5, 11, .20, 'pigeons of the square'); put('birds', -30, 118, 7, 26, .20, 'doves in the palms'); put('buntings', -20, -6, 8, 24, .22, 'house buntings on the old wall'); put('buntings', 418, -70, 7, 22, .18, 'house buntings on the roofs of the square'); put('buntings', 56, -50, 5, 18, .20, 'house buntings by the tomb');
      here.ears = ears; return this; },
    // once a picture: what moves
    update(P) {
      // Use the clock of the visible crowd, including when traffic is disabled.
      const Folk = W.many?.folk?.constructor;
      this.crowdLevel = Folk?.hour?.() ?? .40;
      const t = T(); if (!t) return; cars.length = 0; mopeds.length = 0; let n = 0; const e = W.cam.position; for (const c of t.cars) { if (!c.on || c.type === 'caleche') continue; const x = c.px, z = c.pz, d = Math.hypot(x - e.x, z - e.z); if (d > 90 || c.v < .4) continue; if (c.type === 'car' || c.type === 'bus') cars.push([x, (c.y || 0) + .4, z]); else if (c.kind !== 3) { const o = c.ear ||= { x: 0, y: 0, z: 0, speed: 0 }; o.x = x; o.y = (c.y || 0) + .5; o.z = z; o.speed = c.v; mopeds.push(o); } }
      for (const c of t.caleches) { const o = c.ear ||= { id: 'caleche' + n, horses: { x: 0, y: 0, z: 0 } }; n++; o.x = c.x; o.y = (c.y || 0) + .7; o.z = c.z; o.yaw = c.yaw; o.speed = c.v || 0; o.stride = c.gait.ph; o.length = strideOf(c.v || 0); o.horses.x = c.hx ?? c.x + Math.sin(c.yaw) * 3.4; o.horses.y = (c.hyy ?? c.y ?? 0) + .5; o.horses.yaw = c.hy; o.horses.z = c.hz ?? c.z + Math.cos(c.yaw) * 3.4; o.riding = P?.ferry === c; if (!carriages.includes(o)) carriages.push(o); } } };
  return places;
}

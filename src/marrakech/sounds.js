import { gardenDepth } from './garden-depth.js';
import { strideOf } from '../site/people.js'; import { evening } from './jemaa.js';
// What there is to hear in Marrakech, and where: only positions, movement and moments. The sounds themselves are chosen in src/audio; a kind that has no recording yet is silent. The list for the sound work is docs/audio/MARRAKECH.md.
export function sounds(W) {
  const life = { cats: [], storks: [] }, ears = [], here = { s: { id: 'marrakech' }, g: { life, spots: [], shine: null, ground: (x, z) => W.land.tread(x, z) }, in: () => true, ears: null }, T = () => W.traffic?.T, cars = [], carriages = [], mopeds = [], seen = new Set();
  const take = (g) => { for (const p of g?.sounds || []) if (!seen.has(p)) { seen.add(p); ears.push(p); } }, put = (kind, x, z, y, r, g, name, more) => ears.push({ kind, x, y: y + (W.solid?.base(x, z) || 0), z, r, g, name, ...more });
  function gardens(g) {
    // All thirteen sprays share one fountain slot. The original source already
    // covers the spray at the east end of the canal nearest the minaret.
    const canal = g.sounds.find(p => p.name === 'canal');
    for (const [x,y,z] of g.jets) {
      if (x > -200 || !canal || Math.hypot(x-canal.x,z-canal.z) < 2) continue;
      ears.push({ ...canal, x, y:y+.3, z });
    }
    // Quiet basins west of the gardens, away from the dry basin and the jets.
    for (const [x,z] of [[-317,66.7],[-239.3,91.4],[-151,125.8]])
      put('ripple',x,z,.35,6,.11,'park pool',{ rimHeight:.32 });
    for (const [x,z] of [[-38,160],[-58,110],[-15,173],[-130,36],[-173,129],[-267,74]])
      put('nightfall',x,z,.35,21,.10,'crickets in the grass');

    // The west end is out of earshot of the old wall.
    put('buntings',-228,61,5,30,.14,'buntings by the canal');
    put('buntings',-301,77,5,30,.13,'buntings above the pool');
    // One bird in the orange trees beside the fountain path, well above the cat.
    const orange = g.trees.find(([kind,x,z])=>kind==='orange' && Math.hypot(x+36,z-160)<17);
    if (orange) put('buntings',orange[1],orange[2],orange[3]*.75,16,.13,'orange trees by the fountain');
    // One crown per grove. Keep the rustle above the cat and below a high flight.
    const groves = [];
    for (const [kind,x,z,h] of g.trees) {
      if (!['fan','date','date2'].includes(kind) || h < 7 || Math.hypot(x,z) > 370) continue;
      if (groves.some(([a,b]) => Math.hypot(a-x,b-z) < 32)) continue;
      groves.push([x,z]);
      put('fronds',x,z,h*.85,16,.15,'palm crown');
    }
  }
  function market(square) {
    put('voices',440,-28,1.5,34,.20,'the square');
    put('voices',446,-88,1.4,22,.30,'tables of the food stalls',{ cafe:true, eve:1 });
    // The first four grills come from square.sounds. Follow the remaining
    // plumes too, and place the presses at the actual carts in both rows.
    for (const [x,y,z] of square.fires.slice(4))
      ears.push({ kind:'grill', x,y,z, r:9, g:.26, name:'grill', eve:1 });
    for (const [x,z,a,kind] of square.vendors) if (kind === 'juice')
      put('juice',x+.82*Math.sin(a),z+.82*Math.cos(a),1.5,8,.30,'juice cart',{ lever:x });

    // Café chairs face their tables, 64 cm away. Reunite chairs of the same
    // table, then keep the service on the terrace and floor it belongs to.
    const terraces = [];
    for (const [sx,sz,,a,y] of square.seats) {
      if (y === undefined) continue; // food stalls
      const x = sx+.64*Math.sin(a), z = sz+.64*Math.cos(a);
      let cafe = terraces.find(p => Math.abs(p.y-y-1.3)<.4 && Math.hypot(p.x-x,p.z-z)<9);
      if (!cafe) {
        cafe = { kind:'voices', x,y:y+1.3,z, r:9, g:.22, name:'cafe terrace', cafe:true, tables:[] };
        terraces.push(cafe); ears.push(cafe);
      }
      if (!cafe.tables.some(t => Math.hypot(t.x-x,t.z-z)<.1)) cafe.tables.push({ x,y:y+.82,z });
    }
  }
  const parks = (W.site?.plots || []).filter(([kind])=>kind==='garden' || kind==='park').map(([,ring])=>ring);
  const places = { here,
    gardenAt(ear) {
      return W.gardens ? gardenDepth(parks,ear,W.land.heightAt(ear.x,ear.z)) : 0;
    },
    spots: [], has: () => false, floor: () => null, carriages, mopeds, cars: () => cars,
    // Keep even passing voices away from the prayer hall and Lalla Zohra.
    // Above the roofs the distant square carries to the lantern.
    quietAt({ x, y, z }) {
      return y < 24 && ((x > -110 && x < 35 && z > -55 && z < 94) || Math.hypot(x - 56, z + 61) < 34);
    },
    // called once when the whole town is there
    settle() {
      ears.length = 0; seen.clear();
      for (const g of [W.gardens, W.square, W.wild]) take(g); Object.assign(life, W.wild?.life || {});
      if (W.gardens) gardens(W.gardens);
      if (W.square) market(W.square);
      const cast = W.folk?.figures || [];
      this.dancer = cast.find(f=>f.dance);
      this.listeners = cast.filter(f=>f.claps==='gnaoua').map(f=>({ x:f.x,y:f.y+1.16,z:f.z }));
      // the front rows of the other circles keep the time of their own musicians
      this.rows = [['snakes',132],['drums',112]].map(([id,bpm])=>({ id, bpm, at: cast.filter(f=>f.claps===id).map(f=>({ x:f.x,y:f.y+1.16,z:f.z })) }));
      for (const f of cast) if (f.bell) put('sellers', f.x, f.z, 1.3, 9, .4, 'water seller', { of: f });
      put('traffic', 128, -14, .6, 26, .22, 'crossing by the gardens'); put('traffic', 330, 22, .6, 24, .20, 'avenue to the square'); put('traffic', -100, 210, .6, 24, .18, 'road south of the gardens');
      // Traffic beyond the gardens, with just one stereo image at a time.
      for (const [x,z] of [[128,-14],[-100,210],[-305,131],[275,27]])
        put('avenue',x,z,2,91,.09,'city beyond the gardens');
      put('avenue',770,-250,24,90,.05,'the town beyond the souks');   // their lanes: src/audio/places.js
      // Ground pigeons are voiced at their animated positions by Director.
      put('birds', -30, 118, 7, 26, .20, 'doves in the palms'); put('buntings', -20, -6, 8, 24, .22, 'house buntings on the old wall'); put('buntings', 418, -70, 7, 22, .18, 'house buntings on the roofs of the square'); put('buntings', 56, -50, 5, 18, .20, 'house buntings by the tomb');
      this.open = null; this.evening(); return this; },
    // the kitchens are heard only while they stand there
    evening() { const open = evening(); if (open !== this.open) { this.open = open; here.ears = open ? ears : ears.filter(p => !p.eve); } },
    // once a picture: what moves
    update(P) {
      // Use the clock of the visible crowd, including when traffic is disabled.
      const Folk = W.many?.folk?.constructor;
      this.crowdLevel = Folk?.hour?.() ?? .40;
      if (here.ears) this.evening();
      const t = T(); if (!t) return; cars.length = 0; mopeds.length = 0; let n = 0; const e = W.cam.position; for (const c of t.cars) { if (!c.on || c.type === 'caleche') continue; const x = c.px, z = c.pz, d = Math.hypot(x - e.x, z - e.z); if (d > 90 || c.v < .4) continue; if (c.type === 'car' || c.type === 'bus') cars.push([x, (c.y || 0) + .4, z]); else if (c.kind !== 3) { const o = c.ear ||= { x: 0, y: 0, z: 0, speed: 0 }; o.x = x; o.y = (c.y || 0) + .5; o.z = z; o.speed = c.v; mopeds.push(o); } }
      for (const c of t.caleches) { const o = c.ear ||= { id: 'caleche' + n, horses: { x: 0, y: 0, z: 0 } }; n++; o.x = c.x; o.y = (c.y || 0) + .7; o.z = c.z; o.yaw = c.yaw; o.speed = c.v || 0; o.stride = c.gait.ph; o.length = strideOf(c.v || 0); o.horses.x = c.hx ?? c.x + Math.sin(c.yaw) * 3.4; o.horses.y = (c.hyy ?? c.y ?? 0) + .5; o.horses.yaw = c.hy; o.horses.z = c.hz ?? c.z + Math.cos(c.yaw) * 3.4; o.riding = P?.ferry === c; if (!carriages.includes(o)) carriages.push(o); } } };
  return places;
}

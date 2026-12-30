// What there is to hear in the ruin, and where; same form as src/bahia/sounds.js. Under the ground it is still: drops, and what comes down the shafts.
export function sounds(W) {
  const life = { cats: [], storks: [] }, ears = [], here = { s: { id: 'badi' }, g: { life, spots: [], shine: null, ground: (x, z) => W.land.tread(x, z) }, in: () => true, ears: null }, put = (kind, x, z, y, r, g, name, more) => ears.push({ kind, x, y, z, r, g, name, ...more });
  return { here, spots: [], has: () => false, floor: () => null, carriages: [], mopeds: [], cars: () => [], quietAt: () => true,
    settle() {
      ears.length = 0; for (const p of W.garden?.sounds || []) ears.push(p); for (const p of W.wildEars || []) ears.push(p); Object.assign(life, W.life || {}); this.dancer = null; this.listeners = []; this.rows = [];
      for (const [x, z] of [[-27, -34], [27, -34], [-27, 34], [27, 34]]) { put('birds', x, z, 1, 16, .20, 'bulbuls in the orange trees'); put('buntings', x + 8, z - 6, 1, 12, .18, 'house buntings in the orange trees'); put('nightfall', x, z, -2, 16, .13, 'crickets in the sunken garden'); }
      put('birds', 34, 51.5, -2, 9, .22, 'bulbuls at the way out of the vaults'); put('birds', 0, -64, 6, 11, .18, 'sparrows in the green pavilion'); put('birds', 0, 56, 8, 14, .16, 'doves on the south wall'); put('birds', -59, 0, 9, 13, .16, 'doves on the west pavilion'); put('fronds', -6.6, 14.4, 12, 12, .18, 'tall palm'); put('avenue', -130, 90, 22, 90, .06, 'the city beyond the walls', { beyond: true }); put('avenue', 120, -110, 22, 90, .055, 'the city beyond the walls', { beyond: true }); here.ears = ears; return this; },
    evening() {}, update() { this.crowdLevel = 0; } };
}

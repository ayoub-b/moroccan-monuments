// What there is to hear in the palace, and where. Same form as marrakech/sounds.js: only positions and moments; the sounds themselves are chosen in src/audio.
export function sounds(W) {
  const life = { cats: [], storks: [] }, ears = [], here = { s: { id: 'bahia' }, g: { life, spots: [], shine: null, ground: (x, z) => W.land.tread(x, z) }, in: () => true, ears: null }, put = (kind, x, z, y, r, g, name, more) => ears.push({ kind, x, y, z, r, g, name, ...more });
  return { here, spots: [], has: () => false, floor: () => null, carriages: [], mopeds: [], cars: () => [], quietAt: () => true,
    settle() {
      ears.length = 0; for (const p of W.garden?.sounds || []) ears.push(p); Object.assign(life, W.life || {}); this.dancer = null; this.listeners = []; this.rows = [];
      put('birds', -20, -44, 6, 15, .20, 'doves in the garden'); put('birds', 18, 14, 8, 16, .16, 'doves on the roof of the great court'); put('buntings', -4, -30, 5, 13, .22, 'house buntings in the orange trees'); put('buntings', -84, 1, 5, 11, .20, 'house buntings in the small garden'); put('buntings', -22, 13, 5, 12, .16, 'house buntings under the gallery'); put('buntings', 24, -11, 5, 12, .16, 'house buntings under the gallery');
      put('fronds', -21.5, -48, 8, 11, .16, 'palm crown'); put('fronds', -1.3, -26, 9, 11, .16, 'palm crown'); put('nightfall', -18, -30, .4, 12, .12, 'crickets in the garden'); put('nightfall', -84, 1, .4, 9, .10, 'crickets in the small garden'); put('avenue', -150, 60, 22, 90, .06, 'the city beyond the walls', { beyond: true }); put('avenue', 90, -40, 22, 90, .055, 'the city beyond the walls', { beyond: true }); here.ears = ears; return this; },
    evening() {}, update() { this.crowdLevel = 0; } };
}

import { player, dwellers, esplanade, flocks } from '../core/beings.js'; import { underfoot } from './underfoot.js';
// What the sound engine can know about Rabat (core/acoustics.js). A district brings its own rooms, doors and trades (g.rooms, g.doors, g.works) and takes them away again; its walls go with the solids.
const T = [47.3, 200.9], TY = 3.4;
// the hall of the mausoleum: north door wide open, east and west with half their leaves folded, south shut (tomb.js)
const hall = (h) => ({ rooms: [{ id: 'mausoleum', name: 'hall of the mausoleum', ring: [[h.x0, h.z0], [h.x1, h.z0], [h.x1, h.z1], [h.x0, h.z1]], floor: h.y0, ceiling: 17.8, walls: 'marble', floorIs: 'marble', ceilingIs: 'wood' }], doors: [['north', 0, -8.35, 0, -1, 1], ['south', 0, 8.35, 0, 1, 0], ['east', 4.7, 0, 1, 0, .5], ['west', -4.7, 0, -1, 0, .5]].map(([n, x, z, nx, nz, open]) => ({ id: 'mausoleum ' + n, x: T[0] + x, y: TY, z: T[1] + z, nx, nz, width: 1.68, height: 4.2, deep: .4, open, joins: ['mausoleum', 'outside'] })) });
export const rabat = { key: (w) => `${!!w.full}${w.places?.here?.s.id}${!!w.solid?.hall}${w.sound?.basins.length}`,
  parts(w) {
    const h = w.places?.here, g = h?.g, H = w.solid?.hall && w.tomb ? hall(w.tomb.hall) : {}, water = (o) => ({ id: `fountain ${Math.round(o.x)} ${Math.round(o.z)}`, x: o.x, y: o.y, z: o.z, radius: o.r, name: o.name || 'fountain', kind: o.kind === 'water' ? 'spring' : 'fountain', running: true });
    return [h && { name: null, rooms: g.rooms, doors: g.doors, works: (g.works || []).map((o) => ({ ...o, when: () => w.guests !== false })), animals: () => [...dwellers(g.life), ...flocks(g.flocks)] },
      { ...H, name: () => (h && h.in(w.cam.position.x, w.cam.position.z) ? h.s.id : 'tower'), fountains: (w.sound?.basins || []).filter((o) => o.g > 0).map(water), animals: () => [...player(w), ...esplanade(w.birds)], ground: (p) => (w.solid.level(p.x, p.z, p.y + .1) !== null ? 'water' : w.solid.hall && inside(w.solid.hall, p) ? 'marble' : underfoot(w, p)) }]; } };
const inside = (h, p) => p.x > h.x0 && p.x < h.x1 && p.z > h.z0 && p.z < h.z1 && p.y > h.y0 - .3 && p.y < h.y1;

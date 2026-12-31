// A city is one place, even where it is told on several pages. The Koutoubia, the Bahia and El Badi were cut from the same map, each in its own axes: here is how they lie to one another, what one sees from the air and in which direction, and how an animal is handed from one page to the next.
import { HERE } from './here.js';
const RAD = Math.PI / 180;
// where the middle of the Koutoubia lies in the axes of each page, and by how many degrees those are turned against its own
export const FRAME = { marrakech: [0, 0, 0], bahia: [-992.8, -565.5, 5.2], badi: [-511.6, -808.7, 6.15] };
// a point and a heading of one page, as another page of the same city counts them
export function move(from, to, [x, y, z], yaw = 0) {
  if (from === to || !FRAME[from] || !FRAME[to]) return { p: [x, y, z], yaw }; const [a, b, t] = FRAME[from], c = Math.cos(t * RAD), s = Math.sin(t * RAD), u = x - a, v = z - b, X = u * c - v * s, Z = u * s + v * c, [A, B, T] = FRAME[to], C = Math.cos(T * RAD), S = Math.sin(T * RAD);
  return { p: [A + X * C + Z * S, y, B - X * S + Z * C], yaw: yaw + (T - t) * RAD };
}
// How near one has to be for a monument's own page to take over: [x, z, metres] in the axes of the Koutoubia. The circles never touch: whoever has just been handed over is far from the next one
export const ZONE = { marrakech: [0, 0, 620], bahia: [887, 644.5, 250], badi: [422, 858.9, 250] };
const PART = { marrakech: 'koutoubia', bahia: 'bahia', badi: 'badi' }, E = import.meta.env || {}, DEV = !!E.DEV;
export const URLS = { marrakech: E.VITE_KOUTOUBIA || (DEV ? './marrakech.html' : '../koutoubia/'), bahia: E.VITE_BAHIA || (DEV ? './bahia.html' : '../bahia/'), badi: E.VITE_BADI || (DEV ? './badi.html' : '../badi/') };
const L = (en, fr, ar) => ({ en, fr, ar });
export const NAME = { marrakech: L('The Koutoubia', 'La Koutoubia', 'الكتبية'), bahia: L('The Bahia Palace', 'Le palais de la Bahia', 'قصر الباهية'), badi: L('El Badi Palace', 'Le palais El Badi', 'قصر البديع') };
// the other monuments of this city that have a page of their own
export const SISTERS = FRAME[HERE.id] ? Object.keys(FRAME).filter((k) => k !== HERE.id).map((id) => ({ id, part: PART[id], url: URLS[id], name: NAME[id] })) : [];
// What a stork is shown from above: [name of the place, x, height of the sign, z, how near it says nothing any more]. Marrakech in the axes of the Koutoubia, with the page each belongs to
const SEEN = {
  rabat: [['tower', 0, 50, 0, 90], ['mausoleum', 47.3, 24, 200, 70], ['kasbah', -853, 26, -1228, 190], ['chellah', -590, 34, 1850, 190], ['rouah', -1757, 34, 568, 110], ['theatre', 718, 24, 186, 150], ['m6', 1270, 250, 1180, 330], ['sale', 120, 10, -1150, 420]],
  marrakech: [['marrakech', 0, 72, 0, 90, NAME.marrakech], ['jemaa', 458, 14, -20, 90, L('Jemaa el-Fna', 'Jemaa el-Fna', 'جامع الفنا')], ['souks', 676, 14, -170, 70, L('The souks', 'Les souks', 'الأسواق')], ['bahia', 887, 18, 644.5, 80, NAME.bahia], ['badi', 422, 18, 858.9, 95, NAME.badi]],
};
export const signs = (PLACES) => (HERE.city === 'rabat' ? SEEN.rabat.map(([id, x, y, z, r]) => ({ id, p: [x, y, z], r, name: PLACES.find((p) => p[0] === id)?.[5] })).filter((s) => s.name) : SEEN.marrakech.map(([id, x, y, z, r, name]) => ({ id, p: move('marrakech', HERE.id, [x, y, z]).p, r, name })));
// Which page a stork at this point belongs to, if not to this one: it must have come near the other monument and still be heading for it
export function next(p, yaw = null) {
  if (!SISTERS.length) return null; const [x, , z] = move(HERE.id, 'marrakech', [p.x, p.y, p.z]).p, h = yaw === null ? null : move(HERE.id, 'marrakech', [0, 0, 0], yaw).yaw;
  let best = null; for (const s of SISTERS) { const [a, b, r] = ZONE[s.id], dx = a - x, dz = b - z, d = Math.hypot(dx, dz), ahead = h === null ? 1 : (-Math.sin(h) * dx - Math.cos(h) * dz) / (d || 1); if (!best || d - r < best.left) best = { s, left: d - r, ahead, d }; } return best;
}
// The Koutoubia is shown on a day in late February, the two palaces in early April, for which their light was traced. The clock is moved so that the sun stands as high as it did a moment ago; round noon it is high on both days and the clock stays
const high = (h, H) => Math.sin(H.lat * RAD) * Math.sin(H.decl * RAD) + Math.cos(H.lat * RAD) * Math.cos(H.decl * RAD) * Math.cos((h - 12) * 15 * RAD);
export function clock(h, from, to = HERE) { const s = high(h, from), c = (s - Math.sin(to.lat * RAD) * Math.sin(to.decl * RAD)) / (Math.cos(to.lat * RAD) * Math.cos(to.decl * RAD)); if (Math.abs(h - 12) > 8.2 || Math.abs(h - 12) < 3 || Math.abs(c) > .985 || from.decl === to.decl) return h; const a = Math.acos(c) / 15 / RAD; return h > 12 ? 12 + a : 12 - a; }
// the links on the title page: the same words on every page, whichever way one goes
export const GO = { marrakech: L('Go to the Koutoubia', 'Aller à la Koutoubia', 'إلى الكتبية'), bahia: L('Go to the Bahia Palace', 'Aller au palais de la Bahia', 'إلى قصر الباهية'), badi: L('Go to El Badi Palace', 'Aller au palais El Badi', 'إلى قصر البديع'), rabat: L('Go to the Hassan Tower in Rabat', 'Aller à la tour Hassan, à Rabat', 'إلى صومعة حسان بالرباط') };
const RABAT = E.VITE_RABAT || (DEV ? './' : '../hassan/');
export const twins = (lang) => [...SISTERS.map((s) => [s.url, GO[s.id][lang], s.part]), [RABAT, GO.rabat[lang], 'hassan']];

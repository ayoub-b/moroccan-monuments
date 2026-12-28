import { THREE } from './kit.js'; import { peopleSteps, loop, POSE, HOLD, S, Bod, torsoW } from '../site/people.js'; import { spot } from './caleche.js';
// Who is there, close enough to look at: the drivers and their horses, the ones they drive, and further on the people of the square.
const { sin, cos, PI, atan2, floor } = Math, hx = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, hsh = (a, b = 0) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };
// bay, dark bay, grey, chestnut, black, white: pt = how grey, pl 2 = coloured with black legs and mane, 1 = coloured all over
const COATS = [{ low: '#a2602f', pl: 2, pt: .06 }, { low: '#7a4326', pl: 2, pt: .05, blaze: 1 }, { low: '#000', pl: 0, pt: .72 }, { low: '#b06a38', pl: 1, pt: .1, blaze: 1 }, { low: '#4a3226', pl: 2, pt: .02 }, { low: '#000', pl: 0, pt: .94 }, { low: '#8c5230', pl: 2, pt: .06 }, { low: '#000', pl: 0, pt: .45 }], PAIR = [[2, 5], [0, 6], [1, 4], [5, 2], [3, 0], [4, 4], [7, 2], [6, 0], [5, 5], [1, 3], [0, 1]];
export function castSteps(W, { solid, traffic, low }) {
  const cast = ({ add, look, DJ }) => {
    for (const c of traffic?.caleches || []) {
      const P = PAIR[c.coat % PAIR.length], wool = ['#8e1519', '#1d3f86', '#b5211c', '#7b1b2b', '#c98a16'][c.coat % 5]; P.forEach((k, j) => { const s = j ? -.47 : .47, g = { get v() { return c.gait.v; }, get ph() { return c.gait.ph + j * .43; } }; add({ root: (t, o) => { o[0] = c.hx + cos(c.hy) * s; o[1] = c.hyy; o[2] = c.hz - sin(c.hy) * s; o[3] = c.hy; o[4] = 0; return o; }, body: 'draft', kind: 6, top: [.05, .04, .035], ...COATS[k], blaze: COATS[k].blaze || 0, acc: wool, gait: g }); });
      const sit = (x, y, z, face = 0) => ({ root: (t, o) => { spot(c, x, y, z, o); o[3] = c.yaw + face; o[4] = 0; return o; }, sit: 1 }), i = c.coat;
      const man = add({ ...sit(.20, 1.0, 1.10), seat: .395, h: 1.72 + .06 * hsh(i, 1), body: ['m1', 'm4', 'm1', 'm2'][i % 4], head: ['m6', 'm5', 'm6', 'm1'][i % 4], kind: [1, 5, 1, 2][i % 4], top: ['#39424c', '#5b4a3c', '#c9c2b4', '#26292f'][i % 4], low: '#2b2d33', acc: ['#2a2622', '#8e1519', '#4a3a2a', '#2a2622'][i % 4], skin: 3 + i % 3, beard: .8, hair: i % 3 ? 0 : 4, pose: POSE.lap, slump: .16, legs: [[.13, .085, .50, .12, 0, .10], [-.13, .085, .53, -.10, 0, .10]] }); man.look = look([null, null, (() => { const h = [0, 0, 0]; return Object.defineProperties(h, { 0: { get: () => c.hx }, 1: { get: () => c.y + 1.7 }, 2: { get: () => c.hz } }); })()], 5);
      if (c.moving && !c.tour || i === 6) { const on = (x, o) => add({ ...sit(x, .612, -.34), seat: .375, pose: POSE.lap, slump: -.10, legs: [[.12, .085, .50, .12, 0, .10], [-.12, .085, .46, -.10, 0, .10]], ...o }), a = on(.27, { h: 1.76, body: 'm3', head: 'm4', kind: 5, top: '#a8b0a0', low: '#474d3f', skin: 0, hair: 6, shoe: '#6a625a', dark: 0 }), b = on(-.27, { h: 1.66, body: 'f3', head: 'w4', kind: 5, fem: 1, top: '#c96f4a', low: '#cfc7b6', skin: 0, hair: 3, acc: '#d8c8a0', shoe: '#c7bba6', dark: 0 }); a.look = look([[0, 34, 0], null, b], 4); b.look = look([[0, 40, 0], a, null], 4.5); }
    }
    W?.cast?.({ add, look, DJ, loop });
  };
  return peopleSteps(W.site, solid, { cast, props: PROPS });
}
const PROPS = {};

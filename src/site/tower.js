import * as THREE from 'three';
import { Mesher, fbm, rand } from '../core/geo.js';
import { castIn, proxy } from '../core/shade.js';
import { ashlar, marble, metal, dark, wood, pise } from './stone.js';
const FOOT = [-12, -9, 9, 9], HW = 8, TOP = 43.9, LEDGES = [14.05, 26.85];
const cap = (M, x, y, z, r, h, s = 1) => {               // column with base, tapering shaft and a leafy capital
  M.at(new THREE.Matrix4().makeTranslation(x, y, z));
};
export function engaged(M, x, z, y0, y1, r, ch, seg = 14) {
  M.at(new THREE.Matrix4().makeTranslation(x, 0, z)); const y = y1 - ch, R = r;
  M.lathe([[R * 1.5, y0, .7], [R * 1.5, y0 + R * .5], [R * 1.22, y0 + R * .7, .8], [R * 1.32, y0 + R * 1.05], [R, y0 + R * 1.35, .8], [R * .93, y - R * .5], [R * 1.14, y - R * .3], [R * 1.14, y - R * .05], [R * .95, y, .7], [R * 1.0, y + ch * .22, .85], [R * 1.28, y + ch * .42], [R * 1.12, y + ch * .46, .7], [R * 1.2, y + ch * .62, .85], [R * 1.55, y + ch * .78], [R * 1.4, y + ch * .8, .7]], seg);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .39, c = Math.cos(a), s = Math.sin(a); M.at(new THREE.Matrix4().makeRotationY(-a).setPosition(x + c * R * 1.02, y + ch * .16, z + s * R * 1.02)); M.lathe([[.001, -ch * .14], [R * .34, 0], [R * .4, ch * .2], [R * .22, ch * .36], [.001, ch * .4]], 6); }
  M.at(new THREE.Matrix4().makeTranslation(x, 0, z)); const w = R * 1.62; M.box(-w, y1 - ch * .2, -w, w, y1, w);
}
export function carve(M, f, HWx = HW, back = true) {      // nested cuts -> front faces at each depth and the sides between them
  const D = f.depths, ao = (d, base) => Math.max(.22, 1 - Math.min(.78, (d - base) * 1.5));
  f.caps.forEach((ps, k) => { const d = D[k]; for (const p of ps) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const r = p[0]; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); } const small = Math.max(x1 - x0, y1 - y0) < 1.5; const sd = M.seed; if (d > .05 && d < 1.2 && (small || (y1 > 36 && d < .2 && y0 > 28))) M.seed = 9; M.poly(p, -d, d > 1.2 ? .12 : small && d > .13 ? ao(d, 0) : d > .3 ? .86 : 1); M.seed = sd; } });
  f.rims.forEach((ps, k) => { const a = D[k], b = D[k + 1]; for (const p of ps) for (let i = 0; i < p.length; i++) { const r = p[i]; let per = 0; for (let j = 0; j < r.length; j += 2) { const n = (j + 2) % r.length; per += Math.hypot(r[n] - r[j], r[n + 1] - r[j + 1]); } const t = per < 9 ? 1 : .5; M.rim(r, -a, -b, i === 0, 1 - a * t * .9, 1 - Math.min(.7, b * t * 1.3)); } });
}
export function tower(F) {
  const g = new THREE.Group(), faces = []; let S; const MB = new Mesher(), ZN = new Mesher(), DK = new Mesher(), WD = new Mesher(), RB = new Mesher(); g.name = 'tower';
  const turn = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };
  for (const n in turn) { S = new Mesher(); faces.push(S);
    const m = new THREE.Matrix4().makeRotationY(turn[n]).multiply(new THREE.Matrix4().makeTranslation(0, 0, HW)); S.at(m); S.seed = turn[n]; carve(S, F[n]);
    S.at(m); if (n !== 'south') S.quad([-HW, -7.5, 0], [HW, -7.5, 0], [HW, -.5, 0], [-HW, -.5, 0], [-HW, -7.5, HW, -7.5, HW, -.5, -HW, -.5]);
    for (const [x, y0, y1, r, mt, ch] of F[n].cols) { const T = mt === 'marble' ? MB : S; const z = mt === 'marble' ? -.26 : y0 < 14 ? -.16 : -.24; const keep = T.at; const v = new THREE.Matrix4(); T.at = function (q) { return keep.call(T, q ? v.multiplyMatrices(m, q) : m); }; engaged(T, x, z, y0, y1, r, ch, mt === 'marble' ? 18 : 12); T.at = keep; }
    ZN.at(m); for (const y of LEDGES) for (const [a, b] of [[-HW - .06, -5.35], [-5.3, 5.3], [5.35, HW + .06]]) { ZN.box(a, y - .02, -.05, b, y + .05, .11); ZN.box(a, y - .07, .085, b, y - .02, .11); }
    for (const [a, b] of [[-HW - .08, -5.4], [5.4, HW + .08]]) { ZN.box(a, TOP - .01, -2.6, b, TOP + .05, .12); ZN.box(a, TOP - .09, .09, b, TOP - .01, .12); }
    // broken crest over the lattice, a few stones high
    S.at(m); const r = rand(Math.round(turn[n] * 100) + 9); let x = -5.4; while (x < 5.35) { const w = Math.min(.42 + r() * .55, 5.4 - x), h = .06 + .34 * Math.max(0, .5 + fbm(x * .8, turn[n] * 9, 2, 3) * 1.4) * r() + .04; S.box(x, TOP - .02, -.62 - r() * .4, x + w, TOP + h, -.09 - r() * .05, 'b'); x += w; }
  }
  // roof: ramp round a central core, open to the sky; low parapet, mast
  S = new Mesher(); S.seed = 5; S.box(-7.9, 42.2, -7.9, 7.9, 42.7, 7.9, 'bsnew'); for (const [a, b, c, d] of [[-7.99, 5.1, 7.99, 7.9], [-7.99, -7.9, 7.99, -5.1], [-7.99, -5.1, -5.3, 5.1], [5.3, -5.1, 7.99, 5.1]]) S.box(a, 42.6, b, c, TOP, d, 'b');
  S.box(-2.7, 42.6, -2.7, 2.7, 44.35, 2.7, 'b'); S.box(-1.1, 44.3, -1.1, 1.1, 44.75, 1.1, 'b'); DK.box(-.55, 42.7, 2.66, .55, 44.1, 2.74, 'b');
  ZN.at(new THREE.Matrix4().makeTranslation(0, 44.7, 0)); ZN.lathe([[.07, 0], [.05, 2.2], [.025, 2.25], [.02, 4.4], [.001, 4.45]], 8); ZN.at(null);
  // doors
  WD.box(-.72, .02, 6.95, .72, 3.0, 7.02); for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) ZN.box(-.56 + i * .28 - .02, .3 + j * .27, 7.02, -.56 + i * .28 + .02, .34 + j * .27, 7.045);
  // stump of the mosque's north wall, bonded into the west face, and its scar on the east face
  const stub = (sx, L, H, seed) => { const r = rand(seed); for (let k = 0; k < 14; k++) { const y0 = H * k / 14, y1 = H * (k + 1) / 14 + .02, f = k / 14, len = L * (f < .62 ? 1 : f < .74 ? .82 : f < .88 ? .52 : .3); let z = -2.6; while (z < -.02) { const z1 = Math.min(0, z + .5 + r() * .5), x1 = HW + len - r() * .16, X0 = HW - .1; S.box(sx > 0 ? X0 : -x1, y0 - (k ? .02 : 1), -z1 + r() * .03, sx > 0 ? x1 : -X0, y1 + (r() < .2 ? .06 : 0), -z - r() * .03, 'b'); z = z1; } } }; S.seed = 3; stub(-1, 3.1, 7.2, 21); stub(1, .55, 3.4, 8);
  const st = ashlar(); g.add(proxy(-8, -6, -8, 8, TOP, 8, FOOT)); for (const [M, mt] of [...faces.map((f) => [f, st]), [S, st], [MB, marble()], [ZN, metal([.62, .62, .58], .55, .35)], [DK, dark()], [WD, wood()]]) { if (!M.i.length) continue; const q = new THREE.Mesh(M.geometry(), mt); q.castShadow = q.receiveShadow = true; g.add(castIn(q, 1, 0, FOOT)); }
  return g;
}

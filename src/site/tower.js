import { Carving } from '../core/carving.js';
import { whole } from '../core/steps.js';
import * as THREE from 'three';
import { Mesher, fbm, rand } from '../core/geo.js';
import { castIn, proxy } from '../core/shade.js';
import { LOD } from './esplanade.js'; import { relief } from './relief.js'; import { ashlar, marble, metal, dark, wood, pise } from './stone.js';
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
  const D = f.depths, ao = (d, y) => (y > 29 ? (d > .7 ? .10 : d > .4 ? .50 : .95) : d === .95 ? .8 : d > .82 ? .34 : d > .7 ? .5 : d > .4 ? .85 : .95);   // cast shadows do the rest
  f.caps.forEach((ps, k) => { const d = D[k]; for (const p of ps) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const r = p[0]; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); } const small = Math.max(x1 - x0, y1 - y0) < 1.5; const sd = M.seed; if (d > .05 && d < 1.2 && (small || (y1 > 36 && d < .2 && y0 > 28))) M.seed = 9; M.poly(p, -d, d > 1.2 ? .12 : small && d > .13 ? ao(d, y1) : d > .3 ? .92 : 1); M.seed = sd; } });
  f.rims.forEach((ps, k) => { const a = D[k], b = D[k + 1]; for (const p of ps) for (let i = 0; i < p.length; i++) { const r = p[i]; let per = 0; for (let j = 0; j < r.length; j += 2) { const n = (j + 2) % r.length; per += Math.hypot(r[n] - r[j], r[n + 1] - r[j + 1]); } const t = per < 9 ? 1 : .8; M.rim(r, -a, -b, i === 0, 1 - Math.min(.6, a * t * .7), 1 - Math.min(.86, b * t * 1.35)); } });
}
export const tower = (F) => whole(towerSteps(F));
export function* towerSteps(F) {
  relief(F); yield; const g = new THREE.Group(), faces = [], RF = new Mesher(); let S; const MB = new Mesher(), ZN = new Mesher(), DK = new Mesher(), WD = new Mesher(), RB = new Mesher(); g.name = 'tower';
  const turn = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };
  for (const n in turn) for (const lo of [0, 1]) { S = new Carving(lo ? F[n + '_lo'] : F[n]); faces.push(S);
    const m = new THREE.Matrix4().makeRotationY(turn[n]).multiply(new THREE.Matrix4().makeTranslation(0, 0, HW)); S.at(m); S.seed = turn[n]; yield; carve(S, lo ? F[n + '_lo'] : F[n]); S.quad([-6.2, 0, -1.74], [6.2, 0, -1.74], [6.2, 43.2, -1.74], [-6.2, 43.2, -1.74], null, [.04, .04, .04, .04]);   // a dark plate behind the carving, so that no sky shows through a hairline crack
   
    yield; S.at(m); if (n !== 'south') S.quad([-HW, -7.5, 0], [HW, -7.5, 0], [HW, -.5, 0], [-HW, -.5, 0], [-HW, -7.5, HW, -7.5, HW, -.5, -HW, -.5]);
    for (const [x, y0, y1, r, mt, ch, zc] of F[n].cols) { if (lo && mt === 'marble') continue; const T = mt === 'marble' ? MB : S; const z = zc ?? (mt === 'marble' ? -.26 : y0 < 14 ? -.16 : -.24); const keep = T.at; const v = new THREE.Matrix4(); T.at = function (q) { return keep.call(T, q ? v.multiplyMatrices(m, q) : m); }; engaged(T, x, z, y0, y1, r, ch, mt === 'marble' ? 18 : lo ? 5 : 12); T.at = keep; }
    if (!lo) ZN.at(m); if (!lo) for (const y of LEDGES) for (const [a, b] of [[-HW - .06, -5.35], [-5.3, 5.3], [5.35, HW + .06]]) { ZN.box(a, y - .02, -.05, b, y + .05, .11); ZN.box(a, y - .07, .085, b, y - .02, .11); }
    if (!lo) for (const [a, b] of [[-HW - .08, -5.4], [5.4, HW + .08]]) { ZN.box(a, TOP - .01, -.40, b, TOP + .05, .12); ZN.box(a, TOP - .09, .09, b, TOP - .01, .12); }
    // the broken upper edge of the net, a wall seven hands thick, closed at the back
    const q = F[n].crest, back = []; RF.seed = turn[n]; RF.at(m); RF.rim(q, -.10, -.70, false, 1, .9); for (let k = q.length - 2; k >= 0; k -= 2) back.push(-q[k], q[k + 1]); RF.at(m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI))); RF.poly([back], .70, .9); RF.at(null);   // kept with the roof: it is seen from behind when its face is not drawn
  }
  yield;
  // roof: ramp round a central core, open to the sky; low parapet, mast
  S = RF; S.seed = 5; S.box(-7.3, 42.2, -7.3, 7.3, 42.7, 7.3, 'bsnew'); const back = [[-7.3, 5.1, 7.3, 7.3], [-7.3, -7.3, 7.3, -5.1], [-7.3, -5.1, -5.3, 5.1], [5.3, -5.1, 7.3, 5.1]], piers = [1, -1].flatMap((x) => [1, -1].flatMap((z) => [[5.33, 7.3, 7.99, 7.9], [7.3, 5.33, 7.99, 7.3]].map(([a, b, c, d]) => [Math.min(x * a, x * c), Math.min(z * b, z * d), Math.max(x * a, x * c), Math.max(z * b, z * d)])));   // the net stands free of the slab; only the corner piers are solid to the face
  for (const [a, b, c, d] of [...back, ...piers]) S.box(a, 42.6, b, c, TOP, d, 'b');
  S.box(-2.7, 42.6, -2.7, 2.7, 44.35, 2.7, 'b'); S.box(-1.1, 44.3, -1.1, 1.1, 44.75, 1.1, 'b'); DK.box(-.55, 42.7, 2.66, .55, 44.1, 2.74, 'b');
  ZN.at(new THREE.Matrix4().makeTranslation(0, 44.7, 0)); ZN.lathe([[.07, 0], [.05, 2.2], [.025, 2.25], [.02, 4.4], [.001, 4.45]], 8); ZN.at(null);
  // doors
  WD.box(-.72, .02, 6.52, .72, 3.0, 6.59); for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) ZN.box(-.56 + i * .28 - .02, .3 + j * .27, 6.59, -.56 + i * .28 + .02, .34 + j * .27, 6.615);
  // stump of the mosque's north wall, bonded into the west face, and its scar on the east face
  const stub = (sx, L, H, seed) => { const r = rand(seed); for (let k = 0; k < 14; k++) { const y0 = H * k / 14, y1 = H * (k + 1) / 14 + .02, f = k / 14, len = L * (f < .62 ? 1 : f < .74 ? .82 : f < .88 ? .52 : .3); let z = -2.6; while (z < -.02) { const z1 = Math.min(0, z + .5 + r() * .5), x1 = HW + len - r() * .16, X0 = HW - .1; S.box(sx > 0 ? X0 : -x1, y0 - (k ? .02 : 1), -z1 + r() * .03, sx > 0 ? x1 : -X0, y1 + (r() < .2 ? .06 : 0), -z - r() * .03, 'b'); z = z1; } } }; S.seed = 3; stub(-1, 3.1, 7.2, 21); {   // toothing left where the east wall was torn away: broken stones, none square, thinning out upwards
    const r = rand(8); for (let k = 0; k < 30; k++) { const y0 = k * .345, w = 1.5 + 1.3 * fbm(k * .5, 3, 4, 2), c = -1.35 + .7 * fbm(k * .35, 9, 2, 2); let z = c - w / 2; while (z < c + w / 2) { const z1 = Math.min(-.05, z + .22 + r() * .42), q = (.04 + .17 * r() * r()) * (1 - k / 44); if (r() < .52 && z1 - z > .12) {
      const j = (n) => (r() - .5) * n, h0 = y0 + .02 + r() * .09, h1 = y0 + .33 - r() * .12, F = [[h0, z], [h0, z1 - .02], [h1, z1 - .02], [h1, z]], A = F.map(([y, zz]) => [HW - .03, y + j(.03), zz + j(.04)]), B = F.map(([y, zz], i) => [HW + q * (.25 + .9 * r()), y + (i < 2 ? .05 : -.05) + j(.06), zz + (i % 3 ? -.05 : .05) + j(.07)]); S.quad(B[1], B[0], B[3], B[2]); for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; S.quad(A[n], A[i], B[i], B[n]); } } z = z1; if (z > -.06) break; } } }
  const look = [], st = ashlar(); g.add(proxy(-8, -6, -8, 8, TOP, 8, FOOT)); for (const [M, mt] of [...faces.map((f) => [f, st]), [S, st], [MB, marble()], [ZN, metal([.62, .62, .58], .55, .35)], [DK, dark()], [WD, wood()]]) { if (!M.i.length) continue; yield; const q = new THREE.Mesh(M.geometry(), mt); q.castShadow = q.receiveShadow = true; g.add(castIn(q, 1, 0, FOOT)); const fi = faces.indexOf(M); if (fi >= 0) look.push(q); }
  // each face: full carving near, a lighter cut from afar, and only a flat shadow caster while it is turned away
  const N = [[0, 1], [1, 0], [0, -1], [-1, 0]], flat = N.map(([x, z]) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, TOP), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); q.position.set(x * HW * .985, TOP / 2, z * HW * .985); q.rotation.y = Math.atan2(x, z); q.castShadow = true; g.add(castIn(q, 1, 0, FOOT)); return q; });
  g.tick = (dt, cam) => { const c = cam.position, far = Math.hypot(Math.max(0, Math.abs(c.x) - HW), Math.max(0, Math.abs(c.z) - HW), Math.max(0, c.y - TOP)) > (LOD.k < 1 ? 55 : 120) * 26 / Math.max(12, Math.tan(cam.fov * .00873) * 50); N.forEach(([x, z], i) => { const on = c.x * x + c.z * z > HW - .1; look[i * 2].visible = on && !far; look[i * 2 + 1].visible = on && far; flat[i].visible = !on; }); };
  return g;
}

// Lamp light on the cat and the stork. Walls, ground and people take it from the baked map in their own shader; the coats of the animals are made otherwise, so the light where they stand is read here once a picture and added to them.
import * as THREE from 'three'; import { U } from './shade.js';
const u = { uAniLamp: { value: new THREE.Vector3() }, uAniFrom: { value: new THREE.Vector3(0, 1, 0) } }, L = new THREE.Vector3(), A = new THREE.Vector3(), goal = new THREE.Vector3(), way = new THREE.Vector3();
export function takeLamps(materials) {
  for (const m of materials) { const prev = m.onBeforeCompile, k = m.customProgramCacheKey();
    m.onBeforeCompile = function (s, r) { prev.call(this, s, r); Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uAniLamp, uAniFrom;\nvoid main() {').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uAniLamp * (.30 + .70 * max(dot(normal, normalize((viewMatrix * vec4(uAniFrom, 0.)).xyz)), 0.));\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => k + '|lamps'; }
}
const add = (x, y, z, e) => { goal.x += e; A.x += x * e; A.y += y * e; A.z += z * e; };
// light at p: the map of the street lamps, the floodlights of the tower and the two white buildings (as in shade.js), and lamps a place names itself: [x, y, z, strength, softness]
export function lampAt(p, own) {
  goal.set(.02, 0, 0); A.set(0, .02, 0); const t = U.uLamps.value?.image, at = U.uLampAt.value, Y = U.uLampY.value;
  if (t?.data) { const n = t.width, fx = (p.x - at.x) / at.z * n - .5, fz = (p.z - at.y) / at.z * n - .5, i = Math.floor(fx), j = Math.floor(fz); if (i >= 0 && j >= 0 && i < n - 1 && j < n - 1) { const a = fx - i, b = fz - j, v = [0, 0, 0, 0]; for (const [q, w] of [[j * n + i, (1 - a) * (1 - b)], [j * n + i + 1, a * (1 - b)], [(j + 1) * n + i, (1 - a) * b], [(j + 1) * n + i + 1, a * b]]) for (let k = 0; k < 4; k++) v[k] += t.data[q * 4 + k] / 255 * w; const h = p.y + .3 - Y.x - Y.y * v[3]; add(v[0] * 2 - 1, .57, v[1] * 2 - 1, v[2] * v[2] * .50 * (1 - THREE.MathUtils.smoothstep(h, 4, 11))); } }
  for (const [cx, cz, hx, hz, y0, gap, I] of [[0, 0, 8, 8, .02, 11, 7.2], [47.3, 200.9, 8.3, 12.4, 3.42, 6, 3.4], [-44.9, 202.2, 7.5, 13, 3.42, 6, 2.6]]) { const qx = p.x - cx, qz = p.z - cz, ax = Math.abs(qx) - hx, az = Math.abs(qz) - hz, o = Math.max(ax, az); if (p.y > y0 - 1 && o > 0 && o < gap + 16) add(-Math.sign(qx) * (ax > az), .5, -Math.sign(qz) * (ax <= az), .10 * Math.exp(-o * .11) * I / 7.2 * 2); }   // what the lit wall sends back
  for (const [x, y, z, k, s] of own || []) { const dx = x - p.x, dy = y - p.y - .3, dz = z - p.z, r2 = dx * dx + dy * dy + dz * dz; if (r2 > 900) continue; const r = Math.sqrt(r2) + .01; add(dx / r, dy / r, dz / r, k / (s + r2 * .075)); }
  return goal.x;
}
export function lampOn(p, own, dt) {
  const on = U.uLamp.value > .01, e = on ? Math.min(.9, lampAt(p, own)) * U.uLamp.value : 0, k = 1 - Math.exp(-6 * dt); L.set(1, .68, .38).multiplyScalar(e); u.uAniLamp.value.lerp(L, k); if (e > 0 && A.lengthSq() > 0) { way.copy(A).normalize(); u.uAniFrom.value.lerp(way, k).normalize(); }
}

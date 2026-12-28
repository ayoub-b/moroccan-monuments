import * as THREE from 'three';
import { Mesher, rand } from '../core/geo.js'; import { mat } from '../core/shade.js'; import { rgb } from './stone.js';
// The tower as long as its carved faces are still on their way: rough blocks of the pillars' stone, laid course by course as the loading goes on. The real walls then stand a hand's breadth in front of them.
const HALF = 7.86, TOP = 43.2, FALL = 1.7;
export function rough() {
  const M = new Mesher(), R = rand(12), L = []; M.box(-.5, 0, -.5, .5, 1, .5); const n = 28, h = TOP / n;
  for (let j = 0; j < n; j++) for (let s = 0; s < 4; s++) { let x = -HALF; const end = HALF - 1.1, C = Math.cos(s * Math.PI / 2), S = Math.sin(s * Math.PI / 2); while (x < end - .01) { let w = 1.5 + R() * 1.3; if (end - x - w < 1.1) w = end - x; const u = x + w / 2, v = HALF - .55 - R() * .07; L.push([u * C + v * S, j * h, v * C - u * S, w - .03, 1.1, s * Math.PI / 2, 0]); x += w; } }
  L.forEach((o, i) => (o[6] = i / L.length)); const m = mat({}, `vec3 p = vWP * .9; alb = pal(${rgb(.60, .49, .36)}, ${rgb(.68, .57, .43)}, ${rgb(.55, .45, .33)}, vSurf.y) * (.80 + .22 * nz(p.xy * .23 + p.z * .19).r + .14 * nz(p.zy * .9 + p.x * .7).g); rgh = .92;`); m.userData.vpost = 'vSurf.y = fract(dot(instanceMatrix[3].xyz, vec3(.1371, .3173, .7319)));';   /* the tower's own ochre, plain */ const o = new THREE.InstancedMesh(M.geometry(), m, L.length), T = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), z = new THREE.Vector3(); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.count = 0; o.name = 'rough';
  const at = []; let k = 0; o.goal = 0;   // goal: how much of it should stand, 0 to 1. A course starts only when the one below it lies
  const put = (i, e) => { const [x, y, Z, w, d, a] = L[i]; o.setMatrixAt(i, T.compose(p.set(x, y + (1 - e) * FALL, Z), q.setFromAxisAngle(up, a), z.set(w, (h - .02) * Math.min(1, .8 + e), d))); };
  o.tick = (dt) => { k = Math.min(o.goal, k + dt * Math.max(.03, (o.goal - k) * 1.6)); while (o.count < L.length && L[o.count][6] < k && (!at.length || L[o.count][1] - L[at[0]][1] < h * 1.5)) { at.push(o.count, 0); put(o.count++, 0); } if (!at.length) return; for (let i = at.length - 2; i >= 0; i -= 2) { const t = at[i + 1] = Math.min(1, at[i + 1] + dt * 2.2); put(at[i], t * t); if (t >= 1) at.splice(i, 2); } o.instanceMatrix.needsUpdate = true; };
  return o;
}

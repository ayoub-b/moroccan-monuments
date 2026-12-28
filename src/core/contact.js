import * as THREE from 'three';
// What ties an animal to the ground: a shadow that starts under the foot, and a little soft darkness where the foot presses.
// The ground looks its shadow up a little above itself (light.shadow.normalBias) and a little towards the light (light.shadow.bias, a share of the light camera's 1500 m: -.00012 is 18 cm).
// Both cut the first centimetres off every shadow. Moving the caster by the same two amounts puts them back. Nothing shadows itself for it: every part of the caster is looked up with the same shift towards the light and at least as far out along its own normal.
export const BIAS = [.022, .06, .35], DEPTH = [.00012, .00012, .00013];   // normalBias and -bias of the cascades in world.js; userData.nb and .zb of the shadow camera override them
// slack: metres of the shift given up, for blades that lie one on another a few millimetres apart and would otherwise all count as shaded by the next (feathers)
export function grounded(o, slack = 0) {
  const own = o.onBeforeShadow; o.onBeforeShadow = function (r, ob, cam, sc, ...a) { own.call(this, r, ob, cam, sc, ...a); const u = sc.userData; if (u.k === undefined && u.nb === undefined) return; const b = u.nb ?? BIAS[u.k], z = (u.zb ?? DEPTH[u.k]) * (sc.far - sc.near), e = this.modelViewMatrix.elements, v = sc.matrixWorldInverse.elements; e[12] += v[4] * b; e[13] += v[5] * b; e[14] += v[6] * b + z - slack; };
  return o;
}
const VS = `attribute float aK; varying vec2 vQ; varying float vK; void main(){ vQ = position.xz; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); gl_Position.z -= .0002 * gl_Position.w; }`;
const FS = `varying vec2 vQ; varying float vK; void main(){ float r = length(vQ); if (r > 1.) discard; float a = 1. - r; gl_FragColor = vec4(0., 0., 0., vK * a * a * (3. - 2. * a)); }`;
let geo = null, mtl = null;
// n soft discs lying in the xz plane of whatever they are added to. set(i, x, y, z, along x, along z, darkness, yaw)
export class Contacts extends THREE.InstancedMesh {
  constructor(n) {
    geo ||= new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2); mtl ||= new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false }); const g = geo.clone(), k = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); k.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aK', k);
    super(g, mtl, n); this.k = k; this.frustumCulled = false; this.renderOrder = 2; this.name = 'contact'; this.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < n; i++) this.set(i, 0, 0, 0, 0, 0, 0);
  }
  set(i, x, y, z, a, b, k, yaw = 0) { const e = this.instanceMatrix.array, o = i * 16, c = Math.cos(yaw), s = Math.sin(yaw); e[o] = c * a; e[o + 1] = 0; e[o + 2] = -s * a; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = 1; e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = s * b; e[o + 9] = 0; e[o + 10] = c * b; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = y + .003; e[o + 14] = z; e[o + 15] = 1; this.k.array[i] = k; }
  done() { this.instanceMatrix.needsUpdate = this.k.needsUpdate = true; }
}

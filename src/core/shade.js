import * as THREE from 'three';
import { rand } from './geo.js';
// One place that turns a MeshStandardMaterial into one of ours: world-space procedural surface, baked ao, cascaded shadows, aerial haze.
export const U = { uNoise: { value: null }, uSky: { value: null }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uHaze: { value: 1 / 9000 }, uHazeH: { value: 1 / 900 }, uTime: { value: 0 }, uNight: { value: 0 }, uSkyGain: { value: 1 }, uBird: { value: new THREE.Vector4(0, -999, 0, 0) } };
let csm = null; export const setCSM = (c) => { csm = c; };
export function makeNoise(n = 256) {                    // tiling: r soft clouds, g fine grain, b pits, a streaky blotches
  const r = rand(11), lat = (f) => { const g = Float32Array.from({ length: f * f }, r); return (x, y) => { x *= f; y *= f; const i = Math.floor(x), j = Math.floor(y), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), h = (a, b) => g[((j + b) % f) * f + (i + a) % f]; return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; }; };
  const fb = (f, o) => { const l = Array.from({ length: o }, (_, i) => lat(f << i)); return (x, y) => { let s = 0, a = .5, w = 0; for (const q of l) { s += a * q(x, y); w += a; a *= .55; } return s / w; }; };
  const A = fb(4, 6), B = fb(32, 3), C = fb(3, 5), G = 20, pt = Array.from({ length: G * G }, () => [r(), r(), .4 + r() * .6]), d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n; let m = 9; const gx = Math.floor(u * G), gy = Math.floor(v * G); for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = pt[((gy + b + G) % G) * G + (gx + a + G) % G], dx = gx + a + q[0] - u * G, dy = gy + b + q[1] - v * G; m = Math.min(m, Math.hypot(dx, dy) / q[2]); }
    const k = (y * n + x) * 4, e = (t, c) => Math.max(0, Math.min(255, (((t - .5) * c) + .5) * 255)); d[k] = e(A(u, v), 1.9); d[k + 1] = e(B(u, v), 1.7); d[k + 2] = Math.min(255, m * 255); d[k + 3] = e(C(u, v), 2.2); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; U.uNoise.value = t;
}
const LIB = /* glsl */`
uniform sampler2D uNoise; uniform float uTime, uNight;
varying vec3 vWP; varying vec3 vWN; varying vec2 vM; varying vec2 vSurf;
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 nz(vec2 p){ return texture2D(uNoise, p); }
vec4 tri(vec3 p, float s){ vec3 w = pow(abs(vWN), vec3(6.)); w /= w.x + w.y + w.z; p *= s; return nz(p.zy) * w.x + nz(p.xz) * w.y + nz(p.xy) * w.z; }
vec3 pal(vec3 a, vec3 b, vec3 c, float t){ return t < .5 ? mix(a, b, t * 2.) : mix(b, c, t * 2. - 1.); }
// courses of blocks: x = distance to the nearest joint (m), y = block hash, z = row hash
vec3 blocks(vec2 p, float ch, float len, float vary){
  float r = p.y / ch; r += .16 * sin(r * 2.1) + .1 * sin(r * .73 + 1.); float j = floor(r), hr = h11(j + 7.3), fy = min(fract(r), 1. - fract(r)) * ch;
  float L = len * mix(1. - vary, 1. + vary, h11(j * 3.7 + 1.)), x = p.x / L + hr * 9.; x += .22 * sin(x * 2.4 + j); float i = floor(x), fx = min(fract(x), 1. - fract(x)) * L;
  return vec3(min(fx, fy), h21(vec2(i, j)), hr); }
`;
/* surf: GLSL statements that may change  alb (linear), rgh, hgt (metres, for bump), metal, occ, glow */
export function mat(opts, surf = '', lib = '', uniforms = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, ...opts }), key = surf + lib;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aSurf; varying vec3 vWP; varying vec3 vWN; varying vec2 vM; varying vec2 vSurf;\n${m.userData.vlib || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${m.userData.vpre || ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n vec4 wp_ = vec4(transformed, 1.); vec3 wn_ = objectNormal;\n#ifdef USE_INSTANCING\n wp_ = instanceMatrix * wp_; wn_ = mat3(instanceMatrix) * wn_;\n#endif\n vWP = (modelMatrix * wp_).xyz; vWN = normalize(mat3(modelMatrix) * wn_); vM = uv; vSurf = aSurf;\n${m.userData.vpost || ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LIB + HAZE + lib)
      .replace('#include <color_fragment>', `#include <color_fragment>\n vec3 alb = diffuseColor.rgb; float rgh = roughness, hgt = 0., metal = metalness, occ = vSurf.x; vec3 glow = vec3(0.); float dist = length(vWP - cameraPosition), px = max(length(dFdx(vWP)), length(dFdy(vWP)));\n{ ${surf} }\n diffuseColor.rgb = max(alb, 0.);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rgh, .04, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec2 dh = vec2(dFdx(hgt), dFdy(hgt)); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dh.x * r1 + dh.y * r2); float k = clamp(1.4 - px * 14., 0., 1.); normal = normalize(abs(det) * normal - g * k * faceDirection); }`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= occ * mix(vec3(1.), sqrt(max(diffuseColor.rgb, 0.)) + .45, .5 * (1. - occ)); reflectedLight.indirectSpecular *= occ * occ;')
      .replace('#include <opaque_fragment>', 'outgoingLight += glow;\n#include <opaque_fragment>').replace('#include <fog_fragment>', 'gl_FragColor.rgb = haze(gl_FragColor.rgb, vWP);');
  };
  m.customProgramCacheKey = () => key + (m.userData.vlib || '') + (m.userData.vpre || '') + (m.userData.vpost || ''); return m;
}
// distance haze takes its colour from the sky just above the horizon in the same direction
export const HAZE = /* glsl */`
#ifndef HAZE_
#define HAZE_
uniform sampler2D uSky; uniform vec3 uSunDir; uniform float uHaze, uHazeH, uSkyGain; uniform vec4 uBird;
vec3 skyAt(vec3 d){ float e = asin(clamp(d.y, -1., 1.)); return texture2D(uSky, vec2(atan(d.z, d.x) / 6.2831853 + .5, .5 + .5 * sign(e) * sqrt(abs(e) / 1.5707963))).rgb * uSkyGain; }
vec3 haze(vec3 c, vec3 wp){ vec3 v = wp - cameraPosition; float d = length(v); vec3 r = v / d; float a = max(cameraPosition.y + 32., 0.) * uHazeH, b = r.y * d * uHazeH, od = d * exp(-a) * (abs(b) > 1e-3 ? (1. - exp(-b)) / b : 1.);
  float f = 1. - exp(-od * uHaze); vec3 h = skyAt(normalize(vec3(r.x, max(r.y, 0.) * .3 + .035, r.z))); vec3 ext = vec3(1.0, .97, .90); return mix(c * mix(vec3(1.), ext, f), h, f); }
#endif
`;
export function light(m) {                              // cascaded shadows on top of whatever the material already does
  if (!csm || m.userData.lit) return m; m.userData.lit = true; const own = m.onBeforeCompile, key = m.customProgramCacheKey.call(m); csm.setupMaterial(m); const c = m.onBeforeCompile; m.onBeforeCompile = function (s, r) { c.call(m, s, r); own.call(m, s, r); }; m.customProgramCacheKey = () => 'csm' + key; return m;
}

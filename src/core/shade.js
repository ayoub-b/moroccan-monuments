import * as THREE from 'three';
import { rand } from './geo.js';
// One place that turns a MeshStandardMaterial into one of ours: world-space procedural surface, baked ao, cascaded shadows, aerial haze.
export const U = { uNoise: { value: null }, uSky: { value: null }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uHaze: { value: 1 / 11000 }, uHazeH: { value: 1 / 900 }, uTime: { value: 0 }, uNight: { value: 0 }, uSkyGain: { value: 1 }, uBird: { value: new THREE.Vector4(0, -999, 0, 0) }, uLamps: { value: null }, uLampAt: { value: new THREE.Vector3(-128, -18, 256) }, uLampY: { value: new THREE.Vector2(0, 0) }, uCut: { value: null }, uCutAt: { value: new THREE.Vector4(0, 0, 0, 0) }, uSlope: { value: null }, uBounce: { value: new THREE.Vector3() }, uLamp: { value: 0 } };
let csm = null; export const setCSM = (c) => { csm = c; };
export function makeNoise(n = 256) {                    // tiling: r soft clouds, g fine grain, b pits, a streaky blotches
  const r = rand(11), lat = (f) => { const g = Float32Array.from({ length: f * f }, r); return (x, y) => { x *= f; y *= f; const i = Math.floor(x), j = Math.floor(y), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), h = (a, b) => g[((j + b) % f) * f + (i + a) % f]; return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; }; };
  const fb = (f, o) => { const l = Array.from({ length: o }, (_, i) => lat(f << i)); return (x, y) => { let s = 0, a = .5, w = 0; for (const q of l) { s += a * q(x, y); w += a; a *= .55; } return s / w; }; };
  const A = fb(4, 6), B = fb(32, 3), C = fb(3, 5), G = 20, pt = Array.from({ length: G * G }, () => [r(), r(), .4 + r() * .6]), d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n; let m = 9; const gx = Math.floor(u * G), gy = Math.floor(v * G); for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = pt[((gy + b + G) % G) * G + (gx + a + G) % G], dx = gx + a + q[0] - u * G, dy = gy + b + q[1] - v * G; m = Math.min(m, Math.hypot(dx, dy) / q[2]); }
    const k = (y * n + x) * 4, e = (t, c) => Math.max(0, Math.min(255, (((t - .5) * c) + .5) * 255)); d[k] = e(A(u, v), 1.9); d[k + 1] = e(B(u, v), 1.7); d[k + 2] = Math.min(255, m * 255); d[k + 3] = e(C(u, v), 2.2); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; U.uNoise.value = t;
  // slopes of the fine grain (rg) and of the soft clouds (ba), so that relief stays smooth at any distance
  const sl = new Uint8Array(n * n * 4), at = (x, y, c) => d[(((y + n) % n) * n + (x + n) % n) * 4 + c] / 255; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) [[1, 0], [1, 1], [0, 0], [0, 1]].forEach(([c, v], i) => { const g = v ? (at(x, y + 1, c) - at(x, y - 1, c)) / 2 : (at(x + 1, y, c) - at(x - 1, y, c)) / 2; sl[(y * n + x) * 4 + i] = Math.max(0, Math.min(255, Math.round((.5 + g * (c ? 2.5 : 5)) * 255))); });
  const q = new THREE.DataTexture(sl, n, n); Object.assign(q, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true }); U.uSlope.value = q;
}
const LIB = /* glsl */`
uniform sampler2D uNoise, uLamps, uSlope; uniform vec3 uLampAt; uniform vec2 uLampY; uniform vec3 uBounce; uniform float uTime, uNight, uLamp;
varying vec3 vWP; varying vec3 vWN; varying vec2 vM; varying vec2 vSurf;
// night: floodlights in the ground round a building (centre xz, half size xz), and the street lamps as a baked map
vec3 wash(vec3 p, vec3 n, vec4 b, float y0, float gap, float I){ vec2 q = p.xz - b.xy, a = abs(q) - b.zw; float o = max(a.x, a.y); if (o > gap || o < -3. || p.y < y0) return vec3(0.); bool ex = a.x > a.y; vec3 L = ex ? vec3(sign(q.x) * (gap - a.x), y0 - p.y, 0.) : vec3(0., y0 - p.y, sign(q.y) * (gap - a.y)); float d = length(L), al = ex ? q.y : q.x, w = ex ? b.w : b.z, k = .78 + .22 * cos(al / w * 9.42) * exp(-(p.y - y0) * .09); return vec3(1., .70, .40) * I * k * max(dot(n, L / d) * .9 + .1, 0.) / (d + 4.); }
vec3 lampsAt(vec3 p, vec3 n){ vec4 l = texture2D(uLamps, (p.xz - uLampAt.xy) / uLampAt.z); p.y -= uLampY.x + uLampY.y * l.a; vec3 L = normalize(vec3(l.r * 2. - 1., .55 * (1. - smoothstep(2.6, 4.5, p.y)) + .02, l.g * 2. - 1.)); return vec3(1., .66, .36) * l.b * l.b * .50 * (.22 + .78 * max(dot(n, L), 0.)) * (1. - smoothstep(4., 11., p.y)); }
vec3 spill(vec3 p, vec3 n, vec4 b, float I){ vec2 a = max(abs(p.xz - b.xy) - b.zw, 0.); float d = length(a); return vec3(1., .70, .40) * I * max(n.y, 0.) * exp(-d * .085) * step(abs(p.y), 6.); }
vec3 nightLight(vec3 p, vec3 n){ return vec3(1., .74, .52) * .020 * (.55 + .45 * n.y) + lampsAt(p, n) + spill(p, n, vec4(0., 0., 8., 8.), .20) + wash(p, n, vec4(0., 0., 8., 8.), .02, 11., 7.2) + wash(p, n, vec4(47.3, 200.9, 8.3, 12.4), 3.42, 6., 3.4) * vec3(.95, 1.12, 1.35) + wash(p, n, vec4(-44.9, 202.2, 7.5, 13.), 3.42, 6., 2.6) * vec3(.95, 1.12, 1.35); }
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 nz(vec2 p){ return texture2D(uNoise, p); }
/* mown grass between the real blades (turf.js): leaves lying three ways over each other, as light as the blades that stand in it */
vec3 sward(vec3 c, vec2 p, float px){ float n = clamp(1.3 - px * 60., 0., 1.), m = clamp(1.3 - px * 9., 0., 1.); c = mix(c, mix(c, vec3(.128, .165, .044) * (.75 + .5 * nz(p * .31).r), .45) * 1.12, m); if (n <= 0.) return c; float a = nz(mat2(.86, .5, -.5, .86) * p * vec2(19., 2.9)).g, b = nz(mat2(.42, -.91, .91, .42) * p * vec2(22., 3.3) + .4).g, d = nz(mat2(-.28, .96, -.96, -.28) * p * vec2(17., 2.6) + .7).r; float k = smoothstep(.46, .70, max(a, max(b, d))); return c * mix(1., mix(.50, 1.42, k), n); }
vec4 tri(vec3 p, float s){ vec3 w = pow(abs(vWN), vec3(6.)); w /= w.x + w.y + w.z; p *= s; return nz(p.zy) * w.x + nz(p.xz) * w.y + nz(p.xy) * w.z; }
vec4 sl(vec2 p, float s){ return (texture2D(uSlope, p * s) - .50196) * vec4(102.4, 102.4, 51.2, 51.2) * s; }
// gradient of the grain, amp = height in metres of the fine and of the soft part
vec3 rlf(vec3 p, float s, vec2 amp){ vec3 w = pow(abs(vWN), vec3(6.)); w /= w.x + w.y + w.z; vec4 m = vec4(amp.xx, amp.yy), a = sl(p.zy, s) * m, b = sl(p.xz, s) * m, c = sl(p.xy, s) * m; vec2 x = a.rg + a.ba, y = b.rg + b.ba, z = c.rg + c.ba; return vec3(0., x.y, x.x) * w.x + vec3(y.x, 0., y.y) * w.y + vec3(z.x, z.y, 0.) * w.z; }
vec3 pal(vec3 a, vec3 b, vec3 c, float t){ return t < .5 ? mix(a, b, t * 2.) : mix(b, c, t * 2. - 1.); }
// courses of blocks: x = distance to the nearest joint (m), y = block hash, z = row hash
vec3 blocks(vec2 p, float ch, float len, float vary){
  float r = p.y / ch; r += .16 * sin(r * 2.1) + .1 * sin(r * .73 + 1.); float j = floor(r), hr = h11(j + 7.3), fy = min(fract(r), 1. - fract(r)) * ch;
  float L = len * mix(1. - vary, 1. + vary, h11(j * 3.7 + 1.)), x = p.x / L + hr * 9.; x += .22 * sin(x * 2.4 + j); float i = floor(x), fx = min(fract(x), 1. - fract(x)) * L;
  return vec3(min(fx, fy), h21(vec2(i, j)), hr); }
`;
/* surf: GLSL statements that may change  alb (linear), rgh, hgt (metres, for bump), metal, occ, glow */
export function mat(opts, surf = '', lib = '', uniforms = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, ...opts }), key = surf + lib; m.userData = { ...m.userData, from: [opts, surf, lib, uniforms] };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aSurf; varying vec3 vWP; varying vec3 vWN; varying vec2 vM; varying vec2 vSurf;\n${m.userData.vlib || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${m.userData.vpre || ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n vec4 wp_ = vec4(transformed, 1.); vec3 wn_ = objectNormal;\n#ifdef USE_INSTANCING\n wp_ = instanceMatrix * wp_; wn_ = mat3(instanceMatrix) * wn_;\n#endif\n vWP = (modelMatrix * wp_).xyz; vWN = normalize(mat3(modelMatrix) * wn_); vM = uv; vSurf = aSurf;\n${m.userData.vpost || ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LIB + HAZE + lib)
      .replace('#include <color_fragment>', `#include <color_fragment>\n vec3 alb = diffuseColor.rgb; float rgh = roughness, hgt = 0., metal = metalness, occ = vSurf.x; vec3 glow = vec3(0.), slp = vec3(0.); float dist = length(vWP - cameraPosition), dim = 1., sunk = 1., px = max(length(dFdx(vWP)), length(dFdy(vWP)));\n{ ${surf} }\n if (uLamp > .01) glow += uLamp * max(alb, 0.) * occ * dim * nightLight(vWP, normalize(vWN));\n diffuseColor.rgb = max(alb, 0.);`)
      .replace('#include <normal_fragment_begin>', m.userData.leaf ? 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;' : '#include <normal_fragment_begin>').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rgh, .04, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec2 dh = vec2(dFdx(hgt), dFdy(hgt)); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dh.x * r1 + dh.y * r2); float k = clamp(1.4 - px * 14., 0., 1.); g *= min(1., .5 * abs(det) / max(length(g), 1e-9)); normal = normalize((abs(det) + 1e-12) * normal - g * k * faceDirection); vec3 ng = normalize(vWN); slp -= ng * dot(slp, ng); slp *= min(1., .9 / max(length(slp), 1e-6)); normal = normalize(normal - (viewMatrix * vec4(slp, 0.)).xyz * faceDirection); }`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n ${m.userData.leaf ? '' : '{ float gz = smoothstep(.0, clamp(uSunDir.y * .8, .03, .17), dot(normalize(vWN) * faceDirection, uSunDir)); gz *= sunk; reflectedLight.directDiffuse *= gz; reflectedLight.directSpecular *= gz; }'} { /* by day the shade on pale ground is lit by a wide, hazy sky and by the bright walls round it, not by the deep blue overhead alone */ vec3 sky_ = max(reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(.004)), vec3(1e-4)); float day_ = smoothstep(.10, .45, uSunDir.y), up_ = max(normalize(vWN).y, 0.); reflectedLight.indirectDiffuse *= mix(vec3(1.), dot(sky_, vec3(.2126, .7152, .0722)) * vec3(1.03, 1., .96) / sky_ * (1. + .32 * up_), day_ * (.35 + .35 * up_)); } reflectedLight.indirectDiffuse += diffuseColor.rgb * .3183 * uBounce * (.5 - .5 * normalize(vWN).y); reflectedLight.indirectDiffuse *= occ * mix(vec3(1.), sqrt(max(diffuseColor.rgb, 0.)) + .45, .5 * (1. - occ)); reflectedLight.indirectSpecular *= occ * occ;`)
      .replace('#include <opaque_fragment>', 'outgoingLight += glow;\n#include <opaque_fragment>').replace('#include <fog_fragment>', 'gl_FragColor.rgb = haze(gl_FragColor.rgb, vWP); gl_FragColor.rgb = any(isnan(gl_FragColor.rgb)) ? vec3(0.) : clamp(gl_FragColor.rgb, 0., 4000.);');
  };
  m.customProgramCacheKey = () => key + (m.userData.leaf ? 'leaf' : '') + (m.userData.vlib || '') + (m.userData.vpre || '') + (m.userData.vpost || ''); return m;
}
// Where a place far from the tower brings its own ground and walls (districts.js), what V1 had there is cut out along a mask: a twin of each material that touches it, used only while the place is open, so that nothing is lost elsewhere.
const CUT = 'if (uCutAt.z > 0.) { vec2 qc = (vWP.xz - uCutAt.xy) * uCutAt.zw; if (qc.x > 0. && qc.y > 0. && qc.x < 1. && qc.y < 1. && texture2D(uCut, qc).r > .55) discard; } ', CUTS = 'uniform sampler2D uCut; uniform vec4 uCutAt; ';
export function cutOf(m) { const f = m.userData.from; if (!f) return null; if (m.userData.twin) return m.userData.twin; const { lit, twin, from, ...own } = m.userData, t = mat({ ...f[0], userData: own }, CUT + f[1], CUTS + f[2], f[3]); t.side = m.side; return (m.userData.twin = light(t)); }
let deep = null; export const cutShadow = () => { if (deep) return deep; deep = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); deep.onBeforeCompile = (s) => { s.uniforms.uCut = U.uCut; s.uniforms.uCutAt = U.uCutAt; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 w = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n vWP = (modelMatrix * w).xyz; }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; ' + CUTS).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n ' + CUT); }; deep.customProgramCacheKey = () => 'cut-depth'; return deep; };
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

// limit a caster to the nearest cascades (k = highest index it is drawn into)
export const EYE = new THREE.Vector3(), REACH = [30, 100];
const away = (b, c) => c < 2 && Math.hypot(Math.max(b[0] - EYE.x, 0, EYE.x - b[2]), Math.max(b[1] - EYE.z, 0, EYE.z - b[3])) > REACH[c];
// draw a caster only in shadow maps min..k; with a footprint (x0, z0, x1, z1), only while the eye is near enough for its detail to matter, and its proxy does the rest
export function castIn(o, k, min = 0, foot = null) { let c = 0, n = 0; o.onBeforeShadow = (r, ob, cam, sc) => { n = 0; const c_ = sc.userData.k ?? 0; if (c_ > k || c_ < min || (foot && away(foot, c_))) { n = 1; c = o.isInstancedMesh ? o.count : o.geometry.drawRange.count; if (o.isInstancedMesh) o.count = 0; else o.geometry.drawRange.count = 0; } }; o.onAfterShadow = () => { if (n) { if (o.isInstancedMesh) o.count = c; else o.geometry.drawRange.count = c; } }; return o; }
export function proxy(x0, y0, z0, x1, y1, z1, foot = null) { const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = true; if (!foot) return castIn(o, 9, 2); let n = 0; o.onBeforeShadow = (r, ob, cam, sc) => { const c = sc.userData.k ?? 0; n = c < 2 && !away(foot, c); if (n) o.geometry.drawRange.count = 0; }; o.onAfterShadow = () => { if (n) o.geometry.drawRange.count = Infinity; }; return o; }
// street lamps baked to a 1 m map: r, g mean direction, b root of irradiance
export function bakeLamps(L, at = null) {   // at: { x0, z0, size, H } for a place away from the tower, with the height of its ground in the fourth channel
  const X0 = at ? at.x0 : -128, Z0 = at ? at.z0 : -18, sz = at ? at.size / 256 : 1; let lo = 0, up = 0; if (at) { lo = 1e9; up = -1e9; for (let j = 0; j <= 32; j++) for (let i = 0; i <= 32; i++) { const y = at.H(X0 + at.size * i / 32, Z0 + at.size * j / 32); lo = Math.min(lo, y); up = Math.max(up, y); } lo -= 1; up += 1; } U.uLampAt.value.set(X0, Z0, 256 * sz); U.uLampY.value.set(lo, up - lo);
  const n = 256, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let x = 0, z = 0, e = 0; for (const p of L) { const dx = p.x - (X0 + (i + .5) * sz), dz = p.z - (Z0 + (j + .5) * sz), q = dx * dx + dz * dz; if (q > 1800) continue; const w = (p.small ? 15 / Math.pow(q + 5, 1.5) : 26 * 3.4 / Math.pow(q + 11.5, 1.5)) * (1 - q / 1800), l = Math.sqrt(q) + .4; e += w; x += dx / l * w; z += dz / l * w; } const k = (j * n + i) * 4; d[k] = e ? (x / e * .5 + .5) * 255 : 127; d[k + 1] = e ? (z / e * .5 + .5) * 255 : 127; d[k + 2] = Math.min(1, Math.sqrt(e / 2.2)) * 255; if (at) d[k + 3] = (at.H(X0 + (i + .5) * sz, Z0 + (j + .5) * sz) - lo) / (up - lo) * 255; }
  const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uLamps.value = t; for (let i = 0; i < n; i++) for (const k of [i, (n - 1) * n + i, i * n, i * n + n - 1]) d[k * 4 + 2] = 0;
}

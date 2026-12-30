import * as THREE from 'three';
import { U } from './shade.js'; import { SUN, HERE } from './here.js';
// Sky: single scattering in a spherical atmosphere, rendered once per change of hour into a small panorama. The dome, the haze and the ambient light all read it.
const { lat: LAT, turn: TURN, decl: DECL } = SUN;
export function sunAt(hour, out = new THREE.Vector3()) {  // solar time; x = site east, z = -site north
  const H = (hour - 12) * Math.PI / 12, sinE = Math.sin(LAT) * Math.sin(DECL) + Math.cos(LAT) * Math.cos(DECL) * Math.cos(H), e = -Math.cos(DECL) * Math.sin(H), n = Math.cos(LAT) * Math.sin(DECL) - Math.sin(LAT) * Math.cos(DECL) * Math.cos(H);
  return out.set(e * Math.cos(TURN) + n * Math.sin(TURN), sinE, e * Math.sin(TURN) - n * Math.cos(TURN)).normalize();
}
const FS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const ATMO = /* glsl */`
const float RE = 6371e3, RA = 6451e3; const vec3 BR = vec3(5.6e-6, 13.2e-6, 32.5e-6), BO = vec3(.65e-6, 1.88e-6, .085e-6) * 1.4;
vec2 hit(vec3 o, vec3 d, float r){ float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c; return h < 0. ? vec2(1e9, -1e9) : vec2(-b - sqrt(h), -b + sqrt(h)); }
vec3 dens(float h){ return vec3(exp(-h / 8000.), exp(-h / 1300.), max(0., 1. - abs(h - 25000.) / 15000.)); }
vec3 odep(vec3 o, vec3 d){ float L = hit(o, d, RA).y, s = L / 8.; vec3 a = vec3(0.); for (int i = 0; i < 8; i++) a += dens(length(o + d * s * (float(i) + .5)) - RE) * s; return a; }
vec3 trans(vec3 od, float bm){ return exp(-(BR * od.x + bm * 1.11 * od.y + BO * od.z)); }
vec3 sky(vec3 d, vec3 sun, float bm){ vec3 o = vec3(0., RE + 60., 0.); float L = hit(o, d, RA).y; vec2 g = hit(o, d, RE); if (g.x > 0. && g.x < 1e8) L = g.x;
  float mu = dot(d, sun), pr = .0597 * (1. + mu * mu), g1 = .78, pm = .0796 * (1. - g1 * g1) / pow(1. + g1 * g1 - 2. * g1 * mu, 1.5); vec3 od = vec3(0.), R = vec3(0.), M = vec3(0.), S = vec3(0.); float pt = 0.;
  for (int i = 0; i < 28; i++){ float t = L * pow((float(i) + 1.) / 28., 1.8), s = t - pt; vec3 p = o + d * (pt + s * .5); pt = t; vec3 dn = dens(length(p) - RE) * s; od += dn; vec2 e = hit(p, sun, RE); float vis = e.x > 0. && e.x < 1e8 ? smoothstep(-.02, .0, -1.) : 1.; vec3 T = trans(od, bm); vec3 Ts = vis * trans(odep(p, sun), bm); R += dn.x * T * Ts; M += dn.y * T * Ts; S += (dn.x * BR + dn.y * bm) * T * (Ts * .5 + .5 * smoothstep(-.2, .25, sun.y) * vec3(.5, .62, .8)); }
  return 22. * (R * BR * pr + M * bm * pm + S * .055); }
`;
export class Sky {
  constructor(renderer) {
    this.r = renderer; this.sun = new THREE.Vector3(); this.light = new THREE.Color(); this.hour = -1;
    this.rt = new THREE.WebGLRenderTarget(384, 256, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping }); U.uSky.value = this.rt.texture;
    this.bake = new THREE.ShaderMaterial({ depthTest: false, vertexShader: FS, uniforms: { s: { value: this.sun }, bm: { value: 9e-6 }, night: { value: 0 } }, fragmentShader: ATMO + `varying vec2 vUv; uniform vec3 s; uniform float bm, night; void main(){ float a = (vUv.x - .5) * 6.2831853, q = vUv.y * 2. - 1., e = sign(q) * q * q * 1.5707963; vec3 d = vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e)); vec3 c = sky(vec3(d.x, max(d.y, .0), d.z), s, bm); if (d.y < 0.) c = mix(c, c * vec3(.62, .55, .47), smoothstep(0., -.25, d.y));
      c += night * mix(vec3(.010, .013, .024), vec3(.0035, .006, .016), smoothstep(0., .6, d.y)) + night * vec3(.013, .0095, .0065) * exp(-max(d.y, 0.) * 7.) * (.6 + .4 * sin(a * 2. + 2.)); gl_FragColor = vec4(c, 1.); }` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bake); this.quad.frustumCulled = false; this.qs = new THREE.Scene().add(this.quad); this.qc = new THREE.Camera();
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: { uSky: U.uSky, uSkyGain: U.uSkyGain, uNoise: U.uNoise, uTime: U.uTime, uSunDir: U.uSunDir, sunCol: { value: this.light }, night: U.uNight, cover: { value: .30 }, envOnly: { value: 0 }, moon: { value: new THREE.Vector3(...(HERE.city === 'marrakech' ? [-.66, .42, -.30] : [-.45, .5, .55])).normalize() } },
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: /* glsl */`varying vec3 d; uniform sampler2D uSky, uNoise; uniform vec3 uSunDir, sunCol, moon; uniform float uTime, night, cover, envOnly, uSkyGain;
      vec3 skyAt(vec3 d){ float e = asin(clamp(d.y, -1., 1.)); return texture2D(uSky, vec2(atan(d.z, d.x) / 6.2831853 + .5, .5 + .5 * sign(e) * sqrt(abs(e) / 1.5707963))).rgb * uSkyGain; }
      float cl(vec2 p, float w){ vec2 q = p * vec2(.8, 1.) + (texture2D(uNoise, p * .31 + uTime * 4e-5).ra - .5) * .22; float a = texture2D(uNoise, q * vec2(.33, .5)).r * .55 + texture2D(uNoise, q * vec2(.9, 1.7) + 1.3).a * .28 + texture2D(uNoise, q * vec2(2.6, 5.1)).r * .17; return smoothstep(1. - w, 1.42 - w, a + .16); }
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){ vec3 r = normalize(d), c = skyAt(r); float mu = dot(r, uSunDir);
        if (r.y > .005){ vec2 p = r.xz / (r.y + .09) * .55 + vec2(uTime * 6e-5, uTime * 2e-5); float a = cl(p, cover), f = smoothstep(.01, .16, r.y) * .82; float sh = cl(p + normalize(uSunDir.xz + 1e-4) * .02, cover); vec3 lit = sunCol * (.10 + .62 * pow(max(mu, 0.), 9.) + .10) * (1.12 - .5 * sh * a) + skyAt(vec3(r.x, .5, r.z)) * .62; c = mix(c, lit, a * f); 
          if (envOnly < .5){ c += sunCol * smoothstep(${HERE.city === 'marrakech' ? '.999975, .99999' : '.99994, .99998'}, mu) * 60. * (1. - a); vec3 g = floor(r * 190.); vec3 o = fract(r * 190.) - .5; float st = step(.9945, h(g)), big = step(.75, h(g + 7.)); c += night * st * (1. - a) * smoothstep(.03, .3, r.y) * smoothstep(.22, .0, length(o)) * (.35 + .4 * h(g + 3.) + 1.5 * big) * mix(vec3(.72, .82, 1.), vec3(1., .88, .72), h(g + 5.)) * .8; float m = dot(r, moon); c += night * (vec3(1., .96, .88) * smoothstep(.99994, .99996, m) * (1.1 + .5 * texture2D(uNoise, r.xy * 22.).r) + vec3(.03, .035, .045) * pow(max(m, 0.), 220.)); } }
        gl_FragColor = vec4(c, 1.); }` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = 10; this.pm = new THREE.PMREMGenerator(renderer); this.envScene = new THREE.Scene(); this.envDome = new THREE.Mesh(this.dome.geometry, this.dome.material.clone()); const eu = this.envDome.material.uniforms; for (const k in this.dome.material.uniforms) eu[k] = this.dome.material.uniforms[k]; eu.envOnly = { value: 1 }; this.envDome.material.vertexShader = 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 50., 1.); }'; this.envScene.add(this.envDome);
  }
  set(hour, scene, soft) {
    this.hour = hour; sunAt(hour, this.sun); const y = this.sun.y, night = THREE.MathUtils.smoothstep(-y, .02, .16); U.uNight.value = night; U.uSkyGain.value = .84 + .16 * night; this.lamp = THREE.MathUtils.smoothstep(-y, -.012, .045); this.bake.uniforms.night.value = night; this.bake.uniforms.bm.value = THREE.MathUtils.lerp(HERE.dust ? 20e-6 : 17e-6, HERE.dust || 8e-6, THREE.MathUtils.smoothstep(y, .05, .6));
    // colour of the direct sun: extinction along its path
    const m = 1 / (Math.max(y, 0) + .15 * Math.pow(93.885 - Math.acos(Math.max(-.02, y)) * 57.3, -1.253)), up = THREE.MathUtils.smoothstep(y, -.03, .05); this.light.setRGB(Math.exp(-.052 * m), Math.exp(-(HERE.dust ? .118 : .098) * m), Math.exp(-(HERE.dust ? .245 : .185) * m)).multiplyScalar(9.5 * up);
    U.uSunDir.value.copy(this.sun); this.dir = this.sun.clone(); this.power = this.light.clone();
    if (night > .02 && y < -.02) { this.dir.copy(this.dome.material.uniforms.moon.value); this.power.setRGB(.055, .072, .115).multiplyScalar(night); }
    const r = this.r, old = r.getRenderTarget(), tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.rt); r.render(this.qs, this.qc); r.setRenderTarget(old); scene.environmentIntensity = .86 + .42 * THREE.MathUtils.smoothstep(y, .02, .12) * (1 - THREE.MathUtils.smoothstep(y, .24, .48)) + .5 * this.lamp * (1 - night) - .16 * THREE.MathUtils.smoothstep(y, .25, .7) + .62 * night; if (soft && this.env) { r.toneMapping = tm; return; }
    this.env?.dispose(); this.env = this.pm.fromScene(this.envScene, 0, .1, 100); scene.environment = this.env.texture; r.toneMapping = tm;
  }
}

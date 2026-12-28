import * as THREE from 'three';
import { LOD } from './esplanade.js';
// The carving of the four faces of the tower as one picture of depths. The stone looks along the sunbeam through it, so a hollow a hand deep
// keeps its black shadow from any distance, where shadow maps are far too coarse. South, east, north, west side by side: 16 m wide, 44 m high.
const FACES = ['south', 'east', 'north', 'west'], W = 16, H = 44, DEEP = 1.7;
export const uCarve = { value: null };
export function relief(F) {
  const w = LOD.k < 1 ? 384 : 768, h = Math.round(w * H / W), k = w / W, c = new OffscreenCanvas(w * 4, h).getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, w * 4, h);
  FACES.forEach((n, i) => { const f = F[n]; c.setTransform(k, 0, 0, k, w * i + w / 2, 0); c.save(); c.beginPath(); c.rect(-W / 2, 0, W, H); c.clip();
    f.caps.forEach((ps, j) => { const g = Math.round(Math.min(1, f.depths[j] / DEEP) * 255); if (!g) return; c.fillStyle = `rgb(${g},0,0)`; c.beginPath(); for (const p of ps) for (const r of p) { for (let q = 0; q < r.length; q += 2) c[q ? 'lineTo' : 'moveTo'](r[q], r[q + 1]); c.closePath(); } c.fill('evenodd'); }); c.restore(); });
  const px = c.getImageData(0, 0, w * 4, h).data, d = new Uint8Array(w * 4 * h); for (let i = 0; i < d.length; i++) d[i] = px[i * 4];
  const t = new THREE.DataTexture(d, w * 4, h, THREE.RedFormat); t.unpackAlignment = 1; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; uCarve.value = t;
}
// beam(): how much light from direction L (world) reaches the stone at p. sunken(): how far p lies below its surroundings
export const RELIEF = /* glsl */`
uniform sampler2D uCarve;
vec3 faceOf(vec3 v, int f){ return f == 0 ? v : f == 1 ? vec3(-v.z, v.y, v.x) : f == 2 ? vec3(-v.x, v.y, -v.z) : vec3(v.z, v.y, -v.x); }
int faceAt(vec3 p){ return abs(p.x) > abs(p.z) ? (p.x > 0. ? 1 : 3) : (p.z > 0. ? 0 : 2); }
float deep(vec2 q, int f, float lod){ return textureLod(uCarve, vec2((clamp(q.x, -7.9, 7.9) / 16. + .5 + float(f)) * .25, q.y / 44.), lod).r * 1.7; }
float beam(vec3 p, vec3 L, float px){ int f = faceAt(p); vec3 q = faceOf(p, f), l = faceOf(L, f); float d = 8. - q.z; if (d < .025 || q.y > 43.9 || q.y < 0.) return 1.; if (l.z < .01) return 0.; vec2 T = l.xy * d / max(l.z, .06); float lod = clamp(log2(px * 48.) - .5, 0., 4.), m = -1., tl = length(T), was = 0.; for (int i = 0; i < 24; i++) { float s = pow((float(i) + .6) / 24., 1.9), k = clamp(log2(max(max(s - was, .0005) * tl * 48., s * tl * 15.)) - .4, lod, 3.4); was = s; m = max(m, (d * (1. - s) - deep(q.xy + T * s, f, k)) / (1. + .8 * max(0., k - lod - 1.))); } return 1. - smoothstep(.012, .060 + .05 * lod + .10 * d, m); }
float sunken(vec3 p){ int f = faceAt(p); vec3 q = faceOf(p, f); float d = 8. - q.z; if (d < .025) return 0.; float a = deep(q.xy, f, 4.2), b = deep(q.xy, f, 5.6); return clamp((d - a) * 1.6, 0., 1.) * .5 + clamp((d - b) * 1.3, 0., 1.) * .5; }
`;

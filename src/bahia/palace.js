import { sections } from './sections.js';
import * as THREE from 'three'; import { mat, U, castIn } from '../core/shade.js'; import { json, picture, source, decode } from '../core/data.js';
// The palace: one mesh, drawn and lit beforehand (tools/bahia). Its ornament lies in two stacks of pictures, one for colour and height, one for slopes; its light in two more: what comes from the sky, what the sun sends on
// from wall to wall at three hours, and the lamps, each with the side it comes from. The sun itself is live, so that its patches wander over the floors, and so are the reflections (mirrors.js).
function raw(mesh, key, Type) {
  const buffer = decode(mesh[key]), stride = mesh.strides?.[key];
  if (!stride) return new Type(buffer);
  const source = new Uint8Array(buffer), result = new Uint8Array(buffer.byteLength);
  let j = 0;
  for (let c = 0; c < stride; c++) {
    for (let i = c; i < result.length; i += stride) result[i] = source[j++];
  }
  return new Type(result.buffer);
}
// how each surface answers the light: [roughness of what stands up, of what lies deep, metal]
const KIND = { z: [.17, .74, 0], s: [.80, .92, 0], c: [.52, .70, 0], f_lozenge: [.20, .62, 0], f_blue: [.18, .66, 0], f_green: [.20, .66, 0], w_carve: [.55, .8, 0], w_strap: [.52, .78, 0], w_spindle: [.50, .9, 0], m_studs: [.34, .55, 1], f_chevron: [.24, .7, 0], z_floor: [.18, .68, 0], f_marble: [.24, .5, 0], f_bejmat: [.46, .8, 0], w_cedar: [.58, .78, 0], w_paint: [.36, .6, 0], w_lattice: [.40, .6, 0], g_iron: [.42, .5, 0], p_tadelakt: [.80, .88, 0], r_tile: [.30, .8, 0], e_soil: [.96, .98, 0], m_glass: [.10, .3, 0], m_brass: [.30, .46, 1], m_lamp: [.4, .4, 0], e: [.92, .97, 0], f: [.62, .84, 0], x: [.80, .9, 0], z_basin: [.44, .85, 0], z_mesh: [.18, .72, 0], z_badi: [.26, .80, 0], z_small: [.24, .78, 0], w_minbar: [.40, .66, 0], w_riser: [.40, .66, 0] };
export const L = { sky: { value: 1 }, sunP: { value: new THREE.Vector3() }, sunI: { value: 1 }, sunF: { value: 0 }, lampC: { value: new THREE.Vector3(1, .66, .34) }, fine: { value: 1 }, caveK: { value: 0 }, pools: false, cave: { value: new THREE.Vector4(0, 0, 0, 0) } };   // cave: the ground under which the lamps burn by day too, x0, z0, x1, z1
export const M = { uCube: { value: null }, uCubeAt: { value: new THREE.Vector3() }, uLo: { value: new THREE.Vector3(1, 1, 1) }, uHi: { value: new THREE.Vector3() }, uCubeK: { value: 0 }, uMir: { value: null }, uMirM: { value: new THREE.Matrix4() }, uMirY: { value: 0 }, uMirK: { value: 0 }, uIn: { value: 0 } };   // what mirrors.js fills in
const stack = (d, w, h, n, o) => { const t = new THREE.DataArrayTexture(d, w, h, n); Object.assign(t, { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, unpackAlignment: 1, ...o }); t.needsUpdate = true; return t; };
// Decode the WebPs exactly as before. The export stores twelve sheets per pair
// of files. Keep the compressed data in flight, unpack one pair while decoding
// the next, and release each pair as soon as its last layer is consumed.
function reader(w, h) {
  const ctx = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
  // Every sheet and light map in the export is opaque.
  return (image, row = 0) => {
    ctx.drawImage(image, 0, row * h, w, h, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h).data;
  };
}
function sheet(col, rel, i, S, a, b) {
  const o = i * S * S;
  const dest = new Uint32Array(col.buffer, o * 4, S * S);
  dest.set(new Uint32Array(a.buffer, a.byteOffset, S * S));
  for (let y = 0; y < S; y++) {
    let p = y * S * 12, q = o + y * S;
    for (let x = 0; x < S; x++, p += 4, q++) {
      col[q * 4 + 3] = b[p + S * 8];
      rel[q * 2] = b[p];
      rel[q * 2 + 1] = b[p + S * 4];
    }
  }
  // Restore the two rows at each seam where the next sheet's colour bled over.
  for (const [to, from] of [[0, 2], [1, 2], [S - 1, S - 3], [S - 2, S - 3]]) {
    col.copyWithin((o + to * S) * 4, (o + from * S) * 4, (o + from * S + S) * 4);
  }
}
export async function pictures(low, pause = async () => {}) {
  const suffix = low ? '_s.webp' : '.webp', S = low ? 512 : 1024;
  const plan = json('palace.json'), pending = [];
  const track = p => {
    pending.push(p);
    p.catch(() => {}); // surfaced when the consumer awaits this sheet
    return p;
  };
  const pair = i => [source('colour' + i + suffix), source('relief' + i + suffix)];
  const start = sources => sources.map(read => track(read()));
  let next = start(pair(0));
  const E = ['sky', 'sun1', 'sun2', 'sun3', 'lamp'].map(k => track(picture('light_' + k + suffix)));
  const D = track(picture('lean' + suffix)), F = track(picture('floor.webp'));
  try {
    const J = await plan, n = J.layers.length;
    const rest = Array.from({ length: Math.ceil(n / 12) - 1 }, (_, i) => pair(i + 1));
    const col = new Uint8Array(S * S * 4 * n), rel = new Uint8Array(S * S * 2 * n);
    const colour = reader(S, S), relief = reader(3 * S, S);
    for (let part = 0; part * 12 < n; part++) {
      const [c, r] = await Promise.all(next);
      if (rest[part]) next = start(rest[part]);
      for (let row = 0; row < 12 && part * 12 + row < n; row++) {
        sheet(col, rel, part * 12 + row, S, colour(c, row), relief(r, row));
        await pause();
      }
      c.close(); r.close();
    }
    const mip = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: low ? 4 : 16 };
    const { width: W, height: H } = await E[0], light = reader(W, H);
    const lit = new Uint8Array(W * H * 4 * 5);
    for (let i = 0; i < 5; i++) {
      const b = await E[i];
      lit.set(light(b), i * W * H * 4);
      b.close();
      await pause();
    }
    const d = await D, w = d.width / 2, h = d.height / 5, slopes = reader(w * 2, h);
    const lean = new Uint8Array(w * h * 2 * 5);
    for (let i = 0; i < 5; i++) {
      const b = slopes(d, i);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const k = (i * h + y) * w + x, p = y * w * 2 + x;
        lean[k * 2] = b[p * 4]; lean[k * 2 + 1] = b[(p + w) * 4];
      }
    }
    d.close();
    const f = await F, floor = reader(f.width, f.height)(f);
    f.close();
    return { J, floor, tex: { uSheet: { value: stack(col, S, S, n, { ...mip, colorSpace: THREE.SRGBColorSpace }) }, uSlopes: { value: stack(rel, S, S, n, { ...mip, format: THREE.RGFormat }) }, uTraced: { value: stack(lit, W, H, 5, {}) }, uLean: { value: stack(lean, w, h, 5, { format: THREE.RGFormat }) } } };
  } catch (e) {
    for (const p of pending) p.then(b => b.close(), () => {});
    throw e;
  }
}
const HEAD = (J) => /* glsl */`
precision highp sampler2DArray; uniform sampler2DArray uSheet, uSlopes, uTraced, uLean; uniform vec4 uKind[${J.layers.length}]; uniform vec2 uSize[${J.layers.length}]; uniform float uTop[5];
uniform float uSkyK, uSunI, uSunF, uFine, uCubeK, uMirY, uMirK, uIn, uCaveK; uniform vec4 uCave; uniform vec3 uSunP, uLampC, uCubeAt, uLo, uHi; uniform samplerCube uCube; uniform sampler2D uMir; uniform mat4 uMirM;
varying vec2 vLm; varying vec3 vTint, vSkyL; vec3 gT, gB; float gHard; float burn(vec3 p){ return p.y < -.03 && p.x > uCave.x && p.x < uCave.z && p.z > uCave.y && p.z < uCave.w ? max(uLamp, uCaveK) : uLamp; } vec3 wick(vec3 p){ return p.y < -.03 && p.x > uCave.x && p.x < uCave.z && p.z > uCave.y && p.z < uCave.w ? uLampC * vec3(.92, 1.06, 1.6) : uLampC; }   // below ground: electric bulbs for the visitors, whiter than a flame

// one set of traced light, for a face that leans: a, b = how far to the right and to the top of its chart, n = how far it still looks straight out
vec3 traced(int k, vec2 l, float n, float a, float b){ vec2 d = texture(uLean, vec3(l, float(k))).rg * 2. - 1.; return pow(texture(uTraced, vec3(l, float(k))).rgb, vec3(${J.light.gamma.toFixed(2)})) * uTop[k] * max(n + (d.x * a + d.y * b) * 1.15, .06); }
`;
const SURF = (J, open) => { const at = (k) => J.layers.indexOf(k); return /* glsl */`
  int ly = int(vSurf.y + .5); float fl = float(ly); vec4 kd = uKind[ly]; vec2 sz = uSize[ly], q = vec2(vM.x, -vM.y), gx = dFdx(q), gy = dFdy(q); vec3 N = normalize(vWN), X = dFdx(vWP), Y = dFdy(vWP), r1 = cross(Y, N), r2 = cross(N, X); float dt = dot(X, r1); dt = sign(dt) * max(abs(dt), 1e-12);
  vec3 gu = (r1 * gx.x + r2 * gy.x) / dt, gv = -(r1 * gx.y + r2 * gy.y) / dt, uT = normalize(gu + 1e-9), uB = normalize(gv + 1e-9); { vec2 lx = dFdx(vLm), ly_ = dFdy(vLm); gT = normalize((r1 * lx.x + r2 * ly_.x) / dt + 1e-9); gB = normalize((r1 * lx.y + r2 * ly_.y) / dt + 1e-9); }
  float deep = ${J.layers.map((k, i) => (k[0] === 's' || k === 'w_carve' || k === 'w_strap' || k === 'w_spindle' || k === 'w_minbar' || k === 'e_brick' || k === 'e_pise' ? 'ly == ' + i : '')).filter(Boolean).join(' || ')} ? min(kd.w, .05)${at('e_brick') < 0 ? '' : ` * (ly == ${at('e_brick')} ? .5 : 1.)`} : 0., near_ = uFine * smoothstep(5., 3., dist) * ${at('e_brick') < 0 ? 'smoothstep(.10, .42, dot((cameraPosition - vWP) / dist, N))' : `mix(smoothstep(.10, .42, dot((cameraPosition - vWP) / dist, N)), smoothstep(.34, .74, dot((cameraPosition - vWP) / dist, N)), ly == ${at('e_brick')} ? 1. : 0.)`}; if (deep > .0035 && near_ > 0.) { vec3 v = (cameraPosition - vWP) / dist; vec2 s = vec2(dot(v, uT) / sz.x, -dot(v, uB) / sz.y) * deep * near_ / max(dot(v, N), .45), p = q; for (int i = 0; i < 6; i++) p = q + s * (textureGrad(uSheet, vec3(p, fl), gx, gy).a - 1.); q = p; }   /* carving seen from the side: what lies deep moves behind what stands up */
  ${at('e_pise') < 0 ? '' : `if (ly == ${at('f_bejmat')} || ly == ${at('f_pave')}) { gx *= .5; gy *= .5; }   /* the joints of a floor stay legible to eight metres */`} vec4 c = textureGrad(uSheet, vec3(q, fl), gx, gy); if (${J.layers.map((k, i) => ('zf'.includes(k[0]) && !['f_marble', 'f_bejmat', 'f_pave'].includes(k) ? 'ly == ' + i : '')).filter(Boolean).join(' || ') || 'false'}) c.rgb = mix(c.rgb, textureLod(uSheet, vec3(q, fl), 9.).rgb, ${at('e_pise') < 0 ? '.80 * smoothstep(.007, .030, px)' : '.62 * smoothstep(.012, .055, px)'});
  float far_ = 0.; ${at('e_pise') < 0 ? '' : `if (ly == ${at('e_pise')} || ly == ${at('e_render')} || ly == ${at('e_soil')} || ly == ${at('e_lime')} || ly == ${at('f_pave')} || ly == ${at('e_brick')}) { /* no drawing may be seen to repeat: near by it is laid over itself at another size, in patches; from afar only what is written on the wall itself stays */ vec3 me_ = textureLod(uSheet, vec3(q, fl), 10.).rgb; if (ly != ${at('f_pave')} && ly != ${at('e_brick')}) { vec2 q2 = q * .41 + vec2(.37, .61); c.rgb = mix(c.rgb, textureGrad(uSheet, vec3(q2, fl), gx * .41, gy * .41).rgb, .75 * smoothstep(.40, .60, tri(vWP, .11).b)); } far_ = ly == ${at('e_brick')} ? smoothstep(12., 32., dist) : ly == ${at('f_pave')} ? smoothstep(9., 34., dist) : smoothstep(7., 30., dist); c.rgb = mix(c.rgb, me_, (ly == ${at('e_pise')} ? .62 : .9) * far_); }`} ${open ? '{ /* from afar the bars run together: what is left is a screen, a little darker, never broken letters */ float run_ = smoothstep(.035, .13, max(length(gx), length(gy))); c.a = mix(c.a, .5, run_); c.rgb = mix(c.rgb, vec3(.105, .070, .036) + c.rgb * .16, run_); if (c.a < .3) discard; }' : ''} vec2 s = textureGrad(uSlopes, vec3(q, fl), gx, gy).rg * 2. - 1.0039; float nz_ = sqrt(max(1. - dot(s, s), .08)); slp = -(uT * s.x + uB * s.y) / nz_ * (${J.layers.map((k, i) => ('cwp'.includes(k[0]) && k !== 'w_carve' ? 'ly == ' + i : '')).filter(Boolean).join(' || ')} ? .45 : 1.) * mix(.35, 1., smoothstep(.02, .30, abs(dot((cameraPosition - vWP) / dist, N)))) * (1. - .8 * far_);
  ${at('f_marble') < 0 ? '' : `if (ly == ${at('f_marble')}) slp *= .3;   /* the joints of a marble floor are as good as flush */`} vec4 w1 = tri(vWP, .33), w2 = tri(vWP, 1.7); alb = c.rgb * vTint * (.90 + .20 * mix(w1.r, .5, ${at('p_tadelakt') < 0 ? '' : `ly == ${at('p_tadelakt')} ? .62 : `}smoothstep(9., 30., dist))); metal = kd.z; float up = smoothstep(.35, .75, c.a);${J.layers.map((k, i) => (/^s_(?!lace)/.test(k) ? 'ly == ' + i : '')).filter(Boolean).length ? ` if (${J.layers.map((k, i) => (/^s_/.test(k) ? 'ly == ' + i : '')).filter(Boolean).join(' || ')}) alb = mix(alb, vec3(.60, .545, .47) * (.62 + .38 * up), .55 * (1. - up));` : ''} rgh = mix(kd.y, kd.x, up); /* worn and polished by a hundred and thirty years of feet and hands: no two spots shine alike */ rgh *= .92 + .10 * w1.a + .08 * w2.r; rgh = mix(rgh, max(rgh, .3), smoothstep(.004, .02, px)); if (N.y > .9 && (ly == ${at('f_lozenge')} || ly == ${at('f_green')})) { float o_ = smoothstep(.15, .5, pow(texture(uTraced, vec3(vLm.x, 1. - vLm.y / ${J.light.h.toFixed(6)}, 0.)).g, ${J.light.gamma.toFixed(2)}) * uTop[0]); rgh = mix(rgh, max(rgh + .12, .40 + .14 * w2.b), o_); }   /* under the open sky rain and sand have taken the polish */ dim = 0.; gHard = up;
  ${at('e_pise') < 0 ? '' : `if (ly == ${at('e_pise')} || ly == ${at('e_render')}) { /* no two stretches of an old earth wall are alike: washed pale above, streaked by rain, damp and dark at the foot */ vec4 w0 = tri(vWP, .042), w9 = tri(vWP, .0127), w3 = tri(vWP * vec3(1., .13, 1.), .62); w3 = mix(w3, vec4(.5), smoothstep(16., 45., dist)); alb *= .84 + .32 * w9.g; alb *= (.86 + .28 * w0.r) * (.88 + .24 * w3.g); alb = mix(alb, vec3(dot(alb, vec3(.33))) * vec3(1.27, .97, .82), .14 + .28 * smoothstep(.45, .75, w0.b)); alb *= mix(.84, 1., smoothstep(-.05, 1.1 + 1.2 * w1.g, vWP.y)); alb *= vec3(1., 1.03, 1.22); /* the pink of Marrakech */
    if (ly == ${at('e_pise')} && abs(vWN.y) < .5) { /* the holes the scaffold has left, in rows between two lifts: a third are filled up, some have broken out, no two are of one size */ float u_ = abs(vWN.x) > .7 ? vWP.z + 31. : vWP.x; vec2 c_ = vec2(u_ / 1.16, vWP.y / .86), i_ = floor(c_), f_ = (fract(c_) - .5) * vec2(1.16, .86); float a_ = h21(i_ + 3.7), b_ = h21(i_ + 17.3), e_ = h21(i_ + 41.9); vec2 q_ = f_ - vec2((b_ - .5) * .62, -.30 + .10 * (e_ - .5)); float sz_ = mix(.038, .072, b_ * b_), wide = step(.84, e_); sz_ *= 1. + 1.3 * wide * a_; float d_ = max(abs(q_.x), abs(q_.y) * mix(.9, 1.2, e_)) + (w2.r - .5) * (.03 + .10 * wide), pv_ = step(vWP.x, -51.) * step(-67., vWP.x) * step(abs(vWP.z), 8.) * step(7.4, vWP.y), on_ = step(mix(h21(floor(i_ / vec2(6., 3.)) + 9.1) < .42 ? .42 : .80, .10, pv_), a_), m_ = on_ * (1. - smoothstep(sz_ - px, sz_ + px + .006, d_)); vec3 v_ = normalize(vWP - cameraPosition); float sill = smoothstep(-sz_ * .2, -sz_, q_.y) * clamp(-v_.y * 3., 0., 1.);
      m_ *= mix(1. - .55 * smoothstep(40., 95., dist), 1., pv_); { /* the joints between two lifts of earth, eighty-six centimetres apart, eaten by the rain here and whole there */ float lf_ = abs(fract(vWP.y / .86 + .12 * (w0.g - .5) + .5) - .5) * .86, jo_ = smoothstep(.35, .62, w1.g * .5 + w0.b * .5); alb *= 1. - (.07 + .20 * jo_) * exp(-pow(lf_ / (.028 + .6 * px), 2.)) * (1. - .5 * smoothstep(50., 110., dist)); alb *= .93 + .14 * h21(vec2(floor(vWP.y / .86 + .5), floor(u_ / 7.) + .5)); } alb *= mix(1., .10 + .35 * sill, m_); alb *= 1. - .16 * on_ * exp(-pow(q_.x / (sz_ * .9), 2.)) * step(q_.y, 0.) * exp(q_.y / .30) * (1. - m_); slp += vec3(0., 1., 0.) * on_ * (1. - m_) * .5 * exp(-pow(max(d_ - sz_, 0.) / .02, 2.)) * sign(-q_.y) * clamp(1.3 - px * 40., 0., 1.); } }
  if (uCaveK > .01 && vWP.y < -.5 && vWP.x > uCave.x && vWP.x < uCave.z && vWP.z > uCave.y && vWP.z < uCave.w) { /* below the ground: lime has come out of the brick, water stands in the foot of the walls and leaves its salt where it dries, dust lies on the floor */ vec3 day0 = alb; float k_ = vWP.y + 4.8, l_ = dot(alb, vec3(.3333)); vec4 w0 = tri(vWP, .21); if (ly == ${at('e_brick')} || ly == ${at('e_render')}) { if (abs(vWN.y) < .9 || k_ > .5) { alb = mix(alb, l_ * vec3(1.16, 1.0, .84), .34 + .34 * smoothstep(.35, .7, w0.g)); alb = mix(alb, vec3(.50, .44, .37), .36 * smoothstep(.56, .74, w0.b * .6 + w2.g * .4)); float h_ = vWP.x * 1.3 + vWP.z * .9 + vWN.x * 5. + vWN.z * 2.3, e_ = .82 + .24 * sin(h_ * .83) + .12 * sin(h_ * 2.1 + 1.7) + .06 * sin(h_ * 5.3) + .22 * (w2.g - .5), dm_ = (1. - smoothstep(e_ - .16, e_ + .07, k_)) * (.55 + .45 * smoothstep(e_, 0., k_)); /* one band of damp, wavering, darkest at the foot */ alb *= mix(vec3(1.), vec3(.60, .60, .62), dm_); alb = mix(alb, vec3(.60, .56, .50), .62 * exp(-pow((k_ - e_ - .08) / .10, 2.)) * smoothstep(.42, .72, w2.g * .5 + tri(vWP, 6.).r * .5)); /* salt, in powdery patches */ alb = mix(alb, alb * vec3(.66, .78, .56), smoothstep(.62, .8, w0.a) * dm_ * .8); rgh = mix(.94, .72, dm_); alb *= 1. - .22 * smoothstep(2.3, 3.0, k_) * w0.g; } else { rgh = .9; alb = mix(alb, vec3(.42, .35, .28), .3 + .4 * w0.g); } }
    else if (ly == ${at('f_bejmat')}) { rgh = .90; alb = mix(alb, l_ * vec3(1.10, 1., .88), .40); alb = mix(alb, vec3(.40, .335, .265), .24 + .22 * smoothstep(.25, .85, w0.g * .6 + w2.r * .4)); alb *= mix(1., mix(.42, 1.06, smoothstep(.15, .60, c.a)), smoothstep(16., 6., dist)); alb *= .82 + .36 * w1.b; } alb = mix(day0, alb, smoothstep(-.6, -2.8, vWP.y)); }
  if (ly == ${at('f_pave')} || ly == ${at('e_soil')}) { vec4 w0 = tri(vWP, .06); alb *= .80 + .40 * w0.r; alb = mix(alb, alb * vec3(1.05, .97, .88), w0.b); if (ly == ${at('e_soil')}) { alb = mix(vec3(dot(alb, vec3(.3333))) * vec3(1.16, .98, .86), alb, .55); if (vWP.y > -1.2) alb = mix(alb, vec3(.62, .48, .39) * (.84 + .32 * w1.g), .66); else if (uCaveK > .01 && vWP.z > uCave.y && vWP.x > uCave.x && vWP.x < uCave.z) alb = mix(alb, vec3(.43, .355, .285) * (.8 + .4 * w1.g), .7); } }
  if (vWP.y > -.4 && (ly == ${at('e_brick')} || ly == ${at('f_bejmat')})) { float l_ = dot(alb, vec3(.3333)); alb = mix(alb, l_ * vec3(1.26, .97, .84), .42) * (ly == ${at('f_bejmat')} ? 1.12 : 1.); }   /* old brick in the open has bleached to the colour of the earth round it */
  if (ly == ${at('w_minbar')}) { float l_ = dot(alb, vec3(.3333)); alb = mix(alb, vec3(.066, .035, .020), .72 * (1. - smoothstep(.10, .26, l_))) * .9; }`}
  ${at('p_tadelakt') < 0 || at('e_pise') >= 0 ? '' : `if (ly == ${at('p_tadelakt')} && abs(vWN.y) < .5 && vWP.y < 1.25 && vWP.y > -.05) { /* hands, shoulders and brooms on the jambs of the doors: the only bare plaster within reach */ float r_ = smoothstep(.85, .05, vWP.y), g_ = tri(vWP, 3.1).g; alb = mix(alb, alb * vec3(.88, .82, .74), r_ * smoothstep(.35, .75, w2.r * .5 + g_ * .5)); float ch_ = smoothstep(.845, .87, tri(vWP, .8).b * .62 + w2.r * .28 + r_ * .10) * smoothstep(.70, .4, vWP.y); alb = mix(alb, vec3(.62, .52, .42), ch_ * .7); }`}
  if (ly == ${at('c_cart')}) { /* the great ceiling of the council: wine red and dark green, not scarlet and mint */ float l_ = dot(alb, vec3(.2126, .7152, .0722)); alb = mix(vec3(l_), alb, .74) * vec3(.78, .74, .72); }
  if (ly == ${at('m_lamp')}) { /* pierced brass and coloured panes */ vec2 l_ = vec2(q.x * .30 / .1296, -q.y * 3.), i_ = floor(l_), f_ = abs(fract(l_) - .5); float k_ = h21(i_ + floor(vWP.xz) * 3.1), bar_ = max(step(.43, max(f_.x, f_.y)), step(abs(f_.x + f_.y - .40), .025)); vec3 pane = k_ < .22 ? vec3(.75, .07, .04) : k_ < .40 ? vec3(.05, .16, .62) : k_ < .52 ? vec3(.05, .42, .14) : vec3(.95, .62, .24); if (f_.x + f_.y < .40) pane = vec3(.98, .70, .34); alb = mix(pane * .8, vec3(.62, .43, .17), bar_); rgh = mix(.12, .4, bar_); metal = bar_ * .6; glow = pane * .10 * (1. - bar_) * uSunI + pane * vec3(1., .72, .42) * burn(vWP) * (2.0 + 1.0 * w2.g) * (1. - bar_); }
  if (ly == ${at('m_lamp')} && uCaveK > .01) { /* below the ground: a bare bulb */ alb = vec3(.86, .84, .78); rgh = .25; metal = 0.; glow = vec3(1., .80, .56) * burn(vWP) * 3.4; }
  if (ly == ${at('m_glass')}) { alb *= .5; rgh = .12; }`; };
// the coloured windows over the door of the northern room of the small riad: where the sun comes through them, their panes lie on the floor and climb the wall
const GLASS = (J) => { const g = (J.glass || []).find((g) => g[0] === 'z' && g[2] < 0 && g[1] < g[4] && g[5] < -70), m = J.layers.indexOf('m_glass'); if (!g || m < 0) return ''; const s = J.sheets.m_glass, R = J.rooms.find((r) => r.name === 'small_n'); return /* glsl */`if (uSunDir.z > .05 && uSunDir.y > .05 && vWP.z < ${g[1].toFixed(3)} && vWP.z > ${(R.z0 - .02).toFixed(3)} && vWP.x > ${(R.x0 - .02).toFixed(3)} && vWP.x < ${(R.x1 + .02).toFixed(3)}) { float t_ = (${(g[1] + .35).toFixed(3)} - vWP.z) / uSunDir.z; vec3 h_ = vWP + uSunDir * t_; vec2 u_ = vec2(${g[5].toFixed(3)} - h_.x, h_.y - ${g[6].toFixed(3)}); float i_ = clamp(floor(u_.x / .62 + .5), -1., 1.); vec2 v_ = vec2(u_.x - i_ * .62, u_.y - .10); float w_ = .012 + .0046 * t_, in_ = smoothstep(.20 + w_, .20 - w_, abs(v_.x)) * smoothstep(-w_, w_, v_.y) * (v_.y < .42 ? 1. : smoothstep(1. + w_ * 4., 1. - w_ * 4., length(vec2(v_.x / .20, (v_.y - .42) / .24)))); vec3 pane_ = textureLod(uSheet, vec3((u_.x - i_ * .62 + .15) / ${s.w * .62}, -(u_.y - .12) / ${s.h * .62}, ${m}.), 2.5 + t_ * .35).rgb; E += uSunP * max(dot(nW, uSunDir), 0.) * in_ * pane_ * 1.1 / room_; }`; };
const OWN = (J) => /* glsl */`
{ vec3 nW = normalize((vec4(normal, 0.) * viewMatrix).xyz), gN = normalize(vWN) * faceDirection; vec2 l = vec2(vLm.x, 1. - vLm.y / ${J.light.h.toFixed(6)}); float n_ = .5 * (1. + dot(gN, nW)), a_ = dot(nW, gT), b_ = dot(nW, gB); int k_ = int(uSunI + .5);
  vec3 eS = traced(0, l, n_, a_, b_), E = eS * vSkyL * uSkyK; float room_ = max(1., pow(1.0 / (dot(eS, vec3(.3333)) + .0025), .39)); if (uSunP.r > .001) E += (traced(k_, l, n_, a_, b_) * (1. - uSunF) + (uSunF > .01 ? traced(k_ + 1, l, n_, a_, b_) * uSunF : vec3(0.))) * uSunP; float burn_ = burn(vWP); if (burn_ > .01) { vec3 l4 = traced(4, l, n_, a_, b_); float y4 = dot(l4, vec3(.2126, .7152, .0722)); E += l4 * ${J.layers.includes('e_pise') ? '1.' : 'clamp(pow(y4 / .24, .75), .62, 3.2)'} * wick(vWP) * burn_; }   /* the eye sees a flame's pool and the dark between two lamps, where a table of numbers sees one even glow */ ${J.layers.includes('m_glass') ? `if (int(vSurf.y + .5) == ${J.layers.indexOf('m_glass')}) E += (eS * vSkyL * uSkyK * .08 + .003 * uSunP) ;` : ''}
  if (${['g_iron', 'w_lattice'].map((k) => 'int(vSurf.y + .5) == ' + J.layers.indexOf(k)).join(' || ')}) E = max(E, .08 * vSkyL * uSkyK + E * .6);
  float day_ = smoothstep(.0, .5, dot(uSunP, vec3(.3333)) + .02); room_ = min(room_, mix(2.1, 20., day_));   /* by lamplight the corners keep their dark */ float lE = dot(E, vec3(.2126, .7152, .0722)); E = mix(vec3(lE), E, mix(.40, mix(.13, .80, smoothstep(.10, .60, dot(eS, vec3(.3333)))), day_)${J.layers.includes('e_pise') ? ' + (uCaveK > .01 && vWP.y < -.5 ? .10 * day_ : 0.)' : ''});   /* the eye takes the colour out of a room's light: a white wall reads white, by day nearly wholly, by lamplight by half */
  ${GLASS(J)}
  ${J.layers.includes('e_pise') ? `{ int l_ = int(vSurf.y + .5); if (vWP.y > -.4 || uCaveK < .01) E *= mix(vec3(1.), l_ == ${J.layers.indexOf('f_pave')} ? vec3(1.02, .96, .86) : l_ == ${J.layers.indexOf('z_basin')} ? vec3(1.12, .94, .74) : ${['e_pise', 'e_render', 'e_brick', 'e_soil'].map((k) => 'l_ == ' + J.layers.indexOf(k)).join(' || ')} ? vec3(1.04, .925, .82) : vec3(1.015, .97, .92), day_); }   /* shade between walls of red earth: what the sky gives in blue, the ground opposite gives back in rose */` : ''}
  E *= room_;   /* the eye opens up for what lies in the shade, as a photographer lifts it */
  float me_ = metalnessFactor, ro_ = roughnessFactor; vec3 al_ = diffuseColor.rgb; reflectedLight.indirectDiffuse = al_ * (1. - me_) * E;
  vec3 V_ = normalize(vWP - cameraPosition), R_ = reflect(V_, nW), F0_ = mix(vec3(.04), al_, me_), F_ = F0_ + (max(vec3(1. - ro_), F0_) - F0_) * pow(1. - clamp(-dot(V_, nW), 0., 1.), 5.) * (gN.y > .9 ? 1. : .16);   // hand-cut tiles on a wall never lie in one plane: seen from the side they do not turn into a mirror
   float see_ = smoothstep(.15, .75, dot(eS, vec3(.3333))); vec3 S_ = reflectedLight.indirectSpecular * see_ * see_ + F_ * E * (1. - see_) * .6;
  float wall_ = 9.; bool in_ = all(greaterThan(vWP, uLo - .06)) && all(lessThan(vWP, uHi + .06)); if (uIn > .5 && in_) S_ = F_ * E; else if (uCubeK > .01 && all(greaterThan(vWP, uLo - .06)) && all(lessThan(vWP, uHi + .06))) { vec3 i_ = 1. / (R_ + step(abs(R_), vec3(1e-4)) * 1e-4), f_ = max((uHi - vWP) * i_, (uLo - vWP) * i_); float t_ = max(min(f_.x, min(f_.y, f_.z)), 0.); wall_ = t_; vec3 d_ = vWP + R_ * t_ - uCubeAt; vec3 c_ = textureLod(uCube, d_, sqrt(ro_) * 5.2).rgb; float top_ = 5. * dot(E, vec3(.3333)) + .02; c_ *= top_ / (top_ + dot(c_, vec3(.3333)) * (gN.y > .9 ? .25 : 1.)); /* a bright doorway must not drown the colours of the tiles */ S_ = mix(S_, mix(F_ * c_, F_ * E, smoothstep(.45, .8, ro_)), uCubeK); }   // the walls of the room we stand in, at their true distance
  if (uMirK > .01 && gN.y > .9 && abs(vWP.y - uMirY) < .03 && ro_ < .62) { vec4 p_ = uMirM * vec4(vWP, 1.); vec2 u_ = p_.xy / p_.w + vec2(dot(nW, normalize(cross(V_, vec3(0., 1., 0.)))), -dot(nW, normalize(vec3(V_.x, 0., V_.z)))) * .10 * min(1., wall_); float d_ = length(vWP - cameraPosition); S_ = mix(S_, F_ * min(textureLod(uMir, u_, clamp(ro_ * 9. - 0.6, 0., 6.)).rgb, vec3(8.)), uMirK * smoothstep(.66, .40, ro_) * smoothstep(.04, .22, wall_)); }   // a polished floor
  if (gN.y > .9) { float tp_ = 3.2 * dot(E, vec3(.3333)) + .06; S_ *= tp_ / (tp_ + dot(S_, vec3(.3333))); }   // seen from a hand's breadth above it, it must not burn out
  reflectedLight.indirectSpecular = S_; }`;
export function palace({ J, tex }, { low = false } = {}) {
  const g = new THREE.Group(), m = J.mesh, n = m.n, p16 = raw(m, 'pos', Int16Array), P = new Float32Array(n * 3), S = new Float32Array(n * 2), lay = raw(m, 'layer', Uint8Array), t = raw(m, 'tint', Uint8Array); g.name = 'palace'; L.pools = !J.layers.includes('e_pise');
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) P[i * 3 + c] = p16[i * 3 + c] * m.scale[c]; S[i * 2] = 1; S[i * 2 + 1] = lay[i]; }
  const at = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(raw(m, 'nor', Int8Array), 3, true), uv: new THREE.BufferAttribute(raw(m, 'uv', Float32Array), 2), aLm: new THREE.BufferAttribute(raw(m, 'lm', Uint16Array), 2, true), aTint: new THREE.BufferAttribute(t, 3, true), aSurf: new THREE.BufferAttribute(S, 2) };
  // Stable partition in typed storage. El Badi has no lattice.
  const tri = raw(m, 'tri', Uint32Array), lattice = J.layers.indexOf('w_lattice'), iron = J.layers.indexOf('g_iron');
  const openAt = i => lay[tri[i]] === lattice || lay[tri[i]] === iron;
  let split = tri.length;
  if (lattice >= 0 || iron >= 0) for (let i = 0; i < tri.length; i += 3) if (openAt(i)) split -= 3;
  const A = tri.subarray(0, split), B = new Uint32Array(tri.length - split);
  if (B.length) for (let i = 0, a = 0, b = 0; i < tri.length; i += 3) {
    const open = openAt(i), dest = open ? B : A, j = open ? b : a;
    dest[j] = tri[i]; dest[j + 1] = tri[i + 1]; dest[j + 2] = tri[i + 2];
    if (open) b += 3; else a += 3;
  }
  const uni = { ...tex, ...M, uKind: { value: J.layers.map((k) => { const q = KIND[k] || KIND[k[0]]; return new THREE.Vector4(q[0], q[1], q[2], J.sheets[k].deep); }) }, uSize: { value: J.layers.map((k) => new THREE.Vector2(J.sheets[k].w, J.sheets[k].h)) }, uTop: { value: J.light.max }, uSkyK: L.sky, uSunP: L.sunP, uSunI: L.sunI, uSunF: L.sunF, uLampC: L.lampC, uFine: L.fine, uCave: L.cave, uCaveK: L.caveK }; L.fine.value = low ? 0 : 1;
  const VL = `attribute vec2 aLm; attribute vec3 aTint; varying vec2 vLm; varying vec3 vTint, vSkyL; uniform sampler2D uSky; uniform float uSkyGain; vec3 skyV(vec3 d){ float e = asin(clamp(d.y, -1., 1.)); return textureLod(uSky, vec2(atan(d.z, d.x) / 6.2831853 + .5, .5 + .5 * sqrt(abs(e) / 1.5707963)), 0.).rgb * uSkyGain; }`;
  const VP = 'vLm = aLm; vTint = aTint * 1.59375; vSkyL = skyV(vec3(0., 1., 0.)) * .2 + .2 * (skyV(vec3(.7, .7, .14)) + skyV(vec3(-.7, .7, -.14)) + skyV(vec3(.14, .7, -.7)) + skyV(vec3(-.14, .7, .7)));';
  for (const [I, open] of [[A, false], [B, true]]) {
    const G = new THREE.BufferGeometry(); for (const k in at) G.setAttribute(k, at[k]); G.setIndex(new THREE.BufferAttribute(I, 1)); G.computeBoundingSphere();
    const mt = mat({ side: open ? THREE.DoubleSide : THREE.FrontSide, shadowSide: THREE.DoubleSide }, SURF(J, open), HEAD(J), uni); Object.assign(mt.userData, { vlib: VL, vpost: VP, ownLight: OWN(J) }); const o = new THREE.Mesh(G, mt); o.castShadow = o.receiveShadow = true; o.name = open ? 'lattice' : 'palace';
    if (open) { const d = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); d.onBeforeCompile = (s) => { s.uniforms.uSheet = tex.uSheet; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aSurf; varying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = vec3(uv.x, -uv.y, aSurf.y);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uSheet; varying vec3 vQ;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (texture(uSheet, vec3(vQ.xy, floor(vQ.z + .5))).a < .3) discard;'); }; d.customProgramCacheKey = () => 'bahia-lattice'; o.customDepthMaterial = d; castIn(o, 1); }
    if (!open) sections(o);
    g.add(o);
    if (!open && !low) {   // the walls go on a little below the floor, only for the mirror in it: otherwise it would look out under them
      const E = new Map(), q = []; for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const a = I[i + e], b = I[i + (e + 1) % 3]; if (P[a * 3 + 1] > .012 || P[b * 3 + 1] > .012 || Math.abs(at.normal.getY(a)) > .5 || Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 2] - P[b * 3 + 2]) < .02) continue; q.push(a, b); }
      const K = new THREE.BufferGeometry(), c = q.length; for (const k in at) { const s = at[k], n = s.itemSize, X = new s.array.constructor(c * 2 * n); for (let i = 0; i < c; i++) for (let j = 0; j < 2; j++) for (let l = 0; l < n; l++) X[(i * 2 + j) * n + l] = s.array[q[i] * n + l] - (j && k === 'position' && l === 1 ? .6 : 0); K.setAttribute(k, new THREE.BufferAttribute(X, n, s.normalized)); }
      const F = []; for (let i = 0; i < c; i += 2) { const a = i * 2, b = a + 2; F.push(a, a + 1, b, b, a + 1, b + 1); } K.setIndex(F); K.boundingSphere = G.boundingSphere; const k = new THREE.Mesh(K, mt); k.visible = false; k.name = 'skirt'; g.add(k); g.skirt = k;
    }
  }
  return g;
}
// The light of an hour: how strong the sky and the sun are, and between which two of the traced hours the sun stands
export const HOUR = [7.9, 11.2, 16.9];
export function hour(h, sky, k) { const s = sky.sun.y > 0 ? sky.light : null, i = h < HOUR[1] ? 0 : 1; L.sky.value = k; L.sunP.value.set(s?.r || 0, s?.g || 0, s?.b || 0); L.sunI.value = 1 + i; L.sunF.value = Math.min(1, Math.max(0, (h - HOUR[i]) / (HOUR[i + 1] - HOUR[i]))); }
// The same light on the floors, for the fur and the feathers of whoever walks there
export class Floor {
  constructor({ J, floor }) { this.F = J.floor; this.d = floor; this.top = J.light.max; this.g = J.light.gamma; this.out = [0, 1, 2, 3, 4].map(() => new THREE.Vector3()); }
  at(x, z, deep = false) { const { x: x0, z: z0, cell, w, h } = this.F, u = Math.min(w - 1.01, Math.max(0, (x - x0) / cell - .5)), v = Math.min(h - 1.01, Math.max(0, (z - z0) / cell - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j; if (x < x0 || z < z0 || x > x0 + w * cell || z > z0 + h * cell) return null;
    for (let s = 0; s < 5; s++) { const o = this.out[s], q = (i, j, c) => (this.d[(((s + (deep ? 5 : 0)) * h + j) * w + i) * 4 + c] / 255) ** this.g; const f = (c) => ((q(i, j, c) * (1 - a) + q(i + 1, j, c) * a) * (1 - b) + (q(i, j + 1, c) * (1 - a) + q(i + 1, j + 1, c) * a) * b) * this.top[s]; o.set(f(0), f(1), f(2)); } return this.out; }
}

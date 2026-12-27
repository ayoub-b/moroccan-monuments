import { mat } from '../core/shade.js';
// The stones of the site. Colours are linear, measured by eye from photographs in neutral light.
const V = (r, g, b) => `vec3(${[r, g, b].map((c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).toFixed(4)).join(',')})`;
export const rgb = V;
// golden calcarenite of the minaret: thin courses, pale mortar, brown patina, streaks under the ledges
const ASHLAR = (o = '') => /* glsl */`
  vec4 a = tri(vWP, .11), b = tri(vWP, .9), c = tri(vWP, 4.3); vec4 big = tri(vWP, .021);
  vec3 k = blocks(vM + (b.rg - .5) * .012, .285, .72, .45); float jw = .010 + .010 * a.r, e = max(px, .002); float joint = 1. - smoothstep(jw - e, jw + e * 1.3, k.x); joint *= clamp(1.25 - px * 11., 0., 1.); joint *= smoothstep(.12, .5, a.g * .5 + b.r * .7);
  vec3 col = pal(${V(.735, .605, .45)}, ${V(.775, .65, .49)}, ${V(.815, .695, .535)}, k.y); col = mix(col, ${V(.70, .50, .325)}, smoothstep(.7, 1., fract(k.y * 7.3)) * .5); col *= .86 + .28 * a.r; col = mix(col, ${V(.60, .47, .35)}, smoothstep(.56, .9, big.a) * .42);
  col *= .88 + .24 * c.g; col *= 1. - .35 * smoothstep(.28, .06, c.b) * (1. - joint);
  float st = nz(vec2(vM.x * .55 + vM.y * .004, vM.y * .035)).r * .6 + nz(vec2(vM.x * 1.9, vM.y * .06)).a * .4; float led = smoothstep(5., 0., 26.7 - vWP.y) * step(vWP.y, 26.75) + smoothstep(3.6, 0., 13.95 - vWP.y) * step(vWP.y, 14.); col *= 1. - .42 * led * smoothstep(.42, .75, st) - .18 * smoothstep(.55, .85, st);
  col = mix(col, ${V(.83, .60, .36)}, .33 * smoothstep(.5, .85, big.r) * smoothstep(20., 38., vWP.y));
  col = mix(col, ${V(.62, .56, .47)}, .5 * smoothstep(.35, 1., vWN.y)); 
  alb = mix(col, ${V(.86, .79, .67)} * (.9 + .2 * b.g), joint * .8); float pil = smoothstep(0., max(.035, px * 3.5), k.x); hgt = (pil * .006 + (k.y - .5) * .006) * (1. - joint) + (a.r - .5) * .012 + (c.g - .5) * .0032 - smoothstep(.3, .0, c.b) * .006 * (1. - joint); rgh = .93; occ *= 1. - .3 * joint; ${o}`;
export const ashlar = () => mat({}, ASHLAR('alb *= mix(vec3(.46, .37, .29), vec3(1.), smoothstep(.25, .9, vSurf.x));'));
// carved work: same stone without courses showing strongly
export const carved = () => mat({}, ASHLAR('alb *= mix(vec3(.42, .34, .27), vec3(1.), smoothstep(.25, .9, vSurf.x));'));
export const marble = (tint = [.87, .85, .81]) => mat({}, `vec4 a = tri(vWP, .5), b = tri(vWP, 2.7); alb = ${V(...tint)} * (.9 + .16 * a.r); alb = mix(alb, ${V(.55, .52, .50)}, .4 * smoothstep(.62, .9, a.a)); rgh = .46 + .2 * b.g; hgt = (b.g - .5) * .0008; alb *= mix(vec3(.72, .62, .5), vec3(1.), smoothstep(.2, .8, vSurf.x));`);
export const metal = (c = [.55, .55, .52], r = .5, m = .6) => mat({}, `alb = ${V(...c)} * (.8 + .35 * tri(vWP, .8).r); rgh = ${r.toFixed(2)}; metal = ${m.toFixed(2)};`);
export const dark = () => mat({}, 'alb = vec3(.012, .009, .007); rgh = 1.; occ = .25;');
// drums of the columns: pale limestone, some rose, some grey with lichen; bedding lines; dark joints
export const drum = () => mat({}, /* glsl */`
  float id = vSurf.y; vec3 q = vWP + id * 17.; vec4 a = tri(q, .34), b = tri(q, 1.7), c = tri(q, 6.1); float t = h11(id * 91.7), t2 = h11(id * 37.1 + 2.); 
  vec3 base = pal(${V(.80, .765, .70)}, ${V(.79, .71, .62)}, ${V(.735, .645, .585)}, t * t * 1.05); float bed = nz(vec2(q.x * .05, vWP.y * 1.9 + a.r * .25 + id * 3.)).r; base = mix(base, base * ${V(.95, .87, .82)}, smoothstep(.45, .75, bed) * (.35 + .6 * t2)); base *= .84 + .3 * b.r;
  float lich = smoothstep(.5, .74, a.a * .65 + b.r * .35 + .12 * vWN.y); base = mix(base, ${V(.60, .59, .55)}, lich * .55); base = mix(base, ${V(.40, .37, .33)}, smoothstep(.62, .85, b.a) * .28); float pit = smoothstep(.30, .05, c.b) * step(.35, b.a) + .7 * smoothstep(.22, .04, b.b); base *= 1. - .5 * pit;
  float foot = smoothstep(.45, .0, vWP.y); base = mix(base, base * ${V(.80, .72, .62)}, foot * .6); alb = base * (.9 + .2 * c.g) * (.32 + .68 * smoothstep(.2, .72, vSurf.x)); rgh = .92; hgt = (a.r - .5) * .03 + (b.r - .5) * .014 + (c.g - .5) * .004 - pit * .009 - smoothstep(.4, .6, bed) * .003;`);
// lime-and-earth walls: ochre skin worn off a pink rubble core, water marks from the top
export const pise = () => mat({}, /* glsl */`
  vec4 a = tri(vWP, .07), b = tri(vWP, .37), c = tri(vWP, 2.3), f = tri(vWP, 7.); vec3 col = pal(${V(.58, .47, .385)}, ${V(.70, .58, .475)}, ${V(.80, .695, .59)}, clamp(a.r * .75 + b.r * .45 - .1, 0., 1.)); col = mix(col, ${V(.73, .575, .43)}, .45 * smoothstep(.55, .8, a.a)); 
  float worn = smoothstep(.56, .70, b.a * .6 + c.r * .22 + a.r * .25); col = mix(col, ${V(.60, .485, .40)} * (.75 + .5 * c.r), worn * .75); float lift = nz(vec2(vM.x * .1, vWP.y * .42 + b.r * .06)).g; col *= 1. - .22 * smoothstep(.62, .8, lift); float run = nz(vec2(vM.x * .42, vWP.y * .03)).a; col *= 1. - .35 * smoothstep(.55, .85, run) * smoothstep(0., 3., vWP.y); col = mix(col, ${V(.45, .40, .33)}, .45 * smoothstep(.45, 1., vWN.y)); col = mix(col, ${V(.86, .74, .62)}, .4 * smoothstep(1.1, .1, vWP.y + b.r));
  float peb = smoothstep(.42, .1, c.b) * worn; col = mix(col, ${V(.72, .62, .53)}, peb * .6); alb = col * (.85 + .3 * f.g); rgh = .97; hgt = (b.r - .5) * .06 + (c.r - .5) * .03 - worn * .03 + peb * .018 + (f.g - .5) * .004;`);
// esplanade: long strips of slabs running to the tower, uneven and patched
export const paving = () => mat({}, /* glsl */`
  vec2 p = vWP.xz; vec4 w = nz(p * .06), n1 = nz(p * .21), n2 = nz(p * 1.3), n3 = nz(p * 5.7); vec2 q = p + (n1.rg - .5) * .03; float sw = .92, ix = floor(q.x / sw), fx = min(fract(q.x / sw), 1. - fract(q.x / sw)) * sw, L = 1.9 + 1.5 * h11(ix * 1.7), y = q.y / L + h11(ix * 5.3) * 7.; y += .2 * sin(y * 1.9 + ix); float iy = floor(y), fy = min(fract(y), 1. - fract(y)) * L, id = h21(vec2(ix, iy) + 40.), d = min(fx, fy);
  float e = max(px, .002), jt = (1. - smoothstep(.009 - e, .011 + e, d)) * clamp(1.3 - px * 9., 0., 1.); vec3 col = pal(${V(.655, .605, .54)}, ${V(.70, .645, .575)}, ${V(.755, .705, .635)}, id); col = mix(col, ${V(.655, .635, .60)}, step(.8, fract(id * 9.7)) * .7); col = mix(col, ${V(.70, .60, .515)}, step(.88, fract(id * 5.1)) * .5);
  col *= .84 + .3 * n1.r; col = mix(col, ${V(.57, .52, .46)}, .4 * smoothstep(.45, 1., w.a)); col = mix(col, ${V(.52, .48, .43)}, .28 * smoothstep(.45, 1., n2.a) * id); col *= .9 + .2 * n3.g; float stain = smoothstep(.24, .05, n1.b) * .22; col *= 1. - stain; float grass = jt * smoothstep(.62, .75, w.r) ; alb = mix(col, mix(${V(.27, .235, .20)}, ${V(.27, .31, .15)}, grass), jt * .9);
  rgh = .80 + .14 * n2.r - .1 * step(.75, id); hgt = (id - .5) * .006 * (1. - jt) - (1. - smoothstep(0., max(.016, px * 3.5), d)) * .0035 + (n2.r - .5) * .0022 + (n3.g - .5) * .0005 + (n1.r - .5) * .01; occ *= 1. - .35 * jt;`);
export const travertine = () => mat({}, /* glsl */`
  vec4 a = tri(vWP, .13), b = tri(vWP, .8), c = tri(vWP, 3.7); vec3 k = blocks(vM, .62, 1.35, .2); float e = max(px, .0015), jt = (1. - smoothstep(.003 - e, .004 + e, k.x)) * clamp(1.1 - px * 14., 0., 1.); float vein = nz(vec2(vM.x * .06 + k.y, vM.y * 1.1 + a.r * .1)).r; vec3 col = mix(${V(.93, .915, .885)}, ${V(.875, .845, .80)}, smoothstep(.35, .8, vein) * .6); col *= .95 + .08 * k.y; col = mix(col, ${V(.75, .69, .61)}, .22 * smoothstep(.6, .9, a.a)); alb = mix(col, ${V(.60, .55, .49)}, jt * .6); alb *= mix(vec3(.60, .53, .46), vec3(1.), smoothstep(.3, .95, vSurf.x)); rgh = .52 + .2 * c.g; hgt = (c.g - .5) * .0008 - jt * .002 - smoothstep(.25, .05, c.b) * step(.5, vein) * .0015;`);
// glazed green tiles; the courses are modelled, this adds the glaze
export const tiles = () => mat({}, /* glsl */`
  float id = h21(floor(vec2(vM.x / .19, vM.y / .27))); vec4 a = tri(vWP, .3); alb = pal(${V(.05, .24, .15)}, ${V(.08, .36, .22)}, ${V(.16, .46, .28)}, id) * (.75 + .5 * a.r); alb = mix(alb, ${V(.36, .37, .24)}, .45 * smoothstep(.62, .9, a.a)); rgh = .24 + .3 * a.g; float y = fract(vM.y / .27); alb *= .62 + .38 * smoothstep(0., .22, y); float w = abs(sin(vM.x * 16.535)); alb *= mix(.72, .35 + .75 * w, clamp(1.3 - px * 9., 0., 1.)); hgt = y * .02 + w * .045;`);
export const wood = () => mat({}, `vec4 a = nz(vec2(vM.x * 2.7, vM.y * .19)); alb = pal(${V(.24, .13, .07)}, ${V(.36, .20, .11)}, ${V(.45, .27, .16)}, a.r); float pl = min(fract(vM.x / .16), 1. - fract(vM.x / .16)); alb *= smoothstep(0., .06, pl) * .7 + .3; rgh = .7; hgt = smoothstep(0., .05, pl) * .004 + a.r * .002;`);
export const plain = (c, r = .8, extra = '') => mat({}, `vec4 a = tri(vWP, .4); alb = ${V(...c)} * (.86 + .26 * a.r); rgh = ${r.toFixed(2)}; ${extra}`);

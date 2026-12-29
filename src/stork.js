// White stork (Ciconia ciconia), fully procedural. Metres, forward -Z, up +Y, origin at the body centre.
//
// Four parts share one pose:
//   skin      lofted body, neck and head; the neck rings are re-posed on the CPU
//   feathers  two instanced meshes (long flight feathers, small coverts); each feather is a thin blade bent in the vertex shader
//   plumes    static contour feathers fixed to the body
//   hard      bill, eyes, legs and toes, skinned to a few bones
// A wing is a flat linkage (shoulder, elbow, wrist) in (u outward, v backward). It is mapped to space either by an
// elevation/twist sheet (open) or by a shell around the body (folded), and the two are blended.
import * as THREE from 'three';
import { grounded, Contacts } from './core/contact.js';

const { sin, cos, abs, min, max, sqrt, exp, PI, atan2, acos, pow, floor, hypot } = Math, D = PI / 180, TAU = PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Cubic through table rows [x, a, b, ...]; build time only.
function table(rows, x) {
  let i = 0; while (i < rows.length - 2 && x > rows[i + 1][0]) i++;
  const p = rows[i], q = rows[i + 1], o = rows[max(i - 1, 0)], r = rows[min(i + 2, rows.length - 1)], h = q[0] - p[0], t = clamp((x - p[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
  return p.map((_, k) => {
    const m0 = (q[k] - o[k]) / (q[0] - o[0]) * h, m1 = (r[k] - p[k]) / (r[0] - p[0]) * h;
    return (2 * t3 - 3 * t2 + 1) * p[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * q[k] + (t3 - t2) * m1;
  });
}

/* ---------------------------------------------------------------- proportions */
// Body rings: z, centre y, half width, half height above, half height below.
const BODY = [[-.225, .020, .043, .041, .047], [-.185, .013, .060, .052, .066], [-.13, .006, .078, .064, .084], [-.06, .001, .088, .071, .094], [.02, 0, .086, .069, .090],
  [.09, .004, .073, .055, .070], [.15, .009, .058, .039, .047], [.20, .012, .044, .020, .026], [.235, .012, .030, .009, .013], [.255, .013, .006, .003, .004]];
// Shell the folded wing lies on: z, centre y, half width, half height.
const SHELL = [[-.27, .022, .030, .030], [-.20, .014, .054, .048], [-.12, .007, .080, .068], [-.02, .004, .094, .077], [.08, .002, .086, .070], [.17, 0, .066, .055], [.25, -.004, .048, .040], [.34, -.012, .036, .029], [.44, -.022, .027, .021], [.6, -.035, .02, .015]];
// Neck: t, half width, half height up, down. Head: distance forward of the skull base, centre y, half width, up, down.
const NECK = [[0, .042, .040, .046], [.18, .037, .035, .040], [.4, .0295, .0285, .031], [.65, .0225, .0225, .0235], [.88, .0205, .0205, .021], [1, .0205, .021, .021]];
const HEAD = [[0, 0, .0205, .021, .021], [.014, .001, .0225, .0245, .0215], [.03, .002, .0245, .0265, .0225], [.046, .002, .0238, .0252, .0225], [.06, .001, .0208, .0212, .0205], [.074, 0, .0158, .0172, .0178], [.088, -.001, .0120, .0142, .0150], [.096, -.0012, .0100, .0122, .0125], [.099, -.0012, .006, .006, .006]];
const EYE = [.0212, .0075, .0535], BILL = [.090, -.001], BILL_L = .178;
const FOLLOW = [.95, .7, .4, .15, 0, 0, 0, 0], REACH = [1, 1, .7, .3, 0, 0, 0, 0], CROOK = [0, 0, .3, .8, 1, .8, .3, 0];   // how far each neck knot follows the body pitch; the two ways the neck bends to keep the head where it is
const DOWN = .55, HOLD = .40;                             // share of a wing beat that goes down; share of a step in which the walking bird's head stands still
// phase of the wing for a clock b that runs evenly: top of the stroke at PI / 2, the way down slower than the way up
const warp = (b) => { const q = ((b / TAU - .25) % 1 + 1) % 1; return PI / 2 + PI * (q < DOWN ? q / DOWN : 1 + (q - DOWN) / (1 - DOWN)); };
const NECK_FLY = .235, NECK_UP = .308, NB = [0, .020, -.225];
// Neck and head angles to the horizon, root to skull: 0 forward, 90 up, 180 back.
const A_FLY = [-2, -9, -12, -10, -6, -3, -1, 0], A_STAND = [28, 52, 82, 102, 99, 82, 52, 16], A_SIT = [40, 72, 106, 122, 108, 76, 40, 10], A_CLAT = [58, 98, 134, 162, 188, 206, 214, 212];
const A_LAND = [44, 45, 42, 32, 18, 2, -12, -22], A_LEAN = [10, 26, 44, 54, 50, 38, 20, 2], A_REST = [36, 92, 142, 170, 150, 84, 4, -52];   // looking down at a perch, about to spring, dozing with the bill on the breast
const A_PREEN = [[34, 72, 104, 96, 40, -34, -84, -108], [24, 66, 108, 118, 74, 6, -30, -40]];   // the breast; the shoulder, with the neck turned right round
// Linkage: lengths, open and folded angles from outward (+u) towards the tail (+v).
const L1 = .195, L2 = .265, L3 = .155, OPEN = [24, -13, 12], FOLD = [97, -74, 85], SX = .062, SY = .046, SZ = -.125;
const TIBIA = .258, TARSUS = .243, FOOT_H = .0105, STANCE = 28, FOOT_OFFSET = .586;
const WALK_SPEED = .72;                                   // metres per second at walk = 1; planted feet stay put at any speed
const LEG = TIBIA + TARSUS - .0008, HOME_X = .040, HOME_Z = .018;   // longest straight leg; where a foot rests under the bird (to the side, forward)

/* ---------------------------------------------------------------- feather layout */
// One wing, u outward. Heights ho/hf are above the wing sheet when open/folded, at root and tip. shape: -1 plume, 0 covert, 1 flight, 2 slotted primary.
function wingLayout() {
  const R = rng(7), long = [], small = [], j = a => (R() - .5) * 2 * a;
  const add = (list, o) => list.push(Object.assign({ s: 0, k: 0, d: 0, fix: false, u0: 0, v0: 0, u1: 0, v1: 0, ao: 90, af: 90, ho0: 0, ho1: 0, hf0: 0, hf1: 0, L: .1, w: .012, bo: 0, bf: -.2, load: 0, slot: 0, up: 1, tilt: .13, curl: .25, black: 0, shape: 0, asym: 0, bloom: 0, occ: .5, seed: R() }, o));
  // open-wing root of a feather, and the length that brings its tip to the trailing edge
  const E = [L1 * cos(OPEN[0] * D), L1 * sin(OPEN[0] * D)], W = [E[0] + L2 * cos(OPEN[1] * D), E[1] + L2 * sin(OPEN[1] * D)];
  const reach = (s, d, a) => { const f = s < 1 ? s : s - 1, A = s < 1 ? [0, 0] : E, B = s < 1 ? E : W; return (table([[0, .300], [.12, .318], [.26, .322], [W[0], .302]], lerp(A[0], B[0], f))[1] - lerp(A[1], B[1], f) - d) / sin(a * D); };
  // 11 primaries, inner to outer
  const pa = [73, 66, 59, 52, 45.5, 39, 33, 27.5, 22, 16.5, 11], pl = [.294, .308, .326, .346, .366, .384, .395, .397, .390, .370, .335];
  for (let i = 0; i < 11; i++) { const f = i / 10; add(long, { s: 2.04 + .93 * f, d: .004, ao: pa[i], af: 96 - 9 * (1 - f), ho0: -.001 * f, ho1: -.002 + .006 * f, hf0: -.005, hf1: .005 - .004 * f, L: pl[i], w: .031 - .0085 * smooth(.1, .8, f), bo: -.10, bf: -.22, load: .12 + .40 * smooth(.15, 1, f), slot: smooth(.35, .95, f), black: 1, shape: 1 + smooth(.2, .5, f), asym: .12 + .33 * f, bloom: .25 * (1 - f), curl: .16, occ: .35 }); }
  // 20 secondaries, wrist to elbow, then 6 tertials along the humerus
  for (let i = 0; i < 20; i++) { const f = i / 19; add(long, { s: 1.99 - .97 * f, d: .006, ao: 80 + 11 * f + j(.8), af: 80 + 16 * f, ho0: .0005, ho1: .001 + .001 * f, hf0: .009 * smooth(0, .35, f), hf1: .007 + .004 * f, L: reach(1.99 - .97 * f, .006, 80 + 11 * f) + j(.004), w: .0205, bo: -.16, bf: -.3, load: .06, black: 1, shape: 1, asym: .2, bloom: .9, curl: .2, occ: .45 }); }
  for (let i = 0; i < 6; i++) { const f = i / 5; add(long, { s: .93 - .72 * f, d: .012, ao: 91 + 5 * f, af: 105 + 10 * f + j(2), ho0: .002, ho1: .004, hf0: .012 + .002 * f, hf1: .014 + .003 * f, L: reach(.93 - .72 * f, .012, 91) - .012 * f, w: .023, bo: -.18, bf: -.3, load: .03, black: 1, shape: .8, asym: .12, bloom: .5, curl: .25, occ: .5 }); }
  // black greater coverts, primary coverts and alula
  for (let i = 0; i < 24; i++) { const f = i / 23; add(small, { s: 1.98 - 1.6 * f, d: .001, ao: 82 + 11 * f + j(1.5), af: 82 + 14 * f, ho0: .004, ho1: .0062, hf0: .003 + .012 * smooth(0, .3, f), hf1: .0145 + .003 * f, L: .125 + .02 * f + j(.004), w: .0165, bo: -.16, bf: -.3, black: 1, shape: .6, asym: .1, bloom: 1, occ: .55 }); }
  for (let i = 0; i < 11; i++) { const f = i / 10; add(small, { s: 2.03 + .9 * f, d: 0, ao: pa[i] + 3, af: 86, ho0: .003, ho1: .0045, hf0: -.003, hf1: .005, L: .125 - .045 * f, w: .0125, bo: -.08, bf: -.2, load: .05, black: 1, shape: .5, asym: .2, bloom: .3, occ: .5 }); }
  for (let i = 0; i < 3; i++) add(small, { s: 2.06 + .05 * i, d: -.004 + .003 * i, ao: 17 + 7 * i, af: 84, ho0: .002, ho1: .003, hf0: -.004, hf1: .004, L: .115 - .024 * i, w: .0125, bo: -.05, bf: -.2, slot: 0, black: 1, shape: .8, asym: .3, occ: .3, thumb: 1 });
  // white median and lesser coverts: rows from the bone (k = 1) to the leading edge (k = 0)
  const rows = [[1, 26, .085, .0145, .007, .0095, .016, .0185], [.72, 27, .066, .0132, .0105, .0135, .017, .020], [.45, 28, .056, .0122, .0125, .016, .017, .0205], [.2, 29, .048, .0115, .0115, .0165, .0165, .020], [.0, 30, .040, .0110, .004, .0145, .014, .019]];
  rows.forEach(([k, n, L, w, a, b, c, d], r) => { for (let i = 0; i < n; i++) { const f = (i + (r & 1) * .5) / n, thin = 1 - .45 * f; add(small, { s: .08 + 1.96 * f, k: 1 - k, d: k < .1 ? .005 + j(.001) : -.004 + j(.007), ao: (k < .1 ? 84 : 97) - 13 * f + j(5), af: 88 - 5 * f + j(4), ho0: a * thin, ho1: b * thin + j(.0006), hf0: c, hf1: d + j(.0008), L: L * (1 + j(.09)) * (r ? 1 : 1 - .42 * exp(-(((.08 + 1.96 * f - .95) / .5) ** 2))), w: w * (1 + j(.08)), bo: -.22, bf: -.35, shape: .15, occ: k < .3 ? .2 : .62 }); } });   // the last white row is short at the elbow, so it ends under the tertials
  for (let r = 0; r < 2; r++) for (let i = 0; i < 10 - r; i++) { const f = i / 9; add(small, { s: 2.0 + (.55 - .1 * r) * f, d: -.009 + .007 * r, ao: 74 - 38 * f, af: 84, ho0: .0025 + .001 * r, ho1: .0075 - .002 * r, hf0: .015, hf1: .0165, L: .042 - .012 * f, w: .0095, bo: -.2, shape: .1, occ: .6 }); }
  // scapulars bridge the wing root: white on top, the longest ones black
  for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) { const f = i / 7, v = -.022 + .042 * r; add(small, { fix: true, u0: -.036 + .085 * f, v0: v + j(.009), u1: -.074 + .085 * f, v1: v + .012, ao: 91 + j(4), af: 89 + j(3), ho0: r ? .013 : .002, ho1: .019 - .002 * r, hf0: r ? .006 + .012 * f : .002, hf1: .009 + .0125 * f, L: .082 + .008 * r, w: .0165, bo: -.25, bf: -.35, shape: .2, occ: r ? .6 : .15 }); }
  for (let i = 0; i < 9; i++) { const f = i / 8; add(small, { fix: true, u0: -.03 + .085 * f, v0: .135, u1: -.080 + .075 * f, v1: .165 - .02 * f, ao: 91, af: 97 + j(3), ho0: .010, ho1: .009, hf0: .006 + .0105 * f, hf1: .0085 + .010 * f, L: .195 - .03 * f + j(.012), w: .021, bo: -.25, bf: -.35, black: 1, shape: .6, bloom: .6, occ: .55 }); }
  // white under-wing coverts (black under primary coverts are hidden, the lining stays white)
  const under = [[1.12, 24, .118, .0165, -.0075, -.0095], [.75, 24, .080, .015, -.008, -.012], [.42, 25, .06, .0135, -.008, -.0135], [.05, 26, .045, .0125, -.003, -.012]];
  under.forEach(([k, n, L, w, a, b], r) => { for (let i = 0; i < n; i++) { const f = (i + (r & 1) * .5) / n, thin = 1 - .4 * f; add(small, { s: .08 + 1.94 * f, k: 1 - min(k, 1), d: (k > 1 ? .006 : 0), ao: 96 - 13 * f + j(3), af: 86, ho0: a * thin - .003 * smooth(.6, 1, f), ho1: b * thin - .008 * smooth(.6, 1, f), hf0: -.010, hf1: -.010, L: L * (1 + j(.06)) * (1 - .30 * smooth(.72, 1, f)), w, bo: .03, bf: 0, up: -1, tilt: .06, shape: .2, occ: .6 }); } });
  for (let i = 0; i < 11; i++) { const f = i / 10; add(small, { s: 2.03 + .85 * f, d: 0, ao: pa[i] + 3, af: 86, ho0: -.007, ho1: -.012, tilt: .06, hf0: -.004, hf1: -.004, L: .095 - .035 * f, w: .012, bo: .02, bf: 0, load: -.05, up: -1, shape: .2, occ: .6 }); }
  return { long, small };
}

/* ---------------------------------------------------------------- shaders */
const NOISE = /* glsl */`
float h1(float n){ return fract(sin(n*12.9898)*43758.5453); }
float n1(float x){ float i=floor(x), f=fract(x); f*=f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f*=f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
// What feathers do to light that a plain surface does not. white: 1 on white plumage; thin: how much sun comes through from behind; black: 1 on black vanes.
// White feathers scatter: a soft edge between light and shade, a faint rim against the sky and a brighter one against the sun. Black vanes shine, but never more than a fifth as bright as white would be in the same light, and without its colour.
const GLOW = (white, thin, black) => /* glsl */`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
  { vec3 S0=directionalLights[0].color*RECIPROCAL_PI, V0=normalize(vViewPosition), L0=directionalLights[0].direction, sk=reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.004)); const vec3 LU=vec3(.2126,.7152,.0722);
    float nl=dot(normal,L0), rm=1.-saturate(dot(normal,V0)), wh=${white}; rm*=rm*rm;
    ${black ? `float bk=${black}; vec3 sp=reflectedLight.directSpecular+reflectedLight.indirectSpecular, tot=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+sp; float cap=.17*dot(sk+S0*.35,LU)+1e-5, kk=mix(1.,cap/(cap+max(0.,dot(tot,LU))),bk);
    reflectedLight.directDiffuse*=kk; reflectedLight.indirectDiffuse*=kk; reflectedLight.directSpecular*=kk; reflectedLight.indirectSpecular*=kk; reflectedLight.directSpecular=mix(reflectedLight.directSpecular,dot(reflectedLight.directSpecular,LU)*vec3(.93,.98,1.10),.75*bk);
    reflectedLight.directDiffuse+=bk*S0*max(0.,-nl)*vec3(.0070); const vec3 K=vec3(.95,1.,1.08); reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,dot(reflectedLight.directDiffuse,LU)*K,.85*bk); reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,dot(reflectedLight.indirectDiffuse,LU)*K,.85*bk); reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,dot(reflectedLight.indirectSpecular,LU)*K,.85*bk);   /* a low sun does not turn them brown */` : ''}
    reflectedLight.directDiffuse+=diffuseColor.rgb*wh*S0*(max(0.,-nl)*(${thin})+.10*max(0.,1.-abs(nl)));
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*wh*rm*(sk*.30+S0*.32*max(0.,-dot(L0,V0))); }
#endif`;

// Blade: x across (-1..1), z along (0..1). aDim: half width, length, bend (radians, + up), curl. aTyp: shape, asymmetry, black, seed.
const FEATHER_VERT = /* glsl */`
attribute vec4 aDim, aTyp; attribute vec3 aTon;
void feather(vec3 q, out vec3 p, out vec3 n, out float hw){
  float t=q.z, s=aTyp.x, sg=sign(q.x), slot=clamp(s-1.,0.,1.), sh=clamp(s,0.,1.);
  float pr=mix(mix(.1,.3,sh),1.,smoothstep(0.,.32,t))*pow(max(1.-pow(t,s<0.?1.7:mix(3.4,8.,sh)-1.2*slot),0.),.58);
  pr*=1.-slot*mix(.16,.42,step(0.,sg*aTyp.y))*smoothstep(mix(.55,.42,aTyp.w),mix(.72,.6,aTyp.w),t);
  hw=aDim.x*pr*(1.+sg*aTyp.y);
  float x=q.x*hw, a=aDim.z*t, L=aDim.y, c=aDim.w*x/aDim.x, ca=cos(a), sa=sin(a), dy=-.5*c*x;
  p=vec3(x, L*t*a*.5*(1.-a*a/12.)+dy*ca, L*t*(1.-a*a/6.)-dy*sa);
  n=normalize(vec3(c,ca,-sa));
}`;
function featherMaterial() {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .7 }); m.defines.STORK_FEATHER = ''; m.userData.shut = { value: 0 };   // 1: the wings are folded, and the slits between the barbs are shut, or the white tail shows through them as dots
  m.onBeforeCompile = s => {
    s.uniforms.uShut = m.userData.shut; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vF, vT; varying vec3 vTon; varying vec3 vAx, vAz, vSn;' + FEATHER_VERT)
      .replace('#include <beginnormal_vertex>', `vec3 fp, objectNormal; float fw; feather(position, fp, objectNormal, fw);
        vF=vec4(position.x, position.z, max(fw,1e-5), aDim.y); vT=aTyp; vTon=aTon;
        mat3 fm=mat3(modelViewMatrix)*mat3(instanceMatrix); vAx=fm[0]; vAz=fm[2]; vSn=fm*vec3(-aTon.z*.125*sign(aTon.y),cos(aDim.z*position.z),-sin(aDim.z*position.z));   /* the surface all the feathers here make together, without the tilt and the curl of this one */`)
      .replace('#include <begin_vertex>', 'vec3 transformed = fp;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vF, vT; varying vec3 vTon; varying vec3 vAx, vAz, vSn; uniform float uShut;' + NOISE)
      .replace('#include <map_fragment>', /* glsl */`
        float ed=abs(vF.x), X=ed*vF.z, Z=vF.y*vF.w, blk=vT.z, sd=vT.w*61.7, oc=abs(vTon.y);
        float far=smoothstep(.26,.56,fwidth(vF.x)), one=1.-far;       /* a feather under some five pixels wide is one of many: no gaps, shaft, edge or shine of its own, or the wing falls to dashes that flicker */
        float bc=Z-X*1.2, side=vF.x<0.?0.:37.;                       /* barbs run outward and towards the tip */
        float px=fwidth(bc)+1e-6, lodFine=(1.-smoothstep(.0004,.0011,px))*one, lodMid=(1.-smoothstep(.002,.007,px))*one;
        float fine=sin(bc*6.2832/.0013), mid=mix(.5,n1(bc*mix(230.,420.,blk)+sd+side),one), big=mix(.5,n1(bc*62.+sd*3.+side),one);
        float gap=big*.62+mid*.38, fray=vT.x<0.?.55:.17;              /* barbs part at the edges */
        if(uShut>.5&&blk<.5&&fwidth(vViewPosition.z)>7.*max(fwidth(vViewPosition.x),fwidth(vViewPosition.y))) discard;   /* tail feathers seen on edge behind the folded wing: their depth is not to be trusted, and they show through as white dots */
        if(gap*lodMid*(1.-blk*uShut)>1.-fray*ed*ed*smoothstep(.25,.7,vF.y)-.05*smoothstep(.9,1.,vF.y)) discard;
        float rach=(1.-smoothstep(.5,1.3,X/mix(.0011,.00055,vF.y)))*(1.-smoothstep(.0008,.003,px))*one;
        float web=vF.x*vT.y<0.?1.:0.;                                  /* 1 on the narrow outer web */
        float occ=mix(1., smoothstep(oc-.42,oc+.3,vF.y), .62);
        float tuck=vF.x*vTon.z>0.?smoothstep(.25,1.,ed):0.; occ*=1.-.45*tuck; occ=mix(occ,mix(.93,occ,.18),far);
        vec3 white=mix(vec3(.895,.885,.860),vec3(.86,.77,.62),(1.-blk)*vTon.x)*mix(.93,1.03,mid*lodMid+.5*(1.-lodMid))*mix(vec3(.80,.77,.72),vec3(1.),occ)*mix(.55,1.,occ);
        vec3 black=mix(vec3(.0085,.0085,.0105),vec3(.019,.019,.023),mid)*mix(.45,1.,occ);
        black+=vec3(.024,.026,.030)*vTon.x*web*smoothstep(.15,.9,ed)*(.6+.5*big)*occ*one;  /* silvery bloom */
        black=mix(black,vec3(.034,.031,.028),.5*smoothstep(.93,1.,vF.y)*big*one);           /* worn tips */
        if(!gl_FrontFacing) black=black*1.4+.006;
        diffuseColor.rgb=mix(white,black,blk);
        diffuseColor.rgb*=1.-.10*lodFine*(.5+.5*fine)-.06*(1.-blk)*smoothstep(.86,1.,ed)*one;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.62,.58,.50),vec3(.004),blk),rach*.6);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.85,mix(.46+.12*mid,.60,far),blk);')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        vec3 ax=normalize(vAx), az=normalize(vAz), ay=normalize(mix(normal,normalize(vSn)*faceDirection,far)+vec3(0.,0.,1e-5)); float sx=vF.x<0.?-1.:1.;
        vec3 bd=normalize(az-sx*ax*1.2);                               /* across the barbs */
        float dm=(n1((bc+.0006)*mix(230.,420.,blk)+sd+side)-mid)*lodMid;
        normal=normalize(ay+bd*(cos(bc*6.2832/.0013)*.22*lodFine+dm*1.7*mix(1.,.2,blk))+ax*sx*rach*.55*faceDirection);`)
      .replace('#include <lights_physical_fragment>', /* glsl */`#include <lights_physical_fragment>
        float nv=saturate(dot(normal,normalize(vViewPosition)));     /* purple-green gloss on the black vanes */
        vec3 gloss=mix(vec3(.034,.025,.042),vec3(.022,.031,.030),smoothstep(.35,.8,nv+.35*(big-.5))); material.specularF90=mix(1.,.45,blk);
        material.specularColor=mix(material.specularColor,gloss,blk); material.specularColorBlended=mix(material.specularColorBlended,gloss,blk);`)
      .replace('#include <lights_fragment_end>', GLOW('(1.-blk)', '.40*occ', 'blk'));
  };
  return m;
}
function featherDepth() {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.defines = { STORK_FEATHER_DEPTH: '' };
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + FEATHER_VERT).replace('#include <begin_vertex>', 'vec3 transformed, fn; float fw; feather(position, transformed, fn, fw);'); };
  return m;
}
// Body, neck and head. vR: rest position with the neck straight; vH: head-local (x, y, distance forward of the skull base).
function skinMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: .85 }); m.defines.STORK_SKIN = ''; const z0 = (NB[2] - NECK_FLY).toFixed(4);
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aR; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;' + NOISE + /* glsl */`
      float fur(vec3 p){ return n3(vec3(p.xy*900.,p.z*110.))*.6+n3(vec3(p.xy*420.+7.,p.z*52.))*.4; }`)
      .replace('#include <map_fragment>', /* glsl */`
        vec3 H=vec3(abs(vR.x), vR.y-${NB[1].toFixed(4)}, ${z0}-vR.z);
        float px=length(fwidth(vR)), lod=1.-smoothstep(.0008,.004,px), fr=fur(vR);
        diffuseColor.rgb=mix(vec3(.885,.875,.85),vec3(.86,.79,.66),.5*smoothstep(-.46,-.34,H.z)*(1.-smoothstep(-.20,-.06,H.z))*(1.-smoothstep(-.06,.03,H.y)))*mix(1.,.80+.36*fr,lod);   /* a breath of cream low on the breast */
        vec2 e=H.zy-vec2(${EYE[2]},${EYE[1]}); float wob=(fr-.5)*.0022*lod;
        e.x+=e.y*.12; float lore=max(e.x,0.);                          // black skin round the eye, drawn out towards the bill
        float eye=length(vec2(e.x<0.?e.x*.92:e.x*.42,(e.y+lore*.16)*(1.+lore*42.)))+wob;
        float skin=(1.-smoothstep(.0076,.0086,eye))*step(.008,H.x);
        float chin=smoothstep(.0785,.081,H.z+wob)*(1.-smoothstep(-.0085,-.006,H.y+wob));   // black gular skin
        float base=smoothstep(.0895,.0905,H.z+wob*.6);
        skin=max(skin,max(chin,base));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.014,.012,.012)*(1.+.8*fr),skin);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.88,.5,skin);')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        if(lod>.01){ vec3 px1=dFdx(-vViewPosition), py1=dFdy(-vViewPosition); float hx=fur(vR+dFdx(vR))-fr, hy=fur(vR+dFdy(vR))-fr;
          vec3 r1=cross(py1,normal), r2=cross(normal,px1); float det=dot(px1,r1);
          normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)*.0011*lod*(1.-.6*skin)); }`)
      .replace('#include <lights_fragment_end>', GLOW('(1.-skin)', '.20', ''));
  };
  return m;
}
// Bill, eyes and legs. aK: kind (0 bill, 1 leg, 2 eye, 3 thigh down, 4 claw), around 0..1, along in metres.
function hardMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: .5 }); m.defines.STORK_HARD = '';
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aK; varying vec3 vK, vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK; vL=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK, vL;' + NOISE)
      .replace('#include <map_fragment>', /* glsl */`
        float kind=floor(vK.x+.5), rough=.5, hgt=0., px=length(fwidth(vL)), lod=1.-smoothstep(.0004,.002,px);
        if(kind<.5){ float f=vK.z, g=n3(vec3(vL.xy*1500.,vL.z*45.)), b=n3(vL*90.);
          diffuseColor.rgb=mix(vec3(.50,.052,.022),vec3(.60,.090,.035),b*.6+f*2.2)*(.86+.26*g*lod);
          diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,.02,f));
          vec2 ns=vec2((f-.027)/.0085,(vL.y-.0052-(f-.027)*.10)/.00115); float nos=1.-smoothstep(.6,1.1,length(ns)); // nostril slit
          float gr=(1.-smoothstep(.0,.0009,abs(vL.y-.0045+(f-.02)*.012)))*smoothstep(.03,.045,f)*(1.-smoothstep(.07,.11,f));
          diffuseColor.rgb*=1.-.92*nos-.25*gr; rough=.36+.16*g; hgt=(g*.00005-nos*.0006-gr*.0002)*lod; }
        else if(kind<1.5){ vec2 g=vec2(vK.y*11.,vK.z/.0034), c1=floor(g)+.5, c2=floor(g-.5)+1., d1=(g-c1)*vec2(1.,.62), d2=(g-c2)*vec2(1.,.62), q=dot(d1,d1)<dot(d2,d2)?d1:d2, c=dot(d1,d1)<dot(d2,d2)?c1:c2;
          float edge=max(abs(q.x)+abs(q.y)*.6,abs(q.y)*1.5), crack=smoothstep(.30,.46,edge), id=h1(c.y*7.3+mod(c.x,11.)*3.1), dust=smoothstep(.45,.85,n3(vL*vec3(160.,70.,160.)));
          diffuseColor.rgb=mix(vec3(.50,.050,.028),vec3(.60,.095,.050),mix(.5,id,.5))*(1.-.38*crack*lod);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.51,.43),.22*dust+.34*smoothstep(.27,.46,vK.z)*(.45+.55*dust)); rough=.55; hgt=-crack*.00022*lod; }
        else if(kind<2.5){ float r=vK.z; diffuseColor.rgb=mix(vec3(.003),mix(vec3(.085,.036,.015),vec3(.024,.010,.005),smoothstep(.0036,.0052,r)),smoothstep(.0026,.0030,r)); rough=.06; }
        else if(kind<3.5){ float g=n3(vec3(vL.xz*700.,vL.y*70.)); diffuseColor.rgb=vec3(.84,.82,.78)*(.78+.3*g); rough=.9; hgt=g*.0008*lod; }
        else { diffuseColor.rgb=vec3(.045,.028,.022); rough=.4; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rough;')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        { vec3 px1=dFdx(-vViewPosition), py1=dFdy(-vViewPosition); float hx=dFdx(hgt), hy=dFdy(hgt); vec3 r1=cross(py1,normal), r2=cross(normal,px1); float det=dot(px1,r1);
          if(abs(det)>1e-14) normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)); }`)
      .replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
        if(kind>2.5&&kind<3.5){ float nl=dot(normal,directionalLights[0].direction); reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*RECIPROCAL_PI*(.36*max(0.,-nl)+.12*max(0.,1.-abs(nl))); }   /* the down of the thigh lets the sun through like the feathers over it */
#endif
        if(kind>1.5&&kind<2.5){ vec3 R=reflect(-normalize(vViewPosition),normal);   // a hint of sky in the eye when there is no environment map
          reflectedLight.indirectSpecular+=vec3(.10,.13,.17)*smoothstep(.35,.75,(vec4(R,0.)*viewMatrix).y); }`);
  };
  return m;
}

/* ---------------------------------------------------------------- geometry builders */
function blade(nx, nz) {
  const p = [], idx = [], w = nx + 1;
  for (let i = 0; i <= nz; i++) { const t = 1 - pow(1 - i / nz, 1.8); for (let j = 0; j <= nx; j++) p.push(j / nx * 2 - 1, 0, t); }
  for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const a = i * w + j; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
}
function featherMesh(geo, n, mat, depth, dynamic) {
  const m = new THREE.InstancedMesh(geo, mat, n), u = dynamic ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage;
  m.dim = new Float32Array(n * 4); m.typ = new Float32Array(n * 4); m.ton = new Float32Array(n * 3);
  geo.setAttribute('aDim', new THREE.InstancedBufferAttribute(m.dim, 4).setUsage(u)); geo.setAttribute('aTyp', new THREE.InstancedBufferAttribute(m.typ, 4)); geo.setAttribute('aTon', new THREE.InstancedBufferAttribute(m.ton, 3));
  m.instanceMatrix.setUsage(u); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.35); m.customDepthMaterial = depth; m.castShadow = m.receiveShadow = true;
  return m;
}
function setKind(m, i, f, side) { m.dim.set([f.w, f.L, f.bo, f.curl], i * 4); m.typ.set([f.shape, -(f.asym || 0) * side * (f.up || 1), f.black || 0, f.seed], i * 4); m.ton.set([f.bloom || 0, f.occ * (f.up || 1), -(f.tilt || 0) * 8 * side * (f.up || 1)], i * 3); }
// Write a right-handed frame: Z along the feather, Y as close to n as possible.
function setFrame(arr, i, px, py, pz, zx, zy, zz, nx, ny, nz) {
  let l = 1 / sqrt(zx * zx + zy * zy + zz * zz + 1e-12); zx *= l; zy *= l; zz *= l;
  let xx = ny * zz - nz * zy, xy = nz * zx - nx * zz, xz = nx * zy - ny * zx; l = 1 / sqrt(xx * xx + xy * xy + xz * xz + 1e-12); xx *= l; xy *= l; xz *= l;
  const o = i * 16; arr[o] = xx; arr[o + 1] = xy; arr[o + 2] = xz; arr[o + 3] = 0; arr[o + 4] = zy * xz - zz * xy; arr[o + 5] = zz * xx - zx * xz; arr[o + 6] = zx * xy - zy * xx; arr[o + 7] = 0;
  arr[o + 8] = zx; arr[o + 9] = zy; arr[o + 10] = zz; arr[o + 11] = 0; arr[o + 12] = px; arr[o + 13] = py; arr[o + 14] = pz; arr[o + 15] = 1;
}

// Hard parts are collected in one skinned geometry.
class Hard {
  constructor() { this.p = []; this.k = []; this.si = []; this.sw = []; this.idx = []; this.seam = []; }
  // rings: {c:[x,y,z], a:[sideways xyz], b:[up xyz], along, w:[bone, bone2, weight2]}; fn(theta) -> [scale a, scale b]
  tube(rings, seg, kind, fn = t => [sin(t), cos(t)]) {
    const base = this.p.length / 3;
    for (const r of rings) for (let j = 0; j <= seg; j++) {
      const [s, c] = fn(j / seg * TAU, r); for (let q = 0; q < 3; q++) this.p.push(r.c[q] + r.a[q] * s + r.b[q] * c);
      this.k.push(r.kind ?? kind, j / seg, r.along); const [b0, b1 = 0, w1 = 0] = r.w; this.si.push(b0, b1, 0, 0); this.sw.push(1 - w1, w1, 0, 0);
    }
    for (let i = 0; i < rings.length; i++) this.seam.push(base + i * (seg + 1), base + i * (seg + 1) + seg);
    const P = this.p, cut = this.idx.length; let out = 0;
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
      const a = base + i * (seg + 1) + j, b = a + seg + 1, e = q => P[(a + 1) * 3 + q] - P[a * 3 + q], g = q => P[b * 3 + q] - P[a * 3 + q], c = q => P[a * 3 + q] - rings[i].c[q];
      out += (e(1) * g(2) - e(2) * g(1)) * c(0) + (e(2) * g(0) - e(0) * g(2)) * c(1) + (e(0) * g(1) - e(1) * g(0)) * c(2); this.idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    if (out < 0) for (let i = cut; i < this.idx.length; i += 3) { const t = this.idx[i]; this.idx[i] = this.idx[i + 1]; this.idx[i + 1] = t; }   // face outwards
  }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.k, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.idx); g.computeVertexNormals();
    const n = g.attributes.normal.array;
    for (let i = 0; i < this.seam.length; i += 2) { const a = this.seam[i] * 3, b = this.seam[i + 1] * 3; let l = 0; for (let q = 0; q < 3; q++) { n[a + q] += n[b + q]; l += n[a + q] ** 2; } l = sqrt(l) || 1; for (let q = 0; q < 3; q++) n[b + q] = n[a + q] /= l; }
    return g;
  }
}
// Bones: 0 head, 1 jaw, then per leg tibia, tarsus, inner/middle/outer toe, hind toe.
function hardGeometry() {
  const h = new Hard(), [bf, by] = BILL;
  const bill = (up, bone) => {
    const rings = []; for (let i = 0; i <= 16; i++) {
      const t = i / 16, f = t * BILL_L * (up ? 1 : .985), taper = pow(1 - t, .82) * .93 + .07 * (1 - t * t), hw = (.0106 * taper + .0003) * (t === 1 ? .1 : 1), hu = (up ? .0142 : .0138) * (up ? taper : pow(1 - t, .95)) + .0004;
      rings.push({ c: [0, by + (up ? .0002 : -.0004) + (up ? 0 : .0006 * t), -bf - f + (i ? 0 : .006)], a: [hw, 0, 0], b: [0, hu, 0], along: f, w: [bone] });
    }
    // half section: rounded ridge outside, flat cutting edge inside
    h.tube(rings, 14, 0, t => { const s = sin(t), c = cos(t), o = up ? c : -c; return [Math.sign(s) * pow(abs(s), .88), o > 0 ? (up ? 1 : -1) * pow(o, .92) : (up ? -1 : 1) * .05 * -o * (1 - abs(s))]; });
  };
  bill(true, 0); bill(false, 1);
  for (const s of [-1, 1]) {                                                 // eyeball and lid
    const R = .0063, rings = []; for (let i = 0; i <= 7; i++) { const a = i / 7 * PI * .56, r = max(sin(a) * R, 1e-5); rings.push({ c: [s * (EYE[0] - .0042 + cos(a) * R), EYE[1], -EYE[2]], a: [0, 0, r * s], b: [0, r, 0], along: r, w: [0] }); }
    h.tube(rings.reverse(), 14, 2, t => [-sin(t), cos(t)]);
    const lid = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * PI, r = .0060 - cos(a) * .0008; lid.push({ c: [s * (EYE[0] + .0004 + sin(a) * .0006 - (i % 5 ? .0004 : .003)), EYE[1], -EYE[2]], a: [0, 0, r * s * 1.08], b: [-s * r * .22, r * .94, 0], along: 0, w: [0] }); }
    h.tube(lid, 14, 4, t => [-sin(t), cos(t)]);
  }
  for (let l = 0; l < 2; l++) {
    const B = 2 + l * 6, T = TIBIA, M = TARSUS, ring = (y, rx, rz, w, kind, dz = 0) => ({ c: [0, -y, dz], a: [rx, 0, 0], b: [0, 0, -rz], along: y, w, kind });
    // feathered thigh, then the bare shank with the knobbly heel joint
    h.tube([[-.03, .028, .046], [.01, .029, .043], [.045, .024, .034], [.08, .017, .023], [.11, .0122, .0155], [.135, .0095, .0112], [.148, .006, .007]].map(([y, a, b]) => ring(y, a, b, [B], 3)), 10, 3);
    const J = T, e = .016, leg = [[.10, .0058, .0062], [.16, .0055, .006], [.205, .0056, .0062], [J - .022, .0066, .0078], [J - .011, .0082, .0100, .15], [J, .0088, .0108, .5], [J + .010, .0080, .0094, .85], [J + .022, .0064, .0074, 1], [J + .05, .0053, .0062, 1], [J + M * .5, .0050, .0058, 1], [J + M - .035, .0052, .006, 1], [J + M - .012, .0066, .0072, 1], [J + M + .001, .0070, .0078, 1], [J + M + .007, .004, .005, 1]];
    h.tube(leg.map(([y, a, b, w = 0]) => ring(y, a, b, [B, B + 1, w], 1, y > J - e && y < J + e ? .0012 : 0)), 10, 1);
    const y0 = -(T + M) - .003;
    [[B + 2, .066, 0], [B + 3, .083, 0], [B + 4, .070, 0], [B + 5, .030, 1]].forEach(([b, L, hind]) => {
      const d = hind ? 1 : -1, n = hind ? 5 : 9, rings = [];
      for (let i = 0; i <= n; i++) { const t = i / n, k = hind ? 0 : abs(sin(t * PI * 3)) * .0006, r = .0052 - .0022 * t + k; rings.push({ c: [0, y0 + (hind ? .004 * (1 - t) : 0) - .0035 * smooth(0, .3, t) + r * .15, d * t * L], a: [-d * r, 0, 0], b: [0, r * .92, 0], along: t * L, w: [b] }); }
      h.tube(rings, 8, 1);
      h.tube([[-.003, .0022], [.003, .0024], [.008, .0014], [.012, .0003]].map(([z, r], i) => ({ c: [0, y0 - .003 - i * .0007, d * (L + z)], a: [-d * r, 0, 0], b: [0, r, 0], along: z, w: [b] })), 6, 4);
    });
  }
  return h.build();
}

/* ---------------------------------------------------------------- the bird */
const SEG = 28, N_NECK = 20, N_HEAD = 16, NU = 32, DU = 1.15 / (NU - 1);
const S = { stand: 0, fold: 1, flap: 2, bank: 3, pitch: 4, brake: 5, walk: 6, yaw: 7, nod: 8, clat: 9, leg: 10, land: 11, lean: 12, rest: 13, doze: 14, preen: 15, wing: 16, gear: 17, fold2: 18 }, EASE = [.32, .42, .28, .22, .25, .30, .30, .20, .20, .26, .22, .20, .10, .55, .8, .5, .42, .40, .40];
let oX = 0, oY = 0, oZ = 0, qX = 0, qY = 0, qZ = 0;       // results of the wing maps: point and normal

// pose.bank and pose.pitch only shape the wings, tail and neck: rolling and pitching the whole bird along its path is the caller's job.
// Braking and standing do tilt the body inside the group. When walking, move the group at walk * walkSpeed.
// Feet are pinned in the world while pose.plant is 1 (default: standing) at height pose.ground (default: footOffset below the group), and take steps when the
// bird moves over them; pose.hold keeps them where they are. pose.aim {x, y, z} with pose.reach 0..1 stretches the legs towards a landing place.
// pose.tilt: pitch of the group in radians, so that head and toes can keep level. pose.land and pose.lean 0..1: neck for landing and for the spring.
// pose.sit 0..1: down on the nest, the body level over folded legs; the caller lowers the group (by about .455) at the same time.
// pose.gear 0..1: legs let down for a landing (default: with the brakes). pose.run: running to take off, with short quick steps.
// The head stands still while the body moves under it: it holds its place between two thrusts when walking, and stays level and quiet in the air. A standing bird looks about in jumps; pose.look says roughly where.
// pose.alone: seconds the bird has been left to itself; it then rests on one leg, preens or stretches (or call act(name)).
// pose.clatter: the head goes over the back and the mandibles strike, faster the further back it is; clacks counts the strokes, throat 0..1 is how far the head is back.
// beats counts down-strokes and steps counts footfalls; onBeat(strength) and onStep(leg) are called at the same moments.
export class Stork {
  constructor() {
    this.group = new THREE.Group(); this.group.name = 'stork'; this.footOffset = FOOT_OFFSET; this.walkSpeed = WALK_SPEED;
    this.body = new THREE.Group(); this.group.add(this.body);
    const feather = featherMaterial(), depth = featherDepth(), skin = skinMaterial(), hard = hardMaterial(); this.materials = [feather, skin, hard]; this.shut = feather.userData.shut;
    this.val = new Float64Array(EASE.length); this.vel = new Float64Array(EASE.length); this.tgt = new Float64Array(EASE.length);
    this.time = 0; this.beat = 0; this.stride = 0; this.beats = this.steps = 0; this.onBeat = this.onStep = null; this.doing = { k: '', t: 0, side: 1, n: 0 }; this.speed = 0; this.shift = 0; this.air = this.down = 9; this.shrug = 9; this.peck = 0; this.gust = 0; this.eye = { y: 0, p: 0, y0: 0, p0: 0, y1: 0, p1: 0, t: 1, T: .15, hold: 1, at: 0, r: 4711 }; this.rattle = 0; this.fresh = true;
    this.#buildSkin(skin); this.#buildFeathers(feather, depth); this.#buildPlumes(feather, depth); this.#buildHard(hard);
    // folded shell and the open sheet, as lookup tables
    this.shell = new Float32Array(128 * 3); for (let i = 0; i < 128; i++) { const r = table(SHELL, -.27 + i / 127 * .87); this.shell.set([r[1], r[2], r[3]], i * 3); }
    this.sheet = new Float32Array(NU * 6);
    this.link = new Float64Array(8);
    this.update(0, { mode: 'fly' }); this.fresh = true;
  }

  /* ---------- construction */
  #buildSkin(mat) {
    const nb = 20, rows = nb + N_NECK + N_HEAD, n = rows * SEG, idx = []; this.nBody = nb; this.rows = rows;
    this.sinT = new Float32Array(SEG); this.cosT = new Float32Array(SEG); for (let j = 0; j < SEG; j++) { this.sinT[j] = sin(j / SEG * TAU); this.cosT[j] = cos(j / SEG * TAU); }
    const pos = this.skinPos = new Float32Array(n * 3), nor = this.skinNor = new Float32Array(n * 3), rest = new Float32Array(n * 3);
    for (let i = 0; i < nb; i++) { const f = i / nb, z = lerp(.255, -.225, 1 - pow(1 - f, .85)), r = table(BODY, z); for (let j = 0; j < SEG; j++) { const c = this.cosT[j]; pos.set([this.sinT[j] * r[2], r[1] + c * (c > 0 ? r[3] : r[4]), z], (i * SEG + j) * 3); } }
    // neck and head sections: offsets in the ring frame, plus the distance along the neck
    const sec = this.section = new Float32Array((N_NECK + N_HEAD) * SEG * 2); this.ringAt = new Float32Array(N_NECK + N_HEAD);
    for (let i = 0; i < N_NECK; i++) { const t = this.ringAt[i] = 1 - (1 - i / N_NECK) ** 1.25, r = table(NECK, t); for (let j = 0; j < SEG; j++) { const c = this.cosT[j]; sec.set([this.sinT[j] * r[1], c * (c > 0 ? r[2] : r[3])], (i * SEG + j) * 2); } }
    for (let i = 0; i < N_HEAD; i++) {
      const f = this.ringAt[N_NECK + i] = .099 * (i / (N_HEAD - 1)), r = table(HEAD, f);
      for (let j = 0; j < SEG; j++) {
        const c = this.cosT[j], s = this.sinT[j]; let x = s * r[2], y = r[1] + c * (c > 0 ? r[3] : r[4]);
        const g = (a, b, sf, sy) => exp(-(((f - a) / sf) ** 2) - ((y - b) / sy) ** 2);
        x += Math.sign(x) * (.0016 * g(.052, .0165, .016, .005) - .0012 * g(.0535, .0075, .009, .006) + .0014 * g(.05, -.008, .016, .008));  // brow, socket, cheek
        sec.set([x, y], ((N_NECK + i) * SEG + j) * 2);
      }
    }
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < SEG; j++) { const a = i * SEG + j, b = i * SEG + (j + 1) % SEG; idx.push(a, b, a + SEG, b, b + SEG, a + SEG); }
    rest.set(pos); for (let i = 0; i < N_NECK + N_HEAD; i++) for (let j = 0; j < SEG; j++) { const k = i * SEG + j, d = i < N_NECK ? this.ringAt[i] * NECK_FLY : NECK_FLY + this.ringAt[i]; rest.set([sec[k * 2], NB[1] + sec[k * 2 + 1], NB[2] - d], (nb * SEG + k) * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aR', new THREE.BufferAttribute(rest, 3)); g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -.1), .8); this.skin = new THREE.Mesh(g, mat); this.skin.castShadow = this.skin.receiveShadow = true; this.body.add(this.skin);
    this.ring = new Float32Array((N_NECK + N_HEAD) * 12);  // per ring: centre, right, up, forward
    this.neckKnots = new Float32Array(8); this.normalsFrom = 0;
  }
  #buildFeathers(mat, depth) {
    const w = this.wing = wingLayout(), R = rng(21), nl = w.long.length, ns = w.small.length;
    this.tail = []; for (let i = 0; i < 12; i++) { const f = (i - 5.5) / 5.5; this.tail.push({ f, z: .175, h: 0, L: .186 - .066 * f * f, w: .0250, bo: -.12, curl: .2, tilt: .1, shape: .85, asym: .22 * abs(f), seed: R(), occ: .35 }); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const f = (i - 4) / 4.3; this.tail.push({ f, z: .150 - .012 * k, h: k ? -.018 : .026, L: .127 - .030 * f * f, w: .0205, bo: k ? 0 : -.12, curl: .4, tilt: .07, shape: .3, asym: 0, up: k ? -1 : 1, seed: R(), occ: .5 }); }
    // shaggy fore-neck: long pointed plumes low on the breast, shorter towards the head
    this.neckF = []; const NF = 620; for (let i = 0; i < NF; i++) {
      const r = 1 + floor((i / NF) ** 1.12 * (N_NECK + 2.5)), t = min(1, r / N_NECK), a = (i * .61803 % 1) * TAU + (R() - .5) * .25, front = .5 - .5 * cos(a), low = smooth(.62, .05, t), nape = (1 - front) * smooth(.45, 0, t);
      this.neckF.push({ r, a, sa: sin(a), ca: cos(a), lift: .02 + .12 * front * low + R() * .06 + (.05 + .16 * smooth(.32, .05, t)) * nape, sag: front * low, L: lerp(.0125, .046, low) + front * low * (.040 + .022 * R()) + nape * (.008 + .02 * smooth(.3, .05, t)), w: lerp(.0030, .0085, low) * (1 - .35 * front * low), bo: -.1 + (R() - .5) * .25 - .35 * nape, curl: .4, shape: front * low > .3 ? -1 : -.2 + R() * .3, asym: 0, seed: R(), occ: .5, bloom: .42 * front * low });
    }
    this.thighF = []; for (let l = 0; l < 2; l++) for (let i = 0; i < 34; i++) { const t = (i + .5) / 34, a = i * 2.39996 + R() * .3; this.thighF.push({ l, y: -.012 + t * .115, sa: sin(a), ca: cos(a), L: .052 - .018 * t, w: .0095 - .003 * t, bo: -.18, curl: .5, shape: -.2, asym: 0, seed: R(), occ: .55 }); }
    this.longM = featherMesh(blade(4, 13), nl * 2 + this.tail.length, mat, depth, true); this.smallM = featherMesh(blade(2, 6), ns * 2 + this.neckF.length + this.thighF.length, mat, depth, true);
    for (let s = 0; s < 2; s++) { const sd = s ? 1 : -1; w.long.forEach((f, i) => setKind(this.longM, s * nl + i, f, sd)); w.small.forEach((f, i) => setKind(this.smallM, s * ns + i, f, sd)); }
    this.tail.forEach((f, i) => setKind(this.longM, nl * 2 + i, f, f.f < 0 ? -1 : 1)); this.neckF.forEach((f, i) => setKind(this.smallM, ns * 2 + i, f, 1)); this.thighF.forEach((f, i) => setKind(this.smallM, ns * 2 + this.neckF.length + i, f, 1));
    // leading-edge flesh under the coverts
    const A = this.arm = { ns: 15, nc: 10 }, idx = [], n = A.ns * A.nc; A.pos = new Float32Array(n * 6); A.nor = new Float32Array(n * 6);
    for (let s = 0; s < 2; s++) for (let i = 0; i < A.ns - 1; i++) for (let j = 0; j < A.nc; j++) { const o = s * n, a = o + i * A.nc + j, b = o + i * A.nc + (j + 1) % A.nc; if (s) idx.push(a, a + A.nc, b, b, a + A.nc, b + A.nc); else idx.push(a, b, a + A.nc, b, b + A.nc, a + A.nc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(A.nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(n * 6).fill(.5), 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.3);
    A.mesh = new THREE.Mesh(g, this.skin.material); A.mesh.castShadow = A.mesh.receiveShadow = true;
    this.body.add(this.longM, this.smallM, A.mesh);
  }
  #buildPlumes(mat, depth) {
    const R = rng(5), list = [], at = (z, a, h) => { const r = table(BODY, clamp(z, -.225, .255)), c = cos(a); return [sin(a) * (r[2] + h), r[1] + c * ((c > 0 ? r[3] : r[4]) + h), z]; };
    for (let r = 0; r < 21; r++) { const z = -.222 + .0215 * r, n = Math.round(lerp(18, 30, smooth(0, .3, r / 20)) * (r > 15 ? .72 : 1)); for (let i = 0; i < n; i++) list.push([z + (R() - .5) * .008, (i + (r & 1) * .5 + (R() - .5) * .35) / n * TAU]); }
    const m = featherMesh(blade(2, 5), list.length, mat, depth, false);
    list.forEach(([z, a], i) => {
      const belly = .5 - .5 * cos(a), rear = smooth(.08, .2, z), sunk = .0045 * smooth(-.185, -.222, z) * (1 - belly), L = lerp(.044, .058, belly) * (1 + rear * .35) * lerp(.85, 1.1, R()), p = at(z, a, -.001 - sunk), q = at(z + .02, a, (.0024 + .0008 * belly + R() * .001) * (1 - 1.6 * rear) - sunk * .7), n = at(z, a, .02);
      setFrame(m.instanceMatrix.array, i, ...p, q[0] - p[0], q[1] - p[1], q[2] - p[2], n[0] - p[0], n[1] - p[1], n[2] - p[2]);
      setKind(m, i, { w: .0125 * lerp(.9, 1.15, R()), L, bo: -.22 - .2 * R(), curl: .5, shape: belly > .7 && R() > .4 ? -.3 : .1, seed: R(), occ: .5, bloom: .26 * belly * smooth(.02, -.18, z) }, 1);
    });
    this.plumes = m; this.body.add(m);
  }
  #buildHard(mat) {
    const bones = [], inv = []; for (let i = 0; i < 14; i++) { const b = new THREE.Bone(); b.matrixAutoUpdate = false; bones.push(b); const k = (i - 2) % 6; inv.push(new THREE.Matrix4().makeTranslation(0, i < 2 || k === 0 ? 0 : k === 1 ? TIBIA : TIBIA + TARSUS, 0)); }
    const m = this.hard = new THREE.SkinnedMesh(hardGeometry(), mat); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.1); this.bones = bones;
    for (const b of bones) this.group.add(b); this.group.add(m); m.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
    this.legs = [0, 1].map(() => ({ yw: 0, w: new THREE.Vector3(), from: new THREE.Vector3(), at: new THREE.Vector3(), u: -1, h: 0, tuck: 0, back: 0, dur: .3 })); this.group.add(this.dark = new Contacts(2)); this.group.traverse((o) => { if (o.castShadow) grounded(o, o.isInstancedMesh ? .06 : 0); }); this.inv = new THREE.Matrix4(); this.last = new THREE.Vector3(1e9, 0, 0); this.planted = false;
  }

  /* ---------- animation */
  update(dt, pose) {
    const v = this.val, T = this.tgt, st = pose.mode === 'stand' ? 1 : 0; dt = min(dt, .1);
    const plant = pose.plant ?? st; this.tilt = pose.tilt || 0; this.sit = pose.sit || 0; this.air = plant ? 0 : this.fresh ? 9 : this.air + dt; this.down = !plant ? 0 : this.fresh ? 9 : this.down + dt; this.#life(dt, st && !(pose.walk > .02) && !pose.clatter && !(pose.flap > .05) ? pose.alone || 0 : 0); const act = this.doing.k;
    T[S.stand] = st; T[S.leg] = max(plant, pose.reach || 0); T[S.land] = pose.land || 0; T[S.lean] = pose.lean || 0; const sit = this.sit = pose.sit || 0; T[S.rest] = (act === 'rest' || act === 'doze') && !(sit > .02) ? 1 : 0; T[S.doze] = act === 'doze' ? 1 : 0; T[S.preen] = act === 'preen' ? 1 : 0; T[S.wing] = act === 'stretch' ? 1 : 0;
    T[S.gear] = max(pose.gear ?? 0, T[S.land], (pose.brake || 0) * .55) * (1 - st); T[S.flap] = pose.flap || 0; T[S.bank] = pose.bank || 0; T[S.pitch] = pose.pitch || 0; T[S.brake] = pose.brake || 0; T[S.walk] = st * (pose.walk || 0); this.phrase = pose.clatter ? (this.phrase || 0) + dt : 0; T[S.clat] = st * (pose.clatter || 0) * (1 - .32 * smooth(.15, 1, sin(this.phrase * 1.55 - .9)));    // head right back, half-way forward, and back again
    T[S.yaw] = pose.look ? clamp(pose.look.yaw || 0, -1.7, 1.7) : 0; T[S.nod] = pose.look ? clamp(pose.look.pitch || 0, -1, 1) : 0; this.#gaze(dt, T[S.yaw], T[S.nod], st, pose.hold || pose.clatter || pose.run || (pose.walk || 0) > .02);
    T[S.fold] = st * (1 - max(T[S.flap], T[S.brake]));                 // a standing stork may still open its wings
    T[S.fold2] = this.fresh ? T[S.fold] : min(T[S.fold], v[S.fold] > .86 ? 1 : v[S.fold2]);     // one wing is put away after the other, and a shrug settles them
    for (let i = 0; i < T.length; i++) {                                // critically damped, no overshoot
      if (this.fresh) { v[i] = T[i]; this.vel[i] = 0; continue; }
      const o = 2 / ((i === S.fold || i === S.fold2) && T[i] < v[i] ? .18 : EASE[i]), e = exp(-o * dt), c = v[i] - T[i], q = (this.vel[i] + o * c) * dt; this.vel[i] = (this.vel[i] - o * q) * e; v[i] = T[i] + (c + q) * e;
    }
    this.boost = (this.boost || 0) + ((pose.up ? 1 : 0) - (this.boost || 0)) * (1 - exp(-3 * dt)); this.time += dt; if (v[S.fold2] < .8) this.shrug = -1; else if (this.shrug < 0 && v[S.fold2] > .95) this.shrug = 0; if (this.shrug >= 0) this.shrug += dt; { const r0 = floor(this.rattle / TAU); this.rattle += dt * TAU * lerp(6.5, 13.5, smooth(.35, 1, v[S.clat])); if (v[S.clat] > .3) this.clacks = (this.clacks || 0) + floor(this.rattle / TAU) - r0; this.throat = v[S.clat]; }
    { const b0 = floor(this.beat / TAU - .25); this.beat += dt * TAU * (2.45 + .35 * v[S.flap] + (pose.up ? .45 : 0)); if (floor(this.beat / TAU - .25) > b0 && v[S.flap] > .22) { this.beats++; this.onBeat?.(v[S.flap]); } }
    this.#stepLegs(dt, pose, plant); this.fresh = false;
    const t = this.time, fly = 1 - v[S.stand], A = v[S.flap], ph = warp(this.beat), breath = v[S.stand] * .5 * sin(t * 1.3), E = this.group.matrixWorld.elements;
    // pitch0 and lift0: the body without the beat of the wings and the bob of the step. The head goes by these.
    this.pitch0 = D * (lerp(STANCE, 5, this.sit) * v[S.stand] + fly * (20 * v[S.brake] + 4 * v[S.pitch]) - 8 * v[S.clat] + v[S.stand] * (- 10 * v[S.preen] - 7 * v[S.lean] - 5 * v[S.wing])); this.pitchA = this.pitch0 + D * (breath + fly * A * 1.8 * cos(ph));
    this.puff = this.shrug >= 0 && this.shrug < .42 ? sin(this.shrug / .42 * PI) ** 2 : 0; this.lift0 = v[S.stand] * this.gait * -.030;
    this.lift = this.lift0 + fly * A * -(.017 + .004 * this.boost) * sin(warp(this.beat - .30)) + v[S.stand] * (this.gait * .009 * cos(this.stride * TAU * 2 + .4) + .003 * sin(t * 1.3) * v[S.rest] + .008 * this.puff);
    { const u = this.up ||= new Float64Array(3); u[0] = E[1]; u[1] = E[5]; u[2] = E[9]; } this.shift = this.doing.side * -.026 * v[S.rest] * v[S.stand]; this.body.position.x = this.shift; this.body.position.y = this.lift; this.body.rotation.x = this.pitchA;
    this.shut.value = smooth(.7, .95, min(this.val[S.fold], this.val[S.fold2])); this.#poseNeck(); this.#poseWing(0); this.#poseWing(1); this.#poseTail(); this.#poseLegs(); this.#poseHead(); this.#shade();
    this.longM.instanceMatrix.needsUpdate = this.smallM.instanceMatrix.needsUpdate = true; this.longM.geometry.attributes.aDim.needsUpdate = this.smallM.geometry.attributes.aDim.needsUpdate = true;
  }

  // Birds do not sweep their eyes over things: the head turns in a jump of a seventh of a second and is then held for one to four.
  #gaze(dt, want, pitch, st, busy) {
    const g = this.eye, R = () => { g.r = g.r * 16807 % 2147483647; return g.r / 2147483647; }; g.hold -= dt; g.t = min(1, g.t + dt / g.T); const e = smooth(0, 1, g.t); g.y = lerp(g.y0, g.y1, e); g.p = lerp(g.p0, g.p1, e); if (this.fresh) { g.y = g.y1 = want; g.p = g.p1 = pitch; g.at = want; g.t = 1; g.hold = 1.2; }
    if (!st || g.t < 1) return; const moved = abs(want - g.at) > .30, off = busy && abs(g.y - want) > .12; if (g.hold > 0 && !(moved && g.hold < 2.6) && !off) return;
    let y = want + (R() - .5) * .16, p = pitch + (R() - .6) * .30; if (!moved && !busy) { const d = lerp(20, 60, R()) * D; y = g.y + (R() < .5 ? -d : d); if (abs(y - want) > 1.05) y = g.y + (g.y > want ? -d : d); } if (busy) { y = want; p = pitch; }
    g.at = want; g.y0 = g.y; g.p0 = g.p; g.y1 = clamp(y, -1.7, 1.7); g.p1 = clamp(p, -1, 1); g.t = 0; g.T = .10 + .05 * abs(g.y1 - g.y0); g.hold = 1 + 3 * R();
  }
  #poseNeck() {
    const v = this.val, st = v[S.stand], cl = v[S.clat], t = this.time, K = this.neckKnots, pr = v[S.preen] * st, A_PR = A_PREEN[this.doing.n & 1], ld = v[S.land] * (1 - st), lean = v[S.lean], doze = v[S.doze] * st, tl = this.tilt / D, nib = sin(t * 15) * smooth(.2, .7, sin(t * 2.3)) * 3, p0 = this.pitch0 / D;
    const nod = lerp(v[S.nod], this.eye.p, st) * (1 - pr), look = lerp(v[S.yaw], this.eye.y, st);
    for (let i = 0; i < 8; i++) K[i] = D * lerp(lerp(lerp(A_FLY[i] - 5 * v[S.brake] * (1 - ld) + p0 * FOLLOW[i], A_LAND[i] - tl, ld), lerp(lerp(lerp(lerp(A_STAND[i], A_SIT[i], this.sit), A_LEAN[i], lean), A_REST[i], doze), A_PR[i] + nib * smooth(2, 6, i), pr) - tl, st), A_CLAT[i] + 2.5 * sin(t * 5 + i * .4), cl) + nod * .35 * smooth(2, 7, i);
    const yaw = look * (1 - .85 * pr) + pr * -this.doing.side * (this.doing.n & 1 ? 2.62 : .55), turn = .65 + .25 * pr, len = lerp(lerp(NECK_FLY, NECK_UP - .03, ld), NECK_UP - .035 * doze, st * (1 - .15 * cl)), G = this.ring;
    let head = D * lerp(lerp(lerp(-1 - .5 * tl, -19 - tl, ld), lerp(lerp(lerp(-7, -3, lean), -66, doze), this.doing.n & 1 ? -48 : -116, pr) - tl, st), 203 + 3 * sin(t * 5.2), cl) + nod * .8;
    // Keep the head where it is: undo what the beat and the step do to the root of the neck, and when walking hold still for two fifths of a step, then reach forward.
    const s0 = sin(this.pitch0), c0 = cos(this.pitch0), s1 = sin(this.pitchA), c1 = cos(this.pitchA); let F = (NB[1] * s1 + NB[2] * c1) - (NB[1] * s0 + NB[2] * c0), U = (NB[1] * c0 - NB[2] * s0 + this.lift0) - (NB[1] * c1 - NB[2] * s1 + this.lift);
    if (this.peck > .001) { const L = this.pace, q = (this.stride * 2) % 1, H = min(HOLD, .122 / L), A = H * L * .5; let h = A - L * q; if (q > H) { const x = (q - H) / (1 - H), x2 = x * x, x3 = x2 * x, m = -L * (1 - H) * .45; h = -(2 * x3 - 3 * x2 + 1) * A + (x3 - 2 * x2 + x) * m + (3 * x2 - 2 * x3) * A + (x3 - x2) * m; } F += h * this.peck; }
    let mx = 0, my = 0, ef = 0, eu = 0; if (abs(F) + abs(U) > 1e-4) {      // two bends of the neck found by damped least squares, the little that is left spread along it
      const N = 10, B = this.bend ||= new Float64Array(N * 3), h = len / N; let f0 = 0, u0 = 0; for (let i = 0; i < N; i++) { const a = (i + .5) / N, k = a * 7, k0 = k | 0, f = k - k0, w = 1 - smooth(.74, 1.03, a) * .75; B[i * 3] = lerp(K[k0], K[k0 + 1], f) * w + head * (1 - w); B[i * 3 + 1] = lerp(REACH[k0], REACH[k0 + 1], f) * w; B[i * 3 + 2] = lerp(CROOK[k0], CROOK[k0 + 1], f) * w; f0 += cos(B[i * 3]) * h; u0 += sin(B[i * 3]) * h; }
      for (let n = 0; n < 4; n++) { let f = 0, u = 0, a = 0, b = 0, c = 0, d = 0; for (let i = 0; i < N; i++) { const w1 = B[i * 3 + 1], w2 = B[i * 3 + 2], q = B[i * 3] + mx * w1 + my * w2, cq = cos(q) * h, sq = sin(q) * h; f += cq; u += sq; a -= sq * w1; b -= sq * w2; c += cq * w1; d += cq * w2; } ef = f0 + F - f; eu = u0 + U - u; if (n === 3) break; const p = a * a + b * b + 2e-4, q = a * c + b * d, r = c * c + d * d + 2e-4, e = p * r - q * q, x = (r * ef - q * eu) / e, y = (p * eu - q * ef) / e; mx = clamp(mx + a * x + c * y, -.9, .9); my = clamp(my + b * x + d * y, -1.1, 1.1); }
      for (let i = 0; i < 8; i++) K[i] += mx * REACH[i] + my * CROOK[i];
    }
    for (let i = 0; i < 8; i++) K[i] -= this.pitchA; head -= this.pitchA; const ry = eu * c1 - ef * s1, rz = -eu * s1 - ef * c1;
    // the head stays level while the body banks under it, up to forty degrees
    const hs = sin(yaw), hc = cos(yaw), hp = sin(head), W = this.up, wx = W[0], wy = W[1] * c1 + W[2] * s1, wz = -W[1] * s1 + W[2] * c1, level = clamp(atan2(wx * hc - wz * hs, max(.2, wx * hp * hs + wy * cos(head) + wz * hp * hc)), -.72, .72) * (1 - cl) * (1 - pr) * (1 - doze);
    let x = NB[0], y = NB[1], z = NB[2], last = 0;
    for (let i = 0; i < N_NECK + N_HEAD; i++) {
      const neck = i < N_NECK, a = neck ? this.ringAt[i] : 1, k = min(a * 7, 6.999), k0 = k | 0, kf = k - k0;
      let p = neck ? lerp(K[k0], K[k0 + 1], kf) : head; if (neck) p = lerp(p, head, smooth(.74, 1.03, a) * .75);
      const h = yaw * (neck ? turn * smooth(.1, 1, a) : 1), sp = sin(p), cp = cos(p), sh = sin(h), ch = cos(h), fx = -cp * sh, fy = sp, fz = -cp * ch, d = (neck ? a * len : len + this.ringAt[i]) - last, ro = level * smooth(.25, .95, a), cr = cos(ro), sr = sin(ro), w = smooth(0, 1, a); last += d; x += fx * d; y += fy * d; z += fz * d;
      const o = i * 12, ux = sp * sh, uz = sp * ch; G[o] = x; G[o + 1] = y + ry * w; G[o + 2] = z + rz * w; G[o + 3] = ch * cr - ux * sr; G[o + 4] = -cp * sr; G[o + 5] = -sh * cr - uz * sr; G[o + 6] = ux * cr + ch * sr; G[o + 7] = cp * cr; G[o + 8] = uz * cr - sh * sr; G[o + 9] = fx; G[o + 10] = fy; G[o + 11] = fz;
    }
    // skin the rings
    const P = this.skinPos, C = this.section, b = this.nBody * SEG;
    for (let i = 0, q = 0, o = b * 3; i < N_NECK + N_HEAD; i++) { const g = i * 12, cx = G[g], cy = G[g + 1], cz = G[g + 2], rx = G[g + 3], ry = G[g + 4], rz = G[g + 5], ux = G[g + 6], uy = G[g + 7], uz = G[g + 8]; for (let j = 0; j < SEG; j++, q += 2, o += 3) { const a = C[q], c = C[q + 1]; P[o] = cx + rx * a + ux * c; P[o + 1] = cy + ry * a + uy * c; P[o + 2] = cz + rz * a + uz * c; } }
    gridNormals(P, this.skinNor, this.rows, SEG, this.normalsFrom, 0); this.normalsFrom = this.nBody - 2;
    const at = this.skin.geometry.attributes; at.position.needsUpdate = at.normal.needsUpdate = true;
    // neck plumes hang from the rings
    const M = this.smallM.instanceMatrix.array, n0 = this.wing.small.length * 2, gy = -cos(this.pitchA), gz = sin(this.pitchA), fan = this.fan ||= new Float32Array(16), blow = lerp(.05, .085, st); for (let i = 0; i < 16; i++) fan[i] = blow * (sin(t * (2.1 + .13 * (i % 5)) + i * 1.9) * (.55 + .45 * sin(t * .7 + i * .3)) + .35 * sin(t * 5.3 + i * 2.7));   // the wind in the long plumes of the breast
    for (let i = 0; i < this.neckF.length; i++) {
      const f = this.neckF[i], g = f.r * 12, q = f.r * SEG, r = this.section, sa = f.sa, ca = f.ca, ax = r[(q + 7) * 2] * .96 * sa, by = (ca > 0 ? r[q * 2 + 1] : -r[(q + 14) * 2 + 1]) * .96 * ca;
      const nx = G[g + 3] * sa + G[g + 6] * ca, ny = G[g + 4] * sa + G[g + 7] * ca, nz = G[g + 5] * sa + G[g + 8] * ca, s = f.sag * lerp(.25, .80, st) * (1 - .95 * this.sit), l = (f.lift + f.sag * fan[i & 15]) * (1 - .85 * this.sit);
      setFrame(M, n0 + i, G[g] + G[g + 3] * ax + G[g + 6] * by, G[g + 1] + G[g + 4] * ax + G[g + 7] * by, G[g + 2] + G[g + 5] * ax + G[g + 8] * by, -G[g + 9] + nx * l, -G[g + 10] + ny * l + gy * s, -G[g + 11] + nz * l + gz * s, nx, ny, nz);
    }
  }
  #poseHead() {
    // head and jaw bones, from body space to the group
    const G = this.ring, g = N_NECK * 12, c = cos(this.pitchA), s = sin(this.pitchA), e = this.bones[0].matrix.elements, v = this.val, f0 = this.ringAt[N_NECK];
    for (let k = 0; k < 4; k++) {                                        // right, up, backward, origin
      const o = g + (k < 3 ? 3 + k * 3 : 0), m = k === 2 ? -1 : 1, b = k === 3 ? f0 : 0, x = G[o] * m - G[g + 9] * b, y = G[o + 1] * m - G[g + 10] * b, z = G[o + 2] * m - G[g + 11] * b;
      e[k * 4] = x; e[k * 4 + 1] = y * c - z * s; e[k * 4 + 2] = y * s + z * c;
    }
    e[13] += this.lift; e[12] += this.shift;
    const gape = D * (.25 + v[S.clat] * 11 * (.5 - .5 * cos(this.rattle)) ** .7), cg = cos(gape), sg = sin(gape), j = this.bones[1].matrix.elements, py = -.006, pz = -.072;  // hinge behind the gape
    const ty = py - (py * cg - pz * -sg), tz = pz - (py * -sg + pz * cg);
    for (let i = 0; i < 3; i++) { j[i] = e[i]; j[4 + i] = e[4 + i] * cg - e[8 + i] * sg; j[8 + i] = e[4 + i] * sg + e[8 + i] * cg; j[12 + i] = e[12 + i] + e[4 + i] * ty + e[8 + i] * tz; }
  }

  // Open sheet: point at (u, v) and height h, right wing; the normal goes to q.
  #open(u, v, h) {
    const W = this.sheet, k = clamp(u / DU, 0, NU - 1.001), i = k | 0, f = k - i, o = i * 6, p = o + 6, over = u - k * DU, ce = W[o + 2] + (W[p + 2] - W[o + 2]) * f, se = W[o + 3] + (W[p + 3] - W[o + 3]) * f, ca = W[o + 4] + (W[p + 4] - W[o + 4]) * f, sa = W[o + 5] + (W[p + 5] - W[o + 5]) * f;
    const vv = v > 0 ? v * v * .30 : v * v * .5, H = h - vv, off = H * ca - v * sa;                  // camber, then twist about the leading edge
    oX = SX + W[o] + (W[p] - W[o]) * f + over * ce - se * off; oY = SY + W[o + 1] + (W[p + 1] - W[o + 1]) * f + over * se + ce * off; oZ = SZ + v * ca + H * sa;
    const slope = v > 0 ? .6 * v : 0, na = ca - slope * sa; qX = -se * na; qY = ce * na; qZ = sa + slope * ca;
  }
  #folded(u, v, h) {
    const T = this.shell, z = SZ + v, k = clamp((z + .27) / .87 * 127, 0, 126.999), i = k | 0, f = k - i, o = i * 3, yc = T[o] + (T[o + 3] - T[o]) * f, a = T[o + 1] + (T[o + 4] - T[o + 1]) * f, b = T[o + 2] + (T[o + 5] - T[o + 2]) * f;
    if (h > 0) h *= smooth(-.075, .06, v); const th = .92 + u / .092, s = sin(th), c = cos(th); oX = (a + h) * s; oY = yc + (b + h) * c; oZ = z;
    qX = s * b; qY = c * a; const l = 1 / sqrt(qX * qX + qY * qY); qX *= l; qY *= l; qZ = (T[o + 1] - T[o + 4]) / .00685 * .8; 
  }
  // Point on the linkage at s (0..1 humerus, 1..2 forearm, 2..3 hand), slid towards the leading edge by k, set back by d.
  #root(s, k, d) {
    const L = this.link; let u, v, a;
    if (s < 1) { u = L[0] * s; v = L[1] * s; a = 6; } else if (s < 2) { u = L[0] + (L[2] - L[0]) * (s - 1); v = L[1] + (L[3] - L[1]) * (s - 1); a = 7; } else { u = L[2] + (L[4] - L[2]) * (s - 2); v = L[3] + (L[5] - L[3]) * (s - 2); a = -1; }
    if (k > 0 && s < 2) { const g = s < 1 ? s * .43 : .43 + .57 * (s - 1); u += (L[2] * g - u) * k; v += (L[3] * g - .014 * (1 - g) - v) * k; }
    if (a < 0) { const q = 1 / L3; u -= (L[5] - L[3]) * q * d; v += (L[4] - L[2]) * q * d; } else v += d;
    oX = u; oY = v;
  }
  #poseWing(w) {
    const v = this.val, side = w ? 1 : -1, t = this.time, A = v[S.flap], br = v[S.brake], B = this.beat, bo = this.boost || 0, sw = v[S.wing] * v[S.stand] * (side === this.doing.side ? 1 : 0), F = v[side === this.doing.side ? S.fold2 : S.fold] * (1 - .72 * sw) * (1 - .13 * this.puff), fly = 1 - F, bk = v[S.bank] * side, pi = v[S.pitch];
    // the shoulder begins, the wrist follows, the hand comes last
    const ph = warp(B), sb = sin(ph), sf = sin(warp(B - .30)), lag = sin(warp(B - .85)), up = smooth(-.1, 1, cos(warp(B - .12))), down = smooth(-.1, 1, -cos(warp(B - .22))), fix = sin(t * .83 + w * 2.1) * .6 + sin(t * 1.9 + w) * .4;
    const flex = clamp(A * (.42 + .08 * bo) * up + (max(0, -pi) * .22 + max(0, bk) * .06) * (1 - A), 0, .55) * fly, p = max(smooth(0, .92, F), flex), wrap = smooth(.42, .98, F);
    // elevation of humerus, forearm and hand; twist, nose up positive
    const e1 = D * (fly * (3.5 + 1.0 * fix - 3 * bk + A * (8 + 8 * bo + (23 + 13 * bo + 6 * br) * sb) + br * (24 + 4 * sin(t * 3.1)) - 30 * sw) + 10 * sin(F * PI)), e2 = e1 + D * fly * (-4 + A * (2 + (6 + 5 * bo) * sf + 3 * down - 9 * up) + br * 4), e3 = e2 + D * fly * (-1 + 1.2 * fix + A * ((9 + 6 * bo) * lag + 10 * down - 20 * up) - br * 10);
    const tw1 = D * fly * (3 + 2 * pi + A * (-5 * down + 9 * up) + 30 * br - 2 * bk), tw2 = D * fly * (1 + 1.2 * fix + 3 * pi - 6 * bk + A * (-13 * down + 14 * up) + 22 * br);
    // linkage in the plane
    const a1 = D * (lerp(OPEN[0], FOLD[0], p) + br * 3), a2 = D * lerp(OPEN[1], FOLD[1], p), a3 = D * lerp(OPEN[2], FOLD[2], p), L = this.link;
    L[0] = L1 * cos(a1); L[1] = L1 * sin(a1) + .032 * p; L[2] = L[0] + L2 * cos(a2); L[3] = L[1] + L2 * sin(a2); L[4] = L[2] + L3 * cos(a3); L[5] = L[3] + L3 * sin(a3);
    const T = this.sheet, uw = max(L[2], .1), nE = max(L[0], .04) / uw; let x = 0, y = 0;
    for (let i = 0; i < NU; i++) { const s = (i + .5) * DU / uw, e = lerp(lerp(e1, e2, smooth(nE - .22, nE + .22, s)), e3, smooth(.84, 1.2, s)), tw = lerp(tw1, tw2, smooth(.2, 1.3, s)), ce = cos(e), se = sin(e), o = i * 6; T[o] = x; T[o + 1] = y; T[o + 2] = ce; T[o + 3] = se; T[o + 4] = cos(tw); T[o + 5] = sin(tw); x += ce * DU; y += se * DU; }
    const load = fly * (1 + A * ((.95 + .35 * bo) * down - 1.3 * up) + br * .9), splay = fly * (br * 1 + .25 * (1 - A) + A * .9 * down); this.thumb = fly * smooth(.25, .85, br);
    this.#layFeathers(this.wing.long, this.longM, w * this.wing.long.length, side, p, wrap, load, splay); this.#layFeathers(this.wing.small, this.smallM, w * this.wing.small.length, side, p, wrap, load, splay);
    this.#poseArm(w, side, wrap);
  }
  #layFeathers(list, mesh, base, side, p, wrap, load, splay) {
    const M = mesh.instanceMatrix.array, dim = mesh.dim, hand = this.link;
    for (let i = 0; i < list.length; i++) {
      const f = list[i], th = f.thumb ? this.thumb : 0; let u, v;
      if (f.fix) { u = lerp(f.u0, f.u1, p); v = lerp(f.v0, f.v1, p); } else { this.#root(f.s, f.k, f.d); u = oX; v = oY; }
      const a = D * (lerp(f.ao, f.af, p) - splay * f.slot * 7 - 12 * th), du = f.L * cos(a), dv = f.L * sin(a), bend = f.bo + f.load * load;
      let ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, nx = 0, ny = 0, nz = 0, b = bend;
      if (wrap < 1) { this.#open(u, v, f.ho0); ax = oX; ay = oY; az = oZ; this.#open(u + du, v + dv, f.ho1 + f.slot * .022 * load + f.L * .47 * th); bx = oX; by = oY; bz = oZ; nx = qX; ny = qY; nz = qZ; }
      if (wrap > 0) {
        const g = 1 - wrap; this.#folded(u, v, f.hf0); ax = ax * g + oX * wrap; ay = ay * g + oY * wrap; az = az * g + oZ * wrap; const n1x = qX, n1y = qY, n1z = qZ; this.#folded(u + du, v + dv, f.hf1);
        const h = -.5 * f.bf * f.L; nx = nx * g + (n1x + qX) * .5 * wrap; ny = ny * g + (n1y + qY) * .5 * wrap; nz = nz * g + (n1z + qZ) * .5 * wrap;
        bx = bx * g + (oX + n1x * h) * wrap; by = by * g + (oY + n1y * h) * wrap; bz = bz * g + oZ * wrap; b = lerp(bend, f.bf, wrap);
      }
      const zx = bx - ax, zy = by - ay, zz = bz - az, o = f.up, k = f.tilt / f.L; nx -= (ny * zz - nz * zy) * k; ny -= (nz * zx - nx * zz) * k; nz -= (nx * zy - ny * zx) * k;   // outer vane up, over the next feather out
      setFrame(M, base + i, ax * side, ay, az, zx * side, zy, zz, nx * side * o, ny * o, nz * o); dim[(base + i) * 4 + 2] = b;
    }
  }
  #poseArm(w, side, wrap) {
    const A = this.arm, P = A.pos, base = w * A.ns * A.nc * 3;
    for (let i = 0; i < A.ns; i++) {
      const s = i / (A.ns - 1) * 2.75, end = i === 0 || i === A.ns - 1 ? .05 : 1, thin = end * (1 - .3 * s / 1.6);
      this.#root(s, 1, s > 2 ? -.008 : 0); const u0 = oX, v0 = oY; this.#root(s, 0, .022); const u1 = oX, v1 = oY;
      for (let j = 0; j < A.nc; j++) {
        const a = j / A.nc * TAU, c = .5 - .5 * cos(a), h = sin(a) * (sin(a) > 0 ? .0125 : .0075) * thin * (1.25 - .7 * c), cc = .5 + (c - .5) * end, u = lerp(u0, u1, cc), v = lerp(v0, v1, cc), o = base + (i * A.nc + j) * 3; let x = 0, y = 0, z = 0;
        if (wrap < 1) { this.#open(u, v, h); x = oX; y = oY; z = oZ; } if (wrap > 0) { this.#folded(u, v, h * .4 - .008); x = lerp(x, oX, wrap); y = lerp(y, oY, wrap); z = lerp(z, oZ, wrap); }
        P[o] = x * side; P[o + 1] = y; P[o + 2] = z;
      }
    }
    gridNormals(P, A.nor, A.ns, A.nc, 0, base, side > 0 ? -1 : 1); if (w) { const at = A.mesh.geometry.attributes; at.position.needsUpdate = at.normal.needsUpdate = true; }
  }
  #poseTail() {
    const v = this.val, fly = 1 - v[S.stand], t = this.time, br = v[S.brake], M = this.longM.instanceMatrix.array, n0 = this.wing.long.length * 2;
    const turn = smooth(.18, .70, abs(v[S.bank])), fan = D * (4 + fly * (8.5 + lerp(28 * turn, 49, br) + 3 * max(0, -v[S.pitch]) + 1.2 * sin(t * .7))), dip = D * (-3 - fly * (4 * v[S.pitch] + 24 * br + v[S.flap] * 3 * sin(warp(this.beat - 1))) + v[S.stand] * -7.5), roll = D * fly * (-16 * v[S.bank] + 2 * sin(t * .9)), cr = cos(roll), sr = sin(roll);
    for (let i = 0; i < this.tail.length; i++) {
      const f = this.tail[i], a = f.f * fan, wide = lerp(1, .42, v[S.stand]), s = sin(a), c = cos(a), up = f.up || 1, x = f.f * wide * (f.h ? .026 : .030), y = f.h * (1 - .4 * abs(f.f)) + .0055 * (1 - abs(f.f)) - .10 * abs(f.f) * s * Math.sign(f.f) * .25, dy = sin(dip) - .10 * abs(s) - f.h * 5.5, dz = c * cos(dip), nx = .10 * f.f;
      setFrame(M, n0 + i, x * cr - y * sr, .012 - .012 * v[S.stand] + x * sr + y * cr, f.z, s * cr - dy * sr, s * sr + dy * cr, dz, (nx * cr - sr) * up, (cr + nx * sr) * up, -dy * up); this.longM.dim[(n0 + i) * 4 + 2] = f.bo - .1 * br;
    }
  }
  // Time the wings so that they are at the top of the stroke in t seconds.
  spring(t) { this.beat = PI / 2 - t * TAU * 2.75; }
  // What a bird does when nothing asks anything of it. n picks the variant of an act.
  act(k, side, n) { const o = this.doing; o.k = k; o.t = { rest: 16, doze: 14, preen: 6.5, stretch: 3.4 }[k] || 3; if (side) o.side = side; if (n !== undefined) o.n = n; }
  #life(dt, alone) {
    const o = this.doing; o.t -= dt; if (o.forced) return; if (this.sit > .02 && (o.k === 'preen' || o.k === 'stretch')) { o.k = ''; o.t = 3; } if (alone <= 0) { if (o.k) { o.k = ''; o.t = 1; } return; } if (alone < 5 || o.t > 0) return;
    this.pick = ((this.pick ?? 7) * 16807) % 2147483647; const r = this.pick / 2147483647; if (o.k === 'rest' && r < .5) { this.act('doze'); return; } if (o.k) { o.k = ''; o.t = 1.2 + 3 * r; return; }
    if (this.val[S.rest] > .05 || this.val[S.preen] > .05 || this.val[S.wing] > .05) return; const k = this.turn = ((this.turn ?? 0) + 1) % 4; if (this.sit > .02) { if (k & 1) this.act('doze'); else o.t = 6 + 8 * r; return; }   /* on eggs it only dozes, or looks about */
    this.act(['stretch', 'rest', 'preen', 'preen'][k], r < .5 ? -1 : 1, k === 2 ? 0 : 1);
  }
  /* Feet. Each foot has a place in the world (w, at ankle height) that only changes while it swings (u 0..1). */
  #stepLegs(dt, pose, plant) {
    const g = this.group; g.updateWorldMatrix(true, false); const E = g.matrixWorld.elements, inv = this.inv.copy(g.matrixWorld).invert(), px = E[12], py = E[13], pz = E[14];
    let fx = -E[8], fz = -E[10], l = hypot(fx, fz) || 1; fx /= l; fz /= l; const rx = -fz, rz = fx, G = (pose.ground ?? py - FOOT_OFFSET) + FOOT_H, want = (pose.walk || 0) * WALK_SPEED * dt;   // right = forward turned clockwise
    let dx = px - this.last.x, dz = pz - this.last.z, go = dx * fx + dz * fz; this.last.set(px, py, pz); const jump = this.fresh || hypot(dx, dz) > .4 + 30 * dt; if (jump) go = 0;
    const fixed = plant && !jump && want > 1e-5 && abs(go) < want * .02; if (fixed) { go = want; for (const L of this.legs) { L.w.x -= fx * want; L.w.z -= fz * want; } }    // a treadmill: the group stays, the ground moves
    const sp = plant && dt > 0 ? go / dt : 0; this.speed += (sp - this.speed) * (1 - exp(-10 * dt)); const v = max(0, this.speed), stride = clamp(.37 + .41 * v, .37, 1.15) * (pose.run ? .82 : 1), duty = lerp(.62, .42, smooth(.5, 2.6, v)), reach = stride * duty * .5, moving = v > .07 && !pose.hold;
    this.gait = (this.gait || 0) + ((moving ? smooth(.05, .45, v) : 0) - (this.gait || 0)) * (1 - exp(-7 * dt)); if (moving) this.stride += max(go, 0) / stride; this.pace = stride / 2; this.peck += ((moving && !pose.run ? 1 - smooth(.9, 1.25, v) : 0) - this.peck) * (1 - exp(-7 * dt)); const rest = this.val[S.rest], tk = this.doing.side > 0 ? 1 : 0;
    const yw = atan2(-fx, -fz), off = (L) => { const q = L.yw - yw; return q - TAU * Math.round(q / TAU); }; const home = (o, i, d) => { const sd = i ? 1 : -1, hx = sd * HOME_X * (1 - .35 * this.gait), hz = HOME_Z + (moving ? 0 : sd * -.012) + d; return o.set(px + rx * hx + fx * hz, G, pz + rz * hx + fz * hz); };
    this.legs.forEach((L, i) => {
      if (plant && (!this.planted || jump)) { if (jump || this.fresh) home(L.w, i, 0); else { L.w.copy(L.at).applyMatrix4(g.matrixWorld); L.w.y = G; } L.yw = yw; L.u = -1; L.h = 0; }
      if (!plant) return; const other = this.legs[1 - i], lp = (this.stride + i * .5) % 1, T = this.tmp ||= new THREE.Vector3(); L.tuck = i === tk ? rest * this.val[S.stand] : 0; L.back = i === tk ? this.val[S.wing] * this.val[S.stand] : 0;
      const ahead = (L.w.x - px) * fx + (L.w.z - pz) * fz - HOME_Z, wide = (L.w.x - px) * rx + (L.w.z - pz) * rz - (i ? 1 : -1) * HOME_X;
      if (L.u < 0) {
        L.w.y = G; L.h = 0; if (pose.hold) return;
        const start = moving ? lp > duty && ahead < reach * .5 || (ahead < -reach * 1.5 - .05 && other.u < 0) : other.u < 0 && (abs(ahead) > .034 || abs(wide) > .03 || abs(off(L)) > .4) && L.tuck < .02 && L.back < .02;
        if (start) { L.from.copy(L.w); L.u = 0; L.u0 = moving && lp > duty ? (lp - duty) / (1 - duty) : 0; L.dur = moving ? clamp(stride * (1 - duty) / max(v, .2), .13, .42) : .30; L.high = moving ? .112 : .035; }
      }
      if (L.u >= 0) {
        const k = moving && lp > duty ? ((lp - duty) / (1 - duty) - L.u0) / (1 - L.u0 + 1e-6) : 0; L.u = min(1, max(L.u + dt / L.dur * (k ? .5 : 1), k)); home(T, i, moving ? min(reach, .165 + .05 * max(0, v - 1)) : 0); const e = smooth(0, 1, L.u);
        L.w.set(lerp(L.from.x, T.x, e), G, lerp(L.from.z, T.z, e)); L.h = L.high * sin(PI * L.u ** .8); if (L.u >= 1) { L.u = -1; L.h = 0; this.steps++; this.onStep?.(i); } L.yw = yw + off(L) * (1 - e);
      }
    }); this.head = atan2(-fx, -fz); this.planted = !!plant; this.aim = pose.reach > .001 && pose.aim ? pose.aim : null; this.reachW = pose.reach || 0; this.aimR = rx; this.aimZ = rz; this.on = plant;
  }
  // soft dark spots where the toes press on the stone
  #shade() {
    const e = this.group.matrixWorld.elements, G = this.on ? this.legs[0].w.y : -1e9; this.dark.visible = !!this.on; if (!this.on) return;
    for (let i = 0; i < 2; i++) { const p = this.legs[i].at, h = max(0, e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13] - G); this.dark.set(i, p.x, p.y - FOOT_H - h, p.z - .025, .085, .095, .62 * exp(-h / .03) * (1 - min(1, 2 * (this.sit || 0)))); } this.dark.done();
  }
  #poseLegs() {
    const v = this.val, on = max(v[S.leg], this.on ? 1 : 0, this.aim ? this.reachW : 0), st = this.on ? 1 : on, br = v[S.gear], hang = smooth(1.45, .70, this.air), swing = sin(this.air * 9), sd0 = v[S.stand], c = cos(this.pitchA), s = sin(this.pitchA), E = this.bones, t = this.time, P = this.tmp ||= new THREE.Vector3();
    const M = this.smallM.instanceMatrix.array, n0 = this.wing.small.length * 2 + this.neckF.length, n = this.thighF.length / 2;
    for (let l = 0; l < 2; l++) {
      const L = this.legs[l], sd = l ? 1 : -1, down = smooth(.7, 1, this.sit || 0), x = sd * lerp(lerp(.0088, HOME_X, max(st, br * .7, hang * .5)), .026, down) + this.shift, ky = lerp(lerp(-.022, -.074, max(st, br * .6)), -.044, down), kz = lerp(lerp(.055, .032, st), -.10, down), y = ky * c - kz * s + this.lift, z = ky * s + kz * c;
      // flying: trailing behind; landing: swung down and forward
      let ti = D * lerp(lerp(83 + 1.2 * sin(t * 1.1), 44 + 5 * swing + sd * 4, hang), 40 + sd * 2, br), ta = D * lerp(lerp(87 + 1.6 * sin(t * 1.1 - .6), 20 + 9 * sin(this.air * 9 - 1) - sd * 5, hang), 8, br), to = D * lerp(lerp(80, -18 + 8 * swing, hang), -60, br), splay = lerp(lerp(3, 9, hang), 24, br), lat = 0, curl = hang * .25;
      if (st > .001) {   // two-bone leg to a foot at its place in the world, the heel joint bending back
        P.copy(L.w); P.y += L.h; if (!this.on && this.aim) P.set(this.aim.x + sd * (this.aimR * HOME_X + this.aimZ * .045), this.aim.y + FOOT_H, this.aim.z + sd * (this.aimZ * HOME_X - this.aimR * .045)); P.applyMatrix4(this.inv); let ax = P.x, ay = P.y, az = P.z;
        const u = L.tuck ? smooth(0, 1, L.tuck) : 0, bk = L.back ? smooth(0, 1, L.back) : 0; if (u) { ax = lerp(ax, x * .55, u); ay = lerp(ay, y - .225, u); az = lerp(az, -.125, u); } if (bk) { ay += .09 * sin(bk * PI * .5) ; az += .30 * bk; }
        const flat = -this.tilt; let roll = 0, dxy = hypot(ax - x, y - ay), d = hypot(dxy, az - z), fy = ay, fz = az;
        if (d > LEG && this.on && !u) { let a = 0, b = 1.15; for (let k = 0; k < 7; k++) { const m = (a + b) / 2; if (hypot(ax - x, y - ay - .070 * sin(m), az - .070 * (1 - cos(m)) - z) > LEG) a = m; else b = m; } roll = b; fy = ay + .070 * sin(roll); fz = az - .070 * (1 - cos(roll)); }   // up on the toes
        dxy = hypot(ax - x, y - fy); d = clamp(hypot(dxy, fz - z), .1, LEG); const k = atan2(fz - z, dxy) + acos(clamp((TIBIA * TIBIA + d * d - TARSUS * TARSUS) / (2 * TIBIA * d), -1, 1)), hy = -TIBIA * cos(k), hz = TIBIA * sin(k), ta1 = atan2(fz - z - hz, dxy + hy);
        const sw = L.u >= 0 ? sin(PI * L.u) * min(1, L.h * 22) : 0, to1 = -PI / 2 + flat - roll - D * 46 * sw * (1 - L.u) + D * 14 * sw * L.u + D * -35 * u - D * 60 * bk; ti = lerp(ti, k, st); ta = lerp(ta, ta1, st); to = lerp(to, to1, this.on || this.aim ? st : st * st * st); splay = lerp(splay, 32 - 27 * sw - 22 * u - 12 * bk, st); lat = atan2(ax - x, y - fy) * st; curl = lerp(curl, max(u, .45 * sw), st);
      }
      if (down > 0) { ti = lerp(ti, D * 90, down); ta = lerp(ta, D * -91, down); to = lerp(to, -PI / 2, down); splay = lerp(splay, 2, down); lat *= 1 - down; curl *= 1 - down; }   // sitting: shank and foot folded flat, inside the feathers of the belly
      const cl = cos(lat), sl = sin(lat), h1 = TIBIA * cos(ti), jx = x + h1 * sl, jy = y - h1 * cl, jz = z + TIBIA * sin(ti), h2 = TARSUS * cos(ta), ex = jx + h2 * sl, ey = jy - h2 * cl, ez = jz + TARSUS * sin(ta), b = 2 + l * 6; L.at.set(ex, ey, ez);
      rotX(E[b].matrix.elements, -ti, 0, x, y, z, lat); rotX(E[b + 1].matrix.elements, -ta, 0, jx, jy, jz, lat);
      for (let i = 0; i < 4; i++) rotX(E[b + 2 + i].matrix.elements, -(to + PI / 2) + (i === 3 ? .8 : -.8) * curl, D * (i === 3 ? 0 : (1 - i) * sd * splay) + (this.on ? clamp(L.yw - this.head - TAU * Math.round((L.yw - this.head) / TAU), -.9, .9) : 0), ex, ey, ez);
      // thigh feathers follow the tibia; they live in body space
      const ct = cos(ti + this.pitchA), sn = sin(ti + this.pitchA);
      for (let i = 0; i < n; i++) {
        const f = this.thighF[l * n + i], r = lerp(.028, .010, smooth(-.02, .115, f.y)), rx = f.sa * r, rz = f.ca * r * 1.35, py = ky - f.y * ct + rz * sn * 1 - .012 * down, pz = kz + f.y * sn + rz * ct, nx = f.sa, ny = f.ca * sn, nz = f.ca * ct;
        setFrame(M, n0 + l * n + i, x - this.shift + rx + f.y * sl * ct, py, pz, nx * .16 + sl * ct, -ct + ny * .16, sn + nz * .16, nx, ny, nz);
      }
    }
  }
}
// Bone matrix: turn about the bone's own y, then about x, then lean sideways about z.
function rotX(e, a, yaw, x, y, z, lat = 0) { const c = cos(a), s = sin(a), cy = cos(yaw), sy = sin(yaw); e[0] = cy; e[1] = s * sy; e[2] = -c * sy; e[4] = 0; e[5] = c; e[6] = s; e[8] = sy; e[9] = -s * cy; e[10] = c * cy; e[12] = x; e[13] = y; e[14] = z; if (lat) { const cl = cos(lat), sl = sin(lat); for (let i = 0; i < 12; i += 4) { const p = e[i], q = e[i + 1]; e[i] = p * cl - q * sl; e[i + 1] = p * sl + q * cl; } } }
// Smooth normals of a grid whose rows are closed rings.
function gridNormals(P, N, rows, seg, from, base, flip = 1) {
  for (let i = from; i < rows; i++) {
    const a = base + max(i - 1, 0) * seg * 3, b = base + min(i + 1, rows - 1) * seg * 3, r = base + i * seg * 3;
    for (let j = 0; j < seg; j++) {
      const j0 = r + (j ? j - 1 : seg - 1) * 3, j1 = r + (j < seg - 1 ? j + 1 : 0) * 3, o = j * 3, ux = P[j1] - P[j0], uy = P[j1 + 1] - P[j0 + 1], uz = P[j1 + 2] - P[j0 + 2], vx = P[b + o] - P[a + o], vy = P[b + o + 1] - P[a + o + 1], vz = P[b + o + 2] - P[a + o + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = flip / sqrt(x * x + y * y + z * z + 1e-20); N[r + o] = x * l; N[r + o + 1] = y * l; N[r + o + 2] = z * l;
    }
  }
}

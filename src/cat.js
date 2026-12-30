// A slender calico street cat, built entirely in code.
// Skin: one implicit surface (smooth-blended body parts) polygonised once in the bind pose, then GPU-skinned.
// Fur: instanced shells of the same skin. Motion: a small CPU solver writes the bone matrices in group space.
// Units are metres; forward -Z, up +Y, right +X. Positive yaw, turn and look.yaw = left; positive pitch and slope = up.
import * as THREE from 'three';
import { PREY } from './hunt.js'; import { grounded, Contacts } from './core/contact.js'; import { HERE } from './core/here.js'; import { lamp } from './core/lamplight.js';

const DARK = HERE.city === 'marrakech' ? 0.42 : 0.20;   // the soft dark under the belly: deeper in the shade of the lanes
const { sin, cos, abs, min, max, sqrt, exp, PI, floor, hypot } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const frac = x => x - floor(x);
const damp = (a, b, k, dt) => b + (a - b) * exp(-k * dt);
const D2R = PI / 180, TAU = PI * 2;

// ───────────────────────── skeleton (bind pose) ─────────────────────────
const HC = [0, 0.299, -0.226], HS = 1.18;            // head centre and size; head parts are given as (x, up, forward) from here
const hp = (x, u, f) => [x * HS, HC[1] + u * HS, HC[2] - f * HS];
const EYE = [0.0158, 0.0032, 0.0204].map(v => v * HS), EYE_R = 0.0114 * HS, EYE_YAW = 0.22, EYE_PITCH = 0.05;
const EAR = [0.0215, 0.0215, -0.006].map(v => v * HS);
const TAIL_N = 10, TAIL_Z = 0.182, TAIL_L = 0.029;

const BONES = [], ID = {};
const bone = (name, p) => { ID[name] = BONES.length; BONES.push(p); };
bone('mid', [0, 0.230, 0.025]); bone('loin', [0, 0.232, 0.070]); bone('pelvis', [0, 0.230, 0.115]);
bone('thorax', [0, 0.228, -0.020]); bone('chest', [0, 0.225, -0.065]);
bone('neck1', [0, 0.226, -0.112]); bone('neck2', [0, 0.257, -0.150]); bone('head', [0, 0.289, -0.192]);
bone('jaw', hp(0, -0.012, 0.002));
for (const s of [-1, 1]) {
  const n = s < 0 ? 'L' : 'R', b = (k, x, y, z) => bone(k + n, [x * s, y, z]);
  b('ear', EAR[0], HC[1] + EAR[1], HC[2] - EAR[2]);
  for (const k of ['lidU', 'lidD', 'eye']) b(k, EYE[0], HC[1] + EYE[1], HC[2] - EYE[2]);
  b('scap', 0.022, 0.243, -0.088); b('hum', 0.034, 0.200, -0.126); b('rad', 0.037, 0.142, -0.071); b('mcar', 0.031, 0.048, -0.083); b('ftoe', 0.030, 0.012, -0.095);
  b('fem', 0.028, 0.212, 0.128); b('tib', 0.037, 0.137, 0.088); b('mtar', 0.031, 0.073, 0.166); b('htoe', 0.031, 0.012, 0.147);
}
for (let i = 0; i < TAIL_N; i++) bone('tail' + i, [0, 0.238, TAIL_Z + i * TAIL_L]);
const TONGUE = [0.004, 0.014, 0.023], TONGUE_U = -0.0181; TONGUE.forEach((f, i) => bone('tongue' + i, hp(0, TONGUE_U, f)));      // at rest it lies inside the lower jaw
const NB = BONES.length;

// ───────────────────────── implicit body ─────────────────────────
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  x -= cx; y -= cy; z -= cz;
  const k0 = hypot(x / rx, y / ry, z / rz), k1 = hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 < 1e-9 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1;
};
// Tapered capsule; fx < 1 flattens it sideways.
const cap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb, fx = 1) => {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz));
  return (hypot((x - ax - dx * t) / fx, y - ay - dy * t, z - az - dz * t) - mix(ra, rb, t)) * (fx < 1 ? mix(fx, 1, 0.4) : 1);
};
// Trunk outline: z, top, bottom, half width.
const TRUNK = [
  [-0.158, 0.222, 0.192, 0.012], [-0.150, 0.238, 0.184, 0.021], [-0.130, 0.250, 0.165, 0.031], [-0.100, 0.256, 0.149, 0.038], [-0.065, 0.257, 0.143, 0.041],
  [-0.020, 0.253, 0.143, 0.043], [0.030, 0.252, 0.150, 0.043], [0.075, 0.255, 0.162, 0.040], [0.115, 0.257, 0.172, 0.037], [0.150, 0.251, 0.182, 0.032],
  [0.176, 0.241, 0.196, 0.024], [0.190, 0.230, 0.210, 0.013]];
const trunkAt = new Float32Array(3);
function trunk(z) {
  let i = 1; while (i < TRUNK.length - 1 && TRUNK[i][0] < z) i++;
  const a = TRUNK[i - 1], b = TRUNK[i], p = TRUNK[max(i - 2, 0)], n = TRUNK[min(i + 1, TRUNK.length - 1)], w = b[0] - a[0], t = clamp((z - a[0]) / w);
  for (let k = 0; k < 3; k++) {
    const ma = (b[k + 1] - p[k + 1]) / (b[0] - p[0]) * w, mb = (n[k + 1] - a[k + 1]) / (n[0] - a[0]) * w, t2 = t * t, t3 = t2 * t;
    trunkAt[k] = (2 * t3 - 3 * t2 + 1) * a[k + 1] + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b[k + 1] + (t3 - t2) * mb;
  }
}
function headSDF(x, y, f) {                          // x >= 0
  x /= HS; y /= HS; f /= HS;
  let d = ell(x, y, f, 0, 0.0085, -0.009, 0.0305, 0.0280, 0.0340);                                    // cranium
  d = smin(d, ell(x, y, f, 0.0135, -0.0065, 0.0045, 0.0240, 0.0208, 0.0265), 0.012);                  // cheekbones
  d = smin(d, ell(x, y, f, 0.0185, -0.0125, -0.0040, 0.0150, 0.0135, 0.0175), 0.012);                 // cheek
  d = smin(d, cap(x, y, f, 0, 0.0130, 0.0130, 0, -0.0026, 0.0410, 0.0165, 0.0066), 0.012);            // brow to nose bridge
  d = smin(d, ell(x, y, f, 0.0140, 0.0160, 0.0150, 0.0110, 0.0070, 0.0110), 0.010);                   // brow ridge
  d = smin(d, ell(x, y, f, 0.0070, -0.0126, 0.0372, 0.0084, 0.0078, 0.0106), 0.007);                  // whisker pad
  d = smin(d, ell(x, y, f, 0, -0.0095, 0.0230, 0.0150, 0.0112, 0.0190), 0.012);                       // muzzle root
  return HS * smin(d, ell(x, y, f, 0, -0.0150, -0.0080, 0.0230, 0.0150, 0.0240), 0.014);                   // throat
}
function jawSDF(X, y, z) {
  const x = abs(X) / HS, f = (HC[2] - z) / HS; y = (y - HC[1]) / HS;
  let d = cap(x, y, f, 0, -0.0180, 0.0130, 0, -0.0199, 0.0338, 0.0088, 0.0050);
  d = smin(d, cap(x, y, f, 0.0082, -0.0160, 0.0020, 0.0014, -0.0195, 0.0325, 0.0068, 0.0046), 0.008);
  return HS * max(d, y + 0.0152 + 0.10 * x);                                                              // flat top: floor of the mouth
}
function toes(x, y, z, cx, cz, d) {
  const u = abs(x - cx);
  d = smin(d, ell(u, y, z, 0.0042, 0.0082, cz - 0.0150, 0.0047, 0.0072, 0.0100), 0.0035);
  return smin(d, ell(u, y, z, 0.0108, 0.0075, cz - 0.0095, 0.0045, 0.0066, 0.0095), 0.0035);
}
function bodySDF(X, y, z) {
  const x = abs(X); let d = 1;
  if (z < 0.24) {
    trunk(clamp(z, -0.158, 0.190));
    const h = (trunkAt[0] - trunkAt[1]) / 2, c = (trunkAt[0] + trunkAt[1]) / 2, w = trunkAt[2], v = y - c;
    const k0 = hypot(x / w, v / h), k1 = hypot(x / (w * w), v / (h * h));
    d = k1 < 1e-9 ? -w : k0 * (k0 - 1) / k1;
    const over = max(-0.158 - z, z - 0.190, 0); if (over) d = hypot(max(d, 0), over);
  }
  if (z < -0.05) {
    d = smin(d, cap(x, y, z, 0, 0.215, -0.108, 0, 0.283, -0.196, 0.0440, 0.0360, 0.88), 0.034);         // neck
    const dh = hypot(x, y - HC[1], z - HC[2]) - 0.074; if (dh < d + 0.02) d = smin(d, headSDF(x, y - HC[1], HC[2] - z), 0.018);
    d = smin(d, cap(x, y, z, 0.0215, 0.250, -0.080, 0.0330, 0.200, -0.122, 0.0120, 0.0170), 0.020);    // shoulder blade
    d = smin(d, cap(x, y, z, 0.0330, 0.198, -0.120, 0.0365, 0.148, -0.074, 0.0205, 0.0155), 0.020);    // upper arm
    d = smin(d, ell(x, y, z, 0.0368, 0.150, -0.0560, 0.0088, 0.0118, 0.0092), 0.009);                  // point of the elbow
    d = smin(d, cap(x, y, z, 0.0365, 0.143, -0.0725, 0.0325, 0.072, -0.080, 0.0160, 0.0068), 0.013);   // forearm
    let l = cap(x, y, z, 0.0325, 0.090, -0.078, 0.0312, 0.054, -0.0825, 0.0072, 0.0073);
    l = smin(l, ell(x, y, z, 0.0312, 0.0480, -0.0745, 0.0060, 0.0068, 0.0061), 0.006);                 // wrist, with the small pad behind it
    l = smin(l, cap(x, y, z, 0.0310, 0.047, -0.0845, 0.0300, 0.016, -0.093, 0.0077, 0.0074), 0.008);
    if (y < 0.05) { l = smin(l, ell(x, y, z, 0.030, 0.0105, -0.0985, 0.0132, 0.0094, 0.0145), 0.007); l = toes(x, y, z, 0.030, -0.0985, l); }
    d = smin(d, l, 0.006);
  } else if (z < 0.24) {
    d = smin(d, cap(x, y, z, 0.0225, 0.212, 0.122, 0.0345, 0.148, 0.094, 0.0450, 0.0265, 0.62), 0.024); // thigh
    d = smin(d, cap(x, y, z, 0.0235, 0.200, 0.153, 0.0345, 0.124, 0.128, 0.0320, 0.0150, 0.66), 0.022); // hamstring
    d = smin(d, cap(x, y, z, 0.0355, 0.140, 0.092, 0.0315, 0.080, 0.158, 0.0205, 0.0080, 0.84), 0.016); // shin
    d = smin(d, cap(x, y, z, 0.0335, 0.120, 0.146, 0.0312, 0.086, 0.1735, 0.0070, 0.0050), 0.010);      // tendon to the heel
    let l = cap(x, y, z, 0.0313, 0.087, 0.1735, 0.0310, 0.070, 0.1665, 0.0068, 0.0088);                 // hock
    l = smin(l, cap(x, y, z, 0.0310, 0.070, 0.1665, 0.0310, 0.016, 0.1490, 0.0084, 0.0086), 0.008);
    if (y < 0.05) { l = smin(l, ell(x, y, z, 0.031, 0.0105, 0.1420, 0.0130, 0.0092, 0.0160), 0.007); l = toes(x, y, z, 0.031, 0.1400, l); }
    d = smin(d, l, 0.012);
  }
  if (z > 0.12) {
    d = smin(d, cap(x, y, z, 0, 0.234, 0.160, 0, 0.238, 0.225, 0.0135, 0.0085), 0.022);
    d = smin(d, cap(x, y, z, 0, 0.238, 0.225, 0, 0.238, 0.466, 0.0085, 0.0050), 0.004);
  }
  return max(d, 0.0018 - y);                         // flat soles
}
// Nose leather, in head coordinates, polygonised on its own fine grid.
function noseSDF(X, y, z) {
  const x = abs(X) / HS, u = (y - HC[1]) / HS, f = (HC[2] - z) / HS + 0.0014;
  let d = ell(x, u, f, 0, -0.0042, 0.0476, 0.0043, 0.0027, 0.0046);
  d = smin(d, ell(x, u, f, 0.0028, -0.0062, 0.0480, 0.0026, 0.0023, 0.0036), 0.0025);
  d = smin(d, cap(x, u, f, 0, -0.0070, 0.0486, 0, -0.0120, 0.0482, 0.0016, 0.0009), 0.0020);
  return -HS * smin(-d, ell(x, u, f, 0.0030, -0.0066, 0.0522, 0.0011, 0.0009, 0.0030), 0.0008);
}

// ───────────────────────── polygoniser: surface nets on a stretched grid ─────────────────────────
function axis(...seg) {                              // start, then [end, cell] pairs
  const a = [seg[0]];
  for (let i = 1; i < seg.length; i++) { const s = a[a.length - 1], [e, c] = seg[i], n = max(1, Math.round((e - s) / c)); for (let k = 1; k <= n; k++) a.push(mix(s, e, k / n)); }
  return a;
}
const G = [0, 0, 0];
function gradient(f, x, y, z, e = 6e-4) {
  G[0] = f(x + e, y, z) - f(x - e, y, z); G[1] = f(x, y + e, z) - f(x, y - e, z); G[2] = f(x, y, z + e) - f(x, y, z - e);
  const l = hypot(G[0], G[1], G[2]) || 1; G[0] /= l; G[1] /= l; G[2] /= l; return l / (2 * e);
}
function polygonise(f, X, Y, Z) {
  const nx = X.length, ny = Y.length, nz = Z.length, F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), S = 4;
  // Sparse fill: skip blocks that lie clearly off the surface.
  for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
    const ie = min(i + S, nx), je = min(j + S, ny), ke = min(k + S, nz), x0 = X[i], y0 = Y[j], z0 = Z[k], x1 = X[ie - 1], y1 = Y[je - 1], z1 = Z[ke - 1];
    const c = f((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), far = abs(c) > hypot(x1 - x0, y1 - y0, z1 - z0) * 0.9 + 0.012;
    for (let c2 = k; c2 < ke; c2++) for (let b = j; b < je; b++) for (let a = i; a < ie; a++) F[at(a, b, c2)] = far ? c : f(X[a], Y[b], Z[c2]);
  }
  const pos = [], idx = [], cell = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) if (F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] < 0) m |= 1 << c;
    if (m === 0 || m === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (let a = 0; a < 8; a++) for (let ax = 1; ax < 8; ax <<= 1) {
      const b = a | ax; if (b === a || (m >> a & 1) === (m >> b & 1)) continue;
      const fa = F[at(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], fb = F[at(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))], t = fa / (fa - fb);
      px += mix(X[i + (a & 1)], X[i + (b & 1)], t); py += mix(Y[j + (a >> 1 & 1)], Y[j + (b >> 1 & 1)], t); pz += mix(Z[k + (a >> 2)], Z[k + (b >> 2)], t); n++;
    }
    px /= n; py /= n; pz /= n;
    const lim = min(X[i + 1] - X[i], Y[j + 1] - Y[j], Z[k + 1] - Z[k]) * 0.6;
    for (let s = 0; s < 2; s++) { const g = max(gradient(f, px, py, pz), 0.3), d = clamp(f(px, py, pz) / g, -lim, lim); px -= G[0] * d; py -= G[1] * d; pz -= G[2] * d; }
    cell[at(i, j, k)] = pos.length / 3; pos.push(px, py, pz);
  }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) { const t = b; b = d; d = t; }
    const L = (p, q) => (pos[p * 3] - pos[q * 3]) ** 2 + (pos[p * 3 + 1] - pos[q * 3 + 1]) ** 2 + (pos[p * 3 + 2] - pos[q * 3 + 2]) ** 2;
    if (L(a, c) < L(b, d)) idx.push(a, b, c, a, c, d); else idx.push(a, b, d, b, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[at(i, j, k)] < 0;
    if (s !== F[at(i + 1, j, k)] < 0) quad(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], !s);
    if (s !== F[at(i, j + 1, k)] < 0) quad(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k)], cell[at(i, j, k - 1)], !s);
    if (s !== F[at(i, j, k + 1)] < 0) quad(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], !s);
  }
  return { pos, idx };
}

// ───────────────────────── noise, coat and fur fields (bind pose) ─────────────────────────
const hash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z); x -= i; y -= j; z -= k;
  x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z); let r = 0;
  for (let c = 0; c < 8; c++) { const a = c & 1, b = c >> 1 & 1, d = c >> 2; r += hash(i + a, j + b, k + d) * (a ? x : 1 - x) * (b ? y : 1 - y) * (d ? z : 1 - z); }
  return r * 2 - 1;
}
// Patches: centre, radii.
const GINGER = [
  [...hp(-0.0270, 0.0200, 0.0060), 0.0245, 0.0330, 0.0340], [...hp(-0.0300, 0.0500, -0.0060), 0.0260, 0.0340, 0.0300],
  [-0.026, 0.258, -0.050, 0.044, 0.050, 0.056], [0.030, 0.256, 0.122, 0.044, 0.044, 0.056],
  [0.012, 0.268, 0.050, 0.024, 0.026, 0.020], [0, 0.238, 0.330, 0.060, 0.060, 0.190]];
const BLACK = [
  [...hp(0.0280, 0.0210, 0.0040), 0.0260, 0.0350, 0.0370], [...hp(0.0300, 0.0500, -0.0060), 0.0280, 0.0360, 0.0320],
  [0.022, 0.258, 0.012, 0.054, 0.056, 0.058], [-0.032, 0.250, 0.098, 0.044, 0.050, 0.060], [0.040, 0.236, -0.100, 0.024, 0.040, 0.032], [0, 0.290, -0.172, 0.026, 0.026, 0.024],
  [0, 0.238, 0.478, 0.030, 0.030, 0.034]];
function patchField(list, x, y, z, seed) {
  let m = -2;
  for (const [cx, cy, cz, rx, ry, rz] of list) m = max(m, 1 - hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz));
  return m + 0.34 * noise(x * 42 + seed, y * 34, z * 42) + 0.10 * noise(x * 105, y * 105 + seed, z * 105);
}
// Per bone: how far the coat stands off the skin (mm) and where it is combed.
const COAT = { mid: [7.5, 0, -.25, 1], neck1: [12.5, 0, -.6, .8], neck2: [11, 0, -.5, .9], scap: [6.8, 0, -.5, .8], hum: [6, 0, -.8, .5], rad: [3.2, 0, -1, .3], mcar: [1.8, 0, -1, .1], ftoe: [1.9, 0, -.4, -.8],
  fem: [9, 0, -.6, .8], tib: [5.2, 0, -.8, .6], mtar: [2.0, 0, -1, .1], htoe: [1.9, 0, -.4, -.8], tail: [8.5, 0, 0, 1], head: [4.5, 0, 0, 1], jaw: [2.2, 0, -.5, .8] };
const COAT_OF = Object.keys(ID).map(n => COAT[n] || COAT[n.slice(0, -1)] || COAT.mid);
// Reach of each bone for the automatic weights: segment end (from its origin) and radius.
const REACH = {
  loin: [0, -.02, .03, .040], mid: [0, -.03, .02, .046], pelvis: [0, -.015, .045, .034], thorax: [0, -.03, -.02, .048], chest: [0, -.025, -.055, .042], neck1: [0, .030, -.038, .040], neck2: [0, .030, -.038, .034], head: [0, .012, -.045, .034],
  scap: [.011, -.040, -.036, .015], hum: [.003, -.056, .052, .016], rad: [-.006, -.092, -.011, .011], mcar: [-.001, -.034, -.011, .008], ftoe: [0, 0, -.014, .008],
  fem: [.009, -.066, -.030, .026], tib: [-.006, -.058, .070, .012], mtar: [0, -.058, -.018, .008], htoe: [0, 0, -.018, .008] };
const SKINNED = [];
for (const n in ID) {
  const side = /[LR]$/.test(n) && REACH[n.slice(0, -1)] ? (n.endsWith('L') ? -1 : 1) : 0, r = n.startsWith('tail') ? [0, 0, TAIL_L * 0.9, .009] : REACH[side ? n.slice(0, -1) : n];
  if (r) SKINNED.push({ id: ID[n], side, p: BONES[ID[n]], v: [r[0] * (side || 1), r[1], r[2]], r: r[3] });
}

// ───────────────────────── skin assembly ─────────────────────────
const MZ = HC[2] - 0.0300 * HS, MK = 0.036;
class Skin {
  pos = []; nor = []; si = []; sw = []; coat = []; paint = []; fur = []; idx = [];
  get n() { return this.pos.length / 3; }
  // w: [bone, weight, ...]; paint: [r,g,b,a] over the coat; fur: comb xyz + length in metres
  vert(x, y, z, nx, ny, nz, w, paint = NOPAINT, fur = NOFUR) {
    if (z < MZ) z = MZ - MK * (1 - exp((z - MZ) / MK));                     // a short muzzle: everything in front of the eyes is drawn in
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.paint.push(...paint); this.fur.push(...fur);
    for (let i = 0; i < 4; i++) { this.si.push(w[i * 2] || 0); this.sw.push(w[i * 2 + 1] || 0); }
    const g = patchField(GINGER, x, y, z, 7), b = patchField(BLACK, x, y, z, 31);
    this.coat.push(g, b, z > 0.17 ? z / 0.0062 : z / 0.0045 + 3 * noise(x * 30, y * 30, z * 30) + abs(x) * 60);
    return this.n - 1;
  }
  // Grid of (nu+1)×(nv+1) points; fn(u,v,i,j) must return the vertex index. Winding follows the vertex normals.
  grid(nu, nv, fn) {
    const id = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) id.push(fn(i / nu, j / nv, i, j));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; this.tri(id[a], id[a + 1], id[c]); this.tri(id[a + 1], id[c + 1], id[c]); }
  }
  tri(a, b, c) {
    const p = this.pos, n = this.nor, e = (i, j, k) => p[j * 3 + k] - p[i * 3 + k], u = [e(a, b, 0), e(a, b, 1), e(a, b, 2)], v = [e(a, c, 0), e(a, c, 1), e(a, c, 2)];
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (hypot(...f) < 1e-12) return;
    let d = 0; for (let k = 0; k < 3; k++) d += f[k] * (n[a * 3 + k] + n[b * 3 + k] + n[c * 3 + k]);
    if (d >= 0) this.idx.push(a, b, c); else this.idx.push(a, c, b);
  }
  geometry(index, Type = THREE.BufferGeometry) {
    const g = new Type(), f = (name, a, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
    f('position', this.pos, 3); f('normal', this.nor, 3); f('skinWeight', this.sw, 4); f('aCoat', this.coat, 3); f('aFur', this.fur, 4);
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.si, 4)); g.setAttribute('aPaint', new THREE.Uint8BufferAttribute(this.paint.map(v => clamp(v) * 255), 4, true));
    g.setIndex(index); return g;
  }
}
const NOPAINT = [0, 0, 0, 0], NOFUR = [0, 0, 0, 0];
const PINK = [0.72, 0.36, 0.32, 1], MOUTH = [0.42, 0.13, 0.12, 1], LINER = [0.045, 0.028, 0.022, 1], TOOTH = [0.85, 0.82, 0.72, 1], WHITE = [0.9, 0.88, 0.84, 1];
const tint = (c, a) => [c[0], c[1], c[2], a];

function eyeFrame(s) {                               // out: away from the nose, up, fwd: gaze
  const cy = cos(EYE_YAW), sy = sin(EYE_YAW), cp = cos(EYE_PITCH), sp = sin(EYE_PITCH);
  return { c: [EYE[0] * s, HC[1] + EYE[1], HC[2] - EYE[2]], out: [cy * s, 0, sy], up: [-sy * sp * s, cp, cy * sp], fwd: [sy * cp * s, sp, -cy * cp] };
}
const EF = eyeFrame(1);
// Lid opening: angle t round the eye, spread k (1 = rim) to a direction in the eye frame.
function lidDir(F, t, k) {
  const c = cos(t), s = sin(t), a0 = (c > 0 ? 0.80 : 0.84) * c * k, b0 = (s > 0 ? 0.66 : 0.58) * s * (1 - 0.20 * c * c) * k, r = 0.20, a = a0 * cos(r) - b0 * sin(r), b = a0 * sin(r) + b0 * cos(r);
  const l = hypot(a, b) || 1e-6, S = sin(min(l, 1.5)) / l, C = cos(min(l, 1.5));
  return [0, 1, 2].map(i => F.out[i] * a * S + F.up[i] * b * S + F.fwd[i] * C);
}
function underLid(x, y, z) {                         // is this skin hidden by the lids?
  x = abs(x) - EF.c[0]; y -= EF.c[1]; z -= EF.c[2];
  const l = hypot(x, y, z), f = (x * EF.fwd[0] + y * EF.fwd[1] + z * EF.fwd[2]) / l; if (l > 0.023 || f < 0.05) return false;
  const a = x * EF.out[0] + y * EF.out[1] + z * EF.out[2], b = x * EF.up[0] + y * EF.up[1] + z * EF.up[2], q = Math.acos(f) / (hypot(a, b) || 1);
  return hypot(a * q / 1.06, b * q / 0.88) < 1;
}

function headFur(x, y, z) {                          // radial comb away from the nose, short on the muzzle, longer on the cheeks
  const u = (y - HC[1]) / HS, f = (HC[2] - z) / HS, back = sstep(0.050, -0.015, f), cheek = sstep(0.018, 0.034, abs(x) / HS) * sstep(0.012, -0.012, u);
  const c = [x * 0.8, u + 0.004 - 0.018 * cheek, 0.055 - f], l = hypot(...c) || 1;
  return [c[0] / l, c[1] / l, c[2] / l, 0.0011 + 0.0034 * back + 0.0078 * cheek * back];
}
function furFor(x, y, z, W) {
  let len = 0, cx = 0, cy = 0, cz = 0, hw = 0;
  for (let i = 0; i < W.length; i += 2) {
    const w = W[i + 1]; if (W[i] === ID.head) { hw += w; continue; }
    const c = COAT_OF[W[i]]; len += w * c[0] * 1e-3; cx += w * c[1]; cy += w * c[2]; cz += w * c[3];
  }
  if (hw > 0) { const h = headFur(x, y, z); len += hw * h[3]; cx += hw * h[0]; cy += hw * h[1]; cz += hw * h[2]; }
  len += 0.0060 * sstep(0.186, 0.150, y) * sstep(0.125, 0.140, y) * sstep(0.038, 0.012, abs(x)) * sstep(0.12, 0.02, abs(z));     // belly
  len += 0.0030 * sstep(-0.125, -0.150, z) * sstep(0.27, 0.23, y) * sstep(0.16, 0.19, y);                                       // bib
  len += 0.0020 * sstep(0.120, 0.160, z) * sstep(0.13, 0.17, y) * sstep(0.225, 0.19, y);                                        // breeches
  // Towards the legs the coat shortens over five centimetres, so that nothing hangs over them like a skirt.
  const leg = max(sstep(-0.045, -0.085, z), sstep(0.055, 0.095, z) * sstep(0.215, 0.195, z)) * sstep(0.004, 0.020, abs(x)); if (leg > 0 && y < 0.24) len = mix(len, min(len, mix(0.0028, 0.0125, sstep(0.138, 0.212, y))), leg);
  if (z > 0.4) len *= mix(1, 0.72, sstep(0.42, 0.475, z));
  return [cx, cy, cz, len];
}
const combed = (c, nx, ny, nz) => { const d = c[0] * nx + c[1] * ny + c[2] * nz; return [c[0] - nx * d, c[1] - ny * d, c[2] - nz * d, c[3]]; };

function buildSkin() {
  const S = new Skin();
  // Body, neck, head, legs and tail.
  const X = axis(0, [0.0495, 0.0038], [0.068, 0.0060]), XX = [...X.slice(1).reverse().map(v => -v), ...X];
  const Y = axis(-0.004, [0.024, 0.0031], [0.232, 0.0102], [0.262, 0.0050], [0.350, 0.0039]);
  const Z = axis(-0.312, [-0.190, 0.0038], [-0.126, 0.0080], [-0.079, 0.0041], [0.112, 0.0120], [0.162, 0.0048], [0.206, 0.0070], [0.480, 0.0125]);
  const B = polygonise(bodySDF, XX, Y, Z), n = B.pos.length / 3, K = SKINNED.length;
  let W = new Float32Array(n * K), T = new Float32Array(n * K);
  for (let v = 0; v < n; v++) {
    const x = B.pos[v * 3], y = B.pos[v * 3 + 1], z = B.pos[v * 3 + 2]; let lo = 1, sum = 0;
    for (let k = 0; k < K; k++) {
      const b = SKINNED[k], d = b.side * x < -0.002 ? 1 : cap(x, y, z, ...b.p, b.p[0] + b.v[0], b.p[1] + b.v[1], b.p[2] + b.v[2], b.r, b.r);
      W[v * K + k] = d; lo = min(lo, d);
    }
    for (let k = 0; k < K; k++) sum += W[v * K + k] = exp(-(W[v * K + k] - lo) / 0.0055);
    for (let k = 0; k < K; k++) W[v * K + k] /= sum;
  }
  for (let it = 0; it < 7; it++) {                   // smooth the weights over the mesh
    const c = new Float32Array(n); T.fill(0);
    for (let e = 0; e < B.idx.length; e++) { const a = B.idx[e], b = B.idx[e % 3 === 2 ? e - 2 : e + 1]; c[a]++; for (let k = 0; k < K; k++) T[a * K + k] += W[b * K + k]; }
    for (let v = 0; v < n; v++) for (let k = 0; k < K; k++) T[v * K + k] = (W[v * K + k] + T[v * K + k]) / (1 + c[v]);
    [W, T] = [T, W];
  }
  for (let v = 0; v < n; v++) {
    const x = B.pos[v * 3], y = B.pos[v * 3 + 1], z = B.pos[v * 3 + 2], w = []; let sum = 0;
    for (let s = 0; s < 4; s++) { let bk = -1, bw = 1e-3; for (let k = 0; k < K; k++) if (W[v * K + k] > bw) { bw = W[v * K + k]; bk = k; } if (bk < 0) break; w.push(SKINNED[bk].id, bw); sum += bw; W[v * K + bk] = 0; }
    for (let i = 1; i < w.length; i += 2) w[i] /= sum;
    gradient(bodySDF, x, y, z); const nx = G[0], ny = G[1], nz = G[2];
    const fur = combed(furFor(x, y, z, w), nx, ny, nz); let paint = NOPAINT;
    if (z < HC[2] - 0.012 && y < HC[1]) { const m = sstep(0.012, 0.018, HC[2] - z) * sstep(0.0005, -0.0010, jawSDF(x, y, z)); if (m > 0) { paint = tint(MOUTH, m); fur[3] *= 1 - m; } }
    if (z < HC[2] - 0.035 && noseSDF(x, y, z) < 0.001) fur[3] = 0;
    if (y < 0.0035) { fur[3] *= sstep(0, 0.0035, y); }
    S.vert(x, y, z, nx, ny, nz, w, paint, fur);
  }
  for (let i = 0; i < B.idx.length; i += 3) {
    const a = B.idx[i], b = B.idx[i + 1], c = B.idx[i + 2], u = v => underLid(S.pos[v * 3], S.pos[v * 3 + 1], S.pos[v * 3 + 2]);
    if (S.pos[a * 3 + 2] < HC[2] && u(a) && u(b) && u(c)) continue; S.idx.push(a, b, c);
  }
  // Small rigid parts on their own fine grids.
  const part = (f, X, Y, Z, w, look) => {
    const P = polygonise(f, X, Y, Z), o = S.n;
    for (let v = 0; v < P.pos.length; v += 3) { const p = P.pos.slice(v, v + 3); gradient(f, ...p, 3e-4); const q = [G[0], G[1], G[2]]; S.vert(...p, ...q, w, ...look(p, q)); }
    for (const i of P.idx) S.idx.push(i + o);
  };
  const box = (c, x, u, f) => [axis(-x * HS, [0, c], [x * HS, c]), axis(HC[1] + u[0] * HS, [HC[1] + u[1] * HS, c]), axis(HC[2] - f[1] * HS, [HC[2] - f[0] * HS, c])];
  part(jawSDF, ...box(0.0032, 0.027, [-0.036, -0.010], [-0.012, 0.050]), [ID.jaw, 1], (p, n) => {
    const m = sstep(-0.0006, -0.0018, bodySDF(...p)), tongue = m > 0.5 && n[1] > 0.5 && abs(p[0]) < 0.0085;
    return [tint(tongue ? PINK : MOUTH, m), combed([p[0] * 12, -0.6, 0.7, mix(0.0024, 0.0013, sstep(0.015, 0.03, (HC[2] - p[2]) / HS)) * (1 - m)], ...n)];
  });
  part(noseSDF, ...box(0.0012, 0.0088, [-0.0145, 0.001], [0.0386, 0.0542]), [ID.head, 1], p => {
    const x = abs(p[0]) / HS, u = (p[1] - HC[1]) / HS, hole = hypot((x - 0.0032) / 0.0016, (u + 0.0066) / 0.0013) < 1; return [hole ? [0.12, 0.03, 0.03, 1] : u < -0.0092 ? [0.40, 0.17, 0.15, 1] : PINK];
  });
  // Lining between palate and jaw: a stretchy U that closes the cheeks and throat when the mouth opens.
  for (const out of [0, 1]) S.grid(12, 4, (u, v) => {
    const a = (u * 2 - 1) * 1.5, w = out ? 1.02 : 1, p = hp(sin(a) * 0.0108 * w, mix(-0.0125, -0.0180, v), 0.030 - cos(a) * 0.022 * w), n = [sin(a), 0, cos(a)].map(c => out ? c : -c);
    return S.vert(...p, ...n, [ID.head, 1 - v, ID.jaw, v], out ? NOPAINT : tint(MOUTH.map(c => c * mix(1, 0.35, cos(a))), 1));
  });
  // Tongue: a flat blade with a groove, bent by three bones.
  S.grid(8, 7, (u, v) => {
    const a = u * TAU, f = 0.002 + 0.030 * v, end = sqrt(max(1 - max((v - 0.72) / 0.28, 0) ** 2, 0)), w = mix(0.0050, 0.0044, v) * end + 1e-5, h = mix(0.0012, 0.0008, v) * (0.3 + 0.7 * end), up = sin(a), x = cos(a) * w, k = clamp((f - 0.008) / 0.011) * 2, i = min(floor(k), 1);
    return S.vert(...hp(x, TONGUE_U + up * h - (up > 0 ? 0.0006 * up * (1 - abs(cos(a))) : 0), f), cos(a) * 0.3, up || 1e-3, v > 0.9 ? -0.6 : 0, [ID.tongue0 + i, 1 - k + i, ID.tongue0 + i + 1, k - i], tint(PINK.map(c => c * mix(0.80, 1.06, v)), 1));
  });
  for (const s of [-1, 1]) { buildEar(S, s); buildLids(S, s); buildWhiskers(S, s); }
  return S;
}

function buildEar(S, s) {
  const o = [EAR[0] * s, HC[1] + EAR[1], HC[2] - EAR[2]], id = ID[s < 0 ? 'earL' : 'earR'], H = 0.0455;
  const unit = v => { const l = hypot(...v); return v.map(c => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const up = unit([0.34 * s, 1, 0.10]), f0 = unit([0.42 * s, 0, -1]), side = unit(cross(f0, up).map(v => v * s)), fwd = unit(cross(side, up).map(v => v * -s));
  // A curled leaf: a = -1 inner edge .. 1 outer edge.
  const P = (a, v, t) => {
    const w = 0.0205 * (1 - v ** 1.8) ** 0.86 + 0.0003, dep = 0.0140 * (1 - v) ** 0.8 + 0.0008, phi = a * mix(1.75, 1.25, v);
    const x = sin(phi) * w * (a > 0 ? mix(0.70, 1, sstep(0, 0.45, v)) : 0.94) - 0.004 * v, d = -cos(phi) * dep + 0.30 * dep + 0.004 * v * v - t * cos(phi * 0.6), h = v * H - 0.010 * (1 - v) + 0.0035 * (1 - v) * (1 - abs(a));
    return [0, 1, 2].map(i => o[i] + side[i] * (x - t * sin(phi) * 0.7) + up[i] * h + fwd[i] * d);
  };
  const N = (a, v, sgn) => { const e = 0.02, p = P(a - e, v, 0), q = P(a + e, v, 0), r = P(a, max(v - e, 0), 0), t = P(a, min(v + e, 0.985), 0); return unit(cross(q.map((c, i) => c - p[i]), t.map((c, i) => c - r[i])).map(c => -c * sgn * s)); };
  const NU = 12, NV = 8, w = v => [id, sstep(0, 0.22, v), ID.head, 1 - sstep(0, 0.22, v)];
  for (const inner of [0, 1]) S.grid(NU, NV, (u, vv) => {
    const a = (u * 2 - 1) * (inner ? 0.985 : 1), v = min(vv, 0.999), n = N(a, v, inner ? 1 : -1), p = P(a, v, inner ? -0.0007 : 0.0007), edge = sstep(0.62, 1, abs(a)), low = 1 - v;
    if (!inner) return S.vert(...p, ...n, w(v), NOPAINT, combed([up[0], up[1], up[2] + 0.2, mix(0.0032, 0.0013, sstep(0, 0.5, v))], ...n));
    const tuft = (a < 0 ? sstep(0.1, 0.7, -a) : 0.7 * sstep(0.5, 0.95, a)) * sstep(1.0, 0.5, v), c = [0.68, 0.39, 0.33].map((c, i) => mix(c * mix(0.7, 1, v), [0.62, 0.53, 0.45][i], tuft));
    return S.vert(...p, ...n, w(v), tint(c, 1 - edge * 0.75), [up[0] * 0.7 + side[0] * -a, up[1] * 0.7, up[2] * 0.7 + side[2] * -a, 0.0085 * tuft * low ** 0.5 + 0.0010 * edge]);
  });
}

function buildLids(S, s) {
  const F = eyeFrame(s), id = n => ID[n + (s < 0 ? 'L' : 'R')], ks = [0.96, 1.0, 1.10, 1.24, 1.42, 1.66];
  const surf = d => { let a = 0.004, b = 0.03; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (bodySDF(F.c[0] + d[0] * m, F.c[1] + d[1] * m, F.c[2] + d[2] * m) < 0) a = m; else b = m; } return a; };
  const P = (t, j) => { const d = lidDir(F, t, ks[j]), r0 = EYE_R * (j === 0 ? 1.0 : 1.055 + 0.03 * j), r = j < 2 ? r0 : mix(r0, surf(d) - (j === 5 ? 0.0006 : 0), sstep(0, 1, (j - 1) / 4 + 0.05)); return d.map((c, i) => F.c[i] + c * max(r, j < 5 ? EYE_R * 1.03 : 0)); };
  const NU = 26;
  S.grid(NU, 5, (u, v, i, j) => {
    const t = (i % NU) / NU * TAU, p = P(t, j), e = 0.05, q = P(t + e, j), q0 = P(t - e, j), a = P(t, min(j + 1, 5)), b = P(t, max(j - 1, 0));
    const U = q.map((c, k) => c - q0[k]), V = a.map((c, k) => c - b[k]); let n = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]]; const l = hypot(...n) * s; n = n.map(c => c / l);
    const up = sin(t + 0.12), k = [1, 1, 0.85, 0.5, 0.2, 0][j], lid = sstep(0, 0.3, abs(up)) * k, inner = sstep(0.75, 1, -cos(t));
    const rim = j < 2 ? 1 : j === 2 ? 0.55 + 0.4 * inner : 0.5 * inner * (j < 4 ? 1 : 0), h = headFur(...p);
    return S.vert(...p, ...n, [id(up > 0 ? 'lidU' : 'lidD'), lid, ID.head, 1 - lid], tint(LINER, rim), combed([h[0], h[1], h[2], h[3] * [0, 0, 0.35, 0.7, 0.9, 1][j]], ...n));
  });
}

function buildWhiskers(S, s) {
  const hair = (x, u, f, dx, du, df, len, droop, r) => S.grid(3, 5, (a, v) => {
    const q = a * TAU, o = hp(x * s, u, f), c = [o[0] + dx * len * v * s, o[1] + du * len * v - droop * v * v * len, o[2] - df * len * v + 0.10 * len * v * v], w = r * (1 - v * 0.9);
    return S.vert(c[0], c[1] + cos(q) * w, c[2] + sin(q) * w, 0, cos(q), sin(q), [ID.head, 1], WHITE);
  });
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
    const j = hash(row, i, s), f = 0.0430 - i * 0.0032, u = -0.0095 - row * 0.0027, x = 0.0118 + i * 0.0014 - row * 0.0008;
    hair(x, u, f, 0.93, 0.16 - row * 0.20 + (j - 0.5) * 0.12, 0.25 - i * 0.18, 0.040 + 0.020 * hash(i, row, 5) - (row === 0 ? 0.006 : 0), 0.16 + 0.10 * j, 0.00026);
  }
  for (let i = 0; i < 3; i++) hair(0.0125 + i * 0.002, 0.0195 + i * 0.0004, 0.0245 - i * 0.002, 0.35 + i * 0.22, 0.85, 0.35 - i * 0.2, 0.026 - i * 0.003, 0.22, 0.00020);
  const fang = (bone, x, u, f, h, r) => S.grid(5, 3, (a, v) => { const q = a * TAU, w = r * (1 - v ** 1.5), o = hp(x * s, u, f); return S.vert(o[0] + cos(q) * w, o[1] + h * v, o[2] + sin(q) * w + 0.0008 * v, cos(q), 0.2 * -Math.sign(h), sin(q), [bone, 1], TOOTH); });
  fang(ID.head, 0.0056, -0.0160, 0.0420, -0.0062, 0.0011); fang(ID.jaw, 0.0044, -0.0170, 0.0380, 0.0042, 0.0009);
}

function buildEyes() {                               // the front of each eyeball, with a slight corneal bulge
  const S = new Skin();
  for (const s of [-1, 1]) {
    const F = eyeFrame(s), id = [ID[s < 0 ? 'eyeL' : 'eyeR'], 1];
    S.grid(20, 7, (u, v) => {
      const q = u * TAU, a = v * 1.35, x = cos(q) * sin(a), y = sin(q) * sin(a), z = cos(a), r = EYE_R * (1 + 0.05 * sstep(0.75, 0, a)), d = [0, 1, 2].map(i => F.out[i] * x + F.up[i] * y + F.fwd[i] * z);
      return S.vert(...d.map((c, i) => F.c[i] + c * r), ...d, id, NOPAINT, [x, y, 0, s]);
    });
  }
  return S.geometry(S.idx);
}

// ───────────────────────── materials ─────────────────────────
// Tileable strand map: R strand height (0 between strands), G strand tone, B lock height.
function hairTexture(N = 512) {
  const data = new Uint8Array(N * N * 4), cells = 92, px = N / cells, H = new Float32Array(N * N), T = new Float32Array(N * N);
  for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
    const x = (cx + hash(cx, cy, 1)) * px, y = (cy + hash(cx, cy, 2)) * px, h = 0.55 + 0.45 * hash(cx, cy, 3), r = px * (0.62 + 0.25 * hash(cx, cy, 4)), tone = hash(cx, cy, 5);
    for (let j = floor(y - r); j <= y + r; j++) for (let i = floor(x - r); i <= x + r; i++) {
      const d = ((i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2) / (r * r); if (d >= 1) continue;
      const k = (j + N) % N * N + (i + N) % N, v = h * (1 - d) ** 0.6; if (v > H[k]) { H[k] = v; T[k] = tone; }
    }
  }
  const wave = (x, y, n, s) => { const i = floor(x * n), j = floor(y * n); let u = x * n - i, v = y * n - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const h = (a, b) => hash((a + n) % n, (b + n) % n, s); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, u = i / N, v = j / N; data[k * 4] = H[k] * 255; data[k * 4 + 1] = T[k] * 255;
    data[k * 4 + 2] = 255 * clamp(0.6 * wave(u, v, 22, 11) + 0.4 * wave(u, v, 45, 12)); data[k * 4 + 3] = 255 * wave(u, v, 7, 13);
  }
  const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const COAT_VERT = /* glsl */`
attribute vec3 aCoat; attribute vec4 aFur, aPaint;
varying vec3 vBind, vBindN, vCoat, vComb; varying vec4 vPaint; varying float vH, vLen;
uniform float uShells;`;
const HIDE = /* glsl */`if (uGone > 0.0 && (vBind.z < -0.020 && vBind.y > 0.136 || vBind.y > 0.150) && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) < uGone * 1.02) discard;
        `;     // seen from inside its head, the head and the shoulders are not there; on the way in they thin out. The shadow keeps them
const COAT_FRAG = /* glsl */`
uniform float uGone;
varying vec3 vBind, vBindN, vCoat, vComb; varying vec4 vPaint; varying float vH, vLen;
uniform sampler2D uHair; uniform float uShells, uSoak;
float soaked(vec4 h) { return smoothstep(uSoak + 0.012, uSoak - 0.012, vBind.y + 0.02 * (h.b - 0.5)) * step(0.004, uSoak); }     // legs that stood in water: dark, flat hair up to the waterline
vec4 hairAt(vec3 q, float s) {                               // projected along the dominant bind-pose axis
  vec3 a = abs(vBindN), p = q * s, dx = dFdx(vBind) * s, dy = dFdy(vBind) * s;
  if (a.x > a.y && a.x > a.z) return textureGrad(uHair, p.zy, dx.zy, dy.zy);
  if (a.y > a.z) return textureGrad(uHair, p.xz + 0.37, dx.xz, dy.xz);
  return textureGrad(uHair, p.xy + 0.71, dx.xy, dy.xy);
}
vec4 lockAt() {                                      // locks: soft noise smeared along the comb
  vec3 c = vComb * 0.0021;
  vec4 a = 0.25 * (hairAt(vBind - 1.5 * c, 15.0) + hairAt(vBind - 0.5 * c, 15.0) + hairAt(vBind + 0.5 * c, 15.0) + hairAt(vBind + 1.5 * c, 15.0)); a.b = mix(a.b, 0.5 * (hairAt(vBind - 0.7 * c, 37.0).b + hairAt(vBind + 0.7 * c, 37.0).b), 0.45); return a;
}
vec3 coatColor(vec4 h, float lvl) {                  // lvl: 0 root .. 1 tip
  float fine = 1.0 - smoothstep(0.5, 1.6, length(fwidth(vBind)) * 1500.0), e = (h.g - 0.5) * mix(0.1, 0.62, fine) + (h.b - 0.5) * 0.36, sw = mix(0.24, 0.10, fine);   // strand by strand over about a centimetre; a soft ramp once strands are smaller than a pixel
  float g = smoothstep(-sw, sw, vCoat.x + e), b = smoothstep(-sw, sw, vCoat.y - e);
  float bars = smoothstep(-0.1, 0.8, sin(vCoat.z)), tone = 0.93 + 0.14 * h.g;
  vec3 white = vec3(0.70, 0.665, 0.61) * mix(vec3(0.82, 0.76, 0.70), vec3(1.0), lvl);
  b *= 1.0 - 0.75 * smoothstep(0.62, 0.86, h.a + 0.25 * (h.b - 0.5)) * smoothstep(0.55, 0.15, vCoat.y); g = max(g, smoothstep(0.62, 0.86, h.a) * smoothstep(0.0, 0.2, vCoat.y));  // ginger flecks in the black
  vec3 ginger = mix(vec3(0.60, 0.345, 0.155), vec3(0.44, 0.205, 0.078), bars * 0.7) * mix(0.72, 1.12, lvl);
  vec3 black = mix(vec3(0.030, 0.020, 0.014), vec3(0.046, 0.028, 0.018), bars * 0.5 + 0.5 * h.a) * mix(0.8, 1.25, lvl);
  return mix(mix(mix(white, ginger, g), black, b) * tone * mix(vec3(1.0), vec3(0.50, 0.46, 0.41), soaked(h)), vPaint.rgb, vPaint.a);
}
// Wrapped diffuse, light through the tips, and a soft strand highlight. directLight.color already holds the shadow.
void RE_Direct_Fur(const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 Nc, const in PhysicalMaterial m, inout ReflectedLight r) {
  float nl = dot(N, L.direction), k = 1.0 - vPaint.a, w = 0.28 * k, d = saturate((nl + w) / ((1.0 + w) * (1.0 + w)));
  float rim = pow(saturate(dot(-L.direction, V)), 3.0) * pow(1.0 - saturate(dot(N, V)), 2.0) * smoothstep(-0.4, 0.3, nl) * vH * k;
  r.directDiffuse += L.color * m.diffuseContribution * RECIPROCAL_PI * (d + 1.4 * rim);
  vec3 H = normalize(L.direction + V); float nh = saturate(dot(N, H));
  r.directSpecular += L.color * saturate(nl) * mix(0.30 * pow(nh, 90.0), 0.020 * pow(nh, 9.0), k);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Fur`;

// Adds a patch without losing one that is already there.
function patch(mat, key, fn) {
  const prev = mat.onBeforeCompile, k0 = mat.customProgramCacheKey();
  mat.onBeforeCompile = function (sh, r) { prev.call(this, sh, r); fn(sh); };
  mat.customProgramCacheKey = () => k0 + key; return mat;
}
function coatMaterial(uniforms, shell) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }); if (shell) { m.alphaTest = 0.5; }
  return patch(m, shell ? 'cat-fur' : 'cat-skin', sh => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + COAT_VERT)
      .replace('#include <skinning_vertex>', /* glsl */`#include <skinning_vertex>
        vBind = position; vBindN = normal; vCoat = aCoat; vComb = aFur.xyz; vPaint = aPaint; vLen = aFur.w;
        vH = ${shell ? '(float(gl_InstanceID) + 1.0) / uShells' : '0.0'};
        { // strands leave the skin, then lie down along the comb and sag a little
          vec3 combS = (skinMatrix * vec4(aFur.xyz, 0.0)).xyz + vec3(0.0, -0.22, 0.0); float h = ${shell ? 'vH' : '0.10'};
          transformed += aFur.w * (normalize(objectNormal) * h * (1.0 - 0.15 * h) + combS * 1.25 * pow(h, 1.35));
        }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + COAT_FRAG)
      .replace('#include <map_fragment>', shell ? /* glsl */`
        ${HIDE}if (vLen < 0.0003) discard;
        vec4 hr = hairAt(vBind, 16.5); if (hr.r < vH * 0.62 || vH > 0.35 && soaked(hr) > 0.5) discard;
        vec4 lock = lockAt(); float lk = 0.5 + clamp((lock.b - 0.5) * 2.2, -0.5, 0.5) * smoothstep(0.0006, 0.0045, vLen), tall = hr.r * (0.55 + 0.65 * lk) * mix(1.0, 0.62 + 0.55 * smoothstep(0.30, 0.68, lock.b), smoothstep(0.0045, 0.0085, vLen));
        diffuseColor.a = clamp(0.5 + (tall - vH * 0.80) * 5.0, 0.0, 1.0);
        diffuseColor.rgb = coatColor(vec4(hr.r, hr.g, lk, lock.a), vH); diffuseColor.rgb *= mix(0.72 + 0.2 * diffuseColor.rgb, vec3(1.0), smoothstep(0.0, 0.7, vH + 0.35 * (lk - 0.5)));` : /* glsl */`
        ${HIDE}vec4 hr = hairAt(vBind, 16.5), lock = lockAt(); float lk = 0.5 + clamp((lock.b - 0.5) * 2.2, -0.5, 0.5) * smoothstep(0.0006, 0.0045, vLen);
        diffuseColor.rgb = coatColor(vec4(hr.r, hr.g, lk, lock.a), 0.3); diffuseColor.rgb *= mix(vec3(1.0), 0.70 + 0.2 * diffuseColor.rgb, (1.0 - vPaint.a) * smoothstep(0.0, 0.002, vLen));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.95, 0.5, vPaint.a);');
  });
}
function eyeMaterial(uniforms) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.55, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04 });
  return patch(m, 'cat-eye', sh => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFur; varying vec3 vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = aFur.xyw;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye; uniform float uPupil;\nfloat eh(float n) { return fract(sin(n * 91.7) * 4371.3); }\nfloat en(float x) { float i = floor(x), f = x - i; return mix(eh(mod(i, 90.0)), eh(mod(i + 1.0, 90.0)), f * f * (3.0 - 2.0 * f)); }')
      .replace('#include <map_fragment>', /* glsl */`
        vec2 e = vEye.xy / 0.80; float r = length(e), a = atan(e.y, e.x) / 6.2831853 + 0.5;
        float fib = 0.55 * en(a * 90.0) + 0.45 * en(a * 45.0 + 7.0 * r), s = abs(e.y) / 0.74;
        vec3 iris = mix(vec3(0.66, 0.36, 0.045), vec3(0.30, 0.40, 0.085), smoothstep(0.30, 0.78, r + 0.16 * (fib - 0.5)));
        iris *= (0.78 + 0.36 * fib) * mix(1.0, 0.10, smoothstep(0.84, 1.02, r));
        iris *= 1.0 + 0.55 * smoothstep(0.2, -0.75, e.y) - 0.45 * smoothstep(0.15, 0.80, e.y);  // light pools low, lid shades the top
        float pupil = smoothstep(-0.03, 0.03, uPupil * sqrt(max(1.0 - s * s, 0.0)) * (1.0 - 0.25 * s) - abs(e.x) + (s > 1.0 ? -1.0 : 0.0));
        diffuseColor.rgb = mix(mix(iris, vec3(0.004), pupil), vec3(0.10, 0.06, 0.05), smoothstep(1.02, 1.10, r));`)
      .replace('#include <emissivemap_fragment>', /* glsl */`
        { // sky and horizon mirrored in the cornea, so the eyes stay alive without an environment map
          vec3 V = normalize(vViewPosition), R = reflect(-V, normal); vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; float y = dot(R, up), F = 0.03 + 0.5 * pow(1.0 - saturate(dot(normal, V)), 4.0);
          totalEmissiveRadiance += F * (vec3(0.45, 0.60, 0.85) * smoothstep(0.0, 0.5, y) + vec3(0.30, 0.22, 0.15) * smoothstep(0.1, -0.3, y)) * 0.8;
          float win = smoothstep(0.10, 0.06, length(vec2(vEye.x * vEye.z + 0.24, vEye.y - 0.30))); totalEmissiveRadiance += win * 0.55;
        }`);
  });
}

// ───────────────────────── solver helpers (no allocation per frame) ─────────────────────────
const V3 = () => new THREE.Vector3(), Q4 = () => new THREE.Quaternion();
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
const v1 = V3(), v2 = V3(), v3 = V3(), v4 = V3(), v5 = V3(), v6 = V3(), q1 = Q4(), q2 = Q4(), q3 = Q4(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
const euler = (q, x, y, z) => { q.setFromAxisAngle(AY, y); q3.setFromAxisAngle(AX, x); q.multiply(q3); q3.setFromAxisAngle(AZ, z); return q.multiply(q3); };
// Orientation of a limb: along dir, with the hinge as close to the sideways vector as possible.
function limbQuat(out, dir, side) {
  v4.copy(dir).normalize(); v5.copy(side).addScaledVector(v4, -side.dot(v4)).normalize(); v6.crossVectors(v5, v4);
  return out.setFromRotationMatrix(m1.makeBasis(v5, v4, v6));
}
// Middle joint of a two-bone chain a→c, bending towards pole. c is pulled in if out of reach.
function twoBone(mid, a, c, l1, l2, pole) {
  v1.subVectors(c, a); let d = v1.length(); const far = (l1 + l2) * 0.998, near = abs(l1 - l2) * 1.05; v1.divideScalar(d);
  if (d > far || d < near) { d = clamp(d, near, far); c.copy(a).addScaledVector(v1, d); }
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(l1 * l1 - x * x, 0));
  v2.copy(pole).addScaledVector(v1, -pole.dot(v1)).normalize(); return mid.copy(a).addScaledVector(v1, x).addScaledVector(v2, h);
}

// Touch-down phases for left fore, right fore, left hind, right hind.
const WALK = [0.25, 0.75, 0, 0.5], TROT = [0.5, 1, 0, 0.5], RUN = [0.46, 0.58, 0, 0.11];
// Tail shapes: elevation of each segment above horizontal, in degrees; sitting also has a heading.
const TAIL_STAND = [-4, -20, -31, -33, -26, -13, 3, 20, 36, 48], TAIL_WALK = [-10, -24, -28, -24, -15, -6, 4, 14, 26, 38], TAIL_UP = [24, 44, 58, 67, 74, 86, 108, 140, 178, 212], TAIL_RUN = [2, -4, -6, -3, 2, 5, 7, 7, 6, 5], TAIL_AIR = [10, 14, 14, 10, 4, -2, -6, -6, 0, 10];
const TAIL_CLIMB = [-78, -66, -58, -56, -60, -66, -70, -64, -46, -24], TAIL_SIT = [-70, -60, -45, -25, -14, -9, -7, -6, -4, 4], TAIL_WRAP = [48, 82, 112, 142, 160, 172, 180, 190, 206, 224];
// Climbing: when each paw lets go, as a share of the bound (fore paws together, then the hind paws), how far one bound goes and how long a paw holds.
const CLIMB = [0, .12, .50, .60], BOUND = .23, HOLD = .66;

// Seated: how far the body tips up, how the spine curls, how far it sinks and how the thigh spreads.
export const SEAT = { pitch: 1.14, flex: 0.52, tuck: 0.12, t1: -0.05, t2: -0.05, y: 0.091, z: 0.016, hx: 0.22, hy: 0.10, hz: 0.62, sz: 0.30, out: 0.06, fx: 0.036, fz: -0.070, pz: -0.110, wide: 0.66, n1: 0.22, n2: 0.12, tuck2: 1.45 };


// Drinking. The head goes where the chin is a finger's breadth above the water; neck base, haunches and how far the cat steps up follow from there: the least effort that touches neither the ground nor the kerb.
const FACE = [[-0.0215, -0.0780], [-0.0085, -0.0850], [-0.0010, -0.0915], [-0.0245, -0.0560], [-0.0310, -0.0250]], SIPGAP = 0.013;   // the lowest points of the face seen from the head bone (up, forward): chin, lip, nose, jaw, throat
const hang = p => { let d = 0; const s = sin(p), c = cos(p); for (const [y, z] of FACE) d = min(d, y * c - z * s); return d; };        // how far they hang below it at pitch p
const BREAST = [[0, 0.048], [0.05, 0.070], [0.10, 0.084], [0.16, 0.076]];                                                              // depth of the breast behind the base of the neck
const segD = (px, py, ax, ay, bx, by) => { const x = bx - ax, y = by - ay, t = clamp(((px - ax) * x + (py - ay) * y) / (x * x + y * y || 1)); return hypot(px - ax - x * t, py - ay - y * t); };
// q: head pitch, neck base height and place, haunch height, how far beyond the edge the mouth is
function strain(q, w, r) {
  const [hp, ny, nz, py, b] = q, edge = r > 0.05, rim = max(0, w + 0.015), low = sstep(-0.03, -0.12, w), mx = 0.0215 * sin(hp) - 0.080 * cos(hp), hy = w + SIPGAP - hang(hp), hz = -max(r + 0.030, 0.235) - b - mx;
  const si = clamp((ny + 0.004 - py) / 0.227, -0.8, 0.8), co = sqrt(1 - si * si), L = hypot(hy - ny, hz - nz), shift = 0.025 - nz - 0.137 * co; let k = 0;
  for (const [s, h] of BREAST) { const z = nz + s * co, y = ny - s * si; if (!edge || z > -r) k += max(0.006 - y + h / co, 0) * 40; if (edge) k += max(h - 0.002 - hypot(-r - z, rim - y), 0) * 40 + (z < -r && y - h < w ? (w - y + h) * 20 : 0); }
  if (edge) for (let i = 1; i < 5; i++) { const t = i / 4, z = mix(nz, hz, t), y = mix(ny, hy, t); if (z > -r - 0.02) k += max(mix(0.048, 0.034, t) - y, 0) * 40; }                       // neck and head stay above the stone
  if (edge) k += max(0.050 - segD(-r, rim, nz, ny, hz, hy), 0) * 40 + max(0.036 - segD(-r, rim, hz, hy, hz + mx, w + 0.035), 0) * 40;
  if (edge) k += mix(2.5, 24, sstep(-0.20, -0.11, w)) * max(-nz - max(0.105, r - 0.042) + 0.014, 0);                                       // shoulders over the paws, or the elbows stick up
  k += 40 * (max(L - 0.150, 0) + max(0.080 - L, 0)) + 14 * max(L - 0.112, 0) ** 1.5 * 3 + 30 * max(-b, 0) + 40 * max(hz - nz, 0) + 40 * (max(abs(si) - 0.7, 0) + max(py - 0.226, 0) + max(0.140 - py, 0) + max(hp + 0.45, 0) + max(-1.45 - hp, 0));
  k += 40 * max(shift - 0.26, 0) + 5 * max((ny - hy) / L - mix(0.52, 0.92, low), 0) ** 2;                    // a neck that hangs straight down is only for water far below
  return k + (shift < 0 ? 90 : 9) * shift * shift + mix(120, 25, low) * (py - mix(0.222, 0.165, low)) ** 2 + 0.15 * (hp + mix(0.80, 1.05, low)) ** 2 + mix(0.5, 1.0, low) * si * si + 1.2 * b + 2 * max(ny - hy - 0.10, 0) ** 2;
}
const SIPSTEP = [0.10, 0.02, 0.03, 0.01, 0.02];
function sipPose(w, r, out) {
  let best = 1e9, q;
  const polish = p => {
    let c = p.slice(), low = strain(c, w, r);
    for (let f = 1.5; f > 0.04; f *= 0.6) for (let n = 0, any = true; any && n < 6; n++) { any = false; for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const o = c[i]; c[i] = o + s * f * SIPSTEP[i]; const k = strain(c, w, r); if (k < low) { low = k; any = true; break; } c[i] = o; } }
    if (low < best) { best = low; q = c; }
  };
  for (const ny of w < -0.12 ? [0.01, 0.06] : [0.10, 0.17]) for (const u of [0.115, max(r, 0.10) + 0.09, max(r, 0.10) + 0.04]) polish([w < -0.06 ? -1.3 : -0.85, ny, -u, w < -0.06 ? 0.17 : 0.215, 0.01]);
  const [hp, ny, nz, py, b] = q, mx = 0.0215 * sin(hp) - 0.080 * cos(hp); return Object.assign(out, { hp, ny, nz, hy: w + SIPGAP - hang(hp), hz: -max(r + 0.030, 0.235) - b - mx, pitch: Math.asin(clamp((ny + 0.004 - py) / 0.227, -0.8, 0.8)), cost: best, py });
}

export { PREY };                                                                            // what the cat has its eye on (hunt.js)

export class Cat {
  constructor({ shells = 20 } = {}) {
    this.group = new THREE.Group(); this.group.name = 'cat';
    const skin = buildSkin(), furry = [];
    for (let i = 0; i < skin.idx.length; i += 3) if (max(skin.fur[skin.idx[i] * 4 + 3], skin.fur[skin.idx[i + 1] * 4 + 3], skin.fur[skin.idx[i + 2] * 4 + 3]) > 0.0004) furry.push(skin.idx[i], skin.idx[i + 1], skin.idx[i + 2]);
    const base = skin.geometry(skin.idx), fur = new THREE.InstancedBufferGeometry(); fur.setIndex(furry); for (const k in base.attributes) fur.setAttribute(k, base.attributes[k]);
    this.uniforms = { uHair: { value: hairTexture() }, uShells: { value: shells }, uPupil: { value: 0.27 }, uSoak: { value: 0 }, uGone: { value: 0 } };
    this.materials = [coatMaterial(this.uniforms, false), coatMaterial(this.uniforms, true), eyeMaterial(this.uniforms)];

    this.bones = BONES.map(p => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.position.fromArray(p); return b; });
    const skeleton = this.skeleton = new THREE.Skeleton(this.bones, BONES.map(p => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])));
    const eyes = buildEyes(), I = new THREE.Matrix4();
    [this.skin, this.fur, this.eyes] = [base, fur, eyes].map((g, i) => {
      const m = new THREE.SkinnedMesh(g, this.materials[i]); m.bindMode = THREE.DetachedBindMode; m.bind(skeleton, I);
      m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0.05), 0.62); m.boundingBox = new THREE.Box3(new THREE.Vector3(-0.3, -0.1, -0.5), new THREE.Vector3(0.3, 0.65, 0.65));
      m.castShadow = i === 0; m.receiveShadow = true; this.group.add(m); return i ? m : grounded(m);
    });
    this.group.add(this.dark = new Contacts(7));
    this.setShells(shells);
    this.triangles = { skin: skin.idx.length / 3, eyes: eyes.index.count / 3, furPerShell: furry.length / 3 };

    // Limb table: 0 LF, 1 RF, 2 LH, 3 RH.
    this.legs = [0, 1, 2, 3].map(i => {
      const hind = i > 1, s = i & 1 ? 1 : -1, n = s < 0 ? 'L' : 'R', id = (hind ? ['fem', 'tib', 'mtar', 'htoe'] : ['hum', 'rad', 'mcar', 'ftoe']).map(k => ID[k + n]), P = id.map(k => new THREE.Vector3(...BONES[k]));
      const D = [0, 1, 2].map(k => P[k].clone().sub(P[k + 1])), side = new THREE.Vector3(1, 0, 0);     // each segment points from its lower joint up
      return { hind, s, id, scap: hind ? -1 : ID['scap' + n], len: D.map(d => d.length()), rest: D.map(d => limbQuat(new THREE.Quaternion(), d, side).invert()), lean: D[2].clone().normalize(),
        foot: P[3].clone().setY(0), from: V3(), home: P[3].clone().setY(0), sit: new THREE.Vector3(s * (hind ? 0.034 : 0.018), 0, hind ? -0.070 : -0.114), u: -1, u0: 0, tz: P[3].z, load: 1, pos: V3(), curl: 0, cy: 0, cu: -1, cf: 0, ca: 0, nrm: new THREE.Vector3(0, 1, 0) };
    });
    this.s = { speed: 0, turn: 0, air: 0, sit: 0, sitT: 0, yaw: 0, pitch: 0, meow: 0, slope: 0, vy: 0, squash: 0, squashV: 0, ears: 0, headY: 0, glanceY: 0, glanceP: 0, rise: 0, climb: 0, wade: 0 };
    this.D = { k: 0, on: 0, w: 0, r: 0, r0: 0, ok: true, hp: 0, ny: 0.2, nz: -0.1, hy: 0.2, hz: -0.2, pitch: 0, hf: 0, hh: 0, ef: 0, eh: 0, rest: 0, fwd: 0 }; this.sip = { m: '', p: 0, n: 0, t: 0, look: 0, runs: 0, ext: 0, jaw: 0, lk: 0, y: 0, lick: 0, gulp: 0, s: 77 }; this.wet = { left: 0, next: 0, t: -1, leg: 1, n: 0, k: 0 }; this.mouth = V3(); this.onLap ||= null; this.onShake ||= null;   // drinking and wet paws; mouth: the tip of the tongue in the world; onLap() at each lap, onShake(leg) when a wet paw is shaken
    this.steps = 0; this.lead = 0; this.touch = 9; this.first = 0; this.onLand ||= null;   // lead: the forepaw that comes down first (0 left, 1 right), the other one next time; touch: seconds since the ground was met; first: how much the eyes are where one sees from; onLand(leg, order, force)
    this.onStep ||= null; this.wash = { t: -1, next: 7, leg: 0 };   // steps counts paws set down; onStep(leg, speed) is called for each
    this.t = 0; this.phase = 0; this.still = true; this.seed = 1;
    this.blink = { next: 1.5, t: 1 }; this.ear = [{ next: 2, t: 1 }, { next: 3.3, t: 1 }]; this.glance = { next: 2.5, y: 0, p: 0 }; this.flick = { next: 1.2, t: 1, k: 1 };
    this.tail = Array.from({ length: TAIL_N }, () => ({ d: V3(), w: V3(), D: V3() })); this.tailBase = V3(); this.tailVel = V3(); this.tailAcc = V3(); this.tailFresh = true; this.mood = { up: 0, goal: 0, next: 9, h: 0, e: 0, th: 0, te: 0, t: 0 }; this.upright = 1; this.cph = 0; this.camp = 0;
    this.prev = new THREE.Matrix4(); this.rel = new THREE.Matrix4(); this.started = false;
    this.headQ = Q4(); this.tq = Q4(); this.jointA = V3(); this.jointB = V3(); this.jointC = V3(); this.side = V3(); this.pole = V3(); this.lean = V3(); this.up90 = Q4(); this.cq = Q4(); this.gq = Q4(); this.gi = Q4();
    this.update(0, {}); for (let i = 0; i < 30; i++) this.update(1 / 30, {});
  }

  // Where one looks out from. ears: a hand above the nape, just behind the ears; else the place of the eyes, drawn back over the shoulders so that the paws come into the picture as they reach forward. In the cat's own space.
  eye(out, ears) { const B = this.bones; if (ears) { const h = B[7].position; return out.set(h.x * 0.5, h.y + 0.092, h.z + 0.155); } const c = B[4].position; return out.set(c.x * 0.6, c.y + 0.012, c.z - 0.030); }
  paw(i, out) { return out.copy(this.legs[i].pos).applyMatrix4(this.group.matrixWorld); }
  // What one sees of oneself through the eyes: the forepaws. They reach farther ahead and higher than they would for somebody watching from outside; on the ground they keep to it.
  reach(k, moving, run, air) {
    for (let i = 0; i < 2; i++) { const l = this.legs[i], P = l.pos, w = l.u >= 0 ? sin(PI * l.u) : 0, f = clamp((0.02 - P.z) / 0.30), n = k * moving * (1 - air); l.curl *= 1 - 0.8 * k * run - 0.35 * k; P.z -= n * (0.085 * f + 0.035 * w); P.y += n * w * (0.026 + 0.010 * run); P.x += n * l.s * 0.010; if (air > 0) { P.z -= k * air * 0.075; P.y += k * air * 0.030; } }
  }
  // Fewer shells = cheaper fur; can be changed at any time (0 leaves the painted base coat).
  setShells(n) { this.fur.geometry.instanceCount = n; this.uniforms.uShells.value = max(n, 1); this.fur.visible = n > 0; }
  rand(a = 0, b = 1) { this.seed = (this.seed * 16807) % 2147483647; return a + (b - a) * this.seed / 2147483647; }
  // A one-shot event of the given length, repeated after a random pause of a..b seconds.
  tick(o, dt, length, a, b) { o.t += dt / length; o.next -= dt; if (o.next > 0) return false; o.next = this.rand(a, b); o.t = 0; return true; }

  // Child bone: parent orientation × q, hanging from the parent at its bind offset.
  link(id, parent, q) {
    const b = this.bones[id], p = this.bones[parent]; v1.set(BONES[id][0] - BONES[parent][0], BONES[id][1] - BONES[parent][1], BONES[id][2] - BONES[parent][2]);
    b.position.copy(v1.applyQuaternion(p.quaternion)).add(p.position); b.quaternion.copy(p.quaternion); if (q) b.quaternion.multiply(q); return b;
  }
  // Carries a bind-pose point with a bone.
  carry(out, id, x, y, z) { const b = this.bones[id], p = BONES[id]; return out.set(x - p[0], y - p[1], z - p[2]).applyQuaternion(b.quaternion).add(b.position); }

  // World motion since the last frame as seen from the cat: where a point fixed to the ground has moved to.
  trackGround(dt, speed) {
    const g = this.group; g.updateWorldMatrix(true, false); const rel = this.rel.copy(g.matrixWorld).invert().multiply(this.prev), e = rel.elements, d = hypot(e[12], e[14]), want = speed * dt;
    this.prev.copy(g.matrixWorld);
    if (this.started && d >= 0.25 * want && d < 3 * want + 0.12) return d;
    this.started = true; rel.makeTranslation(0, 0, want); return want;                                  // treadmill, teleport or first frame
  }

  update(dt, pose = {}) {
    dt = min(dt, 0.05); const s = this.s, legs = this.legs, B = this.bones, t = this.t += dt;
    const dist = this.trackGround(dt, pose.speed || 0), look = pose.look;
    s.speed = damp(s.speed, pose.speed || 0, 9, dt); s.turn = damp(s.turn, pose.turn || 0, 6, dt); s.meow = damp(s.meow, pose.meow || 0, 16, dt); s.slope = damp(s.slope, this.D.k > 0 ? 0 : pose.slope || 0, 8, dt);
    const airWas = s.air, eyes = this.first = damp(this.first, pose.eyes || 0, 7, dt), aloft = pose.aloft ?? pose.air > 0; if (aloft) { if (this.touch > 0) this.lead ^= 1; this.touch = 0; this.hit = min(this.hit || 0, pose.vy || 0); } else if (this.touch < 9) this.touch += dt; const met = this.touch;
    s.sink = damp(s.sink || 0, Math.max(pose.sink || 0, (pose.flinch || 0) * .85), pose.flinch ? 30 : pose.sink ? 22 : 16, dt); s.air = damp(s.air, pose.air || 0, pose.air > s.air ? 14 : 18, dt); s.vy = damp(s.vy, pose.air ? pose.vy || 0 : 0, 10, dt);
    // Out of a seat a cat gets up before it does anything else: pose.rise (or any wish to move) stands it up in a third of a second. upright says how far it has come.
    const climb = s.climb = clamp(s.climb + clamp((pose.climb || 0) - s.climb, -dt / 0.22, dt / 0.22)), up = pose.rise || pose.speed > 0.06 || pose.air > 0.05 || pose.climb > 0.05 || pose.busy || pose.drink > 0 ? 1 : 0, sitTo = up ? 0 : pose.sit || 0; s.rise = up && s.sitT > 0 ? 1 : damp(s.rise, 0, 8, dt);
    s.sitT = clamp(s.sitT + clamp(sitTo - s.sitT, -dt / (up ? 0.30 : 0.75), dt / 0.85)); s.sit = sstep(0.18, 1, s.sitT);
    const D = this.D; this.drinkClock(dt, pose, climb); const bk = sstep(0, 0.88, D.k), hk = sstep(0.10, 1, D.k); s.wade = damp(s.wade, pose.wade > 0.015 ? 1 : 0, 6, dt); if (s.wade < 1e-3) s.wade = 0;
    const v = s.speed, moving = sstep(0.03, 0.25, v) * (1 - sstep(0.02, 0.35, s.sitT)) * (1 - climb), trot = sstep(1.05, 1.30, v), run = sstep(2.6, 3.4, v), walk = moving * (1 - trot), air = s.air * (1 - climb) * (1 - sstep(0.12, 0.60, s.sitT)), sit = s.sit, idle = (1 - moving) * (1 - air) * (1 - climb);
    // A pigeon on the ground within six metres: eyes, ears and head turn to it; a cat on its feet sinks as it comes nearer, and the tip of the tail twitches.
    let py = 0, pp = 0, pd = 99; if (PREY.on) { v1.set(PREY.x, PREY.y, PREY.z).applyMatrix4(m2.copy(this.group.matrixWorld).invert()); v1.y -= 0.24; pd = v1.length(); py = Math.atan2(-v1.x, -v1.z); pp = Math.asin(clamp(v1.y / (pd || 1), -0.9, 0.9)); }
    s.hunt = damp(s.hunt || 0, pd < 6 && pd > 0.3 && abs(py) < 2.3 && climb < 0.05 && !(pose.air > 0) && s.speed < 1.5 && s.meow < 0.2 && !(s.wash > 0.1) && !D.k ? 1 : 0, 3.2, dt); if (s.hunt > 0.01 && pd < 9) { s.py = damp(s.py || 0, clamp(py, -1.3, 1.3), 9, dt); s.pp = damp(s.pp || 0, pp, 9, dt); }
    const low_ = s.hunt * (1 - s.sit) * (1 - sstep(1.0, 1.5, s.speed)); s.crouch = damp(s.crouch || 0, low_ * mix(0.35, 1, sstep(5.5, 2.2, pd)), 3, dt);
    // Landing: a spring takes the weight.
    if (airWas > 0.5 && s.air <= 0.5) s.squashV -= 0.38 + 0.13 * min(abs(this.hit || 0), 5); s.squashV += (-240 * s.squash - 20 * s.squashV) * dt; s.squash += s.squashV * dt;

    // ── gait clock, driven by distance ──
    const wa_ = s.wade * (1 - run), stride = mix(mix(0.25 + 0.21 * v, 0.36 + 0.13 * v, trot), 0.52 + 0.155 * v, run) * (1 + 0.14 * wa_), duty = mix(mix(0.66 - 0.06 * v, 0.44 - 0.02 * v, trot), 0.205, run) - 0.075 * wa_, reach = stride * duty * 0.5;
    if (moving < 0.02) this.still = true; else if (this.still) { this.still = false; this.phase = 0; }
    this.phase += dist / stride; const ph = this.phase * TAU;
    const lift = mix(mix(mix(0.026, 0.040, trot), 0.065, run), clamp((pose.wade || 0) + 0.022, 0.045, 0.085), wa_),     // in water every paw is lifted clear of it
       tan = Math.tan(s.slope); let busy = false; for (const l of legs) if (l.u >= 0) busy = true;
    const rot = this.rel.elements[8];                                                                    // yaw this frame, for steps while turning
    const spin = sstep(0.2, 1.5, abs(rot) / max(dt, 1e-3));
    for (let i = 0; i < 4; i++) {
      const l = legs[i], F = l.foot, narrow = mix(1, l.hind ? 0.82 : 0.60, moving), hx = l.home.x * narrow, hz = l.home.z + (l.hind ? mix(0, -0.026, moving) : mix(0, -0.020 + 0.014 * run, moving)) + s.slope * -0.03 + (l.hind ? D.eh : D.ef);
      if (l.u < 0) { F.applyMatrix4(this.rel); l.load = min(l.load + dt * 9, 1); } else { l.load = max(l.load - dt * 9, 0); }
      const off = mix(mix(WALK[i], TROT[i], trot), RUN[i], run), lp = frac(this.phase - off); let u = -1, tx = hx, tz = hz, h = l.hind && wa_ ? mix(lift, min(lift, 0.066), wa_) : lift;
      if (moving > 0.02 && air < 0.5) {
        const stance = lp < duty; tz = hz + reach * (stance ? 2 * lp / duty - 1 : -1); tx = hx - 0.1 * reach * rot / max(dt, 1e-3);
        if (!stance) { u = (lp - duty) / (1 - duty); if (l.u < 0) { l.from.copy(F); l.from.z -= dist; l.u0 = u; l.tz = tz; } l.u = min(max(l.u, 0) + dt / 0.07, max(l.u, clamp((u - l.u0) / (1 - l.u0)))); }
        else if (l.u >= 0) l.u += dt / 0.10;
        else if (F.z - tz > (l.hind ? 0.04 : 0.012) || F.z - tz < -0.04 || abs(F.x - tx) > 0.05) { l.from.copy(F); l.from.z -= dist; l.u = l.u0 = 0; l.tz = tz; }                                // left behind by a sudden start: catch up
      } else {
        const off2 = hypot(F.x - hx, F.z - hz);
        if (l.u >= 0) l.u += dt / (0.26 - 0.13 * spin); else if (off2 > 0.020 && (!busy || legs[3 - i].u >= 0 && legs[i ^ 1].u < 0) && sit < 0.02 && air < 0.1) { l.from.copy(F); l.u = l.u0 = 0; l.tz = tz; busy = true; }
        h = 0.018;
      }
      const slew = max(dist * 1.6, dt * 0.5); tz = l.tz += clamp(tz - l.tz, -slew, slew);
      if (l.u >= 1) { l.u = -1; F.set(tx, 0, tz); this.steps++; if (climb < 0.05 && sit < 0.02 && (moving > 0.1 && (pose.speed || 0) > 0.05 || spin > 0.3)) this.onStep?.(i, v); }     // a paw shifted at rest makes no sound
      if (l.u >= 0) {
        u = l.u; const e = u * u * (3 - 2 * u) + 0.10 * sin(PI * u) * u, k = (1 - u) ** 3; l.from.z = min(l.from.z + dist * k, max(l.from.z, hz + reach * 1.3 + 0.05));
        F.x = mix(l.from.x, tx, min(e, 1)); F.z = mix(l.from.z, tz, e); F.y = h * sin(PI * u ** 0.75); l.curl = sin(PI * min(u * 1.25, 1)) * (0.55 + 0.45 * run) + run * 0.4 * sin(PI * u);
      } else { F.y = 0; l.curl = damp(l.curl, 0, 25, dt); }
      if (l.u >= 0 && wa_) l.curl *= 1 + 0.35 * wa_;
      // Blend in the seat and the jump.
      const P = l.pos.copy(F), sw = l.hind ? (i === 2 ? sstep(0.24, 0.74, s.sitT) : sstep(0, 0.50, s.sitT)) : sit;     // the rump comes up first, then one hind paw after the other steps back
      l.sw = sw; if (sw > 0) { P.lerp(l.sit.set(l.s * (l.hind ? SEAT.fx : 0.018), 0, l.hind ? SEAT.fz : SEAT.pz), sw); P.y += (l.hind ? 0.020 + 0.012 * s.rise : 0.004) * sin(PI * sw); }
      // The jump. Coming down, one forepaw reaches for the ground before the other, and each leg lets go of the air in its turn: first paw, second paw, then the hind pair, one just after the other.
      const own = l.hind ? 2 + (i - 2 ^ this.lead) : (i ^ this.lead), late = [0, 0.055, 0.095, 0.135][own]; l.air = aloft ? s.air : min(l.air || 0, 1 - sstep(late, late + 0.075, met)); if (l.up_ && !aloft && met >= late + (own ? 0.05 : 0)) { l.up_ = false; this.onLand?.(i, own, this.hit || 0); if (own > 2) this.hit = 0; } if (aloft && s.air > 0.3) l.up_ = true;
      const fly = l.air * (1 - climb) * (1 - sstep(0.12, 0.60, s.sitT));
      if (fly > 0.002) {
        const up = sstep(-0.6, 1.2, s.vy), down = 1 - sstep(-2.2, -0.4, s.vy);
        if (l.hind) v1.set(l.home.x * 0.95, mix(0.075, 0.045, up) + (0.004 + 0.010 * down) * (own - 2.5), mix(0.060, 0.275, up)); else v1.set(l.home.x * 0.8, mix(-0.005, 0.118, up) + 0.006 * l.s + down * (own ? 0.040 : -0.004), mix(-0.215, -0.165, up) + down * (own ? 0.030 : -0.022));
        P.lerp(v1, sstep(0, 1, fly)); if (air > 0.5) { F.set(hx, 0, hz); l.u = -1; }
      }
      P.y += -P.z * tan * (1 - air);
    }
    if (eyes > 0.002) this.reach(eyes, moving, run, air);
    this.shakePaw(dt, pose, v, spin);
    if (climb > 0) this.climbLegs(dt, pose, climb); else { if (air < 0.5 || this.groundY === undefined) this.groundY = this.prev.elements[13]; this.cph = 0; this.camp = 0; for (const l of legs) { l.cu = -1; l.nrm.set(0, 1, 0); l.cy = NaN; } }
    this.cq.identity().slerp(this.up90.setFromAxisAngle(AX, PI / 2), climb);

    // ── washing: a sitting cat licks a forepaw and wipes it over its cheek ──
    const wa = this.wash; if (sit < 0.98 || up || s.meow > 0.1) { wa.t = -1; if (sit < 0.5) wa.next = this.rand(3, 7); } else if (wa.t < 0 && !pose.quiet && (wa.next -= dt) < 0) { wa.t = 0; wa.leg = this.rand() < 0.5 ? 0 : 1; }
    if (wa.t >= 0 && (wa.t += dt) > 9) { wa.t = -1; wa.next = this.rand(9, 22); } s.wash = damp(s.wash || 0, wa.t >= 0 && wa.t < 8.3 ? 1 : 0, up ? 20 : 6, dt); this.upright = 1 - max(sit, legs[2].sw || 0, legs[3].sw || 0, s.wash, bk); const wc = wa.t >= 0 ? wa.t % 2.7 : 0, wipe = sstep(1.35, 1.75, wc) * sstep(2.7, 2.3, wc), lick = (1 - wipe) * s.wash; s.wipe = wipe * s.wash;
    if (s.wash > 0.002) { const l = legs[wa.leg]; v1.set(l.s * mix(0.006, 0.034, wipe), mix(-0.052 + 0.007 * sin(t * 13), 0.008 + 0.030 * sin((wc - 1.35) * 4.6), wipe), mix(-0.066, -0.052, wipe)).applyQuaternion(this.headQ).add(B[7].position); l.pos.lerp(v1, s.wash); l.curl = 0.9 * s.wash; }
    // ── trunk ──
    const g = this.phase, c2 = cos((g * 2 - 0.12) * TAU), gal = run * (1 - air), breath = sin(t * mix(2.2, 9, moving)), gait = walk + 0.55 * trot * (1 - run), sway = sin(ph) * gait;
    const bob = walk * 0.0035 * c2 + trot * (1 - run) * -0.008 * cos((g * 2 - duty) * TAU) + gal * 0.020 * sin((g - 0.60) * TAU);
    const flex = gal * (0.40 * cos((g - 0.92) * TAU) - 0.02) + air * mix(0.16, -0.30, sstep(-0.6, 1.2, s.vy)) + walk * 0.02 * c2 + s.squash * -6 + sit * SEAT.flex + climb * (0.12 + this.camp * 0.30 * sin((this.cph - 0.16) * TAU));
    const dip = met < 0.34 ? sin(PI * met / 0.34) * clamp(abs(this.hit2 = met < dt * 1.5 ? this.hit || 0 : this.hit2 || 0) / 5, 0.25, 1) * (1 - s.sitT) : 0, sk = s.sink * (1 - s.sitT), gauge = sk * (pose.gauge || 0) * sin(t * TAU * 3.1);     // dip: the chest goes down over the forepaws while the rump is still on its way; gauge: the weight goes from one hind foot to the other while it measures
    const pitch = s.slope * 0.92 * (1 - air) + 0.13 * sk - 0.20 * dip + gal * 0.13 * sin((g - 0.47) * TAU) + air * clamp(s.vy * 0.16, -0.24, 0.50) + sit * SEAT.pitch * (1 - climb) + climb * (PI / 2 - 0.05), roll = s.turn * 0.046 * moving * min(v, 3);
    const root = B[0]; root.position.set(sway * 0.007 + idle * 0.0025 * sin(t * 0.43) + 0.010 * gauge, BONES[0][1] + bob + s.squash - 0.004 * walk - 0.006 * walk * v - 0.010 * trot - 0.018 * gal - SEAT.y * sit - 0.050 * s.crouch * (1 - sk) - 0.066 * sk - 0.010 * dip, BONES[0][2] - sit * SEAT.z + 0.022 * s.rise * sin(PI * s.sitT) * -1 + 0.020 * sk);
    if (s.rise) root.position.y += 0.012 * s.rise * sin(PI * clamp(s.sitT * 1.4));      // the push
    if (climb) root.position.lerp(v1.set(sway * 0, 0.205 + this.camp * 0.020 * sin((this.cph - 0.30) * TAU) + 0.002 * breath, 0.101 - 0.006 * this.camp * sin((this.cph - 0.05) * TAU)), sstep(0, 1, climb));
    root.position.z += D.fwd; if (this.wet.k) root.position.x -= legs[this.wet.leg].s * 0.008 * this.wet.k;
    // drinking: the forequarters sink between the shoulder blades, the haunches stay up unless the water is lower than the feet
    const raise = clamp(0.222 - D.ny, 0, 0.022) * this.sip.lk * hk; if (bk) { v1.set(0.0015 * sin(t * 0.9), D.ny + raise + 0.004 - 0.137 * sin(D.pitch), D.nz + 0.137 * cos(D.pitch)); root.position.lerp(v1, bk); }
    euler(root.quaternion, mix(pitch, D.pitch + raise * 3, bk), 0.0, roll + sway * 0.02 + 0.05 * gauge);
    const bend = s.turn * 0.20, wag = sin(ph + 0.6) * gait * 0.085;
    this.link(1, 0, euler(q1, flex * 0.45, -bend * 0.8 + wag, sin(ph) * gait * 0.035)); this.link(2, 1, euler(q1, flex * 0.60 + sit * SEAT.tuck, -bend * 0.8 + wag, sin(ph) * gait * 0.065));
    this.link(3, 0, euler(q1, -flex * 0.40 + sit * SEAT.t1, bend + wag * 0.75, -sin(ph + 0.3) * gait * 0.03)); this.link(4, 3, euler(q1, -flex * 0.45 + sit * SEAT.t2, bend + wag * 0.75, -sin(ph + 0.5) * gait * 0.05));
    B[4].scale.setScalar(1 + 0.010 * breath); B[1].scale.set(1 + SEAT.wide * sit, 1 + 0.10 * sit, 1); B[2].scale.set(1 + 1.3 * SEAT.wide * sit, 1 + 0.04 * sit, 1); B[3].scale.set(1 + 0.018 * breath, 1 + 0.012 * breath, 1); B[0].scale.set(1 + 0.016 * breath, 1 + 0.010 * breath, 1);

    // ── legs ──
    for (let i = 0; i < 4; i++) {
      const l = legs[i], hip = this.jointA, wrist = this.jointB, knee = this.jointC, side = this.side, girdle = B[l.hind ? 2 : 4], big = l.hind ? 1 : 1 + 0.30 * eyes, l1 = l.len[0] * big, l2 = l.len[1] * big, l3 = l.len[2] * big, P = l.pos, ids = l.id;
      side.set(1, 0, 0).applyQuaternion(girdle.quaternion); this.gi.copy(this.cq).invert(); if (l.hind && sit > 0) side.applyAxisAngle(AY, -l.s * 0.06 * sit);
      if (l.hind) this.carry(hip, 2, ...BONES[ids[0]]);
      else { // the blade rocks on the ribs and rides up when it carries weight
        this.carry(hip, 4, ...BONES[l.scap]); v2.subVectors(hip, P).applyQuaternion(this.gi); const fwd = v2.z - 0.018; q1.setFromAxisAngle(AX, clamp(fwd * 2.7, -0.42, 0.60) * (1 - 0.7 * sit));
        const sc = this.link(l.scap, 4, q1); v1.set(0, ((l.load - 0.70) * 0.017 * (1 - run) + (l.load - 0.75) * 0.011 * run) * moving, -clamp(fwd, -0.1, 0.1) * 0.06).applyQuaternion(girdle.quaternion); sc.position.add(v1); sc.position.y += 0.013 * bk * sstep(0.21, 0.13, D.ny) - 0.009 * sit; this.carry(hip, l.scap, ...BONES[ids[0]]); if (eyes > 0.002) { this.eye(v1); v1.x += l.s * 0.040; v1.y -= 0.104; v1.z += 0.004; hip.lerp(v1, eyes); }     // seen from inside, the legs hang from just under the eye, a third longer than life: otherwise nothing but shoulders would be in the picture
      }
      const ball = v3.copy(P).addScaledVector(l.nrm, 0.0100);
      // The cannon leans with the leg and folds back in the swing.
      const lean = this.lean.subVectors(hip, ball), full = lean.length(); lean.normalize(); const need = sstep(0.80, 1.02, (full - l3 * 0.6) / (l1 + l2)); lean.lerp(v1.copy(l.lean).applyQuaternion(this.cq), (l.hind ? 0.72 : 0.62) * (1 - need));
      if (sit > 0 && l.hind) { v1.set(l.s * 0.05, 0.02, 1); lean.lerp(v1.normalize(), l.sw); }
      if (bk && l.hind) { v1.set(l.s * 0.04, 0.55, 1); lean.lerp(v1.normalize(), bk * 0.55 * sstep(0.212, 0.165, D.py) * (1 - need)); }      // crouching, the heel comes down
      if (bk && !l.hind) { v1.set(l.s * 0.05, 1, -0.14); lean.lerp(v1.normalize(), bk * 0.9 * sstep(0.13, 0.10, D.ny)); }                                                     // and the wrist stands over the paw, so that the elbow stays down
      if (climb && l.hind) { v1.set(-l.s * 0.42, -0.78, 0.50); lean.lerp(v1.normalize(), climb * 0.85 * (1 - need)); }      // on a shaft the heel hangs down along the stone
      lean.normalize().applyAxisAngle(side, -l.curl * (l.hind ? 0.35 : 0.95) * (1 - air) + air * (l.hind ? 0.5 * sstep(0, 1, s.vy) : -0.75 * sstep(-0.2, 1, s.vy)));
      wrist.copy(ball).addScaledVector(lean, l3);
      this.pole.set(l.s * (l.hind ? 0.10 : 0.05), l.hind ? 0.1 : -0.1, l.hind ? -1 : 1).applyQuaternion(girdle.quaternion); if (l.hind && climb) this.pole.lerp(v1.set(l.s * 0.80, 0.10, -0.80).applyQuaternion(girdle.quaternion), climb); if (l.hind && sit > 0) this.pole.lerp(v1.set(l.s * SEAT.out, 1, -0.45), sit); if (!l.hind) this.pole.add(v1.set(climb * l.s * 1.0, climb * 0.25, 0.5).applyQuaternion(this.cq)); if (!l.hind && eyes > 0.002) this.pole.lerp(v1.set(l.s * 0.35, -0.9, 0.9), eyes); if (!l.hind && bk) { const q = bk * sstep(0.20, 0.10, D.ny); this.pole.x += l.s * 0.09 * q; this.pole.y += 1.1 * bk * sstep(0.075, 0.035, D.ny); } if (i === wa.leg && s.wash > 0.002) this.pole.lerp(v1.set(l.s * 0.75, -1, 0.35), s.wash);
      v6.copy(ball); twoBone(knee, hip, wrist, l1, l2, this.pole); ball.copy(wrist).addScaledVector(lean, -l3);
      if (climb && l.hind) { v1.subVectors(wrist, knee).cross(v2.subVectors(knee, hip)); if (v1.lengthSq() > 1e-9) side.lerp(v1.normalize(), climb).normalize(); }                     // knees out: the hinge turns with the thigh
      const b0 = B[ids[0]], b1 = B[ids[1]], b2 = B[ids[2]], b3 = B[ids[3]], toe = this.pole; if (!l.hind) for (const id of ids) B[id].scale.setScalar(big);
      if (l.hind) { b0.scale.set(1 + SEAT.hx * sit, 1 + SEAT.hy * sit, 1 + SEAT.hz * sit); b1.scale.set(1 + 0.20 * sit, 1, 1 + SEAT.sz * sit); }
      b0.position.copy(hip); limbQuat(b0.quaternion, v1.subVectors(hip, knee), side).multiply(l.rest[0]);
      b1.position.copy(knee); limbQuat(b1.quaternion, v1.subVectors(knee, wrist), side).multiply(l.rest[1]);
      b2.position.copy(wrist); limbQuat(b2.quaternion, lean, side).multiply(l.rest[2]);
      b3.position.copy(ball); toe.set(0, 0, 0); q1.setFromAxisAngle(AX, s.slope * (1 - air) - l.curl * (l.hind ? 0.9 + 0.3 * run : 0.9 - 0.6 * run) - air * 0.6); q2.setFromAxisAngle(AY, s.turn * 0.15 - (l.hind ? sit * l.s * 0.22 : 0)); b3.quaternion.copy(q2).multiply(q1); if (climb) { q2.setFromUnitVectors(AY, l.nrm); b3.quaternion.slerp(q2.multiply(q1.setFromAxisAngle(AX, -0.5 * sin(PI * clamp(l.cu)) * (l.cu > 0 ? 1 : 0))), sstep(0, 1, climb)); }
    }

    // ── neck and head ──
    this.idleLife(dt, idle, look);
    const ws = legs[wa.leg].s, hunt = s.hunt * 0.92, hy = mix(mix(clamp((look ? look.yaw || 0 : 0) + s.glanceY, -1.25, 1.25), s.py || 0, hunt), -ws * (0.30 - 0.18 * wipe), s.wash), hpit = mix(mix(clamp((look ? look.pitch || 0 : 0) + s.glanceP, -0.8, 0.7), s.pp || 0, hunt), -0.42 - 0.16 * wipe + 0.07 * lick * sin(t * 13 + 1), s.wash);
    s.yaw = damp(s.yaw, hy + s.turn * 0.30, 7, dt); s.pitch = damp(s.pitch, hpit + s.slope * 0.35 + s.meow * 0.16 + climb * (pose.climbSpeed < -0.02 ? 0.15 : 0.82), 7, dt); if (climb && pose.climbSpeed < -0.02) s.yaw = damp(s.yaw, 0.85, 5, dt);
    const sp = this.sip, Q = euler(this.headQ, mix(s.pitch + air * clamp(s.vy * 0.06, -0.2, 0.25), mix(D.hp + sp.gulp * 0.10, -0.06, sp.lk), hk), mix(s.yaw, sp.y * sp.lk, hk), (-s.yaw * 0.10 + s.glanceY * 0.12 + ws * s.wipe * 0.28) * (1 - hk)), low = -0.10 * walk - 0.14 * trot - 0.20 * run + s.pitch * 0.25 - 0.42 * climb - 0.38 * s.crouch;
    q1.setFromAxisAngle(AX, low + SEAT.n1 * sit); this.link(5, 4, null).quaternion.slerp(Q, 0.40).multiply(q1);
    q1.setFromAxisAngle(AX, low * 0.7 + SEAT.n2 * sit); this.link(6, 5, null).quaternion.copy(B[4].quaternion).slerp(Q, 0.72).multiply(q1);
    const head = this.link(7, 6, null); head.quaternion.copy(Q);
    // A cat carries its neck folded into the shoulders: only the gallop, the leap and the wash stretch it.
    const tuck = (1 - climb) * (1 - air) * (1 - run) * (1 - 0.6 * s.wash) * (1.60 * walk + 1.35 * trot + 1.45 * idle * (1 - sit) + SEAT.tuck2 * sit); v1.set(0, -0.017, 0.017).multiplyScalar(tuck).applyQuaternion(q2.copy(B[4].quaternion).slerp(root.quaternion, 0.5)); head.position.add(v1); B[6].position.addScaledVector(v1, 0.62); B[5].position.addScaledVector(v1, 0.22);
    // The neck soaks up most of the body's bounce.
    s.headY = this.t < 0.2 || air > 0.1 ? head.position.y : damp(s.headY, head.position.y, 5, dt); const hold = clamp(s.headY - head.position.y, -0.012, 0.012) * 0.8 * (1 - climb); head.position.y += hold; B[6].position.y += hold * 0.6; B[5].position.y += hold * 0.2;
    if (hk) this.reachDown(hk, bk);

    // ── face ──
    q1.setFromAxisAngle(AX, -0.50 * s.meow - 0.16 * lick * (0.6 + 0.4 * sin(t * 13)) - sp.jaw * hk); this.link(8, 7, q1); this.moveTongue(hk);
    const bt = this.blink.t, shut = max(bt < 1 ? sstep(0, 0.4, bt) * sstep(1, 0.55, bt) : 0, 0.35 * s.meow, 0.75 * s.wash, 0.52 * hk * (1 - sp.lk)); s.ears = damp(s.ears, 0.55 * run + 0.35 * s.meow + 0.5 * air - 0.22 * s.hunt + 0.42 * hk * (1 - 0.8 * sp.lk), 8, dt);
    for (let k = 0; k < 2; k++) {
      const sd = k ? 1 : -1, F = k ? this.efR || (this.efR = eyeFrame(1)) : this.efL || (this.efL = eyeFrame(-1)), o = ID[k ? 'earR' : 'earL'], tw = this.ear[k].t < 1 ? sin(this.ear[k].t * PI * 3) * (1 - this.ear[k].t) : 0;
      this.link(o, 7, euler(q1, 0.30 * s.ears + tw * 0.12, -sd * (s.ears * 0.75 + tw * 0.40), -sd * s.ears * 0.22));
      v1.fromArray(F.out).multiplyScalar(sd); q1.setFromAxisAngle(v1, -shut * 0.95 - 0.16); this.link(o + 1, 7, q1); v1.fromArray(F.out).multiplyScalar(sd); q1.setFromAxisAngle(v1, shut * 0.28 + 0.04); this.link(o + 2, 7, q1);
      euler(q1, clamp((hpit - s.pitch) * 0.4, -0.12, 0.12), clamp((hy - s.yaw) * 0.5, -0.16, 0.16), 0); const eb = this.link(o + 3, 7, q1); eb.scale.setScalar(1 - 0.10 * shut);
    }
    this.solveTail(dt, sit, air, walk, trot * (1 - run), run, idle, climb, pose, tan);
    for (const b of B) b.matrixWorld.compose(b.position, b.quaternion, b.scale);
    // soft dark spots where the paws press on the ground, and a faint one under a body that sits on it
    this.dark.set(6, 0, .001, .01, .125, .27, .42 * (1 - air) * (1 - climb));   // what the body keeps from the sky
    for (let i = 0; i < 4; i++) { const p = B[legs[i].id[3]].position, y = -p.z * tan, h = max(p.y - 0.010 - y, 0); this.dark.set(i, p.x, y, p.z - 0.006, 0.042 + h * 0.3, 0.052 + h * 0.3, 0.80 * exp(-h / 0.018) * (1 - air) * (1 - climb)); }
    this.dark.set(4, 0, -B[2].position.z * tan, mix(0.02, B[2].position.z - 0.01, sit), mix(0.10, 0.085, sit), mix(0.19, 0.10, sit), (DARK + 0.40 * sit) * (1 - air) * (1 - climb));
    if (HERE.city === 'marrakech') { v1.copy(lamp.from).applyQuaternion(q1.copy(this.group.quaternion).invert()); const a = Math.atan2(v1.x, v1.z), l = Math.hypot(v1.x, v1.z), e = min(0.8, lamp.rgb.x * 4) * (1 - air) * (1 - climb) * min(1, l * 2); this.dark.set(5, -Math.sin(a) * 0.17, -B[2].position.z * tan, -Math.cos(a) * 0.17, 0.11, 0.30, e, a); } else this.dark.set(5, 0, 0, 0, 0, 0, 0);   // by lamplight a shadow falls away from the lamp
    this.dark.done();
  }

  // When the cat drinks, where its feet go for it, and what the head does meanwhile: runs of eight to fourteen laps, a short stop to swallow, now and then a look round with a lick of the lips.
  drinkClock(dt, pose, climb) {
    const D = this.D, s = this.s, p = this.sip, legs = this.legs, on = pose.drink > 0 && s.sitT < 0.02 && !(pose.speed > 0.06) && !(pose.air > 0.05) && !(pose.rise && s.sitT <= 0) && climb < 0.02 && s.speed < 0.12 && s.air < 0.05;
    const rnd = (a, b) => { p.s = (p.s * 16807) % 2147483647; return a + (b - a) * p.s / 2147483647; };
    if (!on && !D.k && !D.hf && !D.hh && !D.ef && !D.eh && !D.fwd) return;
    if (on) { // an edge right under its breast (back): the forepaws step back from it
      const w = clamp(pose.water || 0, -0.32, 0.14), r0 = clamp(pose.reach || 0, 0, 0.45), r = r0 > 0 || w < -0.02 ? max(r0, 0.105) : 0, back = r0 > 0 ? r - r0 : 0; if (!D.on || abs(w - D.w) > 0.008 || abs(r0 - D.r0) > 0.012) {
        D.w = w; D.r0 = r0; D.r = r - back; const o = D.goal ||= {}; let q = w; sipPose(q, r, o); D.ok = o.cost < 2.5; while (o.cost >= 2.5 && q < 0.1) sipPose(q += 0.03, r, o);                 // out of reach: as near as it can, and it only looks
        D.lim = q; const co = cos(o.pitch), low = sstep(0.212, 0.165, o.py), lip = r > 0.05 ? min(0.052 - r, -0.055) : -9; D.hf = max(o.nz + 0.030 - 0.018 * low, lip) - legs[0].home.z; D.hh = o.nz + 0.227 * co + 0.034 - 0.028 * low + 0.10 * sstep(0.40, 0.75, -o.pitch) - legs[2].home.z; if (D.hf > 0.004 && r > 0.05) D.hf = max(D.hf, 0.03); else if (abs(D.hf) < 0.03) D.hf = 0; if (abs(D.hh) < 0.03) D.hh = 0; D.hf += back; D.hh += back * 0.35; o.nz += back; o.hz += back;
        if (!D.k) Object.assign(D, o);
      }
      if (!D.on) { p.m = 'lap'; p.p = 0; p.t = 0; p.n = floor(rnd(8, 15)); p.runs = 0; } const o = D.goal; for (const k of ['hp', 'ny', 'nz', 'hy', 'hz', 'pitch', 'py']) D[k] = damp(D[k], o[k], 7, dt); D.rest = 0;
    } else { // the feet stay where they stepped; walking off carries the body back over them, standing it steps back after a while
      if ((pose.speed || 0) > 0.03) { const d = 0.25 * dt; D.hf = D.ef -= clamp(D.ef, -d, d); D.hh = D.eh -= clamp(D.eh, -d, d); } else if ((D.rest += dt) > 0.9 && !D.k) D.hf = D.hh = 0; if (pose.air > 0.3) D.hf = D.hh = D.ef = D.eh = 0;
    }
    D.on = on; const walks = !on && (pose.speed || 0) > 0.03; let f = 0, down = true; for (const l of legs) { f += (l.foot.z - l.home.z) / 4; if (l.u >= 0 || abs(l.foot.z - l.home.z - (l.hind ? D.eh : D.ef)) > 0.03) down = false; }
    if (down && !walks) for (const [e, h] of [['ef', 'hf'], ['eh', 'hh']]) { const d = D[h] - D[e]; if (d) { D[e] += abs(d) > 0.16 ? d / 2 : d; down = false; } }                      // far is two steps
    if (walks || down) f = (D.ef + D.eh) / 2;
    D.fwd = abs(D.fwd - f) < 1e-4 ? f : damp(D.fwd, f, walks ? 6 : 11, dt); if (on && !D.k && !(down && abs(D.fwd - f) < 0.02)) return;                                       // first it steps up to the edge, then it goes down
    D.k = clamp(D.k + (on ? dt / 0.95 : -dt / 0.28));
    let ext = 0, jaw = 0, look = 0, lick = 0, gulp = 0;
    if (on && D.k >= 1) {
      p.t += dt; if (p.m === 'lap' && !D.ok) { p.m = 'look'; p.t = 0; p.look = rnd(1.4, 2.4); p.y = rnd(-0.6, 0.6); }
      if (p.m === 'lap') { const a = p.p; p.p += dt * 3.5; const q = p.p; if (a < 0.42 && q >= 0.42) this.onLap?.(); ext = sstep(0.02, 0.40, q) * sstep(0.88, 0.50, q); jaw = 0.07 + 0.19 * sstep(0, 0.25, q) * sstep(1, 0.70, q); if (q >= 1) { p.p = q - 1; if (--p.n <= 0) { p.m = 'gulp'; p.t = 0; p.look = rnd(0.45, 0.85); p.runs++; } } }
      else if (p.m === 'gulp') { gulp = sin(PI * clamp(p.t / p.look)); if (p.t > p.look) { p.t = 0; if (rnd(0, 1) < 0.22 || p.runs > 2) { p.m = 'look'; p.look = rnd(1.3, 2.3); p.y = rnd(0.25, 0.75) * (rnd(0, 1) < 0.5 ? -1 : 1); p.runs = 0; } else { p.m = 'lap'; p.p = 0; p.n = floor(rnd(8, 15)); } } }
      else { look = p.t < p.look ? 1 : 0; const q = (p.t - p.look * 0.45) / 0.55; if (q > 0 && q < 1 && D.ok) { lick = q; jaw = 0.13 * sin(PI * q); } if (p.t > p.look + 0.55) { p.m = 'lap'; p.t = p.p = 0; p.n = floor(rnd(8, 15)); } }
    }
    p.ext = on ? ext : damp(p.ext, 0, 30, dt); p.jaw = damp(p.jaw, jaw, 40, dt); p.lick = lick; p.gulp = damp(p.gulp, gulp, 12, dt); p.lk = damp(p.lk, look, look ? 5 : 6.5, dt); if (!D.k) p.lk = p.jaw = p.gulp = p.ext = 0;
  }
  // Neck and head brought to the water, never under it.
  reachDown(hk, bk) {
    const D = this.D, p = this.sip, B = this.bones, N = B[5].position, H = B[7], up = p.lk, T = v1.set(0, D.hy + 0.105 * up + 0.010 * p.gulp, D.hz + 0.030 * up); T.x = -0.030 * p.y * up;
    v2.subVectors(T, N); const beta = Math.atan2(v2.y, -v2.z) - 0.67; H.position.lerp(T, hk);
    const lim = D.lim + 0.010, over = H.position.z < -D.r || D.r0 < 0.01; if (over) { let d = 0; for (const [y, z] of FACE) { v3.set(0, y - (y < -0.02 && z < -0.05 ? p.jaw * hk * 0.045 : 0), z).applyQuaternion(H.quaternion); d = min(d, v3.y); } H.position.y = max(H.position.y, lim - d); }
    q1.setFromAxisAngle(AX, beta); B[6].quaternion.slerp(q1, hk * 0.85); q2.copy(B[4].quaternion).slerp(q1, 0.55); B[5].quaternion.slerp(q2, hk);
    v2.subVectors(H.position, N); v3.copy(N).addScaledVector(v2, 0.47); v3.y += 0.006; B[6].position.lerp(v3, hk);
  }
  // The tongue lies in the lower jaw. Lapping, it slides out over the lip, reaches down and curls its tip back under, so that the upper side of the tip meets the water; licking, it sweeps up over the lips.
  moveTongue(hk) {
    const p = this.sip, D = this.D, i = ID.tongue0, J = this.link(i, 8, null), M = this.link(i + 1, i, null), T = this.link(i + 2, i + 1, null), e = p.ext * hk, l = p.lick > 0 ? sin(PI * p.lick) * hk : 0;
    for (const b of [J, M, T]) b.scale.setScalar(1);
    if (e > 1e-3) {
      const o = sstep(0, 0.35, e), q = J.quaternion; v1.set(0, 0.0052 * o, -0.013 * e).applyQuaternion(q); J.position.add(v1); M.position.add(v1); T.position.add(v1); v1.set(0, 0.0012, -0.012 * e).applyQuaternion(q); M.position.add(v1); T.position.add(v1);
      q1.setFromAxisAngle(AX, -1.25); M.quaternion.slerp(q1, sstep(0.25, 0.9, e) * 0.9); q1.setFromAxisAngle(AX, -2.25); T.quaternion.slerp(q1, sstep(0.35, 1, e));
      v2.set(0, 0, -0.0125).applyQuaternion(M.quaternion).add(M.position); v2.y = mix(v2.y, D.lim + 0.0045, sstep(0.45, 1, e)); T.position.lerp(v2, sstep(0.1, 0.5, e)); for (const b of [J, M, T]) b.scale.x = 1 + 0.35 * o;
    } else if (l > 1e-3) {
      const q = J.quaternion, side = 0.013 * Math.cos(PI * p.lick); v1.set(side * 0.4 * l, 0.0054 * sstep(0, 0.3, l), -0.017 * l).applyQuaternion(q); J.position.add(v1); M.position.add(v1); T.position.add(v1); v1.set(side * 0.6 * l, 0.001 * l, -0.012 * l).applyQuaternion(q); M.position.add(v1); T.position.add(v1);
      q1.setFromAxisAngle(AX, 0.75 * l); M.quaternion.multiply(q1); v1.set(side * 0.3, 0, -0.0110).applyQuaternion(M.quaternion).add(M.position); T.position.lerp(v1, l); q1.setFromAxisAngle(AX, 1.7 * l); T.quaternion.copy(q).multiply(q1); for (const b of [J, M, T]) b.scale.x = 1 + 0.35 * l;
    }
    this.mouth.set(0, -0.001, -0.0095).applyQuaternion(T.quaternion).add(T.position).applyMatrix4(this.group.matrixWorld);
  }
  // Out of the water a standing cat shakes one paw after another for a few seconds; the least movement ends it.
  shakePaw(dt, pose, v, spin) {
    const W = this.wet, s = this.s, K = this.uniforms.uSoak; K.value = pose.wade > 0.02 ? damp(K.value, pose.wade + 0.022, 5, dt) : damp(K.value, 0, 0.09, dt); if (pose.wade > 0.02) { W.left = 7; W.next = 0.7; W.n = 0; } if (!W.left && !W.k) return;
    const calm = !(pose.wade > 0.005) && v < 0.05 && !(pose.speed > 0.02) && !pose.rise && !s.sitT && !this.D.k && spin < 0.1 && s.air < 0.05 && !s.climb; if (!(pose.wade > 0.02)) W.left = max(W.left - dt, 0);
    if (!calm) { W.t = -1; W.next = max(W.next, 0.5); } else if (W.t >= 0) { if ((W.t += dt) > 0.85) { W.t = -1; W.next = 0.7 + 0.35 * (W.n * 7 % 4); } } else if (W.left && (W.next -= dt) < 0 && this.legs.every(l => l.u < 0)) { W.t = 0; W.leg = [1, 0, 3, 2][W.n++ % 4]; this.onShake?.(W.leg); }
    W.k = damp(W.k, W.t >= 0 ? sstep(0, 0.16, W.t) * sstep(0.85, 0.66, W.t) : 0, W.t >= 0 ? 30 : 22, dt); if (W.k < 1e-3 && W.t < 0) W.k = 0; if (!W.k) return;
    const l = this.legs[W.leg], f = sin(max(W.t, 0) * TAU * 9) * sstep(0.12, 0.22, W.t) * sstep(0.74, 0.62, W.t); v1.set(l.home.x * 1.15 + 0.007 * f, (l.hind ? 0.074 : 0.052) + 0.005 * f, l.hind ? l.foot.z + 0.058 : l.foot.z - 0.050); l.pos.lerp(v1, W.k); l.curl += W.k * (0.45 + 0.55 * f);
  }

  // Blinks, ear and tail-tip flicks, slow glances.
  idleLife(dt, idle, look) {
    const s = this.s; this.tick(this.blink, dt, 0.24, 1.6, 6); this.tick(this.ear[0], dt, 0.35, 1.5, 7); this.tick(this.ear[1], dt, 0.35, 1.5, 7); if (s.hunt > 0.4) this.flick.next = min(this.flick.next, 0.35 + 0.9 * abs(sin(this.t * 1.7))); if (this.tick(this.flick, dt, s.hunt > 0.4 ? 0.55 : 0.9, 1.5, 5)) this.flick.k = this.rand() < 0.5 ? -1 : 1;
    const G = this.glance; G.next -= dt; if (G.next <= 0) { G.next = this.rand(1.8, 5); G.y = this.rand() < 0.35 ? 0 : this.rand(-0.7, 0.7); G.p = this.rand(-0.18, 0.16); }
    const free = idle * (look && (abs(look.yaw || 0) + abs(look.pitch || 0) > 0.02) ? 0.12 : 1); s.glanceY = damp(s.glanceY, G.y * free, 3.2, dt); s.glanceP = damp(s.glanceP, G.p * free, 3.2, dt);
  }

  // Paws on a round shaft in front of the cat (surface at the origin, axis pose.radius ahead). They hold their place on the stone while the body goes by, and let go one pair after the other.
  climbLegs(dt, pose, climb) {
    const sp = pose.climbSpeed || 0, r = clamp(pose.radius || 0.6, 0.2, 9), sg = sp < 0 ? -1 : 1, go = abs(sp) > 0.015, k = sstep(0, 1, climb); this.cph += abs(sp) * dt / BOUND; this.camp = damp(this.camp, go ? 1 : 0, go ? 7 : 5, dt) * (climb > 0.5 ? 1 : climb * 2);
    this.legs.forEach((l, i) => {
      const home = l.hind ? 0.060 : mix(0.368, 0.392, this.camp), wide = (l.hind ? 0.116 : mix(0.112, 0.092, clamp((r - 0.4) / 0.3))) * l.s, S = BOUND * HOLD, lp = frac(sg > 0 ? this.cph - CLIMB[i] + HOLD * 0.5 : this.cph + CLIMB[i] + HOLD * 0.5); if (l.cy !== l.cy) l.cy = home + (l.s > 0 ? 0.018 : -0.014);
      l.cy -= sp * dt; if (l.cu < 0 && climb > 0.9 && go && (lp > HOLD || abs(l.cy - home) > S * 0.62)) { l.cu = 0; l.cf = l.cy; } if (l.cu >= 0) { l.cf -= sp * dt; l.cu += dt / clamp(BOUND * (1 - HOLD) / max(abs(sp), 0.2), 0.10, 0.24); l.cy = mix(l.cf, home + (go ? sg * S * 0.5 : 0), sstep(0, 1, l.cu)); if (l.cu >= 1) { l.cu = -1; this.steps++; if (go) this.onStep?.(i, 0.6); } }
      const a = Math.asin(clamp(wide / r, -0.9, 0.9)), h = l.cu >= 0 ? 0.030 * sin(PI * l.cu) : 0; l.nrm.set(sin(a), 0, cos(a)); v1.set(sin(a) * (r + h), l.cy, cos(a) * (r + h) - r + (pose.stone ? pose.stone(l.cy) : 0)); l.pos.lerp(v1, k); l.nrm.lerp(AY, 1 - k).normalize(); l.load = 1; l.curl *= 1 - k;
    });
  }

  // The tail is a chain with weight. Each segment is a direction in the world, pulled towards a posture by a muscle that is strong at the root and weak at the tip, and carried along by the segment before it.
  // So what the hips do reaches the tip late, the tail trails behind a turn, streams out in a run and swings on after a stop. The posture only changes with what the cat does, or now and then with its mood.
  solveTail(dt, sit, air, walk, trot, run, idle, climb, pose, tan) {
    const s = this.s, off = s.rise * (s.sitT > 0 ? 1 : 0), body = sit; if (off) sit = min(sit, sstep(0.52, 1, s.sitT)); const T = this.tail, B = this.bones, id0 = ID.tail0, M = this.mood, W = this.group.matrixWorld, gq = this.gq.setFromRotationMatrix(m1.extractRotation(W)), base = this.carry(v3, 2, ...BONES[id0]);
    v2.copy(base).applyMatrix4(W); const tp = this.tailFresh || dt <= 0 || v2.distanceTo(this.tailBase) > 0.25 + 12 * dt; v1.subVectors(v2, this.tailBase).divideScalar(max(dt, 1e-3)); if (tp) v1.set(0, 0, 0);
    v4.subVectors(v1, this.tailVel).divideScalar(max(dt, 1e-3)).clampLength(0, 30); if (tp) v4.set(0, 0, 0); this.tailAcc.lerp(v4, 1 - exp(-30 * dt)); this.tailVel.copy(v1); this.tailBase.copy(v2);
    // mood: now and then the tail goes up in greeting, and the root wanders
    if ((M.next -= dt) < 0) { M.goal = M.goal ? 0 : 1; M.next = M.goal ? this.rand(4, 8) : this.rand(8, 20); } if (s.meow > 0.4) { M.goal = 1; M.next = max(M.next, 2.5); } if ((M.t -= dt) < 0) { M.t = this.rand(0.9, 3.6); M.th = this.rand(-0.42, 0.42); M.te = this.rand(-0.10, 0.16); }
    M.up = damp(M.up, M.goal * (1 - run) * (1 - 0.6 * trot) * (1 - sit) * (1 - (s.hunt || 0)), 2.4, dt); M.h = damp(M.h, M.th, 1.5, dt); M.e = damp(M.e, M.te, 1.5, dt);
    const fl = this.flick, tip = fl.t < 1 ? sin(fl.t * TAU) * (1 - fl.t) * fl.k : 0, f = v1.set(0, 0, 1).applyQuaternion(B[2].quaternion), hipYaw = climb > 0.5 ? -B[2].quaternion.y * 1.4 : Math.atan2(f.x, max(f.z, 0.2)), hipPitch = Math.asin(clamp(f.y, -1, 1)) * (1 - climb) * (1 - body);
    const calm = 1 - this.D.k, up = max(M.up, 0.30 * s.wade) * calm; const wA = air, wR = (run + 0.35 * trot) * (1 - air), wW = max(0, 1 - run - 0.35 * trot) * (1 - air) * (1 - idle), wS = idle * (1 - air), leave = 1 - sit, sway = leave * (1 - 0.8 * run) * (1 - 0.6 * air) * (0.4 + 0.6 * calm);
    for (let i = 0; i < TAIL_N; i++) {
      const k = i / (TAIL_N - 1); let e = TAIL_STAND[i] * wS + TAIL_WALK[i] * wW + TAIL_RUN[i] * wR + TAIL_AIR[i] * wA; e = mix(e, TAIL_UP[i], up * (1 - climb) * (1 - air)); e = mix(e, TAIL_CLIMB[i], climb); e = mix(e, TAIL_SIT[i], sit) * D2R;
      e += hipPitch * (0.75 - 0.5 * k) * calm + M.e * sway * (1 - 0.3 * k) - air * clamp(s.vy * 0.20, -0.55, 0.45) * (1 - 0.3 * k) + abs(tip) * k * k * (0.30 - 0.1 * sit);
      const h = mix(hipYaw * (1.5 - 0.4 * k) + M.h * sway * (0.4 + 0.8 * k) - s.turn * (0.16 + 0.22 * k) * (1 - climb) + climb * (0.62 * sin(k * 4.4) * (1 + 0.25 * sin(this.t * 0.8)) - 0.10), TAIL_WRAP[i] * D2R + s.turn * 0.1, sit) + tip * k * k * (0.9 - 0.25 * sit); { const q = .46 * up * (1 - climb) * (1 - air) * (M.th < 0 ? -1 : 1) * (.35 + .65 * k); T[i].D.set(sin(h) * cos(e) + q, sin(e), cos(h) * cos(e)).normalize().applyQuaternion(gq); } /* held up, it still leans to one side: never a pole */ if (tp) { T[i].d.copy(T[i].D); T[i].w.set(0, 0, 0); }
    }
    this.tailFresh = false; const n = Math.ceil(dt * 120 - 1e-6), hs = dt / max(n, 1), speed = this.tailVel.length();
    for (let c = 0; c < n; c++) for (let i = 0; i < TAIL_N; i++) {
      const a = T[i], k = i / (TAIL_N - 1), wn = mix(23, 10.5, sqrt(k)) * (1 + 0.4 * sit + 1.1 * off), z = mix(0.80, 0.42, k) + 0.5 * sit; v1.copy(a.D); if (i) { q2.setFromUnitVectors(T[i - 1].D, T[i - 1].d); q3.identity().slerp(q2, 0.72); v1.applyQuaternion(q3); }
      v4.crossVectors(a.d, v1); const far = a.d.dot(v1); if (far < 0) v4.addScaledVector(v5.copy(v4).normalize(), -far); v4.multiplyScalar(wn * wn);
      v5.copy(this.tailAcc).multiplyScalar(-1.7 * k).addScaledVector(this.tailVel, -speed * 1.1 * k).applyAxisAngle(AY, 0); v6.crossVectors(a.d, v5); v4.add(v6).addScaledVector(a.w, -2 * z * wn); a.w.addScaledVector(v4, hs).clampLength(0, 26); a.d.addScaledVector(v4.crossVectors(a.w, a.d), hs).normalize();
    }
    // lay the chain out, keep it off the ground, the legs, the haunches and the shaft
    this.gi.copy(gq).invert(); q1.copy(B[2].quaternion); const P = v3, pd = v4.set(0, 0, 1).applyQuaternion(q1), r = clamp(pose.radius || 0.6, 0.2, 9);
    for (let i = 0; i < TAIL_N; i++) {
      const a = T[i], d = v5.copy(a.d).applyQuaternion(this.gi), b = B[id0 + i], N = v6.copy(P).addScaledVector(d, TAIL_L); let hit = false;
      if (i > 0) { for (let g = 0; g < 4; g++) { const l = this.legs[g], I = l.id; if (g > 1) { hit = this.keepOff(N, B[I[1]].position, B[I[2]].position, 0.028) || hit; if (i > 2) hit = this.keepOff(N, B[I[0]].position, B[I[1]].position, 0.052) || hit; } if (g > 1 || body > 0.3) hit = this.keepOff(N, B[I[2]].position, B[I[3]].position, 0.026) || hit; } if (i > 2) { const c = B[2].position; hit = this.keepOff(N, c, c, 0.070) || hit; } }
      if (climb < 0.3) { const y = 0.012 - N.z * tan; if (N.y < y && air < 0.5) { N.y = y; hit = true; } } else { const z = sqrt(max(r * r - N.x * N.x, 0)) - r + 0.016; if (N.z < z) { N.z = z; hit = true; } const y = this.groundY - W.elements[13] + 0.012; if (N.y < y) { N.y = y; hit = true; } }
      if (hit) { d.subVectors(N, P).normalize(); if (climb < 0.3 && air < 0.5) { const y = 0.012 - P.z * tan; if (P.y + d.y * TAIL_L < y) { d.y = clamp((y - P.y) / TAIL_L, -1, 1); const q = sqrt(max(1 - d.y * d.y, 0)) / (hypot(d.x, d.z) || 1); d.x *= q; d.z *= q; } } a.d.copy(d).applyQuaternion(gq); a.w.multiplyScalar(0.8); }
      q2.setFromUnitVectors(pd, d); q1.premultiply(q2); pd.copy(d); b.position.copy(P); b.quaternion.copy(q1); P.addScaledVector(d, TAIL_L);
    }
  }
  // Pushes p out of a capsule a-b of radius r.
  keepOff(p, a, b, r) {
    const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, t = clamp(((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / (x * x + y * y + z * z || 1)), dx = p.x - a.x - x * t, dy = p.y - a.y - y * t, dz = p.z - a.z - z * t, l = hypot(dx, dy, dz); if (l >= r || l < 1e-6) return false; const k = r / l - 1; p.x += dx * k; p.y += dy * k; p.z += dz * k; return true;
  }

  dispose() { for (const m of [this.skin, this.fur, this.eyes]) m.geometry.dispose(); for (const m of this.materials) m.dispose(); this.uniforms.uHair.value.dispose(); this.skeleton.dispose(); }
}

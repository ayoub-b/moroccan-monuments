import { edge } from './firm.js'; import { on, say, heard } from './events.js';
// What the sound engine may ask about the place: walls and what they are made of, rooms and what joins them, doors, ground, water, trades, animals. Nothing in here makes a sound or changes one.
// Everything is in metres in the coordinates of the scene (x east, y up, z south), so an answer can go straight into a panner or a ray. How to use it: docs/audio/ACOUSTICS.md.
//   world.acoustics.surfaces(ear, 18)   world.acoustics.between(ear, source)   world.acoustics.route(ear, source)   world.acoustics.at(ear)
export const BANDS = [125, 250, 500, 1000, 2000, 4000];
// a: the share of sound a surface swallows, for each of BANDS. loss: what is lost on the way through `thick` metres of it, in dB. Rounded values as they are printed in tables of building acoustics for the nearest material; none was measured on the spot
export const MATERIALS = {
  stone:   { a: [.02, .02, .03, .04, .05, .05], loss: [40, 45, 50, 56, 60, 62], thick: .4 },     // dressed blocks, paving
  marble:  { a: [.01, .01, .01, .01, .02, .02], loss: [38, 42, 48, 54, 58, 60], thick: .2 },
  tile:    { a: [.01, .01, .01, .02, .02, .02], loss: [38, 42, 48, 54, 58, 60], thick: .3 },     // zellij and glazed floors, on masonry
  plaster: { a: [.02, .02, .03, .04, .05, .05], loss: [36, 40, 46, 52, 56, 58], thick: .3 },     // smooth or carved, on masonry
  render:  { a: [.03, .03, .04, .05, .06, .07], loss: [36, 40, 46, 52, 56, 58], thick: .3 },     // lime wash and rough coats: houses
  pise:    { a: [.04, .05, .07, .09, .10, .12], loss: [38, 42, 47, 52, 56, 58], thick: .5 },     // rammed earth: ramparts, the walls of El Badi
  rubble:  { a: [.05, .07, .10, .13, .15, .16], loss: [36, 40, 45, 50, 54, 56], thick: .5 },
  brick:   { a: [.03, .03, .03, .04, .05, .07], loss: [34, 37, 43, 50, 55, 58], thick: .22 },
  wood:    { a: [.15, .12, .10, .08, .08, .09], loss: [14, 18, 22, 26, 28, 30], thick: .05 },    // doors, cedar ceilings, tables
  iron:    { a: [.02, .02, .03, .03, .04, .04], loss: [20, 24, 28, 32, 36, 38], thick: .005 },
  glass:   { a: [.20, .12, .08, .05, .04, .03], loss: [16, 20, 24, 28, 30, 28], thick: .005 },
  bark:    { a: [.10, .10, .12, .15, .18, .20], loss: [10, 14, 18, 22, 26, 28], thick: .3 },     // trunks
  leaves:  { a: [.05, .08, .15, .25, .35, .45], loss: [0, 1, 1, 2, 3, 5], thick: .6 },            // hedges, creepers
  reed:    { a: [.10, .15, .25, .30, .35, .40], loss: [1, 2, 3, 4, 6, 8], thick: .03 },           // the mats over the souks
  cloth:   { a: [.05, .10, .25, .40, .50, .55], loss: [0, 1, 1, 2, 3, 4], thick: .005 },
  earth:   { a: [.10, .18, .28, .38, .45, .50], loss: [40, 45, 50, 56, 60, 62], thick: 1 },
  gravel:  { a: [.20, .30, .45, .60, .65, .65], loss: [40, 45, 50, 56, 60, 62], thick: 1 },
  grass:   { a: [.10, .20, .35, .50, .60, .65], loss: [40, 45, 50, 56, 60, 62], thick: 1 },
  water:   { a: [.01, .01, .01, .01, .02, .02], loss: [30, 30, 30, 30, 30, 30], thick: 1 }
};
const NEWS = ['room.enter', 'work.state', 'animal.pose', 'animal.come'], LET = { rail: .85, leaves: .6, cloth: .3, reed: .3 }, OPEN = (v) => (v > .75 ? 'open' : v > .02 ? 'ajar' : 'closed'), dist = (a, b) => Math.hypot(a.x - b.x, (a.y ?? 0) - (b.y ?? 0), a.z - b.z);
const inside = (R, x, z) => { let q = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [a, b] = R[i], [c, d] = R[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) q = !q; } return q; };
let ids = 0; const tag = new WeakMap(), idOf = (o) => { let i = tag.get(o); if (!i) tag.set(o, i = ++ids); return i; };
export const boxed = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// a place says what it has with a part: { rooms, doors, fountains, works, animals(), ground(p), name }. Every list may be missing
//   room: { id, ring, floor, ceiling (null under the sky), walls, floorIs, ceilingIs, name }       door: { id, x, y, z (the middle of the threshold), nx, nz (the way through), width, height, deep, open 0..1, is, joins?, kind? }
export class Acoustics {
  constructor(world, from) { this.w = world; this.from = from; this.L = { parts: [], rooms: [], doors: [], fountains: [], works: [] }; this.names = new Map(); this.was = new Map(); this.rev = 0; this.clock = 0; }
  // the lists are made when they are first asked for, and again when a part of the place has come or gone
  get all() { const F = this.from, w = this.w; if (F && w.solid) { const k = F.key(w); if (k !== this.key) { this.key = k; this.set(F.parts(w)); } } return this.L; }
  get parts() { return this.all.parts; } get rooms() { return this.all.rooms; } get doors() { return this.all.doors; } get fountains() { return this.all.fountains; } get works() { return this.all.works; }
  get ways() { return this.all.ways || (this.L.ways = { all: [], from: new Map(), into: new Map() }); }
  get solid() { return this.w.solid; }
  // rev goes up with every new list, so that whoever keeps a copy knows it is old
  set(parts) {
    const L = this.L = { parts: parts.filter(Boolean) }; this.rev++; this.was.clear(); const all = (k) => L.parts.flatMap((p) => p[k] || []);
    const R = L.rooms = all('rooms').map((r) => { const X = r.ring.map((p) => p[0]), Z = r.ring.map((p) => p[1]), o = { ...r, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), sky: r.ceiling == null, doors: [], next: [] }; o.area = Math.abs(r.ring.reduce((a, p, i) => { const q = r.ring[(i + 1) % r.ring.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2; o.height = o.sky ? null : r.ceiling - r.floor; o.volume = o.sky ? null : o.area * o.height; return o; });
    const D = L.doors = all('doors').map((d) => { const o = { is: 'wood', kind: 'door', deep: .1, open: 1, ...d }; o.state = OPEN(o.open); o.joins ||= [-1, 1].map((s) => this.room({ x: o.x + o.nx * s * (o.deep / 2 + .5), y: o.y + .6, z: o.z + o.nz * s * (o.deep / 2 + .5) })?.id ?? 'outside'); return o; });
    const by = this.names = new Map(R.map((r) => [r.id, r])); for (const d of D) d.joins.forEach((n, i) => { const r = by.get(n), m = d.joins[1 - i]; if (r) { r.doors.push(d.id); if (m !== n && !r.next.includes(m)) r.next.push(m); } });
    const W = [], from = new Map(), into = new Map(), add = (M, k, v) => (M.get(k) || M.set(k, []).get(k)).push(v); for (const d of D) for (const i of [0, 1]) { add(from, d.joins[i], W.length); add(into, d.joins[1 - i], W.length); W.push({ d, from: d.joins[i], to: d.joins[1 - i], m: { x: d.x, y: d.y + Math.min(d.height / 2, 1.2), z: d.z } }); } L.ways = { all: W, from, into };
    L.fountains = all('fountains').map((f) => ({ running: true, ...f })); L.works = all('works').map((f) => ({ ...f, active: this.busy(f) }));
  }
  busy(f) { return !!(f.when ? f.when() : true); }
  // a door, a fountain or a trade changes: the scene calls this when it moves something, a test may too. { open: 0..1 }, { running } or { active }
  change(id, to) {
    for (const [L, name] of [[this.doors, 'door.state'], [this.fountains, 'fountain.state'], [this.works, 'work.state']]) { const o = L.find((q) => q.id === id); if (!o) continue; const k = L === this.doors ? 'open' : L === this.fountains ? 'running' : 'active', v = to[k]; if (v === undefined || v === o[k]) return o; o[k] = v; if (k === 'open') o.state = OPEN(v); if (k === 'active') o.when = () => v; say(name, o, { id, [k]: v, ...(o.state && { state: o.state }) }); return o; } return null;
  }
  // ---- walls
  one(o) {
    const m = o.m || this.solid.skin || 'stone', w = o.r ? o.r * 2 : Math.min(o.x1 - o.x0, o.z1 - o.z0);
    return { id: idOf(o), kind: o.rail ? 'grille' : m === 'leaves' ? 'hedge' : o.bark || m === 'bark' ? 'trunk' : o.pillar || o.r ? 'pillar' : o.roof || o.deck ? 'roof' : o.house ? 'house' : 'wall', material: m, passes: o.rail ? LET.rail : LET[m] ?? 0, foot: o.y0, top: o.y, height: o.y - o.y0, ...(o.r ? { x: o.x, z: o.z, r: o.r } : { ring: o.ring || boxed(o.x0, o.x1, o.z0, o.z1), thick: w }), moves: !!o.moves };
  }
  // every solid within r metres of p that is at least `low` metres high above the ground it stands on
  surfaces(p, r = 18, { low = .4 } = {}) {
    const S = this.solid, c = S.cell, n = Math.ceil(r / c), seen = new Set(), out = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const o of S.near(p.x + i * c, p.z + j * c)) { if (seen.has(o)) continue; seen.add(o); if (o.r ? Math.hypot(o.x - p.x, o.z - p.z) - o.r > r : o.x0 > p.x + r || o.x1 < p.x - r || o.z0 > p.z + r || o.z1 < p.z - r) continue; if (o.y - Math.max(o.y0, S.base(p.x, p.z)) < low) continue; out.push(this.one(o)); } return out;
  }
  // the straight line from a to b: what it goes through, how thick, and what is left. Doorways are holes in the walls, so an open door is simply a clear line; a door that is not wide open closes its hole by as much as it is shut
  between(a, b) {
    const S = this.solid, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) || 1e-6, flat = Math.hypot(dx, dz), seen = new Set(), hits = [], c = S.cell;
    for (let s = 0, n = Math.ceil(flat / (c * .45)) || 1; s <= n; s++) for (const o of S.near(a.x + dx * s / n, a.z + dz * s / n)) { if (seen.has(o)) continue; seen.add(o); for (const [t0, t1] of cuts(o, a, dx, dy, dz)) hits.push({ t0, t1, o }); }
    // solids overlap where a wall was made of several: what two of them share counts once
    hits.sort((p, q) => p.t0 - q.t0); const loss = BANDS.map(() => 0), through = []; let end = -1, solid = 0; for (const { t0, t1, o } of hits) { const from = Math.max(t0, end); if (t1 <= from + 1e-4 / L) continue; end = t1; const d = (t1 - from) * L, q = this.one(o), M = MATERIALS[q.material] || MATERIALS.stone, last = through[through.length - 1], more = last && last.material === q.material && from - last.to < .02 / L; if (!q.passes) solid += d; if (more) { last.depth += d; last.to = t1; last.ids.push(q.id); } else through.push({ ids: [q.id], kind: q.kind, material: q.material, passes: q.passes, depth: d, at: { x: a.x + dx * from, y: a.y + dy * from, z: a.z + dz * from }, from, to: t1, M }); }
    for (const q of through) { const k = q.passes ? q.depth / q.M.thick : 1 + .1 * Math.log2(Math.max(.25, q.depth / q.M.thick)); q.loss = q.M.loss.map((v) => (q.kind === 'grille' ? 1 : Math.min(80, v * Math.min(3, k)))); q.loss.forEach((v, i) => { loss[i] = Math.min(90, loss[i] + v); }); delete q.M; delete q.from; delete q.to; }
    const doors = []; for (const d of this.doors) { const u = dx * d.nx + dz * d.nz; if (Math.abs(u) < 1e-6) continue; const t = ((d.x - a.x) * d.nx + (d.z - a.z) * d.nz) / u; if (t <= 0 || t >= 1) continue; const x = a.x + dx * t - d.x, z = a.z + dz * t - d.z, y = a.y + dy * t; if (Math.abs(x * -d.nz + z * d.nx) > d.width / 2 || y < d.y || y > d.y + d.height) continue; const l = MATERIALS[d.is].loss.map((v) => Math.min(v, -10 * Math.log10(Math.max(1e-6, d.open)))); doors.push({ id: d.id, open: d.open, state: d.state, loss: l }); if (d.open < .75) l.forEach((v, i) => { loss[i] = Math.min(90, loss[i] + v); }); }
    return { distance: L, clear: !solid && !doors.some((d) => d.open < .75), solid, loss, through, doors };
  }
  // ---- rooms
  // which one a point is in. Of rooms that lie inside one another (a gallery in a court) the smaller one
  room(p, R = this.rooms) { let best = null; for (const r of R) if (p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 && p.y > r.floor - .6 && p.y < (r.ceiling ?? 1e9) && (!best || r.area < best.area) && inside(r.ring, p.x, p.z)) best = r; return best; }
  // the shortest way for sound from a to b through doorways, when a wall stands between: the doors in order, each where the line bends. null: no way but through the walls
  route(a, b) {
    const A = this.room(a)?.id ?? 'outside', B = this.room(b)?.id ?? 'outside'; if (A === B) return { rooms: [A], doors: [], length: dist(a, b), open: 1, points: [spot(a), spot(b)] };
    // shortest first over the ways through: a door and the side one comes out on. Asked for every voice ten times a second, so nothing is made on the way but the numbers
    const N = this.ways, W = N.all, n = W.length, L = this.far?.length === n ? this.far : (this.far = new Float64Array(n), this.back = new Int32Array(n), this.shut = new Uint8Array(n), this.far), back = this.back, shut = this.shut; L.fill(Infinity); shut.fill(0); const open = [], put = (k, l, from) => { if (l >= L[k] || W[k].d.open <= .02) return; if (L[k] === Infinity) open.push(k); L[k] = l; back[k] = from; };
    for (const k of N.from.get(A) || []) if (W[k].to !== A) put(k, dist(a, W[k].m), -1); let best = Infinity, last = -1;
    while (open.length) { let q = 0; for (let i = 1; i < open.length; i++) if (L[open[i]] < L[open[q]]) q = i; const k = open[q], s = W[k], l = L[k]; open[q] = open[open.length - 1]; open.pop(); if (l >= best) break; shut[k] = 1; if (s.to === B) { const e = l + dist(s.m, b); if (e < best) { best = e; last = k; } }
      /* across the open air only straight to a door of the place it is going to */ if (s.to === 'outside' && A !== 'outside') { for (const e of N.into.get(B) || []) if (!shut[e] && W[e].from === 'outside' && W[e].d !== s.d) put(e, l + dist(s.m, W[e].m), k); } else for (const e of N.from.get(s.to) || []) if (!shut[e] && W[e].d !== s.d && W[e].to !== s.to) put(e, l + dist(s.m, W[e].m), k); }
    if (last < 0) return null; const D = []; for (let k = last; k >= 0; k = back[k]) D.unshift(W[k]); return { rooms: [A, ...D.map((q) => q.to)], doors: D.map((q) => q.d.id), length: best, open: Math.min(...D.map((q) => q.d.open)), points: [spot(a), ...D.map((q) => ({ ...q.m })), spot(b)] };
  }
  // ---- the ground, and everything about one point
  ground(p) { for (const q of this.parts) { const g = q.ground?.(p); if (g) return g; } return 'stone'; }
  roof(p) { let h = null; for (const o of this.solid.near(p.x, p.z)) if (o.y0 > p.y + .05 && (h === null || o.y0 < h) && !o.rail && (o.r ? Math.hypot(p.x - o.x, p.z - o.z) < o.r : p.x > o.x0 && p.x < o.x1 && p.z > o.z0 && p.z < o.z1 && (!o.ring || edge(o.ring, p.x, p.z)[0] < 0))) h = o.y0; return h; }
  // open: how much of the horizon has no wall within 30 m at the height of the ear, 0..1; walls: distance to the nearest in eight directions from north, clockwise, null where there is none
  at(p) {
    const r = this.room(p), lid = this.roof(p), walls = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, h = this.between(p, { x: p.x + Math.sin(a) * 30, y: p.y, z: p.z - Math.cos(a) * 30 }).through.find((q) => !q.passes); walls.push(h ? Math.hypot(h.at.x - p.x, h.at.z - p.z) : null); }
    const floor = this.solid.top(p.x, p.z, p.y + .05), ceiling = lid ?? r?.ceiling ?? null; return { place: this.place, room: r?.id ?? null, roofed: ceiling !== null, ceiling, floor, ground: this.ground({ x: p.x, y: floor, z: p.z }), walls, open: walls.filter((d) => d === null).length / 8 };
  }
  get place() { for (const q of this.parts) if (q.name) return typeof q.name === 'function' ? q.name() : q.name; return null; }
  // ---- the living: { id, kind, x, y, z, yaw, speed, state }. New objects every time; ids stay
  animals(p, r = 60) { const out = []; for (const q of this.parts) for (const a of q.animals?.(p, r) || []) if (!p || dist(a, p) < r) out.push(a); return out; }
  // all of it as plain data, for a file, a worker or a look at the whole
  snapshot(p, r = 40) { const near = (o) => dist({ ...o, y: p.y }, p) < r; return JSON.parse(JSON.stringify({ rev: this.rev, place: this.place, ear: spot(p), at: this.at(p), surfaces: this.surfaces(p, r), rooms: this.rooms.filter((o) => o.x0 < p.x + r && o.x1 > p.x - r && o.z0 < p.z + r && o.z1 > p.z - r), doors: this.doors.filter(near), fountains: this.fountains.filter(near), works: this.works.filter(near), animals: this.animals(p, r) })); }
  // ---- changes, said on the event bus (events.js), ten times a second and only while somebody listens
  tick(dt) {
    if (!this.from || !this.w.full) return; if (heard('horse.step')) for (const q of this.parts) q.steps?.(this.w.cam.position, say); if (!NEWS.some(heard)) return; if ((this.clock -= dt) > 0) return; this.clock = .1; const p = this.w.cam.position; for (const f of this.works) { const v = f.when ? this.busy(f) : f.active; if (v !== f.active) { f.active = v; say('work.state', f, { id: f.id, active: v }); } }
    if (heard('room.enter')) { const r = this.room(p)?.id ?? 'outside'; if (this.now !== undefined && r !== this.now) say('room.enter', p, { room: r, from: this.now }); this.now = r; } else this.now = undefined;
    if (!heard('animal.pose') && !heard('animal.come')) { this.was.clear(); return; }
    const L = this.animals(p, 45), here = new Set(); for (const a of L) { here.add(a.id); const old = this.was.get(a.id); if (old === undefined) say('animal.come', a, { id: a.id, kind: a.kind, state: a.state }); else if (old !== a.state) say('animal.pose', a, { id: a.id, kind: a.kind, from: old, state: a.state }); this.was.set(a.id, a.state); } for (const id of [...this.was.keys()]) if (!here.has(id)) { this.was.delete(id); say('animal.go', null, { id }); }
  }
}
const spot = (p) => ({ x: p.x, y: p.y, z: p.z });
// where a line enters and leaves a solid, as shares of its length
function cuts(o, a, dx, dy, dz) {
  let lo = 0, hi = 1; if (Math.abs(dy) < 1e-9) { if (a.y <= o.y0 || a.y >= o.y) return []; } else { const p = (o.y0 - a.y) / dy, q = (o.y - a.y) / dy; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); } if (lo >= hi) return [];
  if (o.r) { const x = a.x - o.x, z = a.z - o.z, A = dx * dx + dz * dz, B = x * dx + z * dz, C = x * x + z * z - o.r * o.r; if (A < 1e-12) return C < 0 ? [[lo, hi]] : []; const D = B * B - A * C; if (D <= 0) return []; const s = Math.sqrt(D), t0 = Math.max(lo, (-B - s) / A), t1 = Math.min(hi, (-B + s) / A); return t1 > t0 ? [[t0, t1]] : []; }
  const R = o.ring || boxed(o.x0, o.x1, o.z0, o.z1), T = []; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const ex = R[i][0] - R[j][0], ez = R[i][1] - R[j][1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-12) continue; const px = R[j][0] - a.x, pz = R[j][1] - a.z, t = (px * ez - pz * ex) / den, u = (px * dz - pz * dx) / den; if (u >= 0 && u < 1 && t > lo && t < hi) T.push(t); }
  T.push(lo, hi); T.sort((p, q) => p - q); const out = []; for (let i = 0; i + 1 < T.length; i++) { const t = (T[i] + T[i + 1]) / 2; if (T[i + 1] - T[i] < 1e-9 || !inside(R, a.x + dx * t, a.z + dz * t)) continue; const l = out[out.length - 1]; if (l && T[i] - l[1] < 1e-9) l[1] = T[i + 1]; else out.push([T[i], T[i + 1]]); } return out;
}
export { on };

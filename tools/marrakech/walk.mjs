// Drives the two animals and the calèche through Marrakech without drawing, and checks that they behave; also the traffic, the life of the town and what the sound work gets to hear.
// node tools/marrakech/walk.mjs [live stork tour perch cat climb ride lanes flow life sound]   without names: all of them, three pages at a time
import { createRequire } from 'module'; import { createServer } from 'vite'; const { chromium } = createRequire(import.meta.url)('playwright');
const HEAD = `const w = window.__world, P = w.player, I = w.input, R = [], ok = (n, c, x = '') => R.push((c ? 'pass' : 'FAIL') + '  ' + n + '  ' + x), f1 = (v) => v.toFixed(2), S = w.solid; if (window.__bad) return ['FAIL  the page opens  ' + window.__bad];
  const T = w.traffic, run = (t, f) => { for (let i = 0; i < t * 60; i++) { T?.tick?.(1 / 60, w.cam); P.update(1 / 60); f?.(i / 60); } }, finite = () => [P.s.p, P.c.p, w.cam.position].every((v) => Number.isFinite(v.x + v.y + v.z));
  const c = P.c, st = P.s; const fly = (x, y, z, yaw, v = 12) => { st.p.set(x, y, z); st.yaw = yaw; st.v = v; st.pitch = st.bank = st.flap = 0; st.state = 'fly'; I.k.clear(); I.hit.clear(); };
  const cat = (x, y, z, yaw) => { if (P.boat) P.boat = null; c.hold = c.leap = null; c.p.set(x, y, z); c.yaw = P.camYaw = yaw; c.v = c.vy = 0; c.ground = true; I.k.clear(); I.hit.clear(); };`;
// a visitor who does not wait: into the page while the town is still going up, with sound, and on until it is all there
const early = async (k) => { const p = await b.newPage({ viewport: { width: 160, height: 100 } }), err = []; p.on('pageerror', (e) => err.push(e.message)); let at = 'opening page', full = 0; const t = Date.now(); try { await p.goto(s.resolvedUrls.local[0] + 'marrakech.html?q=low'); await p.waitForSelector('#walk:visible', { timeout: 90000 }); at = 'the button'; await p.evaluate(() => document.querySelector('#walk').click()); at = 'the town'; await p.waitForFunction(() => window.__world?.full, null, { timeout: 150000 }); full = (Date.now() - t) / 1000; at = 'walking on'; await p.waitForTimeout(1500); } catch (e) { err.push('stuck at ' + at + ': ' + e.message.split('\n')[0]); } const good = full && !err.length; good ? pass++ : bad++; console.log(`== ${k}\n${good ? 'pass' : 'FAIL'}  one can start before the town is finished  whole town after ${full.toFixed(0)} s  ${[...new Set(err)].join(' | ')}`); await p.close(); };
const PARTS = {
  live: early,
  stork: ['tower,mosque,gardens,city,square', () => {
  let first = 1e9; run(16, () => (first = Math.min(first, P.s.p.y))); run(24); ok('stork circles by itself', finite() && P.s.p.y > 9, `lowest ${f1(first)}, now ${f1(P.s.p.x)}, ${f1(P.s.p.y)}, ${f1(P.s.p.z)}`);
    P.become('stork'); P.cut = 1;
  let inside = 0; for (const [x, y, z, a] of [[0, 30, 60, 0], [40, 56, 0, 1.57], [-40, 5, 0, -1.57], [30, 4, 80, 3.14], [420, 8, 40, 0]]) { fly(x, y, z, a); run(8, () => (inside += S.inside(st.p.x, st.p.y, st.p.z, .1) ? 1 : 0)); } ok('stork never enters a building', inside < 6, `${inside} frames inside`);
    { const L = [...new Set([...S.air.map.values()].flat())].filter((o) => o.r > 1.6 && o.y > 5 && Math.hypot(o.x, o.z) < 330); let n = 0, through = 0, stood = 0; for (let k = 0; k < L.length && n < 24; k += Math.max(1, Math.floor(L.length / 60))) { const o = L[k], a = k * 1.7, x = o.x + Math.sin(a) * 24, z = o.z + Math.cos(a) * 24; if (S.stuck(x, o.y, z, 1) || S.air.hit(x, o.y, z, 1)) continue; n++; fly(x, o.y, z, a); let f = 0; run(3.2, () => (f += S.air.crown(st.p.x, st.p.y, st.p.z, -.25) ? 1 : 0)); if (f > 6) through++; if (st.v < 1) stood++; } ok('it goes round the crowns of the trees', n > 15 && through <= n / 12, `${through} of ${n} flown through, ${L.length} crowns`); }
  }],
  tour: ['tower,mosque,gardens,city,square,lights', () => { P.guide(); let hit = 0, eye = 0, t = 0; for (; t < 260 && (P.tour || t < 20); t += 1 / 60) { P.update(1 / 60); const s = P.s.p, e = w.cam.position; hit += S.inside(s.x, s.y, s.z, .1) ? 1 : 0; eye += S.inside(e.x, e.y, e.z, .05) ? 1 : 0; } ok('the guided flight ends on a pillar of the first mosque', st.state === 'stand' && t < 250 && !hit && !eye, `${st.state} after ${t.toFixed(0)} s at ${f1(st.p.x)}, ${f1(st.p.y)}, ${f1(st.p.z)}; ${hit} and ${eye} frames of stork and eye in a wall`); }],
  perch: ['tower,mosque,gardens,city,square,lights', () => {
    P.become('stork'); P.cut = 1;
  { let n = 0, good = 0, names = []; const L = S.perches; for (let k = 0; k < L.length; k += Math.max(1, Math.floor(L.length / 30))) { const [x, y, z, nm] = L[k]; let went = false; for (let a = 0; a < 6.2 && !went; a += .785) { const X = x + Math.sin(a) * 20, Z = z + Math.cos(a) * 20; if (S.inside(X, y + 5, Z, 1)) continue; fly(X, y + 5, Z, a); P.near = null; run(.05); P.land(x, y, z); went = true; } if (!went) continue; n++; run(12); if (st.state === 'stand' && Math.abs(st.p.y - P.stork.footOffset - y) < .5) good++; else names.push(`${nm} ${[x, y, z].map(f1)}`); } ok('stork lands on the perches', good >= n - 1 && n > 8, `${good} of ${n}; ${names.join(' | ')}`); }
  }],
  cat: ['tower,mosque,gardens,city,square,lights', () => {
    P.become('cat'); P.cut = 1;
  let ins = 0, sunk = 0; for (const [x, z, a] of [[20, 22, 0], [60, 0, 1.57], [30, -40, .8], [110, 30, 3.1], [430, -10, 0], [470, -60, 1.6], [-20, 10, 2], [240, 50, .4]]) for (let k = 0; k < 3; k++) { cat(x, S.top(x, z, 2), z, a + k * 2.1); I.k.add('KeyW'); I.k.add('ShiftLeft'); run(6, () => { ins += S.inside(c.p.x, c.p.y + .35, c.p.z, .04) ? 1 : 0; sunk = Math.min(sunk, c.p.y); }); } ok('cat never walks into a wall', ins < 10, `${ins} frames inside`); ok('cat stays on the ground', sunk > -1.2, `lowest ${f1(sunk)}`);
  }],
  // the old wall and the garden walls of rammed earth: up, down, sideways, over the edge, and along the top
  climb: ['tower,mosque,gardens,city,square,lights', () => {
    P.become('cat'); P.cut = 1; const all = [...new Set([...S.map.values()].flat())].filter((o) => o.claw), rows = []; let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, mid = (o) => o.ring.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    ok('neither the mosque nor a tomb can be climbed', all.length > 40 && all.every((o) => !o.hush && !(mid(o)[0] > -90 && mid(o)[0] < 100 && mid(o)[1] > -68 && mid(o)[1] < 138)), all.length + ' stretches of wall');
    const near = all.filter((o) => !o.vine && Math.hypot(...mid(o)) < 620), at = (o, i, u, out) => { const q = P.face(o, i); return [q.ax + q.tx * u + q.nx * out, q.az + q.tz * u + q.nz * out, Math.atan2(q.nx, q.nz), q]; }, start = (o, i, u) => { const [x, z, a, q] = at(o, i, u, .34), g = S.base(x, z); if (q.l < 2 || S.stuck(x, g + .4, z, .2) || Math.abs(S.top(x, z, g + 1) - g) > .1 || o.y - g < 2.5 || o.y - g > 12 || S.inside(x - q.nx * .58, o.y + .32, z - q.nz * .58, .19)) return null; /* no room on top: a house leans on it */ cat(x, g, z, a); return q; };
    let n = 0, held = 0, top = 0, cut = 0, down = 0; const lost = []; for (let k = 0; k < 400 && n < 40; k++) { const o = near[rnd() * near.length | 0], i = rnd() * o.ring.length | 0, l = P.face(o, i).l, q = start(o, i, l * (.15 + .7 * rnd())); if (!q) continue; n++; run(.1); I.hit.add('Space'); I.k.add('KeyW'); run(.4); if (!c.hold) { lost.push('no hold ' + [c.p.x, c.p.y, c.p.z].map(f1)); continue; } held++; if (n % 3 === 0) { run(1.5); I.k.clear(); I.k.add('KeyS'); run(6); down += !c.hold && c.ground && Math.abs(c.p.y - S.base(c.p.x, c.p.z)) < .4; I.k.clear(); continue; } for (let t = 0; t < 16 && (c.hold || c.leap); t += .1) run(.1, () => (cut += c.hold ? S.inside(c.p.x + Math.sin(c.hold.a) * .1, c.p.y + .3, c.p.z + Math.cos(c.hold.a) * .1, .05) : S.inside(c.p.x, c.p.y + .4, c.p.z, .04) && !c.leap ? 1 : 0)); I.k.clear(); run(.5); if (c.ground && Math.abs(c.p.y - o.y) < .4) top++; else lost.push('not up ' + [c.p.x, c.p.y, c.p.z, o.y].map(f1)); }
    ok('claws hold in rammed earth', n === 40 && held === n, `${held} of ${n}`); ok('it comes out on top', top === n - Math.floor(n / 3), `${top} of ${n - Math.floor(n / 3)}, ${cut} frames in the wall  ${lost.slice(0, 5).join(' | ')}`); ok('and down again', down === Math.floor(n / 3), `${down} of ${Math.floor(n / 3)}`); ok('it does not climb through a merlon', cut < 4, cut + ' frames');
    { let far = 0; for (let k = 0; k < 300 && far < 8; k++) { const o = near[rnd() * near.length | 0]; if (o.y - o.y0 < 9) continue; const q = start(o, 0, P.face(o, 0).l * .5); if (!q) continue; I.hit.add('Space'); run(.4); if (!c.hold) continue; I.k.add('KeyW'); run(2); I.k.clear(); const x = c.p.x, z = c.p.z; I.k.add('KeyD'); run(24, () => (cut += c.hold && Math.abs((c.p.x - c.hold.o.ax) * c.hold.o.nx + (c.p.z - c.hold.o.az) * c.hold.o.nz) > .1 ? 1 : 0)); far = Math.max(far, Math.hypot(c.p.x - x, c.p.z - z)); I.k.clear(); } ok('sideways along the wall, from one stretch to the next', far >= 8 && !cut, f1(far) + ' m'); }
    { let best = 0, fell = 0, went = 0; for (const o of near.filter((o) => o.y - o.y0 > 9 && P.face(o, 0).l > 12).slice(0, 24)) { const q = P.face(o, 0), u = q.l / 2, x = q.ax + q.tx * u - q.nx * .7, z = q.az + q.tz * u - q.nz * .7; if (Math.abs(S.top(x, z, o.y + .1) - o.y) > .05) continue; cat(x, o.y, z, Math.atan2(-q.tx, -q.tz)); I.k.add('KeyW'); went++; run(9); I.k.clear(); if (c.p.y < o.y - 2) fell++; else best = Math.max(best, Math.hypot(c.p.x - x, c.p.z - z)); } ok('along the top of the ramparts', best > 9 && best < 40 && went > 12 && fell <= went / 6, `${f1(best)} m, over the end ${fell} times of ${went}`); }
    { const o = near.find((o) => o.y - o.y0 > 9 && start(o, 0, P.face(o, 0).l / 2)); let got = 0; run(.1); I.k.add('KeyW'); run(3, () => (got ||= c.hold ? 1 : 0)); I.k.clear(); ok('leaning on it is enough on a phone', got); start(o, 0, P.face(o, 0).l / 2); c.yaw = P.camYaw = c.yaw + 1.45; got = 0; I.k.add('KeyW'); run(3, () => (got ||= c.hold ? 1 : 0)); I.k.clear(); ok('walking past does not catch', !got); }
    // the lattices of the cafés: each leads up onto a terrace where a cat can stand, walk to the rail and among the chairs
    { const V = all.filter((o) => o.vine), bad = [], high = []; let up = 0; for (const o of V) { let q = null; for (let i = 0; i < 4 && !q; i++) { const f = P.face(o, i), x = f.ax + f.tx * f.l / 2 + f.nx * .34, z = f.az + f.tz * f.l / 2 + f.nz * .34, g = S.top(x, z, o.y0 + 1.5); if (f.l > 1.5 && Math.abs(g - o.y0 - .3) < 1.2 && !S.stuck(x, g + .4, z, .2)) { cat(x, g, z, Math.atan2(f.nx, f.nz)); q = f; } } if (!q) { bad.push('no way to it ' + mid(o).map(f1)); continue; } run(.1); I.hit.add('Space'); I.k.add('KeyW'); run(.4); for (let t = 0; t < 14 && (c.hold || c.leap); t += .1) run(.1); I.k.clear(); run(.6); if (c.ground && Math.abs(c.p.y - o.y) < .3 && !S.stuck(c.p.x, c.p.y + .4, c.p.z, .1)) { up++; high.push(o.y); const x = c.p.x, z = c.p.z; let far = 0; for (const a of [0, 1.57, 3.14, 4.71]) { cat(x, o.y, z, a); I.k.add('KeyW'); run(1.6); I.k.clear(); if (c.p.y > o.y - .5) far = Math.max(far, Math.hypot(c.p.x - x, c.p.z - z)); } if (far < 1.2) bad.push('no room on ' + mid(o).map(f1)); } else bad.push('not up ' + [c.p.x, c.p.y, c.p.z, o.y].map(f1)); }
      ok('up the lattices to the café terraces', V.length >= 8 && up === V.length && !bad.length, `${up} of ${V.length}, highest ${f1(Math.max(0, ...high))} m  ${bad.join(' | ')}`); }
  }],
  ride: ['tower,mosque,gardens,city,traffic', () => {
    P.become('cat'); P.cut = 1;
  if (T?.T?.caleches) { const C = T.T.caleches[0]; cat(113.8 + 2.2, 0, 5.8, 0); run(2); const act = P.boardAction; I.hit.add('Space'); run(3); const on = P.boardAction, a = [C.x ?? c.p.x, C.z ?? c.p.z]; let far = 0, jump = 0, px = c.p.x, pz = c.p.z, hit = 0, t0 = 0, vmax = 0; run(120, (t) => { const d = Math.hypot(c.p.x - px, c.p.z - pz); jump = Math.max(jump, d); vmax = Math.max(vmax, d * 60); px = c.p.x; pz = c.p.z; far = Math.max(far, Math.hypot(c.p.x - 113.8, c.p.z - 5.6)); if (S.inside(c.p.x, 1.6, c.p.z, -.1)) hit++; });
    ok('one can get into the calèche', act === 8 && on === 9, `action ${act}, then ${on}`); ok('the calèche drives through the town', far > 150 && jump < .4, `${f1(far)} m away after two minutes, at most ${f1(vmax)} m/s`); ok('it goes round the houses', hit < 30, `${hit} frames in a wall`); I.hit.add('Space'); run(2.5); ok('one can get down', !P.boardAction || P.boardAction === 8, `action ${P.boardAction}, at ${f1(c.p.x)}, ${f1(c.p.y)}, ${f1(c.p.z)}`); let home = -1; for (let i = 0; i < 760 * 20 && home < 0; i++) { T.tick(1 / 20, w.cam); if (i > 100 && C.home && !C.go) home = i / 20; } ok('the calèche comes back to its stand', home >= 0, `after ${f1(home)} s, at ${f1(C.x)}, ${f1(C.z)}`); }
  }],
  // twelve minutes of traffic at full size: nobody may be stuck for longer than two rounds of the lights
  lanes: ['mosque,gardens,city,square,lights,traffic', async () => { const { on } = await import('/src/site/rouah_traffic.js'), bad = []; for (const k in T.T.lines) { const l = T.T.lines[k]; let last = -99; for (let i = 0; i < l.len; i++) { const x = on(l, i, 'x'), z = on(l, i, 'z'), y = w.land.heightAt(x, z); if (Math.hypot(x, z) < 900 && S.inside(x, y + 1.2, z, k === 'in' || k === 'out' ? .5 : .85) && i - last > 12) { bad.push(k + ' at ' + f1(x) + ', ' + f1(z)); last = i; } } } ok('no lane runs through a house, a tree or a lamp', !bad.length, bad.slice(0, 12).join(' | ')); }],
  flow: ['tower,gardens,traffic', () => {
    P.become('cat'); P.c.p.set(40, 0, 60); P.cut = 1; const worst = {}; for (let t = 0; t < 720; t += 1 / 20) { T.tick(1 / 20, w.cam); for (const c of T.T.cars) { c.still = c.on && c.v < .1 && !(c.type === 'caleche' && (c.home || c.wait > 0)) ? (c.still || 0) + 1 / 20 : 0; if (c.still > (worst.t || 0)) Object.assign(worst, { t: c.still, n: c.type + c.i, k: c.k, x: c.px, z: c.pz }); } }
    ok('the traffic never locks up', worst.t < 150, `the longest wait ${f1(worst.t)} s: ${worst.n} on ${worst.k} at ${f1(worst.x)}, ${f1(worst.z)}`);
  }, ''],
  life: ['tower,mosque,gardens,city,square,traffic,people,wild', async () => {
    const L = w.wild.life; ok('cats and storks live here', L.cats.length > 6 && L.storks.length > 2, `${L.cats.length} cats, ${L.storks.length} storks`); const F = w.many.folk, C = (await import('/src/marrakech/jemaa.js')).CIRCLES; let through = 0, n = 0; w.cam.position.set(446, 3, -20); for (let i = 0; i < 40 * 20; i++) { F.tick?.(1 / 20, w.cam); if (i % 5) continue; F.list.forEach((f, k) => { if (!f.path) return; F.walk(f, k); n++; for (const q of C) if (Math.hypot(f.x - q.x, f.z - q.z) < q.r - .3) through++; }); }
    ok('nobody walks through a circle of listeners', through === 0 && n > 1000, `${through} of ${n} looks`);
    const bad = []; for (const id of ['minaret', 'lantern', 'atlas', 'ruins', 'mosque', 'koubba', 'gardens', 'caleche', 'ramparts', 'jemaa', 'halqa', 'juice', 'stalls']) for (const m of ['cat', 'stork']) { P.become(m); P.cut = 1; await w.travel(id); run(1.2); const q = m === 'cat' ? P.c.p : P.s.p, e = w.cam.position; if (!finite() || S.inside(q.x, q.y + .3, q.z, .02) || S.inside(e.x, e.y, e.z, .1)) bad.push(id + ' as ' + m); } ok('every place can be reached, with the eye in the open', !bad.length, bad.join(', '));
  }],
  // the sound conductor at work: what it asks for in each place. Kinds without a recording stay silent
  sound: ['tower,mosque,gardens,city,square,traffic,people,wild', async () => {
    const s = w.sound; s.start(); await new Promise((r) => setTimeout(r, 300)); if (!s.x) return ['FAIL  the sound starts  no audio context']; const D = s.director, M = D.mix, heard = {}, hour = w.hourNow, note = (k, how) => { (heard[now] ||= {})[k] = how; if (k === 'press') presses++; }; let presses = 0; let now = ''; const play = M.play.bind(M), bed = M.bed.bind(M); M.play = (k, ...a) => { note(k, 'moment'); return play(k, ...a); }; M.bed = (id, k, g, ...a) => { if (g > .002) note(k, 'bed'); return bed(id, k, g, ...a); };
    const listen = (t) => { for (let i = 0; i < t * 30; i++) { T.tick(1 / 30, w.cam); if (now === 'juice') { w.folk.tick(1 / 30, w.cam); w.many.tick(1 / 30, w.cam); } /* the press follows the seller's hands: their clock has to run */ P.update(1 / 30); w.near?.(); s.update(1 / 30, P, w.night ?? 0, i / 30); } }; P.become('cat'); P.cut = 1; for (const id of ['minaret', 'caleche', 'jemaa', 'halqa', 'juice', 'stalls', 'gardens', 'ramparts']) { now = id; await w.travel(id); listen(24); }
    // the kitchens come with the evening: smoke, seats, cooks and what stands in the way; by day the ground is free
    { const shut = () => { let n = 0; for (const [x, z] of w.square.kitchens) for (let i = -2; i <= 2; i += .4) for (let j = -2; j <= 2; j += .4) n += S.inside(x + i, .5, z + j, .05) ? 1 : 0; return n; }, day = shut(); await w.setHour(17.8); now = 'evening'; await w.travel('stalls'); listen(12); const eve = shut(); ok('the kitchens stand and sound in the evening only', !heard.stalls?.grill && !!heard.evening?.grill && !day && eve > 20, `solid spots ${day} by day, ${eve} at dusk; ${Object.keys(heard.evening || {}).join(' ')}`); const F = w.many.folk; const folk = (n) => { for (let i = 0; i < n; i++) { w.folk.tick(1 / 30, w.cam); w.many.tick(1 / 30, w.cam); } }; folk(90); ok('hands, listeners and sound read one clock', Math.abs(F.time - w.folk.time) < .05, `${(F.time - w.folk.time).toFixed(3)} s apart`); w.folk.lag = .2; const t0 = w.folk.time; folk(150); ok('the hands catch up with the music', Math.abs(w.folk.time - t0 - 5.2) < .02, `${(w.folk.time - t0).toFixed(3)} s in 5`); await w.setHour(hour); }
    { const x = s.x, buffer = x.createBuffer(1, x.sampleRate * 1.5, x.sampleRate), take = M.library.take.bind(M.library), starts = []; M.library.take = (k) => (['drums','dakka'].includes(k) ? { buffer, file: 'test' } : take(k)); M.clear(); const at = { x: P.c.p.x + 2, y: 1, z: P.c.p.z }; for (let i = 0; i < 56; i++) { M.slots.get('seam') && (M.slots.get('seam').used = true); bed('seam', i < 9 ? 'drums' : 'dakka', .05, 0, 9000, 'people', 1, at); for (const v of M.active) if (v.slot === M.slots.get('seam') && !v.seen) { v.seen = 1; starts.push([v.end - 1.5, v.end]); } await new Promise((r) => setTimeout(r, 100)); } const gap = starts.slice(1).map((q, i) => Math.abs(q[0] - starts[i][1])); ok('drums hand over to dakka without losing the beat', starts.length > 2 && Math.max(...gap) < .002, `${starts.length} takes, largest gap ${(1e3 * Math.max(...gap)).toFixed(1)} ms`); M.library.take = take; M.clear(); }
    now = 'ride'; P.c.p.set(111.6, 0, 5); P.c.ground = true; listen(1); I.hit.add('Space'); listen(30); const has = (p, ...k) => k.every((q) => heard[p]?.[q]), say = (p) => p + ': ' + Object.keys(heard[p] || {}).join(' ');
    ok('calèche: hooves, wheels, bells', P.boardAction === 9 && has('ride', 'hoof', 'wheels', 'jingle'), say('ride')); ok('the square: its music, its crowd, its stalls', has('halqa', 'gnaoua', 'square') && has('juice', 'press') && presses >= 3 && presses <= 6, [presses + ' strokes of the press in 24 s', say('halqa'), say('stalls'), say('juice'), say('jemaa')].join(' | ')); R.push('note  ' + ['minaret', 'caleche', 'gardens', 'ramparts'].map(say).join(' | '));
    // Exercise the real models, without substituting a synthetic flock or a tree.
    const { PREY } = await import('/src/cat.js');
    P.become('cat'); P.cut=1; I.k.clear(); I.hit.clear();
    const trees=[...new Set([...S.map.values()].flat())].filter(o=>o.bark);
    const tree=trees.find(o=>Math.hypot(o.x,o.z)<320 && o.y-o.y0<4 &&
      !S.stuck(o.x,S.base(o.x,o.z)+.34,o.z+o.r+.32,.23));
    ok('only suitable trees can be climbed',!!tree && trees.every(o=>o.pillar && o.shaft===o.r && o.r>=.19),trees.length+' trees');
    // 59 when climbing came in, 61 since: planting something new must not deal the others out anew
    ok('no climbable tree has been lost',trees.length>=59 && trees.some(o=>Math.hypot(o.x+97.9,o.z-97.5)<1.5),trees.length+' trees');
    if (tree) {
      const {x,z,r,y}=tree;
      P.put(x,S.base(x,z),z+r+.32,0); P.camYaw=0; I.hit.add('Space'); I.k.add('KeyW');
      let held=false, contacts=0;
      const paw=P.cat.onStep;
      P.cat.onStep=(...a)=>{if(c.hold)contacts++;paw(...a)};
      run(4,()=>{if(c.hold)held=true;if(c.leap)I.k.clear()});
      P.cat.onStep=paw; I.k.clear();
      ok('cat grips bark and stands in the fork',held && contacts>1 && c.ground && Math.abs(c.p.y-y)<.05,
        contacts+' contacts, '+f1(c.p.y)+' / '+f1(y)+' m');
    }
    const flocks=w.wild.flocks;
    ok('four feeding flocks',flocks.length===4,flocks.map((f)=>f.name).join(', '));
    for(const f of flocks) {
      const a=f.instanceMatrix.array, wings=f.geometry.attributes.iB;
      const centre=[[27,-47],[91.6,-15.6],[424,-19.5],[-37,127]][flocks.indexOf(f)];
      P.put(centre[0],S.base(...centre),centre[1]+10,0); w.cam.position.copy(c.p);
      for(let j=0;j<20;j++)w.wild.tick(1/60,w.cam);
      let index=-1;
      for(let j=0;j<f.count;j++)if(wings.getY(j)>.9 && Math.hypot(a[16*j+12]-centre[0],a[16*j+14]-centre[1])<5.3){index=j;break}
      ok(f.name+' have birds feeding',index>=0);
      if(index<0)continue;
      const x=a[16*index+12],z=a[16*index+14];
      P.put(x,S.base(x,z),z+4,0); w.cam.position.copy(c.p);
      w.wild.tick(1/60,w.cam);
      const watched=PREY.on;
      const near=[];
      for(let j=0;j<f.count;j++)if(wings.getY(j)>.9 && Math.hypot(a[j*16+12]-x,a[j*16+14]-z)<2)near.push(j);
      P.put(x,S.base(x,z),z,0); w.cam.position.copy(c.p);
      for(let j=0;j<8;j++)w.wild.tick(1/60,w.cam);
      const flying=near.filter(j=>wings.getY(j)<.5).length;
      ok(f.name+' scatter under the cat’s gaze',watched && flying>0,flying+' rising');
    }
    P.become('stork'); w.setHour(10);
    const awake=w.wild.life.storks.find(b=>b.state==='home' && b.clip==='idle');
    ok('a stork is awake in daylight',!!awake);
    if (awake) {
      st.p.copy(awake.p); st.p.x+=7; st.state='fly'; w.cam.position.copy(st.p);
      P.clat(3.2);
      const answering=w.wild.life.storks.find(b=>b.wait>3.7);
      for(let i=0;i<80;i++)w.wild.tick(.05,w.cam);
      ok('a nearby stork answers with the animated bill',answering?.clip==='clatter');
    }
  }],
};
const want = process.argv.slice(2).filter((k) => PARTS[k]), todo = want.length ? want : Object.keys(PARTS), t0 = Date.now(); let pass = 0, bad = 0;
const s = await createServer({ server: { port: +(process.env.PORT || 5196), hmr: false }, logLevel: 'error' }); await s.listen(); const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const one = async (k) => { if (PARTS[k].call) return PARTS[k](k); const [only, f, low = '&q=low'] = PARTS[k], p = await b.newPage({ viewport: { width: 160, height: 100 } }), err = []; p.on('pageerror', (e) => err.push(e.message)); let out; try { await p.goto(s.resolvedUrls.local[0] + `marrakech.html?shot${low}&only=${only}`); await p.waitForFunction('window.__ready || window.__bad', null, { timeout: 130000 }); const body = f.toString().replace(/^async\s*/, '').replace(/^\(\)\s*=>\s*/, ''); out = await p.evaluate(`(async () => { ${HEAD}\n const more = await (async () => ${body})(); return [...R, ...(more || [])]; })()`); } catch (e) { out = [`FAIL  ${k}  ${(e.stack || e.message).split('\n').slice(0, 4).join(' ')}`]; } if (err.length) out.push(`FAIL  ${k}: errors on the page  ` + [...new Set(err)].slice(0, 4).join(' | ')); await p.close(); console.log(`== ${k}, ${((Date.now() - t0) / 1000).toFixed(0)} s\n` + out.join('\n')); for (const l of out) l.startsWith('FAIL') ? bad++ : l.startsWith('pass') && pass++; };
const line = [...todo]; await Promise.all([0, 1, 2].map(async () => { while (line.length) await one(line.shift()); })); console.log(`${pass} pass, ${bad} fail`); await b.close(); await s.close(); process.exit(bad ? 1 : 0);

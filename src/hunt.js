// The stalk. A cat that walks towards birds on the ground goes low and slow by itself; let go and it freezes; run, and it charges. Every few seconds the birds raise their heads: whoever moves then is seen, and the flock is gone. Nothing is ever caught: the prize is how near one gets, and the burst.
// The birds of both cities read HUNT (how near they let it come, whether their heads are up, whether they have had enough) and tell it when they fly.
import { say } from './core/events.js';
export const PREY = { x: 0, y: 0, z: 0, on: false, by: 0 };                                // the nearest bird on the ground, in the world, written by whoever moves the birds (by: which of them)
export const HUNT = { state: '', k: 1, lead: 1, heads: 0, since: 0, wary: 0, flee: 0, charge: 0, rest: 0, d: 99, near: 99, next: 0, count: 0, tell: null, clock: 0, cat: null, wing: 0 };
const H = HUNT, { min, max, abs, hypot, atan2, PI } = Math, lerp = (a, b, t) => a + (b - a) * t, step = (x, a, b) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)), some = (a, b) => a + (b - a) * Math.random();
const go = (s, p, o) => { if (H.state === s) return; H.state = s; say('hunt.' + s, p, o); }, over = (c) => { if (!H.state) return; if (H.state !== 'gone') say('hunt.lost', c.p, { near: H.near }); H.state = ''; H.wary = H.heads = 0; H.near = 99; H.close = false; };
// Once a picture, for the cat that is being played. m: how far the stick is pushed, run: whether it wants to run, free: whether this is a place and a moment for it. Returns the most speed the stalk allows.
export function stalk(dt, c, m, run, free) {
  H.cat = c.p; H.clock += dt; H.flee = max(0, H.flee - dt); H.charge = max(0, H.charge - dt); H.rest = max(0, H.rest - dt); H.since += dt;
  const dx = PREY.x - c.p.x, dz = PREY.z - c.p.z, d = hypot(dx, dz), off = abs(wrap(atan2(-dx, -dz) - c.yaw)), at = H.state !== '', on = free && !H.rest && PREY.on && abs(PREY.y - c.p.y) < 1.2 && d < (at ? 7.4 : 6) && off < (at ? 1.5 : .7); H.d = on ? d : 99;
  if (H.state === 'charge') { H.lead = .30; H.k = 1; if (!H.charge) { H.rest = 2.5; over(c); } return 6.2; }
  if (!on) { H.k = min(1, H.k + dt * .8); H.lead = 1; if (at) over(c); return 9; }
  if (!at) { if (run) return 9; H.next = some(1.6, 2.6); H.wary = 0; H.near = 99; H.count++; H.state = 'see'; say('hunt.see', PREY, { d }); }
  if (run && m > .3 && d < 6) { H.charge = 1.5; go('charge', c.p, { d }); return 6.2; }
  if (m > .05) go('creep', c.p, { d }); else if (H.state === 'creep' && c.v < .12) go('freeze', c.p, { d });
  H.near = min(H.near, d); H.k = max(.36, H.k - dt * .7); H.lead = .6;
  if (!H.close && d < 1.1) { H.close = true; say('hunt.close', PREY, { d }); }
  // heads up, heads down; the nearer it is, the more often they look
  if ((H.next -= dt) < 0) { H.heads ^= 1; H.since = 0; H.next = H.heads ? some(1.0, 1.7) : some(1.7, 3.4) * lerp(.7, 1, step(d, 1.2, 4)); say(H.heads ? 'hunt.alert' : 'hunt.calm', PREY, { d }); }
  const seen = H.heads && H.since > .5; /* half a second to let go; after that no flock is walked up to with its heads up */ H.wary = max(0, H.wary + dt * (c.v < .10 ? -.30 : seen ? (c.v - .06) * lerp(6.4, 3.4, step(d, 1, 5)) : max(0, c.v - .62) * .55)); if (H.wary >= 1) { H.flee = .5; H.wary = 0; }
  return lerp(.46, 1.2, step(d, 2.4, 5.6));
}
// for each bird in the air: told once, as it is nearest, if its wings pass within reach of the cat being played
export function brush(b) { const c = H.cat; if (!c) return; const d = hypot(b.x - c.x, b.y - c.y - .2, b.z - c.z), was = b.nd ?? 99; b.nd = d; if (d < was || was > 1.6 || b.told || H.clock - H.wing < .06) return; b.told = true; H.wing = H.clock; say('birds.wing', b, { k: min(1, max(.1, 1.15 - was / 1.6)) }); }
// a flock leaves the ground: n birds at p. Whether the cat was the reason is told by how it stood to them
export function burst(p, n, cat) {
  say('birds.burst', p, { n, k: min(1, n / 24) }); if (!cat || !H.state) return; const s = H.state, near = min(H.near, H.d); H.state = 'gone'; H.rest = 3; if (near < 6) H.tell?.(near, s === 'charge'); over(cat); }

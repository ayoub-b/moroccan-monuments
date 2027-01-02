import { store } from './pocket.js';
// From one page of a city to the next without setting down: the last picture stays while the next page is built behind it, then the same animal goes on from the same point, with the same heading, speed and sun.
import { HERE, ALL } from './here.js'; import { SISTERS, NAME, move, next, clock } from './city.js';
const $ = (s) => document.querySelector(s), wait = (s) => new Promise((f) => setTimeout(f, s * 1000)), round = (v, n = 2) => +v.toFixed(n), low1 = (t) => t.replace(/^(The|Le|La|Les) /, (m) => m.toLowerCase());
const BOX = { bahia: [-135, 33, -59, 51], badi: [-80, 80, -76, 92] };   // what the palaces cover: a cat is handed over at their walls
// what was sent along: read once and wiped at once, so that an ordinary reload starts at the title
export function arrival() {
  if (!location.hash.startsWith('#x=')) return null; let o = null; try { o = JSON.parse(decodeURIComponent(location.hash.slice(3))); } catch { /* not ours */ } history.replaceState(null, '', location.pathname + location.search); try { sessionStorage.removeItem('cross'); sessionStorage.removeItem('here'); } catch { /* storage is blocked */ }
  const ok = o && SISTERS.some((s) => s.id === o.f) && (o.m === 'cat' || o.m === 'stork') && Number.isFinite(o.h) && Date.now() - o.t < 18e5 && (!o.p || (o.p.length === 3 && o.p.every((v) => Number.isFinite(v) && Math.abs(v) < 5000) && Number.isFinite(o.y))); if (!ok) { lift(true); return null; } return o;
}
export function lift(now) { const c = $('#cross'), H = document.documentElement.classList; if (!c || c.hidden) return; H.remove('crossing'); if (now) { c.hidden = true; return; } c.classList.add('off'); setTimeout(() => { c.hidden = true; c.classList.remove('off'); c.firstElementChild.style.backgroundImage = ''; }, 1500); }
export const rail = (k) => { const b = $('#cross .rail div'); if (b) b.style.transform = `scaleX(${Math.max(.03, Math.min(1, k))})`; };
const words = (ui, id) => { const n = NAME[id]?.[ui.lang] || ''; return `${ui.text().trip} ${low1(n)}`; };
export const label = (ui, id = HERE.id) => { const p = $('#cross p'); if (p) p.textContent = words(ui, id); };
// ---- leaving. keep: go on from here; otherwise the animal is set down at the other monument's own first place
export async function leave(ui, s, keep) {
  const w = ui.w, P = w.player; if (w.leaving || !P || P.mode === 'intro') return false; w.leaving = true;
  if (navigator.onLine === false && !(await globalThis.caches?.has(store(s.part)).catch(() => false))) { w.leaving = false; ui.whisper(ui.text().net, 5); return false; }   // no network, and the next page is not in the pocket
  const m = P.mode, b = m === 'cat' ? P.c : P.s, o = { f: HERE.id, m, h: round(w.hourNow, 3), i: w.dawn ? 1 : w.pick, t: Date.now() };
  const pic = await new Promise((f) => { w.snap = (el) => { try { const k = Math.min(1, 1280 / Math.max(el.width, el.height)), c = document.createElement('canvas'); c.width = Math.round(el.width * k); c.height = Math.round(el.height * k); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); f(c.toDataURL('image/jpeg', .82)); } catch { f(''); } }; setTimeout(() => f(''), 1500); });
  if (keep) { const q = move(HERE.id, s.id, [b.p.x, b.p.y, b.p.z], b.yaw); o.p = q.p.map((v) => round(v)); o.y = round(q.yaw, 3); o.v = round(b.v || 0); if (m === 'stork') o.a = round(b.pitch, 3); if (P.trip) { const t = move(HERE.id, s.id, [P.trip.x, P.trip.y, P.trip.z]).p; o.w = t.map((v) => round(v, 0)); } }
  try { sessionStorage.removeItem('here'); if (pic) sessionStorage.setItem('cross', pic); } catch { /* no room: the next page opens under a plain cover */ }
  const c = $('#cross'); if (c) { if (pic) c.firstElementChild.style.backgroundImage = `url(${pic})`; label(ui, s.id); rail(.03); c.hidden = false; c.classList.add('still'); await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))); } w.dark = true; w.sound?.curtain(true); await wait(.12);
  const u = new URL(s.url, location.href); for (const k of ['q', 'fps', 'only']) { const v = new URLSearchParams(location.search).get(k); if (v !== null) u.searchParams.set(k, v); } u.hash = 'x=' + encodeURIComponent(JSON.stringify(o)); location.replace(u); return true;
}
// ---- arriving: called when the page would otherwise lift its curtain
export async function land(ui, o) {
  const w = ui.w, P = w.player, from = ALL[o.f], put = () => {
    P.become(o.m); if (o.m === 'stork') { const at = o.p || AT(HERE.play.home.s), y = o.p ? o.y : HERE.play.home.s[3], f = Math.tan(o.a || 0) * 40; at[1] = Math.max(at[1], w.solid.top(at[0], at[2], 1e3) + 6); P.air(at, [at[0] - Math.sin(y) * 40, at[1] + f, at[2] - Math.cos(y) * 40]); P.s.v = Math.max(9, Math.min(24, o.v || 11)); if (o.w) P.trip = { x: o.w[0], y: o.w[1], z: o.w[2] }; }
    else { const h = HERE.play.home.c, x = o.p ? o.p[0] : h[0], z = o.p ? o.p[2] : h[2], y = o.p ? o.y : h[3], g = o.p ? P.inn?.(x, z, y) || P.ground(x, z, y) : null, [X, Y, Z] = g || [h[0], h[1], h[2]]; P.put(X, Y, Z, g ? g[3] ?? y : h[3]); } P.cut = 1; };
  w.dark = true; ui.away = true; P.t0 ??= P.t; w.dawn = 0; const hour = clock(o.h, from); w.pick = o.i ?? undefined; w.setHour(hour); ui.hours(o.i); put(); ui.mode(o.m); ui.hint = 0; $('#keys').classList.add('gone'); ui.sing();
  await Promise.race([w.laid, wait(w.shot ? 1 : 100)]); put(); w.dark = false; w.fresh = true; for (let i = 0; i < 4; i++) await new Promise((f) => requestAnimationFrame(f)); put(); await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
  ui.crossing = null; ui.away = false; w.came = performance.now(); lift(P.calm); ui.back();
}
const AT = (h) => [h[0], h[1], h[2]];
// ---- on the way: fetch ahead what the next page will ask for, then hand over
const had = new Set();
export async function ahead(s, low) {
  if (had.has(s.id) || navigator.connection?.saveData || navigator.onLine === false) return; had.add(s.id);
  try { const base = new URL(s.url, location.href), get = async (u) => { const r = await fetch(u, { priority: 'low' }), R = r.body.getReader(); while (!(await R.read()).done); }, t = await (await fetch(base, { priority: 'low' })).text(), D = new DOMParser().parseFromString(t, 'text/html'), L = import.meta.env.DEV ? [] : [...D.querySelectorAll('script[src], link[rel=modulepreload], link[rel=stylesheet], link[rel=preload]')].map((e) => new URL(e.getAttribute('src') || e.getAttribute('href'), base).href);
    for (const f of Object.keys(__SIZES__)) if (f.startsWith(s.id + '/') && (!/\.webp$/.test(f) || f.endsWith('floor.webp') || f.endsWith('_s.webp') === !!low)) L.push(new URL('data/' + f, base).href); const q = [...new Set(L)]; await Promise.all([0, 1, 2].map(async () => { while (q.length) await get(q.shift()); })); }
  catch (e) { console.warn('ahead:', e?.message || e); had.delete(s.id); }
}
export function watch(ui) {
  const w = ui.w, P = w.player; if (!SISTERS.length || w.leaving || ui.away || ui.crossing || !w.ready || P.tour || P.film || P.ferry || P.mode === 'intro') return; if (performance.now() - (w.came || 0) < 5000) return;
  if (P.mode === 'stork') { if (P.s.state !== 'fly') return; const n = next(P.s.p, P.s.yaw); if (!n) return; if (n.left < (w.low ? 260 : 460) && n.ahead > .5) ahead(n.s, w.low); if (n.left < 0 && (n.ahead > .25 || n.d < (n.d - n.left) * .5)) leave(ui, n.s, true); return; }
  if (P.c.v < .3) return; for (const s of SISTERS) { const p = move(HERE.id, s.id, [P.c.p.x, P.c.p.y, P.c.p.z]).p, b = BOX[s.id], d = b ? Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[1]), Math.max(b[2] - p[2], 0, p[2] - b[3])) - 12 : Math.hypot(p[0], p[2]) - 560; if (d < 160) ahead(s, w.low); if (d < 0) leave(ui, s, true); }
}

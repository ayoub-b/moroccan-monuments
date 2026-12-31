// Seen from the air: the name of every other monument of the city over the place where it stands, and at the edge of the picture those that lie to the side or behind. A touch on one sends the stork there; it flies by itself until somebody steers.
import { HERE } from './core/here.js'; import { signs } from './core/city.js';
const HIGH = 24, LOW = 17, touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
export class Signs {
  constructor(ui, places) {
    this.ui = ui; const box = this.box = document.createElement('div'); box.id = 'signs'; document.getElementById('aim').before(box); this.L = signs(places).map((s) => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.innerHTML = '<b></b><small></small><i></i>'; box.append(b); const o = { ...s, el: b, on: false, w: 0, d: 0, x: 0, y: 0, side: 0 }; b.onclick = (e) => { e.preventDefault(); this.go(o); }; return o; }); this.up = false; this.t = 0;
  }
  words() { this.told = null; for (const o of this.L) { o.el.firstChild.textContent = o.name[this.ui.lang]; o.w = 0; o.far = ''; } }
  go(o) { const P = this.ui.w.player; if (P.mode !== 'stork') return; if (P.s.state === 'stand') P.input.leap = true; P.tour = null; const [x, y, z] = o.p; setTimeout(() => { P.trip = { x, y: Math.min(y, 60), z }; }, P.s.state === 'fly' ? 0 : 900); this.ui.back(); }
  off() { if (this.up) { this.up = false; this.box.classList.remove('on'); } }
  tick(dt, me) {
    const { ui } = this, P = ui.w.player, c = ui.w.cam; if (P.mode !== 'stork' || P.tour || P.film || ui.away) return this.off();
    if ((this.t -= dt) <= 0) { this.t = .25; const h = me.y - Math.max(ui.w.solid.base(me.x, me.z), HERE.play.dry); const up = h > (this.up ? LOW : HIGH); if (up !== this.up) { this.up = up; this.box.classList.toggle('on', up); } const q = document.getElementById('hours').getBoundingClientRect(), mid = q.left + q.width / 2 > innerWidth / 2; this.pad = [mid ? 12 : q.right + 8, mid ? innerWidth - Math.max(q.right - 46, 0) + 8 : 12]; } if (!this.up) return; if (this.told !== ui.lang) { this.words(); this.told = ui.lang; }
    const W = innerWidth, H = innerHeight, f = 1 / Math.tan(c.fov * Math.PI / 360), m = c.matrixWorldInverse.elements, small = W < 640, top = small ? 118 : 74, foot = H * (touch ? .60 : .72), taken = [], left = [], right = [];
    for (const o of this.L) {
      const [x, y, z] = o.p, d = Math.hypot(me.x - x, me.z - z), vx = m[0] * x + m[4] * y + m[8] * z + m[12], vy = m[1] * x + m[5] * y + m[9] * z + m[13], vz = m[2] * x + m[6] * y + m[10] * z + m[14]; o.d = d; o.side = 0; o.now = false; if (d < o.r) continue;
      const t = ui.span(Math.hypot(d, me.y - y)); if (t !== o.far) { o.far = t; o.el.children[1].textContent = t; o.w = 0; } o.w ||= o.el.offsetWidth || 90;
      const a = Math.atan2(vx, -vz); if (vz < -1) { const sx = (vx * f / c.aspect / -vz + 1) / 2 * W, sy = (1 - vy * f / -vz) / 2 * H; if (sx > o.w / 2 + this.pad[0] && sx < W - o.w / 2 - this.pad[1]) { o.sx = sx; o.sy = Math.max(top + 40, Math.min(foot, sy)); o.now = true; continue; } } o.a = Math.abs(a); (a < 0 ? left : right).push(o);
    }
    const seen = this.L.filter((o) => o.now).sort((a, b) => a.d - b.d); for (const o of seen) { this.turn(o, 0); let y = o.sy - 26, k = 0; const hit = () => taken.some((q) => Math.abs(q.sx - o.sx) < (q.w + o.w) / 2 + 6 && Math.abs(q.ty - y) < 42); while (k < 3 && hit()) { y -= 43; k++; } if (y < top || hit()) { o.now = false; continue; } o.ty = y; taken.push(o); this.set(o, o.sx, y, 0, Math.max(6, o.sy - y - 16)); }
    const most = small || H < 480 ? 1 : 2, edge = (L, s) => { L.sort((a, b) => a.a - b.a); let y = small ? H * .30 : H * .36, n = 0; for (const o of L) { if (n >= most) break; this.turn(o, s); const x = s < 0 ? this.pad[0] + o.w / 2 : W - this.pad[1] - o.w / 2; for (let k = 0; k < 6 && taken.some((q) => Math.abs(q.sx - x) < (q.w + o.w) / 2 + 6 && Math.abs(q.ty - y) < 45); k++) y += 23; o.now = true; o.sx = x; o.ty = y; taken.push(o); this.set(o, x, y, s, 0); y += 46; n++; } }; edge(left, -1); edge(right, 1);
    for (const o of this.L) if (o.now !== o.on) { o.on = o.now; o.el.classList.toggle('on', o.on); }
  }
  // which way it is drawn, and how wide that makes it: before a place is looked for
  turn(o, side) { if (side === o.was) return; o.was = side; o.el.dataset.side = side < 0 ? 'left' : side > 0 ? 'right' : ''; o.w = o.el.offsetWidth || 90; }
  set(o, x, y, side, stem) { o.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`; if (stem !== o.stem) { o.stem = stem; o.el.lastChild.style.height = side ? '' : `${stem.toFixed(0)}px`; } }
}

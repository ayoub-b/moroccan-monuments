import { ScenePaths } from './audio/geometry.js';
import { Mixer, defaults } from './audio/mixer.js';
import { underground } from './audio/places.js';
import { CatAudio } from './audio/cat.js';
import { Director } from './audio/director.js';
import { listener, clamp, zone, between, loudness } from './audio/space.js';
import { impact } from './audio/depth.js';
import { controls, headphoneSetting } from './audio/controls.js';
import { underfoot } from './site/underfoot.js';
import { HERE } from './core/here.js';
const AT = HERE.sound, marrakech = HERE.city === 'marrakech';
const pawSound = { stone:'pad', earth:'dust', wood:'wood', grass:'grass', marble:'pad', tile:'pad', brick:'pad' };
// Water contacts have their own splash. Preserve the tread of the bottom.
function tread(w,p) {
  const floor=w.acoustics?.ground(p);
  return pawSound[floor] ? floor : underfoot(w,p);
}
export class Sound {
  constructor(world) { this.world = world; this.headphones=headphoneSetting(world); this.levels = defaults(); if (world?.ui) controls(this); this.on = false; this.gain = 1; this.basins = AT.basin ? [AT.basin] : []; }
  start() {
    if (this.x) { this.x.resume().catch(() => {}); return; }
    try { this.x = new AudioContext(); } catch { return; }
    const x = this.x, M = this.m = x.createGain();
    M.gain.value = 0;
    this.paths = new ScenePaths(this.world?.low);
    this.mix = new Mixer(this);
    this.director = new Director(this);
    this.catAudio = new CatAudio(this);
    this.off ??= !!this.world?.ui?.quiet;
    this.volume();
    // iOS may leave the context interrupted after a call or a route change.
    // Retry on a real gesture without creating another graph or unmuting the user.
    const recover=()=>{
      if (!document.hidden && !this.off && !this.dark &&
          (x.state==='interrupted' || x.state==='suspended')) x.resume().catch(()=>{});
    };
    window.addEventListener('online', () => this.mix.library.online());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) x.suspend().catch(()=>{});
      else recover();
    });
    this.recover = recover;
    for(const event of ['pointerup','keydown']) document.addEventListener(event,recover,{passive:true});
    const cp = x.createDynamicsCompressor();
    if (AT.compressor) for (const [k,v] of Object.entries(AT.compressor)) cp[k].value = v;
    const floor = x.createBiquadFilter();
    floor.type = 'highpass'; floor.frequency.value = 58; floor.Q.value = -3;
    // whatever comes together at once, the loudspeaker is never driven past its end
    const end = this.end = x.createDynamicsCompressor(); for (const [k,v] of Object.entries({ threshold: -5, knee: 2, ratio: 20, attack: .001, release: .12 })) end[k].value = v;
    M.connect(cp).connect(floor).connect(end).connect(x.destination);
    this.on = true;
    if (this.mix.wet) this.room(x, this.mix.wet, M);
    else this.room(x, M, cp);
    const n = x.createBuffer(2, x.sampleRate * 4, x.sampleRate); for (let c = 0; c < 2; c++) { const d = n.getChannelData(c); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = .985 * b + .15 * w; d[i] = b * .55 + w * .12; } } this.noise = n;
    const layer = (type, f, q, g) => { const s = x.createBufferSource(); s.buffer = n; s.loop = true; s.loopStart = Math.random(); s.loopEnd=3.12+Math.random()*.87; const F = x.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const G = x.createGain(); G.gain.value = g; const side=x.createStereoPanner(); s.connect(F).connect(G).connect(side).connect(this.mix.buses.world); s.start(); return { F, G, side }; };
    this.wind = layer('bandpass', 380, .5, .0); this.rush = layer('highpass', 2200, .3, 0); this.city = layer('lowpass', 210, .4, .025); this.fount = layer('bandpass', 1900, .6, 0); this.sea = layer('lowpass', 480, .3, 0); this.palm = layer('bandpass', 4300, .5, 0); this.tyre = layer('bandpass', 720, .45, 0); this.rail = layer('bandpass', 310, 1.6, 0); this.next = 2;
  }
  // the air of the place: stone walls answer in the sunken court and inside the mausoleum, hardly at all in the open
  room(x, from, to) {
    const L = x.sampleRate * 1.9 | 0, I = x.createBuffer(2, L, x.sampleRate), C = x.createConvolver(), G = this.echo = x.createGain(), H = x.createBiquadFilter(); H.type = 'highpass'; H.frequency.value = 330; G.gain.value = 0;
    for (let c = 0; c < 2; c++) { const d = I.getChannelData(c); let lp = 0; for (let i = 0; i < L; i++) { const t = i / x.sampleRate, k = .75 * Math.exp(-t * 5); lp += (Math.random() * 2 - 1 - lp) * (.12 + k); d[i] = t < .011 ? 0 : lp * Math.exp(-t * 3.4); } for (const [a, g] of [[.017, .5], [.029, .38], [.043, .3], [.061, .2]]) d[(a + c * .003) * x.sampleRate | 0] += g; }
    C.buffer = I; from.connect(H).connect(C).connect(G).connect(to);
    // Short, directional returns from opposing walls, independent of the late tail.
    this.returns = [-.67,.67].map((pan) => {
      const d = x.createDelay(.3), side = x.createStereoPanner(), gain = x.createGain();
      side.pan.value = pan; gain.gain.value = 0;
      const tone=x.createBiquadFilter();
      tone.frequency.value=12000;
      H.connect(d).connect(tone).connect(gain).connect(side).connect(to);
      return {d,gain,side,tone};
    });
  }
  // crickets in the gardens after sunset: each one keeps its own pitch, place and rhythm
  crickets(dt, night, P) {
    if (marrakech && this.mix.sounding('nightfall')) return;
    this.bugs ||= Array.from({ length: 2 }, (_, i) => ({ x: AT.bugs[i][0], y: 0, z: AT.bugs[i][1], f: 3900 + 210 * i + 90 * Math.random(), r: .62 + .09 * i, t: Math.random() * 2 }));
    if (night < .35) return; for (const b of this.bugs) { if ((b.t -= dt) > 0) continue; b.t = b.r * (.92 + .16 * Math.random()) * (Math.random() < .06 ? 6 : 1); const { d, pan } = this.from(b), g = .013 * Math.min(1, (night - .35) * 2) / (1 + (d / 22) ** 2); if (g < .0012) continue; const x = this.x, o = this.side(pan, 1.2, 'animals'), t = x.currentTime + .01, s = x.createOscillator(), G = x.createGain(); s.frequency.value = b.f; G.gain.setValueAtTime(0, t); for (let k = 0; k < 4; k++) { G.gain.linearRampToValueAtTime(g, t + k * .034 + .010); G.gain.linearRampToValueAtTime(g * .05, t + k * .034 + .030); } G.gain.linearRampToValueAtTime(0, t + .15); s.connect(G).connect(o); s.start(t); s.stop(t + .17); }
  }
  // the town close by: talk and cups at the cafe, tyres on the road, the tram. Positions come from the city (sound.places)
  town(dt, c, indoors, night) {
    const p = this.places, t = this.x.currentTime; if (!p) return; const near = (l) => { let d = 1e9; for (const q of (typeof l === 'function' ? l() : l) || []) d = Math.min(d, Math.hypot(q[0] - c.x, q[1] - c.y, q[2] - c.z)); return d; };
    if (!indoors && (this.look = (this.look || 0) - dt) < 0) { this.look = .2; const a = near(p.cars), b = near(p.tram); this.tyre.G.gain.setTargetAtTime(.085 * (1-(this.director.gardenDepth || 0)) / (1 + (a / 7) ** 2), t, .3); this.rail.G.gain.setTargetAtTime(.087 * clamp((p.motion?.speed ?? 9.5)/9.5) / (1 + (b / 12) ** 2), t, .4); }
    if (indoors || !p.cafe || this.world?.guests === false || this.mix.sounding('voices') || this.director.time < this.director.quietUntil) return; const q = { x: p.cafe[0], y: p.cafe[1] + 1, z: p.cafe[2] }, { d, pan } = this.from(q), g = (night > .5 ? .6 : 1) * this.director.cafeGain; if (g < .02) return;
    this.talk ||= Array.from({ length: 4 }, (_, i) => ({ t: Math.random() * 2, f: [104, 128, 176, 205][i], n: 0, s: (i - 1.5) * .22 }));
    for (const v of this.talk) { if ((v.t -= dt) > 0) continue; if (v.n <= 0) { v.n = 3 + (Math.random() * 9 | 0); v.t = .6 + Math.random() * 2.6; v.m = .9 + .25 * Math.random(); continue; } v.n--; const l = .07 + .10 * Math.random(); v.t = l + .03 + .05 * Math.random(); const x = this.x, a = t + .01, o = x.createOscillator(), F = x.createBiquadFilter(), H = x.createBiquadFilter(), G = x.createGain(), w = this.side(Math.max(-1, Math.min(1, pan + v.s)), 1, 'people'); o.type = 'sawtooth'; const f = v.f * v.m * (.9 + .22 * Math.random()); o.frequency.setValueAtTime(f, a); o.frequency.linearRampToValueAtTime(f * (.88 + .16 * Math.random()), a + l); F.type = 'bandpass'; F.frequency.value = 360 + 520 * Math.random(); F.Q.value = 2.4; H.type = 'lowpass'; H.frequency.value = 1300; G.gain.setValueAtTime(0, a); G.gain.linearRampToValueAtTime(.085 * g, a + l * .3); G.gain.linearRampToValueAtTime(0, a + l); o.connect(F).connect(H).connect(G).connect(w); o.start(a); o.stop(a + l + .02); }
    if ((this.cup = (this.cup ?? 1) - dt) < 0) { this.cup = 1.4 + Math.random() * 6; const x = this.x, w = this.side(pan + (Math.random() - .5) * .3, 2, 'people'), f = 2700 + 1500 * Math.random(); for (const [k, m] of [[1, .05], [2.41, .022]]) { const o = x.createOscillator(), G = x.createGain(); o.frequency.value = f * k; G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(m * g, t + .003); G.gain.exponentialRampToValueAtTime(.00005, t + .16); o.connect(G).connect(w); o.start(t); o.stop(t + .2); } }
  }
  // swifts screaming round the tower in the warm hours: a thin, falling, trembling note that passes over
  swift(p) {
    const { d } = this.from(p), g = .020 / (1 + (d / 40) ** 2);
    if (g < .0015) return;
    if (marrakech) {
      // Fly around the tower in world space so turning the head still works.
      const angle = between(0,2*Math.PI), at = { x:p.x+11*Math.sin(angle), y:p.y, z:p.z+11*Math.cos(angle) };
      const v = this.mix.play('swift',5*g,this.from(at).pan,{at,cutoff:14500/(1+d/68),priority:1});
      if (v) {
        this.swiftPass = {at,p,angle,turn:Math.random()<.5 ? -1.6 : 1.6,start:this.x.currentTime,end:v.end};
        return;
      }
    }
    const x = this.x, t = x.currentTime + .01, l = .55 + .5 * Math.random(), o = this.side(0, 3), s = x.createOscillator(), m = x.createOscillator(), M = x.createGain(), G = x.createGain(), a = Math.random() < .5 ? -1 : 1; o.pan.setValueAtTime(-.8 * a, t); o.pan.linearRampToValueAtTime(.8 * a, t + l); s.type = 'triangle'; s.frequency.setValueAtTime(5200, t); s.frequency.linearRampToValueAtTime(5700, t + l * .3); s.frequency.linearRampToValueAtTime(4300, t + l); m.frequency.value = 34; M.gain.value = 420; m.connect(M).connect(s.frequency); G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(g, t + l * .35); G.gain.linearRampToValueAtTime(0, t + l); s.connect(G).connect(o); s.start(t); m.start(t); s.stop(t + l); m.stop(t + l); }
  // the flag on its mast cracks when the breeze takes it
  flap(p) { const { d, pan } = this.from(p), g = .30 / (1 + (d / 7) ** 2); if (g < .004) return; const o = this.side(pan, 2, 'world'), n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) this.burst(420 + 260 * Math.random(), .9, g * (.5 + .5 * Math.random()), .006, .07, 'bandpass', 190, o, i * .13 + Math.random() * .04); }
  level(group,value) {
    if (!Object.hasOwn(this.levels,group) || !Number.isFinite(value)) return;
    this.levels[group] = clamp(value);
    this.mix?.level(group,this.levels[group]);
    try { localStorage.setItem(HERE.levels,JSON.stringify(this.levels)); } catch { /* private browsing */ }
  }
  // how long the sound takes from here to the ear: next to nothing by wire, up to a quarter of a second through the air. Gestures wait for it, planned sounds leave earlier by as much
  get latency() { const l = HERE.city === 'marrakech' ? this.x?.outputLatency : 0; return l > .04 && l < 1 ? Math.min(.35,Math.round(l*50)/50) : 0; }
  mute(v) { this.off = v; this.volume(); }
  curtain(dark) {
    if (this.dark === dark) return;
    this.dark = dark;
    this.volume();
  }
  volume() {
    if (!this.x) return;
    const t = this.x.currentTime, quiet = this.off || this.dark;
    if (quiet) { this.catAudio?.reset(); this.mix.clear(); this.director.resetContacts(); }
    else this.recover?.();
    this.m.gain.cancelScheduledValues(t);
    this.m.gain.setTargetAtTime(quiet ? 0 : 1.6,t,quiet ? .045 : .16);
  }
  paper() { this.mix?.play('paper',.15,0,{group:'interface',priority:3,rate:1.26}); }
  env(a, p, g, d, w = 0) { const t = this.x.currentTime + w; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + p); a.gain.exponentialRampToValueAtTime(.0008, t + p + d); }
  burst(f, q, g, p, d, type = 'bandpass', f2, out = this.mix?.buses.animals, w = 0) { if (!this.x || this.off || this.dark) return; if (out === this.mix?.buses.animals) g = loudness(g, 'animals'); const x = this.x, s = x.createBufferSource(); s.buffer = this.noise; const F = x.createBiquadFilter(), G = x.createGain(); F.type = type; F.frequency.value = f; if (f2) F.frequency.setValueAtTime(f, x.currentTime + w), F.frequency.exponentialRampToValueAtTime(f2, x.currentTime + w + p + d); F.Q.value = q; this.env(G, p, g, d, w); s.connect(F).connect(G).connect(out); s.start(x.currentTime + w, Math.random() * 3, p + d + .1); }
  // where a sound comes from: distance, and -1 (left) .. 1 (right) as the camera looks
  from(p) { const e = this.ear; if (!e) return { d: 20, pan: 0 }; const dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z, d = Math.hypot(dx, dy, dz); return { d, pan: Math.max(-.9, Math.min(.9, (dx * e.rx + dz * e.rz) / Math.max(d, 1.2) * .85)) }; }
  side(pan, life, group = 'animals') { const o = this.x.createStereoPanner(); o.pan.value = clamp(pan,-1,1); o.connect(this.mix.buses[group]); if (life) setTimeout(() => o.disconnect(), life * 1000); return o; }
  // the stork's own noises: at full strength for whoever flies it, otherwise fading with the distance from the listener
  near(p) { if (!p) return .8; const g = 1 / (1 + (this.from(p).d / 3.5) ** 2); return g < .03 ? 0 : g * .24; }   // someone else's wings stay in the background
  whoosh(p) { const g = this.near(p); if (g) this.mix?.play('feather',g*.36,p ? this.from(p).pan : 0,{at:p}); if (g) this.burst(260, .7, .9 * g, .09, .32, 'bandpass', 120); }
  storkTread() {
    const w = this.world, P = w?.player, p = P?.s.base;
    if (P?.s.ferry) return 'wood';
    if (!p || p.y-P.stork.footOffset > w.solid.base(p.x,p.z)+.1) return 'stone';
    const kind = w.land.tread(p.x,p.z);
    return kind === 'earth' ? 'dust' : kind;
  }
  storkStep(leg) {
    const P = this.world.player;
    if (P.mode !== 'stork' || P.s.state !== 'stand' || this.off || this.dark) return;
    const strength = clamp((P.s.gv || 0)/P.stork.walkSpeed);
    if (strength < .04) return;
    this.mix.play(this.storkTread(),.055+.065*strength,leg ? -.1 : .1,
      {rate:between(1.02,1.18),cutoff:7800,fade:.003});
  }
  thump(p) {
    const g = this.near(p);
    if (!g) return;
    const pan = p ? this.from(p).pan : 0;
    impact(this,'animals',pan,118,.071*g,.19);
    const kind = marrakech ? this.storkTread() : this.world?.player?.s.ferry ? 'wood' : 'stone';
    this.mix?.play(kind,g*.33,pan,{rate:.76});
    this.burst(150,.8,.7*g,.01,.16,'lowpass');
  }
  onBranch(p) {
    return this.world.solid.near(p.x,p.z).some(o=>o.bark && Math.abs(o.y-p.y)<.08 &&
      Math.hypot(p.x-o.x,p.z-o.z)<o.r+.06);
  }
  pat() {
    if (marrakech && this.mix) {
      const w = this.world, c = w.player.c;
      if (w.player.mode !== 'cat') return;
      // The launch is a light push. The heavier landing follows the new surface.
      const bark = c.hold?.o.bark || this.onBranch(c.p);
      if (bark && this.mix.play('bark',c.ground ? .099 : .085,0,{rate:between(.82,.98),cutoff:4500})) return;
      const kind = c.hold ? 'claw' : pawSound[tread(w,c.p)];
      if (this.mix.play(kind,c.ground ? .14 : .079,0,{rate:c.ground ? .88 : 1.16,cutoff:6500,fade:.004})) return;
    }
    this.burst(520,.8,.16,.005,.06,'lowpass');
  }
  wing(k = 1, p) { const g = this.near(p); if (g) this.mix?.play('wing',g*(.14+.13*k),p ? this.from(p).pan : clamp((this.world?.player?.s.bank||0)*.46,-.55,.55),{rate:between(.88,.96)+.12*clamp(k),at:p}); if (g) this.burst(230 + 60 * k, .7, (.35 + .5 * Math.min(1.3, k)) * g, .08, .30, 'bandpass', 115); }   // one beat
  splash(v) {
    this.wetSteps = 7;
    const k = Math.min(1, .35 + v * .25);
    if (marrakech && this.mix?.play('splash',.18*k,between(-.12,.12),{rate:v ? between(.93,1.15) : 1.28})) return;
    this.burst(900 + 900 * Math.random(), 1.1, .030 * k, .004, .09, 'bandpass', 420); this.burst(2600 + 1500 * Math.random(), 1.6, .013 * k, .012, .13, 'bandpass', 1500, undefined, .03); }
  lap() {
    if (this.x && !(this.lastLap > this.x.currentTime)) {
      this.lastLap = this.x.currentTime + .32;
      if (marrakech) this.mix.play('lap',.17,0,{rate:between(1.15,1.26)});
      else this.mix.play('lap',.21);
    } this.burst(1500 + 500 * Math.random(), 3.2, .020, .003, .030, 'bandpass', 800); this.burst(620 + 160 * Math.random(), 4, .012, .002, .028, 'bandpass', 330, undefined, .035); }
  deck() {
    impact(this,'animals',-.08,between(93,112),.073,.245);
    impact(this,'animals',.17,178,.026,.125,.047);
    this.mix?.play('wood',.31,0,{rate:between(.82,1)});
    if (!this.world?.player?.ferry?.gait) this.mix?.play('hull',.105,.13,{group:'world',rate:between(.82,.93),cutoff:3700});
    this.burst(210,1.2,.26,.004,.12,'lowpass');
  }
  // A cat puts its feet down softly: a dull touch of the pad with no note in it, and over it the little noise of what it treads on.
  // Nothing narrow round 1 kHz here: a short knock at that height is heard as wood
  paw(leg,v) {
    const w = this.world, p = w?.player?.c.p;
    if (marrakech) {
      if (w.player.mode !== 'cat') return;
      const c = w.player.c;
      if (c.hold) return this.grip(leg,c.hold.v,leg>1 ? .05 : .087,c.hold.o.bark);
      if (!c.ground) return;
      // Contacts on the same frame are a single soft impact at cat scale.
      if (this.x && this.x.currentTime < this.pawUntil) return;
      if (this.x) this.pawUntil=this.x.currentTime+.046;
    }
    const kind = marrakech && p && this.onBranch(p) ? 'wood' : p && w.solid ? tread(w,p) : 'stone';
    const pan = leg & 1 ? -.09 : .09;
    const k = (leg > 1 ? .8 : 1) * (.62 + .13 * Math.min(v,5)) * between(.8,1.15);
    if (this.wetSteps > 0) {
      this.burst(1700+Math.random()*800,1.3,.003*this.wetSteps--,.004,.055,'bandpass',680);
    }
    if (marrakech && (kind === 'earth' || pawSound[kind]==='pad')) {
      const cutoff={earth:6100,marble:3900,tile:3300,brick:2100}[kind] ?? 2600;
      if (this.mix?.play(pawSound[kind],(kind==='earth' ? .056 : .034)*k,pan,{rate:between(.97,1.13),cutoff,fade:.007})) return;
    }
    if (kind==='wood') {
      impact(this,'animals',pan*1.8,between(143,171),.014,.09);
      this.mix?.play('wood',.052*k,pan,{rate:between(1.13,1.35),cutoff:3400});
      return;
    }
    this.burst(between(170,210),.5,.034*k,.007,.055,'lowpass',90);
    if (kind==='grass') this.mix?.play('grass',.058*k,pan,{rate:between(1,1.25),cutoff:5200});
    else if (kind==='earth') {
      this.mix?.play('grass',.022*k,pan,{rate:between(.72,.86),cutoff:2300});
      this.burst(between(2100,2900),.4,.0180*k,.012,.06,'bandpass',1500);
    } else this.burst(between(3300,4300),.4,.0190*k,.005,.030,'bandpass',2500);
  }
  grip(leg,v,gain,bark=false) {
    if (!this.x || this.off || this.dark || this.x.currentTime < this.nextGrip) return;
    const down = v < 0;
    this.nextGrip = this.x.currentTime+.084;
    if (bark && this.mix.play('bark',gain,leg&1 ? -.13 : .13,
      {rate:between(.91,1.08)*(down ? .84 : 1),cutoff:down ? 2600 : 4900,fade:.003})) return;
    this.mix.play('claw',gain,leg&1 ? -.13 : .13,
      {rate:between(.97,1.07)*(down ? .86 : 1+.08*v),cutoff:down ? 3600 : 6800,fade:.003});
  }
  // On a ledge the forepaws catch as the body starts forward. The hind
  // paws only scrape a high face. Read normalized animation time directly.
  scramble(c) {
    const leap=c.leap;
    if (leap !== this.leap) { this.leap=leap; this.grips=0; }
    if (!leap) return;
    const rise=leap.b.y-leap.a.y;
    if (this.grips===0 && leap.t>=.42 && rise>.42) {
      this.grip(0,1,.095);
      this.grips++;
    } else if (this.grips===1 && leap.t>=.74 && rise>.94) {
      this.grip(3,.6,.052);
      this.grips++;
    }
  }
  claw() {
    // The climbing rig already calls paw() on each actual contact.
    if (marrakech && this.world.player.c.hold) return;
    this.mix?.play('claw',.13); this.burst(2300 + 900 * Math.random(), 1.6, .045, .002, .05); this.burst(620, 1, .03, .003, .05); }   // claws in soft stone
  steps(dt, v) { this.st = (this.st || 0) + dt * (2.2 + v * 1.7); if (this.st > 1) { this.st = 0; this.burst(900 + Math.random() * 500, 1.2, .025, .003, .04); } }
  // one knock for every time the mandibles really meet (stork.clacks). With the head right back the throat pouch rings: louder, lower and longer; as it comes forward the sound turns dry and slows down
  clatter(dt, p, c, stork = this.mine) {
    if (!stork) return; const n = stork.clacks || 0, h = stork.throat || 0, k = this.heard ||= new WeakMap(); let e = k.get(stork); if (!e) k.set(stork, e = { n }); const m = Math.min(3, n - e.n); e.n = n; if (!this.x || this.off || this.dark || m < 1) return; const { d, pan } = this.from(p); let out; const g = 1.35 * (.5 + .5 * h) / (1 + d * .11);
    for (let i = 0; i < m; i++) {
      const w = i * dt / m + Math.random() * .006, j = .94 + .12 * Math.random();
      // One strike per animated contact. The throat lowers the contact tone.
      if (marrakech && this.mix.play('bill',.24*g,pan,{at:p,wait:w,rate:j*(1.09-.22*h),
        priority:stork===this.mine ? 2 : 1,fade:.002,cutoff:13000/(1+d/32)})) continue;
      out ||= this.side(pan,.55);
      this.burst((1720 - 640 * h) * j, 5 + 5 * h, g, .001, .022 + .030 * h, 'bandpass', 0, out, w); this.burst(2900 * j, 4, g * (.55 - .25 * h), .0008, .014, 'bandpass', 0, out, w); this.burst(520 * j, 6, g * .55 * h, .002, .05, 'bandpass', 0, out, w); }
  }
  // a flock going up: the wings strike each other above the back for the first few beats, then only whirr
  claps(p, n = 20) {
    if (!this.x || this.off || this.dark) return; const { d, pan } = this.from(p), g = .30 / (1 + (d * .16) ** 1.6); if (g < .006) return; if (d<12) this.director.settle(2); this.mix.play('flock',g*.26,pan,{at:p}); const o = [-.25, 0, .25].map((s) => this.side(Math.max(-1, Math.min(1, pan + s)), 4));
    for (let i = 0; i < n * 2; i++) { const w = .04 + Math.random() * .30 + (i / (n * 2)) ** 1.3 * .85, k = 1 - w * .6; this.burst(900 + 900 * Math.random(), 1.1, .55 * g * k * (.5 + .5 * Math.random()), .0012, .020 + .015 * Math.random(), 'bandpass', 0, o[i % 3], w); }
    for (let b = 0; b < 17; b++) { const w = .10 + b * .112 + Math.random() * .02; this.burst(520 + 240 * Math.random(), .8, .26 * g * Math.exp(-b * .12), .025, .055, 'bandpass', 260, o[b % 3], w); }
  }
  // oo-rroo-coo, close to a feeding flock
  coo(p) {
    if (this.catAudio?.alert) return;
    if (!this.x || this.off || this.dark) return; const { d, pan } = this.from(p), g = .085 / (1 + (d / 4.5) ** 2); if (g < .003) return; if (this.mix.play('coo',g*2,pan,{at:p})) return; const x = this.x, t = x.currentTime + .02, o = this.side(pan, 3), F = x.createBiquadFilter(), f0 = 290 + 60 * Math.random(); F.type = 'lowpass'; F.frequency.value = 620; F.Q.value = 1.4;
    this.cooGain = x.createGain();
    F.connect(this.cooGain).connect(o);
    for (const [a, l, f1, f2, roll, k] of [[0, .30, .92, 1.10, 0, .6], [.36, .62, 1.18, 1.02, 1, 1], [1.06, .34, 1.0, .86, 0, .75]]) { const s = x.createOscillator(), G = x.createGain(), A = x.createGain(); s.type = 'triangle'; s.frequency.setValueAtTime(f0 * f1, t + a); s.frequency.linearRampToValueAtTime(f0 * f2, t + a + l); G.gain.setValueAtTime(0, t + a); G.gain.linearRampToValueAtTime(g * k, t + a + .07); G.gain.setValueAtTime(g * k, t + a + l * .6); G.gain.linearRampToValueAtTime(0, t + a + l); if (roll) { const r = x.createOscillator(), R = x.createGain(); r.frequency.value = 23; R.gain.value = .45; A.gain.value = .55; r.connect(R).connect(A.gain); r.start(t + a); r.stop(t + a + l); } s.connect(A).connect(G).connect(F); s.start(t + a); s.stop(t + a + l + .02); }
  }
  // the sparrows in the nest: one to three hoarse little notes that rise and fall within a tenth of a second
  cheep(p) {
    if (!this.x || this.off || this.dark) return; const { d, pan } = this.from(p), g = .030 / (1 + (d / 5) ** 2); if (g < .0015) return; const x = this.x, o = this.side(pan, 2), n = 1 + (Math.random() * 2.6 | 0), f = 3300 + 700 * Math.random(); let a = x.currentTime + .01;
    for (let i = 0; i < n; i++) { const l = .055 + .045 * Math.random(), s = x.createOscillator(), G = x.createGain(), m = x.createOscillator(), M = x.createGain(); s.type = 'triangle'; s.frequency.setValueAtTime(f * .80, a); s.frequency.linearRampToValueAtTime(f * (1.18 + .1 * Math.random()), a + l * .35); s.frequency.linearRampToValueAtTime(f * .72, a + l); m.frequency.value = 170; M.gain.value = 260; m.connect(M).connect(s.frequency); G.gain.setValueAtTime(0, a); G.gain.linearRampToValueAtTime(g, a + .008); G.gain.setValueAtTime(g, a + l * .6); G.gain.linearRampToValueAtTime(0, a + l); s.connect(G).connect(o); for (const q of [s, m]) { q.start(a); q.stop(a + l + .01); } a += l + .05 + .09 * Math.random(); }
  }
  // a gull somewhere over the water: a few falling cries, dulled by the distance and answered by the cliff
  gull(k,at={x:230,y:-10,z:-190}) {
    if (!this.x || this.off || this.dark) return;
    if (this.mix.play('gull',.14*k,this.from(at).pan,{at})) return;
    const x = this.x, o = this.side(this.from(at).pan * .8 + (Math.random() - .5) * .3, 7), F = x.createBiquadFilter(), F2 = x.createBiquadFilter(), D = x.createDelay(1), E = x.createGain(); F.type = 'bandpass'; F.frequency.value = 1500; F.Q.value = 1.1; F2.type = 'lowpass'; F2.frequency.value = 2300; D.delayTime.value = .31; E.gain.value = .28; F.connect(F2); F2.connect(o); F2.connect(D); D.connect(E); E.connect(o); let a = x.currentTime + .02; const n = 3 + (Math.random() * 4 | 0), f = 760 + 120 * Math.random();
    for (let i = 0; i < n; i++) { const l = i ? .24 + .05 * Math.random() : .52, s = x.createOscillator(), G = x.createGain(), q = f * (1 - i * .025); s.type = 'sawtooth'; s.frequency.setValueAtTime(q * .85, a); s.frequency.linearRampToValueAtTime(q * 1.42, a + l * .28); s.frequency.linearRampToValueAtTime(q * .92, a + l); G.gain.setValueAtTime(0, a); G.gain.linearRampToValueAtTime(.030 * k * (1 - i * .08), a + .04); G.gain.setTargetAtTime(0, a + l * .55, l * .16); s.connect(G).connect(F); s.start(a); s.stop(a + l + .1); a += l + .09; }
  }
  chime() { if (!this.x || this.off || this.dark) return; if (this.mix.play('tile',.27,0,{group:'interface',priority:3})) return; const x = this.x; [659, 988].forEach((f, i) => { const o = x.createOscillator(), g = x.createGain(), t = x.currentTime + i * .11; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + .9); o.connect(g).connect(this.mix.buses.interface); o.start(t); o.stop(t + 1); }); }   // a place has been found
  meow() { if (!this.x || this.off || this.dark) return;
    const now = this.x.currentTime;
    if (now < this.voiceUntil) return this.voiceUntil-now;
    this.calls = now - this.lastCall < 3 ? this.calls + 1 : 0;
    this.lastCall = now;
    if (this.calls > 4 && Math.random() < .55) return;
    const opts = {priority:3,rate:between(.97,1.05)};
    if (marrakech) opts.at=this.world.player.c.p;
    const trill = marrakech && this.calls === 1 && this.mix.play('trill',.38,0,opts);
    const voice = trill || this.mix.play(this.calls === 2 ? 'call' : 'meow',.45,0,opts);
    this.voiceUntil = voice?.end ?? now + .71;
    if (voice) { this.director.call(); return this.voiceUntil-now; }
    const x = this.x, t = x.currentTime, o = x.createOscillator(), G = x.createGain(), F = x.createBiquadFilter(), F2 = x.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(430, t); o.frequency.linearRampToValueAtTime(690, t + .16); o.frequency.linearRampToValueAtTime(610, t + .38); o.frequency.linearRampToValueAtTime(400, t + .68); F.type = 'bandpass'; F.Q.value = 3.2; F.frequency.setValueAtTime(700, t); F.frequency.linearRampToValueAtTime(1750, t + .2); F.frequency.linearRampToValueAtTime(800, t + .65); F2.type = 'lowpass'; F2.frequency.value = 3200; G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(.2, t + .07); G.gain.setValueAtTime(.2, t + .4); G.gain.linearRampToValueAtTime(0, t + .7); o.connect(F).connect(F2).connect(G).connect(this.mix.buses.animals); o.start(); o.stop(t + .75); }
  chirp(k) { const x = this.x, t = x.currentTime, pan = x.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - .8; const G = x.createGain(); G.connect(pan).connect(this.mix.buses.animals); G.gain.value = .02 + Math.random() * .022; const n = k ? 1 : 3 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) { const o = x.createOscillator(), g = x.createGain(), a = t + i * .11, f = k ? 5200 : 2900 + Math.random() * 900; o.frequency.setValueAtTime(f, a); o.frequency.linearRampToValueAtTime(f * (k ? .82 : 1.25), a + (k ? .5 : .05)); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(1, a + .015); g.gain.linearRampToValueAtTime(0, a + (k ? .55 : .08)); if (k) { const l = x.createOscillator(), lg = x.createGain(); l.frequency.value = 46; lg.gain.value = 420; l.connect(lg).connect(o.frequency); l.start(a); l.stop(a + .6); } o.connect(g).connect(G); o.start(a); o.stop(a + .6); } }
  update(dt, P, night, sceneTime) {
    this.mine = P.stork;
    this.ear = listener(P,this.ear);
    if (!this.x || this.off || this.dark) return;
    if (marrakech) {
      if (P.mode==='cat') this.scramble(P.c);
      if (P.stork) P.stork.onStep ??= leg => this.storkStep(leg);
      const f = this.swiftPass;
      if (f && f.end > this.x.currentTime) {
        const angle = f.angle + (this.x.currentTime-f.start)*f.turn;
        f.at.x = f.p.x + 11*Math.sin(angle);
        f.at.z = f.p.z + 11*Math.cos(angle);
      } else this.swiftPass = null;
    }
    this.catAudio.update(P);
    this.director.frame(dt,P,night,sceneTime);
    const t = this.x.currentTime, st = P.mode === 'stork' && P.s.state !== 'stand',
      v = st ? P.s.v : 0, c = this.ear, y = c.y, s = (a,b) => a.setTargetAtTime(b,t,.25);
    const walls=this.walls || {cover:0,left:0,right:0};
    const bank=st ? clamp(P.s.bank||0,-1,1) : 0;
    s(this.wind.side.pan,-bank*.37);
    s(this.rush.side.pan,bank*.54);
    const brake=st ? clamp((P.s.brake||0)+(P.s.flare ? .5 : 0)) : 0;
    s(this.rush.F.frequency,2350-1370*brake+350*Math.abs(bank));
    const soaring = marrakech && this.mix.sounding('soar');
    const air = marrakech ? (soaring ? .47 : .74) : 1;
    s(this.wind.G.gain,air*(1-.65*walls.cover)*((this.director.place ? .008 : .034) + Math.min(.11,v*v*.00028) + clamp(y,0,120)*.0004 + this.environment.wind*(this.director.place ? .010 : .042)));
    s(this.wind.F.frequency,260+v*26);
    s(this.rush.G.gain,(Math.max(0,v-10)*.0017+brake*.026)*(soaring ? .24 : 1));
    const rumble = marrakech ? (this.mix.sounding('avenue') ? .003 : .008) : .016;
    s(this.city.G.gain,(1-.69*walls.cover)*rumble*this.environment.traffic*Math.max(.25,1-Math.max(0,y)/260));
    const g = this.director.basinGain;
    s(this.fount.G.gain,g*(1-.58*walls.cover)*(this.mix.sounding('fountain') || this.mix.sounding('water') ? .28 : 1));
    const coast = AT.coast(c,clamp);
    s(this.sea.G.gain,marrakech ? 0 : .004+.052*coast+.018*(this.director.bankGain || 0));
    const room = zone(P,c,this.places?.bridge,walls), indoors = room === 'hall';
    const vault = HERE.id==='badi' && underground(P.solid,c);
    const [wet,delay] = vault ? [.50,.054] : {open:[this.mix.wet ? .085 : .028,.018],
      square:[.14,.122],rampart:[.24,.052],lane:[.30,.017],
      hall:[.55,.034],room:[.30,.016],court:[.2,.059],pavilion:[.12,.021],bridge:[.28,.092]}[room];
    const enclosed=room==='open' ? walls.cover : 0;
    if (room !== this.lastRoom || walls !== this.lastWalls) {
      this.lastRoom = room;
      this.lastWalls = walls;
      const faces=this.paths.reflect(c,c);
      this.returns.forEach(({d,gain,side,tone},i) => {
        // The distant perimeter remains wide even beside a stall or a counter.
        if (room==='square') {
          s(side.pan,i ? .88 : -.88);
          s(tone.frequency,4250);
          s(d.delayTime,delay*(1+.34*i));
          s(gain.gain,wet*(i ? .46 : .60));
          return;
        }
        const h=faces[i];
        s(side.pan,h ? this.from(h.hit).pan : i ? .67 : -.67);
        s(tone.frequency,h?.cutoff ?? 12000);
        if(h) {
          s(d.delayTime,h.delay);
          s(gain.gain,h.strength*.48);
          return;
        }
        const wall=i ? walls.right : walls.left;
        s(d.delayTime,delay*(1+.37*i)*(1-.51*wall));
        s(gain.gain,wet*(i ? .19 : .28)+.19*wall);
      });
    }

    s(this.echo.gain, wet+.32*enclosed); this.town(dt, c, indoors, night); if (indoors) for (const l of [this.rush, this.wind, this.city, this.sea, this.palm, this.fount, this.tyre, this.rail]) s(l.G.gain, .008);
    else { const w = this.environment.wind, q = AT.palms(c); s(this.palm.G.gain, .085 * w * w * q); }
    if (vault) return;
    this.crickets(dt, indoors ? 0 : night, P); if (!indoors && (this.scream = (this.scream ?? 6) - dt) < 0) { this.scream = 5 + Math.random() * 16; if (night < .3) this.swift(AT.swifts); } if (AT.flag && !indoors && (this.crack = (this.crack ?? 3) - dt) < 0) { this.crack = 2.5 + Math.random() * 6; this.flap(AT.flag); }
    if (!marrakech && (this.next -= dt) < 0) { this.next = between(5,14)/(.4+this.environment.birds); if (this.director.time >= this.director.quietUntil && night < .5 && !indoors && y<55 && !this.director.bankGain) this.chirp(Math.random() < .5); }
    if (!indoors && (this.cry = (this.cry ?? 9) - dt) < 0) { this.cry = 13 + Math.random() * 22; const k = this.director.bankGain; if (this.director.time >= this.director.quietUntil && night < .5 && k > .05) this.gull(k); }
  }
}

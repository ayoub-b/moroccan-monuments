import { propagation } from './propagation.js';
import { impact } from './depth.js';
import { attenuation, between, blocked, clamp } from './space.js';

// A calèche: two horses on asphalt, iron-shod wheels with rubber tyres, bells on the harness.
// Legs: near hind, off hind, near fore, off fore. The same phases as in people.js:
// walk below 1.5 m/s with four beats, trot above 2.3 with two diagonal pairs.
function legs(v) {
  const t = clamp((v-1.5)/.8), w = t*t*(3-2*t);
  return [0,.5,.25+.25*w,.75+.25*w];
}

// At the kerb individual contacts are clear. In the park they fall away
// before the background city does. Compute this once per vehicle per tick,
// including beds and the synthetic fallback for an undecoded hoof.
function streetPath(director, source, d) {
  if (source.riding) return {level:1,cutoff:18000};
  if (d>=40) return;
  const s=director.s, depth=director.gardenDepth || 0;
  const range=clamp((40-d)/18);
  const level=range*range*(1-depth)**2;
  if (level<.004) return;
  const cutoff=13000/(1+depth*9+d/21);
  const path=propagation(s,source);
  if (path) {
    if (level*path.level<.004) return;
    return {level:level*path.level,cutoff:Math.min(cutoff,path.cutoff),route:path.route};
  }
  const screened=s.paths?.screened(s.ear,source);
  if (screened || blocked(director.world?.player?.solid,s.ear,source,d)) {
    const route=screened ? s.paths.route(s.ear,source) : null;
    if (!route) return;
    return {level:level*route.level,cutoff:Math.min(cutoff,route.cutoff),route};
  }
  return {level,cutoff};
}

export function carriageSounds(director,c) {
  const s = director.s, m = director.mix, {d,pan} = s.from(c);
  const states = director.carriages ||= new WeakMap();
  const path=streetPath(director,c,d);
  if (!path) { states.delete(c); return; }
  let state = states.get(c);
  if (!state) { state = {beats:null}; states.set(c,state); }
  const inside = c.riding, priority = inside ? 2 : 1, near = inside ? .8 : 1, gain = attenuation(d,11)*near*path.level;
  const {cutoff,route}=path;
  for (const id of ['hoof','wheels','jingle','snort']) m.library.load(id);
  // The horses stand still: now and then one of them breathes out, or a bell stirs.
  if (c.speed < .15) {
    state.beats = null;
    if (d < 14) {
      state.stoppedAt ??= director.time;
      m.library.load('click');
    }
    if (d < 20 && director.time >= director.quietUntil && director.due(c.id+'snort',14,48,director.scoped))
      m.play('snort',.30*gain,s.from(c.horses).pan,{group:'animals',priority,at:c.horses,cutoff:Math.min(cutoff,12000/(1+d/20)),route});
    return;
  }
  // One tongue click from the bench after a real stop, not every speed change.
  if (state.stoppedAt != null && director.time-state.stoppedAt > 1 && d < 14 &&
      director.time >= (director.nextClick ?? 0) && director.time >= director.quietUntil &&
      director.world?.guests !== false && !s.places?.quietAt?.(s.ear)) {
    m.play('click',.22*gain,pan,{group:'people',priority,at:c,cutoff:Math.min(cutoff,12000/(1+d/18)),route});
    director.nextClick = director.time + 24;
  }
  state.stoppedAt = null;
  m.bed(c.id+'wheels','wheels',.34*gain*clamp(c.speed/2.6),pan,Math.min(cutoff,11000/(1+d/30)),'world',.86+.14*clamp(c.speed/2.6),c,route);
  const at = c.horses, side = s.from(at), offsets = legs(c.speed), late = s.latency || 0, far = .125+late, beats = [], ahead = [];
  // crowd.js puts the second horse .43 strides ahead. Each leg lands at ph - offset = 0: the next landing is known before it comes.
  for (const second of [0,.43]) for (const o of offsets) { const p = c.stride-o+second; const wait = (1-p+Math.floor(p))*c.length/Math.max(.3,c.speed); beats.push(Math.floor(p)+(wait < far ? 1 : 0)); ahead.push(wait); }
  if (state.beats) beats.forEach((n,i) => {
    // Only the beat about to be made. A jump of the carriage makes no sound.
    if (n !== state.beats[i]+1) return;
    // The director looks ten times a second, and each beat is set for the moment the hoof comes down. One it nearly missed sounds at once.
    const lag = ahead[i] < far ? Math.max(0,ahead[i]-late+between(-.004,.004)) : 0, force = (i%4 < 2 ? .86 : 1)*between(.8,1.1)*gain;
    const yaw = at.yaw ?? c.yaw ?? 0, lateral = (i > 3 ? -.47 : .47) + (i%2 ? -.14 : .14);
    const forward = (i%4 < 2 ? -.76 : .42) + .4 + c.speed*lag;
    const hoof = { x:at.x + lateral*Math.cos(yaw) + forward*Math.sin(yaw), y:at.y-.38,
      z:at.z - lateral*Math.sin(yaw) + forward*Math.cos(yaw) };
    const p = s.from(hoof).pan;
    if (m.play('hoof',.42*force,p,{group:'world',priority,at:hoof,cutoff:Math.min(cutoff,14000/(1+d/26)),route,rate:between(.94,1.06),wait:lag})) return;
    // Do not replace dropped hooves with unlimited synthetic ones.
    if (route || cutoff<3500 || force<.01 || m.active.size >= m.limit) return;
    // Until the recordings are there: the knock of iron and horn, and the ground below it.
    s.burst(between(1500,2300),2.6,.075*force,.002,.038,'bandpass',between(760,980),s.side(p,1.4,'world'),lag);
    impact(s,'world',p,between(190,250),.085*force,.085,lag);
  });
  state.beats = beats;
  if (director.time >= director.quietUntil && director.due(c.id+'jingle',.55,1.5,director.scoped))
    m.play('jingle',between(.10,.20)*gain,side.pan,{group:'world',priority,at,cutoff:Math.min(cutoff,15000/(1+d/30)),route});
}

// Keep a slot per vehicle, so two crossing engines never swap sides or Doppler histories.
export function mopedSounds(director,list) {
  const s = director.s, m = director.mix, nearest = [];
  for (const q of list) {
    const {d,pan} = s.from(q);
    const path=streetPath(director,q,d);
    if (path) nearest.push({q,d,pan,...path});
  }
  nearest.sort((a,b) => a.d-b.d);
  const previous = director.mopeds;
  director.mopeds = new Map();
  for (const {q,d,pan,level,cutoff,route} of nearest.slice(0,director.world?.low ? 1 : 3)) {
    const last = previous?.get(q), v = q.speed;
    const closing = last ? clamp((last.d-d)/Math.max(.05,director.time-last.time),-14,14) : 0;
    director.mopeds.set(q,{d,time:director.time});
    if (!route && level>.5 && d < 18 && closing > 2 && director.time >= director.quietUntil && !s.places?.quietAt?.(s.ear)) {
      m.library.load('horn');
      if (director.due('horn',35,75,director.scoped))
        m.play('horn',.17*attenuation(d,11),pan,{group:'world',at:q,cutoff:9800/(1+d/22),priority:1});
    }
    m.bed(q,'moped',.24*level*attenuation(d,8)*(.45+.55*clamp(v/7)),pan,Math.min(cutoff,9000/(1+d/24)),'world',(.74+.36*clamp(v/9))*343/(343-closing),q,route);
  }
}

import { impact } from './depth.js';
import { attenuation, between, clamp } from './space.js';

// A calèche: two horses on asphalt, iron-shod wheels with rubber tyres, bells on the harness.
// Legs: near hind, off hind, near fore, off fore. The same phases as in people.js:
// walk below 1.5 m/s with four beats, trot above 2.3 with two diagonal pairs.
const legs = (v) => { const w = clamp((v-1.5)/.8); return [0,.5,.25+.25*w,.75+.25*w]; };

export function carriageSounds(director,c) {
  const s = director.s, m = director.mix, {d,pan} = s.from(c);
  const states = director.carriages ||= new WeakMap();
  if (d > 75) { states.delete(c); return; }
  let state = states.get(c);
  if (!state) { state = {beats:null}; states.set(c,state); }
  const inside = c.riding, near = inside ? .8 : 1, gain = attenuation(d,11)*near;
  for (const id of ['hoof','wheels','jingle','snort']) m.library.load(id);
  // The horses stand still: now and then one of them breathes out, or a bell stirs.
  if (c.speed < .15) {
    state.beats = null;
    if (d < 20 && director.time >= director.quietUntil && director.due(c.id+'snort',14,48,director.scoped))
      m.play('snort',.30*gain,s.from(c.horses).pan,{group:'animals',at:c.horses,cutoff:12000/(1+d/20)});
    return;
  }
  m.bed(c.id+'wheels','wheels',.34*gain*clamp(c.speed/2.6),pan,11000/(1+d/30),'world',.86+.14*clamp(c.speed/2.6),c);
  const at = c.horses, side = s.from(at), offsets = legs(c.speed), beats = [], since = [];
  for (const second of [0,.13]) for (const o of offsets) { const p = c.stride+o+second; beats.push(Math.floor(p)); since.push((p-Math.floor(p))*c.length/Math.max(.3,c.speed)); }
  if (state.beats) beats.forEach((n,i) => {
    // Only the beat just made. A jump of the carriage makes no sound.
    if (n !== state.beats[i]+1) return;
    // The director looks ten times a second. Every beat sounds the same .1 s after it was made, so the rhythm stays even.
    const lag = clamp(.105-since[i]+between(-.006,.006),0,.12), force = (i%4 < 2 ? .86 : 1)*between(.8,1.1)*gain;
    const p = clamp(side.pan+(i > 3 ? .09 : -.09),-.9,.9);
    if (m.play('hoof',.42*force,p,{group:'world',at,cutoff:14000/(1+d/26),rate:between(.94,1.06),wait:lag})) return;
    // Until the recordings are there: the knock of iron and horn, and the ground below it.
    s.burst(between(1500,2300),2.6,.075*force,.002,.038,'bandpass',between(760,980),s.side(p,1.4,'world'),lag);
    impact(s,'world',p,between(190,250),.085*force,.085,lag);
  });
  state.beats = beats;
  if (director.time >= director.quietUntil && director.due(c.id+'jingle',.55,1.5,director.scoped))
    m.play('jingle',between(.10,.20)*gain,side.pan,{group:'world',at,cutoff:15000/(1+d/30)});
}

// Mopeds and motorcycles come close and are gone; the nearest one is heard.
export function mopedSounds(director,list) {
  const s = director.s, m = director.mix; let best = null, bd = 46;
  for (const q of list) { const {d} = s.from(q); if (d < bd) { bd = d; best = q; } }
  if (!best) { director.lastMoped = null; return; }
  const v = best.speed, {d,pan} = s.from(best);
  const closing = director.lastMoped === best && director.mopedAt ? clamp((director.mopedD-d)/Math.max(.05,director.time-director.mopedAt),-14,14) : 0;
  director.lastMoped = best; director.mopedAt = director.time; director.mopedD = d;
  m.library.load('moped');
  m.bed('moped','moped',.24*attenuation(d,8)*(.45+.55*clamp(v/7)),pan,9000/(1+d/24),'world',(.74+.36*clamp(v/9))*343/(343-closing),best);
}

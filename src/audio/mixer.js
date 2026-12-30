import { propagation } from './propagation.js';
import { HERE } from '../core/here.js';
import { locate, reflections } from './binaural.js';
import { stereoField } from './field.js';
import { head, incidence, spatial } from './depth.js';
import { counts } from './bank.js';
import { Library } from './library.js';
import { OWN, between, clamp, loudness } from './space.js';

const groups = ['world', 'animals', 'people', 'interface'];
const tunes = new Set(['gnaoua','ghaita','tale','drums','dakka']);   // the circles of Jemaa el-Fna
const tempo = { gnaoua:104, ghaita:132, drums:112, dakka:112 };
function nextBeat(kind, clock, t) {
  if (!tempo[kind] || !Number.isFinite(clock)) return t;
  // The hands of the drummers and the piper's drum (beatK in crowd.js) strike a quarter of a beat after the full one.
  const beat = 60 / tempo[kind], at = kind === 'gnaoua' ? 0 : .25*beat;
  return t + beat - (((clock-at) % beat)+beat) % beat;
}
export function defaults() {
  let prefs;
  try { prefs = JSON.parse(localStorage.getItem(HERE.levels)); } catch { /* private browsing */ }
  return Object.fromEntries(groups.map(k => [k, Number.isFinite(prefs?.[k]) ? clamp(prefs[k]) : 1]));
}

// A slot persists while nearby, a voice dies at the end of one excerpt.
// Long textures use overlapping grains with different offsets and lengths.
export class Mixer {
  constructor(sound) {
    this.sound = sound;
    this.x = sound.x;
    const world = sound.world;
    this.library = new Library(this.x, world?.q?.get('audio') !== 'synth');
    this.limit = world?.low ? 12 : 22;
    this.active = new Set();
    this.slots = new Map();
    this.buses = {};
    this.ambience = this.x.createGain();
    this.ambience.connect(sound.m);
    // Marrakech sends each voice to the room separately, with the same user
    // controls as its direct signal. Rabat keeps its post-master room.
    if (HERE.city === 'marrakech') {
      this.wet = this.x.createGain();
      this.wetAmbience = this.x.createGain();
      this.wetAmbience.connect(this.wet);
      this.sends = {};
    }
    for (const k of groups) {
      const bus = this.buses[k] = this.x.createGain();
      bus.gain.value = sound.levels[k];
      const ambient = k==='world' || k==='people';
      bus.connect(ambient ? this.ambience : sound.m);
      if (this.wet && k!=='interface') {
        const send = this.sends[k] = this.x.createGain();
        send.gain.value = sound.levels[k];
        send.connect(ambient ? this.wetAmbience : this.wet);
      }
    }
    this.stats = { played: 0, dropped: 0, high: 0 };
    if (world?.q?.has('audioDebug')) {
      this.debug = document.createElement('pre');
      this.debug.style.cssText = 'position:fixed;bottom:2%;left:2%;z-index:90;font:11px monospace;pointer-events:none;background:#101b22df;color:#fff;padding:1em;max-height:40vh;overflow:hidden';
      document.body.append(this.debug);
    }
  }
  level(group, value) {
    this.buses[group].gain.setTargetAtTime(value, this.x.currentTime, .05);
    this.sends?.[group]?.gain.setTargetAtTime(value, this.x.currentTime, .05);
  }
  stalk(active) {
    if (!!this.stalking === active) return;
    this.stalking = active;
    const t = this.x.currentTime;
    for (const g of [this.ambience.gain, this.wetAmbience?.gain]) if (g) {
      g.cancelScheduledValues(t);
      g.setTargetAtTime(active ? .68 : 1, t, active ? .24 : .36);
    }
  }
  focus(duration) {
    if (this.stalking) return;
    // Leave room for a nearby call without moving any of the four user faders.
    const t = this.x.currentTime;
    for (const g of [this.ambience.gain, this.wetAmbience?.gain]) if (g) {
      g.cancelScheduledValues(t);
      g.setTargetAtTime(.72,t,.032);
      g.setTargetAtTime(1,t+Math.min(1.6,duration),.32);
    }
  }
  stop(v, release = .025) {
    if (v.stopped) return;
    v.stopped = true;
    const t = this.x.currentTime;
    v.level.gain.setTargetAtTime(0, t, release);
    v.source.stop(t + 5.6*release);
  }
  clear() {
    this.slots.clear();
    for (const v of this.active) this.stop(v);
  }
  position(v,pan,cutoff,first=false) {
    const t=this.x.currentTime;
    v.cutoff=cutoff;
    const at=v.route?.via || v.at;
    if(v.delay) {
      const dt=v.route?.delay || 0;
      if(first) v.delay.delayTime.value=dt;
      else v.delay.delayTime.setTargetAtTime(dt,t,.13);
    }
    if(v.send) {
      const d=v.at ? this.sound.from(v.at).d : 0;
      const amount=.06 + 1.18*clamp((d-3)/57);
      if(first) v.send.gain.value=amount;
      else v.send.gain.setTargetAtTime(amount,t,.11);
    }
    if(v.field) {
      v.field.update(v.at,cutoff,first,v.route);
      return;
    }
    let rear=0;
    if(v.at && this.sound.ear) {
      const current=incidence(this.sound.ear,at);
      pan=current.pan;rear=current.rear;
      if(first) v.distance=this.sound.from(v.at).d;
      // Preserve source mixing while turning. Pull away from abandoned positions.
      const relative=(4+v.distance)/(4+this.sound.from(v.at).d);
      if(!first && !v.slot) v.level.gain.setTargetAtTime(v.baseGain*clamp(relative,.02,1.4),t,.08);
    }
    for(const tap of v.taps || []) tap.move();
    if(locate(this.sound,v,v.output,this.buses[v.group],at,first)) {
      if(first) v.tone.frequency.value=cutoff;
      else v.tone.frequency.setTargetAtTime(cutoff,t,.05);
      return;
    }
    const enabled=!!(this.sound.headphones && v.positional);
    if(enabled && !v.path) v.path=spatial(this.x,v.side,this.buses[v.group]);
    const h=head(pan,rear,enabled);
    const set=(a,b)=>first?a.setValueAtTime(b,t):a.setTargetAtTime(b,t,.068);
    set(v.side.pan,clamp(h.pan,-.92,.92));
    set(v.tone.frequency,Math.min(cutoff,h.cutoff));
    v.path?.update(h,t,first);
  }
  track() {
    for(const v of this.active) if(v.at && !v.slot && !v.stopped) this.position(v,0,v.cutoff);
  }
  // A movement still decoding must not shuffle the score. Skip a failed
  // file, but only advance the slot after a successful source.start().
  dakkaTake(slot) {
    const lib = this.library;
    lib.load('dakka');
    for (let i=0; i<counts.dakka; i++) {
      const movement = ((slot.movement ?? 0)+i)%counts.dakka;
      const file = 'dakka-'+(movement+1), buffer = lib.files.get(file);
      if (buffer) return {file,buffer,movement};
      if (!lib.failures.has(file)) return;
    }
  }
  play(kind, gain, pan = 0, opts = {}) {
    if (this.sound.off || this.sound.dark || gain < .001) return;
    if (kind === 'coo' && this.sound.catAudio?.alert) return;
    // Ambient slots and their associated cues have already been routed.
    const {ear,paths}=this.sound;
    if (opts.at && ear && !opts.slot && !('route' in opts)) {
      const path=propagation(this.sound,opts.at);
      if (path || paths?.screened(ear,opts.at)) {
        const route=path ? path.route : paths.route(ear,opts.at);
        opts={...opts,route,cutoff:Math.min(opts.cutoff ?? 18000,path?.cutoff ?? route?.cutoff ?? 880)};
        gain*=path?.level ?? route?.level ?? .38;
      }
    }
    const { group = 'animals', priority = 2, cutoff = 18000, slot, rate = between(.94,1.05) } = opts;
    let lowest;
    if (this.active.size >= this.limit) {
      for (const v of this.active) {
        if (v.stopped || (v.slot && v.at?.riding)) continue;
        if (v.priority < priority && (!lowest || v.priority < lowest.priority)) lowest = v;
      }
      if (!lowest || this.active.size >= this.limit + 3) { this.stats.dropped++; return; }
    }
    const take = opts.score ? this.dakkaTake(slot) : this.library.take(kind,opts.loop);
    if (!take) return;
    if (lowest) this.stop(lowest);
    const x = this.x, t = opts.start ?? x.currentTime + (opts.wait ?? 0);
    const source = x.createBufferSource(), tone = x.createBiquadFilter(), side = x.createStereoPanner();
    const level = x.createGain(), edge = x.createGain();
    source.buffer = take.buffer;
    source.playbackRate.value = rate;
    side.pan.value = clamp(pan,-.92,.92);
    const loud = opts.own ? gain*OWN : loudness(gain,group,kind);
    level.gain.value = loud;
    tone.frequency.value = cutoff;
    tone.Q.value = -.5;
    const length = Math.min(take.buffer.duration, opts.length ?? Infinity);
    const offset = (take.buffer.duration - length) * Math.random();
    const duration = length / rate;
    const fade = Math.min(opts.fade ?? .008, duration * .36);
    edge.gain.setValueAtTime(0,t);
    edge.gain.linearRampToValueAtTime(1,t+fade);
    // Every other finale lets the square answer instead of repeating the cheer.
    const finale = opts.score && take.movement === counts.dakka-1;
    const quietEnd = finale && slot.quietEnd;
    const release = t+duration-(quietEnd ? 6*60/tempo.dakka : 0);
    if (!opts.loop) {
      edge.gain.setValueAtTime(1,release-(quietEnd ? .30 : fade));
      edge.gain.linearRampToValueAtTime(0,release);
    }
    const wide = slot && take.buffer.numberOfChannels===2 && ['river','surf','roll','voices','square','fronds','nightfall','avenue','dakka'].includes(kind);
    // A diffuse loop may become directional in flight (wind at a vault entrance).
    const delay = opts.route || (slot && (opts.at || opts.loop)) ? x.createDelay(.1) : null;
    const output=delay || level;
    if (delay) level.connect(delay);
    if (wide) source.connect(edge).connect(level);
    else {
      source.connect(tone).connect(edge).connect(level);
      output.connect(side).connect(this.buses[group]);
    }
    const v = { source, tone, side, level, slot, group, priority, end: t+duration, fade, file: take.file };
    v.output=output; v.delay=delay; v.route=opts.route;
    if (this.sends?.[group]) {
      v.send=x.createGain();
      v.send.connect(this.sends[group]);
      if (!wide) output.connect(v.send);
    }
    if(wide) v.field=stereoField(this.sound,output,this.buses[group],kind,v.send);
    if(!slot && group!=='interface' && !opts.route && cutoff>1500 && this.sound.ear && this.sound.paths) {
      const s=this.sound;
      const hits=s.paths.reflect(s.ear,opts.at || s.ear);
      v.taps=reflections(s,v,hits,this.buses[group]);
    }
    v.at=opts.at;v.cutoff=cutoff;v.baseGain=loud;
    v.positional=!!(opts.at || opts.positional);
    this.position(v,pan,cutoff,true);
    const dispose = () => {
      v.delay?.disconnect();
      v.send?.disconnect();
      for(const tap of v.taps || []) for(const n of tap.nodes) n.disconnect();
      for(const n of v.hrtf?.nodes || []) n.disconnect();
      v.field?.disconnect();
      for(const node of v.path?.nodes || []) node.disconnect();
      this.active.delete(v);
      for (const node of [source,tone,edge,level,side]) node.disconnect();
    };
    source.onended=()=>{
      // Leave enough audio time for the last ray and the HRTF filter tail.
      this.active.delete(v);
      if(!v.taps?.length && !v.delay && !v.hrtf) return dispose();
      const tail=x.createConstantSource();
      tail.offset.value=0;
      tail.connect(this.buses[group]);tail.onended=()=>{tail.disconnect();dispose();};
      tail.start(); tail.stop(x.currentTime+.12);
    };
    if (opts.loop) {
      source.loop = true;
      source.start(t,opts.offset || 0);
      v.end = Infinity;
    } else source.start(t,offset,length);
    if (opts.score) {
      if (finale) slot.quietEnd = !quietEnd;
      v.quietEnd = quietEnd;
      slot.movement = (take.movement+1)%counts.dakka;
      v.movement = take.movement;
    }
    v.start = t;
    if (!slot && priority >= 3 && this.sound.levels[group] > 0) this.focus(duration);
    this.active.add(v);
    this.stats.played++;
    this.stats.high = Math.max(this.stats.high,this.active.size);
    return v;
  }
  // One voice per continuous layer. Loop on the audio clock, even on slow
  // frames. The seam is printed into the asset at preparation time.
  loop(kind,gain,pan,cutoff,group,rate,offset,at,route) {
    if (gain < .003) return;
    let slot = this.slots.get(kind);
    if (!slot) {
      slot = {kind, loop:true};
      this.slots.set(kind, slot);
    }
    slot.used = true;
    const v = slot.voice;
    if (!v || v.stopped || !this.active.has(v)) {
      slot.voice = this.play(kind,gain,pan,{slot,group,cutoff,priority:2,rate,loop:true,own:true,fade:.36,offset,at,route});
      return;
    }
    v.at=at; v.route=route;
    v.level.gain.setTargetAtTime(gain*OWN,this.x.currentTime,.19);
    v.source.playbackRate.setTargetAtTime(rate,this.x.currentTime,.6);
    this.position(v,pan,cutoff);
  }
  bed(key, kind, gain, pan, cutoff, group = 'world', rate = 1, at, route, own = false) {
    if (gain < .003) return;
    let slot = this.slots.get(key);
    // The same musicians change repertoire at dusk. Finish the current phrase
    // and cue the new one on the existing beat, without a second drum slot.
    if (slot && slot.kind !== kind && tempo[kind] && tempo[kind] === tempo[slot.kind]) {
      this.library.load(kind);
      slot.kind = kind;
      slot.movement = 0;
    }
    if (slot && slot.kind !== kind) {
      for (const v of this.active) if (v.slot === slot) this.stop(v);
      slot = null;
    }
    if (!slot) { slot = { kind, next: 0 }; this.slots.set(key,slot); }
    slot.used = true;
    const t = this.x.currentTime, whole = tunes.has(kind);
    const priority = at?.riding ? 3 : whole ? 2 : 1;
    let playing = false;
    for (const v of this.active) if (v.slot === slot && !v.stopped) {
      playing = true;
      v.priority = priority;
      v.level.gain.setTargetAtTime(own ? gain*OWN : loudness(gain,group,kind),t,.14);
      v.at=at; v.route=route;
      this.position(v,pan,cutoff);
      v.source.playbackRate.setTargetAtTime(rate * v.pitch,t,.25);
    }
    if (playing && tempo[kind]) this.keepTime(kind,slot,gain,t);
    // Music and stories are played whole, one take after the other on the beat; everything else in slices from anywhere in the take.
    if (slot.retry > t || (playing && slot.next > t + (whole ? 1 : 0))) return;
    const pitch = whole ? 1/rate : between(.97,1.03);
    // Keep the join on the audio clock, even after a voice-limit retry.
    const clock = this.sound.world?.many?.folk?.time;
    const start = playing ? Math.max(t,slot.next) : nextBeat(kind,clock,t);
    const v = this.play(kind,gain,pan,{ slot, group, cutoff, priority, score:key==='drums' && kind==='dakka', rate: rate*pitch, at, route, own, positional:key!=='purr' && key!=='soar',
      ...(whole ? { fade: .004, start } : { length: between(4.5,8.5), fade: kind === 'roll' ? .4 : .85 }) });
    if (!v) { slot.retry = t + (whole && playing ? .08 : .22); return; }
    v.pitch = pitch;
    if (whole && !playing) slot.first = start;
    slot.next = v.end - (whole ? 0 : v.fade);
    if (whole && playing) v.join = start;
    return v;
  }
  // Read the audible phrase, never the one queued ahead for a gapless join.
  drumVoice() {
    const slot = this.slots.get('drums'), t = this.x.currentTime;
    if (slot) for (const v of this.active)
      if (v.slot===slot && !v.stopped && v.start<=t && t<v.end) return v;
  }
  // The music runs on the audio clock without a break. When pictures come too slowly the hands fall behind it:
  // the loudest circle tells the figures how far (people.js), and they catch up.
  keepTime(kind, slot, gain, t) {
    const folk = this.sound.world?.folk, clock = this.sound.world?.many?.folk?.time;
    if (!folk || !Number.isFinite(clock) || !(slot.first < t)) return;
    const lead = this.lead;
    if (lead && lead.slot !== slot && lead.gain >= gain && t-lead.t < .5) return;
    this.lead = { slot, gain, t };
    const beat = 60/tempo[kind], off = (t-(this.sound.latency || 0)-slot.first)-(clock-(kind === 'gnaoua' ? 0 : .25*beat)), lag = off-beat*Math.round(off/beat);
    folk.lag = Math.abs(lag) > .03 ? lag : 0;
  }
  sounding(key) {
    const slot = this.slots.get(key);
    if (slot) for (const v of this.active) if (v.slot === slot && !v.stopped) return true;
    return false;
  }
  sweep() {
    for (const [k,s] of this.slots) {
      if (!s.used) {
        this.slots.delete(k);
        for (const v of this.active) if (v.slot === s) this.stop(v,s.loop ? .12 : .025);
      } else s.used = false;
    }
  }
  report(zone, district) {
    if (!this.debug) return;
    this.debug.textContent = [
      [zone, district, this.active.size + '/' + this.limit, 'failed ' + this.library.failures.size].join('  '),
      ...Array.from(this.active, v => v.file.padEnd(14) + v.side.pan.value.toFixed(2) + '  ×' + v.level.gain.value.toFixed(2))
    ].join('\n');
  }
}

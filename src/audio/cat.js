// Extra sounds heard at cat height. Contacts already voiced by Player and
// whole-flock takeoffs in both cities stay with their original callers.
import { on } from '../core/events.js';
import { attenuation, between } from './space.js';

const details = {
  'drop.land': ['bead', .105],
  'feather.land': ['down', .067],
  'ants.near': ['grain', .084]
};
const moves = {
  'cat.sit': [.059, .80],
  'cat.rise': [.045, 1.07],
  'cat.brink': [.049, 1.15],
  'cat.flinch': [.089, 1.29]
};

export class CatAudio {
  constructor(sound) {
    this.sound = sound;
    this.mix = sound.mix;
    this.nextPeck = this.nextWing = this.nextDetail = 0;
    // A wildcard also asks the scene to compute every horse contact and
    // animal pose. Carriage audio already schedules the contacts by stride.
    const events=['cat.*','walk.*','hunt.*','birds.*','stork.over',...Object.keys(details)];
    const off=events.map(name=>on(name,e=>this.hear(e)));
    // Trading hours are evaluated only while the scene has a listener.
    if (sound.world?.acoustics) off.push(on('work.state',()=>{ sound.director.phase=0; }));
    this.off=()=>off.forEach(stop=>stop());
  }

  // Never hold the mix down across a cut, a mute or a change of animal.
  reset() {
    this.alert = false;
    this.mix.stalk(false);
  }

  update(player) {
    const s = this.sound;
    if (player.mode !== 'cat' || player.hush?.(s.ear) || player.hush?.(player.c.p)) {
      this.reset();
      for (const v of this.mix.active) if (v.catCue) this.mix.stop(v);
      return;
    }
    if (!s.levels.animals) this.mix.stalk(false);
    if (!this.loaded) {
      this.loaded = true;
      for (const id of ['fur','grain','peck','flyby','glide','bead','down'])
        this.mix.library.load(id);
    }
  }

  hear(e) {
    const s = this.sound, m = this.mix, p = s.world?.player, name = e.name;
    if (s.off || s.dark || !s.ear || p?.mode !== 'cat') return;
    if (name === 'walk.end' || name === 'walk.begin' || name === 'walk.fright' ||
        name === 'hunt.lost' || name === 'hunt.charge' || name === 'hunt.see') {
      this.reset();
      return;
    }
    if (!moves[name] && !details[name] && !name.startsWith('hunt.') &&
        !name.startsWith('birds.') && name !== 'walk.hunt' && name !== 'cat.sink' && name !== 'stork.over') return;
    if (e.x == null || p.hush?.(s.ear) || p.hush?.(p.c.p) || p.hush?.(e)) return;
    const {d,pan} = s.from(e);
    if (name === 'hunt.creep' || name === 'walk.hunt') {
      if (s.levels.animals > 0) m.stalk(true);
      return;
    }
    if (name === 'hunt.alert' || (name === 'birds.burst' && d < 9)) {
      // A successful flush does not emit hunt.lost.
      if (name === 'birds.burst') this.reset();
      else this.alert = true;
      for (const v of m.active) if (/^(coo|peck)-/.test(v.file)) m.stop(v);
      s.cooGain?.gain.setTargetAtTime(0, s.x.currentTime, .018);
      return;
    }
    const play = (kind, level, radius, opts = {}) => {
      const v = m.play(kind, level * e.k * attenuation(d,radius), pan, {at:e,...opts});
      if (v) v.catCue = kind;
      return v;
    };
    if (name === 'hunt.calm' || name === 'hunt.close') {
      if (name === 'hunt.calm') this.alert = false;
      if (!this.alert && d < 6 && e.t >= this.nextPeck) {
        play('peck', .103, 2.9, {cutoff:7100,fade:.003});
        this.nextPeck = e.t + .55;
      }
    } else if (name === 'birds.wing') {
      if (d > 4 || e.t < this.nextWing) return;
      play('flyby', .19, 1.8, {rate:between(1.04,1.22),fade:.018});
      this.nextWing = e.t + .17;
    } else if (name === 'birds.settle' && d < 9) {
      play('flyby', .074, 3.5, {rate:.86,cutoff:4000,priority:1});
    } else if (name === 'stork.over') {
      play('glide', .30, 3.7, {at:p.s.p,rate:.95});
    } else if (moves[name]) {
      const [gain,rate] = moves[name];
      play('fur', gain, 1.4, {rate,cutoff:4900});
    } else if (name === 'cat.sink') {
      play('fur', .065, 1.3, {rate:1,length:e.T,fade:.012,cutoff:3200});
    } else if (details[name]) {
      // One shake can scatter seven drops. Share two voices with down and ants.
      if (d > 1.55 || e.t < this.nextDetail) return;
      let busy = 0;
      for (const v of m.active) if (v.tiny) busy++;
      if (busy >= 2) return;
      const [kind,level] = details[name];
      const close = p.sight || p.film ? 1 : .32;
      const v = play(kind, level * close, .86, {priority:1,cutoff:9200,fade:.003});
      if (v) {
        v.tiny = true;
        this.nextDetail = e.t + .035;
      }
    }
  }
}

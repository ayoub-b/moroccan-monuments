import { attenuation, between, blocked, clamp, environment, family, reach, point, sources, zone } from './space.js';

const beds = { fountain: 'jet', water: 'river', sea: 'surf', voices: 'voices' };
const asPoint = (p) => Array.isArray(p) ? point(p) : p;
const jitter = () => between(-.09,.09);

export class Director {
  constructor(s) {
    this.s = s;
    this.mix = s.mix;
    this.world = s.world;
    this.time = 0;
    this.next = new Map();
    this.scoped = new Map();
    this.lastStroke = new WeakMap();
    this.lastBell = -Infinity;
    this.phase = 0;
  }
  due(id, min, max, scope = this.next) {
    const next = scope.get(id);
    if (next > this.time) return false;
    scope.set(id,this.time + between(min,max) * (next === undefined ? .36 : 1));
    return next !== undefined;
  }
  call() {
    if (this.replyAt || this.time < (this.restUntil ?? 0) || Math.random() > .48) return;
    if (this.world?.places?.here?.g?.life?.cats?.length)
      this.replyAt = this.time + between(1.9,3.8);
  }
  reply(P,here) {
    if (!this.replyAt || this.time < this.replyAt) return;
    this.replyAt = null;
    if (P.mode !== 'cat' || P.hush?.(this.s.ear)) return;
    let nearest = 14, side;
    for (const cat of here?.g?.life?.cats || []) {
      if (cat.clip === 'sleep' || P.hush?.(cat.p)) continue;
      const {d,pan} = this.s.from(cat.p);
      if (d>=nearest || blocked(P.solid,this.s.ear,cat.p,d)) continue;
      nearest=d; side=pan;
    }
    if (side === undefined) return;
    const voice = this.mix.play('meow',.24*attenuation(nearest,5),side,{rate:between(.82,.92),cutoff:6500});
    if (voice) { voice.district=true; this.restUntil=this.time+between(55,100); }
  }
  frame(dt,P,night,sceneTime) {
    const s = this.s, w = this.world, m = this.mix, ear = s.ear;
    this.time += dt;
    if (P.mode === 'stork' && P.s.state !== this.flight) {
      if (this.flight === 'land' && P.s.state === 'stand')
        m.play('feather',.16,jitter(),{rate:.87});
      this.flight = P.s.state;
    }
    if (this.mode !== P.mode) {
      this.mode = P.mode;
      this.flight = P.s.state;
      for (const id of P.mode === 'cat' ? ['meow','stone','call','claw','lap'] : ['wing','feather','flock'])
        m.library.load(id);
      m.library.load('tile');
      m.library.load('paper');
      if (this.time > .2 && !P.hush?.(ear)) m.play('feather',.14,jitter(),{rate:P.mode === 'cat' ? .85 : 1.17});
    }
    const here = w?.places?.here;
    if (here?.ears !== this.ears) {
      this.scoped.clear();
      this.replyAt = null;
      for (const v of m.active) if (v.district) m.stop(v);
      this.ears = here?.ears;
      this.phase = 0;
    }
    if ((this.phase -= dt) > 0) return;
    this.phase = .10;
    const env = environment(sceneTime ?? this.time,w?.hourNow ?? 8,night,ear);
    this.reply(P,here);
    s.environment = env;
    const room = zone(P,ear,s.places?.bridge);
    const indoors = room === 'hall';
    const guests = w?.guests !== false;
    if (!guests) for (const v of m.active) if (v.group === 'people') m.stop(v);
    if (P.mode === 'cat' && P.c.still > 6 && P.c.ground && !P.c.pose?.drink && !P.hush?.(P.c.p)) {
      m.bed('purr','purr',.19 + .025*Math.sin(this.time*.73),.02,3400,'animals');
    }
    if (!indoors) {
      const best = new Map();
      const offer = (p) => {
        const {d,pan} = s.from(p), k = family(p);
        const gain = (p.g ?? .2) * reach(k,d,p.r ?? 5);
        if (gain < .003 || (best.get(k)?.gain ?? 0) >= gain) return;
        best.set(k,{p,d,pan,gain});
      };
      for (const p of sources(s.basins,here?.ears)) offer(p);
      const cafe = s.places?.cafe;
      if (guests && cafe) offer({...point(cafe),kind:'voices',g:.18,r:8});
      // One representative of each family avoids a wall of identical emitters.
      for (const [k,{p,d,pan,gain}] of best) {
        if (k === 'voices' && !guests) continue;
        const cut = blocked(P.solid,ear,p,d);
        const g = gain * (cut ? .38 : 1), cutoff = cut ? 880 : 17000/(1+d/50);
        const group = k === 'voices' ? 'people' : ['storks','birds'].includes(k) ? 'animals' : 'world';
        if (beds[k]) m.bed(k,beds[k],g * (k === 'voices' ? .94*env.traffic : .98),pan,cutoff,group);
        const event = (id,kind,min,max,amount) => {
          if (amount*g < .004) return;
          m.library.load(kind);
          if (!this.due(id,min,max,this.scoped)) return;
          const v = m.play(kind,amount*g,pan+jitter(),{group,cutoff,priority:1});
          if (v) v.district = true;
        };
        switch (k) {
          case 'boats': event(k,'hull',5,17,.83); break;
          case 'traffic': event(k,'road',12,35,env.traffic); break;
          case 'storks': {
            const birds = here?.g?.life?.storks;
            if (!birds?.length) event(k,'nest',22,62,1-night);
            else if (birds.some(b => b.clip==='preen' && b.state==='home' && Math.hypot(b.p.x-p.x,b.p.z-p.z)<1))
              event(k,'feather',9,23,.5);
            // Animated bills already call Sound.clatter on contact.
            break;
          }
          case 'birds': event(k,'coo',6,18,env.birds); break;
          case 'sea': event(k,'gull',16,40,.72*(1-night)); break;
          case 'voices':
            event(k,'whisper',10,24,.52*env.traffic);
            if (!p.cafe && !p.name?.startsWith('cafe terrace') && (!cafe || p.x !== cafe[0])) break;
            event('glass','glass',5,20,.78);
            event('tea','tea',23,68,.65);
            break;
        }
      }
      this.nearby(P,env,guests,best);
      this.transport(P,env);
    }
    m.sweep();
    m.report(room,here?.s.id || 'Hassan');
  }
  nearby(P,env,guests,best) {
    const s = this.s, m = this.mix, w = this.world, e = s.ear;
    this.bankGain = 0;
    // Sample the height map around the ear to locate the river edge.
    if (e.y < 5 && e.y > -45 && w?.land?.heightAt && !best.has('sea') && !best.has('water')) {
      let nearest = Infinity, pan = 0;
      for (const r of [0,7,17,34]) {
        for (let i=0;i<(r ? 8 : 1);i++) {
          const a = i*Math.PI/4, x=e.x+r*Math.cos(a), z=e.z+r*Math.sin(a);
          if (w.land.heightAt(x,z) > -31.97) continue;
          const p = s.from({x,y:-32,z});
          if (p.d < nearest) { nearest=p.d; pan=p.pan; }
        }
        if (nearest < Infinity) break;
      }
      if (nearest < 41) {
        this.bankGain = attenuation(nearest,21);
        const ocean = e.z < -1270 && e.x < -480;
        m.bed('bank',ocean?'surf':'river',.27*attenuation(nearest,10),pan*.76,13500);
      }
    }
    if (e.y < 20 && w?.land?.green?.(e.x,e.z) && env.wind > .37 && this.due('leaves',6,19))
      m.play('leaves',.17*env.wind,between(-.67,.67),{group:'world',priority:1});
    if (guests && !P.hush?.(e) && P.crowd?.length && !best.has('voices')) {
      let closest = 16, who;
      for (const f of P.crowd) {
        if (Math.abs(f.x-e.x)>16 || Math.abs(f.z-e.z)>16) continue;
        const d = s.from(f).d;
        if (d < closest) { closest=d; who=f; }
      }
      if (who && !blocked(P.solid,e,who,closest)) {
        m.library.load('whisper');
        if (this.due('crowd',12,33,this.scoped))
          m.play('whisper',.11*attenuation(closest,5),s.from(who).pan,{group:'people',cutoff:4900,priority:1});
      }
    }
  }
  transport(P,env) {
    const s = this.s, m = this.mix, p = s.places;
    if (!p) return;
    let dist = Infinity, train;
    for (const q of p.tram || []) {
      const a = asPoint(q), {d} = s.from(a);
      if (dist > d) { dist=d; train=a; }
    }
    const motion = p.motion;
    if (train && dist < 100) {
      // The body passes as one long source. Only wheel impacts follow the nearest axle.
      const centre = asPoint(p.tram[Math.floor(p.tram.length/2)]);
      const {pan} = s.from(centre), cut = blocked(P.solid,s.ear,train,dist);
      s.rail.side.pan.setTargetAtTime(pan,s.x.currentTime,.12);
      const speed = clamp((motion?.speed ?? 9.5)/9.5);
      const g = .63 * attenuation(dist,19) * (cut ? .42 : 1);
      const approach = clamp(((this.distance ?? dist)-dist)/Math.max(.09,this.time-(this.seenAt ?? 0)),-22,22);
      this.distance=dist; this.seenAt=this.time;
      for (const id of ['roll','joint','bell']) m.library.load(id);
      m.bed('rail','roll',g*speed,pan,cut?740:9500,'world',(.7+.3*speed)*343/(343-approach));
      if (speed>.35 && this.due('joint',1.8/speed,4.7/speed))
        m.play('joint',.57*g*speed,s.from(train).pan,{group:'world',cutoff:cut?800:8800});
      if (motion && motion.departure !== this.departure && motion.sinceStart < 1.2 && this.time-this.lastBell>40) {
        const head = s.from(point(p.tram[motion.direction>0 ? p.tram.length-1 : 0]));
        m.play('bell',.26*attenuation(head.d,26),head.pan,{group:'world',cutoff:cut?900:12000});
        this.lastBell=this.time;
      }
    }
    this.departure=motion?.departure;
    for (const boat of p.ferries || []) {
      const {d,pan} = s.from(boat);
      const last = this.lastStroke.get(boat);
      this.lastStroke.set(boat,boat.stroke);
      if (d>48) continue;
      const gain = .33*attenuation(d,9);
      m.library.load('row'); m.library.load('hull');
      if (last !== undefined && last !== boat.stroke && boat.effort>.12) {
        const side = boat.stroke%2 ? 1 : -1;
        const blade = s.from({x:boat.x+side*1.6*Math.sin(boat.yaw),y:boat.y,z:boat.z+side*1.6*Math.cos(boat.yaw)});
        m.play('row',gain*boat.effort*between(.76,1.08),blade.pan,{group:'world',cutoff:13000/(1+d/23)});
      }
      if (this.due('hull'+boat.index,4,14)) m.play('hull',gain*.7,pan,{group:'world'});
    }
  }
}

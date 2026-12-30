import { propagation } from './propagation.js';
import { terraceActivity, deckResponse, tableEvent } from './encounters.js';
import { surroundings, underground } from './places.js';
import { HERE } from '../core/here.js';
import { ferrySounds } from './ferry.js';
import { carriageSounds, mopedSounds } from './carriage.js';
import { impact, shelter } from './depth.js';
import { attenuation, between, blocked, clamp, environment, offerSource, point, sources, zone } from './space.js';

const marrakech = HERE.city === 'marrakech';
const town = (HERE.sound.town || []).map(([x,y,z,r,g]) => ({ kind:'avenue', x, y, z, r, g, name:'the town in the distance' }));
const SEA = HERE.id === 'rabat' ? -32 : -1e9;   // level of the river; none in Marrakech
// The second line is Marrakech: kinds without a recording stay silent until the bank has one.
const beds = { fountain: 'jet', water: 'river', sea: 'surf', voices: 'voices',
  avenue: 'avenue', fronds: 'fronds', nightfall: 'nightfall', ripple: 'ripple',
  crowd: 'square', grill: 'grill', gnaoua: 'gnaoua', snakes: 'ghaita', tales: 'tale', drums: 'drums' };
const circles = ['gnaoua','snakes','tales','drums'];
const crowds = ['voices','crowd',...circles,'sellers','juice'];   // gone when the visitors are hidden
const asPoint = (p) => Array.isArray(p) ? point(p) : p;
const jitter = () => between(-.09,.09);

export class Director {
  constructor(s) {
    this.s = s;
    this.mix = s.mix;
    this.world = s.world;
    this.time = 0;
    this.gestures = new WeakMap();
    this.next = new Map();
    this.scoped = new Map();
    this.previous = new Map();
    this.quietUntil = 0;
    this.basinGain = 0;
    this.ferries = new WeakMap();
    this.lastBell = -Infinity;
    this.phase = 0;
  }
  due(id, min, max, scope = this.next) {
    const next = scope.get(id);
    if (next > this.time) return false;
    scope.set(id,this.time + between(min,max) * (next === undefined ? .36 : 1));
    return next !== undefined;
  }
  resetContacts() {
    this.ferries = new WeakMap();
    this.caller = this.replyAt = this.garden = this.axial = this.distance = undefined;
    this.service = this.lastWhisper = this.terraceState = null;
    this.gestures = new WeakMap();
    this.lastContact = {};
    this.departure = this.s.places?.motion?.departure;
    this.quietUntil = 0;
  }
  settle(seconds) {
    this.quietUntil = Math.max(this.quietUntil,this.time+seconds);
  }
  gardenPass(P,source,night) {
    const a = P.s.p;
    const flying = P.mode === 'stork' && P.s.state === 'fly' && P.s.v > 8;
    if (!source || !flying || !a || night>.45) { this.garden = null; return; }
    const {p,pan,gain,cutoff,route} = source;
    const near = Math.abs(a.y-p.y)<5 && Math.hypot(a.x-p.x,a.z-p.z)<8 && cutoff>1000;
    if (near && this.garden !== p && this.time >= (this.nextPass ?? 0)) {
      this.nextPass = this.time + between(14,26);
      this.settle(2.4);
      const v = this.mix.play('flock',gain*.83,pan,{at:p,cutoff,route,rate:between(1,1.14)});
      if (v) v.district = true;
    }
    this.garden = near ? p : null;
  }
  call() {
    if (this.replyAt || this.time < (this.restUntil ?? 0) || (!marrakech && Math.random() > .48)) return;
    const here = this.world?.places?.here;
    const P = this.world?.player;
    if (!here || P?.mode !== 'cat' || P.hush?.(this.s.ear)) return;
    this.caller = this.neighbour(P,here);
    if (!this.caller) return;
    if (marrakech && this.s.from(this.caller.p).d > 7 && Math.random() > .48) return;
    this.replyAt = this.time + (marrakech ? between(1.35,2.4) : between(1.9,3.8));
  }
  neighbour(P,here,chosen) {
    let nearest = 14, candidate;
    for (const cat of here?.g?.life?.cats || []) {
      if ((chosen && chosen !== cat) || cat.clip === 'sleep' || (marrakech && cat.clip==='wash') || P.hush?.(cat.p)) continue;
      const {d} = this.s.from(cat.p);
      if (d>=nearest) continue;
      const {ear,paths}=this.s;
      const path=propagation(this.s,cat.p);
      if (path ? path.level<.1 : (blocked(P.solid,ear,cat.p,d) || paths?.screened(ear,cat.p)) && !paths?.route(ear,cat.p)) continue;
      nearest=d; candidate=cat;
    }
    return candidate;
  }
  reply(P,here) {
    if (!this.replyAt || this.time < this.replyAt) return;
    if (marrakech && P.c.meow > 0) return;
    this.replyAt = null;
    if (P.mode !== 'cat' || P.hush?.(this.s.ear)) return;
    const at = this.neighbour(P,here,this.caller)?.p;
    if (!at) return;
    const {d:nearest,pan:side} = this.s.from(at);
    const close = marrakech && nearest<7;
    const kind = close && this.answered ? 'trill' : 'meow';
    const voice = this.mix.play(kind,.24*attenuation(nearest,5),side,{rate:between(.82,.92),cutoff:6500,at});
    if (voice) {
      voice.district=true;
      this.answered=kind==='meow';
      this.restUntil=this.time+(close ? between(20,40) : between(55,100));
    }
  }
  // Read the same gesture clocks as the models. No timer should finish a
  // grooming movement that was interrupted by a jump or a call.
  wildlife(P,life,env) {
    const m = this.mix, s = this.s, states = this.gestures;
    const clean = (cat,t,at) => {
      const phase = t >= 0 && t < 8.3 ? Math.floor(t/1.35) : -1;
      const last = states.get(cat);
      states.set(cat,phase);
      if (phase < 0 || last === phase || t%1.35 > .25) return;
      const {d,pan} = at ? s.from(at) : {d:0,pan:P.cat.wash.leg ? .13 : -.13};
      const wipe = phase%2 === 1;
      const gain = at ? .09*attenuation(d,2) : .094;
      if (d < 5) m.play('silk',wipe ? gain*.53 : gain,pan,
        {at,priority:at ? 1 : 2,rate:wipe ? between(.82,.94) : between(1.08,1.23),cutoff:wipe ? 4600 : 12500});
    };
    if (P.mode === 'cat' && P.cat?.wash) clean(P.cat,P.cat.wash.t);
    for (const cat of life?.cats || []) {
      if (s.from(cat.p).d < 6) clean(cat,cat.clip==='wash' ? cat.t : -1,cat.p);
    }
    for (const b of life?.storks || []) {
      const last = states.get(b);
      states.set(b,b.state);
      const {d,pan} = s.from(b.p);
      if (d > 25) continue;
      if (b.state==='back') m.library.load('twig');
      if (last==='back' && b.state==='home')
        m.play('twig',.27*attenuation(d,7),pan,{at:b.p});
      if (last==='home' && b.state==='off')
        m.play('wing',.24*attenuation(d,7),pan,{at:b.p});
    }
    if (P.mode==='stork' && P.s.state!=='stand') {
      const {bank=0,v,brake=0} = P.s, speed = clamp((v-4)/18);
      // The wind travels with the head. It banks with the bird, even when
      // the camera looks back towards the square.
      m.bed('soar','soar',(.043+.10*speed)*clamp(v/7)*(.68+.32*env.wind),clamp(bank*.5,-.6,.6),
        3100+8800*speed,'world',.94+.10*speed);
      if (brake>.45 && !this.braking) m.play('feather',.10+.07*speed,-.22*bank,{rate:.78});
      this.braking = brake>.45;
    } else this.braking = false;
  }
  // The mesh carries the animated feet and wing folds. Keep one point per
  // pigeon so a playing voice follows that bird, even when the camera turns.
  pigeons(env) {
    const m = this.mix, s = this.s;
    for (const flock of this.world.wild?.flocks || []) {
      if (!flock.visible) { this.gestures.delete(flock); continue; }
      const folded = flock.geometry.attributes.iB, xyz = flock.instanceMatrix.array;
      let birds = this.gestures.get(flock);
      if (!birds) this.gestures.set(flock,birds=[]);
      let rise, land, perch, n=0;
      for (let i=0;i<flock.count;i++) {
        const j = 16*i+12, p = birds[i] ||= {};
        p.x=xyz[j]; p.y=xyz[j+1]; p.z=xyz[j+2];
        const closed = folded.getY(i)>.5;
        p.d = s.from(p).d;
        if (p.closed && !closed) {
          if (p.coo && m.active.has(p.coo)) m.stop(p.coo);
          p.coo = null;
          if (p.d<16) {
            n++;
            if (!rise || p.d<rise.d) rise=p;
          }
        }
        if (closed && p.d<14) {
          if (!perch || p.d<perch.d) perch=p;
          if (p.closed===false && p.d<7 && (!land || p.d<land.d)) land=p;
        }
        p.closed = closed;
      }
      const play = (kind,at,gain,rate) => m.play(kind,gain*attenuation(at.d,6),s.from(at).pan,
        {at,rate,priority:kind==='feather' ? 1 : 2});
      if (rise && this.time >= (birds.nextRise ?? 0)) {
        const group=n>1;
        if (play(group ? 'flock' : 'wing',rise,group ? .25+.014*Math.min(6,n) : .21,between(1,1.14))) {
          birds.nextRise=this.time+(group ? 1.65 : .34);
          this.settle(group ? 1.8 : .65);
        }
      } else if (land && this.time >= (birds.nextLand ?? 0)) {
        if (play('feather',land,.11,between(1.08,1.22))) birds.nextLand=this.time+.95;
      }
      if (perch && env.birds>.12 && this.time>=this.quietUntil && this.due(flock,5,12,this.scoped))
        perch.coo=play('coo',perch,.21*env.birds,between(.9,1.07));
    }
  }
  // The dancer lands as the positive half of the vertical sine ends.
  // The front row closes its palms at the crest of beatK, a quarter beat later.
  circleFoley(crowd) {
    const {dancer, listeners, rows} = this.s.places, late = this.s.latency || 0;
    const now=this.world.many?.folk?.time;
    if (!dancer || !Number.isFinite(now)) return;
    const m=this.mix, voice=m.drumVoice?.();
    const last=this.lastContact ||= {};
    const cue=(kind,period,phase,at,gain,spread,beat=60/104,id=kind,time=now) => {
      const {d,pan}=this.s.from(at);
      if (d>=14) return;
      m.library.load(kind);
      const n=Math.ceil((time/beat-phase)/period);
      const wait=(n*period+phase)*beat-time;
      if (wait-late>.16 || last[id]===n) return;
      last[id]=n;
      const level=gain*attenuation(d,4.6)*clamp((14-d)/5);
      m.play(kind,level,pan,{at,wait:Math.max(0,wait-late-.01+between(-spread,spread)),
        group:'people',priority:1,fade:.003,cutoff:13500/(1+d/9)});
    };
    cue('slipper',2,1,dancer,.215,.004);
    for (const row of rows || []) if (row.at.length) {
      const mine=row.id==='drums' && voice;
      // The dakka has its own hands in the recording. By day the row keeps the time of the phrase one hears (dakka.js).
      if (mine?.movement != null) continue;
      const beat=60/row.bpm, time=mine ? m.x.currentTime-mine.start+.25*beat-late : now, n=Math.ceil(time/beat-.25), near=row.at.filter(p=>this.s.from(p).d<9), l=near.length ? near : row.at;
      cue('palm',1,.25,l[((n%l.length)+l.length)%l.length],.15+.10*crowd,.014,beat,row.id,time);
    }
    // In low detail the front row isn't drawn. The dancer still claps.
    if (!listeners?.length) {
      cue('palm',1,0,{x:dancer.x,y:dancer.y+1.16,z:dancer.z},.21,.006);
      return;
    }
    const n=Math.ceil(now/(60/104)-.25);
    const at=listeners[((n%listeners.length)+listeners.length)%listeners.length];
    cue('palm',1,.25,at,.22+.15*crowd,.014);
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
      if (P.mode !== 'cat') this.replyAt = this.caller = null;
      this.flight = P.s.state;
      for (const id of P.mode === 'cat' ? ['meow','grass','call','claw','lap'] : ['wing','feather','flock'])
        m.library.load(id);
      if (marrakech) {
        const close = P.mode === 'cat' ? ['pad','dust','splash','trill','silk','flock','wing','bark']
          : ['bill','stone','dust','soar'];
        for (const id of close) m.library.load(id);
        for (const id of ['swift','coo','feather']) m.library.load(id);
      }
      m.library.load('tile');
      m.library.load('paper');
      if (this.time > .2 && !P.hush?.(ear)) m.play('feather',.14,jitter(),{rate:P.mode === 'cat' ? .85 : 1.17});
    }
    const here = w?.places?.here;
    if (here?.ears !== this.ears) {
      this.scoped.clear();
      this.previous.clear();
      this.resetContacts();
      this.nextProbe=0;
      for (const v of m.active) if (v.district) m.stop(v);
      this.ears = here?.ears;
      this.phase = 0;
    }
    if ((this.phase -= dt) > 0) return;
    this.phase = .10;
    s.paths?.refresh(P.solid,ear,here,this.time);
    if (this.time >= (this.nextProbe ?? 0)) {
      this.nextProbe=this.time+(w?.low ? .25 : .16);
      s.walls=shelter(P.solid,ear);
    }
    const env = environment(sceneTime ?? this.time,w?.hourNow ?? 8,night,ear);
    const vault = HERE.id==='badi' && underground(P.solid,ear);
    if (vault && !this.inVault) {
      for (const v of m.active) if (v.placeCall || /^(coo|swift|bunting|nest|billroll)-/.test(v.file)) m.stop(v);
    }
    this.inVault=vault;
    if (marrakech && !vault) this.pigeons(env);
    m.track();
    this.reply(P,here);
    if (marrakech && !vault) this.wildlife(P,here?.g?.life,env);
    if(P.mode==='stork' && P.s.state==='fly' && P.s.p && P.s.v>7 && w?.land?.heightAt) {
      const a=P.s.p;
      // The camera trails the bird. Use the actual feet for a low pass.
      const overWater=w.land.heightAt(a.x,a.z)<SEA+.03;
      const skim=overWater ? clamp(1-Math.max(0,a.y+32)/5)*clamp((P.s.v-7)/11) : 0;
      if(skim>.16) m.bed('skim','river',.36*skim,clamp(P.s.bank||0,-.8,.8),11800,'world',1.18);
      if(skim>.24 && !this.skimHit && this.time>(this.nextSkim||0)) {
        this.skimHit=true;this.nextSkim=this.time+6;
        s.burst(2100,.8,.085*skim,.08,.54,'bandpass',540,s.mix.buses.world);
      }
      this.skimming=skim>.16;
    } else this.skimming=false;
    if (!this.skimming) this.skimHit=false;
    s.environment = env;
    // Sample once per director tick. The same shelter applies to the street,
    // moving traffic and leaves, including across camera turns.
    this.gardenDepth = P.mode==='cat' && !P.ferry ? s.places?.gardenAt?.(ear) || 0 : 0;
    const room = zone(P,ear,s.places?.bridge,s.walls);
    if (this.gardenDepth>.75) {
      for (const v of m.active) if (/^(road|hoof|snort|click|jingle|horn)-/.test(v.file)) m.stop(v,.06);
    }
    const indoors = room === 'hall';
    const guests = w?.guests !== false && !s.places?.quietAt?.(ear);
    if (m.loop) surroundings(this,P,here,room,env,guests);
    const crowd = s.places?.crowdLevel ?? env.traffic;
    if (!guests) for (const v of m.active) if (v.group === 'people') m.stop(v);
    if (P.mode === 'cat' && P.c.still > 6 && P.c.ground && !P.c.pose?.drink && !P.hush?.(P.c.p)) {
      const washing = marrakech && P.cat?.wash?.t >= 0;
      if (!marrakech || !P.c.meow)
        m.bed('purr','purr',(.19 + .025*Math.sin(this.time*.73))*(washing ? .47 : 1),.02,3400,'animals');
    }
    this.basinGain = this.bankGain = 0;
    this.cafeGain = 0;
    if (!indoors) {
      this.transport(P,room);
      const best = new Map();
      const offer = p => offerSource(best,this.previous,s,P.solid,p);
      for (const p of sources(s.basins,here?.ears)) offer(p);
      for (const p of town) offer(p);
      const cafe = s.places?.cafe;
      if (guests && cafe) {
        if (cafe !== this.cafe) {
          this.cafe = cafe;
          this.terrace = {...point(cafe),kind:'voices',g:.18,r:8,cafe:true};
        }
        offer(this.terrace);
      }
      const birds = best.get('birds');
      if (!marrakech || birds?.p.name === 'doves in the palms') this.gardenPass(P,birds,night);
      // Only a circle that is actually sounding can draw the ear away from its neighbours.
      let inside = 0;
      if (guests) for (const k of circles) {
        const source = best.get(k);
        if (source && source.d < 16 && m.sounding(k)) inside = Math.max(inside,clamp((16-source.d)/10));
      }
      const byDancer = marrakech && guests && best.get('gnaoua')?.d<18;
      const drums = marrakech && guests && best.get('drums');
      const focus = drums && drums.d<15 && m.drumVoice()?.movement != null ? clamp((15-drums.d)/10) : 0;
      this.previous.clear();
      for (const [k,{p,d,pan,gain:g,cutoff,route}] of best) {
        // Leave headroom for the nearby contacts on a twelve-voice device.
        if (w?.low && (byDancer || focus>0) && (k==='avenue' || (k==='tales' && d>40) || (k==='grill' && d>24))) continue;
        if (crowds.includes(k) && !guests) continue;
        if (vault && (k==='avenue' || k==='birds' || k==='buntings' || k==='storks' || k==='nightfall')) continue;
        this.previous.set(k,p);
        if (p === this.terrace) this.cafeGain = g/.18;
        if (s.basins.includes(p) || (marrakech && k==='fountain')) this.basinGain = Math.max(this.basinGain,g);
        const group = crowds.includes(k) ? 'people' : ['storks','birds','buntings','nightfall'].includes(k) ? 'animals' : 'world';
        const activity = p.tables?.length ? terraceActivity(this,p) : null;
        if (beds[k]) {
          let level = .98, tone = cutoff;
          if (k === 'voices') level = .94*crowd*(activity?.gain ?? 1);
          if (k === 'crowd') level *= crowd;
          if (k === 'avenue') {
            if ((s.places?.quietAt?.(ear) && !p.beyond) || ear.y>40) continue;   // beyond: placed outside the walls of a quiet place
            level *= env.traffic*clamp((40-ear.y)/20);
            level *= 1-.68*this.gardenDepth;
            tone = Math.min(tone,2200-1370*this.gardenDepth);
            if (g*level < .007) continue;
          }
          if (k === 'nightfall') level *= clamp((night-.23)/.63);
          if (k === 'fronds') level *= .22+.54*env.wind;
          if (['fronds','ripple','nightfall'].includes(k) && g*level<.009) continue;
          // The ring of listeners screens the edge of the drums and reeds.
          // Keep the crossing between circles gradual, with the closest one clear.
          const circle = circles.includes(k);
          if (circle) {
            const outside = clamp((d-9)/20)*inside;
            level *= 1 - .42*outside;
            tone = Math.min(tone, 15500/(1+3.5*outside));
            if (k === 'drums') level *= 1 - (1-crowd)*clamp((d-120)/50);
          }
          // Make room for the clay drums only inside the evening circle.
          if (focus) {
            if (k==='voices') level *= 1-.43*focus;
            if (k==='crowd') level *= 1-.22*focus;
            if (k==='snakes') {
              level *= 1-.45*focus;
              tone = Math.min(tone, 15500/(1+6.5*focus));
            }
          }
          const take = marrakech && k === 'drums' && crowd >= .7 ? 'dakka' : beds[k];
          const voice = m.bed(k,take,g*level,pan,tone,group,1,p,route);
          if (circle && d < 16 && take !== 'dakka') {
            m.library.load('applause');
            // A short response at a successful handover only. No extra break in the music.
            if (voice?.join != null && this.time >= this.quietUntil && this.time >= (this.nextClaps ?? 0) && Math.random() < .5) {
              const wait = Math.max(0,voice.join-s.x.currentTime-.15);
              m.play('applause',.38*g,pan,{group,at:p,route,cutoff,wait,priority:1});
              this.nextClaps = this.time + between(40,80);
            }
          }
        }
        const event = (id,kind,min,max,amount) => {
          if (amount*g < .004) return;
          m.library.load(kind);
          if (this.time < this.quietUntil || !this.due(id,min,max,this.scoped)) return;
          let at=p, level=g, direction=pan, tone=cutoff;
          if (p.tables?.length && k==='voices') {
            const target = tableEvent(this,P,p,kind);
            if (!target) return;
            at=target.at; direction=target.pan;
            level=(p.g ?? .12)*attenuation(target.d,6);
            tone=15000/(1+target.d/20);
          }
          const v = m.play(kind,amount*level,direction,{group:kind==='gull'?'animals':group,cutoff:tone,priority:1,at,...(at===p ? {route} : {})});
          if (v) v.district = true;
        };
        switch (k) {
          case 'boats': event(k,'hull',5,17,.83); break;
          case 'traffic': {
            // The close passing engine belongs at the crossing. Farther into
            // the park only the diffuse avenue should carry.
            const pass = HERE.id==='marrakech' ? clamp((42-d)/21)*(1-this.gardenDepth)**2 : 1;
            event(k,'road',12,35,env.traffic*pass);
            break;
          }
          case 'storks': {
            const birds = here?.g?.life?.storks;
            if (!birds?.length) event(k,'nest',22,62,1-night);
            else if (birds.some(b => b.clip==='preen' && b.state==='home' && Math.hypot(b.p.x-p.x,b.p.z-p.z)<1))
              event(k,'feather',9,23,.5);
            // Animated bills already call Sound.clatter on contact.
            break;
          }
          case 'birds': if (!marrakech || d<54) event(k,'coo',6,18,env.birds); break;
          case 'sea': event(k,'gull',16,40,.72*(1-night)); break;
          case 'buntings': event(k,'bunting',5,19,env.birds); break;
          case 'sellers': {
            // The bell rings while the hand shakes it (water in crowd.js).
            const t = w?.many?.folk?.time;
            if (!p.of || !Number.isFinite(t)) event(k,'cups',3,9,.8*crowd);
            else if (Math.sin((t+(this.s.latency || 0))*.5+p.of.x) > .35) {
              if (!this.scoped.has(k)) this.scoped.set(k,this.time);   // the first ring comes with the first shake
              event(k,'cups',1.7,2.4,.8*crowd);
            }
            else this.scoped.delete(k);
            break;
          }
          case 'juice': {
            // The lever comes down once in every turn of its own sine (the sellers in crowd.js).
            const t = w?.many?.folk?.time, turn = (t*1.3+p.lever)/6.28318;
            if (!Number.isFinite(turn)) event(k,'press',6,17,.6);
            else {
              const n = Math.ceil(turn), wait = (n-turn)*6.28318/1.3-(this.s.latency || 0);
              if (this.pressed?.at !== p) this.pressed = {at:p,n:wait < .13 ? n-1 : n};
              m.library.load('press');
              if (wait < .13 && this.pressed.n !== n && this.time >= this.quietUntil) {
                this.pressed.n = n;
                const v = m.play('press',.6*g,pan,{group:'people',cutoff,priority:1,at:p,route,wait});
                if (v) v.district = true;
              }
            }
            break;
          }
          case 'grill': event(k,'sizzle',4,14,.7); break;
          case 'voices':
            if (activity && !activity.active) break;
            event(k,'whisper',10,24,.52*crowd);
            if (!p.cafe && !p.name?.startsWith('cafe terrace') && (!cafe || p.x !== cafe[0])) break;
            event('glass','glass',5,20,.78);
            event('tea','tea',23,68,.65);
            break;
        }
      }
      // each palm and slipper has its own reach; the circles stand 25 to 33 m apart
      if (marrakech && guests) this.circleFoley(crowd);
      this.nearby(P,env,guests,best);
    }
    m.sweep();
    m.report(room,here?.s.id || 'Hassan');
  }
  nearby(P,env,guests,best) {
    const s = this.s, m = this.mix, w = this.world, e = s.ear;
    this.bankGain = 0;
    // Sample the height map around the ear to locate the river edge.
    if (!this.skimming && e.y < 5 && e.y > -45 && SEA > -99 && w?.land?.heightAt && !best.has('sea') && !best.has('water')) {
      let nearest = Infinity, pan = 0, bank;
      for (const r of [0,7,17,34]) {
        for (let i=0;i<(r ? 8 : 1);i++) {
          const a = i*Math.PI/4, x=e.x+r*Math.cos(a), z=e.z+r*Math.sin(a);
          if (w.land.heightAt(x,z) > SEA+.03) continue;
          const p = s.from({x,y:-32,z});
          if (p.d < nearest) { nearest=p.d; pan=p.pan; bank={x,y:-32,z}; }
        }
        if (nearest < Infinity) break;
      }
      if (nearest < 41) {
        this.bankGain = attenuation(nearest,21);
        const ocean = e.z < -1270 && e.x < -480;
        m.bed('bank',ocean?'surf':'river',.27*attenuation(nearest,10),pan*.76,13500,'world',1,bank);
      }
    }
    if (this.time < this.quietUntil) return;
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
          m.play('whisper',.11*(s.places?.crowdLevel ?? 1)*attenuation(closest,5),s.from(who).pan,{group:'people',cutoff:4900,priority:1,at:who});
      }
    }
  }
  transport(P,room) {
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
      const {pan,d:bodyDistance} = s.from(centre), cut = blocked(P.solid,s.ear,train,dist);
      s.rail.side.pan.setTargetAtTime(pan,s.x.currentTime,.12);
      const speed = clamp((motion?.speed ?? 9.5)/9.5);
      if (speed>.35 && dist<22 && !cut) this.settle(1.7);
      const g = .63 * attenuation(dist,19) * (cut ? .42 : 1);
      const approach = clamp(((this.distance ?? bodyDistance)-bodyDistance)/Math.max(.09,this.time-(this.seenAt ?? 0)),-22,22);
      this.distance=bodyDistance; this.seenAt=this.time;
      for (const id of ['roll','joint','bell','gull']) m.library.load(id);
      m.bed('rail','roll',g*speed,pan,cut?740:9500,'world',(.7+.3*speed)*343/(343-approach),centre);
      // The centre of each carriage crosses the listener's plane only once.
      // Reject jumps when switching animal or visiting a distant district.
      const first=asPoint(p.tram[0]), last=asPoint(p.tram.at(-1));
      const dx=last.x-first.x, dz=last.z-first.z;
      const axial=((centre.x-s.ear.x)*dx+(centre.z-s.ear.z)*dz)/Math.max(1,Math.hypot(dx,dz));
      if (speed>.28 && dist<24 && Math.abs(axial-this.axial)<4) {
        for(const offset of [-29,-14.5,0,14.5,29]) {
          if((this.axial+offset<0)===(axial+offset<0)) continue;
          if(this.time<(this.nextAxle||0)) break;
          this.nextAxle=this.time+.42;
          if (room==='bridge') deckResponse(s,g*speed,s.from(train).pan,offset);
          impact(s,'world',s.from(train).pan,between(75,93),.115*g*speed,.25);
          impact(s,'world',s.from(train).pan,124,.048*g*speed,.11,.115);
        }
      }
      this.axial=axial;
      if (speed>.35 && this.due('joint',1.8/speed,4.7/speed))
        m.play('joint',.57*g*speed,s.from(train).pan,{group:'world',cutoff:cut?800:8800,at:train});
      if (motion && motion.departure !== this.departure && motion.sinceStart < 1.2 && this.time-this.lastBell>40) {
        const at = point(p.tram[motion.direction>0 ? p.tram.length-1 : 0]), head = s.from(at);
        m.play('bell',.26*attenuation(head.d,26),head.pan,{group:'world',at,cutoff:cut?900:12000});
        this.lastBell=this.time;
      }
    }
    if(!train || dist>=100) this.distance=this.axial=undefined;
    this.departure=motion?.departure;
    for (const boat of p.ferries || []) ferrySounds(this,boat);
    for (const c of p.carriages || []) carriageSounds(this,c);
    if (p.mopeds) mopedSounds(this,p.mopeds);
  }
}

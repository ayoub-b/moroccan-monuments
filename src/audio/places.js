// The broad sound that remains between local contacts. A district may be
// loaded half a kilometre before we reach it. Listen at the ear, not at load.
import { propagation } from './propagation.js';
import { HERE } from '../core/here.js';
import { soukRadius } from '../marrakech/souk.js';
import { attenuation, between, clamp } from './space.js';

export function groundPlace(page,ear,here) {
  const {x,z} = ear;
  if (page === 'marrakech') return soukRadius(x,z) < 1.09 ? 'souks' : null;
  if (page !== 'rabat') return page;
  if (here?.s && (here.in?.(x,z) || Math.hypot(x-here.s.x,z-here.s.z)<here.s.r))
    return here.s.id;
  if (Math.abs(x)<175 && z>-130 && z<325) return 'tower';
  return null;
}

export function underground(solid,ear) {
  return ear.y < -.12 && !!solid?.under?.(ear.x,ear.z);
}

// All layers use the normal voice budget, visibility rules, user buses and
// room sends. Short calls answer on their own clocks, independent of loops.
export function surroundings(director,P,here,room,env,guests) {
  const s=director.s, m=s.mix, e=s.ear;
  const A=s.world?.acoustics;
  const garden=director.gardenDepth || 0;
  const place=P.mode==='cat' && room!=='hall' && !P.hall?.(P.c.p)
    ? (garden>0 ? 'gardens' : groundPlace(HERE.id,e,here)) : null;
  if (place!==director.place) {
    director.place=place;
    director.nextCall=director.time+between(.85,1.60);
    director.firstBird=true;
    for (const v of m.active) if (v.placeCall) m.stop(v);
  }
  if (!place) return;
  const {x,z}=e, {cover,ceiling}=s.walls;
  const day=1-env.night, wind=env.wind;
  const bearing=(a,b)=>((a-x)*e.rx+(b-z)*e.rz)/Math.max(3,Math.hypot(a-x,b-z));
  const people=guests && !P.hush?.(e) && !P.hush?.(P.c.p);
  const drift=Math.sin(.29*director.time+x*.04+z*.06);
  const layer=(kind,gain,pan,cutoff=13500,group='world',rate=1,offset=0)=>
    m.loop(kind,gain,pan,cutoff,group,rate,offset);
  // Keep the loop clock running across thresholds. Its apparent position
  // follows the first opening, and the mixer slews delay, tone and level.
  const local=(kind,at,path,gain,cutoff,group='world',rate=1)=>
    m.loop(kind,gain*path.level,0,Math.min(cutoff,path.cutoff),group,rate,0,at,path.route);
  const call=(kind,gain,at,lo,hi,rate=1)=>{
    m.library.load(kind);
    if (director.time<director.nextCall || director.time<director.quietUntil || day<.12) return;
    const v=m.play(kind,gain*(.4+.6*day),s.from(at).pan,{at,own:true,group:'animals',
      priority:1,cutoff:6200,rate:rate*between(.93,1.07)});
    if (v) {
      v.placeCall=true;
      director.firstBird=false;
      director.nextCall=director.time+between(lo,hi);
    }
  };
  const colony=()=>{
    if (director.time<director.nextCall) { m.library.load('nest'); return; }
    // Choose a distant nest. Nearby animated birds already sound their bills.
    const nests=here?.ears?.filter(p=>p.kind==='storks' && s.from(p).d>11);
    if (!nests?.length) { director.nextCall=director.time+2; return; }
    const at=nests[Math.floor(director.nextCall*3)%nests.length];
    const full=director.firstBird || Math.sin(director.nextCall)>0;
    call(full?'nest':'billroll',full ? .395 : .59,at,6,13,place==='chellah' ? 1.03 : .81);
  };
  switch(place) {
    case 'tower': {
      const river=bearing(420,-230);
      const edge=clamp(Math.min(175-Math.abs(x),z+130,325-z)/55);
      layer('colonnade',edge*(.216+.052*wind),.23*drift,8500-3300*cover,'world',.93+.06*wind);
      layer('estuary',edge*.170,.32*river,7700);
      m.bed('distantRiver','river',edge*.28,river*.36,4200,'world',.9,undefined,undefined,true);
      if (edge>.35) call('gull',.20,{x:x+38,y:e.y+16,z:z-27},7,16,.91);
      break;
    }
    case 'chellah': {
      const spring=here?.ears?.find(o=>o.kind==='water');
      layer('grove',.174,spring ? .38*bearing(spring.x,spring.z) : .19,8100);
      layer('canopy',.148+.049*wind,-.28+.14*drift,11200,'world',.92+.12*wind);
      colony();
      break;
    }
    case 'kasbah': {
      const lane=clamp(.3+cover);
      layer('tide',.166-.046*lane,.41*bearing(-900,-1490),9400-5100*lane);
      if (people) {
        m.bed('laneVoices','voices',.59+.11*lane,.32,4800,'people',.97,undefined,undefined,true);
        layer('alley',.124+.055*lane,-.52*drift,7000,'people',.91);
      }
      break;
    }
    case 'rouah': {
      // Depth along the dog-leg gate. The street stays at the outer arch.
      const depth=((x+1768.5)*6+z-581.6)/Math.sqrt(37);
      const bend=clamp((depth+1)/14)*(ceiling ? 1 : cover);
      layer('arch',.266-.026*bend,.57*bearing(-1773,581),11200/(1+5.4*bend),'world',1,4.8);
      break;
    }
    case 'gardens': {
      // The fountain, palm crowns and birds already have positions on the map.
      layer('citrus',Math.sqrt(garden)*(.164+.058*wind),.16*drift,7600,'world',.94+.08*wind);
      break;
    }
    case 'souks': {
      const edge=clamp((1.09-soukRadius(x,z))/.14);
      const activity=edge*(.65+.35*day);
      if (people) {
        layer('bazaar',.246*activity,.21*bearing(670,-163),9000,'people');
        layer('alley',(.19+.065*drift)*activity,.58*drift,8200,'people',1.08,4);
        const smith=A?.works.find(f=>f.kind==='copper' && f.active);
        if (smith) {
          const {d}=s.from(smith);
          if (d<45) local('copper',smith,propagation(s,smith),
            .252*activity*attenuation(d,13)*clamp((45-d)/12),6400,'people',.94+.025*drift);
        }
      }
      break;
    }
    case 'bahia': {
      const inside=room==='room', gallery=room==='pavilion';
      // The court recording is broader than the close jet. Select by
      // transmitted strength so a nearer bowl behind a wall cannot win.
      let best;
      for (const at of A?.fountains || []) {
        if (!at.running) continue;
        const {d}=s.from(at);
        if (d>50) continue;
        const path=propagation(s,at), gain=attenuation(d,28)*clamp((50-d)/12);
        const score=gain*path.level*(at===director.bowl ? 1.1 : 1);
        if (!best || score>best.score) best={at,path,gain,score};
      }
      director.bowl=best?.at;
      if (best) local('riad',best.at,best.path,best.gain*(inside ? .13 : gallery ? .24 : .284),inside ? 3200 : 11000);
      // In a dry court the arcades remain audible even when all the
      // fountains stop. Fade their room tone under nearby running water.
      const water=best ? best.gain*best.path.level : 0;
      const hush=inside ? .319 : gallery ? .166 : .205*clamp((.68-water)/.45);
      if (hush) layer('passage',hush,0,4900);
      if (!inside && director.time>=director.nextCall) {
        const bird=here?.ears?.filter(p=>p.kind==='buntings').sort((a,b)=>s.from(a).d-s.from(b).d)[0];
        if (bird) call('bunting',.18*attenuation(s.from(bird).d,18),bird,7,15);
      }
      break;
    }
    case 'badi': {
      const below=underground(P.solid,e);
      const shelter=room==='room'||room==='pavilion';
      if (below) {
        // Wind reaches the vault from the stair or the sunken garden.
        // Place the air just on the far side so closing the arch matters.
        let strongest;
        for (const door of A?.doors || []) {
          if (door.id!=='stair to the light' && door.id!=='way to the sunken garden') continue;
          if (!door.open) continue;
          const at={x:door.x+door.nx,y:door.y+1,z:door.z+door.nz};
          const path=propagation(s,at), gain=attenuation(s.from(at).d,14);
          if (!strongest || gain*path.level>strongest.score) strongest={at,path,gain,score:gain*path.level};
        }
        if (strongest) local('rampart',strongest.at,strongest.path,.15*strongest.gain,2400,'world',.95+.1*wind);
        layer('cistern',.265,.23*bearing(29,71),9600,'world',.98,1.55);
      } else {
        layer('rampart',(.249+.032*wind)*(shelter ? .76 : 1),.27*drift,shelter?3400:10500,'world',.95+.1*wind);
        colony();
      }
      break;
    }
  }
}

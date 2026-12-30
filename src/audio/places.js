// The broad sound that remains between local contacts. A district may be
// loaded half a kilometre before we reach it. Listen at the ear, not at load.
import { HERE } from '../core/here.js';
import { soukRadius } from '../marrakech/souk.js';
import { between, clamp } from './space.js';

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
  const call=(kind,gain,at,lo,hi,rate=1)=>{
    m.library.load(kind);
    if (director.time<director.nextCall || director.time<director.quietUntil || day<.12) return;
    const v=m.play(kind,gain*(.4+.6*day),s.from(at).pan,{at,route:null,own:true,group:'animals',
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
    const at=nests?.length ? nests[Math.floor(director.nextCall*3)%nests.length] : {x:x+15,y:e.y+12,z:z-20};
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
        layer('copper',.252*activity,.61*bearing(694,-177),6400,'people',.94+.025*drift);
      }
      break;
    }
    case 'bahia': {
      const inside=room==='room', gallery=room==='pavilion';
      const fountain=x < -55 ? bearing(-84,4) : z < -20 ? bearing(-11.5,-38) : bearing(0,0);
      layer('riad',inside ? .068 : gallery ? .24 : .284,.35*fountain,inside?1450:11000);
      if (inside || gallery) layer('passage',inside ? .319 : .166,-.18*fountain,4900);
      if (!inside) call('bunting',.18,{x:x-8,y:e.y+6,z:z-4},7,15);
      break;
    }
    case 'badi': {
      const below=underground(P.solid,e);
      const shelter=room==='room'||room==='pavilion';
      layer('rampart',below ? .043 : (.249+.032*wind)*(shelter ? .76 : 1),.27*drift,
        below?810:shelter?3400:10500,'world',.95+.1*wind);
      if (below) {
        layer('cistern',.265,.23*bearing(29,71),9600,'world',.98,1.55);
      } else colony();
      break;
    }
  }
}

import { propagation } from '../../src/audio/propagation.js';
import { Acoustics, boxed } from '../../src/core/acoustics.js';
import { Firm } from '../../src/core/firm.js';
import { heard } from '../../src/core/events.js';
import { CatAudio } from '../../src/audio/cat.js';
import { carriageSounds, mopedSounds } from '../../src/audio/carriage.js';
import { gardenDepth } from '../../src/marrakech/garden-depth.js';
import { groundPlace, underground } from '../../src/audio/places.js';
import { ferrySounds, leadBlade } from '../../src/audio/ferry.js';
import { head, incidence, shelter } from '../../src/audio/depth.js';
import { headphoneSetting } from '../../src/audio/controls.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { counts } from '../../src/audio/bank.js';
import { Library, shuffle } from '../../src/audio/library.js';
import { listener, zone, sources, family, reach, blocked, environment, offerSource, transmission, loudness } from '../../src/audio/space.js';
import { ferry, service } from '../../src/site/crossings.js';
import { ridingPoint, landing, docks } from '../../src/site/passengers.js';
import { Director } from '../../src/audio/director.js';
import { Sound } from '../../src/sound.js';
import { Mixer } from '../../src/audio/mixer.js';
const json = path => JSON.parse(readFileSync(path,'utf8'));
test('cut list, files and runtime totals match',()=>{
  const sheet=json('docs/audio/cuts.json');
  assert.deepEqual(Object.keys(counts),Object.keys(sheet));
  const names=[];
  for(const [k,n] of Object.entries(counts)) {
    assert.equal(n,sheet[k].length);
    sheet[k].forEach((a,i)=>{
      assert.equal(a.file,k+'-'+(i+1));assert(a.in>=0 && a.out>a.in);
      names.push(a.file+'.mp3');
    });
  }
  assert.deepEqual(names.sort(),readdirSync('public/audio').sort());
});
test('shuffle bags include every cut once and avoid repeats across boundaries',()=>{
  let seed=812;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(const n of [2,3,4,5,6,8]){
    let last;
    for(let i=0;i<2000;i++){
      const bag=shuffle(Array.from({length:n},(_,k)=>k),last,random);
      assert.equal(new Set(bag).size,n);assert.notEqual(bag.at(-1),last);last=bag[0];
    }
  }
});
test('cold cache, three concurrent requests, partial failure and synth mode',async t=>{
  let active=0,high=0,total=0;
  t.mock.method(globalThis,'fetch',async url=>{
    total++;high=Math.max(high,++active);
    await new Promise(resolve=>setTimeout(resolve,1));active--;
    return {ok:!url.includes('meow-2'),arrayBuffer:()=>url};
  });
  const lib=new Library({decodeAudioData:x=>x},true);
  assert.equal(lib.take('meow'),undefined);
  lib.load('meow');lib.load('lap');
  while(lib.running) await new Promise(resolve=>setTimeout(resolve,1));
  assert.equal(high,3);assert.equal(total,10);assert(lib.failures.has('meow-2'));
  for(let i=0;i<20;i++)assert.notEqual(lib.take('meow').file,'meow-2');
  const muted=new Library(null,false);muted.load('row');assert.equal(muted.files.size,0);
  const s=new Sound();s.start();s.mute(true);s.curtain(true);assert(!s.x);
});
test('listener rotates with view, overhead zoom stays stable, walls block',()=>{
  const s=new Sound(),p={mode:'cat',camP:{x:0,y:0,z:0},camT:{x:0,y:0,z:-2}};
  const q={x:7,y:0,z:0};s.ear=listener(p);assert(s.from(q).pan>.7);
  p.camT.z=2;s.ear=listener(p);assert(s.from(q).pan<-.7);
  p.camT.z=0;assert.equal(listener(p,s.ear).rx,-1);
  assert(blocked({inside:x=>x>2 && x<5},s.ear,q,7));
  assert.equal(zone({}, {x:0,y:-30,z:0},[[0,-10,0]]),'bridge');
  assert.equal(zone({hall:()=>true},q),'hall');
  assert(environment(0,7,0).birds>environment(0,20,1).birds);
});
test('both water entries deduplicate and only Atlantic projects surf',()=>{
  const a={kind:'water'},b={kind:'fountain'},c={kind:'sea',name:'river bank 6'};
  assert.deepEqual([...sources([a,b],[a,b,c])],[a,b,c]);
  assert.equal(family(c),'water');assert.equal(family({...c,shore:'ocean'}),'sea');
  assert.equal(reach('sea',60,60),.5);assert.equal(reach('sea',190,60),0);
});
test('street cat must be awake and the call cannot follow across districts',()=>{
  const cat={clip:'sleep',p:{}}, h={g:{life:{cats:[cat]}}};
  let plays=0;
  const d=new Director({mix:{play(){plays++;return {}; }},from:()=>({d:4,pan:.5}),world:{}});
  d.time=8;d.replyAt=7;d.reply({mode:'cat'},h);assert.equal(plays,0);
  cat.clip='sit';d.replyAt=7;d.reply({mode:'cat'},h);assert.equal(plays,1);
  d.replyAt=7;d.reply({mode:'cat'},null);assert.equal(plays,1);
});
test('real routes keep stern near pier only after turn, at 20 and 60 Hz',()=>{
  for(const [index,[x,z,X,Z]] of json('public/data/landmarks.json').cross.entries()){
    const a=[x/10,z/10],b=[X/10,Z/10],l=Math.hypot(X-x,Z-z)/10;
    const route={a,b,l,p:0};
    for(const hz of [20,60]){
      let last,start=0;
      for(let i=0;i<(l/.85+14)*2*hz;i++){
        const f=ferry(route,i/hz,index);
        if(last)assert(Math.hypot(f.x-last.x,f.z-last.z)*hz<1.1);
        if(f.boarding){
          if(!last.boarding)start++;
          assert(!f.turning && !f.moving && f.remaining>.8);
          const j=start%2,d=landing(j?b:a,docks[index][j]),cat=ridingPoint(f,-2.16);
          assert(Math.hypot(d.x-cat.x,d.z-cat.z)<1.1);
        }
        last=f;
      }
      assert.equal(start,2);
    }
  }
  const end=1000/9.5+8;
  assert.equal(service(end+23,1000,9.5,24).speed,0);
  assert.equal(service(end+25,1000,9.5,24).direction,-1);
});

test('head shadow and time differences reverse with view and bypass cleanly',()=>{
  const e={x:0,y:0,z:0,rx:1,rz:0}, p={x:12,y:0,z:0};
  const left=incidence({...e,rx:-1},p),right=incidence(e,p);
  assert.equal(right.pan,-left.pan);
  const a=head(right.pan,0,true),b=head(left.pan,0,true);
  assert(a.left>0 && a.left<=.00053 && a.right===0 && a.left===b.right);
  assert.equal(a.shade,b.shade);
  assert.equal(incidence(e,{...p,x:0,z:12}).rear,1);
  assert.equal(incidence(e,{...p,x:0,z:-12}).rear,0);
  assert(head(0,1,true).cutoff<6000);
  assert.deepEqual(head(.5,1,false),{pan:.5,left:0,right:0,cutoff:18000,shade:-0});
  assert.equal(headphoneSetting({q:new URLSearchParams('headphones=on')}),true);
  assert.equal(headphoneSetting({q:new URLSearchParams('headphones=off')}),false);
  assert.equal(headphoneSetting(),false);
});
test('arcades have a ceiling and a sided return, with bounded work',()=>{
  const ear={x:0,y:0,z:0,rx:1,rz:0};
  let work=0;
  const wall={inside(x,y){work++;return x<-1.2 || y>2.65;}};
  const a=shelter(wall,ear);
  assert(a.cover>.5 && a.left>.5 && a.right===0 && work<=37);
  assert.equal(shelter(wall,{...ear,rx:-1}).right,a.left);
  assert.equal(shelter(wall,{...ear,x:-2}).cover,0);
  assert.equal(shelter(null,ear).cover,0);
});

test('retry a bell on demand, back off, deduplicate and recover online',async t=>{
  let now=0, attempts=0;
  t.mock.method(globalThis,'fetch',async()=>{
    if (++attempts===1) throw TypeError('offline');
    if (attempts===2) return {ok:false,status:503};
    return {ok:true,arrayBuffer:()=>42};
  });
  const lib=new Library({decodeAudioData:x=>x},true,()=>now);
  const drain=async()=>{while(lib.running) await new Promise(r=>setImmediate(r));};
  assert.equal(lib.take('bell'),undefined);
  await drain();
  now=999; lib.load('bell');assert.equal(attempts,1);
  now=1000; lib.load('bell');lib.load('bell');await drain();
  assert.equal(attempts,2);assert.equal(lib.retry.get('bell-1').at,5000);
  now=3000;lib.load('bell');assert.equal(attempts,2);
  lib.online();assert.equal(attempts,2);
  lib.load('bell');lib.online();lib.load('bell');await drain();
  assert.equal(attempts,3);assert.equal(lib.take('bell').buffer,42);
  assert.equal(lib.failures.size+lib.retry.size,0);
});

test('missing files and invalid audio never cause a retry loop',async t=>{
  let attempts=0;
  t.mock.method(globalThis,'fetch',async url=>{
    attempts++;
    return {ok:url.includes('bell'),status:404,arrayBuffer:()=>0};
  });
  const lib=new Library({decodeAudioData:()=>{throw Error('invalid');}},true);
  lib.load('bell');lib.load('tea');
  while(lib.running) await new Promise(r=>setImmediate(r));
  lib.online();lib.load('bell');lib.load('tea');
  assert.equal(attempts,2);assert.equal(lib.failures.size,2);
});

test('audible 4 m conversation wins over a hidden 3 m one, with stable ties',()=>{
  const s=new Sound();s.ear={x:0,y:0,z:0,rx:1,rz:0};
  const a={kind:'voices',x:3,y:0,z:0}, b={...a,x:-4};
  const solid={inside:x=>x>.9}, best=new Map(), prev=new Map();
  for(const order of [[a,b],[b,a]]) {
    best.clear();for(const p of order) offerSource(best,prev,s,solid,p);
    assert.equal(best.get('voices').p,b);
  }
  prev.set('voices',b);best.clear();a.x=3.9;
  for(const p of [a,b]) offerSource(best,prev,s,null,p);
  assert.equal(best.get('voices').p,b);
  assert.equal(best.get('voices').gain,.2*reach('voices',4,5));
});

test('only tagged water spills over a low rim, a full wall screens it',()=>{
  const ear={x:0,y:0,z:0},p={x:6,y:0,z:0,rimHeight:1.35};
  const low={inside:(x,y)=>x>3 && y<.5};
  assert.equal(transmission(low,ear,p,6).level,.7);
  assert.equal(transmission(low,ear,{...p,rimHeight:0},6).level,.38);
  assert.equal(transmission({inside:x=>x>3},ear,p,6).cutoff,880);
  assert(shelter({inside:(x,y)=>y>=9},{...ear,rx:1,rz:0}).ceiling);
});

test('rowing tempo varies smoothly and blade selection permits pairs, never triples',()=>{
  const route={a:[0,0],b:[160,0],l:160,p:0}, intervals=[];
  let last=0,stroke=0;
  for(let i=1;i<6000;i++){
    const t=i/60, f=ferry(route,t,0);
    if(f.stroke===stroke) continue;
    assert.equal(f.stroke,++stroke);intervals.push(t-last);last=t;
  }
  assert(Math.max(...intervals)-Math.min(...intervals)>.5);
  assert(intervals.every(dt=>dt>1.45 && dt<2.65));
  const state={};
  assert.deepEqual(Array.from({length:6},()=>leadBlade(state,0,()=>.1)),[0,0,1,0,0,1]);
});

test('blade follows geometry, berth sounds once and mute drops pending creak',()=>{
  const sounds=[],s=new Sound();
  s.ear={x:0,y:0,z:0,rx:1,rz:0};
  s.mix={library:{load(){}},play:(k,g,pan,o)=>sounds.push({k,at:o.at})};
  const d=new Director(s);
  const b={x:18,y:0,z:0,yaw:0,stroke:0,effort:1,boarding:false};
  ferrySounds(d,b);
  b.catchTips=[{x:16,y:0,z:1},{x:20,y:0,z:1}];
  b.catchStroke=b.stroke=1;ferrySounds(d,b);
  assert(b.catchTips.includes(sounds[0].at));
  b.boarding=true;ferrySounds(d,b);ferrySounds(d,b);
  d.time=1;ferrySounds(d,b);
  b.boarding=false;ferrySounds(d,b);b.boarding=true;ferrySounds(d,b);
  d.resetContacts();d.time=2;ferrySounds(d,b);
  assert.deepEqual(sounds.map(a=>a.k),['row','moor','hull','moor']);
});

test('a garden responds once to a low daylight pass, respecting walls and calm',()=>{
  const plays=[],d=new Director({mix:{play:k=>plays.push(k)&&{}}});
  const p={x:0,y:4,z:0},source={p,cutoff:8000,pan:0,gain:.1};
  const P={mode:'stork',s:{p:{...p},v:12,state:'fly'}};
  d.gardenPass(P,source,1);d.gardenPass(P,{...source,cutoff:880},0);
  P.s.p.y=14;d.gardenPass(P,source,0);assert.equal(plays.length,0);
  P.s.p.y=7;d.gardenPass(P,source,0);d.gardenPass(P,source,0);
  assert(d.quietUntil>2);d.gardenPass(P,null,0);d.gardenPass(P,source,0);
  assert.deepEqual(plays,['flock']);
});

test('the chosen cat must still be awake when it answers',t=>{
  t.mock.method(Math,'random',()=>.1);
  const cats=[{clip:'sit',p:{x:2,y:0,z:0}},{clip:'sit',p:{x:4,y:0,z:0}}];
  const here={g:{life:{cats}}},player={mode:'cat'};
  const s=new Sound({places:{here},player});s.ear={x:0,y:0,z:0,rx:1,rz:0};
  s.mix={play:()=>assert.fail('wrong cat')};
  const d=new Director(s);d.call();assert.equal(d.caller,cats[0]);
  cats[0].clip='sleep';d.time=6;d.reply(player,here);assert(!d.replyAt);
});

test('coastal gull follows Animals while its surf stays on Environment',()=>{
  const s=new Sound(),events=[];
  s.basins=[];
  const point={kind:'sea',x:3,y:0,z:0,r:8,g:.4};
  s.world={places:{here:{ears:[point],s:{id:'kasbah'}}}};
  s.ear={x:0,y:0,z:0,rx:1,rz:0};
  s.mix={active:[],library:{load(){}},track(){},sweep(){},report(){},
    bed:(slot,kind,g,pan,cutoff,group)=>events.push([kind,group]),
    play:(kind,g,pan,o)=>events.push([kind,o.group])&&{}};
  const d=new Director(s);
  d.due=()=>true;
  d.frame(.1,{mode:'cat',s:{},c:{still:0}},0,0);
  // the town beyond the esplanade is within earshot of this spot; it is a part of the surroundings too
  assert.deepEqual(events.filter(([k])=>k!=='avenue'),[['surf','world'],['gull','animals']]);
  assert(events.every(([k,group])=>k!=='avenue' || group==='world'));
});

test('what is faint is lifted more than what is near, in order, and the interface is left alone',()=>{
  for(const [group,kind] of [['world','avenue'],['people','voices'],['animals','coo'],['animals','pad'],['animals','purr']]) {
    let last=0;
    for(const g of [.003,.01,.03,.1,.3,.6,1]) {
      const l=loudness(g,group,kind);
      assert(l>=last && l>=g*(kind==='purr' ? .89 : .999) && l<=1.8,`${kind} ${g} ${l}`);last=l;
    }
  }
  assert(loudness(.02,'world')/.02 > 2*loudness(.4,'world')/.4);
  assert.equal(loudness(.27,'interface','tile'),.27);
  assert.equal(loudness(0,'world'),0);
});

test('the city is heard over the walls of a palace that is quiet for visitors',()=>{
  for(const [beyond,heard] of [[true,1],[undefined,0]]) {
    const s=new Sound(),beds=[];
    s.basins=[];s.places={quietAt:()=>true};
    s.world={places:{here:{ears:[{kind:'avenue',x:900,y:9,z:900,r:90,g:.12,beyond}],s:{id:'bahia'}}}};
    s.ear={x:890,y:0,z:890,rx:1,rz:0};
    s.mix={active:[],library:{load(){}},track(){},sweep(){},report(){},play(){},bed:(slot,kind)=>beds.push(kind)};
    new Director(s).frame(.1,{mode:'cat',s:{},c:{still:0}},0,0);
    assert.equal(beds.filter(k=>k==='avenue').length,heard);
  }
});

import { railEnds,fieldEnds } from '../../src/audio/field.js';
import { tableEvent } from '../../src/audio/encounters.js';

test('tram halves straddle the listener, their direction swaps with the camera',()=>{
  const tram = [-29,-14.5,0,14.5,29].map(x=>[x,8,-4]);
  const e={x:0,y:0,z:0,rx:1,rz:0}, [a,b]=railEnds(tram,e);
  assert.equal(a.power,b.power);
  assert(incidence(e,a).pan<-.5 && incidence(e,b).pan>.5);
  assert(incidence({...e,rx:-1},a).pan>.5);
  const [c,d]=railEnds(tram,{...e,x:-28});
  assert(c.power>3*d.power);
});

test('both river directions stay world-locked when looking back',()=>{
  const e={x:0,y:0,z:0,rx:1,rz:0},p={x:0,y:-1,z:-5};
  const ends=fieldEnds('river',e,p);
  assert.deepEqual(ends,fieldEnds('river',{...e,rx:-1},p));
  assert(ends[0].x<0 && ends[1].x>0);
});

test('service follows the same table, other patrons keep their distance',()=>{
  const s=new Sound();s.ear={x:0,y:0,z:0,rx:1,rz:0};
  const d={s,time:0}, cafe={tables:[-3,3].map(x=>({x,y:.7,z:0}))};
  const a=tableEvent(d,{},cafe,'glass'); d.time+=3;
  const b=tableEvent(d,{},cafe,'whisper'); d.time+=2;
  const c=tableEvent(d,{},cafe,'tea');
  assert.equal(a.table,c.table);assert.notEqual(a.table,b.table);
  assert.equal(tableEvent(d,{solid:{inside:()=>true}},cafe,'glass'),undefined);
  d.time+=20;assert.notEqual(tableEvent(d,{},cafe,'glass').table,a.table);
});

import { terraceActivity } from '../../src/audio/encounters.js';
test('the terrace leaves real pauses, resets only its own cues and keeps the background',()=>{
  const d=new Director({}),p={};
  assert(terraceActivity(d,p).active);
  d.time=16;
  for(const key of ['glass','tea','voices','traffic']) d.scoped.set(key,5);
  assert(!terraceActivity(d,p).active);
  assert.deepEqual([...d.scoped.keys()],['traffic']);
  d.time+=5;
  assert(terraceActivity(d,p).gain>.5);
  d.time=80;assert(terraceActivity(d,p).active);
});

import { ScenePaths, clear } from '../../src/audio/geometry.js';
import { localVector, locate } from '../../src/audio/binaural.js';
import { solidOf } from './fixture.js';

const origin={x:0,y:1,z:0,rx:1,rz:0};
const pier={x0:3,x1:4,z0:-1.3,z1:1.3,y0:-1,y:4};
function scene(...boxes){
  const paths=new ScenePaths();
  paths.refresh(solidOf({boxes}),origin,null,0);
  return paths;
}
test('image source uses the visible face and the round trip in metres',()=>{
  const g=scene(pier), [hit,...others]=g.reflect(origin,origin);
  assert.deepEqual(hit.hit,{x:3,y:1,z:0});
  assert.equal(hit.delay,6/343);
  assert.equal(others.length,0);
  assert.equal(g.reflect(origin,{...origin,x:7}).length,0);
  assert.equal(scene({...pier,z0:2,z1:6}).reflect(origin,origin).length,0);
});
test('a sound follows the near edge of a thick pier and opens at the doorway',()=>{
  const g=scene(pier), at={...origin,x:7};
  const path=g.route(origin,at);
  assert.equal(path.turns,2);
  assert(path.length>7 && path.level<1 && path.cutoff<4000);
  assert(Math.abs(path.via.z)>1.3 && path.via.x<3);
  assert(clear(g.edges,origin,path.via));
  assert.equal(path.delay,(path.length-7)/343);
  assert.equal(g.route({...origin,z:4},at),undefined);
  assert.equal(g.screened({...origin,y:6},{...at,y:6}),false);
});
test('no detour through a sealed wall or the back of a long facade',()=>{
  const g=scene({...pier,z0:-40,z1:40}), at={...origin,x:7};
  assert(g.screened(origin,at));
  assert.equal(g.route(origin,at),undefined);
});
test('a thin pier blocks a voice even when sampled points miss the obstacle',()=>{
  const g=scene({...pier,x0:3.1,x1:3.14}),p={...origin,x:7,kind:'voices'};
  const best=new Map();
  assert(!blocked(g.solid,origin,p,7));
  offerSource(best,new Map(),{ear:origin,paths:g,from:()=>({d:7,pan:1})},g.solid,p);
  assert(best.get('voices').cutoff<5000);
});
test('binaural vector accounts for pitch and heading and stays finite at zero',()=>{
  assert.deepEqual(localVector(origin,origin),[0,0,-1]);
  assert.deepEqual(localVector(origin,{...origin,y:3}),[0,1,0]);
  const [x,y,z]=localVector({...origin,pitch:Math.PI/4},{x:0,y:3,z:-2});
  assert(Math.hypot(x,y,z+1)<1e-6);
  assert.equal(localVector({...origin,rx:0,rz:1},{...origin,z:2})[0],1);
});
test('unsupported HRTF leaves the stereo graph connected',()=>{
  const v={}, sound={headphones:true,ear:origin,x:{createPanner(){throw Error('unsupported')}}};
  assert.equal(locate(sound,v,{},null,origin,true),false);
  assert.equal(v.unsupported,true);
});

test('pigeon calls stop on takeoff and the wing sound moves with the bird',()=>{
  let fold=1;
  const xyz=new Float32Array(32), voices=[], active=new Set();
  xyz[12]=2; xyz[28]=4;
  const flock={count:2,visible:true,instanceMatrix:{array:xyz},
    geometry:{attributes:{iB:{getY:()=>fold}}}};
  const s=new Sound({wild:{flocks:[flock]}});
  s.ear={x:0,y:0,z:0,rx:1,rz:0};
  s.mix={active,play(kind,gain,pan,{at}){
    const v={kind,at}; active.add(v); voices.push(v); return v;
  },stop:v=>active.delete(v)};
  const d=new Director(s), tick=()=>d.pigeons({birds:1});
  tick(); assert.equal(voices.length,0);
  d.time=5; tick(); assert.equal(voices[0].kind,'coo');
  fold=0; tick();
  assert(!active.has(voices[0]));
  assert.equal(voices[1].kind,'flock');
  xyz[12]=-2; tick(); assert.equal(voices[1].at.x,-2);
  d.time=15; tick(); assert.equal(voices.length,2);
  fold=1; tick(); assert.equal(voices[2].kind,'feather');
  flock.visible=false; tick(); flock.visible=true; fold=0; d.time=20; tick();
  assert.equal(voices.filter(v=>v.kind==='flock').length,1);
});

test('a high ledge has two distinct contacts, walking away cancels the second',()=>{
  const s=new Sound(), hits=[];
  s.grip=(leg)=>hits.push(leg);
  const c={leap:{a:{y:0},b:{y:1.2},t:.4}};
  s.scramble(c);assert.deepEqual(hits,[]);
  c.leap.t=.43;s.scramble(c);s.scramble(c);
  c.leap.t=.8;s.scramble(c);s.scramble(c);
  assert.deepEqual(hits,[0,3]);
  c.leap={...c.leap,t:.5};s.scramble(c);c.leap=null;s.scramble(c);
  assert.deepEqual(hits,[0,3,0]);
});

test('the distant avenue stays stereo on both sides of the listener',()=>{
  const ear={x:3,y:1,z:0},at={x:3,y:2,z:-25};
  const [a,b]=fieldEnds('avenue',ear,at);
  assert.equal((a.x+b.x)/2,3);
  assert.equal(Math.abs(a.x-b.x),86);
});

test('the dancer lands on alternate beats and palms close at the pose maximum',t=>{
  t.mock.method(Math,'random',()=>.5);
  const dancer={x:2,y:.02,z:0}, row=[{x:3,y:1,z:0},{x:-3,y:1,z:0}];
  const folk={time:0}, contacts=[];
  const s=new Sound({many:{folk}});
  s.places={dancer,listeners:row};s.ear={x:0,y:.6,z:0,rx:1,rz:0};
  s.mix={library:{load(){}},play:(k,g,pan,o)=>contacts.push({k,g,pan,...o})};
  const d=new Director(s), beat=60/104;
  for (const phase of [.05,.1,.84,.9,1.14,1.19,1.93]) {
    folk.time=phase*beat; d.circleFoley(.98);
  }
  assert.deepEqual(contacts.map(c=>c.k),['palm','slipper','palm']);
  assert.equal(contacts[0].at,row[0]);assert.equal(contacts[1].at,dancer);
  assert.equal(contacts[2].at,row[1]);
  assert(Math.abs(contacts[0].wait+.01-.2*beat)<.001);
  assert(contacts.every(c=>c.group==='people' && c.priority===1 && c.g>0));
  s.places.listeners=[];d.circleFoley(.4);
  assert.equal(contacts.length,4);assert.equal(contacts[3].at.x,dancer.x);
  s.ear.x=50;folk.time=2.95*beat;d.circleFoley(1);
  assert.equal(contacts.length,4);
});

test('each circle claps by itself, also far from the dancer, and the loudspeaker is allowed for',t=>{
  t.mock.method(Math,'random',()=>.5);
  const folk={time:0}, contacts=[], s=new Sound({many:{folk}}), beat=60/132;
  s.places={dancer:{x:33,y:0,z:0},listeners:[{x:33,y:1,z:2}],rows:[{id:'snakes',bpm:132,at:[{x:2,y:1.16,z:0}]},{id:'drums',bpm:112,at:[{x:25,y:1.16,z:0}]}]};
  s.ear={x:0,y:.6,z:0,rx:1,rz:0};s.mix={library:{load(){}},play:(k,g,pan,o)=>contacts.push({k,...o})};
  const d=new Director(s);folk.time=1.05*beat;d.circleFoley(.5);
  assert.deepEqual(contacts.map(c=>c.at.x),[2]);assert(Math.abs(contacts[0].wait+.01-.2*beat)<.001);
  Object.defineProperty(s,'latency',{value:.06});folk.time=2.05*beat;d.circleFoley(.5);
  assert.equal(contacts.length,2);assert(Math.abs(contacts[1].wait+.01-(.2*beat-.06))<.001);
});

test('music runs on without a break and the hands follow the nearest circle',()=>{
  // every take is a whole number of beats, so that one can follow the other on the audio clock
  const sheet=json('docs/audio/cuts.json'), tempo={drums:112,ghaita:132};
  for(const [k,bpm] of Object.entries(tempo)) for(const a of sheet[k]) {
    const beats=(a.out-a.in)*bpm/60;assert(Math.abs(beats-Math.round(beats))<.001,a.file);
  }
  const beat=60/112, folk={time:0,lag:0}, sound={world:{folk,many:{folk}}}, m={sound}, keep=(slot,gain,t)=>Mixer.prototype.keepTime.call(m,'drums',slot,gain,t);
  const near={first:10};
  folk.time=5*beat+.25*beat;keep(near,.5,10+3*beat);assert.equal(folk.lag,0);          // together, whole beats apart
  folk.time-=.12;keep(near,.5,10+3*beat);assert(Math.abs(folk.lag-.12)<1e-9);          // the pictures fell behind
  keep({first:10.3},.2,10+3*beat+.1);assert.equal(m.lead.slot,near);                    // a farther circle does not pull them away
  keep({first:99},.9,20);assert.equal(m.lead.slot,near);                                // nor one that has not begun
});

import { drumGesture } from '../../src/marrakech/dakka.js';

test('dakka keeps the score in order despite decoding and a missing movement',()=>{
  const files=new Map([['dakka-2',{}],['dakka-3',{}]]);
  const library={files,failures:new Set(),load(){}};
  const take=slot=>Mixer.prototype.dakkaTake.call({library},slot);
  const slot={};
  assert.equal(take(slot),undefined);
  files.set('dakka-1',{});
  assert.equal(take(slot).file,'dakka-1');
  assert.equal(take(slot).file,'dakka-1'); // merely asking does not advance it
  files.delete('dakka-2');library.failures.add('dakka-2');
  assert.equal(take({movement:1}).file,'dakka-3');
  const cuts=json('docs/audio/cuts.json').dakka;
  assert.deepEqual(cuts.map(c=>Math.round((c.out-c.in)*112/60)),[32,32,40]);
  assert(cuts.every((c,i)=>!i || c.in===cuts[i-1].out));
});

test('the first row answers the drums and only follows the audible movement',()=>{
  const slot={},x={currentTime:0};
  const current={slot,start:0,end:32*60/112,movement:1};
  const next={slot,start:current.end,end:current.end+40*60/112,movement:2};
  const mix={slots:new Map([['drums',slot]]),active:new Set([next,current]),x,drumVoice:Mixer.prototype.drumVoice};
  const w={sound:{mix}}, play=drumGesture(w,0), clap=drumGesture(w,-1);
  x.currentTime=18*60/112;
  assert.equal(play(200),0);assert.equal(clap(200),1);
  x.currentTime=21*60/112;
  assert.equal(play(200),1);assert.equal(clap(200),0);
  x.currentTime=31*60/112;
  assert.equal(play(200),0);assert.equal(mix.drumVoice(),current);
  x.currentTime=current.end;
  assert.equal(mix.drumVoice(),next);assert.equal(play(200),1);
  x.currentTime=next.start+35*60/112;
  assert.equal(play(200),0);assert.equal(clap(200),1);
  next.quietEnd=true;assert.equal(clap(200),0);
});

test('the two percussion pairs stay in place as the listener walks behind them',()=>{
  const at={x:446,y:1.3,z:-52.5};
  const [a,b]=fieldEnds('dakka',{x:445,z:-50},at);
  const [c,d]=fieldEnds('dakka',{x:447,z:-57},at);
  assert.equal(a.x,c.x);assert.equal(b.x,d.x);
  assert.equal(a.z,c.z);assert.equal(b.z,d.z);
  assert(a.power>b.power && d.power>c.power);
});

test('the front row leaves the dakka to the hands in the recording, and by day claps with the phrase one hears',t=>{
  t.mock.method(Math,'random',()=>.5);
  const folk={time:3.3}, contacts=[], s=new Sound({many:{folk}}), beat=60/112;
  s.places={dancer:{x:33,y:0,z:0},listeners:[{x:33,y:1,z:2}],rows:[{id:'drums',bpm:112,at:[{x:2,y:1.16,z:0}]}]};
  s.ear={x:0,y:.6,z:0,rx:1,rz:0};Object.defineProperty(s,'latency',{value:.06});
  let voice={start:1,movement:0};const x={currentTime:1+4.9*beat};
  s.mix={x,drumVoice:()=>voice,library:{load(){}},play:(k,g,pan,o)=>contacts.push({k,...o})};
  const d=new Director(s);d.circleFoley(.9);assert.equal(contacts.length,0);
  voice={start:1};d.circleFoley(.5);
  assert.equal(contacts.length,1);assert(Math.abs(contacts[0].wait+.01-.1*beat)<.001);
  // the palms close when that sound arrives
  const hands=drumGesture({sound:{latency:.06,mix:s.mix}},-1);
  x.currentTime=1+5*beat+.06;assert(hands(0)>.999);
});


test('the ear selects the district, independent of preloading and garden depth',()=>{
  const district={s:{id:'chellah',x:-855,z:1755,r:140}};
  assert.equal(groundPlace('rabat',{x:2,z:65},district),'tower');
  assert.equal(groundPlace('rabat',{x:-855,z:1755},district),'chellah');
  assert.equal(groundPlace('rabat',{x:-510,z:1755},district),null);
  assert.equal(groundPlace('marrakech',{x:690,z:-180}),'souks');
  assert.equal(groundPlace('marrakech',{x:430,z:-10}),null);
  const solid={under:(x,z)=>x===28 && z===68};
  assert(underground(solid,{x:28,y:-4.6,z:68}));
  assert(!underground(solid,{x:28,y:.16,z:68}));
  assert(!underground(solid,{x:32,y:-1,z:24}));
});

test('arrival layers go ahead of pending contacts and only queue once',()=>{
  const lib=new Library(null,true);
  lib.running=3;
  lib.load('meow');
  lib.take('arch',true);
  lib.take('arch',true);
  assert.equal(lib.queue[0],'arch-1');
  assert.equal(lib.queue.length,counts.meow+1);
});

test('a continuing bed turns in place, then releases on the first unused sweep',()=>{
  const mix=Object.create(Mixer.prototype);
  Object.assign(mix,{active:new Set(),slots:new Map(),x:{currentTime:1}});
  let starts=0,pan,stop;
  const param={setTargetAtTime(){}};
  mix.play=(kind,g,p,opts)=>{
    assert(opts.loop);
    starts++;
    const voice={slot:opts.slot,level:{gain:param},source:{playbackRate:param,stop:t=>stop=t}};
    mix.active.add(voice);
    return voice;
  };
  mix.position=(v,p)=>pan=p;
  for(const p of [-.3,0,.4]){
    mix.loop('tide',.12,p,8000,'world',1,0);
    mix.sweep();
  }
  assert.equal(starts,1);
  assert.equal(pan,.4);
  assert.equal(stop,undefined);
  mix.sweep();
  assert(stop>1.5 && stop<2);
  assert.equal(mix.slots.size,0);
});

test('Koutoubia garden paths recede from the kerb and open up above the canopy',()=>{
  const plots=json('public/data/marrakech/site.json').plots;
  const parks=plots.filter(([k])=>k==='park'||k==='garden').map(([,ring])=>ring);
  const depth=(x,y=.2)=>gardenDepth(parks,{x,y,z:160},0);
  assert.equal(depth(-85),0);
  assert(depth(-73)>0 && depth(-73)<depth(-69) && depth(-69)<depth(-65));
  assert.equal(depth(-36),1);
  assert.equal(depth(-36,7),0);
  assert.equal(gardenDepth(parks,{x:107.6,y:.2,z:12.4},0),0);
});

test('street contacts fade into the park, follow an opening and remain audible on board',()=>{
  function pass({depth=0,d=9,wall=false,route,riding=false}={}) {
    const heard=[], s=new Sound({player:{solid:{inside:x=>wall && x>3 && x<5}}});
    s.ear={x:0,y:.2,z:0,rx:1,rz:0};
    s.paths={screened:()=>wall,route:()=>route};
    s.mix={library:{load(){}},
      bed:(key,kind,gain,pan,cutoff,group,rate,at,route)=>heard.push({kind,gain,cutoff,route}),
      play:(kind,gain,pan,opts)=>heard.push({kind,gain,...opts})};
    const director=new Director(s);
    director.gardenDepth=depth;
    director.due=()=>true;
    const c={x:d,y:.7,z:0,speed:2.6,length:2,stride:.2,id:'tour',riding,horses:{x:d,y:.5,z:3}};
    carriageSounds(director,c);
    c.stride+=.5;
    carriageSounds(director,c);
    mopedSounds(director,[{x:d,y:.5,z:1,speed:6}]);
    c.speed=0;
    carriageSounds(director,c);
    return heard;
  }
  const kerb=pass(), edge=pass({depth:.5});
  for (const kind of ['hoof','wheels','snort','jingle','moped']) {
    const close=kerb.find(v=>v.kind===kind), far=edge.find(v=>v.kind===kind);
    assert(close && far && far.gain<close.gain && far.cutoff<close.cutoff,kind);
  }
  assert.deepEqual(pass({depth:1}),[]);
  assert.deepEqual(pass({d:46}),[]);
  assert.deepEqual(pass({wall:true}),[]);
  const route={level:.28,cutoff:1400,via:{x:2,y:.2,z:6}};
  const around=pass({wall:true,route});
  assert(around.length && around.every(v=>v.route===route && v.cutoff<=route.cutoff));
  assert(pass({depth:1,riding:true}).some(v=>v.kind==='hoof'));
});

test('a hidden source arrives through the door, then only through the partition when shut',()=>{
  const solid=new Firm({heightAt:()=>0});
  for (const [a,b] of [[-4,-.5],[.5,4]]) solid.shape(boxed(-.1,.1,a,b),-1,3,'plaster');
  const A=new Acoustics({solid});
  A.set([{
    rooms:[{id:'room',ring:boxed(-5,0,-4,4),floor:0,ceiling:3}],
    doors:[{id:'arch',joins:['room','outside'],x:0,y:0,z:0,nx:1,nz:0,height:2,width:1}]
  }]);
  const sound={world:{acoustics:A},ear:{x:-2,y:.2,z:1},
    paths:{route:()=>assert.fail('no corner shortcut through a closed room')}};
  const source={x:2,y:1,z:1};
  const open=propagation(sound,source);
  assert.deepEqual(open.route.via,{x:0,y:1,z:0});
  assert(open.route.delay>0 && open.route.delay<.1);
  A.change('arch',{open:.25});
  const ajar=propagation(sound,source);
  assert(ajar.level<open.level && ajar.cutoff<open.cutoff);
  A.change('arch',{open:0});
  const shut=propagation(sound,source);
  assert(!shut.route && shut.level<.01 && shut.cutoff<ajar.cutoff);
  sound.ear.z=source.z=0;
  const wood=propagation(sound,source);
  assert(wood.level>shut.level && wood.level<.15);
  A.change('arch',{open:1});
  assert.equal(propagation(sound,source).level,1);
});

test('a hedge filters a clear ray, stopped jets and closed stalls lose selection',()=>{
  const solid=new Firm({heightAt:()=>0});
  solid.shape(boxed(1,1.6,-2,2),-1,2,'leaves');
  const A=new Acoustics({solid}), s=new Sound({acoustics:A});
  s.ear={x:0,y:.2,z:0,rx:1,rz:0};
  const bowl={x:3,y:.4,z:0,id:'bowl',kind:'fountain'};
  const cart={x:3,y:1,z:1,id:'cart',kind:'juice'};
  const pick=p=>{
    const best=new Map();
    offerSource(best,new Map(),s,solid,p);
    return best.get(p.kind);
  };
  A.set([{fountains:[bowl],works:[cart]}]);
  assert(A.between(s.ear,bowl).clear);
  const path=propagation(s,bowl);
  assert(path.level<1 && path.level>.6 && path.cutoff<10000);
  const press={...cart,x:cart.x+.82};
  assert(pick(bowl) && pick(press));
  A.change('bowl',{running:false});
  A.change('cart',{active:false});
  assert(!pick(bowl) && !pick(press));
  A.set([{fountains:[bowl],works:[cart]}]);
  assert(pick(bowl) && pick(press));
});

test('listening for cat contacts does not subscribe to a second hoof clock',()=>{
  const cat=new CatAudio({});
  try {
    assert(heard('cat.sit') && heard('birds.wing') && heard('drop.land'));
    assert(!heard('horse.step'));
  } finally { cat.off(); }
});

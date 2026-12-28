import { head, incidence, shelter } from '../../src/audio/depth.js';
import { headphoneSetting } from '../../src/audio/controls.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { counts } from '../../src/audio/bank.js';
import { Library, shuffle } from '../../src/audio/library.js';
import { listener, zone, sources, family, reach, blocked, environment } from '../../src/audio/space.js';
import { ferry, service } from '../../src/site/crossings.js';
import { ridingPoint, landing, docks } from '../../src/site/passengers.js';
import { Director } from '../../src/audio/director.js';
import { Sound } from '../../src/sound.js';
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
  for(const n of [2,3,4,5,6]){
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
  assert(a.cover>.5 && a.left>.5 && a.right===0 && work<=36);
  assert.equal(shelter(wall,{...ear,rx:-1}).right,a.left);
  assert.equal(shelter(wall,{...ear,x:-2}).cover,0);
  assert.equal(shelter(null,ear).cover,0);
});

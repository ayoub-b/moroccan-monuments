// node tools/audio/survey.mjs then node tools/audio/walkthrough.mjs /tmp/scene.wav [root]
// Identical seeded sound sources for the reference and the candidate.
import {createServer} from 'vite';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[3] || '.');
const server=await createServer({root,base:'/walk/',server:{host:'127.0.0.1',hmr:false,watch:null},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
try{
  const page=await browser.newPage();
  const url=server.resolvedUrls.local[0]+'probe.html';
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
  await page.route('**/fixture.js',r=>r.fulfill({contentType:'text/javascript',body:readFileSync('tools/audio/fixture.js','utf8')}));
  await page.goto(url);
  const result=await page.evaluate(async data=>{
    let seed=13419;
    Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
    const {Sound}=await import('./src/sound.js'), {counts}=await import('./src/audio/bank.js');
    const {solidOf,gate}=await import('./fixture.js');
    const rate=48000,seconds=52,ctx=new OfflineAudioContext(2,rate*seconds,rate);
    window.AudioContext=class {constructor(){return ctx;}};
    const P={mode:'cat',s:{state:'stand',v:0},c:{still:0,ground:true},solid:{},crowd:[]};
    const land={places:{}},world={q:new URLSearchParams('headphones=on'),player:P,land,hourNow:9,places:{}};
    const s=new Sound(world);s.basins=[];s.places=land.places;s.start();
    const m=s.mix, lib=m.library;
    for(const k of Object.keys(counts)) lib.load(k);
    while(lib.running) await new Promise(r=>setTimeout(r,10));
    const street=solidOf(data.kasbah), gateWalls=solidOf(data.rouah), empty={};
    const streetPlace={s:{id:'kasbah'},ears:[]};
    const chatter={...gate(0,15.2,5.75),kind:'voices',g:.28,r:9};
    const gatePlace={s:{id:'rouah'},ears:[chatter]};
    const shore={s:{id:'hassan'},ears:[]};
    const camera=(p,a=0,pitch=0)=>{
      const dx=Math.sin(a),dz=Math.cos(a),dy=Math.tan(pitch);
      P.camP={x:p.x+1.48*dx,y:p.y-1.48*dy,z:p.z+1.48*dz};
      P.camT=P.c.p={x:p.x-.52*dx,y:p.y+.52*dy,z:p.z-.52*dz};
    };
    const clamp=v=>Math.min(1,Math.max(0,v)),ease=t=>clamp(t)**2*(3-2*clamp(t));
    const paths=[],altitudes=[],events=[],taps=[],work=[];
    let maxVoice=0;
    const play=m.play.bind(m);
    m.play=(k,...args)=>{
      const v=play(k,...args);
      if(v) {
        events.push([k,v.file,+ctx.currentTime.toFixed(2)]);
        if(v.taps?.length) taps.push([k,...v.taps.map(t=>+t.nodes[0].delayTime.value.toFixed(4))]);
      }
      return v;
    };
    const bird={};
    const frame=i=>{
      const t=i/20;
      const start=performance.now();
      if(t<12) {
        // The narrow lane in the Udayas. A cat calls from further up the street.
        world.places.here=streetPlace;P.solid=street;
        const u=-5.4+9*ease((t-.35)/10);
        camera({x:-805.5+u,y:data.kasbah.y+.92,z:-1188.1-u*.5},-1.11+.54*Math.sin(t*.8));
        s.update(.05,P,0,t);
        if(i%9===1 && i<208) s.paw(i,2.1);
        if(i===28 || i===148) s.meow();
        if(i===80 || i===190) {
          const at={x:-801,y:data.kasbah.y+.74,z:-1190.3};
          m.play('meow',.24/(1+(s.from(at).d/6)**2),0,{at,rate:.86});
        }
      } else if(t<28) {
        // Follow the bends from the shell dome into the open court.
        world.places.here=gatePlace;P.solid=gateWalls;
        const u=-7*ease((t-13)/5)+3*ease((t-24.5)/3);
        const d=6.2+8.9*ease((t-18)/6.7);
        const a=.165-1.57*ease((t-16.5)/2.8)-1.48*ease((t-23.4)/2.75);
        camera(gate(u,d),a);
        s.update(.05,P,0,t);
        if(i===241) s.director.scoped.set('voices',100);
        if(i%8===1 && t<26.7) s.paw(i,2.6);
        if(i===256||i===384) s.meow();
        if([300,423,503].includes(i)) {
          const v=[...m.active].find(v=>v.slot?.kind==='voices');
          const gain=.22/(1+(s.from(chatter).d/11)**2);
          m.play('whisper',gain*(v?.route?.level ?? (v?.cutoff===880?.38:1)),0,
            {at:chatter,route:v?.route,group:'people',cutoff:v?.cutoff || 12000,length:1.75,rate:.96});
        }
        if(i%20===0) {
          const v=[...m.active].find(v=>v.slot===m.slots.get('voices'));
          paths.push([t,v?.route?.turns||0,Math.round(v?.route?.cutoff||v?.cutoff||0)]);
        }
      } else if(t<39) {
        world.places.here=shore;P.solid=empty;land.heightAt=()=>-32;
        const u=t-33.5;
        camera({x:0,y:-30.6,z:0},0,.14*Math.exp(-u*u*.5));
        Object.assign(bird,{x:u*2.35,y:-26.9+1.25*Math.cos(u*.65),z:u*3.1});
        s.update(.05,P,0,t);
        const d=s.from(bird).d;
        if(i%11===1 && t>28.7 && t<38.6) {
          m.play('wing',.39/(1+(d/8)**2),0,{at:bird,rate:.88+.02*Math.sin(t)});
        }
        if(i===586 || i===699) s.gull(.78,bird);
        for(const v of m.active) if(v.at===bird && v.hrtf) altitudes.push(v.hrtf.nodes[0].positionY.value);
      } else {
        const u=t-45.5;
        camera({x:0,y:-24,z:0},.52*Math.sin(u*.78),.18);
        s.places.bridge=[[0,-16,0]];
        s.places.tram=Array.from({length:5},(_,k)=>[u*9.5+(k-2)*14.5,-16,-4]);
        s.places.motion={speed:9.5,departure:0,direction:1,sinceStart:t};
        s.update(.05,P,0,t);
        if(i===1020) s.mute(true);
      }
      maxVoice=Math.max(maxVoice,m.active.size);
      work.push(performance.now()-start);
    };
    const waits=[];frame(0);
    for(let i=1;i<seconds*20;i++) waits.push(ctx.suspend(i/20).then(()=>{frame(i);return ctx.resume()}));
    const pcm=await ctx.startRendering();await Promise.all(waits);
    const a=pcm.getChannelData(0),b=pcm.getChannelData(1);
    let peak=0,tail=0;
    window.samples=new Int16Array(a.length*2);
    for(let i=0;i<a.length;i++){
      peak=Math.max(peak,Math.abs(a[i]),Math.abs(b[i]));
      if(i>a.length-4800) tail=Math.max(tail,Math.abs(a[i]),Math.abs(b[i]));
      samples[2*i]=Math.round(32767*a[i]);samples[2*i+1]=Math.round(32767*b[i]);
    }
    work.sort((a,b)=>a-b);
    return {decoded:lib.files.size-lib.failures.size,peak,tail,paths,taps:taps.length,first:taps.slice(0,3),
      maxAltitude:Math.max(...altitudes,0),events:events.length,maxVoice,stats:m.stats,bytes:samples.byteLength,
      p95ms:work[Math.floor(work.length*.95)],maxMs:work.at(-1),sequence:events.map(e=>e[1]).join(' ')};
  },JSON.parse(readFileSync('/tmp/rabat-geometry.json')));
  console.log(result);
  assert.deepEqual(errors,[]);
  assert(result.peak<1 && result.tail<.001 && result.decoded===95);
  if(!process.argv[3])assert(result.maxAltitude>.7 && result.taps>4 && result.paths.some(p=>p[1]>=2));
  const parts=[];
  for(let n=0;n<result.bytes;n+=524288) {
    const part=await page.evaluate(n=>{
      const d=new Uint8Array(window.samples.buffer).subarray(n,n+524288);
      let b='';for(let i=0;i<d.length;i+=16384)b+=String.fromCharCode(...d.subarray(i,i+16384));
      return btoa(b);
    },n);
    parts.push(Buffer.from(part,'base64'));
  }
  const ff=spawnSync('ffmpeg',['-v','error','-y','-f','s16le','-ar','48000','-ac','2','-i','-',process.argv[2]],{input:Buffer.concat(parts)});
  assert.equal(ff.status,0,ff.stderr.toString());
}finally{await browser.close();await server.close()}

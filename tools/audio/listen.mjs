// Expose only the real sound graph to a scripted sequence of inputs, with no GPU.
// node tools/audio/listen.mjs [output.wav]  (ffmpeg needed for the WAV only)
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { counts } from '../../src/audio/bank.js';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await createServer({base:'/review/', server:{host:'127.0.0.1',hmr:false},logLevel:'error'});
await server.listen();
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  const page = await browser.newPage();
  const url=server.resolvedUrls.local[0]+'probe.html';
  await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
  await page.goto(url);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const result=await page.evaluate(async ({phones,endurance}) => {
    // Match scheduling, excerpts, synthesis and gestures between A and B.
    let seed=63871;
    Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
    const { Sound }=await import('./src/sound.js');
    const { counts }=await import('./src/audio/bank.js');
    const { ferry }=await import('./src/site/crossings.js');
    const rate=endurance?24000:48000, seconds=endurance?600:52;
    const ctx=new OfflineAudioContext(2,rate*seconds,rate);
    window.AudioContext=class { constructor(){return ctx;} };
    const q=new URLSearchParams({headphones:phones}), land={places:{}};
    const P={mode:'cat',s:{state:'stand',v:0},c:{still:0,ground:true},solid:{},crowd:[]};
    const neighbour = {clip:'sit',p:{x:3,y:.35,z:-1}};
    const world={q,land,player:P,hourNow:9,places:{here:{s:{id:'demo'},ears:[],g:{life:{cats:[neighbour]}}}}};
    const s=new Sound(world);
    s.places=land.places;
    s.start();
    const m=s.mix, lib=m.library;
    const tables=[],whispers=[];
    const heard=new Set(), play=m.play.bind(m);
    m.play=(kind,...args)=>{const v=play(kind,...args);if(v) {
      heard.add(kind);
      if(kind==='glass'||kind==='tea') tables.push([kind,ctx.currentTime.toFixed(1),v.at.x]);
      if(kind==='whisper') whispers.push(v.at.x);
      if (['glass','tea','whisper'].includes(kind)) captured[kind]=[v.at.x,v.at.z];
    }return v;};
    for (const k in counts) lib.load(k);
    while (lib.running) await new Promise(resolve=>setTimeout(resolve,10));
    const at=(x,y,z)=>{P.camP={x,y,z:z+1.48};P.camT=P.c.p={x,y,z:z-.52};};
    const place={s:{id:'kasbah'},ears:[
      {kind:'voices',name:'cafe terrace',cafe:true,
       tables:[[-716.308, -1089.5], [-715.786, -1094.069], [-723.195, -1095.588], [-722.086, -1092.713], [-717.141, -1091.217], [-716.758, -1095.624], [-720.606, -1095.441], [-714.953, -1091.141], [-719.789, -1092.92]].map(([x,z])=>({x,y:-17.973,z})),
       x:-720,y:-18,z:-1092.5,g:.12,r:8},
      {kind:'sea',name:'river bank 6',x:-709,y:-32,z:-1097,g:.22,r:25}
    ]};
    s.basins=[{x:3,y:0,z:0,r:5,g:.20}];
    const bird={clacks:0,throat:.7}, boat={};
    const route={a:[96,-300],b:[140,-366],p:Math.hypot(44,66)/.85-17,l:Math.hypot(44,66)};
    const timings=[], captured={walls:0,tracked:0,skim:0,axles:0};
    const check=()=>{
      captured.walls=Math.max(captured.walls,s.walls.cover);
      if(m.sounding('skim')) captured.skim++;
      if(lastAxle!==s.director.nextAxle) {lastAxle=s.director.nextAxle;captured.axles++;}
      if([...m.active].some(v=>v.path || v.hrtf))captured.tracked++;
    };
    let lastAxle;
    const orbit=(x,y,z,angle)=>{
      const dx=Math.sin(angle), dz=Math.cos(angle);
      P.camP={x:x+1.48*dx,y,z:z+1.48*dz};
      P.camT=P.c.p={x:x-.52*dx,y,z:z-.52*dz};
    };
    const step=(i)=>{
      const t=i/10;
      if (endurance) {
        orbit(-724.6,-18.5,-1092.4,.9*Math.sin(t*.21));
        world.places.here=place;
        s.update(.1,P,0,t);
        if(i===5985) s.mute(true);
        return;
      }
      if (i<120) {
        orbit(0,.35,0,Math.sin(t*.75)*1.65);
        // A short arcade opens onto the fountain. The head turns before lift-off.
        P.solid.inside=(x,y,z)=>t<3.6 && (x<-1.35 || y>2.7 || (x>1.8 && z>1));
        if(i>=87){
          const u=(t-8.7)/3.3;
          land.heightAt=()=>-33;
          const h=-31.4+5.3*(1-u)**2;
          P.s.p={x:83+17*u,y:h,z:-311};
          P.s.v=12+8*u;P.s.bank=.88*Math.sin(6*u);
          at(P.s.p.x,h+1,-311);
        }
        if (i<20 && i%4===0) s.paw(i/4,1.3);
        if (i===21) {
          s.meow();
          // Cue the optional reply for this listening take.
          s.director.caller=neighbour; s.director.replyAt=4.2;
        }
        if (i>35 && i<58 && i%5===0) s.lap();
        if (i===60) P.mode='stork';
        if (i>=64 && i<84) {bird.clacks++;s.clatter(.1,{x:-1,y:1,z:0},P.camP,bird);}
        if (i===86) {P.s.state='fly';P.s.v=9;s.whoosh();}
        if (i>86 && i%9===0) s.wing(.9);
      } else if (i<250) {
        P.mode='cat'; P.s.state='stand';
        Object.assign(boat,ferry(route,t,0));
        s.places.ferries=[boat]; land.heightAt=()=>-33;
        orbit(boat.x-.7,-31,boat.z+1,.78*Math.sin((t-12)*.48));
        if (i===121) s.deck();
        P.c.still=t-12;
      } else if (i<390) {
        P.c.still=0;
        at(0,-24,0);
        s.places.bridge=[[0,-16,0]];
        s.places.tram=Array.from({length:5},(_,k)=>[(t-32)*9.5+(k-2)*14.5,-16,-4]);
        if (i===303) s.gull(.48,{x:-19,y:-6,z:-6});
        s.places.motion={speed:9.5,departure:0,direction:1,sinceStart:t};
      } else {
        orbit(-724.6,-18.5,-1092.4,1.96*Math.sin((t-39)*.58));
        world.places.here=place;
        s.places.bridge=[];
        if (i===400) for(const [k,delay] of [['glass',1.2],['whisper',3],['tea',5.7]]) s.director.scoped.set(k,t+delay);
        if (i===503) s.paper();
      }
      s.update(.1,P,0,t);check();
      if (i===510) s.mute(true);
    };
    step(0);
    for(let i=1;i<seconds*10;i++)
      timings.push(ctx.suspend(i/10).then(()=>{step(i);return ctx.resume();}));
    const buffer=await ctx.startRendering();
    await Promise.all(timings);
    let peak=0,l=0,r=0,d=0,tail=0;
    const a=buffer.getChannelData(0),b=buffer.getChannelData(1);
    const bytes=window.pcm=new Int16Array(a.length*2);
    for(let n=0;n<a.length;n++){
      peak=Math.max(peak,Math.abs(a[n]),Math.abs(b[n]));
      l+=a[n]**2;r+=b[n]**2;d+=(a[n]-b[n])**2;
      if(n>a.length-rate*.12) tail=Math.max(tail,Math.abs(a[n]),Math.abs(b[n]));
      bytes[2*n]=Math.round(32767*a[n]);bytes[2*n+1]=Math.round(32767*b[n]);
    }
    if(endurance){
      const windows=[];
      for(let j=0;j<seconds-5;j+=5){
        let e=0;
        for(let i=j*rate;i<(j+5)*rate;i++)e+=a[i]**2+b[i]**2;
        windows.push(Math.sqrt(e/(10*rate)));
      }
      return {phones,peak,tail,min:Math.min(...windows),failures:lib.failures.size,stats:m.stats,remaining:m.active.size,
        glass:tables.filter(a=>a[0]==='glass').length,tea:tables.filter(a=>a[0]==='tea').length,
        tables:new Set(tables.map(a=>a[2])).size,whispers:whispers.length,groups:new Set(whispers).size};
    }
    return {phones,captured,decoded:lib.files.size-lib.failures.size,failed:[...lib.failures],heard:[...heard],stats:m.stats,
      peak,tail,left:Math.sqrt(l/a.length),right:Math.sqrt(r/a.length),diff:Math.sqrt(d/a.length),length:bytes.byteLength};
  },{phones:process.env.PHONES==='off'?'off':'on',endurance:process.env.ENDURANCE==='1'});
  console.log(result);
  if(process.env.ENDURANCE==='1') {
    assert.deepEqual(errors,[]);
    assert(result.peak<1 && result.tail<.001 && result.min>.0005 && !result.remaining && !result.failures);
    assert(result.tables>=2 && result.groups>=2);
  } else {
  assert.deepEqual(result.captured.glass,result.captured.tea);
  assert.notDeepEqual(result.captured.whisper,result.captured.tea);
  assert(result.captured.walls>.4 && result.captured.skim>5 && result.captured.axles===5);
  assert.equal(result.captured.tracked>0,result.phones==='on');
  assert.deepEqual(errors,[]);
  assert.equal(result.decoded,Object.values(counts).reduce((a,b)=>a+b));
  assert(result.left>.001 && result.right>.001 && result.diff>.001 && result.peak<1 && result.tail<.001);
  for(const k of ['meow','wing','river','row','moor','roll','glass','whisper','tea']) assert(result.heard.includes(k),k);
  if (process.argv[2]) {
    const data=[];
    for (let n=0;n<result.length;n+=524288) {
      const part=await page.evaluate(n=>{
        const bytes=new Uint8Array(window.pcm.buffer).subarray(n,n+524288);
        let b='';for(let i=0;i<bytes.length;i+=16384)b+=String.fromCharCode(...bytes.subarray(i,i+16384));
        return btoa(b);
      },n);
      data.push(Buffer.from(part,'base64'));
    }
    const job=spawnSync('ffmpeg',['-v','error','-y','-f','s16le','-ar','48000','-ac','2','-i','-',process.argv[2]],{input:Buffer.concat(data)});
    assert.equal(job.status,0,job.stderr?.toString());
  }
  }
} finally { await browser?.close(); await server.close(); }

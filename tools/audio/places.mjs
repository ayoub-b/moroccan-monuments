// Play the actual low-detail pages and save the game destination at unity.
// Only drawing is skipped. All positions, walls, animation, and audio run in game.
// CHROMIUM=/usr/bin/chromium node tools/audio/places.mjs /tmp/listen [rabat ...]
import { createServer } from 'vite';
import { withoutDrawing } from './without-drawing.mjs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const scenes={rabat:['tower','chellah','kasbah','rouah'],marrakech:['souks','gardens'],bahia:['great','west'],badi:['court','vault']};
const out=process.argv[2] || 'shots/sound', selected=process.argv.slice(3);
mkdirSync(out,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',hmr:false},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
async function render({stops,seconds}) {
  const w=window.__world, p=w.player, s=w.sound;
  if (window.__bad) throw Error(window.__bad);
  let seed=4401;
  Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  const rate=48000,ctx=new OfflineAudioContext(2,rate*seconds*stops.length,rate);
  window.AudioContext=class {constructor(){return ctx;}};
  s.start();
  const m=s.mix, lib=m.library, log=[];
  const settle=async()=>{while(lib.running) await new Promise(resolve=>setTimeout(resolve,10));};
  const arrive=async id=>{
    if (w.places.has(id)) await w.places.open(id,true);
    await w.travel(id);
    p.look(2);
    for(let i=0;i<30;i++) p.update(1/30);
    w.frame(.05);
    await settle();
    const ear=s.ear;
    log.push({id,ear:[ear.x,ear.y,ear.z].map(v=>+v.toFixed(2)),height:+(ear.y-p.c.p.y).toFixed(2),heard:new Set()});
  };
  await arrive(stops[0]);
  const tick=async i=>{
    if(i && i%(seconds*20)===0) await arrive(stops[i/(seconds*20)]);
    w.frame(.05);
    if(lib.running) await settle();
    // Let the 10 Hz acoustic probes catch up after a travel between stops.
    if (i%(seconds*20)===20) log.at(-1).zone=s.lastRoom;
    const row=log.at(-1);
    for(const v of m.active) if(!v.stopped) {
      row.heard.add(v.file);
      // Ignore the tail of the preceding stop. Check what the mixer
      // actually routed after the listener and the scene have settled.
      if (i%(seconds*20)<40) continue;
      if (v.slot?.kind==='riad' && v.at?.running && v.route?.via) row.waterVia=v.route.via;
      if (v.slot?.kind==='copper' && v.at?.active) row.workshop=v.at.id;
      if (row.id==='vault' && v.slot?.kind==='avenue') row.street=true;
    }
  };
  await tick(0);
  const times=[];
  for(let i=1;i<seconds*20*stops.length;i++) times.push(ctx.suspend(i/20).then(async()=>{
    try { await tick(i); } finally { await ctx.resume(); }
  }));
  const rendered=await ctx.startRendering();
  await Promise.all(times);
  const L=rendered.getChannelData(0), R=rendered.getChannelData(1);
  // Diagnostic only. Neither filter nor mono downmix touches the saved PCM.
  const mono=new OfflineAudioContext(1,L.length,rate);
  const input=mono.createBufferSource(), hp=mono.createBiquadFilter(), lp=mono.createBiquadFilter();
  input.buffer=rendered;
  hp.type='highpass'; hp.frequency.value=320; hp.Q.value=-3;
  lp.type='lowpass'; lp.frequency.value=7200; lp.Q.value=-3;
  input.connect(hp).connect(lp).connect(mono.destination);
  input.start();
  const phone=(await mono.startRendering()).getChannelData(0);
  const pcm=window.pcm=new Int16Array(2*L.length);
  let peak=0;
  for(let i=0;i<L.length;i++){
    peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
    pcm[2*i]=Math.round(32767*L[i]); pcm[2*i+1]=Math.round(32767*R[i]);
  }
  for(let j=0;j<stops.length;j++){
    const row=log[j];
    row.heard=[...row.heard];
    const db=(start,end,left=L,right=R)=>{
      let sum=0;
      for(let i=(seconds*j+start)*rate;i<(seconds*j+end)*rate;i++) sum+=left[i]**2+right[i]**2;
      return +(10*Math.log10(sum/(2*rate*(end-start)))).toFixed(2);
    };
    row.first5=db(0,5); row.mean=db(0,seconds); row.phone=db(0,seconds,phone,phone);
  }
  return {peak,log,errors:[...lib.failures],stats:m.stats};
}
function checkLevels(report) {
  const layers={
    tower:['colonnade','estuary'], chellah:['grove','canopy'], kasbah:['tide','voices','alley'],
    rouah:['arch'], gardens:['citrus','jet'], souks:['copper','bazaar','alley'], great:['riad'], west:['passage'],
    court:['rampart'], vault:['cistern']
  };
  for(const row of report.log) {
    const heard=new Set(row.heard.map(file=>file.split('-')[0]));
    for(const layer of layers[row.id]) assert(heard.has(layer),row.id+' missing '+layer);
    if (row.id==='west') assert(row.waterVia,'west room missing routed courtyard water');
    if (row.id==='souks') assert.equal(row.workshop,'coppersmiths');
    if (row.id==='vault') assert(!row.street,'avenue audible in the vault');
    if (row.id==='gardens') {
      for (const k of ['road','hoof','wheels','jingle','moped','snort','horn'])
        assert(!heard.has(k),'street sound in the garden: '+k);
      assert.equal(row.zone,'open');
    }
    assert(row.height>0 && row.height<.35,row.id+' ear position');
    assert(Math.abs(row.mean+28)<3.5,row.id+' mean '+row.mean);
    assert(Math.abs(row.first5+28)<4,row.id+' opening '+row.first5);
    assert(row.phone>row.mean-6,row.id+' mono loss');
  }
}

async function run(city) {
  const page=await browser.newPage({viewport:{width:160,height:100}}), errors=[];
  await page.route('**/favicon.ico',r=>r.fulfill({status:204}));
  page.on('response',r=>{if(r.status()>=400) console.warn(city,r.status(),r.url());});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error') console.error(city,e.text().slice(0,200));});
  await page.addInitScript(withoutDrawing);
  const stops=scenes[city], seconds=+(process.env.SECONDS_PER_STOP || 12);
  const path=city==='rabat'?'index':city;
  await page.goto(server.resolvedUrls.local[0]+path+'.html?shot&q=low&mode=cat&hour=12&headphones=off');
  await page.waitForFunction(()=>window.__ready || window.__bad,null,{timeout:180000});
  const report=await page.evaluate(render,{stops,seconds});
  console.log(city,JSON.stringify(report));
  assert.deepEqual([...errors,...report.errors],[]);
  assert(report.peak<1);
  writeFileSync(out+'/'+city+'.json',JSON.stringify(report,null,2));
  const length=seconds*48000*4;
  for(let j=0;j<stops.length;j++){
    const data=[];
    for(let i=0;i<length;i+=524288){
      const part=await page.evaluate(([start,end])=>{
        const bytes=new Uint8Array(window.pcm.buffer).subarray(start,end);
        let str='';
        for(let k=0;k<bytes.length;k+=16384) str+=String.fromCharCode(...bytes.subarray(k,k+16384));
        return btoa(str);
      },[j*length+i,j*length+Math.min(i+524288,length)]);
      data.push(Buffer.from(part,'base64'));
    }
    const job=spawnSync('ffmpeg',['-v','error','-y','-f','s16le','-ar','48000','-ac','2','-i','-',out+'/'+stops[j]+'.wav'],{input:Buffer.concat(data)});
    assert.equal(job.status,0,job.stderr?.toString());
  }
  await page.close();
  checkLevels(report);
}
try {
  for(const city of selected.length?selected:Object.keys(scenes)) await run(city);
} finally { await browser.close(); await server.close(); }

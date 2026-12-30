// Run the event bus through the real bank and both Web Audio graphs, offscreen.
// CHROMIUM=/path/to/chromium node tools/audio/cat-listen.mjs [preview.wav]
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

async function render(exportAudio) {
  let seed = 327;
  Math.random = () => (seed=seed*16807%2147483647)/2147483647;
  const {Sound} = await import('./src/sound.js');
  const {say,passing} = await import('./src/core/events.js');
  const ctx = new OfflineAudioContext(2,48000*16,48000);
  window.AudioContext = class { constructor() { return ctx; } };
  const pos = (x,z,y=0) => ({x,y,z});
  const cat = pos(0,0), bird = pos(.55,-1,.15), stork = pos(-1,-1,2.55);
  const player = {mode:'cat',sight:2,c:{p:cat},s:{p:stork},hush:p=>p.x>5};
  const s = new Sound({player,q:new URLSearchParams('headphones=off')});
  s.start();
  s.city.G.gain.value = .009;
  s.ear = {...pos(0,0,.25),rx:1,rz:0};
  const m = s.mix, lib = m.library;
  s.catAudio.update(player);
  for (const k of ['coo','purr','pad','flock']) lib.load(k);
  while (lib.running) await new Promise(r=>setTimeout(r,10));
  const errors = [], heard = new Set();
  const check = (ok,label) => { if (!ok) errors.push(label); };
  const step = i => {
    passing(.05);
    const cue = (name,p=cat,k=1) => say(name,p,{k});
    if (i===2) {
      for (const name of ['cat.land','cat.step','cat.spring','cat.meow','cat.shake','stork.wing']) cue(name);
      cue('cat.sit',pos(6,0));
      check(!m.active.size,'double or distant');
    }
    if (i===5) cue('cat.rise');
    if (i===16) cue('ants.near',pos(-.24,0),.2);
    if (i===38 || i===44 || i===48) {
      for (let n=0;n<7;n++) cue('drop.land',pos((i-43)*.065,-.2),.47);
      check([...m.active].filter(v=>v.tiny).length<=2,'detail limit');
    }
    if (i===57) cue('hunt.see',bird);
    if (i===59) cue('hunt.creep');
    if (i===62) s.coo(bird);
    if ([64,71,78,122,128,137,145].includes(i)) m.play('pad',.053,i%2?.18:-.18);
    if (i===83) {
      cue('hunt.alert',bird);
      check(m.stalking && !m.play('coo',.1),'heads up');
      check(![...m.active].some(v=>v.file.startsWith('coo-') && !v.stopped),'coo tail');
    }
    if (i===84) cue('hunt.freeze');
    if (i===106) cue('hunt.calm',bird);
    if (i===117) s.coo(pos(-.72,-1.6,.16));
    if (i===141) cue('hunt.close',bird);
    if (i===154) cue('stork.over',stork);
    if (i>=154 && i<=176) stork.x += .32;
    if (i===162) {
      cue('walk.fright');
      cue('cat.flinch');
      cue('birds.burst',bird);
      check(!m.stalking && !s.catAudio.alert,'release');
      m.play('flock',.10,.23,{at:bird});
    }
    if (i===165 || i===170 || i===177) cue('birds.wing',pos(i===170?.58:-.65,-.12,.6),.85);
    if (i===224 || i===236) cue('feather.land',pos(i===224?-.13:.25,0),.1);
    if (i===253) cue('cat.sit');
    if (i===264) m.play('purr',.17,0,{length:2.68,fade:.38,cutoff:3400});
    if (i===310) {
      cue('hunt.creep');
      cue('walk.end');
      check(!m.stalking,'walk interrupted');
      s.mute(true);
    }
    m.track();
    for (const v of m.active) if (v.catCue) heard.add(v.catCue);
  };
  const times = [];
  for (let i=1;i<320;i++) times.push(ctx.suspend(i/20).then(()=>{step(i);return ctx.resume();}));
  const buf = await ctx.startRendering();
  await Promise.all(times);
  const L=buf.getChannelData(0), R=buf.getChannelData(1);
  let peak=0, diff=0;
  const pcm = new Float32Array(2*L.length);
  for (let i=0;i<L.length;i++) {
    peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
    diff+=Math.abs(L[i]-R[i]);
    pcm[2*i]=L[i]; pcm[2*i+1]=R[i];
  }
  if (exportAudio) window.pcm = pcm;
  return {errors,failed:[...lib.failures],heard:[...heard].sort(),peak,diff,bytes:pcm.byteLength};
}

const server = await createServer({server:{host:'127.0.0.1',hmr:false},logLevel:'error'});
await server.listen();
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  for (const city of ['rabat','marrakech']) {
    const page=await browser.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',e=>{if(e.type()==='error') errors.push(e.text());});
    const url=server.resolvedUrls.local[0]+'cat-audio.html';
    await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<html data-city="'+city+'"><body></body></html>'}));
    await page.goto(url);
    const save = city==='rabat' && !!process.argv[2];
    const result = await page.evaluate(render,save);
    console.log(city,result);
    assert.deepEqual([...errors,...result.errors,...result.failed],[]);
    assert.deepEqual(result.heard,['bead','down','flyby','fur','glide','grain','peck']);
    assert(result.peak>.01 && result.peak<1 && result.diff>1);
    if (save) {
      const pieces=[];
      for (let i=0;i<result.bytes;i+=524288) {
        const part=await page.evaluate(i=>{
          const bytes=new Uint8Array(window.pcm.buffer).subarray(i,i+524288);
          let str='';
          for (let j=0;j<bytes.length;j+=16384) str+=String.fromCharCode(...bytes.subarray(j,j+16384));
          return btoa(str);
        },i);
        pieces.push(Buffer.from(part,'base64'));
      }
      const gain=.78/result.peak;
      const job=spawnSync('ffmpeg',['-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-','-af','volume='+gain,process.argv[2]],{input:Buffer.concat(pieces)});
      assert.equal(job.status,0,job.stderr?.toString());
    }
    await page.close();
  }
} finally { await browser?.close(); await server.close(); }

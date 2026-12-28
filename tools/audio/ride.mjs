import { createServer } from 'vite';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await createServer({ server: { host: '127.0.0.1', hmr:false },logLevel:'error' });
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:520,height:340}});
  page.on('pageerror',console.error);
  await page.goto(server.resolvedUrls.local[0]+'?shot&q=low&only=city,birds&cam=-247,-29,-592&to=-242,-31,-597');
  await page.waitForFunction(()=>window.__ready || window.__bad,null,{timeout:110000});
  const result=await page.evaluate(()=>{
    const w=window.__world, P=w.player, a=w.land.places, S=w.solid;
    const run=(sec)=>{for(let i=0;i<sec*20;i++){w.marks.tick(.05,w.cam);P.update(.05)}};
    const results=[];
    P.become('cat');
    for (const b of a.ferries) {
      for (let k=0;k<2;k++) {
        for(let i=0;i<2300 && !(b.remaining>2 && b.remaining<3 && !b.moving);i++)w.marks.tick(.05,w.cam);
        const d=b.landings.find(d=>Math.hypot(d.x-b.x,d.z-b.z)<3.15);
        const x=d.x+d.dx*.6,z=d.z+d.dz*.6;
        P.put(x,d.y,z,0);
        const top=S.top(x,z,d.y+.1);
        w.input.hit.add('Space');run(1);
        const boarded=P.ferry===b;
        let worst=0;
        for(let i=0;i<2200;i++) {
          run(.05);
          worst=Math.max(worst,Math.abs(Math.hypot(P.c.p.x-b.x,P.c.p.z-b.z)-2.16));
          if(i>400 && b.boarding)break;
        }
        const shore=b.landings.find(q=>q!==d);
        const jump=Math.hypot(P.c.p.x-shore.x,P.c.p.z-shore.z);
        w.input.hit.add('Space');run(1.3);
        results.push({top,boarded,worst,jump,landed:!P.ferry && P.c.ground,position:P.c.p.toArray()});
      }
    }
    P.become('stork');
    const boat=a.ferries[0],s=P.s, marker=boat.perch;
    s.p.set(marker[0],marker[1]+4,marker[2]+10);
    s.state='fly';s.yaw=0;s.pitch=0;s.v=8;
    P.near=marker;P.held=0;
    w.input.hit.add('KeyE');run(15);
    const ride=s.ferry===boat && s.state==='stand' && Math.hypot(s.p.x-marker[0],s.p.z-marker[2])<.2;
    w.input.hit.add('Space');run(1.5);
    // Follow the centre carriage with the listener over several passes.
    const calls = [];
    w.birds.night(0);
    w.sound.gull = (gain,bird) => {
      const railDistance = Math.min(...a.tram.map(([x,y,z])=>Math.hypot(x-bird.x,y-bird.y,z-bird.z)));
      calls.push({railDistance,speed:a.motion.speed,gain});
    };
    for(let i=0;i<3200;i++) {
      w.marks.tick(.2,w.cam);
      const [x,y,z] = a.tram[2];
      w.sound.ear = {x,y,z,rx:1,rz:0};
      w.birds.tick(.2,w.cam);
    }
    return {results,ride,flew:s.state==='fly' && !s.ferry,calls};
  });
  console.log(result);
  assert.equal(result.results.length,4);
  for(const r of result.results) assert(r.boarded && r.jump<1.6 && r.worst<.001 && r.landed && r.position[1]>-32 && Math.abs(r.top+31.45)<.01);
  assert(result.ride && result.flew);
  assert(result.calls.length>0);
  for (const c of result.calls) assert(c.speed>3.5 && c.railDistance<48 && c.gain>0);
} finally { await browser.close(); await server.close(); }

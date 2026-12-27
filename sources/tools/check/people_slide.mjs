// How far does a planted shoe slide? node people_slide.mjs
import { ROOT, src } from '../lib.mjs'; const { people, BONE } = await src('src/site/people.js'); import fs from 'fs'; import * as THREE from 'three';
const site = JSON.parse(fs.readFileSync(ROOT + '/public/data/site.json')); const TW=87, dt=1/60;
const cam=new THREE.PerspectiveCamera(55); const all=[]; const drift=[];
const g=people(site,null); let t=40;
const P=(f,b,x,y,z)=>{const o=(f.row*TW+b*3)*4,d=f.data;const w=[0,1,2].map(r=>d[o+r*4]*x+d[o+r*4+1]*y+d[o+r*4+2]*z+d[o+r*4+3]);return [w[0]+f.x,w[1]+f.y,w[2]+f.z]};
for (const f of g.figures.slice(0,19)) { g.at(40); t=40; const st=[null,null]; for (let k=0;k<2400;k++){ cam.position.x=f.x; cam.position.y=1; cam.position.z=f.z+2; g.tick(dt,cam); t+=dt;
  for (const s of [0,1]) { const u=t/f.T+s*.5, kk=Math.floor(u), ph=u-kk, b=s?BONE.RFO:BONE.LFO, x=(s?-1:1)*.10;
    if (ph>.12&&ph<.36) { const q=P(f,b,x,0,.03); if(st[s]&&st[s].kk===kk){ all.push(Math.hypot(q[0]-st[s].q[0],q[2]-st[s].q[2])/dt*1000); st[s].q=q; st[s].m=Math.max(st[s].m,Math.hypot(q[0]-st[s].a[0],q[2]-st[s].a[2])*1000);} else { if(st[s]) drift.push([st[s].m,f.row]); st[s]={kk,q,a:q,m:0}; } } } } }
all.sort((a,b)=>a-b); drift.sort((a,b)=>a[0]-b[0]); const p=(A,q)=>A[Math.floor(q*(A.length-1))];
console.log('flat foot samples',all.length,'speed mm/s p50',p(all,.5).toFixed(3),'p99',p(all,.99).toFixed(2),'max',p(all,1).toFixed(2),'| drift per step mm p50',p(drift,.5)[0].toFixed(3),'max',p(drift,1));

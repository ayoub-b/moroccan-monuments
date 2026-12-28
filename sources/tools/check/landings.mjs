// Thousands of stork landings: does any path go through a solid? Also how the cat turns under each key. No browser. node landings.mjs
import fs from 'node:fs'; import { ROOT, src } from '../lib.mjs';
const T = await import(ROOT + '/node_modules/three/build/three.module.js'); await src('src/site/esplanade.js');
const { Player } = await src('src/player.js'); const { Solid } = await src('src/core/solid.js'); globalThis.matchMedia ??= () => ({ matches: false });
const site = JSON.parse(fs.readFileSync(ROOT + '/public/data/site.json')), land = { heightAt: () => -3 };
const S=new Solid(site,land);const mk=()=>({group:new T.Group(),update(){},footOffset:+(process.env.FO||.62),walkSpeed:.7});
const I={k:new Set(),hit:new Set(),orbit:{x:0,y:0},zoom:0,stick:null,flap:false,axis(){const k=this.k;return{x:(k.has('KeyD')?1:0)-(k.has('KeyA')?1:0),y:(k.has('KeyS')?1:0)-(k.has('KeyW')?1:0)}},took(c){const h=this.hit.has(c);this.hit.delete(c);return h}};
const cam=new T.PerspectiveCamera(55,1.6,.1,1000);const P=new Player(cam,S,mk(),mk(),I,null);const run=(t,f)=>{for(let i=0;i<t*60;i++){P.update(1/60);f?.(i/60)}};
P.become('cat');P.cut=1;for(const key of ['KeyS','KeyD','KeyW']){P.c.p.set(20,0,60);P.c.yaw=P.camYaw=0;P.c.v=0;P.idle=0;I.k.clear();I.k.add(key);let last=0,tot=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,ct=0,lc=P.camYaw;last=P.c.yaw;run(10,()=>{tot+=P.c.yaw-last;last=P.c.yaw;ct+=P.camYaw-lc;lc=P.camYaw;const p=P.c.p;x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)});console.log(key,'10s: cat turned',(tot*57.3).toFixed(0),'deg; camera',(ct*57.3).toFixed(0),'box',(x1-x0).toFixed(1),'x',(z1-z0).toFixed(1),'m')}
// landing paths through solids
P.become('stork');P.cut=1;I.k.clear();let n=0,bad=0,ex=[],rnd=(a=>()=>(a=(a*16807)%2147483647)/2147483647)(7);
const kinds={};while(n<4000){const s=P.s;s.p.set((rnd()-.5)*70,2+rnd()*48,-35+rnd()*240);if(S.inside(s.p.x,s.p.y,s.p.z,.8))continue;s.yaw=rnd()*6.283;s.pitch=(rnd()-.5)*.4;s.v=9+rnd()*7;s.state='fly';const p=P.findPerch();if(!p)continue;n++;const k=kinds[p[3]]||=[0,0,0];k[0]++;P.land(...p);const st=[s.p.x,s.p.y,s.p.z,s.yaw].map(v=>+v.toFixed(1));let deep=0,f=0;while(s.state==='land'){P.fly(1/60,true);f++;const near=Math.hypot(s.p.x-p[0],s.p.z-p[2])<1.2&&s.p.y>p[1];if(!near&&S.inside(s.p.x,s.p.y,s.p.z,0))deep++}if(deep>3){bad++;k[1]++;k[2]=Math.max(k[2],deep);if(p[3]==='tower'&&ex.length<4)ex.push({from:st,perch:p,frames:deep})}}
console.log('landings',n,'through solids',bad,kinds,JSON.stringify(ex));
// fly straight for a while
P.s.state='fly';P.s.p.set(0,60,300);P.s.yaw=Math.PI;P.s.pitch=0;run(10);console.log('v',P.s.v,'y',P.s.p.y);I.k.add('Space');P.s.p.set(0,50,300);run(600);console.log('10 min flapping: distance',Math.hypot(P.s.p.x,P.s.p.z).toFixed(0),'y',P.s.p.y);
// tab latch

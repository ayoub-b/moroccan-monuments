// Do the landing places on the city landmarks lie on something? Needs data/raw (see sources/data). node perch.mjs
import { ROOT, createServer } from '../lib.mjs'; import fs from 'fs'; import crypto from 'crypto'; import * as THREE from 'three';
const s=await createServer({root:ROOT,server:{middlewareMode:true},logLevel:'error',appType:'custom'}); const L=await s.ssrLoadModule('/src/site/landmarks.js');
const rd=f=>{const b=fs.readFileSync(f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}; const near=new Int16Array(rd(ROOT + '/data/raw/near.bin')),far=new Int16Array(rd(ROOT + '/data/raw/far.bin'));
const bil=(A,n,half,k,x,y)=>{x=Math.min(n-1.001,Math.max(0,(x+half)/(2*half)*n-.5));y=Math.min(n-1.001,Math.max(0,(half-y)/(2*half)*n-.5));const i=x|0,j=y|0,u=x-i,v=y-j,q=j*n+i;return((A[q]*(1-u)+A[q+1]*u)*(1-v)+(A[q+n]*(1-u)+A[q+n+1]*u)*v)*k;};
const land={heightAt:(x,z)=>Math.max(Math.abs(x),Math.abs(z))<480?bil(near,512,512,.01,x,-z):bil(far,1000,10000,.1,x,-z)};
const D=JSON.parse(fs.readFileSync(ROOT + '/public/data/landmarks.json')); const H=g=>{const h=crypto.createHash('md5');g.traverse(o=>{if(o.isMesh)h.update(Buffer.from(o.geometry.attributes.position.array.buffer))});return h.digest('hex')};
const g=L.landmarks(D,land), g2=L.landmarks(D,land); console.log('deterministic',H(g)===H(g2));
g.updateMatrixWorld(true); const ms=[];g.traverse(o=>{if(o.isMesh)ms.push(o)}); for(const m of ms){m.material=new THREE.MeshBasicMaterial({side:2});}
const R=new THREE.Raycaster(); let ok=0; const out=[];
for(const [x,y,z,n] of g.perches){ let best=1e9,up=false; for(const [dx,dz] of [[0,0],[.12,.07],[-.1,.11]]){R.set(new THREE.Vector3(x+dx,y+60,z+dz),new THREE.Vector3(0,-1,0)); for(const h of R.intersectObjects(ms,false)){const d=h.point.y-y; if(Math.abs(d)<Math.abs(best))best=d; if(d>.6)up=true;}} if(Math.abs(best)<.35)ok++; else out.push([n,x.toFixed(0),y.toFixed(1),z.toFixed(0),best.toFixed(2),up]); }
console.log('perches',g.perches.length,'ok',ok); console.log(out.slice(0,40).map(o=>o.join(' ')).join('\n'));
const nm={}; for(const p of g.perches)nm[p[3]]=(nm[p[3]]||0)+1; console.log(JSON.stringify(nm));
let sb=0; for(const q of g.solids) if(!(q.y1>q.y0)||q.ring.length<3||q.ring.some(p=>p.some(v=>!Number.isFinite(v))))sb++; console.log('bad solids',sb);
const cb=rd(ROOT + '/data/raw/city.bin'); const t=performance.now(); const c=L.trimCity(cb.slice(0),D); console.log('trimCity',cb.byteLength,'->',c.byteLength,(performance.now()-t).toFixed(0)+'ms'); process.exit(0);

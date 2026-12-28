// Which function of landmarks.js makes the most triangles? Needs data/raw. node landmark_tris.mjs
import { ROOT, createServer } from '../lib.mjs'; import fs from 'fs'; const s=await createServer({root:ROOT,server:{middlewareMode:true},logLevel:'error',appType:'custom'});
globalThis.__T={}; const M=await s.ssrLoadModule('/src/core/geo.js'); const L=await s.ssrLoadModule('/src/site/landmarks.js');
const nb=fs.readFileSync(ROOT + '/data/raw/near.bin'),fb=fs.readFileSync(ROOT + '/data/raw/far.bin'); const near=new Int16Array(nb.buffer.slice(nb.byteOffset,nb.byteOffset+nb.length)),far=new Int16Array(fb.buffer.slice(fb.byteOffset,fb.byteOffset+fb.length));
const bil=(A,n,half,k,x,y)=>{x=Math.min(n-1.001,Math.max(0,(x+half)/(2*half)*n-.5));y=Math.min(n-1.001,Math.max(0,(half-y)/(2*half)*n-.5));const i=x|0,j=y|0,u=x-i,v=y-j,q=j*n+i;return((A[q]*(1-u)+A[q+1]*u)*(1-v)+(A[q+n]*(1-u)+A[q+n+1]*u)*v)*k;};
const land={heightAt:(x,z)=>Math.max(Math.abs(x),Math.abs(z))<480?bil(near,512,512,.01,x,-z):bil(far,1000,10000,.1,x,-z)};
const q=M.Mesher.prototype.quad,p=M.Mesher.prototype.poly,la=M.Mesher.prototype.lathe; const T={};
const who=()=>{const e=new Error().stack.split('\n').slice(3,9).map(l=>(l.match(/at (?:Module\.)?(\w[\w.]*) /)||[])[1]).filter(Boolean).filter(n=>!/Mesher|Object|Array/.test(n)); return e.slice(0,3).join('<');};
M.Mesher.prototype.quad=function(...a){const k=who();T[k]=(T[k]||0)+2;return q.apply(this,a)}; M.Mesher.prototype.lathe=function(...a){const b=this.i.length;la.apply(this,a);const k='lathe '+who();T[k]=(T[k]||0)+(this.i.length-b)/3}; M.Mesher.prototype.poly=function(...a){const b=this.i.length;p.apply(this,a);const k='poly '+who();T[k]=(T[k]||0)+(this.i.length-b)/3};
const D=JSON.parse(fs.readFileSync(ROOT + '/public/data/landmarks.json')); const g=L.landmarks(D,land); let tot=0; g.traverse(o=>{if(o.isMesh)tot+=o.geometry.index.count/3*(o.isInstancedMesh?o.count:1)}); console.log(tot);
console.log(Object.entries(T).sort((a,b)=>b[1]-a[1]).slice(0,28).map(x=>x.join('  ')).join('\n')); process.exit(0);

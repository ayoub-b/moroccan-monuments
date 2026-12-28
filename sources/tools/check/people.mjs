// Build all visitors: triangles, time, broken numbers. node people.mjs
import { ROOT, src } from '../lib.mjs'; const { people } = await src('src/site/people.js');
import fs from 'fs'; import * as THREE from 'three';
const site = JSON.parse(fs.readFileSync(ROOT + '/public/data/site.json'));
let t=performance.now(); const g=people(site,null); console.log('build', performance.now()-t|0);
for (const p of g.parts.values()) console.log(p.k, p.tri.join(' '));
let mx=[0,0,0]; for(const f of g.figures) for(let L=0;L<3;L++) mx[L]=Math.max(mx[L],f.body==='horse'?0:f.parts.reduce((s,p)=>s+(p?p.tri[L]:0),0)); console.log('max per figure',mx, g.figures.length);
const cam=new THREE.PerspectiveCamera(55); cam.position.set(5,.3,72); for(let i=0;i<300;i++) g.tick(1/60,cam); t=performance.now(); for(let i=0;i<3000;i++) g.tick(1/60,cam); console.log('tick ms',(performance.now()-t)/3000);
let bad=0; for (const f of g.figures) for (let i=0;i<26*12;i++) if(!isFinite(f.data[f.row*87*4+i])) {bad++;} console.log('nan',bad);
let nb=0; const P=g.mesh.geometry.attributes; for (const k in P) for (const v of P[k].array) if(!isFinite(v)) nb++; console.log('nan geo',nb);

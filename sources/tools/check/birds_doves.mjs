// Do pigeons stand inside each other? node birds_doves.mjs
import { src } from '../lib.mjs'; await src('src/site/esplanade.js'); const { birds } = await src('src/site/birds.js');
let s=12345;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647;};
const G=birds({pillars:[]},{top:()=>0,inside:()=>false,perches:[],put(){}},null);
let n=0,ov=0,fr=0,any=0;for(let f=0;f<60*120;f++){G.tick(1/60,null);if(f%30)continue;fr++;const g=G.doves.filter(b=>b.y<.2);let k=0;for(let i=0;i<g.length;i++)for(let j=0;j<i;j++){if(Math.hypot(g[i].x-g[j].x,g[i].z-g[j].z)<.22)k++;}ov+=k;if(k)any++;n+=g.length;}
console.log('mean grounded',n/fr,'mean pairs <22cm',ov/fr,'share of samples with any',any/fr);
const b=G.flocks.storks.geometry;b.computeBoundingBox();console.log('SOAR x2',b.boundingBox.min.toArray().map(v=>v*2),b.boundingBox.max.toArray().map(v=>v*2));

// Time to build and to move the cat. node cat_bench.mjs
import { src } from '../lib.mjs'; const { Cat } = await src('src/cat.js');
let t=performance.now(); const c=new Cat(); console.log('build ms',(performance.now()-t).toFixed(0), c.triangles, 'verts', c.skin.geometry.attributes.position.count);
let bad=0; for (const a of ['position','normal','aFur','skinWeight']) for (const v of c.skin.geometry.attributes[a].array) if(!isFinite(v)) bad++; console.log('nan',bad);
for (const [n,p] of [['idle',{}],['walk',{speed:.7}],['run',{speed:4.5}],['sit',{sit:1}]]) { for(let i=0;i<2000;i++) c.update(1/60,p); t=performance.now(); for(let i=0;i<5000;i++) c.update(1/60,p); console.log(n,((performance.now()-t)/5000).toFixed(4),'ms', c.bones[0].position.toArray().map(x=>x.toFixed(3)).join()); }

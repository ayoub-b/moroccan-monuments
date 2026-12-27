// Seven minutes in the life of the wild storks, without drawing. node birds_life.mjs
import { ROOT, src } from '../lib.mjs'; await src('src/site/esplanade.js'); const { birds } = await src('src/site/birds.js'); import fs from 'fs';
const site=JSON.parse(fs.readFileSync(ROOT + '/public/data/site.json'));
let said=0; const G=birds(site,{top:()=>0,inside:()=>false,perches:[],put(){}},{clatter(dt){said+=dt},whoosh(){},wings(){}});
const cam={position:{x:5,y:1,z:70}}; let st=G.wild.map(w=>w.state),minT=99,maxV=0; G.at[0].set(5,0,70); G.at[1].set(-30,30,120);
for(let f=0;f<60*420;f++){G.tick(1/60,cam); G.wild.forEach((w,i)=>{const d=Math.max(Math.abs(w.p.x),Math.abs(w.p.z)); if(w.p.y<46)minT=Math.min(minT,d); if(w.state!==st[i]){console.log((f/60).toFixed(1),i,st[i],'->',w.state,w.p.toArray().map(v=>v.toFixed(1)).join(','),'v',w.v.toFixed(1),'yaw',w.yaw.toFixed(2));st[i]=w.state;}
 if(w.state==='fly'&&f%300===0)console.log('   ',(f/60),i,w.p.toArray().map(v=>v.toFixed(0)).join(','),'v',w.v.toFixed(1),'bank',w.bank.toFixed(2),'way',w.way.length,'flap',w.flap.toFixed(1));});}
console.log('closest to tower axis',minT,'clatter s',said);

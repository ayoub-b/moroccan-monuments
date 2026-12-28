// the pair at the nest; env V=glide,brake,touch,greet,rest,cap,foot
const q = '?shot&only=site,birds&q=high&mode=cat&cat=5,0,80,0&t=.05';
const till=(c)=>`const L=w.birds.wild; let n=0; w.cam.position.set(12,8,60); while(n++<4000&&!(${c})) run(1/30);`;
const cam=(x,y,z,X,Y,Z,f)=>`look(${x},${y},${z},${X},${Y},${Z},${f}); return L.map(w=>[w.state,+w.v.toFixed(1),+w.stork.val[9].toFixed(2)]);`;
const S={ glide:[`(w)=>{ ${till("L[1].state==='land'&&(1-L[1].path.t)*L[1].path.T<2.4")} ${cam(9,5.2,62,14.5,8.2,53.3,40)} }`],
 brake:[`(w)=>{ ${till("L[1].state==='land'&&(1-L[1].path.t)*L[1].path.T<.55")} ${cam(9.5,7,60,12.3,7.1,53.3,24)} }`],
 touch:[`(w)=>{ ${till("L[1].state==='stand'")} run(.12); ${cam(9.5,7,60,12,7,53.3,24)} }`],
 greet:[`(w)=>{ ${till("L[1].state==='stand'&&L[1].say>0")} run(2.6); ${cam(9.5,7,60,11.8,7,53.3,20)} }`],
 rest:[`(w)=>{ ${till("L[1].state==='stand'&&L[1].alone>8")} ${cam(9.5,6.3,60,11.8,6.6,53.3,20)} }`],
 cap:[`(w)=>{ ${till("1")} ${cam(13.4,5.2,56.6,11.74,5.4,53.32,34)} }`], foot:[`(w)=>{ ${till("1")} ${cam(13.4,1.7,57.2,11.74,1.6,53.32,60)} }`], cap2:[`(w)=>{ ${till("1")} ${cam(9.4,1.6,58.5,11.74,4.9,53.32,34)} }`] };
export default (process.env.V||'glide,brake,greet,cap').split(',').map(k=>({q,W:760,H:560,cols:2,n:1,step:S[k][0]}));

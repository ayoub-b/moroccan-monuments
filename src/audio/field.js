import { locate } from './binaural.js';
import { clamp } from './space.js';
import { head, incidence, spatial } from './depth.js';

// Project all five carriage positions onto two overlapping halves. Each half
// has its own direction and power. Both use a single stereo buffer clock.
export function railEnds(tram, ear) {
  function half(from,last) {
    let x=0,y=0,z=0,power=0;
    for(let i=from;i<=last;i++) {
      const [a,b,c]=tram[i];
      const d2=(a-ear.x)**2+(b-ear.y)**2+(c-ear.z)**2;
      const weight=(i===2 ? .5 : 1)/(100+d2);
      x+=a*weight; y+=b*weight; z+=c*weight; power+=weight;
    }
    return {x:x/power,y:y/power,z:z/power,power};
  }
  return [half(0,2),half(2,4)];
}

// Use a world-facing arc, independent of the yaw of the camera. On open
// water the subtle wash lies on the world X axis, even as the camera turns.
export function fieldEnds(kind,ear,at,tram) {
  if (kind==='roll' && tram?.length===5) return railEnds(tram,ear);
  // Two pairs of players on the same line. Walking behind them reverses
  // the stereo image, without moving the instruments around the listener.
  if (kind==='dakka' && at) return [-1.0,1.1].map(offset=>{
    const x=at.x+offset, z=at.z-1.15;
    return {x,y:at.y,z,power:1/(4+(x-ear.x)**2+(z-ear.z)**2)};
  });
  const x=at ? at.x-ear.x : 0, z=at ? at.z-ear.z : -1;
  const r=Math.hypot(x,z);
  const span={voices:3.6,river:14,surf:32,roll:12,square:24,avenue:43,fronds:4,nightfall:12}[kind];
  const dx=r>.25 ? -z/r : 1, dz=r>.25 ? x/r : 0;
  if (kind==='voices' && at?.tables?.length>1) {
    const tables=at.tables;
    return [tables.reduce((a,b)=>a.x<b.x?a:b),tables.reduce((a,b)=>a.x>b.x?a:b)]
      .map(p=>({...p,y:p.y+.48,power:1/(20+(p.x-ear.x)**2+(p.z-ear.z)**2)}));
  }
  const origin=at || {x:ear.x,y:ear.y-2,z:ear.z};
  return [-1,1].map(k=>({x:origin.x+k*span*dx,y:origin.y,z:origin.z+k*span*dz,power:1}));
}

export function stereoField(sound,source,bus,kind,send) {
  const x=sound.x, split=x.createChannelSplitter(2);
  source.connect(split);
  const arms=[0,1].map(i=>{
    const level=x.createGain(), tone=x.createBiquadFilter(), pan=x.createStereoPanner();
    tone.Q.value=-.5;
    split.connect(tone,i);tone.connect(level).connect(pan).connect(bus);
    if (send) level.connect(send); // after screening and air absorption, before head rotation
    return {level,tone,pan,side:pan};
  });
  return {
    get binaural(){return arms.some(a=>a.hrtf);},
    update(at,cutoff,first,route){
      if(!sound.ear) return;
      const ends=fieldEnds(kind,sound.ear,at,sound.places?.tram);
      const power=ends[0].power+ends[1].power;
      const t=x.currentTime;
      const set=(param,value)=>first?param.setValueAtTime(value,t):param.setTargetAtTime(value,t,.046);
      for(let i=0;i<2;i++) {
        const a=arms[i],pos=ends[i];
        // A narrow opening collapses the apparent width of a hidden crowd.
        const arrival=route?.via || pos, inc=incidence(sound.ear,arrival);
        set(a.level.gain,.78*Math.sqrt(pos.power/power));
        if(locate(sound,a,a.level,bus,arrival,first)) {
          set(a.tone.frequency,cutoff);
          continue;
        }
        const h=head(inc.pan,inc.rear,sound.headphones);
        if(sound.headphones && !a.path) a.path=spatial(x,a.pan,bus);
        set(a.pan.pan,clamp(h.pan,-.95,.95));
        set(a.tone.frequency,Math.min(cutoff,h.cutoff));

        a.path?.update(h,t,first);
      }
    },
    disconnect(){
      split.disconnect();
      for(const a of arms) {
        for(const node of [a.level,a.pan,a.tone,...(a.path?.nodes || []),...(a.hrtf?.nodes || [])]) node.disconnect();
      }
    }
  };
}

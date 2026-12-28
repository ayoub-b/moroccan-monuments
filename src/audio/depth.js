import { clamp } from './space.js';

// Horizontal incidence, with the same right vector as Sound.from(). This is a
// lightweight model of the head, not an individual HRTF or a head tracker.
export function incidence(e,p) {
  const x=p.x-e.x, y=p.y-e.y, z=p.z-e.z;
  const d=Math.hypot(x,y,z), scale=1/Math.max(1.2,d);
  return {d,pan:clamp((x*e.rx+z*e.rz)*scale,-1,1)*.85,
    rear:clamp((z*e.rx-x*e.rz)*scale)};
}

export function head(pan,rear,enabled) {
  const side=enabled ? clamp(pan/.85,-1,1) : 0;
  const shadow=clamp(rear)*Number(enabled);
  // Only delay the far ear. Keep the low end in phase on centred sources.
  return {pan:enabled ? pan*.76 : pan, left:Math.max(0,side)*.00053,
    right:Math.max(0,-side)*.00053, cutoff:18000/(1+2.35*shadow),
    shade:-5.5*Math.abs(side)};
}

// The dry path stays a plain stereo panner until headphones are requested.
// Inserts are created once per positional voice and released on end.
export function spatial(x,side,bus) {
  const split=x.createChannelSplitter(2), sum=x.createChannelMerger(2);
  const nodes=[split,sum], paths=[];
  side.disconnect();
  side.connect(split);
  for(let i=0;i<2;i++){
    const delay=x.createDelay(.002), shelf=x.createBiquadFilter();
    shelf.type='highshelf';shelf.frequency.value=2300;
    split.connect(delay,i);delay.connect(shelf);shelf.connect(sum,0,i);
    paths.push({delay,shelf});nodes.push(delay,shelf);
  }
  sum.connect(bus);
  return {nodes, update(h,t,first){
    for(let i=0;i<2;i++){
      const path=paths[i], sec=i===0?h.left:h.right;
      const set=(a,v)=>first?a.setValueAtTime(v,t):a.setTargetAtTime(v,t,.045);
      set(path.delay.delayTime,sec);
      set(path.shelf.gain,sec>0?h.shade:0);
    }
  }};
}

// Six short horizontal probes and an overhead clearance test. Ignore geometry
// if the camera interpolation temporarily puts the ear inside a wall.
export function shelter(solid,e) {
  const open={ceiling:false,cover:0,left:0,right:0};
  if (!solid?.inside || solid.inside(e.x,e.y,e.z)) return open;
  let left=0,right=0;
  for (const sign of [-1,1]) {
    for(const angle of [-.97,0,.97]){
      const x=sign*e.rx*Math.cos(angle)+e.rz*Math.sin(angle);
      const z=sign*e.rz*Math.cos(angle)-e.rx*Math.sin(angle);
      for(const r of [.85,1.65,2.8,4.6,7.2]){
        if(!solid.inside(e.x+x*r,e.y+.18,e.z+z*r)) continue;
        const k=1/(1+r*.22)/3;
        if(sign<0)left+=k;else right+=k;
        break;
      }
    }
  }
  // Include the domes of Bab Rouah (9.4 and 10 m above the sill).
  const ceiling=[1.6,2.7,4.2,6.4,8,10].some(d=>solid.inside(e.x,e.y+d,e.z));
  return {ceiling,cover:clamp((left+right)*.52+(ceiling ? .36 : 0)),left,right};
}

// A short damped resonance with a downward pitch bend. It shares the event's
// level bus, master mute, room and limiter. No free-running sub oscillator.
export function impact(sound,group,pan,hz,level,life,lag=0) {
  if(!sound.x || sound.off || sound.dark || level<.001) return;
  const x=sound.x,t=x.currentTime+lag, env=x.createGain(), side=x.createStereoPanner();
  side.pan.value=clamp(pan,-.88,.88);
  env.connect(side).connect(sound.mix.buses[group]);
  env.gain.setValueAtTime(0,t);
  env.gain.linearRampToValueAtTime(level,t+.006);
  env.gain.exponentialRampToValueAtTime(.00005,t+life);
  let live=2;
  for(const [ratio,weight] of [[1,1],[2.47,.31]]){
    const src=x.createOscillator(),gain=x.createGain();
    src.frequency.setValueAtTime(hz*ratio*1.14,t);
    src.frequency.exponentialRampToValueAtTime(hz*ratio*.89,t+life*.67);
    gain.gain.value=weight;
    src.connect(gain).connect(env);src.start(t);src.stop(t+life+.005);
    src.onended=()=>{src.disconnect();gain.disconnect();if(!--live){env.disconnect();side.disconnect();}};
  }
}

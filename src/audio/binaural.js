import { clamp } from './space.js';

// Transform once into the default Web Audio listener frame (+X right,
// +Y up, -Z forward). The camera supplies heading and tilt, not head tracking.
export function localVector(e,p) {
  const x=p.x-e.x,y=p.y-e.y,z=p.z-e.z;
  const r=x*e.rx+z*e.rz, back=z*e.rx-x*e.rz;
  const k=1/Math.max(.001,Math.hypot(x,y,z)), angle=e.pitch || 0;
  const c=Math.cos(angle),s=Math.sin(angle);
  if(k===1000) return [0,0,-1];
  return [r*k,(y*c+back*s)*k,(back*c-y*s)*k];
}

// Headphone rendering replaces the panner rather than applying two head
// shadows. Distance, the mix and obstruction are already upstream.
export function binaural(x,input,bus) {
  if(!x.createPanner) return;
  let p;
  try {
    p=x.createPanner();
    p.panningModel='HRTF';
    if(p.panningModel!=='HRTF' || !p.positionX) return;
    p.rolloffFactor=0;
    const gain=x.createGain();
    gain.gain.value=.71;
    input.connect(p).connect(gain).connect(bus);
    return {nodes:[p,gain],move(ear,at,first) {
      const v=localVector(ear,at),t=x.currentTime;
      for(const [i,param] of [p.positionX,p.positionY,p.positionZ].entries()) {
        if(first) param.setValueAtTime(v[i],t);
        else param.setTargetAtTime(v[i],t,.032);
      }
    }};
  } catch { p?.disconnect(); return; }
}

// The existing stereo graph remains the fallback if a device lacks HRTF.
export function locate(sound,v,input,bus,at,first) {
  if(sound.headphones && at && sound.ear) {
    if(!v.hrtf && !v.unsupported) {
      v.hrtf=binaural(sound.x,input,bus);
      if(v.hrtf) input.disconnect(v.side);
      else v.unsupported=true;
      first=true;
    }
    if(v.hrtf) {
      v.hrtf.move(sound.ear,at,first);
      return true;
    }
  }
  if(v.hrtf) {
    input.disconnect(v.hrtf.nodes[0]);
    for(const n of v.hrtf.nodes) n.disconnect();
    v.hrtf=null;
    input.connect(v.side);
  }
  return false;
}

// Taps take the dry source before panning, so the echo arrives from the
// facade itself, independently of the direct sound and of the late tail.
export function reflections(sound,v,hits,bus) {
  const x=sound.x;
  return hits.map(({hit,delay,strength,cutoff})=>{
    const d=x.createDelay(.1), tone=x.createBiquadFilter(), level=x.createGain(), side=x.createStereoPanner();
    d.delayTime.value=delay; tone.frequency.value=cutoff; tone.Q.value=-.5;
    level.gain.value=strength;
    v.level.connect(d).connect(tone).connect(level).connect(side).connect(bus);
    const tap={side,hit,nodes:[d,tone,level,side],move(){
      side.pan.setTargetAtTime(clamp(sound.from(hit).pan,-.9,.9),x.currentTime,.045);
    }};
    side.pan.value=sound.from(hit).pan;
    return tap;
  });
}

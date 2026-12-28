import { blocked, clamp } from './space.js';

// Keep glass and pour at the same table in one service. A whisper can
// come from a different group, above the stools. Never draw through walls.
export function tableEvent(director,P,terrace,kind) {
  const {s,time} = director, whisper = kind==='whisper';
  const choices=[];
  for(const table of terrace.tables) {
    const at = whisper ? {...table,y:table.y+.48} : table;
    const {d,pan} = s.from(at);
    if(d>14 || blocked(P.solid,s.ear,at,d)) continue;
    choices.push({table,at,d,pan});
  }
  if (!choices.length) return;
  choices.sort((a,b)=>a.d-b.d);
  const recent = director.service;
  if (!whisper && recent && time-recent.time<9 && recent.kind!==kind) {
    const same=choices.find(e=>e.table===recent.table);
    if (same) return same;
  }
  const last = whisper ? director.lastWhisper : recent?.table;
  const serving = whisper && recent && time-recent.time<9 ? recent.table : null;
  const nearby = choices.filter(e=>e.d<=choices[0].d+4 && e.table!==serving);
  const pool = nearby.filter(e=>e.table!==last);
  const picked=pool.length ? pool[Math.floor(time*1.618)%Math.min(3,pool.length)] : nearby[0] || choices[0];
  if(whisper) director.lastWhisper=picked.table;
  else director.service={kind,time,table:picked.table};
  return picked;
}

// Two damped, broad modes excited by a wheel crossing the deck. Use the
// existing stereo noise. No oscillators, free-running loops or new samples.
export function deckResponse(sound,gain,pan,offset) {
  if(!sound.x || sound.off || sound.dark || gain<.005) return;
  const x=sound.x;
  const start=x.currentTime+.018;
  for(const [hz,q,lag,life,level,side] of [[93,3,0,.95,.48,-.34],[184,2,.07,.63,.24,.46]]) {
    const src=x.createBufferSource(), tone=x.createBiquadFilter(), env=x.createGain(), out=x.createStereoPanner();
    src.buffer=sound.noise;
    tone.type='bandpass';tone.frequency.value=hz;tone.Q.value=q;
    out.pan.value=clamp(.42*pan+side,-.85,.85);
    const t=start+lag;
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(level*gain,t+.032);
    env.gain.exponentialRampToValueAtTime(.00005,t+life);
    src.connect(tone).connect(env).connect(out).connect(sound.mix.buses.world);
    src.onended=()=>{ for(const node of [src,tone,env,out]) node.disconnect(); };
    src.start(t,(offset+29)*.038+lag,life+.01);
  }
}

// A table gets busy, then falls quiet for a while. The bed stays audible.
// The private clock keeps this independent of sampled gestures and gameplay.
export function terraceActivity(director,terrace) {
  const t=director.time;
  if (director.terraceState?.place!==terrace) {
    director.terraceState={place:terrace,active:true,start:t,end:t+15,seed:Math.floor(t*1009)+1};
  }
  const state=director.terraceState;
  if(t>=state.end) {
    state.active=!state.active;
    state.start=t;
    state.seed=(state.seed*16807)%2147483647;
    const r=state.seed/2147483647;
    state.end=t+(state.active ? 13+16*r : 19+38*r);
    // Expired gestures cannot all fire on the first frame back.
    for(const id of ['voices','glass','tea']) director.scoped.delete(id);
  }
  const blend=clamp((t-state.start)/3);
  const energy=state.active ? blend : 1-blend;
  return {active:state.active, gain:.69+.32*energy+.09*Math.sin(t*.43)+.055*Math.sin(t*.19+2)};
}

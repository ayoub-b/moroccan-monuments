import { impact } from './depth.js';
import { attenuation, between, clamp } from './space.js';

// Both blades catch. The deeper side leads the splash, with a little variation
// and no connection between which blade leads and the shuffle bag.
export function leadBlade(state,roll,random = Math.random) {
  const preferred = random() < .5 - clamp(roll * 10,-.18,.18) ? 0 : 1;
  const side = state.run >= 2 ? 1-state.side : preferred;
  state.run = side === state.side ? state.run + 1 : 1;
  state.side = side;
  return side;
}

export function ferrySounds(director,boat) {
  const s = director.s, m = director.mix, {d,pan} = s.from(boat);
  const states = director.ferries;
  if (d>48) { states.delete(boat); return; }
  let state = states.get(boat);
  if (!state) {
    state = {stroke:boat.stroke,boarding:boat.boarding};
    states.set(boat,state);
  }
  const gain = .33*attenuation(d,9);
  m.library.load('hull');
  if (boat.turning || boat.boarding || boat.remaining < 30) m.library.load('moor');
  if (boat.boarding && !state.boarding) {
    // The stern reaches the pier after the turn. No knock on first sight.
    const at = {x:boat.x-2.16*Math.cos(boat.yaw),y:boat.y,z:boat.z+2.16*Math.sin(boat.yaw)};
    const side = s.from(at).pan;
    impact(s,'world',side,between(78,92),.20*gain,.29);
    m.play('moor',gain*.84,side,{group:'world',at,cutoff:9700});
    state.creak = director.time+between(.33,.68);
    if (d<10) director.settle(1.3);
  }
  state.boarding = boat.boarding;
  m.library.load('row');
  if (state.stroke+1 === boat.stroke && boat.effort>.12) {
    const lead = leadBlade(state,boat.roll || 0);
    const tips = boat.catchStroke === boat.stroke && boat.catchTips;
    const tip = i => tips ? tips[i] : {
      x:boat.x+(i?1:-1)*2.5*Math.sin(boat.yaw),y:boat.y,z:boat.z+(i?1:-1)*2.5*Math.cos(boat.yaw)
    };
    const blade = tip(lead), g = gain*boat.effort;
    if (d<15) {
      const opposite = s.from(tip(1-lead)).pan;
      const lag = between(.029,.086);
      impact(s,'world',opposite,between(92,118),.105*g,.21,lag);
      const out=s.side(opposite,1.5,'world');
      s.burst(between(790,1150),.95,.26*g,.026,.26,'bandpass',440,out,lag);
      const drops = Math.floor(between(1,5)*boat.effort);
      const release = between(.52,.72);
      for(let i=0;i<drops;i++)
        s.burst(between(1800,3900),4,between(.04,.11)*g,.003,.052,'bandpass',1350,out,release+i*.087+between(0,.05));
    }
    m.play('row',g*between(.76,1.08),s.from(blade).pan,{group:'world',at:blade,cutoff:13000/(1+d/23)});
  }
  state.stroke = boat.stroke;
  if (state.creak && director.time >= state.creak) {
    state.creak = 0;
    m.play('hull',gain*.56,pan,{group:'world',at:boat,rate:between(.82,.93)});
  } else if (!boat.boarding && !boat.turning && director.due('hull'+boat.index,4,14)) {
    m.play('hull',gain*.7,pan,{group:'world',at:boat});
  }
}

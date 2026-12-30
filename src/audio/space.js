import { enabled, propagation } from './propagation.js';
import { HERE } from '../core/here.js';
const rabat = HERE.id === 'rabat';
export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const attenuation = (d, radius) => 1 / (1 + (d / Math.max(.1, radius)) ** 2);
// How loud a source is played. The sources are placed with their level (g) and the inverse square of their distance; played as they stand,
// the surroundings came out at -40 to -50 dB, which on a phone is silence. The curve lifts what is faint more than what is near and strong,
// and with it a source fades about as the distance grows, as it does outdoors. Applied once, in Mixer.play and Mixer.bed. Choices between
// sources, and thresholds, go by the level before it.
const LIFT = { world: 1.75, people: 1.6 }, FOLEY = 2.5, PAWS = new Set(['pad','dust','grass']);
export const loudness = (gain, group, kind) => gain <= 0 ? 0 : group === 'interface' ? gain
  : kind === 'purr' ? gain * .9 : group === 'animals' ? Math.min(gain * (PAWS.has(kind) ? 4 : FOLEY), Math.max(gain, .62))
  : LIFT[group] * gain ** .7 * Math.min(1, gain / .004);
// The continuous layers of a place (places.js) and their calls were balanced by ear at the end of the graph, when its output stood at .8 and
// not at 1.6. They keep that balance, a little lower because the other
// voices are louder than they were then: own: true, in place of the curve.
export const OWN = .4;
export const between = (lo, hi) => lo + Math.random() * (hi - lo);
export const point = ([x, y, z]) => ({ x, y, z });

// Keep the horizon stable when looking straight down. Zoom moves the microphone
// only part of the way from the animal to the camera.
export function listener(player, previous) {
  const a = player.camP, b = player.camT || a;
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  const k = player.mode === 'cat' ? .74 : .44;
  return {
    x: a.x + k * (b.x - a.x), y: a.y + k * (b.y - a.y), z: a.z + k * (b.z - a.z),
    pitch: Math.atan2(b.y-a.y,length),
    rx: length > .01 ? (a.z - b.z) / length : previous?.rx ?? 1,
    rz: length > .01 ? (b.x - a.x) / length : previous?.rz ?? 0
  };
}

export function blocked(solid, ear, p, d) {
  if (!solid?.inside || d < 2 || d > 110) return false;
  const steps = clamp(Math.ceil(d / 1.25), 3, 26);
  for (let i = 1; i < steps; i++) {
    const k = i / steps;
    if (solid.inside(ear.x + k * (p.x - ear.x), ear.y + k * (p.y - ear.y),
      ear.z + k * (p.z - ear.z))) return true;
  }
  return false;
}

export function environment(time, hour, night, {x=0,z=0} = {}) {
  // Same displacement field as the instanced plants, sampled near the listener.
  const gust = Math.abs(Math.sin(time*.9+x*.07+z*.05)+.5*Math.sin(time*2.3+x*.3))/1.5;
  const afternoon = Math.exp(-(((hour - 15) / 4) ** 2));
  return { hour, night, gust, wind: (.65 + .35 * afternoon) * gust,
    traffic: (.55 + .45 * clamp((hour - 6) / 2)) * (1 - night * .69),
    birds: (1 - night) * (.5 + .5 * Math.exp(-(((hour - 7) / 2) ** 2))) };
}

// Districts also put their fountains in basins by reference.
export function* sources(basins, ears) {
  yield* basins;
  for (const p of ears || []) if (!basins.includes(p)) yield p;
}

// The district file currently calls both shores "sea". Honour explicit metadata first.
export function family(p) {
  if (p.kind === 'sea' && (p.shore === 'river' || (!p.shore && p.name?.startsWith('river bank')))) return 'water';
  return p.kind ?? 'fountain';
}
export function reach(k,d,r) {
  // The Atlantic falls away inland. The garden has its own channel and fountain.
  const edge = k === 'sea' ? clamp(3-d/r) : 1;
  return attenuation(d,r) * edge;
}

// Ramparts use map northings, opposite to the scene's z axis.
function atRampart(lines, eye) {
  for (const line of lines || []) for (let i=1;i<line.length;i++) {
    const [x,y]=line[i-1], dx=line[i][0]-x, dy=line[i][1]-y;
    const a=eye.x-x, b=-eye.z-y;
    const t=clamp((a*dx+b*dy)/(dx*dx+dy*dy || 1));
    if ((a-t*dx)**2 + (b-t*dy)**2 < 13**2) return true;
  }
  return false;
}

export function zone(player, eye, bridge, walls) {
  if (player.hall?.(eye)) return 'hall';
  if (player.solid?.roomAt?.(eye)) return 'room';
  if (HERE.rooms) return eye.y < 6 && player.solid.covered?.(eye.x, eye.z, eye.y) ? 'pavilion' : eye.y < 7 && player.solid.closed?.(eye.x, eye.z) ? 'court' : 'open';
  if (!rabat) {
    const {x,y,z}=eye;
    const height=y-(player.solid?.land?.heightAt(x,z) ?? 0);
    if (height<8 && atRampart(player.sound?.world?.site?.ramparts,eye)) return 'rampart';
    // Tree trunks and low planting beds can trip both side probes.
    if (player.sound?.director?.gardenDepth>.1 && !walls?.ceiling) return 'open';
    if (height<12 && walls?.left>.17 && walls.right>.17) return 'lane';
    if (height<19 && x>374 && x<580 && z<14 && z>Math.max(-124,(x-488)*.80-124,(398-x)*3-105)) return 'square';
    return 'open';
  }
  if (rabat && eye.x > -34 && eye.x < 38.6 && eye.z > 22.2 && eye.z < 47.6 && eye.y < 0) return 'court';
  if (rabat && Math.abs(eye.x + 44.9) < 12 && Math.abs(eye.z - 202) < 12 && eye.y < 11) return 'pavilion';
  if (eye.y < -15 && bridge?.some(([x,y,z]) => y > eye.y + 2 && Math.hypot(x-eye.x,z-eye.z) < 9)) return 'bridge';
  return 'open';
}

// A recessed pool can spill sound over a low coping. Keep the direct ray
// intact for voices and retain full screening behind a second or tall wall.
export function transmission(solid, ear, p, d) {
  if (!blocked(solid,ear,p,d)) return {level:1, cutoff:17000/(1+d/50)};
  if (p.rimHeight && d < 16 && !blocked(solid,ear,{...p,y:p.y+p.rimHeight},d)) {
    const spill = clamp((16-d)/6);
    return {level:.38+.32*spill, cutoff:880+3400*spill};
  }
  return {level:.38, cutoff:880};
}

export function offerSource(best, previous, sound, solid, p) {
  const {d,pan} = sound.from(p), k = family(p);
  let raw = (p.g ?? .2) * reach(k,d,p.r ?? 5);
  // Above the rooftops only the broad murmur and the low drum strokes carry
  // over the walls. Cross over to the ordinary direct sound on approach.
  const skyline = !rabat && (k==='crowd' || k==='drums')
    ? clamp((sound.ear.y-p.y-24)/24) * clamp((820-d)/320) : 0;
  const distant = skyline * (k==='crowd' ? .019 : .013);
  raw = Math.max(raw,distant);
  const bias = previous.get(k) === p ? 1.10 : 1;
  const target = best.get(k)?.score ?? 0;
  if (raw < .003 || raw*bias <= target) return;
  if (!enabled(sound.world?.acoustics,p,k)) return;
  const path=propagation(sound,p);
  let {level,cutoff,route}=path ?? transmission(solid,sound.ear,p,d);
  if (!path && !p.rimHeight && sound.paths?.screened(sound.ear,p)) {
    route=sound.paths.route(sound.ear,p);
    level=route?.level ?? .38;
    cutoff=route?.cutoff ?? 880;
  }
  if (distant > 0) cutoff = Math.min(cutoff, 17000/(1+(d/90)**2));
  const gain = raw*level;
  // Hysteresis affects selection only, never the audible level.
  if (gain*bias > target) best.set(k,{p,d,pan,gain,cutoff,route,score:gain*bias});
}

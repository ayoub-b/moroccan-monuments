// What happens, said out loud. Every step, wingbeat, landing and turn of the hunt is announced here once, in the frame in which it is seen, with its place and its strength. The sound engine listens; nothing in here makes a sound.
//   import { on } from './core/events.js';  const off = on('cat.step', (e) => ...);  on('hunt.*', ...);  on('*', ...);  off();
// docs/audio/CAT_EVENTS.md says what each one means and what the player sees at that moment. A name that is not in this list is refused while developing, so that the list stays the truth.
export const EVENTS = {
  'cat.step': 'a paw is set down', 'cat.land': 'a paw takes the weight after a jump: first, second, then the hind pair', 'cat.look': 'it looks at where it wants to go', 'cat.sink': 'it sinks before the spring', 'cat.spring': 'the hind legs push off', 'cat.brink': 'it stops at a high edge and looks down', 'cat.claw': 'claws catch in stone or bark', 'cat.drop': 'it lets go of a trunk or pillar', 'cat.meow': 'it calls', 'cat.sit': 'it sits down', 'cat.rise': 'it gets up', 'cat.flinch': 'something startles it',
  'cat.splash': 'a paw goes into water', 'cat.lap': 'the tongue touches the water', 'cat.shake': 'a wet paw is shaken', 'cat.indoors': 'it wants to run in a room, and walks', 'cat.view': 'the eye changes place: behind, ears or eyes',
  'drop.fall': 'a drop leaves a wet paw', 'drop.land': 'a drop lands', 'feather.fall': 'a feather comes loose and starts to float down', 'feather.land': 'it has reached the ground', 'ants.near': 'the ear is next to a line of ants',
  'hunt.see': 'it has its eye on a bird', 'hunt.creep': 'it goes low and slow', 'hunt.freeze': 'it stops dead', 'hunt.alert': 'the birds raise their heads', 'hunt.calm': 'they go back to feeding', 'hunt.close': 'it is nearer than an arm’s length and they have not noticed', 'hunt.charge': 'it breaks into the charge', 'hunt.lost': 'they are gone, or it has turned away',
  'birds.burst': 'a flock leaves the ground', 'birds.wing': 'one pair of wings passes close by', 'birds.settle': 'a flock is down again',
  'stork.wing': 'one beat of the stork', 'stork.land': 'the stork stands', 'stork.leave': 'the stork takes off', 'stork.over': 'the stork passes low overhead',
  'room.enter': 'the ear goes from one room into another, or out of doors', 'door.state': 'a door is moved', 'fountain.state': 'a fountain starts or stops', 'work.state': 'a stall or a workshop opens or closes', 'animal.come': 'an animal is now within earshot', 'animal.go': 'it no longer is', 'animal.pose': 'an animal near the ear begins to do something else', 'horse.step': 'a horse sets down a hoof',
  'walk.begin': 'the guided walk starts', 'walk.calm': 'its quiet part', 'walk.hunt': 'the stalk', 'walk.fright': 'the fright', 'walk.view': 'the look from above', 'walk.return': 'the way back', 'walk.end': 'it ends on the picture it began with, or somebody took over (cut: true)'
};
const ears = new Map(); let clock = 0;
export const past = [];                                                                     // the last forty, for ?events and for tests
export const under = { at: null };                                                          // (p) => 'stone' | 'grass' | 'earth' | 'wood', set by the stage once there is ground
export function on(name, fn) { if (!ears.has(name)) ears.set(name, new Set()); ears.get(name).add(fn); return () => ears.get(name)?.delete(fn); }
export const heard = (name) => ['*', name, name.slice(0, name.indexOf('.')) + '.*'].some((k) => ears.get(k)?.size > 0);                     // is anybody listening? What costs something is only worked out then
export function passing(dt) { clock += dt; }
// name, then where: anything with x, y, z in metres, or null for what has no place of its own; then what else there is to say. k is always the strength, 0 to 1
export function say(name, p, more) {
  if (import.meta.env?.DEV && !EVENTS[name]) throw new Error('events.js does not know ' + name);
  const e = { name, t: clock, k: 1, ...more }; if (p) { e.x = p.x; e.y = p.y; e.z = p.z; }
  past.push(e); if (past.length > 40) past.shift();
  for (const key of [name, name.slice(0, name.indexOf('.')) + '.*', '*']) for (const f of ears.get(key) || []) try { f(e); } catch (x) { console.error(name, x); }     // a fault in the sound must not stop the cat
  return e;
}
// ?events: the last dozen on the screen, newest first, with the distance to the eye
export function board(cam) {
  const o = document.createElement('pre'); o.id = 'events'; o.style.cssText = 'position:fixed;left:8px;top:64px;margin:0;padding:8px 10px;font:11px/1.45 ui-monospace,monospace;color:#f7f3ea;background:#0b1512b0;border-radius:6px;pointer-events:none;white-space:pre;z-index:9;max-width:92vw;overflow:hidden'; document.body.append(o);
  const L = []; on('*', (e) => { L.unshift(e); if (L.length > 12) L.pop(); o.textContent = L.map((e) => `${e.t.toFixed(2).padStart(7)}  ${e.name.padEnd(13)} ${e.k.toFixed(2)}  ${e.x === undefined ? '   –   ' : Math.hypot(e.x - cam.position.x, e.y - cam.position.y, e.z - cam.position.z).toFixed(1).padStart(5) + ' m'}  ${Object.entries(e).filter(([k]) => !/^(name|t|k|x|y|z)$/.test(k)).map(([k, v]) => `${k} ${typeof v === 'number' ? +v.toFixed(2) : v}`).join('  ')}`).join('\n'); });
}

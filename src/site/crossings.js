// One clock for the geometry, the sound positions and the contacts with water.
const clamp = (x) => Math.max(0,Math.min(1,x));
const tau = Math.PI*2;
export function ease(u) {
  const k = .06;
  return u < k ? u*u/(2*k*(1-k)) : u > 1-k ? 1-(1-u)**2/(2*k*(1-k)) : (u-k/2)/(1-k);
}
export function service(t, length, cruise, dwell) {
  const run = length/cruise + (dwell === 24 ? 8 : 0);
  const departure = Math.floor(t/(run+dwell));
  const sinceStart = t-departure*(run+dwell);
  const direction = departure%2 ? -1 : 1;
  const u = clamp(sinceStart/run);
  const speed = length/run/.94*clamp(Math.min(u,1-u)/.06);
  return { departure, sinceStart, direction, speed, progress: direction > 0 ? ease(u) : 1-ease(u),
    remaining:run+dwell-sinceStart, turn: clamp((sinceStart-run)/6) };
}
export function ferry(route,time,index) {
  const {a,b,l,p} = route;
  const {progress,turn,direction,speed,remaining} = service(time+p,l,.85,14);
  // Smooth variations in the rower's tempo without changing the timetable.
  // The derivative stays positive, so no catch is repeated or reversed.
  const t = time+p;
  const phase = t*.52 + .17*Math.sin(.41*t+index) + .068*Math.sin(.88*t);
  const stroke = Math.floor(phase);
  const cycle = (phase-stroke)*tau;
  const effort = clamp(speed/.72)*(.94+.06*Math.sin(t*.73+index));
  // A small surge over the power stroke. Zero displacement when moored.
  const k = progress - .034*direction*Math.sin(cycle)*effort/l;
  const heading = Math.atan2(-(b[1]-a[1])*direction,(b[0]-a[0])*direction);
  const yaw = heading + Math.PI*turn*turn*(3-2*turn);
  return {index, x:a[0]+(b[0]-a[0])*k, y:-31.94, z:a[1]+(b[1]-a[1])*k,
    yaw, stroke, remaining, boarding:turn===1 && remaining>.85, turning:turn>0 && turn<1, moving:speed>.001, speed, effort, cycle,
    sweep:.52*Math.cos(cycle)*effort,
    // the hull rides the water; everyone aboard rides the hull. He leans forward to put the blades in and back to pull
    bob:.022*Math.sin(time*1.25+index*2)+.010*Math.sin(cycle)*effort, roll:.018*Math.sin(time*.9+index),
    lean:.05+(.07+.25*Math.cos(cycle))*effort, dip:.07+(.22+.16*Math.sin(cycle))*effort};
}

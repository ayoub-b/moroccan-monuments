export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const attenuation = (d, radius) => 1 / (1 + (d / Math.max(.1, radius)) ** 2);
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

export function environment(time, hour, night) {
  const gust = .5 + .5 * Math.sin(time * .37) * Math.sin(time * .113 + 1);
  const afternoon = Math.exp(-(((hour - 15) / 4) ** 2));
  return { hour, night, gust, wind: (.65 + .35 * afternoon) * gust,
    traffic: (.55 + .45 * clamp((hour - 6) / 2)) * (1 - night * .69),
    birds: (1 - night) * (.5 + .5 * Math.exp(-(((hour - 7) / 2) ** 2))) };
}

// Districts also put their fountains in basins by reference.
export function* sources(basins, ears = []) {
  yield* basins;
  for (const p of ears) if (p.kind !== 'fountain' || !basins.includes(p)) yield p;
}

export function zone(player, eye, bridge) {
  if (player.hall?.(eye)) return 'hall';
  if (eye.x > -34 && eye.x < 38.6 && eye.z > 22.2 && eye.z < 47.6 && eye.y < 0) return 'court';
  if (Math.abs(eye.x + 44.9) < 12 && Math.abs(eye.z - 202) < 12 && eye.y < 11) return 'pavilion';
  if (eye.y < -15 && bridge?.some(([x,y,z]) => y > eye.y + 2 && Math.hypot(x-eye.x,z-eye.z) < 9)) return 'bridge';
  return 'open';
}

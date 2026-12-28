// What the cat has under its paws, for the sound of its steps: 'wood', 'stone', 'grass' or 'earth'. A place may answer for its own ground with g.ground(x, z)
const PROMENADE = -29;
export function underfoot(w, p) {
  const { solid: S, land, player: P } = w, { x, z } = p;
  if (P.ferry || land.places?.wood?.(p) || land.timber?.(p)) return 'wood';
  if (p.y > S.base(x, z) + .07) return 'stone';   // on a wall, a step, a boulder, a car
  const h = w.places?.here; if (h?.in(x, z)) return h.g.ground?.(x, z) ?? 'stone';
  if (land.green(x, z) > .25) return 'grass';
  if ((x > -70.2 && x < 76 && z > -7.6 && z < 222) || Math.abs(p.y - PROMENADE) < .06 || land.bare?.(x, z)) return 'stone';
  return 'earth';
}

import { edge } from '../core/firm.js';

// Use the mapped parks including their paths. A patch of roadside grass is
// not a garden. The source polygons use northings, opposite to scene Z.
export function gardenDepth(parks,ear,ground) {
  const height = Math.min(1, (5 - (ear.y-ground))/2);
  if (height<=0) return 0;
  let depth=0;
  for (const ring of parks) depth=Math.max(depth,-edge(ring,ear.x,-ear.z)[0]);
  const t=Math.min(1,depth/14);
  return height*t*t*(3-2*t);
}

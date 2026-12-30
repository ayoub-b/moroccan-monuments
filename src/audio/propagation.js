// Approximate the six transmission bands with the voice's gain and low-pass.
// Preserve the low end through foliage and the much steeper loss in masonry.
function direct(ray) {
  const [bass,low,mid,presence,high,air]=ray.loss;
  const loss=(bass+low+mid+presence)/4;
  const tilt=Math.max(0,(high+air-bass-low)/2);
  const cutoff=17000/(1+ray.distance/50+tilt*.38+loss*.12);
  return {level:10**(-loss/20),cutoff:ray.clear ? cutoff : Math.min(cutoff,950)};
}

// One arrival per voice. The room graph supplies the bearing at the ear.
// Fold weak transmission into the stronger arrival in power, avoiding a
// delayed duplicate of the same sample (and comb filtering in mono).
export function propagation(sound, source) {
  const A=sound.world?.acoustics, ear=sound.ear;
  if (!A || !ear) return;
  const ray=A.between(ear,source), straight=direct(ray);
  if (ray.clear) return straight;
  if (source.rimHeight && ray.distance<16) {
    const top=A.between(ear,{...source,y:source.y+source.rimHeight});
    if (top.clear) {
      const spill=Math.min(1,(16-ray.distance)/6);
      return {level:direct(top).level*(.38+.32*spill),cutoff:880+3400*spill};
    }
  }
  // The broad city is also audible over a courtyard wall. Never use this
  // path for individual engines, or to bring the street under a roof.
  if (source.beyond && A.room(ear)?.ceiling == null) return {level:.38,cutoff:1100};
  const way=A.route(ear,source);
  let route;
  if (way?.doors.length) {
    const turns=way.doors.length, extra=Math.max(0,way.length-ray.distance);
    const level=.72**turns*Math.sqrt(way.open)/(1+.12*extra);
    const cutoff=580+6100*way.open/(1+.85*turns+.36*extra);
    route={via:way.points[1],length:way.length,turns,level,cutoff,delay:Math.min(.099,extra/343)};
  } else if (way && !ray.doors.length && way.rooms[0]==='outside') {
    // In an unpartitioned lane the local graph can still bend around a
    // house corner. Never take it as a shortcut between disconnected rooms.
    route=sound.paths?.route(ear,source);
  }
  if (!route || route.level<=straight.level) return straight;
  return {level:Math.min(1,Math.hypot(route.level,straight.level)),cutoff:route.cutoff,route};
}

// The acoustic objects are rebuilt as districts load. Match only audible
// candidates, in plan: jet heights differ and a press sits .82 m ahead of
// its cart. Do not silence unmapped rivers or other ambient water.
export function enabled(A,p,kind) {
  if (!A) return true;
  if (kind==='fountain' || kind==='water') {
    return A.fountains.find(f=>Math.hypot(f.x-p.x,f.z-p.z)<.05)?.running ?? true;
  }
  if (kind!=='juice' && kind!=='grill' && kind!=='sellers') return true;
  const trade=kind==='sellers' ? 'water seller' : kind;
  return A.works.find(f=>f.kind===trade && Math.hypot(f.x-p.x,f.z-p.z)<(kind==='juice' ? .85 : .05))?.active ?? true;
}

export function solidOf(data) {
  function inside(x,y,z) {
    for(const o of data.boxes) {
      if(x<=o.x0 || x>=o.x1 || z<=o.z0 || z>=o.z1 || y<=o.y0 || y>=o.y) continue;
      if(!o.ring) return true;
      let hit=false;
      for(let i=0,j=o.ring.length-1;i<o.ring.length;j=i++) {
        const [u,v]=o.ring[i],[a,b]=o.ring[j];
        if((v>z)!==(b>z) && x<(a-u)*(z-v)/(b-v)+u) hit=!hit;
      }
      if(hit) return true;
    }
    return false;
  }
  return {cell:4,inside,near:()=>data.boxes};
}
export function gate(u,d,y=5.35) {
  const k=1/Math.sqrt(37);
  return {x:-1768.5+k*(6*d-u),z:581.6+k*(d+6*u),y};
}

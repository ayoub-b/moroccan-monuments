// Local, horizontal visibility graph of the game's collision prisms. Heights
// are checked along each ray. No change to navigation or building data.
const speed=343;
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y);
const cross=(x,z,u,v)=>x*v-z*u;
const dot=(e,p)=> (p.x-e.x)*e.nx+(p.z-e.z)*e.nz;

export function clear(edges,a,b) {
  const x=b.x-a.x,z=b.z-a.z;
  for(const e of edges) {
    const den=cross(x,z,e.dx,e.dz);
    if(Math.abs(den)<1e-8) continue;
    const ax=e.x-a.x,az=e.z-a.z;
    const t=cross(ax,az,e.dx,e.dz)/den;
    if(t<=.00001 || t>=.99999) continue;
    const y=a.y+(b.y-a.y)*t;
    if(y<=e.bottom || y>=e.top) continue;
    const u=cross(ax,az,x,z)/den;
    if(u>=0 && u<=1) return false;
  }
  return true;
}

export function faces(solid,ear,radius=18) {
  const edges=[], seen=new Set(), cell=solid?.cell;
  if (!solid?.near || !(cell>0)) return edges;
  const n=Math.ceil(radius/cell);
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++) {
    for(const o of solid.near(ear.x+i*cell,ear.z+j*cell)) {
      if(seen.has(o)) continue;
      seen.add(o);
      const {x0,x1,z0,z1,y0,y}=o;
      if(o.r || o.rail || y-y0<.8 || y<ear.y-2 || y0>ear.y+4 ||
        x0>ear.x+radius || x1<ear.x-radius || z0>ear.z+radius || z1<ear.z-radius) continue;
      const ring=o.ring || [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
      for(let k=0;k<ring.length;k++) {
        const [x,z]=ring[k], [u,v]=ring[(k+1)%ring.length], dx=u-x,dz=v-z;
        const length=Math.hypot(dx,dz);
        if(length<.001) continue;
        edges.push({x,z,dx,dz,length,nx:-dz/length,nz:dx/length,bottom:y0,top:y});
      }
    }
  }
  return edges;
}

// First-order image sources. Only keep specular hits on the actual finite
// face and check that both legs are visible. Delay is relative to the dry path.
export function images(edges,ear,source,count=3) {
  const direct=range(ear,source), hits=[];
  for(const e of edges) {
    if(e.length<1.1) continue;
    const l=dot(e,ear), r=dot(e,source);
    if(l*r<=0 || Math.abs(l)<.36 || Math.abs(l)>16) continue;
    const t=l/(l+r);
    const x=ear.x+(source.x-2*r*e.nx-ear.x)*t;
    const z=ear.z+(source.z-2*r*e.nz-ear.z)*t;
    const y=ear.y+(source.y-ear.y)*t;
    const along=((x-e.x)*e.dx+(z-e.z)*e.dz)/e.length;
    if(along<.04 || along>e.length-.04 || y<e.bottom || y>e.top) continue;
    const hit={x,y,z}, length=range(ear,hit)+range(source,hit);
    const delay=(length-direct)/speed;
    if(delay<.002 || delay>.094 || !clear(edges,ear,hit) || !clear(edges,hit,source)) continue;
    const strength=.54*Math.min(1,e.length/3)*(direct+4)/(length+4);
    hits.push({hit,delay,strength,cutoff:11500/(1+length*.075)});
  }
  hits.sort((a,b)=>b.strength-a.strength);
  const out=[];
  for(const h of hits) {
    if(out.some(q=>range(q.hit,h.hit)<.65)) continue;
    out.push(h);
    if(out.length>=count) break;
  }
  return out;
}

// One point just outside each convex corner. Try the four diagonals of
// the local wall frame to handle both windings, thick piers and joined walls.
function corners(edges,ear,solid) {
  const candidates=[], seen=new Set();
  for(const e of edges) {
    if(e.bottom>=ear.y || e.top<=ear.y || e.length<.28) continue;
    const d=Math.hypot(e.x-ear.x,e.z-ear.z);
    if(d>17) continue;
    const id=Math.round(e.x*10)+','+Math.round(e.z*10);
    if(seen.has(id)) continue;
    seen.add(id); candidates.push({e,d});
  }
  candidates.sort((a,b)=>a.d-b.d);
  const out=[];
  for(const {e} of candidates.slice(0,44)) {
    const {nx,nz}=e;
    for(const side of [1,-1]) {
      // Extend the edge backwards past its vertex, then clear the wall.
      const p={x:e.x+.19*(side*nx-nz),y:ear.y,z:e.z+.19*(side*nz+nx)};
      if(solid.inside(p.x,p.y,p.z,.06) || out.some(q=>range(q,p)<.32)) continue;
      out.push(p);
      if(out.length===36) return out;
    }
  }
  return out;
}

export class ScenePaths {
  constructor(low=false) { this.low=low; this.edges=[]; }
  refresh(solid,ear,district,time) {
    if(this.origin && this.solid===solid && this.district===district &&
        range(this.origin,ear)<1.8 && Math.abs(ear.y-this.origin.y)<.45 && time<this.expires) return;
    this.origin={...ear}; this.solid=solid; this.district=district; this.expires=time+1.5;
    this.reach=district?.s?.id==="rouah" ? 30 : 15;
    this.edges=faces(solid,ear,this.reach+3);
    this.graph=null;
  }
  reflect(ear,source) {
    if(!this.edges.length || range(ear,source)>16) return [];
    return images(this.edges,ear,source,this.low?2:3);
  }
  screened(ear,source) {
    return this.edges.length>0 && Math.abs(ear.y-source.y)<=3.5 &&
      range(ear,source)<=this.reach && !clear(this.edges,ear,source);
  }
  route(ear,source) {
    if(!this.screened(ear,source) || !this.solid?.inside) return;
    const straight=range(ear,source);
    if(!this.graph) {
      this.graph=corners(this.edges,this.origin,this.solid).map(p=>({p,links:new Map()}));
    }
    const graph=this.graph, costs=[], first=[], turns=[];
    for(const v of graph) {
      const d=range(ear,v.p);
      costs.push(d>.15 && clear(this.edges,ear,v.p) ? d : Infinity);
      first.push(v.p);turns.push(1);
    }
    let best=straight+13, path;
    for(let k=0;k<graph.length;k++) {
      let i=-1;
      for(let j=0;j<graph.length;j++) if(costs[j]>=0 && costs[j]<best && (i<0||costs[j]<costs[i])) i=j;
      if(i<0) break;
      const {p,links}=graph[i], cost=costs[i];
      costs[i]=-1;
      const length=cost+range(p,source);
      if(length>=best) continue;
      if(clear(this.edges,p,source)) {
        best=length;
        path={via:first[i],length,turns:turns[i]};
        continue;
      }
      if(turns[i]>=4) continue;
      for(let j=0;j<graph.length;j++) {
        const q=graph[j].p, next=cost+range(p,q);
        if(next>=costs[j] || next+range(q,source)>=best) continue;
        if(!links.has(j)) links.set(j,clear(this.edges,p,q));
        if(!links.get(j)) continue;
        costs[j]=next;first[j]=first[i];turns[j]=turns[i]+1;
      }
    }
    if(!path) return;
    const extra=path.length-straight;
    return {...path,delay:extra/speed,level:.79*Math.pow(.84,path.turns-1)/(1+.095*extra),
      cutoff:700+5500/(1+.43*extra+.55*path.turns)};
  }
}

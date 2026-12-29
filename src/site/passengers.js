// Short wooden extensions from the modelled pontoons, not surveyed geometry.
// End the gangway clear of the turning circle of the ferry.
export const docks = [
  [[-221.7,-629.3],[-265.5,-551.5]],
  [[91.5,-290.7],[144,-374.2]]
];
export function landing(a,b) {
  const d = Math.hypot(a[0]-b[0],a[1]-b[1]);
  const dx = (b[0]-a[0])/d, dz = (b[1]-a[1])/d;
  return {x:a[0]+3.04*dx,z:a[1]+3.04*dz,y:-31.45,dx,dz,length:d-2.7};
}

export function ridingPoint(b, end) {
  return { x:b.x+end*Math.cos(b.yaw), z:b.z-end*Math.sin(b.yaw), y:b.y+(b.bob||0)+(end > 0 ? .555 : .472) };
}

function dockFor(boat) {
  return boat.landings.find(d=>Math.hypot(boat.x-d.x,boat.z-d.z)<3.15);
}

// Use the existing jump action to enter or leave. Between landings the cat
// stays seated on the stern, clear of the passengers and the working oars.
export function ride(P, dt, me) {
  if (P.rides) return P.rides(P, dt, me);   // another city, another vehicle
  const boats = P.solid.land?.places?.ferries;
  if (!boats) return false;
  const c = P.c, i = P.input;
  if (P.ferry && Math.hypot(c.p.x-P.ferry.x,c.p.z-P.ferry.z)>6) P.ferry=null;
  P.boardAction = 0;
  const jump = me && (i.hit.has('Space') || i.leap);
  if (!P.ferry) {
    c.onboard=null;
    if (!me || !c.ground || c.leap || c.hold || c.p.y > -31) return false;
    for (const b of boats) {
      const d = dockFor(b);
      if (!d || !b.boarding) continue;
      if (Math.hypot(d.x-c.p.x,d.z-c.p.z)>1.65) continue;
      P.boardAction = 6;
      if (!jump) return false;
      P.ferry=b;
      c.onboard = {t:0,from:c.p.clone()};
      P.sound?.pat();
      break;
    }
  }
  const boat = P.ferry;
  if (!boat) return false;
  if (jump) { i.took('Space'); i.leap=false; }
  const d = dockFor(boat);
  P.boardAction = me && d && boat.boarding && !c.onboard ? 7 : 0;
  if (jump && P.boardAction) {
    P.boardAction = 0;
    c.onboard={t:0,from:c.p.clone(),to:{x:d.x+d.dx*.45,y:d.y,z:d.z+d.dz*.45}};
    P.sound?.pat();
  }
  const target = ridingPoint(boat,-2.16);
  const hop = c.onboard;
  const end = hop?.to || target;
  const u = hop ? Math.min(1,(hop.t+=dt)/.64) : 1;
  if (hop) {
    c.p.copy(hop.from).lerp(end,u);
    c.p.y += 3.2*u*(1-u);
    if (u===1) {
      P.sound?.deck?.();
      if (hop.to) P.ferry=null;
      c.onboard=null;
      c.still=0;
    }
  } else c.p.copy(target);
  c.yaw = Math.atan2(-Math.cos(boat.yaw),Math.sin(boat.yaw));
  c.v=c.vy=c.wade=c.wish=c.air=0;
  c.ground=u===1;
  c.still+=dt;
  c.sips=null;
  if (me && i.took('KeyC')) { c.meow=P.sound?.meow() ?? .8; }
  c.meow=Math.max(0,c.meow-dt);
  Object.assign(c.pose,{speed:0,turn:0,air:u<1?1:0,aloft:u<1,sink:0,gauge:0,sit:c.still>1.3?1:0,meow:c.meow>0?1:0,wade:0,drink:0,climb:0,quiet:false,rise:u<1?1:0});
  P.cat.group.position.copy(c.p);
  P.cat.group.rotation.set(0,c.yaw,0);
  P.cat.update(dt,c.pose);
  return true;
}

export function followPerch(P) {
  const s=P.s, b=s.ferry;
  if (!b) return;
  const q = ridingPoint(b,2.14);
  if (s.state==='land' && s.path?.ferry===b) {
    const L=s.path;
    L.b.x+=q.x-L.p.x; L.b.z+=q.z-L.p.z;
    L.p.set(q.x,q.y,q.z);
  } else if (s.state==='stand' && Math.hypot(s.base.x-q.x,s.base.z-q.z)<1) {
    s.base.set(q.x,q.y+P.stork.footOffset,q.z);
  } else s.ferry=null;
}

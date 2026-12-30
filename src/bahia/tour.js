import * as THREE from 'three'; import { Stroll } from '../stroll.js'; import { say } from '../core/events.js';
// The guided walk through the Bahia: a minute from the marble into the rooms and out to the garden. The cat is steered as by a player (stroll.js), so it walks in the rooms and runs outside by its own rules; only the eye is led.
const { PI, atan2 } = Math, PLAN = { home: { p: [-8.5, 8.6], yaw: -.75, eye: [-7.0, .34, 10.6], at: [-8.6, .5, 8.2], f: 48 }, ants: { of: [-8.0, 10.2, .4], a: .6, L: 1 }, birds: [9.5, 5.6], sky: [[34, 20, 30], [16, 13, 14], [2, 10.5, -2], [-10, 9.6, -20], [-12, 9.5, -34], [-14, 10, -46], [-4, 12, -54], [10, 13, -44], [6, 11, -28], [-6, 9, -24]], rest: [-11.5, -30] };
export class Rooms extends Stroll {
  constructor(w) { super(w); this.plan = PLAN; }
  // along the points at a walk, or at a run where it is allowed
  *path(L, o = {}) { for (const [x, z] of L) yield* this.go(x, z, { m: .85, near: .3, turn: 3, time: 8, ...o }); }
  *tale() {
    const { P } = this, c = P.c, h = PLAN.home; yield; say('walk.calm', c.p); this.look(this.still(h.eye, h.at, h.f, [0, 0, -.03]), 0); yield* this.wait(3.4); this.gaze(-.5, -.3); yield* this.wait(1.6); this.gaze(0, 0, false);
    // into the western hall, out of the sun and into it again on the tiles
    this.place(-22.6, .4, PI / 2); this.look(this.still([-31.2, .62, -2.7], [-26.2, 1.0, .5], 62, [.05, .02, .03]), 0); yield* this.path([[-26.4, .3], [-29.2, .1]]); this.gaze(1.0, .2); this.look(this.still([-28.6, .30, 2.9], [-28.7, 3.6, -1.2], 74, [0, .02, -.04]), 0); yield* this.wait(4.6); this.gaze(0, 0, false);
    // the council chamber, beside it
    this.place(-75.4, 8.4, atan2(-12, 3)); this.look(this.beside(-.9, 1.5, .40, 60, .45, .9), 0); yield* this.path([[-68, 7.0], [-63.5, 5.4]]); this.look(this.still([-61.2, 1.5, 9.2], [-72, 2.5, 3.6], 66, [-.10, .02, 0]), 0); yield* this.wait(3.6);
    // through its eyes, in the dark passage, to the light at its end
    this.place(-39.4, 9.8, -PI / 2); P.sight = 1; P.camYaw = c.yaw; P.fp = 1; const own = this.own(); own.own = true; this.look(own, 0); yield* this.path([[-33, 9.8], [-25.4, 9.8], [-22.8, 8.6]], { m: 1 }); P.sight = 0; P.fp = P.ew = 0;
    // the garden: here it runs, and the stork passes over
    this.place(-11.5, -25.4, 0); this.bird(9.5); this.look(this.still([-9.6, .55, -30.6], [-11.9, .9, -25], 58), 0); yield* this.go(-11.5, -31.4, { run: true, time: 4 }); this.look(this.beside(2.6, 2.1, .55, 60, .35, .3), .9); yield* this.path([[-14.4, -33.6], [-15.2, -36]]); yield* this.face(-PI / 2 - .3); c.still = 7; this.look(this.still([-17.4, .95, -40.6], [-12.4, 1.3, -36.4], 58, [.05, .02, .04]), 1.6); yield* this.wait(5);
    say('walk.view', c.p); this.place(h.p[0] - 5, h.p[1] - 2.4, -2); this.look(this.still(h.eye, h.at, h.f), 0); say('walk.return', c.p); yield* this.go(h.p[0], h.p[1], { m: .6, near: .08, time: 7 }); yield* this.face(h.yaw); c.still = 7; yield* this.wait(3.2);
  }
}
void THREE;

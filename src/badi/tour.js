import { Stroll } from '../stroll.js'; import { say } from '../core/events.js'; import { Rooms } from '../bahia/tour.js';
// The guided walk through El Badi: from the pool in the morning light down under the ruins and up again into the orange trees. As in the Bahia the cat is steered as by a player; only the eye is led.
const { PI, atan2 } = Math, PLAN = { home: { p: [44, -13.6], yaw: 1.35, eye: [45.7, .36, -15.5], at: [43.6, .5, -13.3], f: 48 }, ants: { of: [43.2, -15.2, .4], a: .6, L: 1 }, birds: [30, -13.8], sky: [[66, 24, -52], [48, 17, -34], [30, 13, -20], [8, 11.5, -10], [-16, 11, -4], [-36, 12, 4], [-50, 15, 18], [-30, 15, 30], [0, 13, 24], [20, 12, 16]], rest: [-20, 0] };
export class Ruin extends Rooms {
  constructor(w) { super(w); this.plan = PLAN; }
  *tale() {
    const { P } = this, c = P.c, h = PLAN.home; yield; say('walk.calm', c.p); this.look(this.still(h.eye, h.at, h.f, [0, 0, -.03]), 0); yield* this.wait(3.4); this.gaze(-.5, -.3); yield* this.wait(1.6); this.gaze(0, 0, false);
    // before the pavilion of the fifty columns
    this.place(-46.8, 2.4, PI / 2); this.look(this.still([-62.4, .8, -3.6], [-52, 2.2, 1.4], 62, [.05, .02, .03]), 0); yield* this.path([[-52.6, .8], [-57.4, .2]]); this.gaze(.8, .3); this.look(this.still([-56, .34, 4.4], [-60.5, 5.6, -2.8], 74, [0, .02, -.04]), 0); yield* this.wait(4.4); this.gaze(0, 0, false);
    // down the steps, through its eyes
    this.place(30.6, 58.35, PI / 2); this.look(this.beside(-.3, 1.7, .70, 60, .5, .6), 0); yield* this.path([[28.4, 58.35]]); P.sight = 1; P.camYaw = c.yaw; P.fp = 1; const own = this.own(); own.own = true; this.look(own, 0); yield* this.path([[23.4, 58.35], [21.2, 58.6], [21.2, 61.2], [25.0, 61.2]], { m: 1, time: 14 }); P.sight = 0; P.fp = P.ew = 0;
    // the vault with the daylight falling in
    this.place(26.4, 66.0, atan2(-3, -5), -4.8); this.look(this.still([32.2, -3.45, 66.3], [27, -3.6, 71.4], 68, [-.10, .02, .04]), 0); yield* this.path([[27.0, 69.4], [27.2, 71.0]]); yield* this.wait(3.4);
    // out into the sunken garden: here it runs, and the stork passes over
    this.place(34, 52.6, 0, -2.6); this.bird(9.5); this.look(this.still([31.6, -1.9, 43.4], [34, -1.7, 50], 58), 0); yield* this.go(33.4, 45.4, { run: true, time: 5 }); this.look(this.beside(2.6, 2.1, .55, 60, .35, .3), .9); yield* this.path([[30.2, 42.6], [27.6, 40.8]]); c.still = 7; yield* this.wait(4);
    say('walk.view', c.p); this.place(h.p[0] + 5, h.p[1] - 1.6, 1.8); this.look(this.still(h.eye, h.at, h.f), 0); say('walk.return', c.p); yield* this.go(h.p[0], h.p[1], { m: .6, near: .08, time: 7 }); yield* this.face(h.yaw); c.still = 7; yield* this.wait(3.2);
  }
}
void Stroll;

import * as THREE from 'three';
import { Earcut } from 'three/src/extras/Earcut.js';
import { Mesher } from './geo.js';

// Only for the two towers' carved faces. Their outlines give us the size of the
// large buffers before the first vertex is written. Columns and trims can grow
// beyond that estimate. Keep the smaller procedural models on the plain Mesher.
class Stream {
  constructor(Type, size) {
    this.data = new Type(size);
    this.length = 0;
  }
  push(a, b, c, d, e, f) {
    const i = this.length;
    this.length += arguments.length;
    if (this.length > this.data.length) {
      const larger = new this.data.constructor(Math.max(this.length, Math.ceil(this.data.length * 1.25)));
      larger.set(this.data);
      this.data = larger;
    }
    const v = this.data;
    v[i] = a; v[i + 1] = b;
    if (arguments.length >= 3) v[i + 2] = c;
    if (arguments.length === 6) { v[i + 3] = d; v[i + 4] = e; v[i + 5] = f; }
  }
  view() { return this.data.subarray(0, this.length); }
}

export class Carving extends Mesher {
  constructor(...faces) {
    super();
    let vertices = 0, indices = 0;
    for (const face of faces) {
      for (const level of face.caps) for (const poly of level) {
        let n = 0;
        for (const ring of poly) n += ring.length / 2;
        vertices += n;
        indices += 3 * (n + 2 * poly.length - 4);
      }
      for (const level of face.rims) for (const poly of level) for (const ring of poly) {
        vertices += 2 * ring.length;
        indices += 3 * ring.length;
      }
    }
    this.p = new Stream(Float32Array, vertices * 3);
    this.n = new Stream(Float32Array, vertices * 3);
    this.t = new Stream(Float32Array, vertices * 2);
    this.a = new Stream(Float32Array, vertices * 2);
    this.i = new Stream(Uint32Array, indices);
  }

  // Same winding, duplicate endpoint handling and Earcut as ShapeUtils, without
  // allocating Vector2 objects or slicing every triangle out and back in.
  poly(rings, z, ao = 1) {
    const base = this.p.length / 3, xy = [], holes = [];
    for (let k = 0; k < rings.length; k++) {
      const ring = rings[k], n = ring.length;
      if (k) holes.push(xy.length / 2);
      let area = 0;
      for (let i = 0, j = n - 2; i < n; j = i, i += 2) area += ring[j] * ring[i + 1] - ring[i] * ring[j + 1];
      const reverse = (area < 0) !== (k > 0);
      for (let i = 0; i < n; i += 2) {
        const j = reverse ? n - 2 - i : i, x = ring[j], y = ring[j + 1];
        this.v(x, y, z, 0, 0, 1, x, y, typeof ao === 'function' ? ao(x, y) : ao);
        xy.push(x, y);
      }
      if (n > 4 && ring[0] === ring[n - 2] && ring[1] === ring[n - 1]) xy.length -= 2;
    }
    const tri = Earcut.triangulate(xy, holes);
    for (let i = 0; i < tri.length; i += 3) this.i.push(base + tri[i], base + tri[i + 1], base + tri[i + 2]);
  }

  // Keep edge normals in one scratch buffer. All four vertices of a cut used to
  // spread short-lived JS arrays, with two more allocations per smoothed corner.
  rim(ring, z0, z1, hole = true, ao0 = 1, ao1 = 1) {
    const n = ring.length;
    if (!this.edges || this.edges.length < n) this.edges = new Float64Array(n);
    const edges = this.edges;
    let area = 0;
    for (let i = 0; i < n; i += 2) {
      const j = (i + 2) % n;
      area += ring[i] * ring[j + 1] - ring[j] * ring[i + 1];
    }
    const dir = (area > 0) === hole ? 1 : -1;
    for (let i = 0; i < n; i += 2) {
      const j = (i + 2) % n, dx = ring[j] - ring[i], dy = ring[j + 1] - ring[i + 1];
      const len = Math.hypot(dx, dy) || 1;
      edges[i] = -dy / len * dir;
      edges[i + 1] = dx / len * dir;
    }
    for (let i = 0; i < n; i += 2) {
      const prev = i ? i - 2 : n - 2, j = (i + 2) % n;
      const x = edges[i], y = edges[i + 1];
      let ax = x, ay = y, bx = x, by = y;
      if (edges[prev] * x + edges[prev + 1] * y > .75) { ax += edges[prev]; ay += edges[prev + 1]; }
      if (edges[j] * x + edges[j + 1] * y > .75) { bx += edges[j]; by += edges[j + 1]; }
      const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      ax /= la; ay /= la; bx /= lb; by /= lb;
      const x0 = ring[i], y0 = ring[i + 1], x1 = ring[j], y1 = ring[j + 1];
      const vertical = Math.abs(y) <= .7, du = vertical ? z1 - z0 : 0, dv = vertical ? 0 : z1 - z0;
      const a = this.v(x0, y0, z0, ax, ay, 0, x0, y0, ao0);
      const b = this.v(x1, y1, z0, bx, by, 0, x1, y1, ao0);
      const c = this.v(x1, y1, z1, bx, by, 0, x1 + du, y1 + dv, ao1);
      const d = this.v(x0, y0, z1, ax, ay, 0, x0 + du, y0 + dv, ao1);
      if (dir > 0) this.i.push(a, b, c, a, c, d);
      else this.i.push(a, c, b, a, d, c);
    }
  }

  geometry() {
    if (this.g) return this.g;
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p.view(), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.n.view(), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(this.t.view(), 2));
    g.setAttribute('aSurf', new THREE.BufferAttribute(this.a.view(), 2));
    const indices = this.i.view();
    g.setIndex(new THREE.BufferAttribute(this.p.length / 3 > 65535 ? indices : new Uint16Array(indices), 1));
    g.computeBoundingSphere();
    this.p = this.n = this.t = this.a = this.i = Object.freeze([]);
    return g;
  }
}

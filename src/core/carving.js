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
    this.count = 0;
    this.allocate(vertices);
    this.i = new Stream(Uint32Array, indices);
  }

  allocate(size) {
    const grow = (n, old) => {
      const data = new Float32Array(n * size);
      data.set(old);
      return data;
    };
    this.p = grow(3, this.p);
    this.n = grow(3, this.n);
    this.t = grow(2, this.t);
    this.a = grow(2, this.a);
  }

  // One capacity check for the four attributes. Use the same transform and
  // normalization as Mesher, including for the capitals added after carving.
  v(x, y, z, nx, ny, nz, u, v, ao = 1) {
    const i = this.count++, j = i * 3, k = i * 2;
    if (j === this.p.length) this.allocate(Math.ceil(this.count * 1.25));
    if (this.m) {
      const q = this.v3.set(x, y, z).applyMatrix4(this.m);
      x = q.x; y = q.y; z = q.z;
      q.set(nx, ny, nz).applyMatrix3(this.nm).normalize();
      nx = q.x; ny = q.y; nz = q.z;
    }
    this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z;
    this.n[j] = nx; this.n[j + 1] = ny; this.n[j + 2] = nz;
    this.t[k] = u; this.t[k + 1] = v;
    this.a[k] = ao; this.a[k + 1] = this.seed;
    return i;
  }

  // Same winding, duplicate endpoint handling and Earcut as ShapeUtils, without
  // allocating Vector2 objects or slicing every triangle out and back in.
  poly(rings, z, ao = 1) {
    const base = this.count, xy = [], holes = [];
    for (let k = 0; k < rings.length; k++) {
      const ring = rings[k], n = ring.length;
      if (k) holes.push(xy.length / 2);
      let area = 0;
      for (let i = 0, j = n - 2; i < n; j = i, i += 2) area += ring[j] * ring[i + 1] - ring[i] * ring[j + 1];
      const reverse = (area < 0) !== (k > 0);
      for (let i = 0; i < n; i += 2) {
        const j = reverse ? n - 2 - i : i, x = ring[j], y = ring[j + 1];
        this.v(x, y, z, 0, 0, 1, x, y, typeof ao === 'function' ? ao(x, y) : ao);
        if (!rings.tri) xy.push(x, y);
      }
      if (!rings.tri && n > 4 && ring[0] === ring[n - 2] && ring[1] === ring[n - 1]) xy.length -= 2;
    }
    const tri = rings.tri || Earcut.triangulate(xy, holes);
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
    let lastB, lastC;
    for (let i = 0; i < n; i += 2) {
      const prev = i ? i - 2 : n - 2, j = (i + 2) % n;
      const x = edges[i], y = edges[i + 1];
      const smooth = edges[prev] * x + edges[prev + 1] * y > .75;
      const vertical = Math.abs(y) <= .7, du = vertical ? z1 - z0 : 0, dv = vertical ? 0 : z1 - z0;
      // A smoothed corner has the same normal on both sides. The inner
      // endpoint can still have a UV seam when the projection axis changes.
      let a = lastB, d = lastC;
      if (!i || !smooth || vertical !== (Math.abs(edges[prev + 1]) <= .7)) {
        const ax = smooth ? x + edges[prev] : x, ay = smooth ? y + edges[prev + 1] : y;
        const la = Math.hypot(ax, ay), x0 = ring[i], y0 = ring[i + 1];
        if (!i || !smooth) a = this.v(x0, y0, z0, ax / la, ay / la, 0, x0, y0, ao0);
        d = this.v(x0, y0, z1, ax / la, ay / la, 0, x0 + du, y0 + dv, ao1);
      }
      let bx = x, by = y;
      if (edges[j] * x + edges[j + 1] * y > .75) { bx += edges[j]; by += edges[j + 1]; }
      const lb = Math.hypot(bx, by), x1 = ring[j], y1 = ring[j + 1];
      const b = lastB = this.v(x1, y1, z0, bx / lb, by / lb, 0, x1, y1, ao0);
      const c = lastC = this.v(x1, y1, z1, bx / lb, by / lb, 0, x1 + du, y1 + dv, ao1);
      if (dir > 0) this.i.push(a, b, c, a, c, d);
      else this.i.push(a, c, b, a, d, c);
    }
  }

  geometry() {
    if (this.g) return this.g;
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p.subarray(0, this.count * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.n.subarray(0, this.count * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(this.t.subarray(0, this.count * 2), 2));
    g.setAttribute('aSurf', new THREE.BufferAttribute(this.a.subarray(0, this.count * 2), 2));
    const indices = this.i.view();
    g.setIndex(new THREE.BufferAttribute(this.count > 65535 ? indices : new Uint16Array(indices), 1));
    g.computeBoundingSphere();
    this.p = this.n = this.t = this.a = this.i = Object.freeze([]);
    return g;
  }
}

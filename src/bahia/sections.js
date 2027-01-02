import * as THREE from 'three';
// Adjacent triangles in the export tend to be in the same room. Keep the
// original index buffer and draw order, including coincident surfaces. Three
// asks intersectsFrustum separately for the eye, mirrors and shadow cascades.
export function sections(mesh) {
  const geometry = mesh.geometry, positions = geometry.attributes.position;
  const index = geometry.index.array, span = 3 * 64;
  const boxes = [], parents = [], point = new THREE.Vector3(), world = new THREE.Box3();
  for (let start = 0; start < index.length; start += span) {
    const end = Math.min(index.length, start + span), box = new THREE.Box3();
    for (let i = start; i < end; i++) box.expandByPoint(point.fromBufferAttribute(positions, index[i]));
    if (boxes.length % 16 === 0) parents.push(new THREE.Box3());
    boxes.push(box.expandByScalar(.001));
    parents[parents.length - 1].union(box);
  }

  // An array material tells WebGLRenderer to draw index groups. Main-camera
  // groups are already in the render list when shadows run, so do not mutate
  // them from a shadow pass. Merge adjacent visible runs to avoid extra calls.
  const identity = new THREE.Matrix4();
  const pools = new WeakMap(), count = index.length;
  mesh.material = [mesh.material];
  mesh.intersectsFrustum = frustum => {
    let pool = pools.get(frustum);
    if (!pool) { pool = []; pools.set(frustum, pool); }
    const groups = geometry.groups;
    const local = mesh.matrixWorld.equals(identity);
    let used = 0, run = null;
    // Classify blocks of 16 spans first. A block wholly on one side
    // of the frustum boundary needs no individual tests.
    for (let j = 0; j < parents.length; j++) {
      const box = local ? parents[j] : world.copy(parents[j]).applyMatrix4(mesh.matrixWorld);
      if (!frustum.intersectsBox(box)) continue;
      const start = j * 16, end = Math.min(start + 16, boxes.length);
      let inside = true;
      for (const plane of frustum.planes) {
        const n = plane.normal, a = box.min, b = box.max;
        point.set(n.x > 0 ? a.x : b.x, n.y > 0 ? a.y : b.y, n.z > 0 ? a.z : b.z);
        if (plane.distanceToPoint(point) < 0) { inside = false; break; }
      }
      for (let i = start; i < end; i++) {
        if (!inside && !frustum.intersectsBox(local ? boxes[i] : world.copy(boxes[i]).applyMatrix4(mesh.matrixWorld))) continue;
        // Bridge short gaps when another draw costs more than submitting
        // the intervening triangles. Never reorder or drop a visible range.
        if (!run || i * span - run.start - run.count > 3 * 1536) {
          run = pool[used] ??= { start: 0, count: 0, materialIndex: 0 };
          run.start = i * span;
          groups[used++] = run;
        }
        if (inside) i = end - 1;
        run.count = Math.min(count, (i + 1) * span) - run.start;
      }
    }
    groups.length = used;
    return used > 0;
  };
}

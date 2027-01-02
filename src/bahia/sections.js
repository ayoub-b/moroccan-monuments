import * as THREE from 'three';
// Adjacent triangles in the export tend to be in the same room. Keep the
// original index buffer and draw order, including coincident surfaces. Three
// asks intersectsFrustum separately for the eye, mirrors and shadow cascades.
export function sections(mesh) {
  const geometry = mesh.geometry, positions = geometry.attributes.position;
  const index = geometry.index.array, span = 3 * 1024;
  const boxes = [], point = new THREE.Vector3(), world = new THREE.Box3();
  for (let start = 0; start < index.length; start += span) {
    const end = Math.min(index.length, start + span), box = new THREE.Box3();
    for (let i = start; i < end; i++) box.expandByPoint(point.fromBufferAttribute(positions, index[i]));
    boxes.push(box.expandByScalar(.001));
  }

  // An array material tells WebGLRenderer to draw index groups. Main-camera
  // groups are already in the render list when shadows run, so do not mutate
  // them from a shadow pass. Merge adjacent visible runs to avoid extra calls.
  const pools = new WeakMap(), count = index.length;
  mesh.material = [mesh.material];
  mesh.intersectsFrustum = frustum => {
    let pool = pools.get(frustum);
    if (!pool) { pool = []; pools.set(frustum, pool); }
    const groups = geometry.groups;
    let used = 0, run = null;
    for (let i = 0; i < boxes.length; i++) {
      if (!frustum.intersectsBox(world.copy(boxes[i]).applyMatrix4(mesh.matrixWorld))) {
        run = null;
        continue;
      }
      if (!run) {
        run = pool[used] ??= { start: 0, count: 0, materialIndex: 0 };
        run.start = i * span;
        groups[used++] = run;
      }
      run.count = Math.min(count, (i + 1) * span) - run.start;
    }
    groups.length = used;
    return used > 0;
  };
}

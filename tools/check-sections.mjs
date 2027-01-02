import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { sections } from '../src/bahia/sections.js';

for (const [name, from, to] of [
  ['bahia', [-19.4, 1.5, 9.4], [6, 1.6, -4]],
  ['badi', [47, 1.6, -13.4], [0, 1.4, -4]]
]) {
  const { mesh, layers } = JSON.parse(readFileSync('public/data/' + name + '/palace.json'));
  const bytes = key => Uint8Array.from(Buffer.from(mesh[key], 'base64')).buffer;
  const P = Float32Array.from(new Int16Array(bytes('pos')), (v, j) => v * mesh.scale[j % 3]);
  const index = new Uint32Array(bytes('tri')), layer = new Uint8Array(bytes('layer'));
  const solid = [];
  for (let i = 0; i < index.length; i += 3) {
    if (!['w_lattice', 'g_iron'].includes(layers[layer[index[i]]])) solid.push(index[i], index[i+1], index[i+2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setIndex(solid);
  const object = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  sections(object);
  const eye = new THREE.Frustum(), shadow = new THREE.Frustum(), matrix = new THREE.Matrix4();
  const point = new THREE.Vector3(), box = new THREE.Box3();
  let total = 0, draws = 0, submitted = 0;
  for (const aspect of [16/9, 9/16]) {
    const cam = new THREE.PerspectiveCamera(55, aspect, .12, 16000);
    cam.position.set(...from);
    cam.lookAt(...to);
    for (let k = 0; k < 8; k++) {
      cam.updateMatrixWorld();
      eye.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      object.intersectsFrustum(eye);
      const pending = g.groups.slice(), snapshot = structuredClone(pending);
      // Three submits the shadow render while the eye's groups are still pending.
      object.intersectsFrustum(shadow);
      assert.deepEqual(pending, snapshot);
      let end = 0;
      for (const range of [...pending, { start: solid.length, count: 0 }]) {
        assert.ok(range.start >= end && range.count % 3 === 0 && range.start + range.count <= solid.length);
        for (let i = end; i < range.start; i += 3) {
          box.makeEmpty();
          for (let j = 0; j < 3; j++) box.expandByPoint(point.fromArray(P, 3 * solid[i + j]));
          assert.ok(!eye.intersectsBox(box), 'triangle intersecting the view was omitted');
        }
        submitted += range.count / 3;
        end = range.start + range.count;
      }
      total += solid.length / 3;
      draws += pending.length;
      cam.rotateY(Math.PI / 4);
    }
  }
  console.log(name, { total, submitted, draws, views: 16 });
}

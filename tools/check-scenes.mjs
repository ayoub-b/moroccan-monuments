// Round-trip the actual baked exports through both production decode paths.
// No browser, server or GPU needed. Run from the repository root.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { scenes } from './pack-scenes.mjs';
import { faces, json } from '../src/core/data.js';
import '../src/site/esplanade.js';
import { Carving } from '../src/core/carving.js';
import { palace } from '../src/bahia/palace.js';

const towers = ['facades.json', 'marrakech/minaret.json'];
const palaces = ['bahia/palace.json', 'badi/palace.json'];
const sizes = globalThis.__SIZES__ = Object.fromEntries([...towers, ...palaces].map(path => [path, 1]));
let serve;
scenes(sizes).configureServer({ middlewares: { use(fn) { serve = fn; } } });
globalThis.fetch = async url => {
  let bytes;
  serve({ url: '/' + url }, { setHeader() {}, end(data) { bytes = data; } });
  assert.equal(bytes.length, sizes[url.slice(5)]);
  return new Response(bytes);
};
// Both Pages builds serialize the header through JSON.stringify. For
// example, Koutoubia has a column whose x is -0 in the survey, 0 on Pages.
const source = path => JSON.parse(JSON.stringify(JSON.parse(readFileSync('public/data/' + path))));

async function checkTower(path) {
  const expected = source(path), result = await faces(path);
  let baked = 0;
  for (const [name, face] of Object.entries(expected)) {
    for (const key of ['caps', 'rims']) {
      for (const [level, polys] of face[key].entries()) {
        for (const [i, poly] of polys.entries()) {
          const actual = result[name][key][level][i];
          if (actual.tri) {
            assert.equal(key, 'caps');
            baked++;
            const bakedIndices = actual.tri;
            delete actual.tri;
            const builder = new Carving({ caps: [[actual]], rims: [] });
            builder.poly(actual, 0);
            assert.deepEqual(builder.i.view(), bakedIndices);
          }
          for (const [j, ring] of poly.entries()) {
            let x = 0, y = 0;
            for (let k = 0; k < ring.length; k += 2) {
              ring[k] = (x += ring[k]) / 1000;
              ring[k + 1] = (y += ring[k + 1]) / 1000;
            }
            actual[j] = Array.from(actual[j]);
          }
        }
      }
    }
  }
  assert.deepEqual(result, expected);
  console.log(path, 'all coordinates and metadata match, pretriangulated polygons', baked);
}

async function checkPalace(path) {
  const { header: J, fields } = await json(path.replace('.json', '.bin'));
  Object.assign(J.mesh, fields);
  const { mesh, ...rest } = source(path);
  const { mesh: decoded, ...metadata } = J;
  assert.deepEqual(metadata, rest);
  const group = palace({ J, tex: {} }, { low: true });
  const [solid, lattice] = group.children.map(o => o.geometry);
  const bytes = k => Uint8Array.from(Buffer.from(mesh[k], 'base64')).buffer;
  const pos = Float32Array.from(new Int16Array(bytes('pos')), (x, i) => x * mesh.scale[i % 3]);
  const layer = new Uint8Array(bytes('layer'));
  const surf = Float32Array.from({ length: layer.length * 2 }, (_, i) => i % 2 ? layer[i >> 1] : 1);
  for (const [name, data] of Object.entries({
    position: pos, normal: new Int8Array(bytes('nor')), aTint: new Uint8Array(bytes('tint')),
    uv: new Float32Array(bytes('uv')), aLm: new Uint16Array(bytes('lm')), aSurf: surf
  })) {
    assert.equal(solid.attributes[name], lattice.attributes[name]);
    assert.deepEqual(solid.attributes[name].array, data);
  }
  const tri = new Uint32Array(bytes('tri'));
  let a = 0, b = 0;
  for (let i = 0; i < tri.length; i += 3) {
    const open = ['w_lattice', 'g_iron'].includes(J.layers[layer[tri[i]]]);
    for (let j = 0; j < 3; j++) assert.equal(tri[i + j], open ? lattice.index.array[b++] : solid.index.array[a++]);
  }
  assert.equal(a, solid.index.count);
  assert.equal(b, lattice.index.count);
  assert.equal(a, decoded.split);
  console.log(path, 'all attributes, metadata and ordered triangles match', tri.length / 3);
}

for (const fallback of [false, true]) {
  console.log(fallback ? 'JS fallback' : 'Native decompression');
  if (fallback) globalThis.DecompressionStream = undefined;
  for (const path of towers) await checkTower(path);
  for (const path of palaces) await checkPalace(path);
}

// Exercise the last partial batch, the wind envelope and world transforms.
// Matching sort centres keep all batches adjacent in Three's render list.
const { clumps } = await import('../src/bahia/trees.js');
const THREE = await import('three');
const group = new THREE.Group(), G = new THREE.BoxGeometry(1, 2, 1);
const m = new THREE.MeshBasicMaterial();
m.userData.vpre = 'wind';
const list = Array.from({ length: 73 }, (_, i) => [i * .7, i % 4, i / 9, 1 + (i % 3), 0, i * .23]);
clumps(group, [G], list, m, 'herbs');
group.rotation.y = .34;
group.position.set(-30, 1, 4);
group.updateMatrixWorld();
const original = new THREE.InstancedMesh(G, m, list.length), M = new THREE.Matrix4();
for (const [i, [x, y, z, h, , angle]] of list.entries()) {
  original.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, angle, 0)), new THREE.Vector3(h, h, h)));
}
original.computeBoundingSphere();
let instance = 0;
const box = G.boundingBox.clone().expandByScalar(.1176);
const cam = new THREE.PerspectiveCamera(55, 9/16, .12, 16000);
cam.position.set(5, 2, 10);
const views = Array.from({ length: 16 }, () => {
  cam.rotateY(Math.PI / 8);
  cam.updateMatrixWorld();
  return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
});
for (const o of group.children) {
  assert.deepEqual(o.boundingSphere, original.boundingSphere);
  for (let i = 0; i < o.count; i++, instance++) {
    o.getMatrixAt(i, M);
    const expected = new THREE.Matrix4();
    original.getMatrixAt(instance, expected);
    assert.deepEqual(M, expected);
    const world = box.clone().applyMatrix4(M).applyMatrix4(o.matrixWorld);
    for (const f of views) if (f.intersectsBox(world)) assert.ok(o.intersectsFrustum(f));
  }
}
assert.equal(instance, list.length);
console.log('Garden transforms, sort order and wind envelope match');

// Lossless layouts for the static host. Keep the source exports readable by
// the survey, collision and baking tools. Only the files being served change.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function tower(faces) {
  const rings = [], ids = new Map();
  for (const face of Object.values(faces)) {
    for (const levels of [face.caps, face.rims]) for (const level of levels) for (const poly of level) {
      for (let i = 0; i < poly.length; i++) {
        const key = JSON.stringify(poly[i]);
        if (!ids.has(key)) {
          ids.set(key, rings.length);
          rings.push(poly[i]);
        }
        poly[i] = ids.get(key);
      }
    }
  }
  return { rings, faces };
}

// Group corresponding bytes of adjacent vertices so HTTP gzip sees the
// patterns in each component, including runs of identical high bytes.
function palace(plan) {
  const mesh = plan.mesh;
  mesh.strides = { pos: 6, nor: 3, tint: 3, uv: 8, lm: 4, tri: 4 };
  for (const [key, stride] of Object.entries(mesh.strides)) {
    const src = Buffer.from(mesh[key], 'base64'), dest = Buffer.alloc(src.length);
    if (src.length % stride) throw new Error('Invalid mesh field ' + key);
    let j = 0;
    for (let c = 0; c < stride; c++) for (let i = c; i < src.length; i += stride) dest[j++] = src[i];
    mesh[key] = dest.toString('base64');
  }
  return plan;
}

export function scenes(sizes) {
  const files = new Map();
  for (const [path, pack] of Object.entries({
    'facades.json': tower, 'marrakech/minaret.json': tower,
    'bahia/palace.json': palace, 'badi/palace.json': palace
  })) {
    if (!sizes[path]) continue;
    const data = Buffer.from(JSON.stringify(pack(JSON.parse(readFileSync('public/data/' + path)))));
    files.set('data/' + path, data);
    sizes[path] = data.length;
  }
  return {
    name: 'pack-scenes',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const data = files.get(req.url.slice(1).split('?')[0]);
        if (!data) return next();
        res.setHeader('Content-Type', 'application/json');
        res.end(data);
      });
    },
    writeBundle({ dir }) {
      for (const [path, data] of files) writeFileSync(join(dir, path), data);
    }
  };
}

// Only the served files change. The survey, collision and baking tools keep
// reading the source JSON. Each binary scene is one gzip member containing a
// UTF-8 JSON header followed by named byte ranges in declaration order.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { Earcut } from 'three/src/extras/Earcut.js';

function pack(header, fields) {
  const lengths = Object.entries(fields).map(([key, data]) => [key, data.length]);
  const meta = Buffer.from(JSON.stringify([header, lengths]) + '\n');
  return gzipSync(Buffer.concat([meta, ...Object.values(fields)]), { level: 9 });
}

// Signed LEB128 with zigzag. The first point is absolute, most subsequent
// steps are only a few millimetres. Many ornaments are exact translations.
function ints(values) {
  const out = [];
  for (const x of values) {
    if ((x | 0) !== x) throw new Error('Expected a signed 32-bit integer');
    let v = ((x << 1) ^ (x >> 31)) >>> 0;
    while (v > 127) { out.push(128 | (v & 127)); v >>>= 7; }
    out.push(v);
  }
  return Buffer.from(out);
}

function tower(faces) {
  const ids = new Map(), shapes = new Map(), steps = [], origins = [], triangles = [];
  let lastX = 0, lastY = 0, lastShape = 0;
  for (const face of Object.values(faces)) {
    for (const levels of [face.caps, face.rims]) for (const level of levels) for (const poly of level) {
      let baked = false;
      if (levels === face.caps && poly.length > 1 && poly.reduce((n, r) => n + r.length, 0) >= 2000) {
        const xy = [], holes = [];
        for (const ring of poly) {
          const p = [];
          let x = 0, y = 0, area = 0;
          for (let i = 0; i < ring.length; i += 2) p.push((x += ring[i]) / 1000, (y += ring[i + 1]) / 1000);
          const n = p.length;
          for (let i = 0, j = n - 2; i < n; j = i, i += 2) area += p[j] * p[i + 1] - p[i] * p[j + 1];
          const reverse = (area < 0) !== !!xy.length;
          if (xy.length) holes.push(xy.length / 2);
          for (let i = 0; i < n; i += 2) {
            const j = reverse ? n - 2 - i : i;
            xy.push(p[j], p[j + 1]);
          }
          if (n > 4 && p[0] === p[n - 2] && p[1] === p[n - 1]) xy.length -= 2;
        }
        const tri = Earcut.triangulate(xy, holes);
        baked = true;
        triangles.push(tri.length);
        let prev = 0;
        for (const i of tri) { triangles.push(i - prev); prev = i; }
      }
      for (let i = 0; i < poly.length; i++) {
        const key = poly[i].join(',');
        if (!ids.has(key)) {
          const [x, y, ...rest] = poly[i], shape = rest.join(',');
          if (!shapes.has(shape)) {
            shapes.set(shape, shapes.size);
            steps.push(rest.length, ...rest);
          }
          const id = shapes.get(shape);
          origins.push(x - lastX, y - lastY, id - lastShape);
          lastX = x; lastY = y; lastShape = id;
          ids.set(key, ids.size);
        }
        poly[i] = ids.get(key);
      }
      if (baked) poly.push(-1);
    }
  }
  return pack(faces, { steps: ints(steps), origins: ints(origins), triangles: ints(triangles) });
}

function palace(plan) {
  const m = plan.mesh, fields = {};
  const layer = Buffer.from(m.layer, 'base64'), tri = Buffer.from(m.tri, 'base64');
  const open = plan.layers.map(k => k === 'w_lattice' || k === 'g_iron');
  // Partition once in original order. Both draws can share one allocation.
  const order = Buffer.alloc(tri.length);
  let end = 0;
  for (const lattice of [false, true]) {
    for (let i = 0; i < tri.length; i += 12) {
      if (open[layer[tri.readUInt32LE(i)]] === lattice) {
        tri.copy(order, end, i, i + 12);
        end += 12;
      }
    }
    if (!lattice) m.split = end / 4;
  }
  m.strides = { pos: 6, nor: 3, tint: 3, uv: 8, lm: 4, tri: 4, layer: 1 };
  for (const [key, stride] of Object.entries(m.strides)) {
    const src = key === 'tri' ? order : Buffer.from(m[key], 'base64');
    const dest = fields[key] = Buffer.alloc(src.length);
    if (src.length % stride) throw new Error('Invalid mesh field ' + key);
    let j = 0;
    for (let c = 0; c < stride; c++) {
      let prev = 0;
      for (let i = c; i < src.length; i += stride) {
        dest[j++] = src[i] - prev;
        prev = src[i];
      }
    }
    delete m[key];
  }
  return pack(plan, fields);
}

export function scenes(sizes) {
  const files = new Map();
  for (const [path, encode] of Object.entries({
    'facades.json': tower, 'marrakech/minaret.json': tower,
    'bahia/palace.json': palace, 'badi/palace.json': palace
  })) {
    if (!sizes[path]) continue;
    const data = encode(JSON.parse(readFileSync('public/data/' + path)));
    const name = path.replace('.json', '.bin');
    files.set('data/' + name, data);
    sizes[name] = data.length;
    delete sizes[path];
  }
  return {
    name: 'pack-scenes',
    transformIndexHtml(html) {
      for (const path of files.keys()) html = html.replace(path.replace('.bin', '.json'), path);
      return html;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const data = files.get(req.url.slice(1).split('?')[0]);
        if (!data) return next();
        res.setHeader('Content-Type', 'application/octet-stream');
        res.end(data);
      });
    },
    writeBundle({ dir }) {
      for (const [path, data] of files) {
        writeFileSync(join(dir, path), data);
        unlinkSync(join(dir, path.replace('.bin', '.json')));
      }
    }
  };
}

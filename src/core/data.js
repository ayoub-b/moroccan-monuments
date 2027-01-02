// Loading of the baked files. Rings of the carved faces are stored as millimetre steps from point to point; grids as base64, so that any static host serves them.
// The bar moves with the bytes that have arrived; __SIZES__ is filled in by vite.config.js. A transfer that stands still for 30 s is given up.
import { HERE } from './here.js';
const at = (f) => (f === 'life.json' ? f : f === 'atlas.json' ? 'marrakech/atlas.json' : f.startsWith('near/') ? f : HERE.data + f);   // the animals are the same everywhere
export const feed = { on: null, got: {}, all: 0 };
const told = (f, n) => { feed.got[f] = n; let s = 0; for (const k in feed.got) s += feed.got[k]; feed.on?.(Math.min(1, s / feed.all)); };
async function unpack(blob) {
  let bytes;
  if (typeof DecompressionStream === 'function' && blob.stream) {
    const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  } else {
    const { gunzipSync } = await import('three/addons/libs/fflate.module.js');
    bytes = gunzipSync(new Uint8Array(await blob.arrayBuffer()));
  }
  const end = bytes.indexOf(10);
  const [header, lengths] = JSON.parse(new TextDecoder().decode(bytes.subarray(0, end)));
  const fields = {};
  let offset = end + 1;
  for (const [key, n] of lengths) {
    fields[key] = bytes.subarray(offset, offset + n);
    offset += n;
  }
  if (offset !== bytes.length) throw new Error('Invalid scene size');
  return { header, fields };
}
async function pull(f) {
  const c = new AbortController();
  let t;
  const wait = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 30000); };
  try {
    wait();
    const r = await fetch(`data/${at(f)}`, { signal: c.signal });
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    const reader = r.body.getReader(), decoder = new TextDecoder();
    const chunks = f.endsWith('.bin') ? [] : null;
    let s = '', n = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      wait();
      if (chunks) chunks.push(value);
      else s += decoder.decode(value, { stream: true });
      told(f, n += value.length);
    }
    return chunks ? unpack(new Blob(chunks)) : JSON.parse(s + decoder.decode());
  } finally { clearTimeout(t); }
}
const get = async (f) => { feed.all += __SIZES__[at(f)] || 0; for (let i = 0; ; i++) try { return await pull(f); } catch (e) { if (i) { e.net = true; throw e; } } };   // one more try, then say it is the connection
export const json = get;
export function decode(s) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s).buffer;
  const b = atob(s), a = new Uint8Array(b.length);
  for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i);
  return a.buffer;
}
export const bytes = (f) => get(f).then(decode);
function integers(bytes) {
  let i = 0;
  return () => {
    let v = 0;
    for (let shift = 0; shift <= 28 && i < bytes.length; shift += 7) {
      const b = bytes[i++];
      v |= (b & 127) << shift;
      if (b < 128) return (v >>> 1) ^ -(v & 1);
    }
    throw new Error('Invalid scene integer');
  };
}
export async function faces(f) {
  const { header, fields } = await get(f.replace('.json', '.bin'));
  const step = integers(fields.steps), origin = integers(fields.origins), index = integers(fields.triangles);
  const shapes = [], rings = [];
  let x = 0, y = 0, shape = 0;
  for (const face of Object.values(header)) {
    for (const levels of [face.caps, face.rims]) for (const level of levels) for (const poly of level) {
      if (poly[poly.length - 1] === -1) {
        poly.pop();
        const tri = poly.tri = new Uint32Array(index());
        for (let i = 0, prev = 0; i < tri.length; i++) tri[i] = prev += index();
      }
      for (let i = 0; i < poly.length; i++) {
        if (poly[i] === rings.length) {
          x += origin(); y += origin(); shape += origin();
          if (shape === shapes.length) {
            const d = new Int32Array(step());
            for (let j = 0; j < d.length; j++) d[j] = step();
            shapes.push(d);
          }
          const d = shapes[shape], r = new Float64Array(d.length + 2);
          r[0] = x / 1000; r[1] = y / 1000;
          for (let j = 0, a = x, b = y; j < d.length; j += 2) {
            r[j + 2] = (a += d[j]) / 1000;
            r[j + 3] = (b += d[j + 1]) / 1000;
          }
          rings.push(r);
        }
        poly[i] = rings[poly[i]];
      }
    }
  }
  return header;
}
// a picture whose numbers mean something else than colours: they come as they are
// Start transferring a compressed file independently of when its decoded
// pixels will be consumed. Retry either a transfer or decode failure once.
export function source(f) {
  feed.all += __SIZES__[at(f)] || 0;
  const load = async () => {
    const r = await fetch(`data/${at(f)}`);
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    const b = await r.blob();
    told(f, b.size);
    return b;
  };
  const first = load();
  first.catch(() => {}); // the consumer may still be decoding the preceding file
  return async () => {
    for (let i = 0; ; i++) try {
      const blob = await (i ? load() : first);
      return await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    } catch (e) { if (i) { e.net = true; throw e; } }
  };
}
export const picture = f => source(f)();

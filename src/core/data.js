// Loading of the baked files. Rings of the carved faces are stored as millimetre steps from point to point; grids as base64, so that any static host serves them.
// The bar moves with the bytes that have arrived; __SIZES__ is filled in by vite.config.js. A transfer that stands still for 30 s is given up.
import { HERE } from './here.js';
const at = (f) => (f === 'life.json' ? f : f === 'atlas.json' ? 'marrakech/atlas.json' : f.startsWith('near/') ? f : HERE.data + f);   // the animals are the same everywhere
export const feed = { on: null, got: {}, all: 0 };
const told = (f, n) => { feed.got[f] = n; let s = 0; for (const k in feed.got) s += feed.got[k]; feed.on?.(Math.min(1, s / feed.all)); };
const pull = async (f) => { const c = new AbortController(); let t; const wait = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 30000); }; try { wait(); const r = await fetch(`data/${at(f)}`, { signal: c.signal }); if (!r.ok) throw new Error(`${f}: ${r.status}`); const R = r.body.getReader(), D = new TextDecoder(); let s = '', n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; wait(); s += D.decode(value, { stream: true }); told(f, n += value.length); } return JSON.parse(s + D.decode()); } finally { clearTimeout(t); } };
const get = async (f) => { feed.all += __SIZES__[at(f)] || 0; for (let i = 0; ; i++) try { return await pull(f); } catch (e) { if (i) { e.net = true; throw e; } } };   // one more try, then say it is the connection
export const json = get;
export function decode(s) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s).buffer;
  const b = atob(s), a = new Uint8Array(b.length);
  for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i);
  return a.buffer;
}
export const bytes = (f) => get(f).then(decode);
const open = (r) => { let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; r[i] = x / 1000; r[i + 1] = y / 1000; } };
export const faces = (f) => get(f).then(data => {
  // The same immutable outline frequently occurs on both a cap and a rim.
  const { rings, faces = data } = data;
  rings?.forEach(open);
  for (const face of Object.values(faces)) if (face.caps) {
    for (const levels of [face.caps, face.rims]) for (const level of levels) for (const poly of level) {
      if (rings) for (let i = 0; i < poly.length; i++) poly[i] = rings[poly[i]];
      else poly.forEach(open);
    }
  }
  return faces;
});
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

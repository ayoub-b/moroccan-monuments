// Loading of the baked files. Rings of the carved faces are stored as millimetre steps from point to point; grids as base64, so that any static host serves them.
// The bar moves with the bytes that have arrived; __SIZES__ is filled in by vite.config.js. A transfer that stands still for 30 s is given up.
import { HERE } from './here.js';
const at = (f) => (f === 'life.json' ? f : f === 'atlas.json' ? 'marrakech/atlas.json' : f.startsWith('near/') ? f : HERE.data + f);   // the animals are the same everywhere
export const feed = { on: null, got: {}, all: 0 };
const told = (f, n) => { feed.got[f] = n; let s = 0; for (const k in feed.got) s += feed.got[k]; feed.on?.(Math.min(1, s / feed.all)); };
const pull = async (f) => { const c = new AbortController(); let t; const wait = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 30000); }; try { wait(); const r = await fetch(`data/${at(f)}`, { signal: c.signal }); if (!r.ok) throw new Error(`${f}: ${r.status}`); const R = r.body.getReader(), D = new TextDecoder(); let s = '', n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; wait(); s += D.decode(value, { stream: true }); told(f, n += value.length); } return JSON.parse(s + D.decode()); } finally { clearTimeout(t); } };
const get = async (f) => { feed.all += __SIZES__[at(f)] || 0; for (let i = 0; ; i++) try { return await pull(f); } catch (e) { if (i) { e.net = true; throw e; } } };   // one more try, then say it is the connection
export const json = get;
export const bytes = (f) => get(f).then((s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; });
const open = (r) => { let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; r[i] = x / 1000; r[i + 1] = y / 1000; } };
export const faces = (f) => get(f).then((F) => { for (const k in F) if (F[k].caps) for (const set of [F[k].caps, F[k].rims]) for (const ps of set) for (const p of ps) p.forEach(open); return F; });
// a picture whose numbers mean something else than colours: they come as they are
export const picture = async (f) => { feed.all += __SIZES__[at(f)] || 0; for (let i = 0; ; i++) try { const r = await fetch(`data/${at(f)}`); if (!r.ok) throw new Error(`${f}: ${r.status}`); const b = await r.blob(); told(f, b.size); return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (e) { if (i) { e.net = true; throw e; } } };

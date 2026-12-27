// Loading of the baked files. Rings of the carved faces are stored as millimetre steps from point to point; grids as base64, so that any static host serves them.
const get = async (f) => { for (let i = 0; ; i++) try { const r = await fetch(`data/${f}`, { signal: AbortSignal.timeout(90000) }); if (!r.ok) throw new Error(`${f}: ${r.status}`); return await r.json(); } catch (e) { if (i) { e.net = true; throw e; } } };   // one more try, then say it is the connection
export const json = get;
export const bytes = (f) => get(f).then((s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; });
const open = (r) => { let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; r[i] = x / 1000; r[i + 1] = y / 1000; } };
export const faces = (f) => get(f).then((F) => { for (const k in F) if (F[k].caps) for (const set of [F[k].caps, F[k].rims]) for (const ps of set) for (const p of ps) p.forEach(open); return F; });

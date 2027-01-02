// One worker for each part of the app (front page, Rabat, the Koutoubia, the Bahia, El Badi); tools/offline.mjs writes the name of the part into it. Answers from the files that src/core/pocket.js has stored, and from the network for everything else. It holds no version of its own: the stored list says which files belong together.
// At each opening it takes over the list of a newer version, if one is waiting whole, and keeps the list of the last version that is known to work. It counts the openings; the page wipes the count once the whole place
// stands, and notes that version as fine. A version that was never fine and has twice failed to get there is no longer trusted: the network is asked, and if that does not answer within three seconds the version before is
// taken. So a broken deployment never strands a phone, with or without a network.
const NAME = 'koutoubia', BASE = new URL('./', self.location).href, K = (n) => `${BASE}~/${n}`; let now = null;
const STORE = self.location.pathname.includes('/optimized2/') ? 'optimized2/' + NAME : NAME;
const text = async (C, n) => (await C.match(K(n)))?.text(), files = async (C, n) => { const t = await text(C, n); return t ? JSON.parse(t).files : null; }, put = (C, n, t) => C.put(K(n), new Response(t, { headers: { 'content-type': 'application/json' } }));
const quick = async (r, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const a = await fetch(r, { cache: 'no-cache', signal: c.signal }); return a.ok ? a : null; } catch { return null; } finally { clearTimeout(t); } };   // until the answer begins
const state = async (C) => { const way = await text(C, 'way') || ''; return { way, files: (way === 'prev' && await files(C, 'prev')) || await files(C, 'list') }; };
const read = async () => { now ||= caches.open(STORE).then(state).catch(() => null); const s = await now; if (!s?.files) { now = null; return null; } return s; };
const enter = async (url) => {
  let page = null; try {
    if (!await caches.has(STORE)) return [null, null]; const C = await caches.open(STORE), next = await text(C, 'next'); let n = +(await text(C, 'open') || 0), list = await text(C, 'list'); if (!list) return [null, null]; const fine = await text(C, 'fine');
    if (next) { if (fine === JSON.parse(list).v) await put(C, 'prev', list); await put(C, 'list', next); await C.delete(K('next')); list = next; n = 0; } await put(C, 'open', String(n + 1));
    let way = ''; if (n >= 2 && fine !== JSON.parse(list).v) { page = await quick(url, 3000); way = page ? 'net' : await text(C, 'prev') ? 'prev' : ''; } if (way) await put(C, 'way', way); else await C.delete(K('way'));
  } catch { /* no room for a note: go on without */ } now = null; return [await read(), page];
};
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url); u.search = u.hash = ''; if (r.method !== 'GET' || r.cache === 'no-store' || r.cache === 'reload' || r.headers.has('range') || !u.href.startsWith(BASE)) return; const f = decodeURIComponent(u.href.slice(BASE.length)) || 'index.html'; if (f === 'pack.json' || f === 'sw.js' || (NAME === 'home' && /^(hassan|koutoubia|bahia|badi|round-\d+|v\d+)\//.test(f))) return;
  e.respondWith((async () => { const [s, page] = r.mode === 'navigate' ? await enter(r.url) : [await read(), null]; if (page) return page; const h = s?.files[f]?.[0], own = h && await (await caches.open(STORE)).match(K(h)); if (s?.way === 'net' && r.mode !== 'navigate') { const a = await quick(r, own ? 8000 : 60000); if (a) return a; } return own || fetch(r); })());
});

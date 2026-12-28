// Answers from the files that src/core/pocket.js has stored, and from the network for everything else. It holds no version of its own: the stored list says which files belong together.
const NAME = 'koutoubia', BASE = new URL('./', self.location).href; let list = null;
const read = async (again) => { if (!list || again) list = (async () => (await (await (await caches.open(NAME)).match(BASE + '~/list'))?.json())?.files || null)().catch(() => null); const L = await list; if (!L) list = null; return L; };
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url); u.search = u.hash = ''; if (r.method !== 'GET' || r.cache === 'no-store' || r.cache === 'reload' || r.headers.has('range') || !u.href.startsWith(BASE)) return; const f = decodeURIComponent(u.href.slice(BASE.length)) || 'index.html'; if (f === 'pack.json' || f === 'sw.js') return;
  e.respondWith((async () => { const L = await read(r.mode === 'navigate'), h = L?.[f]?.[0], hit = h && await (await caches.open(NAME)).match(`${BASE}~/${h}`); return hit || fetch(r); })());
});

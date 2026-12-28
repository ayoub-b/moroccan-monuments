// Keeps the whole model on the device, so that it opens with no connection once it has been visited.
// tools/offline.mjs writes the next line after each build: a name for the build, and every file of it as [path, the first 12 hex digits of its SHA-256].
const BUILD = 'dev', FILES = [];
const scope = self.registration.scope, at = (p) => new URL(p, scope).href, MARK = 'model ' + scope + ' ', CACHE = MARK + BUILD;   // the address is in the name: other pages of this site keep their own
const KEY = new Map(FILES.map(([p, h]) => [at(p), at(p + '?v=' + h)])), HASH = new Map(FILES.map(([p, h]) => [at(p), h]));
const tell = async (m) => { for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) c.postMessage(m); };
const hex = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 12);

// Every file is fetched and checked against its hash before the copy counts: a half-published site or a stale file fails here, and the earlier copy stays in use.
async function keep() {
  const c = await caches.open(CACHE), older = (await caches.keys()).filter((n) => n.startsWith(MARK) && n !== CACHE), todo = [...KEY]; let done = 0;
  const one = async ([url, key]) => {
    if (!(await c.match(key))) {
      let r = null; for (const n of older) if ((r = await (await caches.open(n)).match(key))) break;   // unchanged since the copy already here: no download
      if (!r) {
        const got = await fetch(url, { cache: 'no-cache' }); if (!got.ok) throw new Error(got.status + ' for ' + url);
        const b = await got.arrayBuffer(); if (await hex(b) !== HASH.get(url)) throw new Error(url + ' is not the file of this build');
        r = new Response(b, { headers: { 'Content-Type': got.headers.get('Content-Type') || 'application/octet-stream', 'Content-Length': String(b.byteLength) } });
      }
      await c.put(key, r);
    }
    tell({ kept: ++done / KEY.size });
  };
  await Promise.all(Array.from({ length: 4 }, async () => { while (todo.length) await one(todo.shift()); }));
}

self.addEventListener('install', (e) => e.waitUntil(keep()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const n of await caches.keys()) if (n.startsWith(MARK) && n !== CACHE) await caches.delete(n); await self.clients.claim(); tell({ kept: 1 }); })()));
self.addEventListener('message', (e) => { if (e.data === 'now') self.skipWaiting(); });   // the page asks for the new build at once when nobody is in the model yet
// A file of the build comes from the copy on the device, with or without a connection, so that one build is never mixed with the next. Anything else goes to the network as before.
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET') return; const u = new URL(q.url), plain = u.origin + u.pathname, key = KEY.get(plain === scope ? at('index.html') : plain);
  if (key) e.respondWith(caches.open(CACHE).then((c) => c.match(key)).then((r) => r || fetch(q)));
});

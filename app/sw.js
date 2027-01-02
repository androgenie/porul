// Keeps the whole dictionary on the device. offline.json (written by tools/offline.py) lists every file with its hash.
// A file is stored under its hash, so an update downloads only what changed, and one version never mixes with another.
const VERSION = '448479da6e9d';
const CACHE = 'porul-files', LIST = 'porul-list-' + VERSION;
const base = new URL('./', self.location).href;
const at = (path, hash) => `${base}${path}?h=${hash}`;
let list;

/** { core: [[path, hash, bytes]], rest: [...] } for this version */
const files = () => list ||= (async () => {
  const kept = await caches.open(LIST), old = await kept.match('list');
  if (old) return old.json();
  const r = await fetch('offline.json', { cache: 'no-store' });
  if (!r.ok) throw new Error('offline.json: ' + r.status);
  const text = await r.text();
  if (JSON.parse(text).version !== VERSION) throw new Error('a newer version is on its way');
  await kept.put('list', new Response(text, { headers: { 'content-type': 'application/json' } }));
  return JSON.parse(text);
})().catch(e => { list = null; throw e; });

async function keep([path, hash], cache) {
  if (await cache.match(at(path, hash))) return;
  const r = await fetch(base + path, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  const body = await r.arrayBuffer();
  if (path) {                                             // the page itself ('') may be touched by the host, so it is not compared
    const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', body))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (!sum.startsWith(hash)) throw new Error(path + ' belongs to another version');
  }
  await cache.put(at(path, hash), new Response(body, { headers: { 'content-type': r.headers.get('content-type') || 'text/plain' } }));
}

async function keepAll(items, step = () => {}) {
  const cache = await caches.open(CACHE), left = [...items];
  await Promise.all(Array.from({ length: 5 }, async () => { for (let f; (f = left.shift());) { await keep(f, cache); step(f); } }));
}

self.addEventListener('install', e => e.waitUntil((async () => { await keepAll((await files()).core); })()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  const { core, rest } = await files(), cache = await caches.open(CACHE), want = new Set([...core, ...rest].map(f => at(f[0], f[1])));
  for (const r of await cache.keys()) if (!want.has(r.url)) await cache.delete(r);
  for (const k of await caches.keys()) if (k.startsWith('porul-list-') && k !== LIST) await caches.delete(k);
  await self.clients.claim();
})()));

let paths;
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(base)) return;
  e.respondWith((async () => {
    try {
      paths ||= new Map(Object.values(await files().then(l => [l.core, l.rest])).flat().map(f => [f[0], f[1]]));
      const path = url.href.slice(base.length).replace(/[?#].*/, ''), name = path === 'index.html' || e.request.mode === 'navigate' && !paths.has(path) && !/^[^/]+\.\w+$|^share\//.test(path) ? '' : path;   // /find, /w/... are all the one page
      if (paths.has(name)) {
        const cache = await caches.open(CACHE), item = [name, paths.get(name)], kept = await cache.match(at(...item));
        if (kept) return kept;
        await keep(item, cache);
        return await cache.match(at(...item)) || fetch(e.request);
      }
    } catch { /* fall back to the network */ }
    return fetch(e.request);
  })());
});

// { do: 'state' | 'rest' | 'update' }. Answers go to every open page: { offline: share kept, 0 to 1, going, failed }
let going = null;
const tell = async m => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(m); };
async function share() {
  const { rest } = await files(), kept = new Set((await (await caches.open(CACHE)).keys()).map(r => r.url));
  let all = 0, have = 0;
  for (const f of rest) { all += f[2]; if (kept.has(at(f[0], f[1]))) have += f[2]; }
  return { all, have, left: rest.filter(f => !kept.has(at(f[0], f[1]))) };
}
async function takeRest() {
  let { all, have, left } = await share(), told = 0;
  try {
    await keepAll(left, f => { have += f[2]; if (Date.now() - told > 250) { told = Date.now(); tell({ offline: have / all, going: true }); } });
    await tell({ offline: 1 });
  } catch { const s = await share(); await tell({ offline: s.have / s.all, failed: true }); }
}
self.addEventListener('message', e => {
  if (e.data?.do === 'update') return self.skipWaiting();
  if (e.data?.do === 'state') e.waitUntil(share().then(s => tell({ offline: s.have / s.all, going: !!going }), () => {}));
  if (e.data?.do === 'rest') e.waitUntil(going ||= takeRest().catch(() => tell({ offline: 0, failed: true })).finally(() => { going = null; }));
});

/**
 * Offline copy of the game. With a connection the page itself always comes from the network, so an update shows at once.
 * The build fills in the version and the file list, see vite.config.ts.
 */
const VERSION = '__VERSION__';
const FILES = ['__FILES__'];
/** What only the kart needs: fetched on the first visit to it, so the other game does not wait for it. */
const KART = ['__KART__'];
const PREFIX = 'spabrace:';
const CACHE = PREFIX + VERSION;
/** Longest wait for a slow network, ms, before the copy is used. */
const PATIENCE = 4000;
/** The copy was fetched without the headers that a script or model request sends, so those must not decide. */
const ANY = { ignoreSearch: true, ignoreVary: true };

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'no-cache' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

async function networkFirst(request, fallback) {
  const cache = await caches.open(CACHE);
  // Ask the server itself: the browser may otherwise hand out its own copy for minutes after an update.
  const network = request.mode === 'navigate' ? fetch(request.url, { cache: 'no-cache' }) : fetch(request);
  const copy = async () => (await cache.match(fallback, ANY)) ?? network;
  const late = new Promise((resolve) => setTimeout(resolve, PATIENCE));
  try {
    const response = await Promise.race([network, late]);
    return response?.ok ? response : await copy();
  } catch {
    return copy();
  }
}

/** Fetches the files of the kart that are not here yet. */
async function keepKart() {
  const cache = await caches.open(CACHE);
  for (const file of KART) if (!(await cache.match(file, ANY))) await cache.add(new Request(file, { cache: 'no-cache' })).catch(() => undefined);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    const kart = url.pathname.endsWith('/kart.html');
    event.respondWith(networkFirst(request, kart ? 'kart.html' : 'index.html'));
    if (kart) event.waitUntil(keepKart());
  }
  // Names in assets/ hold a hash of the content, so a copy is never out of date.
  else if (url.pathname.includes('/assets/')) event.respondWith(caches.match(request, ANY).then((hit) => hit ?? fetch(request)));
  else event.respondWith(networkFirst(request, request));
});

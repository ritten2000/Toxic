/**
 * Offline copy of the game. With a connection the page itself always comes from the network, so an update shows at once.
 * The build fills in the version and the file list, see vite.config.ts.
 */
const VERSION = "1dc64d543405";
const FILES = ["assets/engineWorklet-CuJLegug.js","assets/index-BCGotpi8.js","assets/index-CY8ovGOO.css","audio/engine.mp3","boards/art.webp","boards/decals.webp","brand/icon-192.png","brand/icon-maskable.png","brand/icon.png","brand/logo.webp","brand/strip.webp","index.html","manifest.webmanifest","models/f1_car_base.glb"];
const PREFIX = 'spa-brace-';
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
  const network = fetch(request);
  const copy = async () => (await cache.match(fallback, ANY)) ?? network;
  const late = new Promise((resolve) => setTimeout(resolve, PATIENCE));
  try {
    const response = await Promise.race([network, late]);
    return response?.ok ? response : await copy();
  } catch {
    return copy();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') event.respondWith(networkFirst(request, 'index.html'));
  // Names in assets/ hold a hash of the content, so a copy is never out of date.
  else if (url.pathname.includes('/assets/')) event.respondWith(caches.match(request, ANY).then((hit) => hit ?? fetch(request)));
  else event.respondWith(networkFirst(request, request));
});

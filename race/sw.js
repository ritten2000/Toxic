// The game moved: this worker removes the old offline copy and then itself.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('spa-brace-')) await caches.delete(key);
    await self.registration.unregister();
  })());
});

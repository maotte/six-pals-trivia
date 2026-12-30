// Keeps a copy of the whole game on the device, so it opens without internet.
// VERSION is written by "npm run stamp". A new value makes devices fetch the new files.
const VERSION = '16dfd9b69d';
const CACHE = 'six-pals-' + VERSION;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/app.js', 'js/game.js', 'js/friends.js', 'js/figures.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'data/season-01.txt', 'data/season-02.txt', 'data/season-03.txt', 'data/season-04.txt', 'data/season-05.txt',
  'data/season-06.txt', 'data/season-07.txt', 'data/season-08.txt', 'data/season-09.txt', 'data/season-10.txt',
];

// All files or nothing: a half-saved game never becomes the active one.
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));

self.addEventListener('message', e => { if (e.data === 'activate') self.skipWaiting(); });

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('six-pals-') && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request, { ignoreSearch: true })
      || (e.request.mode === 'navigate' && await cache.match('index.html'));
    return hit || fetch(e.request);
  })());
});

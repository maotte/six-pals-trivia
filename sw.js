// Keeps a copy of the home page and all games on the device, so they open without internet.
// VERSION is written by "npm run stamp". A new value makes devices fetch the new files.
const VERSION = 'fde9f20e81';
const CACHE = 'six-pals-' + VERSION;
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'home/home.css',
  'home/home.js',
  'home/games.js',
  'home/logo.js',
  'shared/offline.js',
  'shared/speak.js',
  'shared/cast.js',
  'shared/cast.css',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',

  // Six Pals
  'games/six-pals/index.html',
  'games/six-pals/css/style.css',
  'games/six-pals/js/app.js',
  'games/six-pals/js/game.js',
  'games/six-pals/js/friends.js',
  'games/six-pals/js/figures.js',
  'games/six-pals/js/words.js',
  'games/six-pals/js/match.js',
  'games/six-pals/data/words.txt',
  'games/six-pals/data/season-01.txt',
  'games/six-pals/data/season-02.txt',
  'games/six-pals/data/season-03.txt',
  'games/six-pals/data/season-04.txt',
  'games/six-pals/data/season-05.txt',
  'games/six-pals/data/season-06.txt',
  'games/six-pals/data/season-07.txt',
  'games/six-pals/data/season-08.txt',
  'games/six-pals/data/season-09.txt',
  'games/six-pals/data/season-10.txt',

  // Group Hug
  'games/group-hug/index.html',
  'games/group-hug/css/style.css',
  'games/group-hug/js/app.js',
  'games/group-hug/js/game.js',
  'games/group-hug/js/art.js',
  'games/group-hug/data/puzzles.txt',
  'games/group-hug/data/words.txt',

  // What Happened First?
  'games/what-happened-first/index.html',
  'games/what-happened-first/css/style.css',
  'games/what-happened-first/js/app.js',
  'games/what-happened-first/js/game.js',
  'games/what-happened-first/js/art.js',
  'games/what-happened-first/js/pictures.js',
  'games/what-happened-first/data/moments.txt',
  'games/what-happened-first/data/words.txt',

  // Race Around New York
  'games/race/index.html',
  'games/race/css/style.css',
  'games/race/js/app.js',
  'games/race/js/game.js',
  'games/race/js/art.js',
  'games/race/js/say.js',
  'games/race/data/cards.txt',
  'games/race/data/surprises.txt',
  'games/race/data/words.txt',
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
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(e.request); } catch (error) {
      // Offline and unknown: go to the home page.
      if (e.request.mode === 'navigate') return Response.redirect(self.registration.scope);
      throw error;
    }
  })());
});

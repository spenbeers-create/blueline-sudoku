/* Offline support: keeps the app on the phone so it opens without internet.
   Bump VERSION on every release so phones pick up the new files. */
const VERSION = 'blueline-3.4.0';
const KEEP = ['blueline-runtime', 'blueline-data'];
const SHELL = [
  './',
  './index.html',
  './css/app.css',
  './css/games.css',
  './css/tv.css',
  './js/engine.js',
  './js/app.js',
  './js/ui.js',
  './js/firebase-config.js',
  './js/online.js',
  './js/games/four.js',
  './js/games/chess.js',
  './js/games/eights.js',
  './js/games/lucky.js',
  './js/games/checkers.js',
  './js/games/drop.js',
  './js/games/loot.js',
  './js/games/ships.js',
  './js/games/rounds.js',
  './js/games/moreless-data.js',
  './js/games/moreless.js',
  './js/games/measure-data.js',
  './js/games/measure-art.js',
  './js/games/measure.js',
  './js/games/words.js',
  './js/games/fuse-prompts.js',
  './js/games/fuse.js',
  './js/games/press-data.js',
  './js/games/press.js',
  './js/games/imposter-data.js',
  './js/games/imposter.js',
  './js/art.js',
  './js/auto.js',
  './js/rooms.js',
  './js/games/fuse-view.js',
  './js/games/lucky-view.js',
  './js/games/measure-view.js',
  './js/games/imposter-view.js',
  './js/games/press-art.js',
  './js/games/press-view.js',
  './js/games/eights-view.js',
  './js/games/moreless-view.js',
  './js/games/words-view.js',
  './js/games/drop-view.js',
  './js/games/loot-view.js',
  './js/games/ships-view.js',
  './js/games/board.js',
  './js/games/four-view.js',
  './js/games/checkers-view.js',
  './js/games/chess-view.js',
  './js/match.js',
  './js/menus/fuse-menu.js',
  './js/menus/lucky-menu.js',
  './js/menus/quiz-menu.js',
  './js/menus/imposter-menu.js',
  './js/menus/press-menu.js',
  './js/menus/eights-menu.js',
  './js/menus/words-menu.js',
  './js/menus/drop-menu.js',
  './js/menus/loot-menu.js',
  './js/menus/ships-menu.js',
  './js/menus/four-menu.js',
  './js/menus/checkers-menu.js',
  './js/menus/chess-menu.js',
  './js/sudoku-room.js',
  './js/games/words-tv.js',
  './js/games/sudoku-tv.js',
  './js/tv.js',
  './js/hub.js',
  './js/worker.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];
// Fonts, online play and the join code's QR picture.
const RUNTIME_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com', 'cdnjs.cloudflare.com'];

self.addEventListener('install', e => {
  // Straight from the server: a copy the browser kept from the last version would leave
  // old and new files mixed together.
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('blueline-') && k !== VERSION && !KEEP.includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => { if (e.data === 'skip-waiting') self.skipWaiting(); });

function saveAndServe(cacheName, req) {
  return caches.open(cacheName).then(async cache => {
    const hit = await cache.match(req);
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    }).catch(() => hit);
    return hit || net;
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    // Big word lists download the first time they're needed, then stay on the phone.
    if (url.pathname.includes('/data/')) { e.respondWith(saveAndServe('blueline-data', req)); return; }
    // App files: answer from the installed copy, fall back to the network.
    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then(hit => {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html').then(page => page || fetch(req));
        return fetch(req);
      })
    );
    return;
  }

  if (RUNTIME_HOSTS.includes(url.hostname)) {
    // Use the saved copy, refresh it in the background.
    e.respondWith(saveAndServe('blueline-runtime', req));
  }
});

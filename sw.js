/* =========================================================================
   sw.js — service worker (Phase 2f: the app can be installed on a phone)
   -------------------------------------------------------------------------
   Only SearchLens's own files (this folder) are handled:
     - network first: the newest file from the server is used, so nobody
       gets stuck on an old version;
     - no network: the copy saved the last time is used, so the page still
       opens offline.
   Requests to other sites (the 8 sources' APIs, fonts) are not touched and
   never saved here: the app keeps its own short cache of the sources' answers
   (js/cache.js).

   A new version of this file (VERSION changed) waits until the page says
   "update" (the "New version ready · Reload" notice), then takes over.
   ========================================================================= */
'use strict';

// Change this on every release: the browser then sees a new service worker and the
// page shows "New version ready · Reload".
const VERSION = '2026-12-11-v1.6';
const CACHE = 'searchlens-site-' + VERSION;

// Saved when installed, so the first offline visit works too
const FILES = [
  './', 'index.html', 'manifest.json', 'css/style.css',
  'assets/favicon.svg', 'assets/logo.svg', 'assets/icons/icon-192.png', 'assets/icons/apple-touch-icon.png',
  'js/theme.js', 'js/lang/en.js', 'js/lang/tr.js', 'js/i18n.js', 'js/ranking.js', 'js/bm25.js', 'js/sources.js',
  'js/insights.js', 'js/drawer.js', 'js/menu.js', 'js/share.js', 'js/retry.js', 'js/cache.js', 'js/stream.js',
  'js/pwa.js', 'js/judge.js', 'js/senses.js', 'js/preview.js', 'js/stats.js', 'js/measure.js', 'js/compare.js', 'js/csv.js', 'js/images.js', 'js/videos.js', 'js/voice.js', 'js/speak.js', 'js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))));
});

self.addEventListener('activate', (event) => {
  // Remove the copies of older versions
  event.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k.startsWith('searchlens-site-') && k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

// The page asks the waiting version to take over ("Reload")
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  // Not ours (APIs of the sources, fonts) → the browser handles it as usual, nothing saved
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // "no-cache": ask the server whether the file changed (cheap when it did not)
      // (a page request cannot be copied with new options, so it is rebuilt from its address)
      const fresh = req.mode === 'navigate'
        ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })
        : new Request(req, { cache: 'no-cache' });
      const res = await fetch(fresh);
      // Saved without "?q=...": one copy per file, not one per search
      if (res.ok && res.type === 'basic' && !res.redirected) cache.put(url.origin + url.pathname, res.clone());
      return res;
    } catch (e) {
      // Offline: the saved copy. A page address with ?q=... → the saved page
      const hit = await cache.match(url.origin + url.pathname);
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const page = await cache.match('./') || await cache.match('index.html');
        if (page) return page;
      }
      throw e;
    }
  })());
});

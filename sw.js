/* Lets the game open without a connection. Always prefers the newest version when online. */
var NAME = 'through-the-trees';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) {
    if (r.ok) { var c = r.clone(); e.waitUntil(caches.open(NAME).then(function (k) { return k.put(e.request, c); })); }
    return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});

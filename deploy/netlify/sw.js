// Turntail Rangers web copy.
// The loading page (index.html) saves each game build on this device once, in the "turntail-builds"
// store. This worker answers visits to a build folder such as /b1c/ from that saved copy, so the
// game is downloaded only once. Anything else, or a build not saved yet, goes to the network as usual.
var BUILD_PATH = /^\/b[0-9][0-9a-z-]*\/$/;

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET" || req.mode !== "navigate") return;
  if (!BUILD_PATH.test(new URL(req.url).pathname)) return;
  event.respondWith(
    caches
      .open("turntail-builds")
      .then(function (store) {
        return store.match(req.url, { ignoreSearch: true });
      })
      .then(function (saved) {
        return saved || fetch(req);
      })
      .catch(function () {
        return fetch(req);
      })
  );
});

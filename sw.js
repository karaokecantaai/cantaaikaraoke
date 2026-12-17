var C = "cantaai-v77";
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(C).then(function (c) {
    return Promise.all(["app.html", "tv.html", "admin.html", "jurado1.webp","jurado2.webp","jurado3.webp","jurado4.webp","jurado5.webp","jurado6.webp","jurado7.webp","jurado8.webp", "icon-192.png", "logo-cantaai.png", "stories-btn.png", "tv-192.png", "adm-192.png"].map(function (u) {
      return c.add(u).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(function (res) {
    var cp = res.clone();
    caches.open(C).then(function (c) { c.put(r, cp); });
    return res;
  }).catch(function () {
    return caches.match(r).then(function (m) { return m || caches.match("app.html"); });
  }));
});

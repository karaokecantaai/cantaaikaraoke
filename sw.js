var C = "cantaai-v142";
var ARQUIVOS = ["app.html", "tv.html", "admin.html", "jurado1.webp", "jurado2.webp", "jurado3.webp", "jurado4.webp", "jurado5.webp", "jurado6.webp", "jurado7.webp", "jurado8.webp", "icon-192.png", "logo-cantaai.png", "stories-btn.png", "tv-192.png", "adm-192.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(C).then(function (c) {
    return Promise.all(ARQUIVOS.map(function (u) {
      return c.add(new Request(u, { cache: "reload" })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Cache-first com atualizacao em segundo plano (stale-while-revalidate):
// abre na hora do cache do aparelho e busca a versao nova sem travar a abertura.
// A versao nova entra na proxima abertura.
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  if (r.headers.get("range")) return; // video/audio parcial: rede direta
  // v142: telas HTML sempre da rede primeiro (versao nova entra na hora, sem cache velho)
  if (r.mode === "navigate" || /\.(html)$/.test(new URL(r.url).pathname)) {
    e.respondWith(fetch(r).then(function (res) {
      if (res && res.ok) { var cp = res.clone(); caches.open(C).then(function (c) { c.put(r, cp); }); }
      return res;
    }).catch(function () { return caches.match(r, { ignoreSearch: true }).then(function (c) { return c || caches.match("app.html"); }); }));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: r.mode === "navigate" }).then(function (cached) {
    var rede = fetch(r).then(function (res) {
      if (res && res.ok && res.type === "basic") {
        var cp = res.clone();
        caches.open(C).then(function (c) { c.put(r, cp); });
      }
      return res;
    });
    if (cached) {
      e.waitUntil(rede.catch(function () {})); // atualiza o cache sem segurar a tela
      return cached;
    }
    return rede.catch(function () {
      return caches.match("app.html");
    });
  }));
});

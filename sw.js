var C = "cantaai-v176";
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
  // v145: tudo cache-first com atualizacao em segundo plano — o app
  // abre na hora do aparelho e a versao nova entra na proxima abertura
  // (por isso fechar e reabrir 2 vezes apos subir pacote novo).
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

// v173: notificacao no celular com o app fechado (Web Push)
self.addEventListener("push", function (e) {
  var dados = { titulo: "CantaAí Karaokê", texto: "Você tem uma novidade no CantaAí.", url: "app.html#notificacoes" };
  try { if (e.data) dados = Object.assign(dados, e.data.json()); } catch (err) {}
  e.waitUntil(self.registration.showNotification(dados.titulo || "CantaAí Karaokê", {
    body: dados.texto || "",
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: dados.tag || "cantaai",
    renotify: true,
    data: { url: dados.url || "app.html#notificacoes" }
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var destino = new URL((e.notification.data && e.notification.data.url) || "app.html#notificacoes", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (lista) {
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].url.indexOf("app.html") !== -1 && "focus" in lista[i]) {
        if ("navigate" in lista[i]) lista[i].navigate(destino).catch(function () {});
        return lista[i].focus();
      }
    }
    return clients.openWindow(destino);
  }));
});
self.addEventListener("pushsubscriptionchange", function (e) {
  // assinatura trocou/expirou: o app renova ao abrir o sininho e tocar em ativar
  e.waitUntil(Promise.resolve());
});

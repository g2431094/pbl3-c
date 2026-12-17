// 一度開いたページをスマホに保存しておき、つながらないときは保存したものを表示する。
// ページを更新したときは、つながれば新しい方が表示されて保存も入れかわる。
var CACHE = 'links-v1';

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(['./']); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  var fromCache = function () {
    return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('./'); });
  };

  // まずネットから取りに行き、3秒たっても返事がなければ保存したものを表示する
  var net = fetch(req).then(function (res) {
    if (res.ok) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
    }
    return res;
  });
  var timeout = new Promise(function (resolve) {
    setTimeout(function () { fromCache().then(function (r) { if (r) resolve(r); }); }, 3000);
  });

  e.respondWith(
    Promise.race([net.catch(fromCache), timeout])
  );
});

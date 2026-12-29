/**
 * sw.js — Service Worker Family Finance Pro
 * Hanya meng-cache aset statis lokal agar navigasi instan & hemat kuota.
 * Permintaan ke API Google Apps Script TIDAK PERNAH di-cache oleh Service Worker.
 */
var SW_VER = 'ffp-v1.0.0';
var ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/config.js',
  './js/ikon.js',
  './js/charts.js',
  './js/api.js',
  './js/demo.js',
  './js/pages.js',
  './js/app.js',
  './manifest.json'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SW_VER).then(function (cache) { return cache.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== SW_VER; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  if (req.url.indexOf('script.google.com') !== -1 || req.url.indexOf('script.googleusercontent.com') !== -1) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).catch(function () { return caches.match('./index.html'); })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (cached) {
      var net = fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var clone = res.clone();
          caches.open(SW_VER).then(function (c) { c.put(req, clone); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || net;
    })
  );
});

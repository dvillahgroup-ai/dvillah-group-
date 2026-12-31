const VERSION = 'dvillah-v1';
const SHELL = [
  './', './index.html', './offline.html', './manifest.json',
  './css/variables.css', './css/base.css', './css/components.css', './css/layout.css',
  './js/app.js', './js/router.js', './js/config.js', './js/firebase-sdk.js', './js/firebase-init.js',
  './js/core/state.js', './js/core/ui.js', './js/core/format.js', './js/core/validators.js', './js/core/guard.js',
  './js/auth/auth.js', './js/auth/authViews.js', './js/auth/profile.js', './js/shared/shell.js',
  './assets/img/logo.svg', './assets/icons/icon-192.png', './assets/icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const sdk = url.hostname === 'www.gstatic.com' && url.pathname.includes('/firebasejs/');
  if (!sameOrigin && !sdk) return; // never touch Firestore/Auth network calls

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html').then((r) => r || caches.match('./offline.html'))));
    return;
  }
  e.respondWith(
    caches.match(req).then((cached) => {
      const net = fetch(req).then((res) => {
        if (res && res.status === 200) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});

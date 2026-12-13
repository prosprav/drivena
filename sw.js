// Bump VERSION after changing any file so phones pick up the update.
const VERSION = 'v6';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'scenarios.json', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'qr.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});

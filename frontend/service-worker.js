const CACHE_NAME = 'medicore-offline-v2';
const urlsToCache = ['./', './index.html', './styles.css', './app.js', './manifest.json'];

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache)));
    self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
    // API requests go to the local MediCore server. The local server/database
    // must remain running; caching HTML alone cannot save clinical records.
    if (new URL(event.request.url).pathname.startsWith('/api/')) return;
    event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name)))));
    self.clients.claim();
});

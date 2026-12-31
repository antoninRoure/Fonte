// Garde l'app disponible hors ligne. Change VERSION à chaque mise à jour des fichiers.
const VERSION = 'fonte-5';
const FICHIERS = ['./', 'index.html', 'style.css', 'app.js', 'data.js', 'fiches.js', 'figures.js', 'import.js', 'coros.js', 'programmes.js', 'recettes.js', 'ciqual.js', 'gardes.js', 'zxing.js', 'zxing_reader.wasm', 'archivo.woff2', 'manifest.json', 'icone-180.png', 'icone-192.png', 'icone-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('fonte-') && x !== VERSION).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});

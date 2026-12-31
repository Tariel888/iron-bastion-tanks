const CACHE_NAME = 'iron-bastion-v3.1.0';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './privacy.html',
  './src/style.css',
  './src/i18n.js',
  './src/sdk/platform.js',
  './src/audio/sound.js',
  './src/config/nations.js',
  './src/config/progression.js',
  './src/config/tanks.js',
  './src/config/maps.js',
  './src/config/worldMap.js',
  './src/ui/worldMapView.js',
  './src/game/renderer.js',
  './src/game/engine.js',
  './src/net/lanClient.js',
  './src/main.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Never cache LAN API or WebSocket endpoints
  if (url.pathname.startsWith('/api/') || url.pathname === '/ws') {
    event.respondWith(
      fetch(req).catch(() =>
        new Response(JSON.stringify({ offline: true, urls: [], rooms: [] }), {
          headers: { 'Content-Type': 'application/json' }
        })
      )
    );
    return;
  }

  // Network-first for HTML/JS/CSS during updates, falling back cleanly to cache when offline!
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});

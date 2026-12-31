// Guarda la página para que abra sin internet. Con conexión coge la última versión; si la conexión va mal, no espera más de 4 segundos.
// el nombre cambia con cada versión (y el mismo en js/offline.js): al activarse, se borran las cachés de antes
const C = 'mus-ss26-2.2',
  F = [
    './',
    'app.webmanifest',
    'icons/icon-180.png',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png',
    'data/cities.json',
    'css/fonts.css',
    'css/base.css',
    'css/tournament.css',
    'css/rules.css',
    'css/scoreboard.css',
    'css/match.css',
    'css/history.css',
    'css/dialogs.css',
    'css/home.css',
    'css/cuenta.css',
    'fonts/alfa-slab-one-400.woff2',
    'fonts/rubik-400.woff2',
    'fonts/rubik-500.woff2',
    'fonts/rubik-700.woff2',
    'js/offline.js',
    'js/state.js',
    'js/bracket.js',
    'js/groups.js',
    'js/storage.js',
    'js/grupo.js',
    'js/tournament.js',
    'js/scoring.js',
    'js/scoreboard.js',
    'js/match-setup.js',
    'js/photos.js',
    'js/cities.js',
    'js/map-data.js',
    'js/map.js',
    'js/records.js',
    'js/stats.js',
    'js/people.js',
    'js/results.js',
    'js/history.js',
    'js/app.js',
    'js/home.js',
    'js/cuenta.js',
    'js/nube.js',
    'js/firebase-13.5.1/firebase-app.js',
    'js/firebase-13.5.1/firebase-auth.js',
    'js/firebase-13.5.1/firebase-firestore-lite.js',
    'js/firebase-13.5.1/firebase-firestore.js',
    'js/android.js',
    'js/counter.js',
  ];
const tope = (p, ms) =>
  Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('tarda')), ms))]);
const guarda = (q, r) => caches.open(C).then((c) => c.put(q, r));
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    Promise.all(
      F.map((f) =>
        tope(
          fetch(f).then((r) => (r.ok ? guarda(f, r) : 0)),
          6000,
        ).catch(() => {}),
      ),
    ),
  );
});
// solo las cachés de esta app: en github.io la misma web la comparten otros proyectos
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((l) => Promise.all(l.filter((k) => k.startsWith('mus-ss26') && k !== C).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const red = fetch(e.request).then((r) => {
    if (r.ok) e.waitUntil(guarda(e.request, r.clone()));
    return r;
  });
  e.respondWith(
    caches
      .open(C)
      .then((k) =>
        k.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? k.match('./') : undefined)),
      )
      .then((c) =>
        c
          ? tope(red, 4000)
              .then((r) => (r.ok ? r : c))
              .catch(() => c)
          : red,
      ),
  );
});

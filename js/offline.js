// Instala el modo sin internet.
if ('serviceWorker' in navigator) {
  const N = navigator.serviceWorker,
    pon = () => N.register('sw.js').catch(() => {});
  /* se instala con la página ya cargada; si una recarga lo dejó a medias, se quita y se pone otra vez */
  addEventListener('load', () =>
    setTimeout(async () => {
      const viejo = await N.getRegistration().catch(() => {}),
        roto = viejo && !viejo.active;
      await pon();
      if (roto)
        setTimeout(async () => {
          const r = await N.getRegistration();
          if (r && !r.active) {
            await r.unregister();
            pon();
          }
        }, 4000);
    }, 300),
  );
  /* repasa que está todo guardado para abrir sin internet, por si la primera vez se cortó */
  addEventListener('load', () =>
    setTimeout(
      () =>
        caches
          .open('mus-ss26-2.2')
          .then((c) =>
            [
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
            ].forEach((f) =>
              c
                .match(f)
                .then((r) => r || c.add(f))
                .catch(() => {}),
            ),
          )
          .catch(() => {}),
      2500,
    ),
  );
}

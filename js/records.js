// Historial de partidas.

// Historial: una ficha por partida terminada. Se agrupa por nombre para poder juntar copias.
const KH = 'mus-historial',
  leeH = () => saneaH(lee(KH));
H = leeH();
const enLocal = () => mete(KH, H);
const gente = () => S.players.map((p) => p.n);
const guarda = (id, x) => {
  const y = H[id];
  if (x) {
    x.t = y?.t || Date.now();
    if (JSON.stringify(x) === JSON.stringify(y)) return;
    H[id] = x;
  } else {
    if (!y) return;
    delete H[id];
  }
  if (!enLocal()) $('hme').textContent = 'Este navegador no deja guardar el historial.';
  historial();
};
const ficha = (p, c, w, cfg, mas) => ({
  t: 0,
  p,
  w,
  c: cfg,
  j: c.todo.map((x) => x.join('-')),
  o: c.od,
  l: c.lan,
  ...mas,
});
const archivaSuelta = () => {
  const c = cuenta(libre.l, reglas('libre')),
    q = libre.q || [];
  guarda(
    libre.id,
    c.win != null && q.flat().some(Boolean)
      ? ficha(
          q.map((x) => x.filter(Boolean)),
          c,
          c.win,
          reglas('libre'),
          { ...(libre.nom && { n: libre.nom }), ...(lim(libre.lu) && { lu: lim(libre.lu) }) },
        )
      : null,
  );
};
const archivaTorneo = (antes, acabado) => {
  const d = S.draw,
    vale = new Set();
  if (d)
    for (const [k, ro] of claves()) {
      const q = partida(k),
        w = d.w[k];
      if (w == null || !q.t.includes(w)) continue;
      const R = reglas(k),
        c = cuenta(logDe(k), R),
        id = 't' + d.id + '_' + k,
        i = q.t.indexOf(w);
      vale.add(id);
      guarda(
        id,
        ficha(
          q.t.map((x) => [name(S.pairs[x].a), name(S.pairs[x].b)]),
          c.win === i ? c : cuenta([]),
          i,
          R,
          {
            ...(tanteo(k, R) && { r: tanteo(k, R) }),
            ...(lim(S.lu) && { lu: lim(S.lu) }),
            tor: d.id,
            tn: nomT(),
            ro,
          },
        ),
      );
    }
  const pre = d?.id || (!acabado && antes);
  if (pre)
    Object.keys(H).forEach((id) => {
      if (id.startsWith('t' + pre + '_') && !vale.has(id)) guarda(id, null);
    });
};
let borrado = null;

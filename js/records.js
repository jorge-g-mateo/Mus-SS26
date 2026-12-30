// Historial de partidas.

// Historial: una ficha por partida terminada, con la gente por nombre. Solo en un grupo: sale de sus partidas
// en la nube (js/grupo.js). La partida rápida no se guarda en ningún historial.
H = GID ? hDe() : {};
const gente = () => S.players.map((p) => p.n);
const guarda = (id, x) => {
  if (!GID) return;
  const y = H[id];
  if (x) {
    x.t = y?.t || Date.now();
    if (JSON.stringify(x) === JSON.stringify(y)) return;
    H[id] = x;
  } else {
    if (!y) return;
    delete H[id];
  }
  cola(id, x);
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
// solo: la única partida que se archiva (en un grupo, la del torneo de otro que lleva este móvil)
const archivaTorneo = (antes, acabado, solo) => {
  const d = S.draw,
    vale = new Set();
  if (d)
    for (const [k, ro] of claves()) {
      if (solo && k !== solo) continue;
      const q = partida(k),
        w = d.w[k];
      if (w == null || !q.t.includes(w)) continue;
      const R = reglas(k),
        c = cuenta(logDe(k), R),
        id = 't' + d.id + '_' + k,
        i = q.t.indexOf(w);
      vale.add(id);
      if (d.e?.[k]) continue; // la cerró otro móvil del grupo: su ficha, con el punto a punto, la sube él
      guarda(
        id,
        ficha(
          q.t.map((x) => [name(S.pairs[x].a), name(S.pairs[x].b)]),
          c.win === i ? c : cuenta([]),
          i,
          R,
          {
            ...(tanteo(k, R) && { r: tanteo(k, R) }),
            ...(c.win !== i && d.r?.[k]?.w === w && d.r[k].v && { rv: d.r[k].v }),
            ...(lim(S.lu) && { lu: lim(S.lu) }),
            tor: d.id,
            tn: nomT(),
            ro,
          },
        ),
      );
    }
  if (solo) return d && !vale.has('t' + d.id + '_' + solo) && guarda('t' + d.id + '_' + solo, null);
  const pre = d?.id || (!acabado && antes);
  // en un grupo, las fichas que subió otro (sus partidas de este torneo) no se tocan desde aquí
  if (pre)
    Object.keys(H).forEach((id) => {
      if (id.startsWith('t' + pre + '_') && !vale.has(id) && (!GID || !NU.d[id] || NU.d[id].a === YO)) guarda(id, null);
    });
};
let borrado = null;

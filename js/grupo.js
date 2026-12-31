// Un grupo (?g=<id>): la app de siempre (torneo, partida, historial), con las partidas en la nube.
// En el móvil se guardan el grupo (mus-gdoc:<id>) y sus partidas tal como están en la nube, con lo que falta por
// subir (mus-nube:<id>). El historial (H) se monta con eso al abrir, con los nombres de ahora: en la nube cada ficha
// lleva también los ID de los jugadores (pi), así que un nombre se cambia en un solo sitio.
// En Firestore: grupos/{id}/dias/{aaaammdd}, una ficha por partida, y grupos/{id}/torneos/{id}, el cuadro de cada
// torneo (firebase/MODELO.md). El torneo lo lleva el móvil que lo creó; cada partida, el móvil que la coge (paso 5).
const KG = kL('mus-gdoc'),
  KN = kL('mus-nube'),
  YO = GID ? lee('mus-cuenta')?.uid || '' : '';
// lo guardado de un grupo (también lo usa Jugar online para las estadísticas del perfil)
const saneaN = (n) => {
  n = esObj(n) ? n : {};
  const de = (o, ok) =>
    Object.fromEntries(Object.entries(esObj(o) ? o : {}).filter(([, x]) => esObj(x) && ok(x)));
  return {
    v: +n.v || 0, // la hora del último cambio del grupo ya bajado
    t: +n.t || 0, // la del día más nuevo bajado
    d: de(n.d, (f) => texto(f.a) && texto(f.d) && texto(f.dia)), // las fichas en la nube: {a, d, x, dia}
    c: de(n.c, (c) => texto(c.dia) && (c.e === null || texto(c.e))), // por subir: {dia, e}; e null, borrarla
    vt: +n.vt || 0, // la hora del último cambio en torneos ya bajado
    tt: +n.tt || 0, // la del torneo más nuevo bajado
    // los torneos en la nube: {o, d, m, fin, x, t}
    to: Object.fromEntries(
      Object.entries(de(n.to, (x) => texto(x.o) && (x.x || texto(x.d)))).map(([t, x]) => [t, { ...x, m: saneaMs(x.m) }]),
    ),
    tq: de(n.tq, (x) => texto(x.d)), // por subir: el cuadro del torneo de este móvil, {d, fin, x}
    // por subir: lo apuntado en las partidas de los torneos, {t, k, e}; e null, soltarla del todo
    mq: de(n.mq, (q) => texto(q.t) && texto(q.k) && (q.e === null || !!saneaMs({ [q.k]: q.e })[q.k])),
    l: +n.l || 0, // cuándo se miró por última vez en la nube (aquí o en Jugar online)
    // las partidas sueltas en juego en el grupo, como se bajaron: {uid: {i, d, t}}
    sv: Object.fromEntries(Object.entries(de(n.sv, (x) => texto(x.i) && texto(x.d))).map(([k, x]) => [k, { i: x.i, d: x.d, t: +x.t || 0 }])),
    mi: texto(n.mi) ? n.mi : '', // el id de la que puso este móvil en la nube
  };
};
// cada partida de un torneo en la nube, m[k]: {lk, f, d} (quién la lleva, si está cerrada y cómo va, en texto)
const saneaMs = (m) =>
  Object.fromEntries(
    Object.entries(esObj(m) ? m : {})
      .filter(
        ([k, x]) =>
          /^(t|g?\d+)_\d+$/.test(k) &&
          esObj(x) &&
          (x.lk == null || texto(x.lk)) &&
          (x.d == null || typeof x.d === 'string'),
      )
      .map(([k, x]) => [k, { ...(x.lk && { lk: x.lk }), ...(x.f === true && { f: true }), ...(x.d && { d: x.d }) }]),
  );
let GD = (GID && lee(KG)) || {},
  NU = saneaN(GID && lee(KN));
GD = { n: texto(GD.n) ? GD.n : 'Grupo', a: GD.a || '', j: esObj(GD.j) ? GD.j : {}, m: esObj(GD.m) ? GD.m : {}, ...(Number.isInteger(GD.fv) && { fv: GD.fv }) };
const guardaN = () => mete(KN, NU);
const diaDe = (t) => new Date(t).toLocaleDateString('sv').replace(/-/g, '');
const idDe = (n) => Object.keys(GD.j).find((k) => GD.j[k].n === n) || S.players.find((p) => p.n === n)?.id || '';
// de la nube al historial, con los nombres de ahora (si el jugador ya no está, el que tenía)
const deNube = (txt, j = GD.j) => {
  try {
    const x = JSON.parse(txt),
      pi = x.pi;
    delete x.pi;
    if (Array.isArray(pi) && Array.isArray(x.p))
      x.p = x.p.map((q, i) => (Array.isArray(q) ? q.map((n, k) => j[pi[i]?.[k]]?.n || n) : q));
    return x;
  } catch (e) {
    return null;
  }
};
const aNube = (x) => JSON.stringify({ ...x, pi: x.p.map((q) => q.map(idDe)) });
// el historial: lo de la nube y lo que falta por subir (nu y j, los de otro grupo, para el perfil)
const hDe = (nu = NU, j = GD.j) => {
  const h = {};
  for (const [id, f] of Object.entries(nu.d)) if (!f.x) h[id] = deNube(f.d, j);
  for (const [id, c] of Object.entries(nu.c))
    if (c.e) h[id] = deNube(c.e, j);
    else delete h[id];
  return saneaH(h);
};
// lo llama guarda() (js/records.js) con cada partida nueva, cambiada o borrada
const cola = (id, x) => {
  const f = NU.d[id];
  if (x) NU.c[id] = { dia: f?.dia || diaDe(x.t), e: aNube(x) };
  else if (f && !f.x) NU.c[id] = { dia: f.dia, e: null };
  else delete NU.c[id];
  guardaN();
  sube();
};
// ---------- Torneos ----------
// El de este móvil va a la nube con su id y el principio del UID de quien lo crea, para que no choquen
const tId = (id) => id + YO.slice(0, 10);
// el cuadro para la nube: sin el punto a punto (se queda en el móvil), con cómo quedó cada partida acabada, los
// nombres de ahora por si alguien deja el grupo, y cuántas partidas van, para la lista de los demás
const tTexto = () => {
  const d = S.draw,
    r = { ...d.r },
    ids = S.pairs.flatMap((q) => [q.a, q.b]);
  for (const [k] of claves()) {
    const w = d.w[k],
      q = partida(k),
      t = w != null && q?.t.includes(w) && r[k]?.w !== w && tanteo(k, reglas(k));
    if (t) r[k] = { w, l: t[1 - q.t.indexOf(w)] };
  }
  const { m, ...dr } = d;
  return JSON.stringify({
    pairs: S.pairs,
    draw: { ...dr, r },
    n: Object.fromEntries(ids.map((id) => [id, name(id)])),
    ...Object.fromEntries(['nom', 'lu', 'cuota', 'cfg', 'tp', 'fg'].filter((k) => S[k] != null).map((k) => [k, S[k]])),
    h: claves().filter(([k]) => d.w[k] != null).length,
    tot: totalP(),
  });
};
// lo llama change() (js/storage.js): si el torneo de este móvil ha cambiado, a la cola para subirlo.
// antes: el id del torneo que había; si se ha quitado sin acabar (deshacer el sorteo, nuevo), se marca borrado.
const tCola = (antes, acabado, wA) => {
  if (!YO || MIRA) return;
  const d = S.draw,
    q = JSON.stringify([NU.tq, NU.mq]);
  if (antes && antes !== d?.id && !acabado) {
    const t = tId(antes);
    if (NU.to[t]) NU.tq[t] = { d: NU.to[t].d, x: true };
    else delete NU.tq[t];
  }
  if (d) {
    const t = tId(d.id),
      y = NU.tq[t] || NU.to[t],
      txt = tTexto(),
      fin = win(rounds() - 1, 0) != null;
    if (!y || y.x || y.d !== txt || !!y.fin !== fin) NU.tq[t] = { d: txt, ...(fin && { fin: true }) };
    mSync(t, wA);
  }
  if (JSON.stringify([NU.tq, NU.mq]) === q) return;
  guardaN();
  sube();
};
// ---------- Torneos en varios móviles (paso 5) ----------
// Cada partida la puede llevar un móvil distinto. En la nube, m[k] = {lk, f, d}: quién la lleva, si está cerrada y
// cómo va (en texto: las parejas t, los juegos acabados j, sus reglas c y, al cerrarla, quién ganó w y el resultado
// r, como uno a mano). El punto a punto se queda en el móvil que juega: m se sube al coger la partida, al acabar
// cada juego y al cerrarla. Quien organiza mete en su cuadro lo que cierran los demás y lo sube con lo suyo.
const KJ = kL('mus-juega');
// la partida del torneo de otro que lleva este móvil: {t, k, x (su marcador), c (sus reglas), R (todas sus reglas)}
let JG = GID ? lee(KJ) : null;
if (!esObj(JG) || !texto(JG.t) || !texto(JG.k) || !esObj(JG.x)) JG = null;
else {
  JG.x.l = saneaLog(JG.x.l);
  if (!saneaR(JG.c)) delete JG.c;
}
// lo apuntado en las partidas del torneo t, con lo que falta por subir encima
const mDe = (t) => {
  const m = { ...NU.to[t]?.m };
  for (const q of Object.values(NU.mq)) if (q.t === t) q.e ? (m[q.k] = q.e) : delete m[q.k];
  return m;
};
const igualM = (a, b) => (a?.lk || '') === (b?.lk || '') && !!a?.f === !!b?.f && (a?.d || '') === (b?.d || '');
const ponM = (t, k, e) => (NU.mq[t + '|' + k] = { t, k, e });
const quienP = (u) => GD.j[GD.m[u]]?.n || 'alguien que ya no está';
// los juegos acabados, como anotaciones del marcador: así otro móvil sigue una partida soltada a medias
const siembra = (j) => (j || []).flatMap(([a, b]) => (a > b ? ['1:' + b, '0:' + a] : ['0:' + a, '1:' + b]));
// cómo va la partida k (en S), para la nube
const entrada = (k) => {
  const q = partida(k),
    R = reglas(k),
    w = S.draw.w[k],
    e = { t: q.t, j: cuenta(logDe(k), R).todo };
  if (S.draw.c?.[k]) e.c = S.draw.c[k];
  if (w != null) {
    const x = tanteo(k, R),
      v = S.draw.r?.[k]?.w === w && S.draw.r[k].v;
    e.w = w;
    if (x) e.r = { w, l: x[1 - q.t.indexOf(w)], ...(v && { v }) };
  }
  return JSON.stringify(e);
};
// y al revés: lo que llega de la nube, revisado (n parejas)
const leeE = (txt, n) => {
  try {
    const e = JSON.parse(txt),
      ix = (x) => Number.isInteger(x) && x >= 0 && x < n,
      pt = (x) => Number.isInteger(x) && x >= 0 && x <= 40;
    if (!Array.isArray(e.t) || e.t.length !== 2 || !e.t.every(ix) || e.t[0] === e.t[1]) return null;
    const o = { t: e.t, j: (Array.isArray(e.j) ? e.j : []).filter((g) => Array.isArray(g) && g.length === 2 && g.every(pt)) };
    if (saneaR(e.c)) o.c = saneaR(e.c);
    if (e.t.includes(e.w)) {
      o.w = e.w;
      const r = e.r;
      if (esObj(r) && r.w === e.w && Number.isInteger(r.l) && r.l >= 0 && r.l < 4)
        o.r = { w: r.w, l: r.l, ...(vacasOk(r.v) && { v: r.v }) };
    }
    return o;
  } catch (er) {
    return null;
  }
};
// cómo va, sin los puntos: «juegos 2-1» o «vacas 1-0, juegos 2-1»
const progreso = (x) => {
  const e = x?.d && leeE(x.d, S.pairs.length);
  if (!e?.j.length) return '';
  const R = { ...reglas('t'), ...e.c },
    c = cuenta(siembra(e.j), R),
    g = Math.max(...c.g) >= R.j ? [0, 0] : c.g;
  return (R.v > 1 ? 'vacas ' + c.vs.join('-') + ', ' : '') + 'juegos ' + g.join('-');
};
// Mete en el cuadro de S las partidas cerradas en m que aún no tiene, en orden (grupos, rondas, tercer puesto),
// y, si se dice, la que lleva este móvil (jg) con su marcador
const ordenK = (k) => (k[0] === 'g' ? -1 : k[0] === 't' ? 99 : parseInt(k));
const aplica = (m, jg) => {
  const d = S.draw;
  let cr = !d.gr;
  for (const k of [...new Set([...Object.keys(m), ...(jg ? [jg.k] : [])])].sort((a, b) => ordenK(a) - ordenK(b))) {
    if (k[0] !== 'g' && !cr) (cr = true), cuadra(); // acabados los grupos, los cruces
    const q = partida(k);
    if (!q) continue;
    if (jg?.k === k) {
      if (jg.x.a !== q.t[0] || jg.x.b !== q.t[1]) continue;
      d.m = { ...d.m, [k]: jg.x };
      if (jg.c) d.c = { ...d.c, [k]: jg.c };
      const c = cuenta(jg.x.l, reglas(k));
      if (c.win != null) d.w[k] = q.t[c.win];
      continue;
    }
    const x = m[k],
      e = x?.f && x.d && leeE(x.d, S.pairs.length);
    if (!e || e.w == null || d.w[k] != null || e.t[0] !== q.t[0] || e.t[1] !== q.t[1]) continue;
    d.w[k] = e.w;
    if (e.r) d.r = { ...d.r, [k]: e.r };
    if (e.c) d.c = { ...d.c, [k]: e.c };
    d.e = { ...d.e, [k]: x.lk || '?' }; // la jugó otro móvil: su ficha la sube él
    if (d.m?.[k]) delete d.m[k];
  }
  if (!cr) cuadra();
};
// quien organiza: lo apuntado en su cuadro va también a m en las partidas que ya están ahí (las que se han cogido):
// al jugarlas aquí, cómo van y, al acabar, cerradas; si borra un resultado, se borra también allí
const mSync = (t, wA = {}) => {
  if (!NU.to[t] && !NU.tq[t]) return;
  const m = mDe(t);
  for (const k of new Set([...claves().map(([k]) => k), ...Object.keys(m)])) {
    const x = m[k],
      w = S.draw.w[k];
    if ((x?.lk && x.lk !== YO && !x.f) || S.draw.e?.[k]) continue; // la lleva otro, o la cerró otro y ya está
    let e;
    if (w == null && wA[k] != null) e = null;
    else if (!partida(k)) {
      if (x?.lk !== YO || x.f) continue;
      e = null;
    } else if (w != null) {
      if (!x && !logDe(k).length) continue;
      e = { lk: x?.lk || YO, f: true, d: entrada(k) };
    } else if (x?.lk === YO && logDe(k).length) e = { lk: YO, d: entrada(k) };
    else continue;
    if (e ? !igualM(x, e) : x) ponM(t, k, e);
  }
};
const mezcla = () => {
  if (MIRA || !S.draw || !YO) return;
  const m = Object.fromEntries(
    Object.entries(mDe(tId(S.draw.id))).filter(([k, x]) => x.f && x.lk !== YO && S.draw.w[k] == null),
  );
  if (Object.keys(m).length) change(() => aplica(m));
};
// la partida que lleva este móvil, ya cerrada y subida
const cerrada = () => {
  const x = NU.to[JG.t]?.m?.[JG.k];
  return !!x?.f && x.lk === YO && !NU.mq[JG.t + '|' + JG.k];
};
// se suelta cuando ya está cerrada y subida (al salir del cuadro), o si se la han quitado
const repasaJG = (salir) => {
  if (!JG || NU.mq[JG.t + '|' + JG.k]) return;
  const to = NU.to[JG.t],
    x = to?.m?.[JG.k];
  if (!to) return;
  const ya = x?.lk === YO && !to.x;
  if (ya && (!x.f || (!salir && !$('vmarcador').hidden))) return;
  JG = null;
  localStorage.removeItem(KJ);
  if (ya) return;
  // se la han quitado: si está en su marcador, vuelve al cuadro (sin eso, se quedaba en un marcador que ya no apunta)
  if (MIRA && !$('vmarcador').hidden) ver('torneo', 'mira');
  say(to.x ? 'Ese torneo se ha borrado.' : 'Quien organiza ha soltado tu partida: ya no la llevas en este móvil.');
};
// lo llama change() mientras se mira el torneo de otro: solo cuenta lo de la partida que lleva este móvil
const juegaC = (fn) => {
  const t = MIRA,
    k = JG?.t === t && JG.k;
  if (!k) return;
  if (cerrada()) return say('Esta partida ya está cerrada. Si hay que corregirla, lo hace quien organiza.');
  fn();
  if (!partida(k)) return;
  JG = { ...JG, x: S.draw.m?.[k] || JG.x, R: reglas(k), ...(S.draw.c?.[k] && { c: S.draw.c[k] }) };
  mete(KJ, JG);
  render();
  archivaTorneo(null, false, k); // su ficha, con el punto a punto: la sube este móvil
  const e = { lk: YO, ...(S.draw.w[k] != null && { f: true }), d: entrada(k) };
  if (igualM(mDe(t)[k], e)) return;
  ponM(t, k, e);
  guardaN();
  sube();
};
// si otro móvil lleva la partida k, por qué no se puede tocar
const ocupada = (k) => {
  const x = mDe(MIRA || tId(S.draw.id))[k];
  return x?.lk && x.lk !== YO && !x.f ? 'Esa partida la lleva ' + quienP(x.lk) + '.' : '';
};
// Coger la partida k para llevarla en este móvil y seguir con va. En el torneo de otro, hace falta conexión: las
// reglas solo dejan coger una libre. Quien organiza la coge sin esperar (sin conexión, se sube al volver)
const coge = async (k, va) => {
  const t = MIRA || tId(S.draw.id),
    x = mDe(t)[k] || {};
  if (ocupada(k)) return say(ocupada(k));
  if (!MIRA) {
    if (x.lk !== YO && (NU.to[t] || NU.tq[t])) {
      ponM(t, k, { lk: YO, ...(x.d && { d: x.d }) });
      const e = x.d && leeE(x.d, S.pairs.length),
        q = partida(k);
      if (e?.j.length && !logDe(k).length && e.t[0] === q.t[0] && e.t[1] === q.t[1])
        change(() => {
          S.draw.m = { ...S.draw.m, [k]: { a: q.t[0], b: q.t[1], l: siembra(e.j) } };
          if (e.c) S.draw.c = { ...S.draw.c, [k]: e.c };
        });
      guardaN();
      sube();
    }
    return va();
  }
  if (JG?.t === t && JG.k === k) return va();
  if (JG && !cerrada()) return say('Antes acaba la otra partida que llevas en este móvil.');
  if (!NB || !navigator.onLine) return say('Para coger una partida hace falta conexión.');
  say('Cogiendo la partida...');
  let y;
  try {
    y = await NB.cogePartida(GID, t, k);
  } catch (er) {
    return say(er.code === 'cogida' ? 'Esa partida ya la ha cogido otro móvil.' : 'No se ha podido coger. Prueba otra vez.');
  }
  NU.to[t] = { o: y.o, d: y.d, m: saneaMs(y.m), fin: !!y.fin, t: y.t };
  guardaN();
  say('');
  if (MIRA !== t) return;
  ponS(vista(t));
  const q = partida(k),
    e = q && leeE(y.m[k]?.d, S.pairs.length),
    ok = e && e.t[0] === q.t[0] && e.t[1] === q.t[1];
  if (!q) return render();
  JG = { t, k, x: { a: q.t[0], b: q.t[1], l: ok ? siembra(e.j) : [], n: mano() }, ...(ok && e.c && { c: e.c }) };
  JG.R = { ...reglas(k), ...JG.c };
  mete(KJ, JG);
  ponS(vista(t));
  render();
  va();
};
// soltar la partida que lleva otro móvil (por ejemplo, sin batería), para seguirla en otro: solo quien organiza.
// Pide un segundo toque. La partida vuelve a empezar de cero: lo que iba se apunta en persona (Jorge, 30-12-2026)
const libera = (b) => {
  if (!b.dataset.seg) {
    b.dataset.seg = 1;
    b.textContent = '¿Seguro?';
    setTimeout(() => b.isConnected && render(), 5000);
    return;
  }
  const t = MIRA || tId(S.draw.id),
    k = b.dataset.lib,
    x = mDe(t)[k];
  if (x) ponM(t, k, null);
  guardaN();
  sube();
  if (MIRA) ponS(vista(t));
  render();
};
// los botones de cada partida en un grupo (los pinta js/tournament.js): mar, el del marcador; res, el del resultado
const fuera = (k, w, em, mar, res) => {
  const t = MIRA || tId(S.draw.id),
    x = mDe(t)[k] || {},
    mia = JG?.t === t && JG.k === k;
  if (w != null) return MIRA || S.draw.e?.[k] ? res : mar + res; // jugada en otro móvil: solo el resultado
  if (x.lk && x.lk !== YO && !x.f && !mia) {
    const p = progreso(x);
    return (
      `<span class="j en">La lleva ${esc(quienP(x.lk))}${p ? ' · ' + p : ''}</span>` +
      // solo quien organiza: en su móvil o, si se le ha quedado sin batería, con su cuenta en otro
      (!MIRA || NU.to[MIRA]?.o === YO ? `<button class="j ac" data-lib="${k}">Liberar</button>` : '')
    );
  }
  if (!MIRA) return mar + res;
  return em ? res : `<button class="j ac" id="j${k}" data-j="${k}">${mia ? rotulo(k, w) : 'Jugar esta partida'}</button>`;
};
// Mirar el torneo de otro (o de otro móvil suyo): se pone en S solo mientras se ve, sin guardarlo ni tocarlo
let MIRA = '';
// con lo que han cerrado otros móviles y, si este lleva una de sus partidas, con su marcador
const vista = (t) => {
  try {
    const j = JSON.parse(NU.to[t].d),
      ids = [...new Set(j.pairs.flatMap((q) => [q.a, q.b]))],
      v = saneaS({ ...j, players: ids.map((id) => ({ id, n: GD.j[id]?.n || j.n?.[id] || '?' })) });
    if (v?.draw) {
      const S0 = S;
      S = v;
      try {
        aplica(mDe(t), JG?.t === t && JG);
      } finally {
        S = S0;
      }
    }
    return v;
  } catch (e) {
    return null;
  }
};
const ponS = (v) => {
  S = v;
  seen = S.draw ? S.draw.id : null; // sin la animación del sorteo ni la fiesta de los campeones
  shown = 99;
  clearInterval(timer);
  campeon = undefined;
};
const llevaT = (o) =>
  o === YO ? 'Lo llevas tú en otro móvil' : 'Lo lleva ' + (GD.j[GD.m[o]]?.n || 'alguien que ya no está');
const miraT = (t) => {
  const v = vista(t);
  if (!v?.draw) return;
  MIRA = t;
  ponS(v);
  document.documentElement.classList.add('mira');
  $('tmi').textContent = llevaT(NU.to[t].o) + '. Para llevar una partida en este móvil, toca «Jugar esta partida».';
  ver('torneo', 'mira');
};
// lo llama ver() al salir del cuadro
const deja = () => {
  MIRA = '';
  ponS(saneaS(lee(KEY)) || { players: [], pairs: [], draw: null });
  document.documentElement.classList.remove('mira');
  repasaJG(true);
};
// en Jugar, los torneos en marcha de los demás de la última semana: cuántas van, las que se están jugando (con
// juegos y vacas, sin los puntos) y, si este móvil lleva una, para seguirla. OTROS: si hay alguno
// Debajo, las partidas sueltas que juegan los demás. Un torneo sin cambios en 12 horas ya no impide crear otro
let OTROS = false;
const otrosT = () => {
  const mio = S.draw && !MIRA && tId(S.draw.id);
  OTROS = false;
  const h = Object.entries(NU.to)
      .filter(([t, x]) => t !== mio && x.d && !x.fin && !x.x && (x.t || 0) > Date.now() - 7 * 864e5)
      .map(([t, x]) => {
        const v = vista(t);
        if (!v?.draw) return '';
        const S0 = S,
          m = mDe(t);
        S = v;
        try {
          const ks = claves(),
            n = totalP(),
            ya = ks.filter(([k]) => v.draw.w[k] != null).length;
          if (win(rounds() - 1, 0) != null) return '';
          if ((x.t || 0) > Date.now() - 432e5) OTROS = true;
          const vivas = ks
            .filter(([k]) => v.draw.w[k] == null && m[k]?.lk && !m[k].f)
            .map(([k]) => {
              const p = progreso(m[k]);
              return `<p>En juego: ${partida(k).t.map((y) => esc(pn(y))).join(' contra ')}${p ? ', ' + p : ''}.</p>`;
            });
          return (
            `<h2>${esc(v.nom || 'Torneo')}</h2><p>${esc(llevaT(x.o))}. Jugadas: ${ya} de ${n}.</p>${vivas.join('')}` +
            (JG?.t === t && !cerrada() ? `<button data-t="${esc(t)}" data-k="${esc(JG.k)}">Seguir tu partida</button>` : '') +
            `<button data-t="${esc(t)}">Ver el cuadro</button>`
          );
        } finally {
          S = S0;
        }
      })
      .join('');
  const s = vivasS().map(([, x]) => {
    const e = leeS(x.d);
    return e ? `<p>${e.q.map((l) => esc(l.join(' y '))).join(' contra ')}, ${e.v > 1 ? 'vacas ' + e.vs.join('-') + ', ' : ''}juegos ${e.g.join('-')}.</p>` : '';
  });
  const ps = s.length
    ? '<h2>Partidas en juego</h2>' + s.join('') + (s.length >= 3 ? '<p>Ya hay 3: para empezar otra, espera a que acabe una.</p>' : '')
    : '';
  $('iot').hidden = !(h || ps);
  $('iot').innerHTML = h + ps;
};
// ---------- Partidas sueltas en juego (como mucho 3 a la vez en el grupo y una por cuenta; Jorge, 30-12-2026) ----------
// La de este móvil se ve en los demás: quién juega y cómo va, sin el marcador. Se pone al empezarla, cambia al
// acabar cada juego y se quita al acabarla o dejarla. Sin cambios en 2 horas (un móvil sin batería), ya no cuenta.
// Una por cuenta: empezar otra en otro móvil borra la de antes, con aviso
const VIVA = 72e5;
const vivasS = () => Object.entries(NU.sv).filter(([k, x]) => k !== YO && x.t > Date.now() - VIVA);
const leeS = (txt) => {
  try {
    const x = JSON.parse(txt),
      n = (l) => Array.isArray(l) && l.length === 2 && l.every((v) => Number.isInteger(v) && v >= 0 && v < 100);
    return Array.isArray(x.q) && x.q.length === 2 && x.q.every((l) => Array.isArray(l) && l.length && l.every(texto)) && n(x.g) && n(x.vs)
      ? x
      : null;
  } catch (e) {
    return null;
  }
};
// la de este móvil, en texto (null si no hay ninguna en juego)
const sTexto = () => {
  const R = reglas('libre'),
    c = cuenta(libre.l, R),
    q = [0, 1].map((i) => (libre.q?.[i] || []).filter(Boolean));
  return libre.id && c.win == null && q[0].length && q[1].length ? JSON.stringify({ q, g: c.g, vs: c.vs, v: R.v }) : null;
};
// lo llama el marcador con cada cambio de la partida suelta (y baja(), con NU.sv recién bajado): sube solo si ha
// cambiado cómo va, mirando antes la nube. Si esta cuenta empezó después otra en otro móvil, esta se borra (como la
// que se deja a medias). Sin conexión, nada. De una en una, para que una vieja no llegue después de una nueva
let sCola = Promise.resolve();
const sSync = (bajado) => (sCola = sCola.then(() => sHaz(bajado)).catch(() => {}));
const sHaz = async (bajado) => {
  if (!GID || !NB || !navigator.onLine) return;
  const txt = sTexto(),
    id = txt && libre.id,
    ms = (i) => +String(i).slice(1) || 0;
  if (!bajado && (id ? NU.mi === id && NU.sv[YO]?.d === txt : !NU.mi)) return;
  if (!bajado) NU.sv = await NB.sueltas(GID).catch(() => NU.sv);
  const o = NU.sv[YO];
  if (id && o && o.i !== id && o.t > Date.now() - VIVA && ms(o.i) > ms(id)) {
    const { id: _, ...r } = libre;
    libre = { ...r, l: [], n: mano() };
    mete(KS, libre);
    NU.mi = '';
    guardaN();
    if (cur === 'libre' && !$('vmarcador').hidden) ver('partida');
    else partidaV();
    say('Has empezado otra partida suelta en otro móvil: esta se ha borrado.');
    return;
  }
  if (id) {
    if (o?.i !== id || o.d !== txt) {
      NU.sv[YO] = { i: id, d: txt, t: Date.now() };
      await NB.ponSuelta(GID, id, txt).catch(() => {});
    }
    NU.mi = id;
  } else if (NU.mi) {
    if (o?.i === NU.mi) {
      delete NU.sv[YO];
      await NB.quitaSuelta(GID, YO).catch(() => {});
    }
    NU.mi = '';
  }
  guardaN();
};
// al empezar una partida suelta: si ya hay 3 en juego, a esperar. Se mira en la nube y se coge sitio; sin conexión, se
// empieza (y se verá al volver la conexión)
const cabeS = async () => {
  if (!NB || !navigator.onLine) return true;
  await sCola; // que no llegue después lo de la anterior
  try {
    NU.sv = await NB.sueltas(GID);
  } catch (e) {
    return true;
  }
  if (vivasS().length >= 3) {
    say('Ya hay 3 partidas en juego: para empezar otra, espera a que acabe una.');
    return false;
  }
  // una por cuenta: si tiene otra en juego en otro móvil, aviso y, al tocar otra vez, se borra aquella
  const o = NU.sv[YO];
  if (o && o.i !== libre.id && o.i !== NU.mi && o.t > Date.now() - VIVA && segP !== 'pgo') {
    segP = 'pgo';
    $('pgo').textContent = '¿Empezar y borrar la otra?';
    say('Ya tienes otra partida suelta en juego en este grupo, en otro móvil. Si empiezas esta, aquella se borra.');
    return false;
  }
  for (const [k, x] of Object.entries(NU.sv))
    if (k !== YO && x.t <= Date.now() - VIVA) await NB.quitaSuelta(GID, k).catch(() => {});
  libre.id = 's' + Date.now(); // la hora de empezar: si hay dos de la misma cuenta, se queda la más nueva
  mete(KS, libre);
  const txt = sTexto();
  try {
    await NB.ponSuelta(GID, libre.id, txt);
    NU.sv[YO] = { i: libre.id, d: txt, t: Date.now() };
    NU.mi = libre.id;
    guardaN();
  } catch (e) {
    // con el grupo parado no se sube nada: se juega igual
    if (e.code === 'permission-denied' && !GD.b) {
      say('Ya hay 3 partidas en juego: para empezar otra, espera a que acabe una.');
      return false;
    }
  }
  return true;
};
// si el jugador que se llama n tiene su cuenta unida (la marca de verificado)
const conCuenta = (n) => !!GID && Object.values(GD.m).some((p) => GD.j[p]?.n === n);
// borrar o cambiar una partida: quien la subió o el admin (lo cumplen las reglas)
const grupoPuede = (id) => !NU.d[id] || NU.d[id].a === YO || GD.a === YO;
// las fotos, las de los perfiles de quien tiene cuenta (guardadas por Jugar online en mus-caras)
const ponFotos = () => {
  const C = lee('mus-caras') || {},
    yo = lee('mus-cuenta')?.f;
  F = {};
  for (const [u, p] of Object.entries(GD.m)) {
    const f = u === YO ? yo : GD.j[p]?.f && C[u]?.f;
    if (GD.j[p] && esFoto(f)) F[GD.j[p].n] = f;
  }
  // la pestaña del grupo: su foto, si tiene; si no, el icono
  const g = GD.fv && C['g:' + GID]?.v === GD.fv && C['g:' + GID].f;
  if ($('ngf')) {
    $('ngf').hidden = !esFoto(g);
    if (esFoto(g)) $('ngf').src = g;
  }
};
// la gente del grupo; quien ya no está pero juega el torneo en marcha, se queda
const ponGente = () => {
  const on = Object.fromEntries(S.players.map((p) => [p.id, p.on])),
    juega = new Set(S.pairs.flatMap((q) => [q.a, q.b])),
    L = [
      ...Object.entries(GD.j)
        .map(([id, x]) => ({ id, n: x.n, on: !!on[id] }))
        .sort((a, b) => a.n.localeCompare(b.n, 'es')),
      ...S.players.filter((p) => !GD.j[p.id] && juega.has(p.id)),
    ];
  if (JSON.stringify(L) !== JSON.stringify(S.players)) change(() => (S.players = L));
};
// arriba, el nombre del grupo en grande y en amarillo, donde en la app de siempre pone SS26; más pequeño si es largo
const cabecera = () => {
  const b = document.querySelector('#vtorneo header h1 b'),
    l = Math.max(4, ...GD.n.split(' ').map((x) => x.length));
  b.textContent = GD.n;
  if ($('ngr')) $('ngr').textContent = GD.n || 'Grupo';
  b.style.fontSize = `clamp(26px, ${Math.min(17, 68 / l).toFixed(1)}vw, 170px)`;
};
const pintaEnGrupo = () => {
  cabecera();
  ponFotos();
  if (!MIRA) ponGente();
  else if (vista(MIRA)?.draw) ponS(vista(MIRA)); // lo nuevo del torneo que se está mirando
  else ver('torneo');
  H = hDe();
  render();
  historial();
};

// ---------- Con la nube: bajar lo cambiado y subir lo pendiente ----------
let NB = null,
  subiendo = false,
  ultima = 0;
const estadoN = (t) => {
  const n = Object.keys(NU.c).length;
  say(
    t ||
      (n || Object.keys({ ...NU.tq, ...NU.mq }).length
        ? (n === 1 ? '1 partida por subir.' : n ? n + ' partidas por subir.' : 'El torneo, por subir.') +
          (navigator.onLine ? '' : ' Se subirá todo cuando haya conexión.')
        : ''),
  );
};
const sube = async () => {
  estadoN();
  if (subiendo || !NB || !navigator.onLine) return;
  subiendo = true;
  let aviso = '',
    red = false;
  let no = '';
  try {
    no = await NB.subeCola(GID, NU, guardaN);
    if (no) {
      aviso = GD.b
        ? 'El grupo está parado por ahora.'
        : no === 'partida'
          ? 'No se ha podido apuntar en esa partida: la lleva otro móvil.'
          : 'Esa partida solo la puede cambiar quien la subió o el admin.';
      H = hDe();
      historial();
    }
  } catch (er) {
    red = true; // sin conexión o sin cupo: se queda pendiente y se sube más tarde
  }
  subiendo = false;
  estadoN(aviso);
  if (no === 'partida') {
    repasaJG();
    if (MIRA && $('vmarcador').hidden && vista(MIRA)?.draw) ponS(vista(MIRA));
    render();
  }
  escucha(); // un torneo recién subido ya se puede escuchar
  if (!red && Object.keys({ ...NU.c, ...NU.tq, ...NU.mq }).length) sube(); // lo apuntado mientras subía
};
const baja = async () => {
  ultima = Date.now();
  const gr = await NB.grupo(GID);
  if (!gr?.m?.[YO]) return location.replace('?g=cuenta'); // ya no es del grupo
  GD = { n: gr.n, a: gr.a, j: gr.j, m: gr.m, ...(gr.b && { b: gr.b }), ...(gr.fv && { fv: gr.fv }) };
  mete(KG, GD);
  // fotos: solo las que han cambiado
  const C = lee('mus-caras') || {};
  let fc = false;
  for (const [u, p] of Object.entries(gr.m)) {
    const v = gr.j[p]?.f;
    if (u === YO || !v || C[u]?.v === v) continue;
    const pf = await NB.perfilDe(u).catch(() => null);
    if (pf?.f) (C[u] = { v, f: pf.f }), (fc = true);
  }
  // la del grupo, para su pestaña: solo si ha cambiado (como en Jugar online)
  if (gr.fv && C['g:' + GID]?.v !== gr.fv) (C['g:' + GID] = { v: gr.fv, f: await NB.fotoGrupo(GID).catch(() => null) }), (fc = true);
  if (fc) mete('mus-caras', C);
  // partidas: solo los días cambiados desde la última vez
  await NB.bajaDias(GID, NU, gr);
  NU.sv = await NB.sueltas(GID).catch(() => NU.sv); // las sueltas en juego (una lectura)
  NU.l = Date.now();
  guardaN();
  // torneos: solo los cambiados desde la última vez
  const vt = gr.vt?.toMillis?.() || 0;
  if (vt > NU.vt) {
    for (const x of await NB.torneosDesde(GID, NU.tt)) {
      NU.to[x.id] = x.x ? { o: x.o, x: true, t: x.t } : { o: x.o, d: x.d, m: saneaMs(x.m), fin: !!x.fin, t: x.t };
      NU.tt = Math.max(NU.tt, x.t);
    }
    NU.vt = vt;
    guardaN();
  }
  mezcla();
  repasaJG();
  sSync(true);
  pintaEnGrupo();
  escucha();
};
// En directo: mientras se ve la pantalla del torneo, se escuchan los torneos en marcha del grupo (cada cambio, una
// lectura por móvil). El móvil que está en el marcador no escucha: no le hace falta
let oye = {};
const escucha = () => {
  const L =
    NB && !document.hidden && !$('vtorneo').hidden
      ? Object.keys(NU.to).filter((t) => {
          const x = NU.to[t];
          return x.d && !x.fin && !x.x && (x.t || 0) > Date.now() - 7 * 864e5;
        })
      : [];
  for (const t of Object.keys(oye))
    if (!L.includes(t)) {
      oye[t]();
      delete oye[t];
    }
  for (const t of L) oye[t] ||= NB.escuchaTorneo(GID, t, (x) => llega(t, x));
};
const llega = (t, x) => {
  const antes = NU.to[t]?.m || {};
  NU.to[t] = x.x ? { o: x.o, x: true, t: x.t } : { o: x.o, d: x.d, m: saneaMs(x.m), fin: !!x.fin, t: x.t };
  guardaN();
  // otro móvil ha cerrado una partida: su ficha ya está en la nube, para el historial
  if (Object.entries(NU.to[t].m || {}).some(([k, y]) => y.f && y.lk !== YO && !antes[k]?.f)) baja().catch(() => {});
  mezcla();
  repasaJG();
  if (MIRA === t) {
    if (!vista(t)?.draw) return ver('torneo');
    ponS(vista(t));
  }
  render();
  escucha();
};
// Deslizar hacia abajo desde arriba del todo actualiza, como en las apps (Jorge, 30-12-2026); en un grupo, en Jugar, y
// en Jugar online. zona: lo que baja con el dedo; puede(): si se puede en lo que se ve; hace(): actualiza (una promesa)
const tirar = (zona, puede, hace) => {
  let y0 = null,
    m0 = '',
    ya = false;
  // asoma una moneda de oros, que gira mientras actualiza
  const oro = document.body.appendChild(document.createElement('div'));
  oro.id = 'tira';
  oro.setAttribute('aria-hidden', 'true');
  const mueve = (dy) => {
    zona.style.transform = dy > 0 ? `translateY(${Math.min(dy / 2, 70)}px)` : '';
    oro.style.opacity = dy > 0 ? Math.min(1, dy / 120) : '';
    oro.style.setProperty('--y', Math.min(dy / 2, 70) - 44 + 'px');
    oro.style.setProperty('--r', dy * 1.5 + 'deg');
  };
  addEventListener(
    'touchstart',
    (e) => {
      y0 = !ya && puede() && scrollY <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
      m0 = $('msg').hidden ? '' : $('msg').textContent;
    },
    { passive: true },
  );
  addEventListener(
    'touchmove',
    (e) => {
      if (y0 == null) return;
      const dy = e.touches[0].clientY - y0;
      mueve(dy);
      say(dy > 120 ? 'Suelta para actualizar.' : m0);
    },
    { passive: true },
  );
  addEventListener('touchend', (e) => {
    if (y0 == null) return;
    const dy = e.changedTouches[0].clientY - y0;
    y0 = null;
    mueve(0);
    if (dy <= 120) return say(m0);
    ya = true;
    say('Actualizando...');
    oro.style.setProperty('--y', '16px');
    oro.classList.add('gira');
    hace().finally(() => {
      ya = false;
      oro.classList.remove('gira');
    });
  });
};
if (GID) {
  document.documentElement.classList.add('grp');
  addEventListener('DOMContentLoaded', async () => {
    // abajo, cuatro pestañas como en Jugar online: Inicio, el grupo (con su nombre y su foto, a su pantalla; de ahí,
    // Volver lleva a la lista; Jorge, 30-12-2026), Jugar e Historial
    const nav = document.querySelector('body > nav'),
      gr = document.createElement('a');
    gr.href = '?g=cuenta&t=grupo&x=' + GID;
    gr.innerHTML =
      '<img id="ngf" alt="" hidden><svg viewBox="0 0 28 28"><circle class="f" cx="10.5" cy="9" r="4" /><circle cx="20" cy="10.5" r="3" /><path d="M3 24c.8-4.2 3.7-6.5 7.5-6.5s6.7 2.3 7.5 6.5M18 16.8c3.4-.4 6.2 1.8 7 5.7" /></svg><span id="ngr"></span>';
    nav.querySelector('a[href="?"]').after(gr);
    pintaEnGrupo();
    estadoN();
    nav.querySelector('a[href="#torneo"]').lastChild.textContent = 'Jugar';
    // «Crear persona» pasa a ser «Crear partida»: la gente la lleva el admin en Jugar online
    $('iper').lastChild.textContent = 'Crear partida';
    $('iper').querySelector('svg').innerHTML =
      '<rect x="4" y="6" width="12" height="17" rx="2" transform="rotate(-12 10 14)" /><rect x="12" y="6" width="12" height="17" rx="2" transform="rotate(10 18 14)" />';
    $('iot').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-t]');
      if (!b) return;
      miraT(b.dataset.t);
      if (b.dataset.k && MIRA) {
        cur = b.dataset.k; // seguir la partida que lleva este móvil
        ver('marcador');
      }
    });
    try {
      NB = await import('./nube.js');
    } catch (e) {
      return;
    }
    NB.alCambiar((u) => {
      if (!u || u.uid !== YO) return location.replace('?g=cuenta');
      baja()
        .then(() => NB.apuntaVisto(GID))
        .catch(() => {})
        .finally(() => {
          tCola(); // un torneo de antes de poder subirlos, o de antes de entrar con esta cuenta
          sube();
        });
    });
    addEventListener('online', sube);
    addEventListener('offline', () => estadoN());
    // en Jugar, deslizar hacia abajo baja lo nuevo del grupo (unas pocas lecturas)
    tirar(
      $('ini'),
      () => !$('vtorneo').hidden && tv === 'inicio' && !MIRA,
      () =>
        baja()
          .then(
            () => estadoN('Actualizado.'),
            () => estadoN('Sin conexión: no se ha podido actualizar.'),
          )
          .finally(() => setTimeout(estadoN, 2500)),
    );
    // al volver a la app, lo nuevo de los demás (como mucho cada 5 minutos, para no gastar cupo)
    document.addEventListener('visibilitychange', () => {
      escucha(); // en segundo plano no se escucha: no gasta
      if (!document.hidden && Date.now() - ultima > 3e5) baja().catch(() => {});
    });
  });
}

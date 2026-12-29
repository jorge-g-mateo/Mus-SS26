// Reglas, cuenta de puntos y resultados.

// Marcador: todo sale de una lista de anotaciones, así deshacer es quitar la última.
// '0:2' suma 2 a la pareja 0, '0:o' órdago ganado, 'm0:1,1:5' una mano entera por orden de lances, 'r' de cero.
const LAN = ['Grande', 'Chica', 'Pares', 'Juego'],
  mano = () => LAN.map(() => ({ e: 0, w: null }));
const cuenta = (log, c = TOR) => {
  let g = [0, 0],
    vs = [0, 0],
    p = [0, 0],
    hist = [],
    win = null,
    fin = null,
    todo = [],
    od = [0, 0],
    lan = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];
  for (const e of log || []) {
    fin = null;
    if (e === 'r') {
      g = [0, 0];
      vs = [0, 0];
      p = [0, 0];
      hist = [];
      win = null;
      todo = [];
      od = [0, 0];
      lan = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ];
      continue;
    }
    for (const x of e.replace('m', '').split(',')) {
      if (win != null || fin) break; // al ganar el juego, lo que venía detrás no cuenta
      if (Math.max(...g) >= c.j) {
        g = [0, 0];
        hist = [];
      } // empieza otra vaca
      const [w, v, la] = x.split(':'),
        q = +w;
      if (la) lan[q][la] += +v;
      if (v === 'o') {
        p[q] = c.m;
        od[q]++;
      } else p[q] = Math.max(0, Math.min(c.m, p[q] + +v));
      if (p[q] >= c.m) {
        hist.push([...p]);
        todo.push([...p]);
        g[q]++;
        fin = { q, p: [...p], o: v === 'o', vaca: g[q] >= c.j };
        p = [0, 0];
        if (fin.vaca && ++vs[q] >= c.v) win = q;
      }
    }
  }
  return { g, vs, p, hist, win, fin, todo, od, lan };
};
const reglas = (k) => (k === 'libre' ? { ...TOR, ...libre.c } : { ...TOR, ...S.cfg });
const frase = (e) => {
  const pl = (n, t) => n + ' ' + t + (n > 1 ? 's' : '');
  return (
    'Gana quien se lleve ' +
    (e.v > 1
      ? pl(e.v, 'vaca') + '. Cada vaca la gana quien llegue a ' + pl(e.j, 'juego') + ' de ' + e.m + ' puntos.'
      : pl(e.j, 'juego') + ' de ' + e.m + ' puntos.')
  );
};
const partes = (n) => n.flatMap((x, i) => (x.w == null || !x.e ? [] : [x.w + ':' + x.e + ':' + i]));
const partida = (k) => {
  if (!S.draw || k === 'libre') return null;
  if (k[0] === 'g') {
    const [g, m] = k.slice(1).split('_').map(Number),
      l = S.draw.gr?.[g],
      t = l && jornadas(l)[m];
    return t ? { g, m, t } : null;
  }
  if (k === 't_0') {
    const R = rounds();
    if (!S.draw.tp || R < 2) return null;
    const t = [pierde(R - 2, 0), pierde(R - 2, 1)];
    return t.includes(null) ? null : { tp: true, t };
  }
  const [r, m] = k.split('_').map(Number);
  if (r >= rounds()) return null;
  const t = teams(r, m);
  return t[0] != null && t[1] != null && !t.includes(-1) ? { r, m, t } : null;
};
const caja = (k) => (k === 'libre' ? libre : S.draw?.m?.[k]) || { l: [] };
const logDe = (k) => caja(k).l || [];
// Cómo quedaron: del marcador o apuntado a mano. En vacas si la partida es a más de una; si no, en juegos.
const tanteo = (k, R) => {
  const q = partida(k),
    w = S.draw.w[k];
  if (!q || w == null) return null;
  const i = q.t.indexOf(w),
    c = cuenta(logDe(k), R);
  if (c.win === i) return R.v > 1 ? [...c.vs] : [...c.g];
  const x = S.draw.r?.[k];
  if (!x || x.w !== w) return null;
  const o = [x.l, x.l];
  o[i] = R.v > 1 ? R.v : R.j;
  return o;
};
// Si ya se ha jugado algo en las rondas siguientes que depende de esta partida
const pisa = (k) => {
  if (k[0] === 'g')
    return ['w', 'm'].some((o) =>
      Object.entries(S.draw[o] || {}).some(([q, x]) => q[0] !== 'g' && (o === 'w' || x.l?.length)),
    );
  let [r, m] = k.split('_').map(Number);
  if (r < rounds() - 1 && (S.draw.w.t_0 != null || S.draw.m?.t_0?.l?.length)) return true;
  while (++r < rounds()) {
    m >>= 1;
    if (S.draw.w[r + '_' + m] != null || S.draw.m?.[r + '_' + m]?.l?.length) return true;
  }
  return false;
};
const corta = (k) => {
  if (k[0] === 'g') return;
  let [r, m] = k.split('_').map(Number);
  if (r < rounds() - 1) for (const o of ['w', 'r', 'm']) delete S.draw[o]?.t_0;
  while (++r < rounds()) {
    m >>= 1;
    for (const o of ['w', 'r', 'm']) delete S.draw[o]?.[r + '_' + m];
  }
};
let kr = null,
  segR = null,
  segM = false;
const resultado = (k) => {
  kr = k;
  segR = null;
  $('rw').textContent = '';
  const q = partida(k),
    R = reglas(k),
    n = R.v > 1 ? R.v : R.j,
    ya = tanteo(k, R),
    w = S.draw.w[k];
  $('rt').textContent = '¿Cómo quedaron en ' + (R.v > 1 ? 'vacas' : 'juegos') + '?';
  $('rl').innerHTML = q.t
    .map(
      (x, i) =>
        `<div><b>Gana ${esc(pn(x))}</b><div class="row">${[...Array(n).keys()].map((l) => `<button type="button" data-w="${x}" data-l="${l}" aria-pressed="${w === x && !!ya && ya[1 - i] === l}">${n}-${l}</button>`).join('')}<button type="button" data-w="${x}" data-l="" aria-pressed="${w === x && !ya}">No lo sé</button></div></div>`,
    )
    .join('');
  $('rq').hidden = w == null;
  $('dres').showModal();
};
const ponRes = (w, l) => {
  const k = kr,
    v = S.draw.w[k];
  const gg = k[0] === 'g';
  if (v != null && (gg || w !== v) && pisa(k) && segR !== w + ':' + l) {
    segR = w + ':' + l;
    $('rw').textContent = gg
      ? 'La eliminatoria ya ha empezado. Si con esto cambian los cruces, se borrará. Toca otra vez para seguir.'
      : 'Cambia quien pasa de ronda y se borrará lo jugado después. Toca otra vez para seguir.';
    return;
  }
  $('dres').close();
  change(() => {
    if (v != null && w !== v) corta(k);
    delete S.draw.m?.[k];
    S.draw.r = S.draw.r || {};
    delete S.draw.r[k];
    if (w == null) delete S.draw.w[k];
    else {
      S.draw.w[k] = w;
      if (l != null) S.draw.r[k] = { w, l };
    }
    limpia();
  });
};
on('rl', (e) => {
  const b = e.target.closest('button');
  if (b) ponRes(+b.dataset.w, b.dataset.l === '' ? null : +b.dataset.l);
});
on('rq', () => ponRes(null));
on('rx', () => $('dres').close());
const limpia = () => {
  cuadra();
  for (let i = 0; i < rounds(); i++) {
    for (const q of Object.keys(S.draw.w))
      if (q.startsWith(i + '_') && win(i, +q.split('_')[1]) == null) delete S.draw.w[q];
  }
  if (S.draw.w.t_0 != null && !partida('t_0')?.t.includes(S.draw.w.t_0)) delete S.draw.w.t_0;
  for (const [k, x] of Object.entries(S.draw.r || {})) if (S.draw.w[k] !== x.w) delete S.draw.r[k];
  for (const [k, x] of Object.entries(S.draw.m || {})) {
    const q = partida(k);
    if (!q || q.t[0] !== x.a || q.t[1] !== x.b) delete S.draw.m[k];
  }
};
const anota = (fn) => {
  if (cur === 'libre') {
    libre = copy(libre);
    libre.n = libre.n || mano();
    const largo = libre.l.length;
    fn(libre);
    if (cuenta(libre.l, reglas(cur)).fin && libre.l.length > largo) libre.n = mano();
    libre.id = libre.id || 's' + Date.now();
    archivaSuelta();
    mete('mus-suelto', libre);
    tablero();
    partidaV();
    return;
  }
  const k = cur,
    q = partida(k);
  if (!q) return;
  if (k[0] === 'g' && pisa(k)) {
    say('La eliminatoria ya ha empezado. Para corregir esta partida, usa Resultado en el torneo.');
    return;
  }
  change(() => {
    const w0 = S.draw.w[k];
    S.draw.m = S.draw.m || {};
    const x = (S.draw.m[k] = S.draw.m[k] || { a: q.t[0], b: q.t[1], l: [] }),
      antes = cuenta(x.l, reglas(k)).win,
      largo = x.l.length;
    x.n = x.n || mano();
    fn(x);
    const c = cuenta(x.l, reglas(k));
    if (c.fin && x.l.length > largo) x.n = mano();
    if (c.win != null) S.draw.w[k] = q.t[c.win];
    else if (antes != null) delete S.draw.w[k];
    if (w0 != null && S.draw.w[k] !== w0) corta(k);
    limpia();
  });
};
let antesP = {};

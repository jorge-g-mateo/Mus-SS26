// Marcador y partida suelta.

const retratos = (l) =>
  l.length
    ? `<div class="rt" aria-hidden="true">${l.map((n) => (esFoto(F[n]) ? `<img src="${F[n]}" alt="">` : `<span>${esc(n[0] || '?')}</span>`)).join('')}</div>`
    : '';
const dos = (l, d) => (l.length ? l.map((x) => '<span>' + esc(x) + '</span>').join('') : esc(d));
// La anterior es la que está puesta, si tiene gente; si no, la última suelta que se jugó
let segP = '';
const anterior = () => {
  if (libre.q?.flat().some(Boolean))
    return { q: libre.q, c: libre.c, lu: libre.lu, lt: libre.lt, nom: libre.nom };
  if (libre.ant) return libre.ant;
  const x = Object.values(H)
    .filter((x) => !x.tor)
    .sort((a, b) => b.t - a.t)[0];
  return x ? { q: x.p.map((l) => [l[0] || '', l[1] || '']), c: x.c, lu: x.lu, nom: x.n } : null;
};
const otraP = (id, rep) => {
  const a = anterior(),
    c = cuenta(libre.l, reglas('libre'));
  if (c.win == null && c.p[0] + c.p[1] + c.todo.length && segP !== id) {
    partidaV();
    segP = id;
    $(id).classList.add('si');
    $(id).textContent = '¿Dejar esta a medias?';
    return;
  }
  const ex = new Set(gente()),
    lu =
      a && rep
        ? { ...(a.lu && { lu: a.lu }), ...(a.nom && { nom: siguiente(a.nom, nomSueltas()) }), lt: Date.now() }
        : {}; // el nombre sigue la cuenta: Bar Pepe, Bar Pepe 2...
  libre =
    rep && a
      ? {
          l: [],
          n: mano(),
          q: a.q.map((l) => l.map((n) => (RAPIDA || ex.has(n) ? n : ''))),
          ...(a.c && { c: a.c }),
          ...lu,
        }
      : { l: [], n: mano(), ...(a && { ant: a }) };
  mete(KS, libre);
  if (GID) sSync(); // la que se deja a medias ya no está en juego
  visto = -1;
  cur = 'libre';
  tablero();
  partidaV();
};
const partidaV = () => {
  if ($('vpartida').hidden) return;
  const R = reglas('libre'),
    c = cuenta(libre.l, R),
    q = [0, 1].map((i) => (libre.q?.[i] || []).filter(Boolean)),
    hay = libre.l.length > 0,
    m = R.v > 1 ? c.vs : c.g;
  $('pvs').innerHTML =
    q
      .map(
        (l, i) =>
          `<div>${retratos(l.length ? l : ['+', '+'])}<h3>${RAPIDA && l.length ? l.map((x) => `<button data-n="${esc(x)}">${esc(x)}</button>`).join('') : dos(l, ['Nosotros', 'Ellos'][i])}</h3>${hay ? `<div class="n">${m[i]}</div>${R.v > 1 ? 'vacas' : 'juegos'}` + (c.win == null ? `, ${c.p[i]} puntos` : '') : ''}</div>`,
      )
      .join('') + '<b>VS</b>';
  $('pno').innerHTML = libre.nom
    ? esc(libre.nom) + (libre.lu?.n ? `<small>${esc(libre.lu.n)}</small>` : '')
    : '';
  $('pfr').textContent = frase(R);
  // en un grupo, como el torneo: sin configurar, solo «Configurar la partida»
  const sinC = GID && !hay && !completa();
  $('pgo').textContent =
    c.win != null ? 'Ver el resultado' : hay ? 'Seguir la partida' : sinC ? 'Configurar la partida' : 'Empezar la partida';
  $('pcf').hidden = sinC;
  $('prp').disabled = !anterior();
  [
    ['pnu', 'Nueva'],
    ['prp', 'Repetir anterior'],
  ].forEach(([i, t]) => {
    $(i).classList.remove('si');
    $(i).textContent = t;
  });
  segP = '';
  const ul = Object.values(H)
    .filter((x) => !x.tor)
    .sort((a, b) => b.t - a.t)
    .slice(0, 3);
  $('pul').hidden = !ul.length;
  $('pll').innerHTML = ul.map(una).join('');
  $('pin').textContent = GID
    ? q.flat().length
      ? 'Al terminar se guarda sola en el historial del grupo.'
      : 'Para empezar, dale a Configurar y elige quién juega.'
    : RAPIDA
    ? q.flat().length
      ? 'Toca un nombre para ponerle foto.'
      : 'Para poner los nombres y a cuánto se juega, dale a Configurar.'
    : q.flat().length
      ? 'Al terminar se guarda sola en el historial' + '.'
      : 'Así es solo el marcador y no se guarda. Para que quede en el historial, dale a Configurar.';
};
const tablero = () => {
  if ($('vmarcador').hidden) return;
  if (cur !== 'libre' && ready && !partida(cur)) cur = 'libre';
  const q = partida(cur),
    l = logDe(cur),
    R = reglas(cur),
    c = cuenta(l, R),
    n = caja(cur).n || mano(),
    nom = q
      ? q.t.map(pn)
      : ['Nosotros', 'Ellos'].map((d, i) => (libre.q?.[i] || []).filter(Boolean).join(' y ') || d),
    act = document.activeElement?.id,
    off = c.win != null,
    ps = partes(n);
  const h = c.hist.map((x) => x.join('-')).join(', ');
  $('mt').textContent =
    !off && c.fin
      ? (c.fin.vaca ? 'Vaca' : 'Juego') + ' para ' + nom[c.fin.q] + (c.fin.o ? ', por órdago' : '')
      : (q ? (q.g != null ? letraG(q.g) : q.tp ? rname(9) : rname(rounds() - 1 - q.r)) : GID ? 'Partida' : 'Partida suelta') +
        (h ? ' (' + h + ')' : '');
  const dentro = (i) => c.p[i] >= R.m - 4,
    nueva = !off && Math.max(...c.g) >= R.j,
    gg = nueva ? [0, 0] : c.g;
  const salto = c.fin && l.length !== visto;
  visto = l.length;
  const bolas = (i) =>
    [...Array(R.j).keys()]
      .map(
        (x) =>
          `<i class="${gg[i] > x || (nueva && c.fin?.q === i && salto) ? 's' : ''} ${salto && c.fin.q === i && c.g[i] === x + 1 ? 'nw' : ''}"></i>`,
      )
      .join('');
  const vacas = (i, todas) =>
    [...Array(todas ? R.v : c.vs[i]).keys()]
      .map(
        (x) =>
          `<svg class="${c.vs[i] > x ? 's' : ''} ${salto && c.fin.vaca && c.fin.q === i && c.vs[i] === x + 1 ? 'nw' : ''}"><use href="#vk"/></svg>`,
      )
      .join('');
  const marca = (i) =>
    (R.v > 1
      ? `<div class="vs" role="img" aria-label="${c.vs[i]} de ${R.v} vacas">${vacas(i, true)}</div>`
      : '') +
    `<div class="gj" role="img" aria-label="${gg[i]} de ${R.j} juegos">${dentro(i) ? '<span class="den">' + (R.j > 2 ? 'Dentro' : 'Estáis dentro') + '</span>' : 'Juegos'} ${bolas(i)}</div>`;
  const gs = (i) =>
    q ? [name(S.pairs[q.t[i]].a), name(S.pairs[q.t[i]].b)] : (libre.q?.[i] || []).filter(Boolean);
  const sub = antesP.k === cur ? [0, 1].map((i) => c.p[i] - antesP.p[i]) : [0, 0];
  antesP = { k: cur, p: [...c.p] };
  const eq = (
    i,
  ) => `<div class="eq e${i} ${R.v > 1 ? 'cv' : ''}"><div class="hd1">${retratos(gs(i).length ? gs(i) : [nom[i]])}<h2>${dos(gs(i), nom[i])}</h2></div>${marca(i)}<div class="ptw"><div class="pt ${sub[i] > 0 ? 'up' : ''}" aria-label="${c.p[i]} puntos">${c.p[i]}</div>${sub[i] > 0 ? `<span class="mas1" aria-hidden="true">+${sub[i]}</span>` : ''}</div>
    <div class="am" style="grid-template-columns:repeat(${R.m / 5},1fr)" aria-hidden="true">${[...Array(R.m / 5).keys()].map((x) => `<i style="--f:${Math.max(0, Math.min(5, c.p[i] - x * 5)) * 20}%"></i>`).join('')}</div>
    <div class="bt">${[
      [-1, '\u22121', 'Quitar'],
      [1, '+1', 'Sumar'],
      [5, '+5', 'Sumar'],
    ]
      .map(
        ([v, t, z]) =>
          `<button id="k${i}_${v}" data-a="${i}:${v}" ${off || (v < 0 && !c.p[i]) ? 'disabled' : ''} aria-label="${z} ${Math.abs(v)} a ${esc(nom[i])}">${t}</button>`,
      )
      .join(
        '',
      )}<button class="o" id="k${i}o" data-a="${i}:o" ${off ? 'disabled' : ''}>Órdago ganado</button></div></div>`;
  const paso = (i, x) =>
    `<div class="st ${x.e ? 'v' : ''}"><button id="s${i}m" data-s="${i}-" ${x.e ? '' : 'disabled'} aria-label="Quitar 1 a ${LAN[i]}">\u2212</button><b>${x.e}</b><button id="s${i}p" data-s="${i}+" aria-label="Sumar 1 a ${LAN[i]}">+</button></div>`;
  const gana = (i, t) =>
    `<button class="g g${t}" id="g${i}${t}" data-g="${i}${t}" aria-pressed="${n[i].w === t}" aria-label="${LAN[i]} para ${esc(nom[t])}">Gana</button>`;
  const tot = [0, 1].map((t) => ps.filter((x) => +x[0] === t).reduce((a, x) => a + +x.split(':')[1], 0));
  const centro = off
    ? `<div id="ln" class="fn">${salto ? `<div class="cf">${[...Array(36).keys()].map((i) => `<i style="left:${Math.random() * 100}%;background:${['#d01f2e', '#1b57b8', '#0f7a45', '#fff6e6'][i % 4]};animation-delay:${Math.random() * 2}s"></i>`).join('')}</div>` : ''}${retratos(gs(c.win))}${R.v > 1 ? `<div class="vs">${vacas(c.win)}</div>` : ''}<b>Gana la partida ${esc(nom[c.win])}</b><span>${R.v > 1 ? c.vs[c.win] + ' vacas a ' + c.vs[1 - c.win] : c.g[c.win] + (c.g[c.win] === 1 ? ' juego a ' : ' juegos a ') + c.g[1 - c.win] + ' (' + h + ')'}</span><div class="bb"><button id="mw">${q ? 'Volver al cuadro' : 'Repetir partida'}</button>${q ? '' : '<button id="mwn">Nueva</button>'}</div></div>`
    : `<div id="ln">${n.map((x, i) => `<div>${gana(i, 0)}<span class="nm">${LAN[i]}</span>${paso(i, x)}${gana(i, 1)}</div>`).join('')}
      <button class="ok" id="ok" ${ps.length ? '' : 'disabled'}>${ps.length ? 'Anotar la mano: ' + tot.join(' a ') : 'Marca quién gana'}</button></div>`;
  $('mk').innerHTML = eq(0) + centro + eq(1);
  $('mu').disabled = !l.length;
  $('mz').hidden = !l.length || off;
  $('mu').textContent = 'Deshacer';
  segM = false;
  $('mv').textContent = q ? 'Al cuadro' : 'Salir';
  $('mcf').hidden = !!q; // en la partida suelta se configura desde dentro; en el torneo, no
  if (act && act !== document.activeElement?.id) $(act)?.focus({ preventScroll: true });
};
// «¡Órdago!»: el sello cae y se va (se vuelve a lanzar quitando la clase)
const sella = () => {
  const s = $('sello');
  s.classList.remove('va');
  void s.offsetWidth;
  s.classList.add('va');
};
on('mk', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { a, s: st, g } = b.dataset;
  if (a) {
    anota((x) => x.l.push(a));
    if (a.endsWith(':o')) sella();
  } else if (g)
    anota((x) => {
      const y = x.n[+g[0]];
      y.w = y.w === +g[1] ? null : +g[1];
      if (y.w != null && !y.e) y.e = 1;
    });
  else if (st)
    anota((x) => {
      const y = x.n[+st[0]];
      y.e = Math.max(0, y.e + (st[1] === '+' ? 1 : -1));
      if (!y.e) y.w = null;
    });
  else if (b.id === 'ok')
    anota((x) => {
      const p = partes(x.n);
      if (p.length) {
        x.l.push('m' + p.join(','));
        // los lances con puntos y sin ganador se quedan en medio, para ver que falta darlos (Jorge, 30-12-2026)
        x.n = x.n.map((y) => (y.w == null ? y : { e: 0, w: null }));
      }
    });
  else if (b.id === 'mwn') {
    otraP('pnu', false);
    ver('partida');
  } else if (b.id === 'mw') {
    if (cur === 'libre' && !hayAlgo()) {
      libre = { l: [], n: mano(), ...(libre.c && { c: libre.c }), ...(libre.ant && { ant: libre.ant }) };
      mete(KS, libre);
      if (GID) sSync();
      visto = -1;
      tablero();
    } else if (cur === 'libre') otraP('prp', true);
    else ver('torneo', MIRA ? 'mira' : true);
  }
});
on('mu', () => {
  if (cur !== 'libre' && !segM && cuenta(logDe(cur), reglas(cur)).win != null && pisa(cur)) {
    segM = true;
    $('mu').textContent = '¿Seguro?';
    $('mt').textContent = 'Se borrará lo jugado después.';
    return;
  }
  anota((x) => x.l.pop());
});
on('mz', () =>
  anota((x) => {
    x.l.push('r');
    x.n = mano();
  }),
);
on('pvo', () => ver('torneo')); // en un grupo, de la partida a Jugar
on('mv', () => (cur === 'libre' ? ver('partida') : ver('torneo', MIRA ? 'mira' : true)));
const hayAlgo = () => !!(libre.nom || libre.lu?.n || (libre.q || []).flat().some(Boolean)),
  completa = () => RAPIDA || (!!libre.nom && !!libre.lu?.n && (libre.q || []).flat().filter(Boolean).length === 4);
let sigue = false;
on('pgo', async () => {
  cur = 'libre';
  if ((hayAlgo() || GID) && !completa() && !libre.l.length) {
    nombres(!GID); // en un grupo es «Configurar la partida»: Guardar y luego Empezar
    return;
  }
  if (GID && !libre.l.length && !(await cabeS())) return; // como mucho 3 partidas sueltas a la vez en el grupo
  ver('marcador');
});
on('pcf', () => {
  cur = 'libre';
  nombres();
});
on('pnu', () => otraP('pnu', false));
on('prp', () => otraP('prp', true));

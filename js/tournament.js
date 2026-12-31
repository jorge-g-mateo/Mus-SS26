// Pantalla del torneo: crear, parejas, sorteo y cuadro.

const rotulo = (k, w) => {
  const l = logDe(k),
    R = reglas(k),
    c = cuenta(l, R);
  return c.win == null && c.p[0] + c.p[1] + c.todo.length && w == null
    ? 'Seguir: ' +
        (R.v > 1 ? 'vacas ' + c.vs.join('-') + ', ' : '') +
        'juegos ' +
        c.g.join('-') +
        ', ' +
        c.p.join('-')
    : 'Marcador';
};
// Formato y sorteo: solo lo que aporta, en puntos
const cifras = (l) => '<div class="cif">' + l.map(([n, t]) => `<div><b>${n}</b>${t}</div>`).join('') + '</div>';
const rn = (k) => (k ? rname(k).toLowerCase() : 'la final');
const enPuntos = (l) =>
  '<ul class="pun">' +
  l
    .filter(Boolean)
    .map((x) => `<li>${x}</li>`)
    .join('') +
  '</ul>';
// Lo que sale con lo elegido, debajo de cada pregunta del formato
const formatoV = (n, fo, t3) => {
  const R = Math.ceil(Math.log2(n)),
    by = 2 ** R - n;
  return {
    fgf: fo
      ? ''
      : enPuntos([
          n + ' parejas: ' + (R > 1 ? 'se empieza en ' + rn(R - 1) + '.' : 'solo la final.'),
          by && (by === 1 ? 'Una pareja pasa' : by + ' parejas pasan') + ' directamente a ' + rn(R - 2) + ', por sorteo.',
        ]),
    fgg: fo
      ? enPuntos([
          (fo.g === 1 ? 'Un grupo de ' + n : fo.g + ' grupos de ' + [...new Set(fo.t)].join(' y ')) +
            ' parejas, todas contra todas.',
        ])
      : '',
    fgz: fo ? enPuntos([quienPasa(fo.g, fo.z).slice(0, -1) + ' a ' + rn(Math.log2(fo.z) - 1) + '.']) : '',
    tpo: hayTercero(n) ? enPuntos([(t3 ? 'Con' : 'Sin') + ' partido por el 3.er y 4.º puesto.']) : '',
  };
};
const ns = (i) => [name(S.pairs[i].a), name(S.pairs[i].b)];
// Sin configurar: un cuadro de ejemplo, dos semifinales y la final con el trofeo en medio
const COPA = '<path d="M8 4h12v8a6 6 0 0 1-12 0zM8 6H4c0 5 2 7 5 7M20 6h4c0 5-2 7-5 7M14 18v5M9 24h10" />';
const cuadroV = () => {
  const par = (x, y, l) =>
    `<rect x="${x}" y="${y}" width="112" height="44" rx="10" /><circle cx="${x + 18}" cy="${y + 22}" r="7" class="tb1" /><circle cx="${x + 31}" cy="${y + 22}" r="7" class="tb2" /><text x="${x + 46}" y="${y + 27}">Pareja ${l}</text>`;
  return (
    '<svg class="tbk" viewBox="0 0 348 186" role="img" aria-label="Así será el cuadro: las parejas, las semifinales y la final">' +
    '<text x="56" y="13" class="tbe">Semifinal</text><text x="292" y="13" class="tbe">Semifinal</text>' +
    par(0, 22, 'A') +
    par(0, 134, 'B') +
    par(236, 22, 'C') +
    par(236, 134, 'D') +
    '<path class="tbl" d="M112 44H128V156H112M128 100H146M236 44H220V156H236M220 100H202" />' +
    `<circle cx="174" cy="100" r="28" class="tbp" /><g class="tbc" transform="translate(156 82) scale(1.3)">${COPA}</g>` +
    '<text x="174" y="148" class="tbf">Final</text></svg>'
  );
};
// Configurado: las rondas en orden, con flechas que dicen quién pasa, hasta la final (con la copa) y el bote
const fases = (n, fo, t3, bote) => {
  const z = fo ? fo.z : 2 ** Math.ceil(Math.log2(n)),
    R = Math.log2(z),
    by = fo ? 0 : z - n,
    pl = (c) => c + (c === 1 ? ' partida' : ' partidas'),
    paso = (t, c, x) => `<li><div><b>${t}</b><span>${pl(c)}</span></div><p class="flc">${x}</p></li>`,
    fl = (t) => `<li class="fla">${t}</li>`,
    o = [];
  if (fo)
    o.push(
      paso(
        fo.g === 1 ? 'Grupo' : 'Grupos',
        fo.pg,
        fo.t.map((c, g) => `<i class="flg"><b>${String.fromCharCode(65 + g)}</b>${c} parejas</i>`).join(''),
      ),
      fl(quienPasa(fo.g, fo.z)),
    );
  for (let r = 0; r < R - 1; r++) {
    const c = !fo && !r ? n - z / 2 : z / 2 ** (r + 1);
    o.push(
      paso(rname(R - 1 - r), c, '<i></i>'.repeat(c)),
      fl(
        'Pasan ' +
          (c === 1 ? 'la ganadora' : 'las ' + c + ' ganadoras') +
          (!r && by ? ' y ' + (by === 1 ? 'una directa' : by + ' directas') + ', por sorteo' : '') +
          '.',
      ),
    );
  }
  o.push(
    `<li class="flf"><span class="cop"><svg viewBox="0 0 28 28" aria-hidden="true">${COPA}</svg></span><div><b>Final</b><span>${pl(1)}</span>${t3 ? '<small>Y el 3.er y 4.º puesto, 1 partida.</small>' : ''}</div></li>`,
  );
  if (bote)
    o.push(fl('Para los campeones.'), `<li class="flb"><div><b>Bote</b><span>${bote.toLocaleString('es')} €</span></div></li>`);
  return '<ol class="flu">' + o.join('') + '</ol>';
};
// Y debajo, solo lo que no dicen las rondas: el total y a cuánto se juega
const resumenT = (n, p) => {
  const R = reglas('t'),
    x = (c, t) => c + ' ' + t + (c > 1 ? 's' : '');
  return enPuntos([
    `${n} parejas y ${x(p, 'partida')} en total.`,
    'Partidas a ' + (R.v > 1 ? x(R.v, 'vaca') + ' de ' : '') + x(R.j, 'juego') + ' de ' + R.m + ' puntos.',
  ]);
};
// Empezado, en grupos: cada grupo con sus parejas, en el orden en que van
const gruposV = () =>
  '<div class="tgr">' +
  S.draw.gr
    .map((l, g) => {
      const js = jornadas(l),
        h = js.filter((_, m) => S.draw.w['g' + g + '_' + m] != null).length;
      return (
        `<div><h3>${letraG(g)}<small>${h} de ${js.length}</small></h3><ol>` +
        clasif(g)
          .map(
            (y) =>
              `<li>${retratos(ns(y.x))}<span>${esc(pn(y.x))}</span>${h ? `<small>${y.v} ${y.v === 1 ? 'ganada' : 'ganadas'}</small>` : ''}</li>`,
          )
          .join('') +
        '</ol></div>'
      );
    })
    .join('') +
  '</div>';
// Empezado, en la eliminatoria: solo la ronda en la que van, con sus parejas; el resto, en el cuadro
const rondaV = (ks) => {
  const d = S.draw,
    br = ks.filter(([, ro]) => ro < 9),
    pe = br.filter(([k]) => d.w[k] == null).map(([, ro]) => ro);
  if (!pe.length) return '';
  const cur = Math.max(...pe),
    l = br.filter(([, ro]) => ro === cur),
    cr = (k) =>
      '<div class="tm">' +
      partida(k)
        .t.map(
          (x) =>
            `<div class="${d.w[k] == null ? '' : d.w[k] === x ? 'w' : 'l'}">${retratos(ns(x))}<span>${esc(pn(x))}</span></div>`,
        )
        .join('') +
      '</div>';
  return (
    `<p class="tvr">${rname(cur)} · ${l.filter(([k]) => d.w[k] != null).length} de ${l.length} jugadas</p>` +
    `<div class="tbr">${l.map(([k]) => cr(k)).join('')}</div>` +
    (cur === 0 && ks.some(([k]) => k === 't_0') ? `<p class="tvr">${rname(9)}</p><div class="tbr">${cr('t_0')}</div>` : '')
  );
};
const vistaT = () => {
  const d = S.draw,
    n = S.pairs.length,
    fr = free(),
    fin = d && win(rounds() - 1, 0) != null,
    bote = n * 2 * cuota(),
    listo = n > 1 && !fr.length;
  let h;
  if (fin) {
    const c = win(rounds() - 1, 0);
    h =
      `<div class="tvc">${retratos(ns(c))}<span>Campeones</span><b>${esc(pn(c))}</b>` +
      (bote ? `<small>Se llevan ${bote.toLocaleString('es')} €</small>` : '') +
      (d.w.t_0 != null ? `<small>Terceros: ${esc(pn(d.w.t_0))}</small>` : '') +
      '</div>';
  } else if (d) {
    const ks = claves(),
      ya = ks.filter(([k]) => d.w[k] != null).length;
    h =
      cifras([
        [ya, ya === 1 ? 'jugada' : 'jugadas'],
        [totalP() - ya, 'por jugar'],
        ...(bote ? [[bote.toLocaleString('es') + ' €', 'de bote']] : []),
      ]) + (d.gr && !acabados() ? gruposV() : rondaV(ks));
  } else if (!listo)
    h =
      cuadroV() +
      (S.players.length
        ? `<p class="tvf">${fr.length ? (fr.length === 1 ? 'Falta 1 persona' : 'Faltan ' + fr.length + ' personas') + ' por emparejar.' : 'Hacen falta al menos dos parejas.'}</p>`
        : '');
  else {
    const fo = formato(n),
      t3 = S.tp && hayTercero(n) ? 1 : 0;
    h = fases(n, fo, t3, bote) + resumenT(n, fo ? fo.pg + fo.z - 1 + t3 : n - 1 + t3);
  }
  $('tvs').innerHTML = h;
  $('tgo').textContent = d
    ? fin
      ? 'Ver el cuadro'
      : 'Seguir el torneo'
    : listo
      ? 'Empezar el torneo'
      : 'Configurar el torneo';
  $('tcg').hidden = !!d || !listo;
  $('tnu').disabled = !S.players.length;
  // la pregunta en rojo de «Nuevo» se quita si cambia algo; repintar sin cambios (la animación del sorteo) no la quita
  if ($('tnu').dataset.rev !== String(S.rev)) {
    $('tnu').classList.remove('si');
    $('tnu').textContent = 'Nuevo';
  }
  $('trp').disabled = !fin;
};
// los botones de cada partida: el marcador (salvo em: la eliminatoria ya ha empezado) y el resultado. En un grupo,
// según quién la lleve (js/grupo.js)
const botonesP = (k, w, em) => {
  const mar = em ? '' : `<button class="j" id="j${k}" data-j="${k}">${rotulo(k, w)}</button>`,
    res = `<button class="j" id="r${k}" data-rs="${k}">${w == null ? (MIRA ? 'Por jugar' : 'Resultado') : (tanteo(k, reglas(k)) || []).join(' a ') || 'Resultado'}</button>`;
  return `<div class="jj">${GID ? fuera(k, w, em, mar, res) : mar + res}</div>`;
};
const tercero = (listo) => {
  const q = listo ? partida('t_0') : null,
    w = S.draw.w.t_0 ?? null;
  return (
    `<h3 class="t3">${rname(9)}</h3><div class="ms t3m"><div class="m">` +
    (q
      ? q.t
          .map(
            (x, i) =>
              `<button id="bt_0_${i}" data-r="t" data-m="0" data-x="${x}" aria-pressed="${w === x}" class="${w == null ? '' : w === x ? 'w' : 'l'}">${esc(pn(x))}</button>`,
          )
          .join('') +
        botonesP('t_0', w)
      : '<span>Pierde la semifinal 1</span><span>Pierde la semifinal 2</span>') +
    '</div></div>'
  );
};
const pasos = (d) => (d.gr ? S.pairs.length : d.slots.length);
const abG = {};
const pintaG = () => {
  const d = S.draw;
  $('fgr').hidden = !d.gr;
  if (!d.gr) return;
  const listo = shown >= pasos(d),
    G = d.gr.length,
    z = d.slots.length,
    q = Math.floor(z / G),
    fin = acabados(),
    pa = new Set(fin ? d.slots : []),
    R = reglas('t'),
    em = pisa('g0_0'),
    M = Math.max(...d.gr.map((l) => l.length));
  $('fgt').textContent =
    quienPasa(G, z) +
    ' ' +
    (fin ? 'Grupos terminados: ya están los cruces.' : 'Los cruces salen solos al acabar los grupos.');
  $('fgl').innerHTML = d.gr
    .map((l, g) => {
      const js = jornadas(l),
        h = js.filter((_, m) => d.w['g' + g + '_' + m] != null).length,
        c = clasif(g);
      return (
        `<details class="gru" ${(abG[d.id + '_' + g] ?? !fin) ? 'open' : ''}><summary id="gs${g}" data-g="${g}">${letraG(g)}<small>${h} de ${js.length}</small></summary>` +
        `<table><thead><tr><th><span class="oc">Puesto</span></th><th>Pareja</th><th>Jug.</th><th>Gan.</th><th>Dif.</th></tr></thead><tbody>` +
        c
          .map((y, i) =>
            listo || y.i * G + g < shown
              ? `<tr class="${(fin ? pa.has(y.x) : h && i < q) ? 'pa' : ''}${y.i * G + g === nv ? ' nv' : ''}"><td>${i + 1}</td><td>${esc(pn(y.x))}</td><td>${y.pj}</td><td>${y.v}</td><td>${y.d > 0 ? '+' : ''}${y.d}</td></tr>`
              : '<tr class="dorso"><td></td><td>…</td><td></td><td></td><td></td></tr>',
          )
          .join('') +
        // filas vacías hasta las del grupo más grande: así las partidas de todos empiezan a la misma altura
        '<tr class="hu" aria-hidden="true"><td colspan="5">&nbsp;</td></tr>'.repeat(M - c.length) +
        '</tbody></table>' +
        (listo
          ? '<div class="msg">' +
            js
              .map((t, m) => {
                const k = 'g' + g + '_' + m,
                  w = d.w[k] ?? null;
                return (
                  '<div class="m">' +
                  t
                    .map(
                      (x, i) =>
                        `<button id="b${k}_${i}" data-r="g${g}" data-m="${m}" data-x="${x}" aria-pressed="${w === x}" class="${w == null ? '' : w === x ? 'w' : 'l'}">${esc(pn(x))}</button>`,
                    )
                    .join('') +
                  botonesP(k, w, em) +
                  '</div>'
                );
              })
              .join('') +
            '</div>'
          : '') +
        '</details>'
      );
    })
    .join('');
  $('fgh').hidden = !listo;
};
// Si quedan rondas a la derecha, el borde del cuadro se difumina: así se ve que se puede deslizar
const brMas = () => {
  const e = $('br');
  e.classList.toggle('mas', e.scrollLeft + e.clientWidth < e.scrollWidth - 4);
};
let nvYa = 99,
  nv = -1;
const render = () => {
  if (!ready) return;
  const act = document.activeElement?.id,
    d = S.draw,
    on = S.players.filter((p) => p.on),
    fr = free(),
    n = S.pairs.length;
  if (!d || d.id !== seen) {
    clearInterval(timer);
    if (d && seen !== undefined) {
      shown = 0;
      timer = setInterval(() => {
        shown++;
        if (shown >= pasos(d)) clearInterval(timer);
        render();
      }, 700);
    } else shown = 99;
    seen = d ? d.id : null;
  }
  // en el sorteo, la pareja que acaba de salir se destapa (una vez: no al volver a pintar)
  nv = d && shown <= pasos(d) && shown !== nvYa ? shown - 1 : -1;
  nvYa = shown;
  if (tv === 'cuadro' && !d) tv = 'crear';
  if (tv === 'crear' && d) tv = 'cuadro';
  $('vtorneo').dataset.s = tv;
  $('tti').textContent =
    tv === 'crear'
      ? 'Crear torneo'
      : tv === 'previa'
        ? 'Torneo'
      : tv === 'cuadro'
        ? nomT() || 'Torneo'
        : tv === 'pasado'
          ? $('tti').textContent
          : '';
  $('setup').hidden = !!d;
  $('cuadro').hidden = !d;
  const j = d ? n * 2 : on.length;
  $('bote').hidden = !j || !cuota();
  $('eur').textContent = j * cuota() + ' €';
  $('bt').textContent = 'de bote: ' + j + ' jugadores a ' + cuota() + ' € por cabeza';
  $('tc').hidden = $('go').hidden = !!d;
  if (document.activeElement !== $('tnom')) $('tnom').value = nomT();
  if (document.activeElement !== $('tcu')) $('tcu').value = cuota();
  if (document.activeElement !== $('tlu')) $('tlu').value = S.lu?.n || '';
  ['m', 'j', 'v'].forEach((k) => {
    const e = $('t' + k + reglas('t')[k]);
    if (e) e.checked = true;
  });
  $('tr').textContent = $('cr').textContent = frase(reglas('t'));
  if (!seguro) {
    $('tnl').textContent = 'Crear torneo';
    $('tnt').textContent = '';
  }
  inicio();
  if (d) {
    const R = rounds();
    pintaG();
    $('br').hidden = !!d.gr && shown < pasos(d);
    $('brt').hidden = !d.gr || shown < pasos(d);
    $('br').innerHTML = [...Array(R).keys()]
      .map(
        (r) =>
          '<div class="col k' +
          (R - 1 - r) +
          '"><h3>' +
          rname(R - 1 - r) +
          '</h3><div class="ms">' +
          [...Array(2 ** (R - 1 - r)).keys()]
            .map((m) => {
              const t = teams(r, m),
                w = win(r, m),
                bye = !r && t.includes(-1);
              return (
                '<div class="m">' +
                t
                  .map((x, k) => {
                    const s = r ? 0 : 2 * m + k,
                      hide = shown < pasos(d) && (r || s >= shown);
                    // en el sorteo, lo que falta por salir, boca abajo como una carta
                    if (hide) return r ? '<span>…</span>' : '<span class="dorso">…</span>';
                    if (x === -1) return '<span>Pasa directo</span>';
                    if (x == null) return '<span>Por decidir</span>';
                    const can = !bye && t[0] != null && t[1] != null && shown >= pasos(d);
                    return `<button id="b${r}_${m}_${k}" data-r="${r}" data-m="${m}" data-x="${x}" ${can ? '' : 'disabled'} aria-pressed="${!bye && w === x}" class="${bye || w == null ? '' : w === x ? 'w' : 'l'}${!r && s === nv ? ' nv' : ''}">${esc(pn(x))}</button>`;
                  })
                  .join('') +
                (!bye && t[0] != null && t[1] != null && shown >= pasos(d)
                  ? botonesP(r + '_' + m, w)
                  : '') +
                '</div>'
              );
            })
            .join('') +
          '</div>' +
          (d.tp && r === R - 1 ? tercero(shown >= pasos(d)) : '') +
          '</div>',
      )
      .join('');
    brMas();
    const c = shown >= pasos(d) ? win(R - 1, 0) : null;
    $('champ').hidden = c == null;
    $('champ').innerHTML =
      c == null
        ? ''
        : 'Campeones: ' +
          esc(pn(c)) +
          (cuota() ? '<br>Se llevan ' + n * 2 * cuota() + ' €' : '') +
          (d.w.t_0 != null ? '<small>Terceros: ' + esc(pn(d.w.t_0)) + '</small>' : '') +
          '<button id="ver">Ver la celebración</button>';
    if (campeon !== undefined && c != null && campeon !== c) fiesta(c);
    if (c == null && $('fin').open) $('fin').close();
    campeon = c;
  } else {
    $('chp').textContent = S.players.length
      ? RAPIDA
        ? 'Toca un nombre para ponerle foto, cambiarlo o quitarlo.'
        : 'Toca a quien vaya a jugar. Los que están en claro, juegan.'
      : RAPIDA
        ? 'Escribe los nombres de quienes juegan.'
        : 'Aún no hay nadie. Vuelve atrás y toca «Crear persona».';
    $('chips').innerHTML = S.players
      .map(
        (p) =>
          `<button class="chip ${p.on ? '' : 'off'}" id="p${esc(p.id)}" data-p="${esc(p.id)}" aria-pressed="${!!p.on}">${cara(p.n)}${esc(p.n)}</button>`,
      )
      .join('');
    $('undo').hidden = back?.w !== 'p';
    $('undo2').hidden = back?.w !== 'q';
    if (back) $(back.w === 'p' ? 'undo' : 'undo2').textContent = back.t;
    const off = S.players.length - on.length;
    $('todos').hidden = !S.players.length;
    $('todos').textContent = off ? 'Apuntar a todos' : 'Quitar a todos';
    $('sep').hidden = !n;
    if (!fr.some((p) => p.id === sel)) sel = null;
    $('free').innerHTML = fr
      .map(
        (p) =>
          `<button class="chip ${sel === p.id ? 'sel' : ''}" id="f${esc(p.id)}" data-f="${esc(p.id)}" aria-pressed="${sel === p.id}">${cara(p.n)}${esc(p.n)}</button>`,
      )
      .join('');
    $('ph').textContent = sel
      ? 'Ahora toca a la pareja de ' + name(sel) + '.'
      : fr.length > 1
        ? 'Toca a dos personas para juntarlas.'
        : fr.length
          ? name(fr[0].id) + ' se queda sin pareja: que entre alguien más o que descanse.'
          : n
            ? 'Todos tienen pareja.'
            : 'Apunta primero a los jugadores.';
    $('rnd').hidden = fr.length < 2;
    $('pairs').innerHTML = S.pairs
      .map(
        (p, i) =>
          `<div>${esc(pn(i))}<button id="x${i}" data-x="${i}" aria-label="Separar a ${esc(pn(i))}">Separar</button></div>`,
      )
      .join('');
    const fo = formato(n),
      pu = gruposG(n).length > 0;
    $('fg0').setAttribute('aria-pressed', !S.fg);
    $('fg1').setAttribute('aria-pressed', !!S.fg);
    $('fgo').hidden = !fo;
    $('tpo').hidden = !hayTercero(n);
    $('tp0').setAttribute('aria-pressed', !S.tp);
    $('tp1').setAttribute('aria-pressed', !!S.tp);
    const t3 = S.tp && hayTercero(n) ? 1 : 0;
    if (fo) {
      $('fgg').innerHTML = fo.gs
        .map(
          (x) => `<button type="button" id="gg${x}" data-g="${x}" aria-pressed="${x === fo.g}">${x}</button>`,
        )
        .join('');
      $('fgz').innerHTML = fo.zs
        .map(
          (x) =>
            `<button type="button" id="gz${x}" data-z="${x}" aria-pressed="${x === fo.z}">${rname(Math.log2(x) - 1)}<small>${x} parejas</small></button>`,
        )
        .join('');
    }
    $('draw').disabled = !RAPIDA && (n < 2 || fr.length > 0);
    // al final de cada sección, cuántas personas juegan y cuántas parejas hay
    $('plc').innerHTML = on.length
      ? `<b>${on.length}</b> ${RAPIDA ? (on.length === 1 ? 'persona' : 'personas') : on.length === 1 ? 'juega' : 'juegan'}`
      : '';
    $('pjc').innerHTML = n ? `<b>${n}</b> ${n === 1 ? 'pareja' : 'parejas'}` : '';
    $('gh').innerHTML = fr.length
      ? `<p>${fr.length === 1 ? 'Falta 1 persona' : 'Faltan ' + fr.length + ' personas'} por emparejar.</p>`
      : n < 2
        ? '<p>Hacen falta al menos dos parejas.</p>'
        : S.fg && !pu
          ? '<p>Para hacer grupos hacen falta al menos tres parejas. Con dos, se juega solo la final.</p>'
          : '';
    const fv = n >= 2 && (!S.fg || pu) ? formatoV(n, fo, t3) : {};
    for (const x of ['fgf', 'fgg', 'fgz', 'tpo']) $(x + 'n').innerHTML = fv[x] || '';
  }
  if (RAPIDA || GID) vistaT();
  tablero();
  if (act && act !== document.activeElement?.id) $(act)?.focus({ preventScroll: true });
};

const on = (id, fn) => $(id).addEventListener('click', fn);
on('chips', (e) => {
  const id = e.target.closest('button')?.dataset.p;
  if (id && RAPIDA) return perfil(name(id)); // en la rápida juegan todos los escritos: tocar es para la foto
  if (id)
    change(() => {
      const p = S.players.find((p) => p.id === id);
      if (!p) return;
      p.on = !p.on;
      S.pairs = S.pairs.filter((q) => q.a !== id && q.b !== id);
    });
});
on('todos', () => {
  const all = S.players.every((p) => p.on);
  change(
    () => {
      S.players.forEach((p) => (p.on = !all));
      if (all) S.pairs = [];
    },
    all && 'p',
    'Volver a como estaba',
  );
});
on('sep', () =>
  change(
    () => {
      S.pairs = [];
    },
    'q',
    'Recuperar las parejas',
  ),
);
const volver = () => {
  const b = back;
  if (b && !S.draw)
    change(() => {
      S = b.s;
    });
};
on('undo2', volver);
on('undo', volver);
on('free', (e) => {
  const id = e.target.closest('button')?.dataset.f;
  if (!id) return;
  if (!sel) {
    sel = id;
    render();
  } else if (sel === id) {
    sel = null;
    render();
  } else
    change(() => {
      S.pairs.push({ a: sel, b: id });
      sel = null;
    });
});
on('pairs', (e) => {
  const i = e.target.dataset.x;
  if (i != null) change(() => S.pairs.splice(+i, 1));
});
on('rnd', () =>
  change(() => {
    const f = shuffle(free());
    while (f.length > 1) S.pairs.push({ a: f.pop().id, b: f.pop().id });
  }),
);
const sortea = (n, lu) =>
  change(() => {
    S.nom = siguiente(n, nomTorneos());
    S.lu = lu;
    const f = formato(S.pairs.length);
    S.draw = {
      id: Date.now(),
      slots: f ? Array(f.z).fill(null) : makeSlots(S.pairs.length),
      w: {},
      ...(S.tp && hayTercero(S.pairs.length) && { tp: true }),
    };
    if (f) {
      const l = shuffle([...S.pairs.keys()]);
      S.draw.gr = [...Array(f.g).keys()].map((g) => l.filter((_, i) => i % f.g === g));
    }
  });
let sorteando = false;
on('draw', async () => {
  if (RAPIDA) return ver('torneo'); // en el torneo suelto es «Aceptar»: el sorteo se hace al empezar
  const n = $('tnom').value.trim();
  // en la partida rápida no hay historial: el nombre y la ciudad no hacen falta
  if (falta(['tnom', !n && !RAPIDA], ['tlu', !$('tlu').value.trim() && !RAPIDA])) {
    $('tce').textContent = '';
    $('dfa').textContent = ROJO;
    $('dfa').scrollIntoView({ behavior: 'smooth', block: 'end' });
    return;
  }
  if (sorteando) return;
  sorteando = true;
  const lu = RAPIDA ? null : await ciT.mira();
  sorteando = false;
  if (S.draw || S.pairs.length < 2) return;
  if (!lu && !RAPIDA) {
    falta(['tlu', true]);
    $('dfa').textContent = 'Revisa la ciudad.';
    $('tce').textContent = '';
    $('tc').scrollIntoView({ behavior: 'smooth' });
    return;
  }
  $('dfa').textContent = $('tce').textContent = '';
  if (GID) {
    // en un grupo es «Aceptar»: se guardan el nombre y la ciudad, y el sorteo se hace al empezar
    change(() => {
      S.nom = n;
      S.lu = lu;
    });
    return ver('torneo', 'previa');
  }
  sortea(n, lu);
  scrollTo(0, 0);
});
const tocaP = (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.lib) return libera(b); // en un grupo: soltar la partida que lleva otro móvil
  if (MIRA && !b.dataset.j) return; // en el torneo de otro, solo «Jugar esta partida»
  const k = b.dataset.j || b.dataset.rs || (b.dataset.x && b.dataset.r + '_' + b.dataset.m);
  if (!k) return;
  const va = () => {
      if (!b.dataset.j) return resultado(k);
      cur = k;
      ver('marcador');
    },
    // semifinales, final y tercer puesto: antes de empezar, se elige a cuántos juegos y vacas
    sigue = () =>
      (k === 't_0' || rounds() - 1 - parseInt(k) < 2) && S.draw.w[k] == null && !S.draw.m?.[k]?.l?.length
        ? pideFinal(k, va)
        : va();
  if (GID && b.dataset.j) return coge(k, sigue); // la coge este móvil: otro ya no puede
  if (GID && ocupada(k)) return say(ocupada(k));
  sigue();
};
let yVa = null;
const eligeY = () => ({ ...reglas(yVa.k), j: +$('yf').elements.yj.value, v: +$('yf').elements.yv.value });
const pideFinal = (k, va) => {
  yVa = { k, va };
  // en la otra semifinal, de entrada lo que se eligió en la primera
  const R = { ...reglas(k), ...(!S.draw.c?.[k] && S.draw.c?.[parseInt(k) + '_' + (1 - k.split('_')[1])]) };
  $('yh').textContent = k === 't_0' ? 'Tercer y cuarto puesto' : rounds() - 1 - parseInt(k) ? 'Semifinal' : 'La final';
  $('yf').elements.yj.value = R.j;
  $('yf').elements.yv.value = R.v;
  $('yr').textContent = frase(R);
  $('dy').showModal();
};
$('yf').addEventListener('change', () => ($('yr').textContent = frase(eligeY())));
$('yf').addEventListener('submit', (e) => {
  e.preventDefault();
  const { k, va } = yVa,
    { m, j, v } = eligeY();
  $('dy').close();
  change(() => (S.draw.c = { ...S.draw.c, [k]: { m, j, v } }));
  va();
});
on('yx', () => $('dy').close());
on('br', tocaP);
$('br').addEventListener('scroll', brMas, { passive: true });
addEventListener('resize', brMas);
on('fgl', (e) => {
  const s = e.target.closest('summary');
  if (s) {
    abG[S.draw.id + '_' + s.dataset.g] = !s.parentNode.open;
    return;
  }
  tocaP(e);
});
on('fg0', () =>
  change(() => {
    delete S.fg;
  }),
);
on('fg1', () =>
  change(() => {
    S.fg = S.fg || { g: 0, z: 0 };
  }),
);
on('tp0', () =>
  change(() => {
    delete S.tp;
  }),
);
on('tp1', () =>
  change(() => {
    S.tp = true;
  }),
);
on('fgg', (e) => {
  const g = +e.target.closest('button')?.dataset.g;
  if (g)
    change(() => {
      S.fg = { g, z: 0 };
    });
});
on('fgz', (e) => {
  const z = +e.target.closest('button')?.dataset.z,
    f = formato(S.pairs.length);
  if (z && f)
    change(() => {
      S.fg = { g: f.g, z };
    });
});

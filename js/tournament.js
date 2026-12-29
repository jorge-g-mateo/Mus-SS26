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
const textoG = (n, f, t3) => {
  const a = Math.max(...f.t),
    b = Math.min(...f.t),
    na = f.t.filter((x) => x === a).length,
    nb = f.t.length - na,
    gr = (c, k) => (c === 1 ? 'uno de ' + k : c + ' de ' + k);
  return (
    n +
    ' parejas en ' +
    (f.g === 1
      ? 'un solo grupo'
      : f.g + ' grupos' + (nb ? ': ' + gr(na, a) + ' y ' + gr(nb, b) : ' de ' + a)) +
    '. En cada grupo juegan todas contra todas. '.replace(
      'En cada grupo juegan',
      f.g === 1 ? 'Juegan' : 'En cada grupo juegan',
    ) +
    quienPasa(f.g, f.z) +
    ' Son ' +
    (f.pg + f.z - 1 + t3) +
    ' partidas: ' +
    f.pg +
    ' de grupos y ' +
    (f.z - 1 + t3) +
    ' de eliminatoria.'
  );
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
        `<div class="jj"><button class="j" id="jt_0" data-j="t_0">${rotulo('t_0', w)}</button><button class="j" id="rt_0" data-rs="t_0">${w == null ? 'Resultado' : (tanteo('t_0', reglas('t')) || []).join(' a ') || 'Resultado'}</button></div>`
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
    em = pisa('g0_0');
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
              ? `<tr class="${(fin ? pa.has(y.x) : h && i < q) ? 'pa' : ''}"><td>${i + 1}</td><td>${esc(pn(y.x))}</td><td>${y.pj}</td><td>${y.v}</td><td>${y.d > 0 ? '+' : ''}${y.d}</td></tr>`
              : '<tr><td></td><td>…</td><td></td><td></td><td></td></tr>',
          )
          .join('') +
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
                  `<div class="jj">${em ? '' : `<button class="j" id="j${k}" data-j="${k}">${rotulo(k, w)}</button>`}<button class="j" id="r${k}" data-rs="${k}">${w == null ? 'Resultado' : (tanteo(k, R) || []).join(' a ') || 'Resultado'}</button></div></div>`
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
  if (tv === 'cuadro' && !d) tv = 'crear';
  if (tv === 'crear' && d) tv = 'cuadro';
  $('vtorneo').dataset.s = tv;
  $('tti').textContent =
    tv === 'crear'
      ? 'Crear torneo'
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
                    if (hide) return '<span>…</span>';
                    if (x === -1) return '<span>Pasa directo</span>';
                    if (x == null) return '<span>Por decidir</span>';
                    const can = !bye && t[0] != null && t[1] != null && shown >= pasos(d);
                    return `<button id="b${r}_${m}_${k}" data-r="${r}" data-m="${m}" data-x="${x}" ${can ? '' : 'disabled'} aria-pressed="${!bye && w === x}" class="${bye || w == null ? '' : w === x ? 'w' : 'l'}">${esc(pn(x))}</button>`;
                  })
                  .join('') +
                (!bye && t[0] != null && t[1] != null && shown >= pasos(d)
                  ? `<div class="jj"><button class="j" id="j${r}_${m}" data-j="${r}_${m}">${rotulo(r + '_' + m, w)}</button><button class="j" id="r${r}_${m}" data-rs="${r}_${m}">${w == null ? 'Resultado' : (tanteo(r + '_' + m, reglas('t')) || []).join(' a ') || 'Resultado'}</button></div>`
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
      ? 'Toca a quien vaya a jugar. Los que están en claro, juegan.'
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
    let z = 2;
    while (z < n) z *= 2;
    const by = z - n,
      fo = formato(n),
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
    $('draw').disabled = n < 2 || fr.length > 0;
    $('gh').textContent = fr.length
      ? (fr.length === 1 ? 'Falta 1 persona' : 'Faltan ' + fr.length + ' personas') + ' por emparejar.'
      : n < 2
        ? 'Hacen falta al menos dos parejas.'
        : S.fg && !pu
          ? 'Para hacer grupos hacen falta al menos tres parejas. Con dos, se juega solo la final.'
          : fo
            ? textoG(n, fo, t3)
            : n +
              ' parejas, ' +
              (n - 1 + t3) +
              (n === 2 ? ' partida' : ' partidas') +
              ' en total. ' +
              (by
                ? (by === 1 ? 'Una pareja pasa' : by + ' parejas pasan') +
                  ' directamente a la segunda ronda, por sorteo.' +
                  (pu ? ' Con fase de grupos no pasa nadie sin jugar.' : '')
                : 'Cuadro completo: nadie pasa sin jugar.');
  }
  tablero();
  if (act && act !== document.activeElement?.id) $(act)?.focus({ preventScroll: true });
};

const on = (id, fn) => $(id).addEventListener('click', fn);
on('chips', (e) => {
  const id = e.target.closest('button')?.dataset.p;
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
let sorteando = false;
on('draw', async () => {
  const n = $('tnom').value.trim();
  if (falta(['tnom', !n], ['tlu', !$('tlu').value.trim()])) {
    $('tce').textContent = '';
    $('dfa').textContent = ROJO;
    $('dfa').scrollIntoView({ behavior: 'smooth', block: 'end' });
    return;
  }
  if (sorteando) return;
  sorteando = true;
  const lu = await ciT.mira();
  sorteando = false;
  if (S.draw || S.pairs.length < 2) return;
  if (!lu) {
    falta(['tlu', true]);
    $('dfa').textContent = 'Revisa la ciudad.';
    $('tce').textContent = '';
    $('tc').scrollIntoView({ behavior: 'smooth' });
    return;
  }
  $('dfa').textContent = $('tce').textContent = '';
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
  scrollTo(0, 0);
});
const tocaP = (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.j) {
    cur = b.dataset.j;
    ver('marcador');
    return;
  }
  if (b.dataset.rs) {
    resultado(b.dataset.rs);
    return;
  }
  if (b.dataset.x) resultado(b.dataset.r + '_' + b.dataset.m);
};
on('br', tocaP);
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

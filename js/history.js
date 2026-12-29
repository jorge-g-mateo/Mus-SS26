// Pantallas del historial, copias y borrado.

const HT = {
  inicio: '',
  resultados: 'Resultados',
  parejas: 'Parejas y récords',
  mapa: 'Dónde jugamos',
  datos: 'Copias y borrar',
};
const historial = () => {
  inicio();
  if ($('vhistorial').hidden) return;
  const todas = Object.entries(H)
      .map(([id, x]) => ({ id, ...x }))
      .sort((a, b) => b.t - a.t),
    sel = [...todas].reverse(),
    pj = ver_,
    vivo = gente().includes(pj);
  if ($('vhistorial').dataset.s === 'jugador' && !vivo && !todas.some((x) => x.p.flat().includes(pj)))
    trozo('historial', 'inicio');
  $('pfb').hidden = !vivo;
  $('pfi').innerHTML = esFoto(F[pj])
    ? `<img src="${F[pj]}" alt="Foto de ${esc(pj)}">`
    : `<span class="fo0">${esc((pj || '?')[0])}</span>`;
  const d = pj ? numeros(pj, sel) : null,
    hay = !!d?.pj;
  $('hg').hidden = !hay;
  $('hyo').innerHTML =
    seis(d || numeros('', [])) +
    (hay ? '' : '<p style="margin-top:14px">Todavía no ha jugado ninguna partida guardada.</p>');
  if (hay) {
    const ul = d.fo.slice(-10),
      mx = Math.max(1, ...d.la.flat()),
      hl = d.la.flat().some(Boolean);
    $('hg').innerHTML =
      '<div class="gx"><div><h3>Últimas partidas</h3><div class="fo">' +
      ul.map((x) => `<i class="${x.g ? 's' : ''}" title="${fecha(x.x.t)}">${x.g ? 'G' : 'P'}</i>`).join('') +
      '</div></div>' +
      (d.pj > 9 ? '<div><h3>Evolución</h3><p>% de victorias</p><div id="hev"></div></div>' : '') +
      (Object.keys(d.mes).length > 1 ? '<div><h3>Mes a mes</h3>' + LEY + '<div id="hms"></div></div>' : '') +
      (hl
        ? '<div><h3>Puntos en cada lance</h3><div class="le"><span>A favor</span><span>En contra</span></div>' +
          LAN.map(
            (n, k) =>
              `<div class="la"><b>${n}</b>${[0, 1].map((q) => `<div class="lb"><i style="width:${(100 * d.la[q][k]) / mx}%"></i>${d.la[q][k]}</div>`).join('')}</div>`,
          ).join('') +
          '</div>'
        : '') +
      '<div><h3>Con quién juega</h3>' +
      LEY +
      barras(d.co, 1) +
      '</div>' +
      '<div><h3>Contra quién juega</h3>' +
      LEY +
      barras(d.ri, 1) +
      '</div><div><h3>Logros</h3><div class="lo">' +
      [
        ['🥇', 'Primera victoria', 'Gana una partida', d.g > 0],
        ['🏆', 'Campeón', 'Gana un torneo', d.tg > 0],
        ['🔥', 'En racha', 'Gana 3 seguidas', d.mejor > 2],
        ['🌋', 'Imparable', 'Gana 5 seguidas', d.mejor > 4],
        ['💪', 'Remontada', 'Pierde el primer juego y gana', d.re > 0],
        ['🧹', 'Paliza', 'Gana un juego por 25 puntos', d.pm >= 25],
        ['🎲', 'Valiente', 'Gana 10 órdagos', d.od[0] > 9],
        ['🤝', 'Buena pareja', 'Gana con 5 compañeros', Object.values(d.co).filter((x) => x[0]).length > 4],
        ['🃏', 'Veterano', 'Juega 50 partidas', d.pj > 49],
      ]
        .map(
          ([i, n, c, ok]) =>
            `<div class="${ok ? 's' : ''}"><i aria-hidden="true">${i}</i><b>${n}</b>${c}${ok ? '<span hidden>, conseguido</span>' : ''}</div>`,
        )
        .join('') +
      '</div></div></div>';
    if ($('hev')) evolucion(d);
    if ($('hms')) meses(d);
  }
  // grupo
  const pe = {},
    pa = {},
    ode = {},
    rac = {},
    cop = {};
  let pal = null;
  const su = (o, k, g) => {
    o[k] = o[k] || [0, 0];
    o[k][0] += g;
    o[k][1]++;
  };
  sel.forEach((x) => {
    x.p.forEach((q, i) => {
      const g = +(x.w === i);
      q.forEach((n) => {
        su(pe, n, g);
        if (g && x.tor && x.ro === 0) cop[n] = (cop[n] || 0) + 1;
      });
      if (q.length === 2) {
        const k = [...q].sort(orden).join(FIN_),
          z = (rac[k] = rac[k] || [0, 0]);
        su(pa, k, g);
        ode[k] = (ode[k] || 0) + x.o[i];
        z[0] = g ? z[0] + 1 : 0;
        z[1] = Math.max(z[1], z[0]);
      }
    });
    x.j.forEach((z) => {
      const [a, b] = z.split('-').map(Number);
      const df = Math.abs(a - b);
      if (!pal || df > pal.df) pal = { df, z: [Math.max(a, b), Math.min(a, b)], x, q: a > b ? 0 : 1 };
    });
  });
  const eq = (x, i) => x.p[i].join(' y ') || ['Nosotros', 'Ellos'][i],
    ts = sel.filter((x) => x.tor && x.ro === 0).reverse(),
    rk = Object.entries(rac)
      .map(([n, z]) => [n, z[1]])
      .sort((a, b) => b[1] - a[1])[0],
    ok = Object.entries(ode).sort((a, b) => b[1] - a[1])[0],
    mp = Object.entries(pa)
      .filter((x) => x[1][1] > 2)
      .sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1] || b[1][1] - a[1][1])[0];
  $('hre').innerHTML = cajas([
    [sel.length, sel.length === 1 ? 'partida' : 'partidas'],
    [ts.length, ts.length === 1 ? 'torneo' : 'torneos'],
    [Object.keys(pe).length, 'personas'],
  ]);
  $('hmn').innerHTML = [
    ['resultados', 'Los torneos y las partidas sueltas'],
    ['parejas', 'Quién juega mejor con quién'],
    ['mapa', 'Los sitios en los que se ha jugado'],
    ['datos', 'Guardar, restaurar o borrar'],
  ]
    .map(
      ([k, t]) =>
        `<button data-h="${k}" class="h-${k}"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="${{ resultados: 'M4 6h20v16H4zM14 6v16M8 11v6M18 11h3v6h-3z', parejas: 'M8 4h12v8a6 6 0 0 1-12 0zM8 6H4c0 5 2 7 5 7M20 6h4c0 5-2 7-5 7M14 18v5M9 24h10', mapa: 'M14 25c6-7 8-11 8-14a8 8 0 0 0-16 0c0 3 2 7 8 14zM14 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6', datos: 'M14 4v12M9 11l5 5 5-5M4 18v6h20v-6' }[k]}"/></svg><b>${HT[k]}</b><small>${esc(t)}</small></button>`,
    )
    .join('');
  $('hcl').innerHTML = sel.length
    ? podio(pe) +
      (Object.keys(pe).length > 3
        ? LEY + barras(pe, 1, 3)
        : Object.keys(pe).length < 3
          ? LEY + barras(pe, 1)
          : '')
    : '<p>Saldrá aquí cuando acabéis la primera partida.</p>';
  mapaL = sitiosL(sel);
  pintaMapa();
  const rec = (e, t, v, ns, m) =>
      `<div><i aria-hidden="true">${e}</i><span>${t}</span><strong>${v ?? '–'}</strong>${ns?.length ? retratos(ns) + `<b>${esc(ns.join(' y '))}</b>` : ''}${ns && m ? `<span>${m}</span>` : ''}</div>`,
    par = (n) => n.split(FIN_);
  $('hta').innerHTML = !sel.length
    ? '<div class="bn b1 vac">' +
      copaS +
      '<p>La primera copa está por ganar. Los récords saldrán cuando acabéis la primera partida.</p></div>'
    : '<div class="bn b1"><h3>Palmarés</h3>' +
      (ts.length
        ? '<div class="co">' +
          ts
            .map(
              (x) =>
                `<div>${copaS}<span>${retratos(x.p[x.w])}<b>${esc(eq(x, x.w))}</b><small>${esc(x.tn || 'Torneo')}, ${fecha(x.tor) + esc(enSitio(x))}</small><small>Final contra ${esc(eq(x, 1 - x.w))}</small></span></div>`,
            )
            .join('') +
          '</div><div class="vi">' +
          Object.entries(cop)
            .sort((a, b) => b[1] - a[1] || orden(a[0], b[0]))
            .map(
              ([n, c]) =>
                `<button data-q="${esc(n)}">${retratos([n])}<b>${esc(n)}</b><span role="img" aria-label="${c} ${c === 1 ? 'torneo' : 'torneos'}">${copaS.repeat(Math.min(c, 4))}</span><strong>${c}</strong></button>`,
            )
            .join('') +
          '</div>'
        : '<p style="margin-bottom:26px">La primera copa está por ganar.</p>') +
      '</div><div class="bn b2"><h3>Récords</h3><div class="rec">' +
      rec('🔥', 'Mejor racha', rk?.[1] > 1 ? rk[1] : null, rk?.[1] > 1 && par(rk[0]), 'victorias seguidas') +
      rec(
        '🤝',
        'Mejor pareja',
        mp ? Math.round((100 * mp[1][0]) / mp[1][1]) + '%' : null,
        mp && par(mp[0]),
        mp && mp[1][0] + '-' + (mp[1][1] - mp[1][0]),
      ) +
      rec('💥', 'Más órdagos ganados', ok?.[1] || null, ok?.[1] && par(ok[0])) +
      rec(
        '🧹',
        'Mayor paliza',
        pal ? pal.z.join('-') : null,
        pal && (pal.x.p[pal.q].length ? pal.x.p[pal.q] : [eq(pal.x, pal.q)]),
        pal && 'a ' + esc(eq(pal.x, 1 - pal.q)),
      ) +
      '</div></div><div class="bn"><h3>Parejas</h3>' +
      (Object.keys(pa).length ? LEY + barras(pa, 0) : '<p>Saldrán cuando juguéis por parejas.</p>') +
      '</div>';
  // partidas
  const vi = new Set(),
    su2 = todas.filter((x) => !x.tor),
    tn = todas.filter((x) => x.tor && !vi.has(x.tor) && vi.add(x.tor)).sort((a, b) => b.tor - a.tor);
  resultados(todas);
  $('hu').hidden = !borrado;
  const enM = S.draw && win(rounds() - 1, 0) == null ? S.draw.id : 0,
    fila = (d, t, m) =>
      `<div class="ge"><span>${t}<small>${m}</small></span><button ${d}>Borrar</button></div>`,
    gt = tn.filter((x) => x.tor !== enM);
  $('gpa').innerHTML =
    (gt.length
      ? '<h4>Torneos</h4>' +
        gt
          .map((x) => fila(`data-t="${x.tor}"`, esc(x.tn || 'Torneo'), fecha(x.tor) + esc(enSitio(x))))
          .join('')
      : '') +
      (su2.length
        ? '<h4>Partidas sueltas</h4>' +
          ((z) =>
            z.slice(0, 12).join('') +
            (z.length > 12
              ? `<details class="mas"><summary>Ver ${z.length - 12} más</summary>${z.slice(12).join('')}</details>`
              : ''))(
            su2.map((x) =>
              fila(
                `data-x="${esc(x.id)}"`,
                esc(x.n || 'Partida suelta'),
                x.p.map((q, i) => esc(q.join(' y ') || ['Nosotros', 'Ellos'][i])).join(' contra ') +
                  '. ' +
                  fecha(x.t) +
                  esc(enSitio(x)),
              ),
            ),
          )
        : '') +
      (gt.length + su2.length > 1
        ? '<button class="tod" data-all="1">Borrar todos los resultados</button>'
        : '') || '<p>No hay nada guardado.</p>';
  $('gge').innerHTML = [...gente()]
    .sort(orden)
    .map(
      (n) =>
        `<div class="ge">${retratos([n])}<span>${esc(n)}</span><button data-p="${esc(n)}">Borrar</button></div>`,
    )
    .join('');
  const uc = lee('mus-copia');
  $('huc').textContent = uc
    ? 'Última copia: ' + fecha(uc) + '.'
    : todas.length
      ? 'Todavía no has hecho ninguna copia.'
      : '';
  $('hst').textContent =
    todas.length + (todas.length === 1 ? ' partida guardada ' : ' partidas guardadas ') + 'en este móvil.';
};
on('pve', () => {
  cam = [{ tab: 'partida', y: scrollY }];
  fil = { q: '', c: '', d: '' };
  trozo('historial', 'resultados');
  ver('historial');
});
on('pfb', () => perfil(ver_));
on('gcr', () => perfil(null));
const mira = (e) => {
  const sv = e.target.closest?.('#hev svg');
  if (!sv || !puntos.length) return;
  const b = sv.getBoundingClientRect(),
    x = ((e.clientX - b.left) * sv.viewBox.baseVal.width) / b.width,
    q = puntos.reduce((a, c) => (Math.abs(c.X - x) < Math.abs(a.X - x) ? c : a));
  const o = $('hpu');
  o.setAttribute('cx', q.X);
  o.setAttribute('cy', q.Y);
  o.setAttribute('visibility', 'visible');
  $('ho').textContent =
    fecha(q.x.t) + ': ' + (q.g ? 'ganada' : 'perdida') + ', ' + Math.round(q.v) + ' % hasta ahí';
};
$('hg').addEventListener('pointermove', mira);
$('hg').addEventListener('pointerdown', mira);
let anchoH = innerWidth;
addEventListener('resize', () => {
  if (innerWidth !== anchoH) {
    anchoH = innerWidth;
    historial();
  }
});
const quitaPersona = (n) => {
  const p = S.players.find((p) => p.n === n);
  if (!p) return '';
  if (S.draw && win(rounds() - 1, 0) == null && S.pairs.some((q) => q.a === p.id || q.b === p.id))
    return n + ' está jugando el torneo que hay en marcha.';
  delete F[n];
  guardaF();
  if (libre.q) {
    libre =
      cuenta(libre.l, reglas('libre')).win != null
        ? { l: [], n: mano(), ant: anterior() }
        : { ...libre, q: libre.q.map((l) => l.map((x) => (x === n ? '' : x))) };
    mete('mus-suelto', libre);
  }
  change(() => {
    if (S.draw && win(rounds() - 1, 0) != null) {
      S.draw = null;
      S.pairs = [];
    }
    S.players = S.players.filter((x) => x !== p);
    S.pairs = S.pairs.filter((q) => q.a !== p.id && q.b !== p.id);
  });
  return '';
};
on('hs', (e) => {
  const b = e.target.closest('.ge button,.tod');
  if (!b) return;
  if (!b.classList.contains('si')) {
    document.querySelectorAll('#hs .si').forEach((x) => {
      x.classList.remove('si');
      x.textContent = x.dataset.all ? 'Borrar todos los resultados' : 'Borrar';
    });
    b.classList.add('si');
    b.textContent = '¿Seguro?';
    return;
  }
  const { x, t, p, all } = b.dataset;
  if (p) {
    $('hme').textContent = quitaPersona(p);
    historial();
    return;
  }
  const enM = S.draw && win(rounds() - 1, 0) == null ? 't' + S.draw.id + '_' : null,
    ids = x
      ? [x]
      : Object.keys(H).filter((i) => (all ? !enM || !i.startsWith(enM) : i.startsWith('t' + t + '_')));
  if (!enM && S.draw && (all || S.draw.id === +t))
    change(() => {
      S.draw = null;
      S.pairs = [];
    });
  borrado = ids.map((i) => [i, H[i]]);
  if (ids.includes(libre.id)) {
    libre = { l: [], n: mano(), ant: anterior() };
    mete('mus-suelto', libre);
  }
  ids.forEach((i) => guarda(i, null));
  $('hme').textContent = '';
  historial();
});
on('hu', () => {
  const b = borrado;
  borrado = null;
  b.forEach(([i, x]) => {
    const t = x.t;
    H[i] = { t };
    guarda(i, x);
  });
  historial();
});
on('hex', async () => {
  const tx = JSON.stringify({ app: 'mus-ss26', S, H, F }),
    nf = 'Copia mus ' + new Date().toLocaleDateString('sv') + '.json',
    f = new File([tx], nf, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) {
      await navigator.share({ files: [f] });
      $('hme').textContent = 'Copia hecha.';
      mete('mus-copia', Date.now());
      historial();
      return;
    }
  } catch (e) {
    if (e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f);
  a.download = nf;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 9000);
  $('hme').textContent = 'Copia guardada en Descargas.';
  mete('mus-copia', Date.now());
  historial();
});
on('him', () => $('hfi').click());
$('hfi').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'mus-ss26' || !d.H || !esObj(d.S)) throw 0;
    const dS = saneaS(d.S);
    if (!dS) throw 0;
    d.S = dS;
    let n = 0;
    for (const [id, x] of Object.entries(saneaH(d.H)))
      if (!H[id] && /^[\w-]+$/.test(id)) {
        H[id] = x;
        n++;
      }
    if (n) enLocal();
    for (const [k, x] of Object.entries(d.F || {})) if (!F[k] && esFoto(x)) F[k] = x;
    guardaF();
    change(() => {
      const ya = new Set(gente().map((x) => x.toLowerCase()));
      if (!S.draw && d.S.draw) {
        S.players = [
          ...d.S.players,
          ...S.players.filter(
            (q) => !d.S.players.some((z) => z.id === q.id || z.n.toLowerCase() === q.n.toLowerCase()),
          ),
        ];
        if (d.S.lu) S.lu = d.S.lu;
        S.pairs = d.S.pairs;
        S.draw = d.S.draw;
        if (d.S.nom != null) S.nom = d.S.nom;
        if (d.S.cuota != null) S.cuota = d.S.cuota;
        if (d.S.cfg) S.cfg = d.S.cfg;
        if (d.S.fg) S.fg = d.S.fg;
        if (d.S.tp) S.tp = true;
      } else
        d.S.players.forEach((q) => {
          if (!ya.has(q.n.toLowerCase()))
            S.players.push({ ...q, id: 'j' + Math.random().toString(36).slice(2), on: false });
        });
    });
    $('hme').textContent = n === 1 ? 'Recuperada 1 partida.' : 'Recuperadas ' + n + ' partidas.';
    historial();
  } catch (x) {
    $('hme').textContent = 'Ese archivo no es una copia de esta página.';
  }
});
navigator.storage?.persist?.().catch(() => {});

// Pantallas del historial y lo de gestionar: corregir, borrar y recuperar partidas.

const HT = {
  inicio: '',
  resultados: 'Resultados',
  parejas: 'Parejas y récords',
  mapa: 'Dónde jugamos',
  datos: 'Gestionar',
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
  $('pfc').innerHTML = !GID ? '' : conCuenta(pj) ? conVF('Con cuenta') : 'Sin cuenta'; // en un grupo, si tiene su cuenta unida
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
      '</div><div><h3>Logros</h3>' +
      logros(logrosDe(d)) +
      '</div></div>';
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
    ['datos', 'Corregir o borrar partidas'],
  ]
    .map(
      ([k, t]) =>
        `<button data-h="${k}" class="h-${k}"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="${{ resultados: 'M4 6h20v16H4zM14 6v16M8 11v6M18 11h3v6h-3z', parejas: 'M8 4h12v8a6 6 0 0 1-12 0zM8 6H4c0 5 2 7 5 7M20 6h4c0 5-2 7-5 7M14 18v5M9 24h10', mapa: 'M14 25c6-7 8-11 8-14a8 8 0 0 0-16 0c0 3 2 7 8 14zM14 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6', datos: 'M5 23l1.5-6L19 4.5a3 3 0 0 1 4.2 4.2L10.8 21.2zM16.8 6.8l4.2 4.2' }[k]}"/></svg><b>${HT[k]}</b><small>${esc(t)}</small></button>`,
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
      `<div><i aria-hidden="true">${dib(e)}</i><span>${t}</span><strong>${v ?? '–'}</strong>${ns?.length ? retratos(ns) + `<b>${esc(ns.join(' y '))}</b>` : ''}${ns && m ? `<span>${m}</span>` : ''}</div>`,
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
      rec('llama', 'Mejor racha', rk?.[1] > 1 ? rk[1] : null, rk?.[1] > 1 && par(rk[0]), 'victorias seguidas') +
      rec(
        'pareja',
        'Mejor pareja',
        mp ? Math.round((100 * mp[1][0]) / mp[1][1]) + '%' : null,
        mp && par(mp[0]),
        mp && mp[1][0] + '-' + (mp[1][1] - mp[1][0]),
      ) +
      rec('estallido', 'Más órdagos ganados', ok?.[1] || null, ok?.[1] && par(ok[0])) +
      rec(
        'escoba',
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
    gt = tn.filter((x) => x.tor !== enM && (!GID || grupoPuede(x.id))),
    su3 = GID ? su2.filter((x) => grupoPuede(x.id)) : su2; // en un grupo, las suyas (el admin, todas)
  $('gpa').innerHTML =
    (gt.length
      ? '<h4>Torneos</h4>' +
        gt
          .map((x) => fila(`data-t="${x.tor}"`, esc(x.tn || 'Torneo'), fecha(x.tor) + esc(enSitio(x))))
          .join('')
      : '') +
      (su3.length
        ? '<h4>Partidas sueltas</h4>' +
          ((z) =>
            z.slice(0, 12).join('') +
            (z.length > 12
              ? `<details class="mas"><summary>Ver ${z.length - 12} más</summary>${z.slice(12).join('')}</details>`
              : ''))(
            su3.map((x) =>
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
      (gt.length + su3.length > 1 && !GID
        ? '<button class="tod" data-all="1">Borrar todos los resultados</button>'
        : '') || '<p>No hay nada guardado.</p>';
  $('gge').innerHTML = [...gente()]
    .sort(orden)
    .map(
      (n) =>
        `<div class="ge">${retratos([n])}<span>${esc(n)}</span><button data-p="${esc(n)}">Borrar</button></div>`,
    )
    .join('');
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
    mete(KS, libre);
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
    mete(KS, libre);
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
navigator.storage?.persist?.().catch(() => {});

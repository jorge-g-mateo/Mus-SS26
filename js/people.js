// Inicio, torneos pasados y perfiles.

// Inicio: torneo en curso, últimos torneos y la gente
const torneos = () => {
  const m = {};
  for (const [id, x] of Object.entries(H)) if (x.tor) (m[x.tor] = m[x.tor] || []).push({ id, ...x });
  return Object.entries(m)
    .map(([k, l]) => ({ k: +k, l, f: l.find((x) => x.ro === 0), tn: l[0].tn || 'Torneo' }))
    .filter((t) => t.f)
    .sort((a, b) => b.k - a.k);
};
const inicio = () => {
  [
    ['nombresL', nomSueltas()],
    ['nombresT', nomTorneos()],
  ].forEach(([i, l]) => {
    $(i).innerHTML = bases(l)
      .map((n) => `<option value="${esc(n)}">`)
      .join('');
  });
  const d = S.draw,
    fin = d && win(rounds() - 1, 0) != null,
    ts = torneos(),
    n = Object.keys(H).length;
  $('ihoy').hidden = !d || fin;
  if (GID) {
    otrosT();
    // un torneo cada vez en el grupo: con uno en juego (el suyo o el de otro), solo se puede ir a ese (Jorge, 30-12-2026)
    $('tnew').hidden = (d && !fin) || OTROS;
    if ($('tnew').hidden) $('tnt').textContent = 'Con un torneo en juego no se puede crear otro.';
  }
  if (d && !fin) {
    const tot = totalP(),
      h = claves().filter(([k]) => d.w[k] != null).length;
    $('ihn').textContent = nomT() || 'Torneo';
    $('iht').textContent = 'En juego: ' + h + ' de ' + tot + (tot === 1 ? ' partida' : ' partidas') + '.';
  }
  $('sum').textContent = n
    ? ts.length + (ts.length === 1 ? ' torneo y ' : ' torneos y ') + n + (n === 1 ? ' partida' : ' partidas')
    : 'Aquí empieza todo';
  $('ilt').innerHTML =
    ts
      .slice(0, 12)
      .map(
        (t) =>
          `<button data-o="${t.k}">${retratos(t.f.p[t.f.w])}<span><b>${esc(t.tn)}</b><small>${fecha(t.k)}${esc(enSitio(t.f))}. Campeones: ${esc(t.f.p[t.f.w].join(' y '))}</small></span></button>`,
      )
      .join('') || '<p>Cuando acabe un torneo, se quedará guardado aquí.</p>';
  $('igp').textContent = gente().length
    ? GID
      ? 'Toca a alguien para ver su perfil.' // en un grupo, la gente la lleva el admin en Jugar online
      : 'Toca a alguien para ver o editar su perfil.'
    : 'Aún no hay nadie. Toca «Crear persona» y añade a tu grupo.';
  $('igl').innerHTML = [...gente()]
    .sort(orden)
    .map((x) => `<button data-n="${esc(x)}">${retratos([x])}<span>${conCuenta(x) ? conVF(x) : esc(x)}</span></button>`)
    .join('');
};
const abreTorneo = (k) => {
  if (S.draw?.id === k) {
    ver('torneo', true);
    return;
  }
  const t = torneos().find((x) => x.k === k);
  if (!t) return;
  const nu = (x) => +x.id.split('_').pop();
  tv = 'pasado';
  render();
  $('tti').textContent = t.tn;
  $('pas').innerHTML =
    `<div class="cam">${retratos(t.f.p[t.f.w])}<span>Campeones<b>${esc(t.f.p[t.f.w].join(' y '))}</b>${fecha(k)}${esc(enSitio(t.f))}</span></div><div class="brp">${[
      ...new Set(t.l.map((x) => x.ro)),
    ]
      .sort((a, b) => (b >= 10) - (a >= 10) || (a >= 10 ? a - b : ordRo(b) - ordRo(a)))
      .map(
        (ro) =>
          `<div class="col k${ro >= 10 ? 'g' : ro === 9 ? 1 : ro}"><h3>${rname(ro)}</h3><div class="ms">${t.l
            .filter((x) => x.ro === ro)
            .sort((a, b) => nu(a) - nu(b))
            .map(
              (x) =>
                `<div class="m">${x.p.map((q, i) => `<span class="${x.w === i ? 'w' : 'l'}">${esc(q.join(' y '))}${x.r ? `<b>${x.r[i]}</b>` : ''}</span>`).join('')}</div>`,
            )
            .join('')}</div></div>`,
      )
      .join('')}</div>`;
  scrollTo(0, 0);
};
let pq = null,
  pf = null;
const caraP = () => {
  const n = $('pen').value.trim();
  $('pei').innerHTML = esFoto(pf) ? `<img src="${pf}" alt="">` : `<span>${esc(n[0] || '?')}</span>`;
  $('peq').hidden = !pf;
};
const perfil = (n) => {
  pq = n;
  pf = n ? F[n] || null : null;
  $('pet').textContent = n ? 'Editar perfil' : 'Crear persona';
  $('pen').value = n || '';
  $('pem').textContent = '';
  $('ped').hidden = !n || (RAPIDA && !gente().includes(n)); // los del marcador rápido se cambian en Configurar
  $('ped').textContent = 'Eliminar';
  caraP();
  $('dper').showModal();
};
$('pen').addEventListener('input', caraP);
on('pep', () => $('pef').click());
on('peq', () => {
  pf = null;
  caraP();
});
on('pex', () => $('dper').close());
on('pecb', () => $('pecf').click());
for (const y of ['pef', 'pecf'])
  $(y).addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      pf = await recorta(f);
      $('pem').textContent = '';
      caraP();
    } catch (x) {
      $('pem').textContent = 'No se ha podido leer esa foto. Prueba con otra.';
    }
  });
$('dpf').addEventListener('submit', (e) => {
  e.preventDefault();
  const n = $('pen').value.trim().slice(0, 24);
  if (!n) {
    $('pem').textContent = 'Escribe un nombre.';
    return;
  }
  if (gente().some((x) => x !== pq && x.toLowerCase() === n.toLowerCase())) {
    $('pem').textContent = 'Ya hay alguien que se llama así.';
    return;
  }
  const v = pq,
    F0 = { ...F };
  if (v && v !== n) delete F[v];
  if (pf) F[n] = pf;
  else delete F[n];
  if (!guardaF()) {
    F = F0;
    $('pem').textContent = 'No queda sitio para esa foto en este dispositivo.';
    return;
  }
  if (!v) change(() => S.players.push({ id: 'j' + Date.now().toString(36), n, on: false }));
  else if (v !== n) {
    const c = (l) => l.map((x) => (x === v ? n : x));
    if (ver_ === v) {
      ver_ = n;
      $('hti').textContent = HT[$('vhistorial').dataset.s] || n;
    }
    Object.entries(H).forEach(([id, x]) => {
      if (x.p.flat().includes(v)) guarda(id, { ...x, p: x.p.map(c) });
    });
    if (libre.q || libre.ant) {
      libre = {
        ...libre,
        ...(libre.q && { q: libre.q.map(c) }),
        ...(libre.ant && { ant: { ...libre.ant, q: libre.ant.q.map(c) } }),
      };
      mete(KS, libre);
    }
    change(() => {
      const p = S.players.find((p) => p.n === v);
      if (p) p.n = n;
    });
  }
  $('dper').close();
  render();
  historial();
  partidaV();
});
let quien = '';
on('qux', () => $('dqu').close());
on('que', () => {
  $('dqu').close();
  perfil(quien);
});
on('quv', () => {
  ver_ = quien;
  $('dqu').close();
  cam = [{ tab: 'torneo', y: scrollY }];
  trozo('historial', 'jugador');
  ver('historial');
});
on('ped', () => {
  if ($('ped').textContent === 'Eliminar') {
    $('ped').textContent = 'Sí, eliminar';
    $('pem').textContent = RAPIDA ? '' : 'Sus partidas siguen en el historial.';
    return;
  }
  const m = quitaPersona(pq);
  if (m) $('pem').textContent = m;
  else {
    $('dper').close();
    historial();
  }
});

// Configurar una partida.

const elige = () => Object.fromEntries(['m', 'j', 'v'].map((k) => [k, +$('df').elements['c' + k].value]));
// Juegos o vacas a mitad de partida: se sigue con lo nuevo si no cambia nada de lo ya jugado.
// Los puntos no: cambiarían dónde acabó cada juego.
const sigueCon = (a, n) => {
  if (n.m !== a.m || !libre.l.length) return false;
  const x = cuenta(libre.l, a),
    y = cuenta(libre.l, n);
  return (
    (n.j === a.j || a.v === 1 || x.vs[0] + x.vs[1] === 0) &&
    y.todo.length === x.todo.length &&
    y.p.join() === x.p.join()
  );
};
const resumen = () => {
  const e = elige(),
    a = reglas('libre'),
    igual = ['m', 'j', 'v'].every((k) => e[k] === a[k]),
    sigueR = !igual && sigueCon(a, e),
    otra = cuenta(libre.l, a).win != null && ((!igual && !sigueR) || otros());
  $('dr').textContent = frase(e);
  $('da').textContent = otra
    ? 'La partida terminada se queda guardada y esta será nueva.'
    : sigueR
      ? 'La partida sigue como va, con esto nuevo.'
      : 'Al cambiar esto, la partida empieza de cero.';
  $('da').hidden = !otra && (!libre.l.length || igual);
};
// Cambiar la gente de una partida terminada y guardada es empezar otra, no reescribir aquella
const otros = () => {
  const a = (libre.q || []).flat();
  return a.some(Boolean) && QS.some((q, i) => $(q).value !== (a[i] || ''));
};
const QS = ['q00', 'q01', 'q10', 'q11'];
// Partida rápida: no hay gente guardada, así que en vez de elegir se escriben los nombres
if (RAPIDA)
  QS.forEach((q) => {
    const i = Object.assign(document.createElement('input'), { id: q, maxLength: 24, placeholder: 'Nombre' });
    i.autocomplete = 'off';
    i.setAttribute('aria-label', $(q).getAttribute('aria-label'));
    $(q).replaceWith(i);
  });
const listaQ = (v) => {
  if (RAPIDA) return QS.forEach((q, i) => ($(q).value = v[i] || ''));
  const ns = [...new Set([...gente(), ...v.filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'es'));
  QS.forEach((q, i) => {
    $(q).innerHTML =
      '<option value="">Sin elegir</option>' + ns.map((n) => `<option>${esc(n)}</option>`).join('');
    $(q).value = v[i] || '';
  });
};
const nombres = (va) => {
  const a = reglas('libre');
  sigue = !!va;
  lugares();
  $('dgu').textContent = va ? 'Empezar' : 'Guardar';
  const an = !hayAlgo() && libre.ant && Date.now() - (libre.ant.lt || 0) < 288e5 ? libre.ant : null;
  $('dno').value = $('dno').dataset.p = an?.nom ? siguiente(an.nom, nomSueltas()) : libre.nom || '';
  luD = an?.lu || libre.lu || null;
  $('dlu').dataset.p = an?.lu?.n || '';
  if (!an) $('dno').dataset.p = '';
  $('dlu').value = luD?.n || '';
  ciD.cierra();
  if (luD && !luD.c) vale.dlu = luD.n;
  $('dqe').textContent = '';
  falta(
    ['dno', va && !libre.nom],
    ['dlu', va && !libre.lu?.n],
    ...QS.map((q, i) => [q, !!va && !(libre.q || []).flat()[i]]),
  );
  if (va) $('dqe').textContent = ROJO;
  listaQ(
    (
      libre.q || [
        ['', ''],
        ['', ''],
      ]
    ).flat(),
  );
  aviso();
  ['m', 'j', 'v'].forEach((k) => ($('df').elements['c' + k].value = a[k]));
  resumen();
  $('dn').showModal();
};
const repe = () => {
  const v = QS.map((q) => $(q).value).filter(Boolean);
  return new Set(v).size < v.length;
};
const aviso = (t) => {
  $('dq').className = t ? 'mal' : '';
  $('dq').textContent =
    t ||
    (RAPIDA
      ? 'Los nombres son opcionales. No se guarda nada.'
      : GID
      ? gente().length < 4
        ? 'Hacen falta 4 jugadores en el grupo. Añádelos en Jugar online.'
        : 'Rellénalo todo: la partida se guarda en el historial del grupo.'
      : gente().length < 4
      ? 'Para elegir parejas, crea antes a la gente en Torneo. En blanco, es solo el marcador.'
      : 'Rellénalo todo para que se guarde. En blanco, es solo el marcador.');
};
$('dno').addEventListener('input', () => $('dno').classList.remove('falta'));
$('df').addEventListener('change', (e) => {
  if (e.target.value) e.target.classList.remove('falta');
  if (!$('df').querySelector('.falta')) $('dqe').textContent = '';
  resumen();
  aviso(repe() ? 'Has puesto a la misma persona dos veces.' : '');
});
on('dx', () => $('dn').close());
on('mcf', () => nombres());
$('df').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (repe()) {
    aviso('Has puesto a la misma persona dos veces.');
    return;
  }
  const t = $('dno').value.trim(),
    ci = $('dlu').value.trim(),
    qs = QS.map((q) => $(q).value);
  // todo en blanco (o solo lo que ya venía sugerido): marcador a secas, no se guarda
  if (!GID && !qs.some(Boolean) && t === ($('dno').dataset.p || '') && ci === ($('dlu').dataset.p || '') && !sigue) {
    const n = elige(),
      a = reglas('libre');
    $('dn').close();
    cur = 'libre';
    anota((x) => {
      delete x.nom;
      delete x.lu;
      delete x.q;
      if (['m', 'j', 'v'].some((k) => n[k] !== a[k])) {
        const sigueR = sigueCon(a, n);
        x.c = n;
        if (!sigueR) {
          x.l = [];
          x.n = mano();
          x.id = null;
        }
      }
    });
    return;
  }
  if (!RAPIDA && falta(['dno', !t], ['dlu', !ci], ...QS.map((q, i) => [q, !qs[i]]))) {
    $('dqe').textContent = ROJO;
    $('df').querySelector('.falta').scrollIntoView({ block: 'center' });
    return;
  }
  if (e.target.dataset.va) return;
  e.target.dataset.va = 1;
  const lu = RAPIDA ? null : await ciD.mira();
  delete e.target.dataset.va;
  if (!$('dn').open) return;
  if (!lu && !RAPIDA) {
    falta(['dlu', true]);
    $('dqe').textContent = 'Revisa la ciudad.';
    $('dlu').scrollIntoView({ block: 'center' });
    return;
  }
  $('dqe').textContent = '';
  const v = QS.map((q) => $(q).value),
    n = elige(),
    a = reglas('libre'),
    cambia = ['m', 'j', 'v'].some((k) => n[k] !== a[k]),
    sigueR = cambia && sigueCon(a, n),
    otra = (cuenta(libre.l, a).win != null && otros()) || (cambia && !sigueR);
  $('dn').close();
  cur = 'libre';
  anota((x) => {
    x.nom = siguiente(t, nomSueltas(otra ? null : x.id));
    x.lu = lu;
    x.lt = Date.now();
    x.q = [v.slice(0, 2), v.slice(2)];
    if (otra) {
      x.c = n;
      x.l = [];
      x.n = mano();
      x.id = null;
    } else if (sigueR) x.c = n;
  });
  if (sigue) ver('marcador');
});
if (document.fullscreenEnabled) {
  $('mf').hidden = false;
  on('mf', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await document.documentElement.requestFullscreen();
        await screen.orientation?.lock?.('landscape');
      }
    } catch (e) {}
  });
  document.addEventListener(
    'fullscreenchange',
    () => ($('mf').textContent = document.fullscreenElement ? 'Salir de completa' : 'Pantalla completa'),
  );
}
libre = saneaL(lee(KS));

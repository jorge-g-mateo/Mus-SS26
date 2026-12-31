// Pantalla inicial: Jugar rápido y Jugar online (con cuenta).

// dirección mal escrita (también la «En este móvil» de antes, ?g=movil) o grupo que no está: a la pantalla inicial
// (un grupo que no es suyo, a Jugar online)
const enGrupo = GID && lee('mus-cuenta')?.g?.some?.((x) => x.id === GID);
if (GRUPO && !RAPIDA && !CUENTA && !enGrupo) location.replace(GID ? '?g=cuenta' : '?');
// con la sesión iniciada, en vez de «Iniciar sesión», su perfil (guardado en el móvil por «Jugar online»); lleva a la pestaña Perfil
const yoP = lee('mus-cuenta');
if (!GRUPO && yoP?.n) {
  $('lmi').querySelector('.row').hidden = true;
  $('lyo').hidden = false;
  $('lyo').innerHTML =
    `<a href="?g=cuenta"><div class="rt" aria-hidden="true">${yoP.f ? `<img src="${esc(yoP.f)}" alt="">` : `<span>${esc(yoP.n[0].toUpperCase())}</span>`}</div>` +
    `<span><b>${esc(yoP.n)}</b><small>Perfil, grupos y amigos.</small></span></a>` +
    // lo que dejó a medias en sus grupos (al cerrar la app, todo se queda guardado en el móvil): un toque y sigue
    (yoP.g || [])
      .flatMap((g) => {
        const l = lee('mus-suelto:' + g.id),
          d = lee('mus-ss26-27:' + g.id)?.draw,
          jg = lee('mus-juega:' + g.id), // una partida del torneo de otro, en este móvil
          p = l?.l?.length && cuenta(saneaLog(l.l), { ...TOR, ...saneaR(l.c) }).win == null,
          t =
            (d?.slots?.length && d.w?.[Math.log2(d.slots.length) - 1 + '_0'] == null) ||
            (jg?.x && cuenta(saneaLog(jg.x.l), { ...TOR, ...saneaR(jg.R) }).win == null);
        return [
          p && ['partida', 'Partida a medias'],
          t && ['torneo', 'Torneo a medias'],
        ]
          .filter(Boolean)
          .map(
            ([h, x]) =>
              `<a href="?g=${esc(g.id)}#${h}"><div class="rt" aria-hidden="true"><span>${esc(g.n[0])}</span></div>` +
              `<span><b>${x}</b><small>${esc(g.n)}. Toca para seguir.</small></span></a>`,
          );
      })
      .join('');
}
// El tigre de la inicial: manteniendo el dedo encima sale quién ha hecho la app, en un bocadillo encima del dedo
{
  const t = $('ltg'),
    b = $('hfm'),
    FIRMA = b.textContent,
    GRITOS = ['¡Órdago!', '¡Envido!', '¡Mus!', '¡Quiero!', '¡Hay juego!', '¡A la grande!'];
  let r,
    z,
    n = 0,
    u = 0;
  const pon = (e) => {
    const m = b.offsetWidth / 2 + 8;
    b.style.left = Math.min(Math.max(e.clientX, m), innerWidth - m) + 'px';
    b.style.top = e.clientY + 'px';
  };
  const quita = () => {
    clearTimeout(r);
    b.hidden = true;
  };
  t.addEventListener('pointerdown', (e) => {
    clearTimeout(r);
    clearTimeout(z);
    r = setTimeout(() => {
      b.textContent = FIRMA;
      b.hidden = false;
      pon(e);
    }, 400);
  });
  // Un guiño escondido: cinco toques seguidos y el tigre da un salto y canta un lance
  t.addEventListener('click', (e) => {
    n = e.timeStamp - u < 500 ? n + 1 : 1;
    u = e.timeStamp;
    if (n < 5) return;
    n = 0;
    t.classList.remove('baila');
    void t.offsetWidth;
    t.classList.add('baila');
    b.textContent = GRITOS[Math.floor(Math.random() * GRITOS.length)];
    b.hidden = false;
    pon(e);
    z = setTimeout(() => (b.hidden = true), 1400);
  });
  t.addEventListener('pointermove', (e) => !b.hidden && pon(e));
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) t.addEventListener(n, quita);
  t.addEventListener('contextmenu', (e) => e.preventDefault());
}
on('lse', () => location.assign('?g=cuenta'));

// Partida rápida: la gente se escribe al momento y solo vale para este torneo
$('pla').addEventListener('submit', (e) => {
  e.preventDefault();
  const n = $('pln').value.trim().slice(0, 24);
  const ya = gente().some((x) => x.toLowerCase() === n.toLowerCase());
  $('ple').textContent = ya ? 'Ya hay alguien que se llama así.' : '';
  if (!n || ya) return;
  change(() => S.players.push({ id: 'j' + Date.now().toString(36), n, on: true }));
  $('pln').value = '';
  $('pln').focus();
});

if (GID) {
  $('tsu').querySelector('h2').textContent = 'Torneo';
  $('tsu').querySelector('p').textContent = 'Parejas, sorteo y cuadro. Se guarda en el historial del grupo.';
  $('ps').querySelector('h2').textContent = 'Partida';
}
if (RAPIDA) {
  $('redoT').textContent = 'Se borran el cuadro y sus resultados.'; // aquí no hay historial
  $('ps').querySelector('p').textContent = 'Para jugar cuando queráis. No se guarda nada.';
}
if (RAPIDA || GID) {
  $('draw').textContent = 'Aceptar';
  $('go').querySelector('h2 span').textContent = 'Formato'; // el sorteo se hace al empezar
  // Torneo suelto (y el de un grupo): Configurar, Aceptar y Empezar; Nuevo y Repetir anterior, como en la partida.
  // En un grupo hacen falta además el nombre y la ciudad, para el historial
  on('tgo', () => {
    if (S.draw) return ver('torneo', true);
    if (S.pairs.length < 2 || free().length || (GID && !(S.nom && S.lu))) return ver('torneo', 'crear');
    if (GID && OTROS) return say('Ya hay un torneo en juego: cuando acabe, se puede empezar otro.');
    sortea(GID ? S.nom : '', GID ? S.lu : null);
    ver('torneo', true);
  });
  on('tcg', () => ver('torneo', 'crear'));
  // con un torneo a medias, como en la partida: el primer toque lo pone en rojo y pregunta; el segundo lo borra
  on('tnu', () => {
    if (S.draw && win(rounds() - 1, 0) == null && !$('tnu').classList.contains('si')) {
      $('tnu').classList.add('si');
      $('tnu').textContent = '¿Dejar este a medias?';
      $('tnu').dataset.rev = S.rev;
      return;
    }
    change(vacio);
  });
  on('trp', () => change(() => (S.draw = null))); // las mismas parejas y reglas, con otro sorteo
}
if (RAPIDA) {
  // Fotos de la partida rápida: solo las de quien sigue escrito, para no ir llenando el móvil
  const hay = new Set([...gente(), ...(libre.q || []).flat(), ...(libre.ant?.q || []).flat()]);
  Object.keys(F).forEach((n) => hay.has(n) || delete F[n]);
  guardaF();
  // En el marcador, tocar un nombre o su cara abre su foto
  on('pvs', (e) => {
    const f = e.target.closest('.rt > *'),
      b = f
        ? f.closest('#pvs > div').querySelectorAll('[data-n]')[[...f.parentNode.children].indexOf(f)]
        : e.target.closest('[data-n]');
    if (b) perfil(b.dataset.n);
  });
}

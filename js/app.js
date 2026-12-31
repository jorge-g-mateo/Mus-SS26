// Navegación y arranque.

const ciT = campoSitio(
  'tlu',
  () => S.lu,
  (x) => {
    if (!S.draw)
      change(() => {
        if (x) S.lu = x;
        else delete S.lu;
      });
  },
  (t) => {
    $('tce').textContent = t;
  },
);
let luD = null;
const ciD = campoSitio(
  'dlu',
  () => luD,
  (x) => {
    luD = x;
  },
  (t) => {
    aviso(t);
    if (!$('df').querySelector('.falta')) $('dqe').textContent = '';
  },
);
// Pestañas
const VISTAS = ['torneo', 'partida', 'historial', 'normas', 'marcador'];
let luz;
const trozo = (v, x) => {
  if ($('v' + v).dataset.s !== x) aparece($('v' + v));
  $('v' + v).dataset.s = x;
  if (v === 'historial') $('hti').textContent = HT[x] || ver_ || '';
  else
    $('subn')
      .querySelectorAll('button')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.n === x));
};
trozo('normas', 'normas');
const filtra = () =>
  resultados(
    Object.entries(H)
      .map(([id, x]) => ({ id, ...x }))
      .sort((a, b) => b.t - a.t),
  );
$('fiq').addEventListener('input', (e) => {
  fil.q = e.target.value;
  filtra();
});
$('fic').addEventListener('change', (e) => {
  fil.c = e.target.value;
  filtra();
});
$('fid').addEventListener('change', (e) => {
  fil.d = e.target.value;
  filtra();
});
on('fix', () => {
  fil = { q: '', c: '', d: '' };
  $('fiq').value = '';
  filtra();
});
on('subn', (e) => {
  const n = e.target.dataset.n;
  if (n) {
    trozo('normas', n);
    scrollTo(0, 0);
  }
}); // Camino recorrido en Historial. De una persona a otra no se apila: volver lleva a la lista de la que se salió.
let cam = [];
const foto = () => ({ s: $('vhistorial').dataset.s, v: ver_, p: pila, f: fil, y: scrollY }),
  va = (h, fn) => {
    if (!(h === 'jugador' && $('vhistorial').dataset.s === h)) cam.push(foto());
    fn?.();
    trozo('historial', h);
    historial();
    scrollTo(0, 0);
  };
on('hvo', () => {
  const z = cam.pop() || { s: 'inicio' };
  if (z.tab) {
    ver(z.tab);
    scrollTo(0, z.y);
    return;
  }
  if (z.v != null) ver_ = z.v;
  pila = z.p || [];
  fil = z.f || { q: '', c: '', d: '' };
  trozo('historial', z.s);
  historial();
  scrollTo(0, z.y || 0);
});
on('vhistorial', (e) => {
  const q = e.target.closest('[data-q]'),
    h = e.target.closest('[data-h]');
  if (q)
    va('jugador', () => {
      ver_ = q.dataset.q;
    });
  else if (h)
    va(h.dataset.h, () => {
      pila = [];
      fil = { q: '', c: '', d: '' };
    });
});
const enciende = () => {
  try {
    navigator.wakeLock?.request('screen').then(
      (l) => {
        luz?.release?.();
        luz = l;
        if ($('vmarcador').hidden) {
          l.release();
          luz = null;
        }
      },
      () => {},
    );
  } catch (e) {}
};
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !$('vmarcador').hidden) enciende();
}); // al volver de otra app, el móvil suelta la pantalla
let verK = '';
const ver = (v, cuadro) => {
  // se sale del torneo de otro que se estaba mirando (js/grupo.js), salvo para jugar la partida que lleva este móvil
  if (MIRA && cuadro !== 'mira' && !(v === 'marcador' && JG?.t === MIRA)) deja();
  if (v === 'senas' || v === 'jugar') {
    trozo('normas', v);
    v = 'normas';
  }
  if (!VISTAS.includes(v)) v = 'torneo';
  document.body.classList.toggle('mar', v === 'marcador');
  VISTAS.forEach((x) => ($('v' + x).hidden = x !== v));
  document
    .querySelectorAll('nav a')
    .forEach((a) =>
      a.hash === '#' + (GID && v === 'partida' ? 'torneo' : v) // en un grupo, la partida se abre desde Jugar
        ? a.setAttribute('aria-current', 'page')
        : a.removeAttribute('aria-current'),
    );
  if (v === 'torneo') {
    tv = cuadro === 'crear' ? 'crear' : cuadro === 'previa' ? 'previa' : cuadro ? 'cuadro' : 'inicio';
    render();
  }
  // el fundido, solo si cambia la pantalla (no al volver a pintar la misma)
  const k = v + (v === 'torneo' ? tv : '');
  if (k !== verK) aparece($('v' + v));
  verK = k;
  antesP = {};
  tablero();
  historial();
  partidaV();
  scrollTo(0, 0);
  if (v !== 'marcador' && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (v === 'marcador') enciende();
  else {
    luz?.release?.();
    luz = null;
  }
  if (GID) escucha(); // el torneo en directo, solo mientras se ve su pantalla
};
document.querySelector('nav').addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (a?.hash) {
    e.preventDefault();
    const v = a.hash.slice(1),
      c = v === 'torneo' && tv === 'crear';
    if (v === 'historial') {
      cam = [];
      pila = [];
      fil = { q: '', c: '', d: '' };
      trozo(v, 'inicio');
    }
    if (c && !$('vtorneo').hidden) scrollTo(0, 0);
    else ver(v, c && 'crear');
  }
});
addEventListener('hashchange', () => ver(location.hash.slice(1)));
if (location.hash) ver(location.hash.slice(1));
const ask = (v) => {
  $('redo').hidden = v;
  $('redoYes').hidden = $('redoNo').hidden = $('redoT').hidden = !v;
};
on('champ', (e) => {
  if (e.target.id === 'ver') {
    dePremio = true;
    fiesta(win(rounds() - 1, 0));
  }
});
on('fx', () => $('fin').close());
$('fin').addEventListener('close', () => {
  $('conf').innerHTML = '';
  ver('torneo', dePremio);
  dePremio = false;
});
for (const i of ['tnom', 'tlu'])
  $(i).addEventListener('input', () => {
    $(i).classList.remove('falta');
    if (!$('tc').querySelector('.falta')) $('dfa').textContent = $('tce').textContent = '';
  });
$('tnom').addEventListener('change', (e) =>
  change(() => {
    S.nom = e.target.value.trim();
  }),
);
$('tcu').addEventListener('change', (e) => {
  const v = Math.max(0, Math.min(999, Math.round(+e.target.value || 0)));
  change(() => {
    S.cuota = v;
  });
});
$('tcf').addEventListener('change', () =>
  change(() => {
    S.cfg = Object.fromEntries(
      ['m', 'j', 'v'].map((k) => [k, +document.querySelector('input[name=t' + k + ']:checked').value]),
    );
  }),
);
const vacio = () => {
  $('dfa').textContent = $('tce').textContent = '';
  ciT.cierra();
  falta(['tnom', false], ['tlu', false]);
  S.draw = null;
  S.pairs = [];
  S.nom = '';
  delete S.lu;
  delete S.fg;
  delete S.tp;
  S.players.forEach((p) => (p.on = false));
  if (RAPIDA) S.players = []; // en la partida rápida, cada torneo con sus nombres
};
let salir = 0;
on('tnew', () => {
  if (GID) return ver('torneo', 'previa'); // en un grupo, como en Jugar rápido: la vista previa y sus botones
  const d = S.draw,
    medias = d && win(rounds() - 1, 0) == null;
  if (!ready) return;
  if (medias && !seguro) {
    seguro = true;
    $('tnl').textContent = 'Sí, crear otro';
    $('tnt').textContent = 'El torneo que está a medias se borrará.';
    setTimeout(() => {
      seguro = false;
      render();
    }, 6000);
    return;
  }
  seguro = false;
  tv = 'crear';
  change(vacio);
  scrollTo(0, 0);
});
on('ihb', () => ver('torneo', true));
on('tvo', () => {
  // en un grupo: de crear o del cuadro, a la vista previa; de ahí, a la pantalla del grupo
  if (MIRA) return ver('torneo');
  if (GID) return ver('torneo', ['crear', 'cuadro'].includes(tv) ? 'previa' : undefined);
  // en el torneo suelto, Volver no borra: lo configurado se queda para la vista previa
  if (tv === 'crear' && !RAPIDA) {
    if (S.pairs.length && Date.now() - salir > 5000) {
      salir = Date.now();
      $('tvo').textContent = '¿Salir y perderlo?';
      setTimeout(() => {
        $('tvo').textContent = 'Volver';
      }, 5000);
      return;
    }
    salir = 0;
    $('tvo').textContent = 'Volver';
    tv = 'inicio';
    change(vacio);
  }
  ver('torneo');
});
on('ilt', (e) => {
  const b = e.target.closest('button');
  if (b) abreTorneo(+b.dataset.o);
});
on('igl', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  quien = b.dataset.n;
  $('quh').innerHTML = conCuenta(quien) ? conVF(quien) : esc(quien);
  $('quf').innerHTML = retratos([quien]);
  $('dqu').showModal();
});
on('iper', () => (GID ? ver('partida') : perfil(null))); // en un grupo es «Crear partida»
on('redo', () => ask(true));
on('redoNo', () => ask(false));
on('redoYes', () => {
  ask(false);
  change(() => {
    S.draw = null;
  });
});

const local = (t) => {
  S = saneaS(lee(KEY)) || S;
  ready = true;
  say(t);
  render();
  try {
    navigator.storage?.persist?.()?.catch?.(() => {});
  } catch (e) {}
};
local('');

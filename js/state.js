// Estado de la app, nombres y ayudas.

const $ = (i) => document.getElementById(i),
  esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt() + ';'),
  // la marca de verificado: la persona tiene su cuenta unida (en Jugar online y en los grupos)
  VF = '<svg class="vf" viewBox="0 0 24 24" role="img" aria-label="con cuenta"><circle cx="12" cy="12" r="10.5"/><path d="m7.5 12.5 3 3 6-6.5"/></svg>',
  // un nombre con la marca pegada a su última palabra, para que la marca no baje sola de línea
  conVF = (n) => esc(n).replace(/\S*$/, (w) => '<span class="uv">' + w + VF + '</span>');
// Dónde se está: ?g= en la dirección. Sin nada, pantalla inicial; 'rapida', partida rápida; 'cuenta', Jugar online;
// o el id de un grupo (20 letras y números), con sus partidas en la nube (js/grupo.js).
const GRUPO = new URLSearchParams(location.search).get('g') || '',
  RAPIDA = GRUPO === 'rapida',
  GID = /^[A-Za-z0-9]{20}$/.test(GRUPO) ? GRUPO : '',
  kL = (k, g = GRUPO) => (g ? k + ':' + g : k);
// Lo que guardaba la v1.2 (sus partidas, su torneo, sus fotos) se borra para siempre al abrir la app: ni se pasa a
// los grupos ni se puede recuperar (Jorge, 30-12-2026). Ahora todo va por sitio (claves con ':'), salvo el contador.
try {
  ['mus-ss26-27', 'mus-historial', 'mus-suelto', 'mus-fotos', 'mus-copia'].forEach((k) => localStorage.removeItem(k));
} catch (e) {}
// Firebase (cuentas y grupos): en el ordenador, el emulador con un proyecto demo-, que no toca nada real; en internet,
// el proyecto mus-ss26. Su configuración es pública: lo que protege los datos son las reglas de Firestore.
const FB_LOCAL = ['127.0.0.1', 'localhost'].includes(location.hostname),
  FB_CONFIG = FB_LOCAL
    ? { apiKey: 'demo-mus', authDomain: 'demo-mus.firebaseapp.com', projectId: 'demo-mus' }
    : {
        apiKey: 'AIzaSyDjs5yLFzKbnCFQj9oh4La-Qb_2B4xXAeA',
        authDomain: 'mus-ss26.firebaseapp.com',
        projectId: 'mus-ss26',
      },
  CUENTA = GRUPO === 'cuenta';
const KEY = kL('mus-ss26-27'),
  KS = kL('mus-suelto'),
  cuota = () => S.cuota ?? 0,
  nomT = () => S.nom ?? '';
let tv = 'inicio',
  dePremio = false,
  seguro = false,
  campeon,
  back = null;
const TOR = { m: 40, j: 2, v: 1 };
let cur = 'libre',
  visto = -1,
  libre = { l: [] },
  H = {};
let S = { players: [], pairs: [], draw: null },
  ready = false,
  sel = null,
  shown = 99,
  seen,
  timer;
const copy = (o) => JSON.parse(JSON.stringify(o));
const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// Un fundido corto al cambiar de pantalla; nada si el móvil pide menos movimiento
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)'),
  aparece = (...l) => QUIETO.matches || l.forEach((x) => x?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' }));
const VIEJO = CSS.supports('container-type', 'size')
    ? ''
    : 'Este móvil necesita iOS 16 o posterior para que se vea todo bien.',
  say = (t) => {
    t = t || VIEJO;
    $('msg').hidden = !t;
    $('msg').textContent = t || '';
  };
const name = (id) => S.players.find((p) => p.id === id)?.n || '?';
const pn = (i) => {
  const p = S.pairs[i];
  return p ? name(p.a) + ' y ' + name(p.b) : '?';
};
const free = () => S.players.filter((p) => p.on && !S.pairs.some((q) => q.a === p.id || q.b === p.id));

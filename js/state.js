// Estado de la app, nombres y ayudas.

const $ = (i) => document.getElementById(i),
  esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt() + ';');
const KEY = 'mus-ss26-27',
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

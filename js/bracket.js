// Cuadro del torneo: sorteo, cruces y ganadores.

// Orden clásico de cuadro: reparte los pases directos por todo el cuadro
const order = (n) => {
  let o = [0];
  while (o.length < n) {
    const l = o.length * 2;
    o = o.flatMap((x) => [x, l - 1 - x]);
  }
  return o;
};
const makeSlots = (n) => {
  let z = 2;
  while (z < n) z *= 2;
  const sh = shuffle([...Array(n).keys()]);
  return order(z).map((k) => (k < n ? sh[k] : -1));
};
const teams = (r, m) =>
  r ? [win(r - 1, 2 * m), win(r - 1, 2 * m + 1)] : [S.draw.slots[2 * m], S.draw.slots[2 * m + 1]];
const win = (r, m) => {
  const t = teams(r, m);
  if (!r && t.includes(-1)) return t[0] < 0 ? t[1] : t[0];
  const w = S.draw.w[r + '_' + m];
  return w != null && t[0] != null && t[1] != null && t.includes(w) ? w : null;
};
const rounds = () => Math.log2(S.draw.slots.length);
// Quien pierde una partida; en las semifinales, juega por el tercer puesto
const pierde = (r, m) => {
  const t = teams(r, m),
    w = win(r, m);
  return w == null || t.includes(-1) ? null : t[0] === w ? t[1] : t[0];
};
const hayTercero = (n) => (formato(n)?.z ?? n) >= 4;
const letraG = (g) => 'Grupo ' + String.fromCharCode(65 + g);
// 9 es el partido por el tercer puesto; de 10 en adelante, los grupos
const ordRo = (k) => (k === 9 ? 0.5 : k);
const rname = (k) =>
  k >= 10
    ? letraG(k - 10)
    : k === 9
      ? '3.er y 4.º puesto'
      : ['Final', 'Semifinales', 'Cuartos', 'Octavos', 'Dieciseisavos', 'Treintaidosavos'][k] || 'Ronda previa';

const fiesta = (c) => {
  const q = ['#ffd02e', '#1b57b8', '#0f7a45', '#fff6e6', '#f28a1c'],
    t = S.pairs.length * 2 * cuota();
  $('fb').hidden = !t;
  $('fq').textContent = pn(c);
  $('ff').innerHTML = [S.pairs[c].a, S.pairs[c].b].map((i) => cara(name(i))).join('');
  $('fe').textContent = t + ' €';
  $('fc').textContent = 'El bote entero: ' + (t / 2).toLocaleString('es') + ' € para cada uno';
  if (!$('ft').firstChild) $('ft').append(document.querySelector('header svg').cloneNode(true));
  $('conf').innerHTML = [...Array(90).keys()]
    .map(
      (i) =>
        `<i style="left:${Math.random() * 100}%;background:${q[i % 5]};animation-delay:${Math.random() * 4}s"></i>`,
    )
    .join('');
  if (!$('fin').open) $('fin').showModal();
};

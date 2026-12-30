// Fase de grupos: reparto, clasificación y cruces.

// Rondas de grupo: todos contra todos, repartidas para que nadie juegue dos seguidas si se puede
const GMIN = 2;
const jornadas = (l) => {
  const x = l.length % 2 ? [...l, null] : [...l],
    n = x.length,
    o = [];
  for (let j = 0; j < n - 1; j++) {
    for (let i = 0; i < n / 2; i++) if (x[i] != null && x[n - 1 - i] != null) o.push([x[i], x[n - 1 - i]]);
    x.splice(1, 0, x.pop());
  }
  return o;
};
// Pasan z parejas en total, siempre un cuadro completo: las mejores de cada grupo y, si no cuadra, las mejores siguientes.
// Pasa al menos una de cada grupo, hay parejas para las mejores siguientes y ningún grupo pasa entero seguro.
const pasanG = (n, g) =>
  [2, 4, 8, 16, 32].filter(
    (z) => z < n && z >= g && Math.ceil(z / g) <= Math.floor(n / g) && Math.floor(z / g) < Math.floor(n / g),
  );
const gruposG = (n) =>
  [...Array(Math.min(8, Math.floor(n / GMIN))).keys()].map((i) => i + 1).filter((g) => pasanG(n, g).length);
const formato = (n) => {
  const gs = gruposG(n);
  if (!S.fg || !gs.length) return null;
  const ideal = Math.max(1, Math.round(n / 4)),
    g = gs.includes(S.fg.g)
      ? S.fg.g
      : gs.reduce((a, b) => (Math.abs(b - ideal) < Math.abs(a - ideal) ? b : a)),
    zs = pasanG(n, g),
    z = zs.includes(S.fg.z) ? S.fg.z : zs.filter((x) => x <= Math.max(2, 2 * g)).pop() || zs[0];
  const t = [...Array(g).keys()].map((i) => Math.floor((n + g - 1 - i) / g));
  return { g, z, gs, zs, t, pg: t.reduce((a, x) => a + (x * (x - 1)) / 2, 0) };
};
const quienPasa = (g, z) => {
  const q = Math.floor(z / g),
    m = z % g,
    o = ['', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava'][q] || q + 1 + '.ª';
  return (
    (g === 1
      ? 'Pasan las ' + q + ' primeras'
      : q === 1
        ? 'Pasa la primera de cada grupo'
        : 'Pasan las ' + q + ' primeras de cada grupo') +
    (m ? (m === 1 ? ' y la mejor ' + o : ' y las ' + m + ' mejores ' + o + 's') : '') +
    '.'
  );
};
// Clasificación: victorias, diferencia, lo que hicieron entre ellas y, si sigue el empate, el orden del sorteo
const clasif = (g) => {
  const d = S.draw,
    l = d.gr[g],
    f = l.map((x, i) => ({ x, g, i, pj: 0, v: 0, d: 0 })),
    de = (x) => f.find((y) => y.x === x),
    ju = [];
  jornadas(l).forEach((t, m) => {
    const k = 'g' + g + '_' + m,
      w = d.w[k];
    if (w == null || !t.includes(w)) return;
    const c = tanteo(k, reglas('t')),
      a = de(w),
      b = de(t[0] === w ? t[1] : t[0]),
      q = c ? Math.abs(c[0] - c[1]) : 0;
    a.pj++;
    b.pj++;
    a.v++;
    a.d += q;
    b.d -= q;
    ju.push([w, b.x]);
  });
  f.forEach((y) => {
    y.e = ju.filter(([a, b]) => a === y.x && de(b).v === y.v && de(b).d === y.d).length;
  });
  return f.sort((a, b) => b.v - a.v || b.d - a.d || b.e - a.e || a.i - b.i);
};
const acabados = () =>
  S.draw.gr.every((l, g) => jornadas(l).every((t, m) => t.includes(S.draw.w['g' + g + '_' + m])));
// Cruces: la mejor contra la peor, evitando que se repita un partido de grupo mientras se pueda
const cruces = () => {
  const d = S.draw,
    z = d.slots.length;
  if (!acabados()) return Array(z).fill(null);
  const c = d.gr.map((_, g) => clasif(g)),
    r = (a, b) => b.v / b.pj - a.v / a.pj || b.d / b.pj - a.d / a.pj || a.g - b.g,
    o = [];
  for (let q = 0; o.length < z; q++)
    o.push(
      ...c
        .map((l) => l[q])
        .filter(Boolean)
        .sort(r),
    );
  o.length = z;
  const h = z / 2,
    ord = order(z),
    lado = (i) => (ord.indexOf(i) < h ? 0 : 1);
  for (const nivel of [2, 1, 0]) {
    const us = new Set(),
      el = [];
    let vueltas = 0;
    const va = (i) => {
      if (i === h) return true;
      if (++vueltas > 20000) return false;
      for (let j = z - 1; j >= h; j--) {
        const y = o[j];
        if (us.has(j)) continue;
        if (nivel && y.g === o[i].g) continue;
        if (
          nivel > 1 &&
          o.some(
            (k, n) =>
              k.g === y.g && (n < h ? lado(n) === lado(i) : us.has(n) && lado(el.indexOf(n)) === lado(i)),
          )
        )
          continue;
        us.add(j);
        el[i] = j;
        if (va(i + 1)) return true;
        us.delete(j);
        el[i] = undefined;
      }
      return false;
    };
    if (va(0)) return ord.map((k) => (k < h ? o[k].x : o[el[z - 1 - k]].x));
  }
};
// Al cambiar un resultado de grupo se rehacen los cruces; si son otros, la eliminatoria empieza de nuevo
const cuadra = () => {
  const d = S.draw;
  if (!d.gr) return;
  const n = cruces();
  if (JSON.stringify(n) === JSON.stringify(d.slots)) return;
  d.slots = n;
  for (const o of ['w', 'r', 'm', 'e']) for (const k of Object.keys(d[o] || {})) if (k[0] !== 'g') delete d[o][k];
};
// Todas las partidas del torneo que ya tienen a sus dos parejas
const claves = () => {
  const o = [];
  (S.draw.gr || []).forEach((l, g) => jornadas(l).forEach((_, m) => o.push(['g' + g + '_' + m, 10 + g])));
  for (let r = 0; r < rounds(); r++)
    for (let m = 0; m < 2 ** (rounds() - 1 - r); m++) o.push([r + '_' + m, rounds() - 1 - r]);
  if (S.draw.tp) o.push(['t_0', 9]);
  return o.filter(([k]) => partida(k));
};
const totalP = () => {
  const d = S.draw;
  return (
    (d.gr
      ? d.gr.reduce((a, l) => a + (l.length * (l.length - 1)) / 2, 0) + d.slots.length - 1
      : S.pairs.length - 1) + (d.tp ? 1 : 0)
  );
};

// Mapa: Europa, país y ciudades.

const enMapa = ([la, lo]) => {
  if (la < 30 && lo < -12) {
    lo += 4.7;
    la += 7.4;
  }
  return [(lo + 13.6) * Math.cos((40 * Math.PI) / 180) * 32, (44 - la) * 32];
};
const sitiosL = (sel) => {
  const m = {};
  sel.forEach((x) => {
    if (!x.lu?.n) return;
    const k = llano(x.lu.n),
      y = (m[k] = m[k] || { t: x.lu.n, n: 0, c: null, k });
    y.n++;
    if (x.lu.c && !y.c) {
      y.c = x.lu.c;
      y.t = x.lu.n;
    }
  });
  return Object.values(m).sort((a, b) => b.n - a.n);
};
const RI = {},
  rings = (n) =>
    RI[n] ||
    (RI[n] = (n === '*' ? VECINOS : EU[n][2]).split('|').map((t) => {
      const v = t.match(/-?\d+/g).map(Number),
        o = [];
      let x = 0,
        y = 0;
      for (let i = 0; i < v.length; i += 2) {
        x += v[i];
        y += v[i + 1];
        o.push([x / 100, y / 100]);
      }
      return o;
    }));
const plano = (lo0, la0) => (lo, la) => {
  const g = Math.PI / 180,
    a = la * g,
    b = la0 * g,
    d = (lo - lo0) * g,
    k = 1000 * Math.sqrt(2 / (1 + Math.sin(b) * Math.sin(a) + Math.cos(b) * Math.cos(a) * Math.cos(d)));
  return [
    k * Math.cos(a) * Math.sin(d),
    -k * (Math.cos(b) * Math.sin(a) - Math.sin(b) * Math.cos(a) * Math.cos(d)),
  ];
};
const dentroDe = (lo, la, n) => {
  let d = false;
  for (const r of rings(n))
    for (let i = 0, j = r.length - 1; i < r.length; j = i++)
      if (
        r[i][1] > la !== r[j][1] > la &&
        lo < ((r[j][0] - r[i][0]) * (la - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]
      )
        d = !d;
  return d;
};
const paisDe = ([la, lo]) => {
  if (
    (la < 30 && la > 27 && lo < -13 && lo > -18.5) ||
    (Math.abs(la - 35.3) < 0.1 && Math.abs(lo + 2.95) < 0.1)
  )
    return 'España';
  const ns = Object.keys(EU).sort((a, b) => rings(a).length && EU[a][2].length - EU[b][2].length);
  for (const n of ns) if (dentroDe(lo, la, n)) return n;
  let m = null,
    md = 0.6;
  const c = Math.cos((la * Math.PI) / 180);
  for (const n of ns)
    for (const r of rings(n))
      for (const q of r) {
        const d = Math.hypot((q[0] - lo) * c, q[1] - la);
        if (d < md) {
          md = d;
          m = n;
        }
      }
  return m;
};
const trazo = (n, f) =>
  rings(n)
    .map(
      (r) =>
        'M' +
        r
          .map((q) =>
            f(...q)
              .map((v) => v.toFixed(1))
              .join(' '),
          )
          .join('L') +
        'Z',
    )
    .join('');
const ajusta = (f, ps, w = 450) => {
  const q = ps.map((z) => f(...z)),
    xs = q.map((z) => z[0]),
    ys = q.map((z) => z[1]),
    x0 = Math.min(...xs),
    y0 = Math.min(...ys),
    k = Math.min((w - 24) / (Math.max(...xs) - x0 || 1), 440 / (Math.max(...ys) - y0 || 1)),
    dx = (w - k * (Math.max(...xs) - x0)) / 2;
  return {
    f: (lo, la) => {
      const z = f(lo, la);
      return [dx + k * (z[0] - x0), 12 + k * (z[1] - y0)];
    },
    h: Math.round(24 + k * (Math.max(...ys) - y0)),
  };
};
let hojaE;
const europa = () =>
  hojaE ||
  (hojaE = ajusta(plano(12, 52), [
    [-10, 37],
    [-24, 65],
    [34, 46],
    [22, 71],
    [24, 34.8],
  ]));
const hoja = (n) => {
  if (n === 'España') return { f: (lo, la) => enMapa([la, lo]), h: 290, d: MAPA };
  const ps = rings(n).flat(),
    xs = ps.map((q) => q[0]),
    ys = ps.map((q) => q[1]),
    z = ajusta(plano((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2), ps);
  return { ...z, d: trazo(n, z.f) };
};
// El mapa va de Europa al país, del país al grupo de sitios y de ahí a los resultados de cada ciudad.
let pila = [],
  mapaL = [],
  grupos = [];
const fila2 = (m, t, n, mx) =>
    `<button class="fi" data-m="${esc(m)}"><b>${esc(t)}</b><span>${n + (n === 1 ? ' partida' : ' partidas')}</span><i style="width:${Math.max(6, (100 * n) / mx)}%"></i></button>`,
  suma = (l) => l.reduce((a, y) => a + y.n, 0);
const bola = (x, y, q, n, k, m, t) =>
  `<g class="bola" ${m != null ? `data-m="${esc(m)}"` : ''}><title>${esc(t)}</title><circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${22 * k}" fill="transparent"/><circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${q * k}" fill="#c9252d" stroke="#fff6e6" stroke-width="${2 * k}"/><text x="${x.toFixed(2)}" y="${(y + 5 * k).toFixed(2)}" font-size="${14 * k}" text-anchor="middle" fill="#fff" font-weight="700">${n}</text></g>`;
const pintaMapa = () => {
  let e = pila.at(-1) || {};
  const l = mapaL;
  for (const y of l) y.p = y.c ? paisDe(y.c) : null;
  if (e.p && !l.some((y) => y.p === e.p)) {
    pila = [];
    e = {};
  }
  if ($('vhistorial').dataset.s === 'mapa') $('hti').textContent = e.p || HT.mapa;
  if (!e.p) {
    const { f, h } = europa(),
      ps = {};
    l.forEach((y) => {
      if (y.p) (ps[y.p] = ps[y.p] || []).push(y);
    });
    const o = Object.entries(ps).sort((a, b) => suma(b[1]) - suma(a[1])),
      sin = l.filter((y) => !y.p);
    $('hma').innerHTML =
      (l.length
        ? cajas([
            [o.length, o.length === 1 ? 'país' : 'países'],
            [l.length, l.length === 1 ? 'ciudad' : 'ciudades'],
            [suma(l), suma(l) === 1 ? 'partida' : 'partidas'],
          ])
        : '') +
      `<div class="mar2"><svg id="mapa" viewBox="0 0 450 ${h}" role="img" aria-label="Mapa de Europa con los países donde se ha jugado"><path d="${trazo('*', f)}" class="ve"/>${Object.keys(
        EU,
      )
        .map((n) => `<path d="${trazo(n, f)}" ${ps[n] ? `data-m="p:${n}" class="ju"` : ''}/>`)
        .join(
          '',
        )}${o.map(([n, y]) => bola(...f(EU[n][0], EU[n][1]), 14, suma(y), 1, 'p:' + n, n)).join('')}</svg></div>` +
      (l.length
        ? (o.length
            ? '<h3>Países</h3>' + o.map(([n, y]) => fila2('p:' + n, n, suma(y), suma(o[0][1]))).join('')
            : '') +
          ['Fuera de Europa', 'Sin situar en el mapa']
            .map((h, i) => {
              const z = sin.filter((y) => !y.c === !!i);
              return z.length
                ? `<h3>${h}</h3>` + z.map((y) => fila2('s:' + y.k, y.t, y.n, z[0].n)).join('')
                : '';
            })
            .join('')
        : '<p>Aquí saldrán las ciudades donde juguéis.</p>');
    return;
  }
  const z = hoja(e.p),
    v = e.v || [0, 0, 450, z.h],
    k = v[2] / 450,
    en = l.filter((y) => y.p === e.p && (!e.g || e.g.includes(y.k))).sort((a, b) => b.n - a.n);
  grupos = [];
  for (const y of en) {
    const [px, py] = z.f(y.c[1], y.c[0]),
      g = grupos.find((g) => Math.hypot(g.x - px, g.y - py) < 34 * k);
    if (g) g.l.push({ y, px, py });
    else grupos.push({ x: px, y: py, l: [{ y, px, py }] });
  }
  const cajasT = [],
    junto = grupos.length === 1 && grupos[0].l.length > 1 && !!e.g; // tan cerca que el mapa no los separa: solo la lista
  $('hma').innerHTML =
    cajas([
      [en.length, en.length === 1 ? 'ciudad' : 'ciudades'],
      [suma(en), suma(en) === 1 ? 'partida' : 'partidas'],
    ]) +
    (junto
      ? ''
      : `<div class="mar2"><svg id="mapa" viewBox="${v.map((q) => +q.toFixed(2)).join(' ')}" role="img" aria-label="Mapa de ${e.p} con los sitios donde se ha jugado"><path d="${z.d}" class="pa" style="stroke-width:${k}"/>${grupos
          .map((g, i) => {
            const n = g.l.reduce((a, q) => a + q.y.n, 0),
              uno = g.l.length === 1,
              q = uno ? 12 : 17,
              an = g.l[0].y.t.length * 7.6 * k,
              iz = g.x + (q + 5) * k + an > v[0] + v[2],
              tx = iz ? g.x - (q + 5) * k - an : g.x + (q + 5) * k,
              c = [tx, g.y - 9 * k, tx + an, g.y + 9 * k];
            const choca =
              !uno ||
              tx < v[0] ||
              cajasT.some((b) => c[0] < b[2] && c[2] > b[0] && c[1] < b[3] && c[3] > b[1]) ||
              grupos.some(
                (o) => o !== g && o.x + 18 * k > c[0] && o.x - 18 * k < c[2] && Math.abs(o.y - g.y) < 24 * k,
              );
            if (!choca) cajasT.push(c);
            return (
              bola(
                g.x,
                g.y,
                q,
                n,
                k,
                uno ? 's:' + g.l[0].y.k : g.l.length === e.g?.length ? null : 'g:' + i,
                uno ? g.l[0].y.t : g.l.length + ' sitios',
              ) +
              (choca
                ? ''
                : `<text x="${tx.toFixed(2)}" y="${(g.y + 5 * k).toFixed(2)}" font-size="${14 * k}" font-weight="700" class="ro" stroke-width="${4 * k}">${esc(g.l[0].y.t)}</text>`)
            );
          })
          .join('')}</svg></div>`) +
    '<h3>Ciudades</h3>' +
    en.map((y) => fila2('s:' + y.k, y.t, y.n, en[0].n)).join('');
};
on('hma', (ev) => {
  const m = ev.target.closest('[data-m]')?.dataset.m;
  if (!m) return;
  const e = pila.at(-1) || {},
    t = m[0],
    d = m.slice(2);
  if (t === 's') {
    va('resultados', () => {
      fil = { q: '', c: d, d: '' };
    });
    return;
  }
  cam.push(foto());
  if (t === 'p') pila = [{ p: d }];
  else {
    const g = grupos[+d],
      z = hoja(e.p),
      v = e.v || [0, 0, 450, z.h],
      xs = g.l.map((q) => q.px),
      ys = g.l.map((q) => q.py),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys),
      w = Math.min(v[2], Math.max(24, (x1 - x0) * 1.9, ((y1 - y0) * 1.9 * 450) / z.h)),
      h = (w * z.h) / 450;
    pila = [{ p: e.p, g: g.l.map((q) => q.y.k), v: [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h] }];
  }
  pintaMapa();
  scrollTo(0, 0);
});

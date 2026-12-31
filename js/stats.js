// Estadísticas y gráficos.

const fecha = (t) =>
  new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
let ver_ = null;
const orden = (a, b) => a.localeCompare(b, 'es');
// Todos los números de una persona en una lista de partidas ordenada de antigua a nueva
const numeros = (n, ps) => {
  const d = {
    pj: 0,
    g: 0,
    jg: [0, 0],
    pt: [0, 0],
    nj: 0,
    od: [0, 0],
    la: [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    co: {},
    ri: {},
    fo: [],
    mes: {},
    re: 0,
    mejor: 0,
    pm: 0,
    tj: new Set(),
    tg: 0,
    fi: 0,
  };
  let rr = 0;
  const su = (o, k, g) => {
    o[k] = o[k] || [0, 0];
    o[k][0] += g;
    o[k][1]++;
  };
  for (const x of ps) {
    const i = x.p.findIndex((q) => q.includes(n));
    if (i < 0) continue;
    const g = x.w === i;
    d.pj++;
    d.g += g;
    d.fo.push({ g, x });
    rr = g ? Math.max(1, rr + 1) : Math.min(-1, rr > 0 ? -1 : rr - 1);
    d.mejor = Math.max(d.mejor, rr);
    const js = x.j.map((z) => {
      const v = z.split('-').map(Number);
      return i ? [v[1], v[0]] : v;
    });
    js.forEach(([a, b]) => {
      d.nj++;
      d.pt[0] += a;
      d.pt[1] += b;
      d.jg[a > b ? 0 : 1]++;
      d.pm = Math.max(d.pm, a - b);
    });
    if (!js.length && x.r && x.c.v === 1) {
      d.jg[0] += x.r[i];
      d.jg[1] += x.r[1 - i];
    }
    if (!js.length && x.rv)
      x.rv.forEach((v) => {
        d.jg[0] += v[i];
        d.jg[1] += v[1 - i];
      });
    if (g && js.length && js[0][0] < js[0][1]) d.re++;
    [i, 1 - i].forEach((q, k) => {
      d.od[k] += x.o[q];
      x.l[q].forEach((v, m) => (d.la[k][m] += v));
    });
    x.p[i].filter((m) => m !== n).forEach((m) => su(d.co, m, +g));
    x.p[1 - i].forEach((m) => su(d.ri, m, +g));
    const f = new Date(x.t),
      k = f.getFullYear() * 12 + f.getMonth();
    su(d.mes, k, +g);
    if (x.tor) {
      d.tj.add(x.tor);
      if (x.ro === 0) {
        d.fi++;
        d.tg += g;
      }
    }
  }
  d.ra = rr;
  return d;
};
const FIN_ = '\n',
  nomP = (n) => n.split(FIN_).join(' y ');
const porGanadas = (a, b) => b[1][0] - a[1][0] || a[1][1] - b[1][1] || orden(a[0], b[0]);
// Una fila por persona o pareja: caras, barra de ganadas y perdidas, y porcentaje
const barras = (o, pers, salta = 0) => {
  const l = Object.entries(o).sort(porGanadas),
    mx = Math.max(1, ...l.map((x) => x[1][1])),
    f = l.slice(salta).map(([n, [g, j]]) => {
      const e = pers ? 'button' : 'div';
      return `<${e} class="du" ${pers ? `data-q="${esc(n)}"` : ''}>${retratos(n.split(FIN_))}<span><b>${esc(nomP(n))}</b><span class="ba" role="img" aria-label="${g} ganadas y ${j - g} perdidas">${g ? `<i style="width:${(100 * g) / mx}%"></i>` : ''}${j - g ? `<i class="p" style="width:${(100 * (j - g)) / mx}%"></i>` : ''}</span></span><span class="pr"><b>${Math.round((100 * g) / j)}%</b>${g}-${j - g}</span></${e}>`;
    }),
    m = f.length > 10 ? 8 : f.length;
  return (
    f.slice(0, m).join('') +
    (f.length > m
      ? `<details class="mas"><summary>Ver ${f.length - m} más</summary>${f.slice(m).join('')}</details>`
      : '')
  );
};
const LEY = '<div class="le"><span>Ganadas</span><span>Perdidas</span></div>';
const podio = (o) => {
  const l = Object.entries(o).sort(porGanadas).slice(0, 3);
  return l.length < 3
    ? ''
    : '<div class="pdo">' +
        [1, 0, 2]
          .map((i) => {
            const [n, [g, j]] = l[i];
            return `<button class="o${i + 1}" data-q="${esc(n)}">${retratos([n])}<b>${esc(n)}</b><span class="es"><strong>${i + 1}.º</strong>${g}-${j - g}, ${Math.round((100 * g) / j)}%</span></button>`;
          })
          .join('') +
        '</div>';
};
// Los dibujos de estadísticas, logros y récords: planos y con los colores de la app, como la copa y la vaca. Sin
// emojis, que cambian de un móvil a otro (Jorge, 31-12-2026). [viewBox, dibujo]
const TRAZO = 'stroke="#2a1215" stroke-width="2" stroke-linejoin="round"',
  DIB = {
    copa: [
      '0 0 52 60',
      '<path d="M13 10H4c0 13 4 19 13 20M39 10h9c0 13-4 19-13 20" fill="none" stroke="#e09a12" stroke-width="4" stroke-linecap="round"/><path d="M12 4h28v16c0 11-6 17-14 17S12 31 12 20z" fill="#ffd02e" stroke="#b87908" stroke-width="2"/><path d="M18 9v11c0 5 2 9 5 11" fill="none" stroke="#fff6c9" stroke-width="3" stroke-linecap="round"/><path d="M23 37h6v9h-6z" fill="#e09a12"/><path d="M15 46h22v5H15zM11 51h30v6H11z" fill="#8a5206"/>',
    ],
    medalla: [
      '0 0 48 48',
      `<path d="M14 3h9l4 13h-9z" fill="#a81522" ${TRAZO}/><path d="M34 3h-9l-4 13h9z" fill="#7a1d4f" ${TRAZO}/><circle cx="24" cy="30" r="13" fill="#ffd02e" ${TRAZO}/><circle cx="24" cy="30" r="8.5" fill="none" stroke="#e09a12" stroke-width="2"/><path d="M21.5 26.5 25 24v12" fill="none" stroke="#2a1215" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    ],
    llama: [
      '0 0 48 48',
      `<path d="M24 3c3 9 13 13 13 25a13 13 0 0 1-26 0c0-6 3-10 6-13 0 5 2 7 4 8-1-8 0-14 3-20z" fill="#f08a1c" ${TRAZO}/><path d="M24 23c2 4 7 7 7 13a7 7 0 0 1-14 0c0-3 1-5 3-7 0 2 1 4 2 4 0-4 1-7 2-10z" fill="#ffd02e"/>`,
    ],
    rayo: ['0 0 48 48', `<path d="M29 3 10 27h12l-4 18 20-26H26z" fill="#ffd02e" ${TRAZO}/>`],
    remonta: [
      '0 0 48 48',
      `<path d="M7 12q6 26 27 6" fill="none" stroke="#2a1215" stroke-width="9" stroke-linecap="round"/><path d="M7 12q6 26 27 6" fill="none" stroke="#ffd02e" stroke-width="5" stroke-linecap="round"/><path d="M41 11 37 24 28 15z" fill="#ffd02e" ${TRAZO}/>`,
    ],
    escoba: [
      '0 0 48 48',
      `<path d="M38 4 23 25" stroke="#2a1215" stroke-width="7" stroke-linecap="round"/><path d="M38 4 23 25" stroke="#c07a2c" stroke-width="3.5" stroke-linecap="round"/><path d="M19 22l10 7-7 15-16-11z" fill="#ffd02e" ${TRAZO}/><path d="M16.5 25.5l11 7" stroke="#a81522" stroke-width="3"/><path d="M11 37l4-5M15.5 40l4-5M20 42.5l3-5" stroke="#e09a12" stroke-width="1.6" stroke-linecap="round"/>`,
    ],
    dado: [
      '0 0 48 48',
      `<g transform="rotate(-10 24 24)"><rect x="8" y="8" width="32" height="32" rx="7" fill="#fff6e6" ${TRAZO}/><g fill="#2a1215"><circle cx="16.5" cy="16.5" r="3"/><circle cx="31.5" cy="16.5" r="3"/><circle cx="16.5" cy="31.5" r="3"/><circle cx="31.5" cy="31.5" r="3"/></g><circle cx="24" cy="24" r="3" fill="#a81522"/></g>`,
    ],
    pareja: [
      '0 0 48 48',
      `<circle cx="17" cy="25" r="12" fill="#ffd8a0" ${TRAZO}/><circle cx="31" cy="25" r="12" fill="#ffd02e" ${TRAZO}/><path d="M11 23v.5M16 23v.5M28 23v.5M34 23v.5M10.5 29q3 2.5 6 0M28 29q3 2.5 6 0" fill="none" stroke="#2a1215" stroke-width="2.2" stroke-linecap="round"/>`,
    ],
    carta: [
      '0 0 48 48',
      `<g transform="rotate(8 24 24)"><rect x="11" y="5" width="26" height="38" rx="4" fill="#fff6e6" ${TRAZO}/><rect x="15" y="9" width="18" height="30" rx="2" fill="none" stroke="#a81522" stroke-width="1.5"/><circle cx="24" cy="24" r="7" fill="#ffd02e" stroke="#e09a12" stroke-width="2"/><circle cx="24" cy="24" r="2.5" fill="#e09a12"/></g>`,
    ],
    hielo: [
      '0 0 48 48',
      `<g transform="rotate(-8 24 26)"><rect x="9" y="11" width="30" height="29" rx="6" fill="#bfe6f5" ${TRAZO}/><path d="M15 17h8M15 22h4" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`,
    ],
    cohete: [
      '0 0 48 48',
      `<g transform="translate(24 24) rotate(40) scale(.9) translate(-24 -24)"><path d="M19 30q5 15 10 0z" fill="#f08a1c" ${TRAZO}/><path d="M16 20l-6 9 6 1zM32 20l6 9-6 1z" fill="#a81522" ${TRAZO}/><path d="M24 3c7 6 9 15 8 27H16c-1-12 1-21 8-27z" fill="#fff6e6" ${TRAZO}/><circle cx="24" cy="17" r="4" fill="#5db7de" ${TRAZO}/></g>`,
    ],
    estallido: [
      '0 0 48 48',
      `<path d="M24 3 28 14.3 38.8 9.2 33.7 20 45 24 33.7 28 38.8 38.8 28 33.7 24 45 20 33.7 9.2 38.8 14.3 28 3 24 14.3 20 9.2 9.2 20 14.3z" fill="#ffd02e" ${TRAZO}/><circle cx="24" cy="24" r="6.5" fill="#f08a1c" ${TRAZO}/>`,
    ],
  },
  dib = (k) => `<svg viewBox="${DIB[k][0]}" aria-hidden="true">${DIB[k][1]}</svg>`,
  copaS = dib('copa');
const aro = (a, b) => {
  const t = a + b,
    v = t ? a / t : 0,
    L = 2 * Math.PI * 30;
  return `<svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="30" fill="none" stroke="${t ? '#e8505a' : '#ffffff2e'}" stroke-width="9"/>${v ? `<circle cx="38" cy="38" r="30" fill="none" stroke="#ffd02e" stroke-width="9" stroke-dasharray="${v * L} ${L}" transform="rotate(-90 38 38)"/>` : ''}<text x="38" y="44">${t ? Math.round(100 * v) + '%' : '–'}</text></svg>`;
};
const icono = (k) =>
  `<svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="34.500" fill="#ffffff14"/><svg x="17" y="17" width="42" height="42" viewBox="${DIB[k][0]}">${DIB[k][1]}</svg></svg>`;
// Siempre las mismas seis, aunque estén a cero
const seis = (d) => {
  const c = (g, v, t) => `<div>${g}<b>${v}</b>${t}</div>`,
    r = d.ra || 0;
  return (
    '<div class="s6">' +
    c(aro(d.g, d.pj - d.g), d.g + '-' + (d.pj - d.g), 'Partidas') +
    c(aro(...d.jg), d.jg.join('-'), 'Juegos') +
    c(aro(...d.od), d.od.join('-'), 'Órdagos') +
    c(icono('copa'), d.tg + ' de ' + d.tj.size, 'Torneos') +
    c(
      icono(r < 0 ? 'hielo' : 'llama'),
      Math.abs(r),
      r < 0
        ? r < -1
          ? 'Perdidas seguidas'
          : 'Perdida, la última'
        : r > 1
          ? 'Ganadas seguidas'
          : 'Racha actual',
    ) +
    c(icono('cohete'), d.mejor, 'Mejor racha') +
    '</div>'
  );
};
// Los logros: cuáles tiene (una lista de sí o no, la que va también a sus amigos) y cómo se ven
const LOGROS = [
  ['medalla', 'Primera victoria', 'Gana una partida'],
  ['copa', 'Campeón', 'Gana un torneo'],
  ['llama', 'En racha', 'Gana 3 seguidas'],
  ['rayo', 'Imparable', 'Gana 5 seguidas'],
  ['remonta', 'Remontada', 'Pierde el primer juego y gana'],
  ['escoba', 'Paliza', 'Gana un juego por 25 puntos'],
  ['dado', 'Valiente', 'Gana 10 órdagos'],
  ['pareja', 'Buena pareja', 'Gana con 5 compañeros'],
  ['carta', 'Veterano', 'Juega 50 partidas'],
];
const logrosDe = (d) => [
  d.g > 0,
  d.tg > 0,
  d.mejor > 2,
  d.mejor > 4,
  d.re > 0,
  d.pm >= 25,
  d.od[0] > 9,
  Object.values(d.co).filter((x) => x[0]).length > 4,
  d.pj > 49,
];
// nu: los recién conseguidos, con un destello y «¡Nuevo!»
const logros = (ok, nu = []) =>
  '<div class="lo">' +
  LOGROS.map(
    ([i, n, c], k) =>
      `<div class="${ok[k] ? 's' : ''}${nu[k] ? ' lnu' : ''}">${nu[k] ? '<em>¡Nuevo!</em>' : ''}<i aria-hidden="true">${dib(i)}</i><b>${n}</b>${c}${ok[k] ? '<span hidden>, conseguido</span>' : ''}</div>`,
  ).join('') +
  '</div>';
const cajas = (l) => '<div class="nu">' + l.map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('') + '</div>';
const mesT = (k) =>
  new Date(Math.floor(k / 12), k % 12, 1).toLocaleDateString('es', { month: 'short' }).replace('.', '');
let puntos = [];
const evolucion = (d) => {
  let g = 0;
  puntos = d.fo.map((x, i) => {
    g += x.g;
    return { v: (100 * g) / (i + 1), g: x.g, x: x.x, i };
  });
  const W = Math.max(280, $('hev').clientWidth || 320),
    h = 180,
    x0 = 36,
    x1 = W - 44,
    y = (v) => 16 + (1 - v / 100) * (h - 42),
    X = (i) => x0 + (x1 - x0) * (puntos.length < 2 ? 0 : i / (puntos.length - 1));
  puntos.forEach((q) => {
    q.X = X(q.i);
    q.Y = y(q.v);
  });
  const u = puntos.at(-1);
  $('hev').innerHTML =
    `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="Porcentaje de victorias acumulado, ahora ${Math.round(u.v)} por ciento">` +
    [0, 50, 100]
      .map(
        (v) =>
          `<line x1="${x0}" x2="${x1}" y1="${y(v)}" y2="${y(v)}" stroke="#dcc9b0"/><text x="${x0 - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`,
      )
      .join('') +
    `<path d="M${puntos.map((q) => q.X.toFixed(1) + ' ' + q.Y.toFixed(1)).join('L')}" fill="none" stroke="#1b57b8" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${u.X}" cy="${u.Y}" r="5" fill="#1b57b8" stroke="#fff6e6" stroke-width="2"/><text x="${u.X + 9}" y="${u.Y + 5}" font-weight="700">${Math.round(u.v)} %</text><text x="${x0}" y="${h - 4}">Primera</text><text x="${x1}" y="${h - 4}" text-anchor="end">Última</text><circle id="hpu" r="5" fill="#ffd02e" stroke="#2a1215" stroke-width="2" visibility="hidden"/></svg><p id="ho">Toca la línea para ver cada partida.</p>`;
};
const meses = (d) => {
  const ks = Object.keys(d.mes).map(Number),
    u = Math.max(...ks),
    a = Math.max(Math.min(...ks), u - 11),
    l = [];
  for (let k = Math.min(a, u - 3); k <= u; k++) l.push([k, ...(d.mes[k] || [0, 0])]);
  const mx = Math.max(...l.map((x) => x[2])),
    W = Math.max(280, $('hms').clientWidth || 320),
    h = 180,
    b = h - 24,
    an = W / l.length,
    w = Math.min(34, an * 0.6),
    al = (v) => (v / mx) * (b - 22);
  $('hms').innerHTML =
    `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="Partidas ganadas y perdidas cada mes"><line x1="0" x2="${W}" y1="${b}" y2="${b}" stroke="#b99c78"/>` +
    l
      .map(([k, g, j], i) => {
        const x = an * i + (an - w) / 2,
          pe = j - g,
          hg = al(g),
          hp = al(pe);
        return `<g><title>${mesT(k)}: ${g} ganadas y ${pe} perdidas</title>${g ? `<rect x="${x}" y="${b - hg}" width="${w}" height="${hg}" fill="#1b57b8" ${pe ? '' : 'rx="4"'}/>` : ''}${pe ? `<rect x="${x}" y="${b - hg - hp - (g ? 2 : 0)}" width="${w}" height="${hp}" rx="4" fill="#c9252d"/>` : ''}${j ? `<text x="${x + w / 2}" y="${b - hg - hp - (g && pe ? 8 : 6)}" text-anchor="middle" font-weight="700">${g}-${pe}</text>` : ''}<text x="${x + w / 2}" y="${h - 6}" text-anchor="middle">${mesT(k)}</text></g>`;
      })
      .join('') +
    '</svg>';
};

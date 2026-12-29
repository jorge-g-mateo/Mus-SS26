// Buscador de ciudades y ubicación.

// Sitios. La ciudad se busca en una lista propia: la ubicación no sale del móvil.
let LG = null;
const lugares = async () =>
  LG ||
  (LG = await fetch('data/cities.json')
    .then((x) => (x.ok ? x.json() : Promise.reject()))
    .catch(() => null));
const km = (a, b) => {
  const g = Math.PI / 180,
    x = (b[1] - a[1]) * g * Math.cos(((a[0] + b[0]) / 2) * g),
    y = (b[0] - a[0]) * g;
  return 6371 * Math.hypot(x, y);
};
const siguiente = (t, l) => {
  t = (t || '').trim().slice(0, 40);
  const ns = l.map(llano);
  if (!t || !ns.includes(llano(t))) return t;
  const b = t.replace(/ \d{1,2}$/, ''),
    k = llano(b);
  let m = 1;
  for (const n of ns)
    if (n.startsWith(k + ' ') && /^\d{1,2}$/.test(n.slice(k.length + 1)))
      m = Math.max(m, +n.slice(k.length + 1));
  return b.slice(0, 37) + ' ' + (m + 1);
};
const nomSueltas = (no) =>
    Object.entries(H)
      .filter(([id, x]) => !x.tor && x.n && id !== no)
      .map((x) => x[1].n),
  nomTorneos = () => [
    ...new Map(
      Object.values(H)
        .filter((x) => x.tor && x.tor !== S.draw?.id)
        .map((x) => [x.tor, x.tn || '']),
    ).values(),
  ];
const bases = (l) => {
  const k = new Set(l.map(llano));
  return [
    ...new Set(
      l.map((n) => {
        const b = n.replace(/ \d{1,2}$/, '');
        return k.has(llano(b)) ? b : n;
      }),
    ),
  ];
};
const conocidos = () => {
  const m = {};
  for (const x of [...Object.values(H)].sort((a, b) => a.t - b.t))
    if (x.lu?.n) m[x.lu.n] = x.lu.c || m[x.lu.n];
  return m;
};
const llano = (x) =>
  x
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
// Índice de nombres: el que se enseña y los otros con los que se conoce (London, Köln, Donostia...)
const clave = (x) =>
    llano(x)
      .replace(
        /[øœæłđðıß]/g,
        (c) => ({ ø: 'o', œ: 'oe', æ: 'ae', ł: 'l', đ: 'd', ð: 'd', ı: 'i', ß: 'ss' })[c],
      )
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim(),
  sinArt = (k) => k.replace(/^(el|la|los|las|els|les|l|a|o|as|os|sa|es) (?=...)/, '');
let IX = null;
const indice = async () => {
  const l = await lugares();
  if (l && !IX) {
    IX = [];
    l.forEach((q, i) => {
      IX.push([clave(q[0]), i]);
      if (q[3]) q[3].split('|').forEach((z) => IX.push([clave(z), i]));
    });
  }
  return IX;
};
const deLista = (i) => ({ n: LG[i][0], c: [LG[i][2], LG[i][1]] });
const exacta = (k) => IX.find((z) => z[0] === k) || IX.find((z) => sinArt(z[0]) === sinArt(k));
const sinRep = (l, m) => {
  const v = new Set(),
    o = [];
  for (const [, i] of l) {
    if (v.has(i)) continue;
    v.add(i);
    o.push(i);
    if (o.length >= m) break;
  }
  return o;
};
const busca = (t) => {
  const k = clave(t),
    j = sinArt(k);
  if (k.length < 2) return [];
  return sinRep(
    [
      ...IX.filter((z) => z[0] === k),
      ...IX.filter((z) => z[0].startsWith(k) || sinArt(z[0]).startsWith(j)),
      ...(k.length > 3 ? IX.filter((z) => z[0].includes(' ' + j)) : []),
    ],
    5,
  );
};
const lejos = (a, b, m) => {
  let f = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const g = [i];
    let mn = i;
    for (let j = 1; j <= b.length; j++) {
      g[j] = Math.min(f[j] + 1, g[j - 1] + 1, f[j - 1] + (a[i - 1] !== b[j - 1]));
      mn = Math.min(mn, g[j]);
    }
    if (mn > m) return 99;
    f = g;
  }
  return f[b.length];
};
const parecidas = (t) => {
  const k = clave(t),
    m = k.length > 7 ? 2 : k.length > 3 ? 1 : 0;
  return m
    ? sinRep(
        IX.filter((z) => Math.abs(z[0].length - k.length) <= m)
          .map((z) => [lejos(k, z[0], m), z[1]])
          .filter((z) => z[0] <= m)
          .sort((a, b) => a[0] - b[0]),
        4,
      )
    : [];
};
const sitio = async (n, antes) => {
  n = n.trim().slice(0, 40);
  if (!n) return null;
  if (antes?.n === n && antes.c) return antes;
  const c = conocidos()[n];
  if (c) return { n, c };
  if (!(await indice())) return antes?.g ? { n, c: antes.g, g: antes.g } : { n, sin: 1 };
  const q = exacta(clave(n));
  if (q) {
    const z = deLista(q[1]);
    return { ...z, ...(antes?.g && km(antes.g, z.c) < 40 && { g: antes.g }) };
  }
  return antes?.g ? { n, c: antes.g, g: antes.g } : { n };
};
const pronto = (v, a) =>
  Promise.race([sitio(v, a), new Promise((ok) => setTimeout(() => ok({ n: v, sin: 1 }), 2500))]); // si la lista tarda, no se queda esperando
const localiza = () =>
  new Promise((ok, no) => {
    if (!navigator.geolocation) return no(0);
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        const c = [+p.coords.latitude.toFixed(3), +p.coords.longitude.toFixed(3)];
        const l = await lugares();
        let b = null,
          bd = 40;
        for (const x of l || []) {
          const d = km([x[2], x[1]], c);
          if (d < bd) {
            bd = d;
            b = x;
          }
        }
        ok(b ? { n: b[0], c: [b[2], b[1]], g: c } : { n: '', c, g: c });
      },
      (e) => no(e.code),
      { timeout: 15000, maximumAge: 0 },
    );
  });
// Campo de ciudad: sugiere mientras se escribe y avisa si no la encuentra
const VV = window.visualViewport,
  conTeclado = () => !!VV && innerHeight - VV.height > 150;
const encaja = () => {
  const k = conTeclado(),
    d = $('dn');
  d.classList.toggle('te', k);
  d.style.cssText = k
    ? `max-height:${VV.height - 16}px;margin-top:${VV.offsetTop + 8}px;margin-bottom:auto`
    : '';
};
VV?.addEventListener('resize', encaja);
VV?.addEventListener('scroll', encaja);
const vale = {},
  campoSitio = (id, lee, pon, av) => {
    const e = $(id),
      caja = $(id + 's'),
      bot = (i) => {
        const q = deLista(i),
          p = paisDe(q.c);
        return `<button type="button" data-i="${i}"><b>${esc(q.n)}</b><span>${p || 'Fuera de Europa'}</span></button>`;
      },
      cierra = () => {
        caja.innerHTML = '';
      },
      sube = () => {
        if (document.activeElement === e && (caja.firstChild || conTeclado()))
          e.closest('.lu').scrollIntoView({ block: 'start' });
      };
    const duda = (v) => {
      const l = IX ? [...new Set([...busca(v), ...parecidas(v)])].slice(0, 4) : [];
      caja.innerHTML = `<p>No encuentro «${esc(v)}».${l.length ? ' ¿Es alguna de estas?' : ' Mira si está bien escrita, pon el pueblo grande más cercano o usa el botón de ubicación.'}</p>${l.map(bot).join('')}<button type="button" data-no="1">Usarla sin que salga en el mapa</button>`;
    };
    e.addEventListener('focus', indice);
    e.addEventListener('input', async () => {
      e.classList.remove('falta');
      const v = e.value;
      if (!(await indice()) || e.value !== v) return;
      const l = busca(v);
      if (!l.length && clave(v).length > 3) duda(v);
      else caja.innerHTML = l.map(bot).join('');
      sube();
    });
    e.addEventListener('focus', () => setTimeout(sube, 350));
    caja.addEventListener('pointerdown', (ev) => ev.preventDefault());
    caja.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.no) {
        vale[id] = e.value.trim();
        pon({ n: vale[id] });
      } else {
        const q = deLista(+b.dataset.i);
        e.value = q.n;
        pon(q);
      }
      e.classList.remove('falta');
      cierra();
      av('');
    });
    // devuelve la ciudad ya resuelta, o null si hay que corregirla
    const mira = async () => {
      const v = e.value.trim();
      if (!v) {
        cierra();
        pon(null);
        return null;
      }
      const q = await pronto(v, lee());
      if (e.value.trim() !== v) return null;
      e.value = q.n;
      if (q.c || q.sin || vale[id] === v) {
        cierra();
        const z = { n: q.n, ...(q.c && { c: q.c }), ...(q.g && { g: q.g }) };
        pon(z);
        return z;
      }
      pon({ n: v });
      duda(v);
      return null;
    };
    e.addEventListener('change', mira);
    on(id + 'b', async () => {
      const b = $(id + 'b');
      b.classList.add('bu');
      try {
        const x = await localiza();
        cierra();
        e.classList.remove('falta');
        e.value = x.n;
        pon(x);
        if (!x.n) e.focus();
        av(x.n ? '' : 'No sé qué ciudad es. Escríbela tú.');
      } catch (z) {
        av(
          z === 1
            ? 'No has dado permiso para la ubicación. Escribe la ciudad.'
            : 'No se ha podido saber dónde estás. Escribe la ciudad.',
        );
      }
      b.classList.remove('bu');
    });
    return { mira, cierra };
  };
const falta = (...l) => {
    l.forEach(([i, m]) => $(i).classList.toggle('falta', !!m));
    return l.some((z) => z[1]);
  },
  ROJO = 'Debes rellenar los campos en rojo.';
const enSitio = (x) => (x.lu?.n ? ', ' + x.lu.n : '');
const lim = (x) => (x?.n ? { n: x.n, ...(x.c && { c: x.c }) } : null);

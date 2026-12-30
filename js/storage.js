// Leer y guardar en el móvil, revisando los datos.

// Todo lo que se escribe en el móvil pasa por aquí: si no cabe, avisa en vez de perderse en silencio
const mete = (k, v) => {
  try {
    localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    return true;
  } catch (e) {
    say('El móvil no deja guardar más datos: libera espacio.');
    return false;
  }
};
const lee = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch (e) {
      return null;
    }
  },
  esObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x),
  texto = (x) => typeof x === 'string' && !!x.trim();
const saneaR = (c) =>
  esObj(c) && [30, 40].includes(c.m) && [1, 2, 3, 4].includes(c.j) && [1, 2, 3, 4].includes(c.v)
    ? { m: c.m, j: c.j, v: c.v }
    : null;
const saneaLog = (l) =>
  Array.isArray(l) ? l.filter((z) => typeof z === 'string' && /^(r|[01]:(o|-?\d+)|m\d*:.*)$/.test(z)) : [];
const saneaLu = (l) =>
  esObj(l) && texto(l.n)
    ? {
        n: l.n.slice(0, 40),
        ...(Array.isArray(l.c) && l.c.length === 2 && l.c.every(Number.isFinite) && { c: l.c }),
        ...(Array.isArray(l.g) && l.g.every(Number.isFinite) && { g: l.g }),
      }
    : null;
const valeG = (gr, z, n) => {
  if (!Array.isArray(gr) || !gr.length || !gr.every((l) => Array.isArray(l) && l.length > 1)) return false;
  const t = gr.flat(),
    es = (i) => Number.isInteger(i) && i >= 0 && i < n;
  return (
    t.length === n &&
    t.every(es) &&
    new Set(t).size === n &&
    z.length < n &&
    z.length >= gr.length &&
    (z.every((i) => i === null) || (z.every(es) && new Set(z).size === z.length))
  );
};
const saneaS = (d) => {
  if (!esObj(d) || !Array.isArray(d.players)) return null;
  const v = new Set(),
    nn = new Set(),
    o = {
      players: d.players
        .filter(
          (p) =>
            esObj(p) &&
            texto(p.id) &&
            texto(p.n) &&
            !v.has(p.id) &&
            !nn.has(p.n.toLowerCase()) &&
            v.add(p.id) &&
            nn.add(p.n.toLowerCase()),
        )
        .map((p) => ({ id: p.id, n: p.n, on: !!p.on })),
      rev: +d.rev || 0,
    };
  const ps = Array.isArray(d.pairs) ? d.pairs : [];
  o.pairs = ps.filter((q) => esObj(q) && q.a !== q.b && v.has(q.a) && v.has(q.b));
  const w = d.draw,
    z = w?.slots;
  o.draw =
    esObj(w) &&
    w.id &&
    Array.isArray(z) &&
    z.length >= 2 &&
    Number.isInteger(Math.log2(z.length)) &&
    o.pairs.length === ps.length &&
    ps.length > 1 &&
    (w.gr
      ? valeG(w.gr, z, ps.length)
      : z.every((i) => i === -1 || (Number.isInteger(i) && i >= 0 && i < ps.length)) &&
        new Set(z.filter((i) => i >= 0)).size === ps.length)
      ? { ...w, w: esObj(w.w) ? w.w : {} }
      : null;
  if (o.draw) {
    for (const k of ['m', 'r', 'c', 'e']) if (o.draw[k] && !esObj(o.draw[k])) delete o.draw[k];
    // en un grupo, las partidas que cerró otro móvil: de quién es su ficha (js/grupo.js)
    for (const [k, u] of Object.entries(o.draw.e || {})) if (!texto(u)) delete o.draw.e[k];
    // reglas propias de la final y del tercer puesto
    for (const [k, c] of Object.entries(o.draw.c || {}))
      if (/^(t_0|\d+_[01])$/.test(k) && saneaR(c)) o.draw.c[k] = saneaR(c);
      else delete o.draw.c[k];
    for (const m of Object.values(o.draw.m || {})) if (esObj(m)) m.l = saneaLog(m.l);
    // resultado a mano vaca a vaca: los juegos de cada vaca, por pareja
    for (const x of Object.values(o.draw.r || {})) if (esObj(x) && x.v != null && !vacasOk(x.v)) delete x.v;
    for (const [k, m] of Object.entries(o.draw.m || {})) if (!esObj(m)) delete o.draw.m[k];
  }
  if (typeof d.nom === 'string') o.nom = d.nom;
  if (Number.isFinite(+d.cuota) && d.cuota != null) o.cuota = +d.cuota;
  const c = saneaR(d.cfg),
    l = saneaLu(d.lu);
  if (c) o.cfg = c;
  if (l) o.lu = l;
  if (d.tp === true) o.tp = true;
  if (esObj(d.fg)) o.fg = { g: +d.fg.g || 0, z: +d.fg.z || 0 };
  return o;
};
const saneaQ = (q) =>
  Array.isArray(q) && q.length === 2 && q.every((l) => Array.isArray(l))
    ? q.map((l) => [0, 1].map((i) => (typeof l[i] === 'string' ? l[i] : '')))
    : null;
const saneaL = (x) => {
  if (Array.isArray(x)) x = { l: x };
  if (!esObj(x)) return { l: [] };
  const o = { l: saneaLog(x.l) },
    q = saneaQ(x.q),
    c = saneaR(x.c),
    lu = saneaLu(x.lu);
  if (q) o.q = q;
  if (c) o.c = c;
  if (lu) o.lu = lu;
  if (texto(x.nom)) o.nom = x.nom;
  if (texto(x.id)) o.id = x.id;
  if (+x.lt) o.lt = +x.lt;
  if (Array.isArray(x.n) && x.n.length === 4 && x.n.every(esObj)) o.n = x.n;
  if (esObj(x.ant) && saneaQ(x.ant.q)) {
    const a = saneaL({ ...x.ant, ant: null, l: [] });
    delete a.l;
    o.ant = a;
  }
  return o;
};
const vacasOk = (v) =>
  Array.isArray(v) && v.length > 1 && v.every((f) => Array.isArray(f) && f.length === 2 && f.every(Number.isInteger));
const valeH = (x) =>
  esObj(x) &&
  +x.t > 0 &&
  !!saneaR(x.c) &&
  (x.w === 0 || x.w === 1) &&
  Array.isArray(x.p) &&
  x.p.length === 2 &&
  x.p.every((q) => Array.isArray(q) && q.every((n) => typeof n === 'string')) &&
  Array.isArray(x.j) &&
  x.j.every((z) => /^\d+-\d+$/.test(z)) &&
  Array.isArray(x.l) &&
  x.l.length === 2 &&
  x.l.every((q) => Array.isArray(q) && q.every(Number.isFinite)) &&
  Array.isArray(x.o) &&
  x.o.length === 2 &&
  x.o.every(Number.isFinite) &&
  (!x.r || (Array.isArray(x.r) && x.r.every(Number.isInteger))) &&
  (!x.rv || vacasOk(x.rv)) &&
  (!x.tor || (Number.isInteger(x.tor) && Number.isInteger(x.ro))) &&
  (!x.lu || !!saneaLu(x.lu)) &&
  (!x.n || typeof x.n === 'string') &&
  (!x.tn || typeof x.tn === 'string');
const saneaH = (h) => (esObj(h) ? Object.fromEntries(Object.entries(h).filter((z) => valeH(z[1]))) : {});
const save = () => mete(KEY, S);
const change = (fn, w, t) => {
  if (!ready) return;
  if (MIRA) return juegaC(fn); // el torneo de otro, en un grupo: solo la partida que lleva este móvil
  back = w ? { s: copy(S), w, t } : null;
  const v = S.rev || 0,
    dId = S.draw?.id,
    dFin = !!S.draw && win(rounds() - 1, 0) != null,
    wA = { ...S.draw?.w };
  fn();
  S.rev = v + 1;
  archivaTorneo(dId, dFin);
  render();
  save();
  if (GID) tCola(dId, dFin, wA);
};

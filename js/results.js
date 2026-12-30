// Tarjetas de resultado y filtros.

const marca = (x) => {
  if (x.r) return [x.r[x.w], x.r[1 - x.w], x.c.v > 1 ? 'vacas' : 'juegos'];
  const g = [0, 0];
  x.j.forEach((z) => {
    const [a, b] = z.split('-').map(Number);
    g[a > b ? 0 : 1]++;
  });
  return x.j.length ? [g[x.w], g[1 - x.w], 'juegos'] : null;
};
const PIN =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21c5-6 7-9 7-12a7 7 0 0 0-14 0c0 3 2 6 7 12z"/><circle cx="12" cy="9" r="2.500"/></svg>';
// Tarjeta de una partida: a la izquierda, siempre quien gana
const una = (x) => {
  // los juegos del marcador o, si se apuntó a mano vaca a vaca, los juegos de cada vaca; siempre quien gana primero
  const js = (x.j.length ? x.j : (x.rv || []).map((v) => v.join('-'))).map((z) =>
      x.w ? z.split('-').reverse().join('-') : z,
    ),
    m = marca(x),
    l = (i) => {
      const q = x.p[i],
        n = q.length ? q : [['Nosotros', 'Ellos'][i]];
      return `${retratos(n)}<b>${n.map(esc).join('<br>')}</b>`;
    };
  return `<article class="mc"><div class="cb"><b class="no">${x.tor ? rname(x.ro) : esc(x.n || 'Partida suelta')}</b><span>${x.tor ? '' : fecha(x.t)}</span></div><div class="due"><div class="ga">${l(x.w)}</div><div class="ma">${m ? `<strong>${m[0]}-${m[1]}</strong>${m[2]}` : '<strong>Gana</strong>'}</div><div>${l(1 - x.w)}</div></div>${js.length || (!x.tor && x.lu?.n) ? `<div class="pi">${js.map((z) => `<span>${z}</span>`).join('')}${!x.tor && x.lu?.n ? `<em>${PIN}${esc(x.lu.n)}</em>` : ''}</div>` : ''}</article>`;
};
// Filtros de Resultados: texto, ciudad y fecha. Un torneo sale entero si algo suyo encaja.
let fil = { q: '', c: '', d: '' };
const mesK = (t) => {
  const d = new Date(t);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
};
const resultados = (todas) => {
  const cs = sitiosL(todas).sort((a, b) => orden(a.t, b.t)),
    ms = [...new Set(todas.map((x) => mesK(x.tor || x.t)))].sort().reverse();
  if (fil.c && !cs.some((y) => y.k === fil.c)) fil.c = '';
  if (/-/.test(fil.d) && !ms.includes(fil.d)) fil.d = '';
  $('fic').innerHTML =
    '<option value="">Ciudad</option>' +
    cs.map((y) => `<option value="${esc(y.k)}">${esc(y.t)}</option>`).join('');
  $('fic').value = fil.c;
  $('fid').innerHTML =
    '<option value="">Fecha</option><option value="1">Hoy</option><option value="7">Últimos 7 días</option>' +
    ms
      .map(
        (m) =>
          `<option value="${m}">${new Date(+m.slice(0, 4), +m.slice(5) - 1, 1).toLocaleDateString('es', { month: 'long', year: 'numeric' })}</option>`,
      )
      .join('');
  $('fid').value = fil.d;
  if (document.activeElement !== $('fiq')) $('fiq').value = fil.q;
  const q = llano(fil.q),
    h0 = new Date().setHours(0, 0, 0, 0),
    cabe = (x) => {
      const t = x.tor || x.t;
      return (
        (!q ||
          llano((x.tor ? x.tn || 'Torneo' : x.n || 'Partida suelta') + ' ' + x.p.flat().join(' ')).includes(
            q,
          )) &&
        (!fil.c || llano(x.lu?.n || '') === fil.c) &&
        (!fil.d || (fil.d === '1' ? t >= h0 : fil.d === '7' ? t >= h0 - 6 * 864e5 : mesK(t) === fil.d))
      );
    };
  const vt = new Set(todas.filter((x) => x.tor && cabe(x)).map((x) => x.tor)),
    su = todas.filter((x) => !x.tor && cabe(x)),
    n = todas.filter((x) => vt.has(x.tor)).length + su.length,
    fi = fil.q || fil.c || fil.d;
  $('finu').textContent = n + (n === 1 ? ' partida' : ' partidas');
  $('fix').hidden = !fi;
  [
    ['fiq', fil.q],
    ['fic', fil.c],
    ['fid', fil.d],
  ].forEach(([i, v]) => $(i).parentNode.classList.toggle('on', !!v));
  const to = [...vt]
    .sort((a, b) => b - a)
    .map((k) => {
      const t = todas.filter((y) => y.tor === k).sort((a, b) => ordRo(a.ro) - ordRo(b.ro)),
        f = t.find((y) => y.ro === 0),
        z = t[0];
      return `<details class="to"><summary>${copaS}<span><b class="no">${esc(z.tn || 'Torneo')}</b><small>${fecha(k) + esc(enSitio(z))}</small><small>${f ? 'Campeones: <b>' + esc(f.p[f.w].join(' y ')) + '</b>' : 'Sin terminar'}</small></span></summary>${t.map(una).join('')}</details>`;
    })
    .join('');
  const nm = (k) => {
      const t = new Date(+k.slice(0, 4), +k.slice(5) - 1, 1).toLocaleDateString('es', {
        month: 'long',
        year: 'numeric',
      });
      return t[0].toUpperCase() + t.slice(1);
    },
    porMes = (l) => {
      let u = '';
      return l
        .map((x) => {
          const k = mesK(x.t),
            h = k !== u ? `<h4>${nm(k)}</h4>` : '';
          u = k;
          return h + una(x);
        })
        .join('');
    };
  $('hli').innerHTML = !n
    ? `<p>${fi ? 'No hay ninguna con esos filtros.' : 'Aquí irán saliendo las partidas terminadas.'}</p>`
    : (to ? '<h3>Torneos</h3>' + to : '') +
      (su.length
        ? '<h3>Partidas sueltas</h3>' +
          porMes(su.slice(0, 15)) +
          (su.length > 15
            ? `<details class="mas"><summary>Ver ${su.length - 15} más</summary>${porMes(su.slice(15))}</details>`
            : '')
        : '');
};

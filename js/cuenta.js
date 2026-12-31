// «Jugar online» (?g=cuenta): la cuenta, el perfil, los grupos (crear, buscar, pedir entrar, invitar,
// lo que hace el admin) y los amigos. Firebase se carga solo aquí (js/nube.js).
// Lo de la cuenta se guarda también en el móvil (mus-cuenta) para pintarlo al momento y sin internet.
if (CUENTA)
  (() => {
    // desde un grupo: ?t=grupos vuelve a la lista; ?t=grupo&x=<id>, a su pantalla (los jugadores), y Volver a la lista
    const ir = new URLSearchParams(location.search);
    if (['grupos', 'grupo'].includes(ir.get('t'))) history.replaceState({ c: 'grupos' }, '', '?g=cuenta');
    if (ir.get('t') === 'grupo' && ir.get('x')) history.pushState({ c: 'grupo', x: ir.get('x') }, '', '?g=cuenta');
    const V = $('vcuenta'),
      SIN = ['carga', 'error', 'fuera', 'verifica'], // sin sesión no hay pestañas: Volver lleva a Inicio
      pon = (s) => {
        const otra = V.dataset.s !== s;
        V.dataset.s = s;
        if (otra) aparece(...[...V.querySelectorAll(':scope > section')].filter((x) => x.offsetParent));
        if (SIN.includes(s)) $('cvo').hidden = false;
      };
    let N, // js/nube.js
      // { uid, n, f, g: [{id, n, a, s}], s: [{id, n, p, pn, r}], av: [...], t }: perfil, grupos,
      // solicitudes pendientes, avisos y cuándo se leyó todo
      P = lee('mus-cuenta'),
      alta = false, // crear la cuenta en vez de entrar
      foto; // en el formulario del perfil: undefined sin tocar, null quitada, o la nueva
    // fotos de la gente de tus grupos: { uid: { v: versión, f } }; se vuelven a bajar solo si cambian.
    // shortcut: sin límite de tamaño; con 20 grupos de 32 personas cabe, si crece habría que podar
    const CARAS = lee('mus-caras') || {};
    const M = {
      'auth/invalid-email': 'Ese correo no está bien escrito.',
      'auth/missing-email': 'Escribe tu correo.',
      'auth/missing-password': 'Escribe la contraseña.',
      'auth/weak-password': 'La contraseña tiene que tener al menos 8 caracteres.',
      'auth/email-already-in-use': 'Ya hay una cuenta con ese correo. Entra con él o recupera la contraseña.',
      'auth/invalid-credential': 'Correo o contraseña incorrectos.',
      'auth/wrong-password': 'Correo o contraseña incorrectos.',
      'auth/user-not-found': 'Correo o contraseña incorrectos.',
      'auth/too-many-requests': 'Demasiados intentos. Espera un rato y prueba otra vez.',
      'auth/network-request-failed': 'Sin conexión. Prueba cuando tengas internet.',
      'auth/user-disabled': 'Esta cuenta está bloqueada.',
      unavailable: 'Sin conexión. Prueba cuando tengas internet.',
      'permission-denied': 'No se ha podido: puede que algo haya cambiado. Actualiza y prueba otra vez.',
      'nombre-cogido': 'Ese nombre ya lo tiene otra persona.',
      'nombre-en-grupo': 'En uno de tus grupos hay un jugador sin cuenta con ese nombre. Pide al admin que se lo cambie.',
      tope: 'Ya eres admin de 2 grupos, el máximo por cuenta.',
      'ya-admin': 'No se ha podido: puede que ya sea admin de 2 grupos, el máximo por cuenta.',
      lleno: 'Ahora no se pueden crear más grupos.',
      cerrado: 'Ahora no se pueden crear grupos. Prueba más tarde.',
      'lleva-grupo': 'Eres admin de un grupo con más gente: antes haz admin a otro.',
    };
    const fallo = (e) => M[e?.code] || 'No se ha podido. Prueba otra vez.';
    // mientras espera a Firebase, el botón no se puede volver a tocar
    const espera = async (b, fn) => {
      b.disabled = true;
      try {
        return await fn();
      } finally {
        b.disabled = false;
      }
    };
    const caraC = (n, f) =>
      f ? `<img src="${esc(f)}" alt="">` : `<span>${esc((n || '?').trim()[0]?.toUpperCase() || '?')}</span>`;
    const guarda = () => mete('mus-cuenta', P);
    const TOPE_J = 32; // jugadores por grupo, el tope de las reglas
    const yo = () => N.yo().uid;
    // una tarjeta de lista: cara, nombre, texto (ya escapado) y botones. Con ver (un UID), tocándola se ve su perfil;
    // con ok, el nombre lleva la marca de verificado
    const it = (cara, n, t, acc = '', ver, ok) => {
      const q = `<div class="rt" aria-hidden="true">${cara}</div><span><b>${ok ? conVF(n) : esc(n)}</b><small>${t}</small></span>`;
      return (
        '<div class="it">' +
        (ver ? `<button class="ver" data-v="persona" data-x="${esc(ver)}">${q}</button>` : q) +
        (acc && `<div class="acc">${acc}</div>`) +
        '</div>'
      );
    };
    const bt = (a, x, t, c) => `<button data-a="${a}" data-x="${esc(x)}"${c ? ` class="${c}"` : ''}>${esc(t)}</button>`;
    const visto = (t) => {
      if (!t?.toMillis) return '';
      const h = (Date.now() - t.toMillis()) / 36e5;
      return 'Visto ' + (h < 1 ? 'ahora' : h < 24 ? `hace ${h | 0} h` : h < 48 ? 'ayer' : `hace ${(h / 24) | 0} días`);
    };
    const NOMG = "Solo letras, números, espacios y . , ' & ( ) !, empezando por letra o número.";
    // en un grupo no puede haber dos jugadores con el mismo nombre: el historial los guarda por nombre
    const hayNombre = (gr, n, sin) => Object.entries(gr.j).some(([p, x]) => p !== sin && N.clave(x.n) === N.clave(n));

    // ---------- Diálogo para elegir, confirmar o escribir un nombre ----------
    // ops: [{ k, t, c }]; con valor, pide un texto. Da { k, v } o null si se cancela
    const elige = (h, p, ops, valor) =>
      new Promise((ok) => {
        const D = $('dcj');
        let r = null;
        $('cjh').textContent = h;
        $('cjp').textContent = p || '';
        $('cjn').hidden = valor === undefined;
        $('cjn').value = valor || '';
        $('cjb').innerHTML = ops.map((o, i) => `<button data-i="${i}"${o.c ? ` class="${o.c}"` : ''}>${esc(o.t)}</button>`).join('');
        $('cjb').onclick = (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          r = { k: ops[b.dataset.i].k, v: $('cjn').value };
          D.close();
        };
        D.onclose = () => ok(r);
        D.showModal();
        if (valor !== undefined) $('cjn').focus();
      });
    on('cjx', () => $('dcj').close());
    $('cjn').addEventListener('keydown', (e) => e.key === 'Enter' && $('cjb').querySelector('button')?.click());

    // ---------- Entrar o crear la cuenta ----------
    const modo = (a) => {
      alta = a;
      $('cet').textContent = a ? 'Crear una cuenta' : 'Entrar';
      $('cei').textContent = a ? 'Con tu correo y una contraseña de al menos 8 caracteres.' : 'Con tu correo y tu contraseña.';
      $('ceo').textContent = a ? 'Crear la cuenta' : 'Entrar';
      $('cecm').textContent = a ? 'Ya tengo cuenta: entrar' : 'No tengo cuenta: crear una';
      $('cep').autocomplete = a ? 'new-password' : 'current-password';
      $('cea').hidden = !a;
      $('cerc').hidden = a;
      $('cee').textContent = '';
    };
    on('cecm', () => modo(!alta));
    $('cef').addEventListener('submit', (e) => {
      e.preventDefault();
      const c = $('cec').value.trim(),
        p = $('cep').value;
      $('cee').textContent = !c ? 'Escribe tu correo.' : !p ? 'Escribe la contraseña.' : alta && p.length < 8 ? M['auth/weak-password'] : '';
      if ($('cee').textContent) return;
      espera($('ceo'), async () => {
        try {
          if (!alta) return await N.entra(c, p);
          await N.crea(c, p);
          await N.verifica();
        } catch (er) {
          $('cee').textContent = fallo(er);
        }
      });
    });
    on('cerc', () => {
      const c = $('cec').value.trim();
      if (!c) return ($('cee').textContent = 'Escribe tu correo arriba y vuelve a tocar aquí.');
      espera($('cerc'), async () => {
        try {
          await N.recuerda(c);
          $('cee').textContent = 'Si hay una cuenta con ese correo, te llegará un enlace para poner otra contraseña.';
        } catch (er) {
          // no se dice si el correo tiene cuenta o no
          $('cee').textContent =
            er?.code === 'auth/user-not-found'
              ? 'Si hay una cuenta con ese correo, te llegará un enlace para poner otra contraseña.'
              : fallo(er);
        }
      });
    });

    // ---------- Verificar el correo ----------
    on('cvy', () =>
      espera($('cvy'), async () => {
        try {
          const u = await N.recarga();
          if (u.emailVerified) return estado(u);
          $('cvm').textContent = 'Aún no consta. Abre el enlace del correo y vuelve a tocar aquí.';
        } catch (er) {
          $('cvm').textContent = fallo(er);
        }
      }),
    );
    on('cvr', () =>
      espera($('cvr'), async () => {
        try {
          await N.verifica();
          $('cvm').textContent = 'Te lo hemos vuelto a mandar.';
        } catch (er) {
          $('cvm').textContent = fallo(er);
        }
      }),
    );
    on('cvp', () => espera($('cvp'), async () => estado(await N.verificaPrueba())));
    $('cvpr').hidden = !FB_LOCAL;
    on('cvs', () => N.sale());

    // ---------- Perfil ----------
    const pintaFoto = () => ($('cpi').innerHTML = caraC($('cpn').value, foto === undefined ? P?.f : foto));
    const editaPerfil = () => {
      foto = undefined;
      $('cpn').value = P?.n || '';
      $('cpm').textContent = '';
      $('cpx').hidden = !P;
      $('cvo').hidden = !!P; // la primera vez, para volver a Inicio
      pintaFoto();
      pon('perfil');
    };
    $('cpn').addEventListener('input', () => {
      $('cpm').textContent = '';
      pintaFoto();
    });
    on('cpp', () => $('cpa').click());
    $('cpa').addEventListener('change', async () => {
      const f = $('cpa').files[0];
      $('cpa').value = '';
      if (!f) return;
      try {
        foto = await recorta(f, 28000); // las reglas admiten hasta 30.000
        pintaFoto();
      } catch {
        $('cpm').textContent = 'No se ha podido abrir esa foto.';
      }
    });
    on('cpq', () => {
      foto = null;
      pintaFoto();
    });
    on('cpx', () => pon('dentro'));
    $('cpf').addEventListener('submit', (e) => {
      e.preventDefault();
      const n = N.limpia($('cpn').value);
      if (!n) return ($('cpm').textContent = 'Escribe tu nombre.');
      if (!N.valeUsuario(n))
        return ($('cpm').textContent = "Solo letras, números, espacios y . ' -, empezando por letra o número.");
      espera($('cpf').querySelector('.main'), async () => {
        try {
          await N.guardaPerfil(n, foto);
          P = { ...P, uid: yo(), n, f: foto === undefined ? P?.f : foto || undefined };
          guarda();
          abre(); // a Perfil, con su pestaña marcada
        } catch (er) {
          $('cpm').textContent = fallo(er);
        }
      });
    });

    // ---------- Las pestañas: Perfil (dentro), Grupos, Amigos y Cuenta ----------
    // la foto de un grupo, si ya está en el móvil con su versión de ahora
    const caraG = (g) => (g.fv && CARAS['g:' + g.id]?.v === g.fv ? CARAS['g:' + g.id].f : null);
    // en las pestañas, cuántos avisos hay: invitaciones y quién quiere entrar en tus grupos; peticiones de amistad
    const marcas = () => {
      const ng = (P?.av || []).filter((a) => a.g).length + (P?.g || []).reduce((t, g) => t + (g.s || 0), 0),
        na = (P?.av || []).filter((a) => a.a).length;
      $('cngb').textContent = ng;
      $('cngb').hidden = !ng;
      $('cnab').textContent = na;
      $('cnab').hidden = !na;
    };
    const pinta = () => {
      $('cyf').innerHTML = caraC(P.n, P.f);
      $('cyn').textContent = P.n;
      $('ccc').textContent = N.yo().email;
      $('cym').textContent = '';
      pintaStats();
      marcas();
      pon('dentro');
    };

    // ---------- Estadísticas e historial de todos sus grupos, con la copia de cada grupo en el móvil ----------
    // Las de la v1.2 (js/stats.js). En cada grupo su jugador lleva el nombre de su perfil: se le busca por ese nombre.
    // Las fotos, por nombre, como en la app: las de su gente (mus-caras) y las de sus grupos.
    const misPartidas = () => {
      const l = [];
      F = P.f ? { [P.n]: P.f } : {};
      for (const g of P.g || []) {
        const gd = lee('mus-gdoc:' + g.id),
          pid = gd?.m?.[P.uid];
        if (!pid || !esObj(gd.j)) continue;
        for (const [u, p] of Object.entries(gd.m)) if (gd.j[p] && CARAS[u]?.f && u !== P.uid) F[gd.j[p].n] = CARAS[u].f;
        if (CARAS['g:' + g.id]?.f) F[gd.n] = CARAS['g:' + g.id].f;
        for (const x of Object.values(hDe(saneaN(lee('mus-nube:' + g.id)), { ...gd.j, [pid]: { n: P.n } })))
          if (x.p.some((q) => q.includes(P.n))) l.push({ ...x, gn: gd.n || g.n });
      }
      return l.sort((a, b) => a.t - b.t);
    };
    // sus totales, los que ven sus amigos (en usuarios/{uid}, campo e)
    const totales = (d, l) => {
      const lu = {};
      for (const x of l) if (x.lu?.n) lu[x.lu.n] = (lu[x.lu.n] || 0) + 1;
      const t = { pj: d.pj, g: d.g, jg: d.jg, od: d.od, tg: d.tg, tj: d.tj.size, ra: d.ra, mejor: d.mejor };
      return { ...t, lo: logrosDe(d).map(Number), lu: Object.entries(lu).sort((a, b) => b[1] - a[1]).slice(0, 3) };
    };
    // los de un amigo llegan de Firebase: se revisan como todo lo leído
    const saneaE = (t) => {
      try {
        const e = JSON.parse(t),
          n = (v) => Math.max(0, Math.round(+v) || 0),
          dos = (a) => [n(a?.[0]), n(a?.[1])];
        return {
          ...{ pj: n(e.pj), g: n(e.g), jg: dos(e.jg), od: dos(e.od), tg: n(e.tg), tj: n(e.tj) },
          ...{ ra: Math.round(+e.ra) || 0, mejor: n(e.mejor), lo: LOGROS.map((_, k) => !!e.lo?.[k]) },
          lu: (Array.isArray(e.lu) ? e.lu : [])
            .filter((x) => Array.isArray(x) && texto(x[0]))
            .slice(0, 3)
            .map(([c, v]) => [c.slice(0, 40), n(v)]),
        };
      } catch (er) {
        return null;
      }
    };
    // los logros que no tenía la última vez que miró su perfil en este móvil (la primera vez, ninguno); se mira una
    // vez al abrir, para que «¡Nuevo!» no se vaya al volver a pintar
    let NUEVOS;
    const nuevos = (lo) => {
      if (!NUEVOS) {
        const ya = lee('mus-logros');
        mete('mus-logros', lo.map(Boolean));
        NUEVOS = Array.isArray(ya) ? lo.map((x, k) => !!x && !ya[k]) : [];
      }
      return NUEVOS;
    };
    // los seis aros, los logros y dónde juega más
    const numerosH = (e, tu) =>
      seis({ ...e, tj: { size: e.tj } }) +
      '<h3>Logros</h3>' +
      logros(e.lo.map(Boolean), tu ? nuevos(e.lo) : []) +
      (e.lu.length
        ? `<h3>Dónde ${tu ? 'juegas' : 'juega'} más</h3>` + cajas(e.lu.map(([c, v]) => [v, esc(c)]))
        : '');
    // barras de ganadas y perdidas, en una tarjeta clara
    const tabla = (o) => '<div class="cba">' + LEY + barras(o) + '</div>';
    const pintaStats = () => {
      const l = misPartidas();
      if (!l.length)
        return ($('cest').innerHTML =
          '<p>Cuando juguéis partidas en tus grupos, aquí verás tus estadísticas, tus logros y tu historial, de todos tus grupos juntos.</p>');
      const d = numeros(P.n, l),
        e = totales(d, l),
        gr = {};
      for (const x of l) {
        const z = (gr[x.gn] = gr[x.gn] || [0, 0]);
        z[0] += +(x.w === x.p.findIndex((q) => q.includes(P.n)));
        z[1]++;
      }
      $('cest').innerHTML =
        numerosH(e, true) +
        (Object.keys(gr).length > 1 ? '<h3>Por grupo</h3>' + tabla(gr) : '') +
        '<h3>Con quién juegas</h3>' +
        tabla(d.co) +
        '<h3>Contra quién juegas</h3>' +
        tabla(d.ri) +
        '<h3>Últimas partidas</h3>' +
        l
          .slice(-10)
          .reverse()
          .map((x) => `<p class="cxg">${esc(x.gn)}${x.tor ? ` · ${esc(x.tn || 'Torneo')}, <span class="uv">${fecha(x.t)}</span>` : ''}</p>` + una(x))
          .join('');
      // a sus amigos, si han cambiado y si tiene la copia de todos sus grupos (si no, subiría menos de lo que hay)
      const t = JSON.stringify(e),
        antes = P.e;
      if (t === antes || !(P.g || []).every((g) => lee('mus-gdoc:' + g.id))) return;
      P.e = t; // ya, para no mandarlo dos veces; si falla, se vuelve a probar la próxima vez
      guarda();
      N.guardaTotales(t).catch(() => {
        P.e = antes;
        guarda();
      });
    };
    // las partidas de sus grupos, al día para Perfil: 1 lectura por grupo y los días cambiados. Para no gastar cupo,
    // solo los grupos que no se han mirado en las últimas 3 horas (aquí o al abrirlos), salvo al tocar actualizar.
    // Lo pendiente de subir no se toca: se vuelve a leer justo antes de guardar.
    const alDia = async (todo) => {
      for (const x of P?.g || []) {
        const k = 'mus-nube:' + x.id,
          nu = saneaN(lee(k));
        if (!todo && lee('mus-gdoc:' + x.id) && Date.now() - nu.l < 108e5) continue;
        const gr = await N.grupo(x.id).catch(() => null);
        if (!gr?.m?.[P.uid]) continue;
        mete('mus-gdoc:' + x.id, { n: gr.n, a: gr.a, j: gr.j, m: gr.m, ...(gr.b && { b: gr.b }) });
        const ok = await N.bajaDias(x.id, nu, gr).then(
          () => true,
          () => false,
        );
        if (ok) mete(k, { ...lee(k), d: nu.d, v: nu.v, t: nu.t, l: Date.now() });
      }
    };
    // Tus grupos: las invitaciones, tus solicitudes y la lista
    const pintaGrupos = () => {
      $('cav').innerHTML =
        (P.av || [])
          .filter((a) => a.g)
          .map((a) =>
            it(
              caraC(a.n),
              a.n,
              a.p ? `Te invita a entrar como ${esc(a.pn || '')}.` : 'Te invita a entrar como jugador nuevo.',
              bt('entra', a.id, 'Entrar', 'main') + bt('noav', a.id, 'No, gracias'),
            ),
          )
          .join('') +
        (P.s || [])
          .map((s) =>
            s.r
              ? it(
                  caraC(s.n),
                  s.n,
                  `El admin dice que no eres ${esc(s.pn || '')}. Elige otra vez.`,
                  `<button data-v="grupo" data-x="${esc(s.id)}">Elegir otra vez</button>` + bt('anula', s.id, 'Anular'),
                )
              : it(
                  caraC(s.n),
                  s.n,
                  `Has pedido entrar${s.p ? ' como ' + esc(s.pn || '') : ''}. Falta que te acepte el admin.`,
                  bt('anula', s.id, 'Anular la solicitud'),
                ),
          )
          .join('');
      $('cgl').innerHTML = (P.g || [])
        .map(
          (g) =>
            `<button class="it" data-v="grupo" data-x="${esc(g.id)}"><div class="rt" aria-hidden="true">${caraC(g.n, caraG(g))}</div>` +
            `<span><b>${esc(g.n)}</b><small>${g.a ? 'Lo llevas tú' : 'Ver el grupo'}${g.nj != null ? ` · ${g.nj}/${TOPE_J} jugadores` : ''}${g.s ? ` · ${g.s} ${g.s > 1 ? 'quieren' : 'quiere'} entrar` : ''}</small></span></button>`,
        )
        .join('');
      $('cgv').hidden = !!P.g?.length;
      marcas();
    };
    on('cye', editaPerfil);
    // vuelve a leer todo de Firebase: lo de la cuenta y la pantalla que se ve
    on('cga', () =>
      espera($('cga'), async () => {
        await refresca(true);
        await abre();
      }),
    );
    // en el móvil, en vez del botón, deslizar hacia abajo (Jorge, 30-12-2026)
    tirar(
      V,
      () => ['dentro', 'grupos', 'grupo', 'persona', 'amigos'].includes(V.dataset.s),
      () => refresca(true).then(abre).finally(() => say('')),
    );
    // salir: si quedan partidas sin subir en sus grupos, se perderían (otra cuenta podría usar este móvil)
    const sinSubir = () =>
      (P?.g || []).reduce((t, x) => {
        const nu = lee('mus-nube:' + x.id);
        return t + Object.keys({ ...nu?.c, ...nu?.tq, ...nu?.mq }).length; // las fichas y los torneos de este móvil
      }, 0);
    on('ccs', async () => {
      const n = sinSubir();
      if (
        n &&
        !(await elige(
          n === 1 ? 'Hay 1 partida sin subir' : `Hay ${n} partidas sin subir`,
          'Si sales ahora, se pierden. Para subirlas, abre tus grupos con conexión y espera a que no salga «por subir».',
          [{ k: 1, t: 'Salir igualmente', c: 'si' }],
        ))
      )
        return;
      N.sale();
    });
    on('ccb', () => {
      $('cbp').value = '';
      $('cbm').textContent = '';
      $('dcb').showModal();
    });
    on('cbx', () => $('dcb').close());
    $('cbf').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!$('cbp').value) return ($('cbm').textContent = 'Escribe tu contraseña.');
      espera($('cbo'), async () => {
        try {
          await N.borra($('cbp').value);
          $('dcb').close();
        } catch (er) {
          $('cbm').textContent = fallo(er);
        }
      });
    });

    // Lo leído de Firebase: perfil, grupos, solicitudes y avisos. Solo si hace más de 15 minutos, para gastar poco cupo
    const refresca = async (ya) => {
      if (!ya && Date.now() - (P?.t || 0) < 9e5) return;
      try {
        const me = yo(),
          [d, pv, avs] = await Promise.all([N.perfil(), N.privado(), N.avisos()]);
        if (!d) return editaPerfil();
        let gs = pv?.g || [],
          s = [];
        if (pv?.s?.length) {
          const r = await N.repasa(pv);
          gs = [...gs, ...r.entro];
          s = r.pend;
        }
        // de los grupos ya conocidos vale lo guardado; los nuevos se leen
        const g = [];
        for (const id of gs) {
          let x = P?.g?.find((y) => y.id === id);
          // también los guardados sin cuántos jugadores tiene (de antes de la v2.1): una lectura, una sola vez
          if (!x || x.nj == null) {
            const gr = await N.grupo(id);
            if (!gr?.m?.[me]) {
              await N.olvida(id);
              continue;
            }
            x = { ...x, id, n: gr.n, a: gr.a === me, nj: Object.keys(gr.j).length, fv: gr.fv };
          }
          // quien lleva un grupo ve cuántos quieren entrar
          if (x.a) x = { ...x, s: (await N.solicitudes(id).catch(() => [])).filter((y) => !y.r).length };
          g.push(x);
        }
        const av = [];
        for (const a of avs) {
          if (a.g) {
            const gr = await N.grupo(a.g).catch(() => null);
            if (!gr || gr.m[me] || gr.b) await N.quitaAviso(a.id).catch(() => {});
            else av.push({ id: a.id, g: a.g, p: a.p, n: gr.n, pn: gr.j[a.p]?.n });
          } else {
            const pf = await N.perfilDe(a.a).catch(() => null);
            if (pf) av.push({ id: a.id, a: a.a, n: pf.n, f: pf.f });
          }
        }
        P = { uid: me, n: d.n, f: d.f, g, s, av, t: Date.now(), ...(P?.e && { e: P.e }) };
        guarda();
        await alDia(ya);
        marcas();
        if (V.dataset.s === 'dentro') pinta();
        else if (V.dataset.s === 'grupos') pintaGrupos();
        else if (['carga', 'error'].includes(V.dataset.s)) abre();
      } catch (er) {
        if (!P?.n) pon('error');
        else if (ya) di(fallo(er));
      }
    };

    // ---------- Pantallas, con el botón Atrás del móvil ----------
    // Las pestañas (Grupos, Amigos y Perfil, que es sin pantalla; Inicio es un enlace) se cambian sin ir sumando en el
    // historial; lo que se abre desde ellas, sí. De cada pantalla, la pestaña que se marca abajo
    const VISTAS = {
      grupos: 'grupos',
      amigos: 'amigos',
      nuevo: 'grupos',
      busca: 'grupos',
      grupo: 'grupos',
      editag: 'grupos',
      persona: 'amigos',
      invita: 'grupos',
    };
    const PESTANA = (c) => !c || c === 'grupos' || c === 'amigos';
    const MSG = {
      dentro: 'cym',
      grupos: 'cgm',
      nuevo: 'cnm',
      busca: 'cbm2',
      grupo: 'cgpm',
      editag: 'cgfm',
      persona: 'cpam',
      invita: 'cpam',
      amigos: 'cfrm',
    };
    const di = (t) => ($(MSG[V.dataset.s] || 'cym').textContent = t);
    const ve = (v, x) => {
      history.pushState({ c: v, x }, '');
      abre();
    };
    const abre = async () => {
      const st = VISTAS[history.state?.c] ? history.state : null,
        t = st ? VISTAS[st.c] : 'dentro';
      $('cvo').hidden = PESTANA(st?.c);
      $('cnav').querySelectorAll('a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.t === t));
      if (!st) return pinta();
      pon(st.c);
      scrollTo(0, 0);
      di('');
      try {
        await ABRE[st.c](st.x);
      } catch (er) {
        di(fallo(er));
      }
    };
    on('cvo', () => ([...SIN, 'perfil'].includes(V.dataset.s) ? location.assign('?') : history.back()));
    $('cnav').addEventListener('click', (e) => {
      const a = e.target.closest('a[data-t]');
      if (!a) return;
      e.preventDefault();
      const st = a.dataset.t === 'dentro' ? null : { c: a.dataset.t };
      if (PESTANA(VISTAS[history.state?.c] && history.state.c)) history.replaceState(st, '');
      else history.pushState(st, '');
      abre();
    });
    addEventListener('popstate', () => {
      document.querySelectorAll('dialog[open]').forEach((d) => d.close());
      if (P?.n && N?.yo()?.emailVerified && !['fuera', 'verifica', 'perfil'].includes(V.dataset.s)) abre();
    });
    V.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v], [data-a]');
      if (!b || b.disabled) return;
      if (b.dataset.v) return ve(b.dataset.v, b.dataset.x);
      espera(b, async () => {
        di('');
        try {
          await ACC[b.dataset.a](b.dataset.x);
        } catch (er) {
          di(fallo(er));
        }
      });
    });

    // ---------- Un grupo: si eres de él, su gente y lo que hace quien lo lleva; si no, pedir entrar ----------
    let G, // el grupo abierto
      SOL = [], // sus solicitudes, si lo llevas
      VIS = {}, // cuándo se vio a cada uno
      MIA = null, // tu solicitud, si no eres del grupo
      BUSCADO = null, // el grupo recién buscado, para no leerlo dos veces
      GEST = false; // el admin está gestionando: se ven los botones de cada jugador
    const cambiaG = (id, c) => {
      P.g = (P.g || []).map((x) => (x.id === id ? { ...x, ...c } : x));
      guarda();
    };
    const caras = async (gr) => {
      const falta = Object.entries(gr.m).filter(([u, p]) => u !== yo() && gr.j[p]?.f && CARAS[u]?.v !== gr.j[p].f);
      if (!falta.length) return;
      await Promise.all(
        falta.map(async ([u]) => {
          const x = await N.perfilDe(u).catch(() => null);
          if (x) CARAS[u] = { v: x.fv, f: x.f };
        }),
      );
      mete('mus-caras', CARAS);
    };
    // la foto del grupo, solo si ha cambiado su versión
    const bajaFotoG = async (gr) => {
      if (!gr.fv || CARAS['g:' + gr.id]?.v === gr.fv) return;
      CARAS['g:' + gr.id] = { v: gr.fv, f: await N.fotoGrupo(gr.id).catch(() => null) };
      mete('mus-caras', CARAS);
    };
    const abreGrupo = async (id) => {
      const me = yo(),
        ya = P.g?.find((x) => x.id === id);
      $('cgpf').innerHTML = caraC(ya?.n || '?', ya && caraG(ya));
      $('cgph').textContent = ya?.n || '';
      $('cgpa').textContent = 'Cargando…';
      $('cgpe').hidden = true;
      $('cgpd').textContent = $('cgpi').textContent = '';
      ['cgps', 'cgpb', 'cgpj', 'cgpx'].forEach((x) => ($(x).innerHTML = ''));
      MIA = null;
      SOL = [];
      VIS = {};
      GEST = false;
      const gr =
        BUSCADO?.id === id
          ? BUSCADO
          : await N.grupo(id).catch((e) => {
              $('cgpa').textContent = ''; // que no se quede en «Cargando…» si falla
              throw e;
            });
      BUSCADO = null;
      if (history.state?.x !== id) return; // ya se ha ido a otro sitio
      const era = P.g?.some((x) => x.id === id);
      if (!gr || !gr.m[me]) {
        // le han sacado o el grupo ya no está
        if (era) {
          P.g = P.g.filter((x) => x.id !== id);
          guarda();
          await N.olvida(id).catch(() => {});
        }
        if (!gr) return ($('cgpa').textContent = 'Este grupo ya no existe');
        MIA = await N.miSolicitud(id);
        P.s = (P.s || []).filter((x) => x.id !== id);
        if (MIA) P.s.push({ id, n: gr.n, p: MIA.p, pn: gr.j[MIA.p]?.n, r: MIA.r });
        guarda();
      } else if (!gr.b) {
        [VIS, SOL] = await Promise.all([N.vistos(id), gr.a === me ? N.solicitudes(id) : []]);
        N.apuntaVisto(id).catch(() => {});
        if (!era) P.g = [...(P.g || []), { id }];
        P.s = (P.s || []).filter((x) => x.id !== id);
        cambiaG(id, { n: gr.n, a: gr.a === me, s: SOL.filter((y) => !y.r).length, fv: gr.fv });
      }
      G = gr;
      await bajaFotoG(gr);
      await pintaGrupo();
    };
    const otraVez = async () => {
      G = await N.grupo(G.id);
      cambiaG(G.id, { n: G.n, a: G.a === yo(), fv: G.fv });
      await pintaGrupo();
    };
    const pintaGrupo = async () => {
      const gr = G,
        me = yo(),
        mio = !!gr.m[me],
        manda = mio && gr.a === me && !gr.b,
        puede = !mio && !gr.b && (!MIA || MIA.r), // puede elegir quién es
        de = {};
      for (const [u, p] of Object.entries(gr.m)) de[p] = u;
      if (mio) await caras(gr);
      // el aviso de la pestaña, al día con las solicitudes que quedan
      if (manda) cambiaG(gr.id, { s: SOL.filter((y) => !y.r).length }), marcas();
      const nj = Object.keys(gr.j).length;
      if (mio) cambiaG(gr.id, { nj }); // para la lista de grupos
      $('cgpn').textContent = nj + '/' + TOPE_J;
      // arriba: foto, nombre, quién lo lleva, Editar (el admin) y la descripción
      $('cgpf').innerHTML = caraC(gr.n, caraG(gr));
      $('cgph').textContent = gr.n;
      $('cgpa').textContent = gr.b ? 'Parado por ahora' : manda ? 'Lo llevas tú' : `Lo lleva ${gr.j[gr.m[gr.a]]?.n || ''}`;
      $('cgpe').hidden = !manda;
      $('cgpg').hidden = !mio;
      $('cgpe').dataset.x = gr.id;
      $('cgpd').textContent = gr.d || '';
      $('cgpi').textContent =
        mio || gr.b
          ? ''
          : MIA
            ? MIA.r
              ? `El admin dice que no eres ${gr.j[MIA.p]?.n || ''}. Elige otro o pide entrar como nuevo.`
              : `Has pedido entrar${MIA.p ? ' como ' + (gr.j[MIA.p]?.n || '') : ' como jugador nuevo'}. Falta que te acepte el admin.`
            : 'Si ya juegas en este grupo, elige quién eres. Si no, pide entrar como nuevo.';
      // al lado de «Jugadores», el admin: Añadir y Gestionar
      $('cgpb').innerHTML = manda ? bt('anj', '', 'Añadir') + bt('gest', '', GEST ? 'Listo' : 'Gestionar', GEST ? 'main' : '') : '';
      // quien lleva el grupo: quién quiere entrar
      $('cgps').innerHTML =
        manda && SOL.length
          ? '<h3>Quieren entrar</h3><div class="lis">' +
            SOL.map((s) => {
              const pn = s.p && gr.j[s.p]?.n,
                cogido = s.p && de[s.p],
                vale = !s.r && (!s.p || (pn && !cogido)),
                t = !s.p
                  ? 'Como jugador nuevo.'
                  : !pn
                    ? 'Dice que es un jugador que ya no está.'
                    : s.r
                      ? `Le has dicho que no es ${esc(pn)}. Falta que elija otra vez.`
                      : cogido
                        ? `Dice que es ${esc(pn)}, que ya tiene cuenta.`
                        : `Dice que es ${esc(pn)}.`;
              return it(
                caraC(s.n),
                s.n,
                t,
                (vale ? bt('acepta', s.uid, 'Aceptar', 'main') : '') +
                  (s.p && !s.r ? bt('noese', s.uid, 'No es ese') : '') +
                  bt('rechaza', s.uid, 'No'),
                s.uid,
                true,
              );
            }).join('') +
            '</div>'
          : '';
      $('cgpj').innerHTML = Object.entries(gr.j)
        .sort((a, b) => a[1].n.localeCompare(b[1].n, 'es'))
        .map(([p, x]) => {
          const u = de[p],
            t = u && mio ? [u === me && 'Tú', u === gr.a && 'Admin', u !== me && visto(VIS[u])].filter(Boolean).join(' · ') : '';
          let acc = '';
          if (manda && GEST)
            acc = !u
              ? bt('renj', p, 'Cambiar el nombre') + bt('quitj', p, 'Quitar')
              : u !== me
                ? bt('mando', u, 'Hacer admin') + bt('saca', u, 'Sacar del grupo')
                : '';
          else if (puede && !u) acc = bt('soy', p, 'Soy este');
          return it(caraC(x.n, u && mio && (u === me ? P.f : x.f && CARAS[u]?.f)), x.n, t, acc, mio && u !== me && u, !!u);
        })
        .join('');
      // abajo del todo: salir, o pedir entrar
      $('cgpx').innerHTML = mio
          ? bt('salg', '', 'Salir del grupo')
          : puede
            ? bt('soy', '', 'No soy nadie, añádeme', 'main')
            : MIA && !gr.b
              ? bt('anula', gr.id, 'Anular la solicitud')
              : '';
    };
    // el nombre de un jugador sin cuenta, escrito en el diálogo
    const nombreJ = (r, sin) => {
      const n = r && r.v.trim().replace(/\s+/g, ' ').slice(0, 24);
      if (r && !n) di('Escribe un nombre.');
      else if (n && hayNombre(G, n, sin)) di('Ya hay un jugador con ese nombre en el grupo.');
      else return n;
    };
    const quien = (u) => G.j[G.m[u]]?.n || '';

    // ---------- Buscar a alguien: amistad, sus grupos (si sois amigos) e invitar ----------
    let PER, // la persona que se ve
      AMI, // la amistad con ella: null, o { ok, de }
      SUS, // sus grupos, si sois amigos: [{ id, n }]
      TOT, // sus estadísticas totales, si sois amigos
      INV, // el grupo al que se le invita, si se busca desde «Añadir» del grupo
      REL, // con quién ya hay amistad o petición (UIDs), de la última vez que se leyeron los amigos
      OKS, // sus amigos (UIDs)
      GAM; // los grupos de sus amigos (ids)
    const GSUG = new Map(); // los grupos sugeridos ya leídos, para no leerlos otra vez
    // lo que hace falta para las sugerencias, si aún no se ha leído (con grupos, también lo privado de cada amigo)
    const relaciones = async (grupos) => {
      if (!REL) {
        const l = await N.amigos();
        REL = new Set(l.map((a) => a.uid));
        OKS = l.filter((a) => a.ok).map((a) => a.uid);
      }
      if (grupos && !GAM)
        GAM = [...new Set((await Promise.all(OKS.map((u) => N.privadoDe(u).catch(() => null)))).flatMap((pv) => pv?.g || []))];
    };
    const pintaSug = (id, l) => ($(id).innerHTML = l.length ? '<h3>Sugerencias</h3><div class="lis">' + l.join('') + '</div>' : '');
    // Sugerencias para buscar a alguien: la gente con cuenta de tus grupos, con lo guardado en el móvil (sin leer nada).
    // Para invitar, quien no está ya en ese grupo; si no, con quien aún no hay amistad ni petición
    const sugierePersonas = async () => {
      const fuera = new Set([yo()]);
      if (INV) Object.keys(G.m).forEach((u) => fuera.add(u));
      else {
        await relaciones();
        REL.forEach((u) => fuera.add(u));
      }
      const l = new Map();
      for (const g of P.g || []) {
        const d = lee('mus-gdoc:' + g.id);
        for (const [u, p] of Object.entries(d?.m || {})) if (!fuera.has(u) && d.j?.[p]?.n) l.set(u, d.j[p].n);
      }
      pintaSug(
        'cpsu',
        [...l]
          .sort((a, b) => a[1].localeCompare(b[1], 'es'))
          .slice(0, 12)
          .map(
            ([u, n]) =>
              `<button class="it" data-a="sugp" data-x="${esc(u)}"><div class="rt" aria-hidden="true">${caraC(n, CARAS[u]?.f)}</div><span><b>${conVF(n)}</b></span></button>`,
          ),
      );
    };
    // Sugerencias para buscar un grupo: los de tus amigos en los que no estás (una lectura por grupo, la primera vez)
    const sugiereGrupos = async () => {
      await relaciones(true);
      const mios = new Set([...(P.g || []), ...(P.s || [])].map((g) => g.id)),
        ids = GAM.filter((id) => !mios.has(id)).slice(0, 8);
      await Promise.all(ids.filter((id) => !GSUG.has(id)).map(async (id) => GSUG.set(id, await N.grupo(id).catch(() => null))));
      pintaSug(
        'cbsu',
        ids
          .map((id) => GSUG.get(id))
          .filter((g) => g && !g.b && !g.m?.[yo()])
          .map(
            (g) =>
              `<button class="it" data-v="grupo" data-x="${esc(g.id)}"><div class="rt" aria-hidden="true">${caraC(g.n)}</div><span><b>${esc(g.n)}</b><small>${Object.keys(g.j).length}/${TOPE_J} jugadores</small></span></button>`,
          ),
      );
    };
    // al tocar un grupo sugerido, ya está leído: no se lee otra vez al abrirlo
    $('cbsu').addEventListener(
      'click',
      (e) => {
        const g = GSUG.get(e.target.closest('[data-x]')?.dataset.x);
        if (g) BUSCADO = g;
      },
      true,
    );
    const buscaEn = (h, t) => {
      $('cqh').textContent = h;
      $('cqt').textContent = t + ' Da igual con mayúsculas o sin acentos.';
      $('cpan').value = '';
      $('cpar').innerHTML = $('cpas').textContent = $('cpsu').innerHTML = '';
    };
    const abreInvita = async (g) => {
      INV = g;
      $('cqb').hidden = false;
      const gr = await N.grupo(g); // al día: quién está ya
      if (!gr) return di('Este grupo ya no existe.');
      G = gr;
      buscaEn('Invitar a ' + G.n, 'Escribe su nombre entero para invitarle al grupo.');
      sugierePersonas().catch(() => {});
    };
    const abrePersona = async (u) => {
      INV = null;
      $('cqb').hidden = !!u;
      buscaEn('Buscar a alguien', 'Escribe su nombre entero para pedirle amistad o invitarle a tus grupos.');
      if (u) {
        const p = await N.perfilDe(u);
        if (!p) return di('Esta persona ya no tiene cuenta.');
        await muestra({ uid: u, ...p });
      } else sugierePersonas().catch(() => {});
    };
    const muestra = async (p) => {
      PER = p;
      if (INV) return pintaPersona(); // para invitarle, solo eso: ni amistad ni sus grupos
      AMI = await N.amistad(p.uid);
      SUS = TOT = null;
      if (AMI?.ok) {
        const pv = await N.privadoDe(p.uid);
        SUS = (await Promise.all((pv?.g || []).map((g) => N.grupo(g).catch(() => null)))).filter((g) => g?.m?.[p.uid]);
        TOT = pv?.e ? saneaE(pv.e) : null;
      }
      pintaPersona();
    };
    const pintaPersona = () => {
      const cab = (t, mas = '') =>
        `<div class="cyp"><div class="rt" aria-hidden="true">${caraC(PER.n, PER.f)}</div><div><b>${conVF(PER.n)}</b><small>${t}</small></div>${mas}</div>`;
      if (INV) {
        // para invitar: su cara, su nombre y, en la misma línea, «Invitar»
        const ya = !!G.m[PER.uid];
        $('cpar').innerHTML = cab(ya ? 'Ya está en el grupo.' : '', ya ? '' : bt('invg', INV, 'Invitar', 'main'));
        return;
      }
      const u = PER.uid,
        a = AMI,
        t = !a ? '' : a.ok ? 'Sois amigos.' : a.de === u ? 'Te ha pedido amistad.' : 'Le has pedido amistad.',
        acc = !a
          ? bt('pam', u, 'Pedir amistad', 'main')
          : a.ok
            ? bt('qam', u, 'Quitar la amistad')
            : a.de === u
              ? bt('siam', u, 'Aceptar', 'main') + bt('qam', u, 'No')
              : bt('qam', u, 'Anular la petición'),
        dentro = new Set((SUS || []).map((g) => g.id)),
        mios = (P.g || []).filter((g) => g.a && !dentro.has(g.id));
      $('cpar').innerHTML =
        cab(t) +
        `<div class="row">${acc}</div>` +
        (SUS
          ? '<h3>Sus grupos</h3>' +
            (SUS.length
              ? `<div class="lis">${SUS.map((g) => it(caraC(g.n), g.n, g.a === u ? 'Admin' : '')).join('')}</div>`
              : '<p>Aún no está en ningún grupo.</p>')
          : '') +
        (mios.length
          ? '<h3>Invitar a tus grupos</h3><div class="row">' + mios.map((g) => bt('invg', g.id, 'Invitar a ' + g.n)).join('') + '</div>'
          : '') +
        // de un amigo, sus estadísticas totales de todos sus grupos (sin su historial)
        (a?.ok
          ? '<h3>Sus estadísticas</h3>' + (TOT?.pj ? numerosH(TOT) : '<p>Aún no ha jugado partidas en sus grupos.</p>')
          : '');
    };

    // ---------- Tus amigos: primero quién te pide amistad, luego tus amigos y a quién se la has pedido ----------
    const abreAmigos = async () => {
      $('cfrl').innerHTML = '<p>Cargando…</p>';
      $('cfrv').hidden = true;
      const me = yo(),
        l = await N.amigos(),
        ps = await Promise.all(l.map((a) => N.perfilDe(a.uid).catch(() => null))),
        fil = l
          .map((a, i) => ({ ...a, p: ps[i] }))
          .filter((a) => a.p)
          .sort((a, b) => a.p.n.localeCompare(b.p.n, 'es')),
        piden = fil.filter((a) => !a.ok && a.de !== me),
        orden = [...piden, ...fil.filter((a) => a.ok), ...fil.filter((a) => !a.ok && a.de === me)];
      $('cfrl').innerHTML = orden
        .map((a) =>
          it(
            caraC(a.p.n, a.p.f),
            a.p.n,
            a.ok ? '' : a.de === me ? 'Le has pedido amistad.' : 'Quiere ser tu amigo.',
            a.ok || a.de === me ? '' : bt('siam', a.uid, 'Aceptar', 'main') + bt('noam', a.uid, 'No'),
            a.uid,
            true,
          ),
        )
        .join('');
      $('cfrv').hidden = !!fil.length;
      // la clasificación: partidas ganadas de sus amigos y de él, en todos sus grupos
      const ok = fil.filter((a) => a.ok),
        pvs = await Promise.all(ok.map((a) => N.privadoDe(a.uid).catch(() => null))),
        es = pvs.map((pv) => pv?.e && saneaE(pv.e)),
        cl = {},
        mi = P.e && saneaE(P.e);
      F = P.f ? { [P.n]: P.f } : {};
      ok.forEach((a, i) => {
        if (es[i]?.pj) cl[a.p.n] = [es[i].g, es[i].pj];
        if (a.p.f) F[a.p.n] = a.p.f;
      });
      if (mi?.pj) cl[P.n] = [mi.g, mi.pj];
      // para las sugerencias al buscar: con quién ya hay relación y los grupos de sus amigos
      REL = new Set(l.map((a) => a.uid));
      OKS = ok.map((a) => a.uid);
      GAM = [...new Set(pvs.flatMap((pv) => pv?.g || []))];
      $('cfrc').innerHTML =
        Object.keys(cl).length > 1
          ? '<h3>Clasificación</h3><p>Partidas ganadas en todos sus grupos.</p>' + tabla(cl)
          : '';
      // la marca de la pestaña, al día con lo que se acaba de leer
      P.av = [...(P.av || []).filter((x) => x.g), ...piden.map((a) => ({ id: 'a' + a.uid, a: a.uid, n: a.p.n }))];
      guarda();
      marcas();
    };

    // ---------- Editar el grupo (el admin): foto, nombre y descripción ----------
    let fotoE; // undefined sin tocar, null quitada, o la nueva
    const pintaFotoE = () => ($('cgfi').innerHTML = caraC($('cgfn').value, fotoE === undefined ? caraG(G) : fotoE));
    const abreEdita = async (id) => {
      if (G?.id !== id) {
        G = await N.grupo(id);
        if (!G) return di('Este grupo ya no existe.');
        await bajaFotoG(G);
      }
      fotoE = undefined;
      $('cgfn').value = G.n;
      $('cgfd').value = G.d || '';
      pintaFotoE();
    };
    $('cgfn').addEventListener('input', pintaFotoE);
    on('cgfp', () => $('cgfa').click());
    $('cgfa').addEventListener('change', async () => {
      const f = $('cgfa').files[0];
      $('cgfa').value = '';
      if (!f) return;
      try {
        fotoE = await recorta(f, 28000); // las reglas admiten hasta 30.000
        pintaFotoE();
      } catch {
        di('No se ha podido abrir esa foto.');
      }
    });
    on('cgfq', () => {
      fotoE = null;
      pintaFotoE();
    });
    on('cgfx', () => history.back());
    $('cgf').addEventListener('submit', (e) => {
      e.preventDefault();
      const n = N.limpia($('cgfn').value).toLocaleUpperCase('es'),
        t = $('cgfd').value.trim().slice(0, 200);
      if (!n) return di('Escribe el nombre del grupo.');
      if (!N.valeGrupo(n)) return di(NOMG);
      espera($('cgf').querySelector('.main'), async () => {
        try {
          const fv = await N.guardaGrupo(G, n, t, fotoE);
          if (fv) {
            CARAS['g:' + G.id] = { v: fv, f: fotoE || null };
            mete('mus-caras', CARAS);
          }
          cambiaG(G.id, { n, ...(fv && { fv }) });
          history.back(); // al grupo, que se vuelve a leer
        } catch (er) {
          di(er?.code === 'nombre-cogido' ? 'Ya hay un grupo con ese nombre.' : fallo(er));
        }
      });
    });

    on('cgpg', () => location.assign('?g=' + G.id));
    const ABRE = {
      grupos: pintaGrupos,
      nuevo: () => ($('cnn').value = ''),
      busca: () => {
        $('cbn').value = $('cbsu').innerHTML = '';
        sugiereGrupos().catch(() => {});
      },
      grupo: abreGrupo,
      editag: abreEdita,
      persona: abrePersona,
      invita: abreInvita,
      amigos: abreAmigos,
    };

    // ---------- Crear y buscar grupos ----------
    $('cnf').addEventListener('submit', (e) => {
      e.preventDefault();
      const n = N.limpia($('cnn').value).toLocaleUpperCase('es'); // los nombres de grupo, en mayúsculas
      if (!n) return di('Escribe el nombre del grupo.');
      if (!N.valeGrupo(n)) return di(NOMG);
      espera($('cnf').querySelector('.main'), async () => {
        try {
          const id = await N.creaGrupo(n);
          P.g = [...(P.g || []), { id, n, a: true }];
          guarda();
          history.replaceState({ c: 'grupo', x: id }, '');
          abre();
        } catch (er) {
          di(er?.code === 'nombre-cogido' ? 'Ya hay un grupo con ese nombre.' : fallo(er));
        }
      });
    });
    $('cbf2').addEventListener('submit', (e) => {
      e.preventDefault();
      const n = N.limpia($('cbn').value);
      if (!n) return di('Escribe el nombre del grupo.');
      espera($('cbf2').querySelector('.main'), async () => {
        try {
          const gr = await N.buscaGrupo(n);
          if (!gr) return di('No hay ningún grupo con ese nombre. Mira que esté bien escrito.');
          BUSCADO = gr;
          ve('grupo', gr.id);
        } catch (er) {
          di(fallo(er));
        }
      });
    });
    $('cpaf').addEventListener('submit', (e) => {
      e.preventDefault();
      const n = N.limpia($('cpan').value);
      if (!n) return di('Escribe su nombre.');
      $('cpar').innerHTML = $('cpas').textContent = $('cpsu').innerHTML = '';
      espera($('cpaf').querySelector('.main'), async () => {
        try {
          const p = await N.buscaPersona(n);
          if (!p) return di('No hay nadie con ese nombre. Mira que esté bien escrito.');
          if (p.uid === yo()) return di('Ese nombre es el tuyo.');
          await muestra(p);
        } catch (er) {
          di(fallo(er));
        }
      });
    });

    // ---------- Lo que hacen los botones de las listas ----------
    const sinAviso = (f) => {
      P.av = (P.av || []).filter((x) => !f(x));
      guarda();
      marcas();
    };
    const ACC = {
      // una sugerencia al buscar a alguien: como si se hubiera escrito su nombre
      sugp: async (u) => {
        const p = await N.perfilDe(u);
        if (!p) return di('Esta persona ya no tiene cuenta.');
        $('cpan').value = p.n;
        $('cpsu').innerHTML = '';
        await muestra({ uid: u, ...p });
      },
      // una invitación: entrar con el jugador que dijo quien lleva el grupo
      entra: async (id) => {
        const a = P.av?.find((x) => x.id === id);
        if (!a) return pintaGrupos();
        try {
          await N.entraInvitado(a);
        } catch (er) {
          if (er?.code !== 'permission-denied') throw er;
          await N.quitaAviso(id).catch(() => {});
          sinAviso((x) => x.id === id);
          pintaGrupos();
          return di('Esa invitación ya no vale. Busca el grupo y pide entrar.');
        }
        sinAviso((x) => x.id === id);
        P.g = [...(P.g || []), { id: a.g, n: a.n }];
        guarda();
        ve('grupo', a.g);
      },
      noav: async (id) => {
        await N.quitaAviso(id);
        sinAviso((x) => x.id === id);
        pintaGrupos();
      },
      // amistad: pedirla, aceptarla, y quitarla, anularla o decir que no
      pam: async (u) => {
        await N.pideAmistad(u);
        AMI = { ok: false, de: yo() };
        pintaPersona();
      },
      siam: async (u) => {
        await N.aceptaAmistad(u);
        sinAviso((x) => x.a === u);
        V.dataset.s === 'persona' ? await muestra(PER) : await abreAmigos();
      },
      noam: async (u) => {
        await N.quitaAmistad(u, { ok: false, de: u });
        sinAviso((x) => x.a === u);
        await abreAmigos();
      },
      qam: async (u) => {
        if (AMI?.ok && !(await elige(`¿Quitar la amistad con ${PER.n}?`, 'Dejaréis de ver los grupos del otro.', [{ k: 1, t: 'Quitar', c: 'si' }])))
          return;
        await N.quitaAmistad(u, AMI);
        sinAviso((x) => x.a === u);
        AMI = SUS = null;
        pintaPersona();
      },
      // pedir entrar: como el jugador p, o como nuevo ('')
      soy: async (p) => {
        if (!p && hayNombre(G, P.n))
          return di(`Ya hay un jugador que se llama ${P.n}. Si eres tú, toca «Soy este».`);
        await N.pide(G.id, p);
        MIA = { p };
        P.s = [...(P.s || []).filter((x) => x.id !== G.id), { id: G.id, n: G.n, p, pn: G.j[p]?.n }];
        guarda();
        pintaGrupo();
      },
      anula: async (g) => {
        await N.anula(g);
        P.s = (P.s || []).filter((x) => x.id !== g);
        guarda();
        if (V.dataset.s !== 'grupo') return pintaGrupos();
        MIA = null;
        pintaGrupo();
      },
      // quien lleva el grupo
      acepta: async (u) => {
        const s = SOL.find((x) => x.uid === u);
        if (!s.p && hayNombre(G, s.n))
          return di(`Ya hay un jugador que se llama ${s.n}. Si es él, dile que elija «Soy este»; si no, cambia antes el nombre de ese jugador.`);
        await N.acepta(G.id, s);
        SOL = SOL.filter((x) => x !== s);
        await otraVez();
      },
      noese: async (u) => {
        await N.noEsEse(G.id, u);
        SOL.find((x) => x.uid === u).r = 'no';
        pintaGrupo();
      },
      rechaza: async (u) => {
        await N.rechaza(G.id, u);
        SOL = SOL.filter((x) => x.uid !== u);
        pintaGrupo();
      },
      // añadir: con cuenta, se le busca y se le invita; sin cuenta, solo su nombre
      anj: async () => {
        const r = await elige('Añadir al grupo', '¿Tiene cuenta en la app?', [
          { k: 'si', t: 'Sí: buscarle e invitarle', c: 'main' },
          { k: 'no', t: 'No: añadir solo su nombre' },
        ]);
        if (r?.k === 'si') return ve('invita', G.id);
        if (!r) return;
        const n = nombreJ(
          await elige('Añadir jugador', 'Para quien aún no tiene cuenta. Cuando la cree, podrá pedir entrar como este jugador.', [{ k: 1, t: 'Añadir', c: 'main' }], ''),
        );
        if (!n) return;
        await N.anadeJugador(G.id, n);
        await otraVez();
      },
      gest: () => {
        GEST = !GEST;
        return pintaGrupo();
      },
      renj: async (p) => {
        const n = nombreJ(await elige('Cambiar el nombre', '', [{ k: 1, t: 'Guardar', c: 'main' }], G.j[p].n), p);
        if (!n || n === G.j[p].n) return;
        await N.renombraJugador(G.id, p, n);
        await otraVez();
      },
      quitj: async (p) => {
        if (!(await elige(`¿Quitar a ${G.j[p].n}?`, 'Sale de la lista de jugadores del grupo.', [{ k: 1, t: 'Quitar', c: 'si' }])))
          return;
        await N.quitaJugador(G.id, p);
        await otraVez();
      },
      saca: async (u) => {
        const n = quien(u);
        if (
          !(await elige(
            `¿Sacar a ${n} del grupo?`,
            'Su cuenta sale del grupo. Su jugador se queda, sin cuenta y con su historial, por si vuelve.',
            [{ k: 1, t: 'Sacar', c: 'si' }],
          ))
        )
          return;
        await N.echa(G.id, u);
        await otraVez();
      },
      mando: async (u) => {
        const n = quien(u);
        if (
          !(await elige(
            `¿Hacer admin a ${n}?`,
            'Llevará el grupo: aceptará a quien pida entrar, añadirá jugadores e invitará. Tú dejas de ser admin y sigues en el grupo.',
            [{ k: 1, t: 'Hacer admin', c: 'main' }],
          ))
        )
          return;
        await N.pasaMando(G.id, u);
        await otraVez();
      },
      salg: async () => {
        if (G.a === yo())
          return di(
            Object.keys(G.m).length > 1 ? 'Eres el admin: para salir, antes haz admin a otro.' : 'Eres el único del grupo: no puedes salir.',
          );
        if (
          !(await elige(
            `¿Salir de ${G.n}?`,
            'Tu jugador se queda en el grupo, con su historial. Para volver, tendrás que pedirlo otra vez.',
            [{ k: 1, t: 'Salir', c: 'si' }],
          ))
        )
          return;
        await N.sal(G.id);
        P.g = P.g.filter((x) => x.id !== G.id);
        guarda();
        // a la lista de sus grupos (no atrás: se puede haber llegado desde el grupo, que ya no puede abrir)
        history.replaceState({ c: 'grupos' }, '');
        abre();
      },
      // invitar a la persona que se ve a uno de tus grupos, diciendo si ya es uno de sus jugadores
      invg: async (g) => {
        const gr = await N.grupo(g);
        if (gr.m[PER.uid]) return di(`${PER.n} ya está en ${gr.n}.`);
        const unidos = Object.values(gr.m),
          libres = Object.entries(gr.j)
            .filter(([p]) => !unidos.includes(p))
            .sort((a, b) => a[1].n.localeCompare(b[1].n, 'es'));
        const r = await elige(
          `Invitar a ${PER.n} a ${gr.n}`,
          '¿Ya está en la lista de jugadores del grupo?',
          [...libres.map(([p, x]) => ({ k: p, t: 'Sí, es ' + x.n })), { k: '', t: 'No, es nuevo', c: 'main' }],
        );
        if (!r) return;
        if (!r.k && hayNombre(gr, PER.n))
          return di(`Ya hay un jugador que se llama ${PER.n}. Si es él, elige «Sí, es ${PER.n}»; si no, cambia antes el nombre de ese jugador.`);
        // si es nuevo, su jugador entra ya en el grupo, sin cuenta, y se le une al aceptar
        const p = r.k || (await N.anadeJugador(g, PER.n));
        await N.invita(PER.uid, g, p);
        if (INV) $('cpar').querySelector('.cyp > button')?.remove();
        $('cpas').textContent = r.k
          ? `Invitación mandada. Cuando ${PER.n} la acepte, entrará en ${gr.n}.`
          : `Ya está en la lista de ${gr.n}. Cuando acepte la invitación, se le unirá su cuenta.`;
      },
    };

    // ---------- Según cómo esté la cuenta ----------
    const estado = async (u) => {
      if (!u) {
        P = null;
        localStorage.removeItem('mus-cuenta');
        localStorage.removeItem('mus-caras');
        localStorage.removeItem('mus-logros');
        // las copias de sus grupos: si entra otra cuenta en este móvil, que no las vea ni suba nada en su nombre
        Object.keys(localStorage)
          .filter((k) => /^mus-(nube|gdoc|juega):/.test(k))
          .forEach((k) => localStorage.removeItem(k));
        history.replaceState(null, '');
        modo(false);
        return pon('fuera');
      }
      // una sesión que Firebase ya no renueva (la cuenta ya no está) se cierra; sin conexión se sigue con lo guardado
      u.getIdToken().catch((e) => e.code !== 'auth/network-request-failed' && N.sale());
      if (!u.emailVerified) {
        $('cvc').textContent = u.email;
        $('cvm').textContent = '';
        return pon('verifica');
      }
      if (P?.uid !== u.uid) P = null;
      // primero lo guardado; luego lo de Firebase, por si cambió
      if (P?.n) abre();
      else pon('carga');
      refresca(!P?.n);
      // lo que quedó sin subir en sus grupos (por ejemplo, si cerró la app sin conexión): no cuesta lecturas
      for (const x of P?.g || []) {
        const nu = lee('mus-nube:' + x.id);
        if (Object.keys({ ...nu?.c, ...nu?.tq, ...nu?.mq }).length)
          N.subeCola(x.id, nu, () => mete('mus-nube:' + x.id, nu)).catch(() => {});
      }
    };
    const arranca = () => {
      pon('carga');
      import(new URL('js/nube.js', document.baseURI).href)
        .then((m) => {
          N = m;
          N.alCambiar(estado);
        })
        .catch(() => pon('error'));
    };
    on('cerr', () => (N ? estado(N.yo()) : arranca()));
    arranca();
  })();

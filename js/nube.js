// Conexión con Firebase: las cuentas (Auth) y los datos (Firestore lite). Solo se carga en Jugar online y en un grupo.
// El SDK va copiado en js/firebase-13.5.1, con la versión fija: no se carga de otra web.
// Qué guarda cada documento y quién puede tocarlo: firebase/MODELO.md y firebase/firestore.rules.
import { initializeApp } from './firebase-13.5.1/firebase-app.js';
import {
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  connectAuthEmulator,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  reload,
  deleteUser,
  reauthenticateWithCredential,
  EmailAuthProvider,
  applyActionCode,
} from './firebase-13.5.1/firebase-auth.js';
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  collection,
  query,
  where,
  writeBatch,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  increment,
  Timestamp,
  FieldPath,
} from './firebase-13.5.1/firebase-firestore-lite.js';

// FB_CONFIG y FB_LOCAL vienen de js/state.js
const app = initializeApp(FB_CONFIG);
// sin ventanas emergentes ni redirecciones: solo correo y contraseña, y la sesión guardada en el móvil
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
const db = getFirestore(app);
if (FB_LOCAL) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  // los ajustes generales, que en el proyecto real pone Jorge; si ya están, no los toca
  fetch(
    `http://127.0.0.1:8080/v1/projects/${FB_CONFIG.projectId}/databases/(default)/documents/config/general?currentDocument.exists=false`,
    {
      method: 'PATCH',
      headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: { crear: { booleanValue: true }, n: { integerValue: '0' }, k: { stringValue: '' } } }),
    },
  ).catch(() => {});
}
auth.languageCode = 'es';

const d = (...r) => doc(db, ...r);
const mio = () => auth.currentUser.uid;
const datos = async (...r) => {
  const s = await getDoc(d(...r));
  return s.exists() ? s.data() : null;
};
const fallo = (code) => Object.assign(new Error(code), { code });
// letras y números al azar, para los ID de grupo (20) y de jugador
const azar = (n) =>
  [...crypto.getRandomValues(new Uint8Array(n))]
    .map((x) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[x % 62])
    .join('');
const idJugador = () => 'j' + azar(9);

// ---------- Nombres únicos: los mismos que admiten las reglas ----------
const L = 'A-Za-z0-9ÁÀÂÄÃÉÈÊËÍÌÎÏÓÒÔÖÕÚÙÛÜÑÇáàâäãéèêëíìîïóòôöõúùûüñç';
const RU = new RegExp(`^[${L}]([${L}.' -]*[${L}.])?$`),
  RG = new RegExp(`^[${L}]([${L}.,'&()! -]*[${L}.)!])?$`);
export const limpia = (n) => n.trim().replace(/\s+/g, ' ');
export const valeUsuario = (n) => n.length <= 24 && RU.test(n);
export const valeGrupo = (n) => n.length <= 40 && RG.test(n);
// sin mayúsculas ni acentos, como clave() en las reglas: «Álvaro» y «alvaro» son el mismo nombre
export const clave = (n) =>
  n
    .toLowerCase()
    .replace(/[áàâäã]/g, 'a')
    .replace(/[éèêë]/g, 'e')
    .replace(/[íìîï]/g, 'i')
    .replace(/[óòôöõ]/g, 'o')
    .replace(/[úùûü]/g, 'u')
    .replace(/ñ/g, 'n')
    .replace(/ç/g, 'c');

// ---------- La cuenta ----------
export const yo = () => auth.currentUser;
export const alCambiar = (fn) => onAuthStateChanged(auth, fn);
export const crea = (correo, clave) => createUserWithEmailAndPassword(auth, correo, clave);
export const entra = (correo, clave) => signInWithEmailAndPassword(auth, correo, clave);
export const sale = () => signOut(auth);
export const recuerda = (correo) => sendPasswordResetEmail(auth, correo);
export const verifica = () => sendEmailVerification(auth.currentUser);
// tras abrir el enlace del correo: se vuelve a leer la cuenta y el permiso, para que las reglas lo sepan
export const recarga = async () => {
  await reload(auth.currentUser);
  if (auth.currentUser.emailVerified) await auth.currentUser.getIdToken(true);
  return auth.currentUser;
};
// Solo con el emulador: el correo no se manda de verdad, así que se coge el enlace del emulador
export const verificaPrueba = async () => {
  const r = await fetch('http://127.0.0.1:9099/emulator/v1/projects/' + FB_CONFIG.projectId + '/oobCodes'),
    c = (await r.json()).oobCodes
      .filter((o) => o.email === auth.currentUser.email && o.requestType === 'VERIFY_EMAIL')
      .pop();
  if (c) await applyActionCode(auth, c.oobCode);
  return recarga();
};

// ---------- Perfil: nombre (único) y foto, los mismos en todos sus grupos ----------
export const perfil = () => datos('perfiles', mio());
export const perfilDe = (u) => datos('perfiles', u);
// lo privado: g sus grupos, s las solicitudes pendientes, cr los grupos que lleva
export const privado = () => datos('usuarios', mio());
export const privadoDe = (u) => datos('usuarios', u); // solo de un amigo
// f: sin tocar la foto (undefined), quitarla (null) o una nueva. Aparta el nombre y lo cambia en sus grupos
export const guardaPerfil = async (n, f) => {
  const u = mio(),
    ya = await perfil(),
    k = clave(n),
    b = writeBatch(db);
  if (!ya || clave(ya.n) !== k) {
    const de = (await datos('nombres', k))?.u;
    if (de && de !== u) throw fallo('nombre-cogido');
    if (!de) b.set(d('nombres', k), { u });
    if (ya) b.delete(d('nombres', clave(ya.n)));
  }
  const fv = (ya?.fv || 0) + 1;
  if (!ya) {
    b.set(d('perfiles', u), { n, ...(f && { f, fv }) });
    if (!(await privado())) b.set(d('usuarios', u), { g: [], cr: 0 });
  } else b.update(d('perfiles', u), { n, ...(f !== undefined && (f ? { f, fv } : { f: deleteField(), fv })) });
  // en sus grupos: su nombre y la versión de la foto, para que los demás la vuelvan a bajar
  if (ya && (n !== ya.n || f !== undefined))
    for (const g of (await privado())?.g || []) {
      const gr = await datos('grupos', g),
        p = gr?.m?.[u];
      if (!p || gr.b) continue;
      // en el grupo no puede haber dos con el mismo nombre: el historial los guarda por nombre
      if (Object.entries(gr.j).some(([q, x]) => q !== p && clave(x.n) === k)) throw fallo('nombre-en-grupo');
      b.update(d('grupos', g), { ['j.' + p + '.n']: n, ...(f !== undefined && { ['j.' + p + '.f']: fv }), k: p });
    }
  await b.commit();
};
// buscar a alguien por su nombre exacto
export const buscaPersona = async (n) => {
  n = limpia(n);
  if (!valeUsuario(n)) return null;
  const x = await datos('nombres', clave(n)),
    p = x && (await perfilDe(x.u));
  return p && { uid: x.u, ...p };
};

// ---------- Grupos ----------
export const grupo = async (g) => {
  const x = await datos('grupos', g);
  return x && { id: g, ...x };
};
// buscar un grupo por su nombre exacto
export const buscaGrupo = async (n) => {
  n = limpia(n);
  if (!valeGrupo(n)) return null;
  const x = await datos('gnombres', clave(n));
  return x && grupo(x.g);
};
// el jugador de quien entra: con el nombre y la versión de la foto de su perfil
const jugadorDe = (p) => ({ n: p.n, ...(p.fv && { f: p.fv }) });
export const creaGrupo = async (n) => {
  const u = mio(),
    k = clave(n);
  if (await datos('gnombres', k)) throw fallo('nombre-cogido');
  const [c, pv, pf] = await Promise.all([datos('config', 'general'), privado(), perfil()]);
  if (!c?.crear) throw fallo('cerrado');
  if (c.n >= 20) throw fallo('lleno'); // el tope de las reglas
  const gid = azar(20),
    p = idJugador(),
    b = writeBatch(db);
  b.set(d('grupos', gid), {
    n,
    a: u,
    j: { [p]: jugadorDe(pf) },
    m: { [u]: p },
    k: p,
    u,
    v: serverTimestamp(),
    vt: serverTimestamp(),
  });
  b.set(d('gnombres', k), { g: gid });
  b.update(d('config', 'general'), { n: c.n + 1, k: gid });
  b.update(d('usuarios', u), { cr: pv.cr + 1, g: arrayUnion(gid) });
  b.set(d('grupos', gid, 'estado', 'vistos'), { m: { [u]: serverTimestamp() } });
  try {
    await b.commit();
  } catch (e) {
    throw pv.cr >= 2 ? fallo('tope') : e; // la cuenta de Jorge para jugar no tiene tope: lo dicen las reglas
  }
  return gid;
};

// Pedir entrar: p, el jugador que dice ser ('' si es nuevo)
export const pide = async (g, p) => {
  const u = mio(),
    b = writeBatch(db);
  b.set(d('grupos', g, 'solicitudes', u), { n: (await perfil()).n, p, t: serverTimestamp() });
  b.update(d('usuarios', u), { s: arrayUnion(g) });
  await b.commit();
};
export const anula = async (g) => {
  const u = mio(),
    b = writeBatch(db);
  b.delete(d('grupos', g, 'solicitudes', u));
  b.update(d('usuarios', u), { s: arrayRemove(g) });
  await b.commit();
};
// Cómo van sus solicitudes: las aceptadas pasan a sus grupos y las rechazadas se quitan
export const repasa = async (pv) => {
  const u = mio(),
    entro = [],
    fuera = [],
    pend = [];
  for (const g of pv.s || []) {
    const gr = await grupo(g);
    if (gr?.m?.[u]) entro.push(g);
    else {
      const s = gr && (await datos('grupos', g, 'solicitudes', u));
      if (s) pend.push({ id: g, n: gr.n, p: s.p, pn: gr.j[s.p]?.n, r: s.r });
      else fuera.push(g);
    }
  }
  if (entro.length || fuera.length)
    await updateDoc(d('usuarios', u), { s: arrayRemove(...entro, ...fuera), ...(entro.length && { g: arrayUnion(...entro) }) });
  return { entro, pend };
};
export const miSolicitud = (g) => datos('grupos', g, 'solicitudes', mio());
// quitar de sus grupos los que ya no son suyos (le han sacado o se ha borrado)
export const olvida = (g) => updateDoc(d('usuarios', mio()), { g: arrayRemove(g) });
// Lo que hace quien lleva el grupo
export const solicitudes = async (g) =>
  (await getDocs(collection(db, 'grupos', g, 'solicitudes'))).docs.map((x) => ({ uid: x.id, ...x.data() }));
export const acepta = async (g, s) => {
  const pf = await perfilDe(s.uid),
    p = s.p || idJugador(),
    b = writeBatch(db);
  b.update(d('grupos', g), { ['m.' + s.uid]: p, ['j.' + p]: jugadorDe(pf), k: p, u: s.uid });
  b.delete(d('grupos', g, 'solicitudes', s.uid));
  await b.commit();
};
export const noEsEse = (g, u) => updateDoc(d('grupos', g, 'solicitudes', u), { r: 'no' });
export const rechaza = (g, u) => deleteDoc(d('grupos', g, 'solicitudes', u));
export const anadeJugador = async (g, n) => {
  const p = idJugador();
  await updateDoc(d('grupos', g), { ['j.' + p]: { n }, k: p });
  return p;
};
export const renombraJugador = (g, p, n) => updateDoc(d('grupos', g), { ['j.' + p + '.n']: n, k: p });
export const quitaJugador = (g, p) => updateDoc(d('grupos', g), { ['j.' + p]: deleteField(), k: p });
export const echa = (g, u) => updateDoc(d('grupos', g), { ['m.' + u]: deleteField(), u });
// Cada cuenta lleva como mucho 2 grupos (salvo la de jugar de Jorge): a quien lo coge le cuenta uno más y a quien
// lo pasa, uno menos. Si el otro ya lleva 2, las reglas no dejan; su cuenta no se puede leer para mirarlo antes
export const pasaMando = async (g, u) => {
  const b = writeBatch(db);
  b.update(d('grupos', g), { a: u });
  b.update(d('usuarios', u), { cr: increment(1), k: g });
  b.update(d('usuarios', mio()), { cr: increment(-1), k: g });
  try {
    await b.commit();
  } catch (e) {
    throw e.code === 'permission-denied' ? fallo('ya-admin') : e;
  }
};
// Editar el grupo (gr, como se leyó): nombre (apartando el nuevo), descripción y foto (undefined sin tocar, null quitarla)
export const guardaGrupo = async (gr, n, txt, f) => {
  const g = gr.id,
    b = writeBatch(db),
    c = {};
  if (n !== gr.n) {
    const k = clave(n);
    if (clave(gr.n) !== k) {
      if (await datos('gnombres', k)) throw fallo('nombre-cogido');
      b.set(d('gnombres', k), { g });
      b.delete(d('gnombres', clave(gr.n)));
    }
    c.n = n;
  }
  if (txt !== (gr.d || '')) c.d = txt || deleteField();
  if (f !== undefined) {
    c.fv = (gr.fv || 0) + 1;
    f ? b.set(d('grupos', g, 'estado', 'foto'), { f }) : b.delete(d('grupos', g, 'estado', 'foto'));
  }
  if (Object.keys(c).length) b.update(d('grupos', g), c);
  await b.commit();
  return c.fv;
};
// la foto del grupo va aparte: se baja solo si cambia su versión (fv)
export const fotoGrupo = async (g) => (await datos('grupos', g, 'estado', 'foto'))?.f;
export const invita = (u, g, p) => setDoc(d('usuarios', u, 'avisos', 'g' + g), { g, p, t: serverTimestamp() });
// Salir del grupo; después se quita de «en línea» (las reglas lo dejan aunque ya no sea del grupo)
export const sal = async (g) => {
  const u = mio(),
    b = writeBatch(db);
  b.update(d('grupos', g), { ['m.' + u]: deleteField(), u });
  b.update(d('usuarios', u), { g: arrayRemove(g) });
  await b.commit();
  localStorage.removeItem('mus-visto:' + g); // si vuelve, se apunta otra vez al momento
  await updateDoc(d('grupos', g, 'estado', 'vistos'), { ['m.' + u]: deleteField() }).catch(() => {});
};

// ---------- «En línea»: como mucho una vez por hora, para no gastar cupo ----------
export const apuntaVisto = async (g) => {
  const k = 'mus-visto:' + g;
  if (Date.now() - (+localStorage.getItem(k) || 0) < 3600e3) return;
  await setDoc(d('grupos', g, 'estado', 'vistos'), { m: { [mio()]: serverTimestamp() } }, { merge: true });
  localStorage.setItem(k, Date.now());
};
export const vistos = async (g) => (await datos('grupos', g, 'estado', 'vistos'))?.m || {};
// Las partidas sueltas en juego en el grupo, para verlas sin el marcador: {uid: {i, d, t}}, una por cuenta, con su id
// y d (quién juega y cómo va) en texto. Como mucho 3 a la vez, lo cumplen las reglas (firebase/MODELO.md)
const rSu = (g) => d('grupos', g, 'estado', 'sueltas');
export const sueltas = async (g) =>
  Object.fromEntries(
    Object.entries((await datos('grupos', g, 'estado', 'sueltas'))?.m || {}).map(([k, x]) => [
      k,
      { i: x.i, d: x.d, t: x.t?.toMillis?.() || 0 },
    ]),
  );
// la de esta cuenta: si tenía otra, la quita
export const ponSuelta = (g, i, txt) =>
  setDoc(rSu(g), { m: { [mio()]: { i, d: txt, t: serverTimestamp() } }, k: mio() }, { merge: true });
export const quitaSuelta = (g, k) => updateDoc(rSu(g), { ['m.' + k]: deleteField(), k });

// ---------- Avisos: invitaciones a grupos y peticiones de amistad, con una sola lectura ----------
export const avisos = async () =>
  (await getDocs(collection(db, 'usuarios', mio(), 'avisos'))).docs.map((x) => ({ id: x.id, ...x.data() }));
export const quitaAviso = (id) => deleteDoc(d('usuarios', mio(), 'avisos', id));
// entrar con la invitación: como el jugador que dijo quien lleva el grupo, o como nuevo
export const entraInvitado = async (av) => {
  const u = mio(),
    p = av.p || idJugador(),
    b = writeBatch(db);
  b.update(d('grupos', av.g), { ['m.' + u]: p, ['j.' + p]: jugadorDe(await perfil()), k: p, u });
  b.delete(d('usuarios', u, 'avisos', av.id));
  b.update(d('usuarios', u), { g: arrayUnion(av.g) });
  await b.commit();
};

// ---------- Amigos: un documento por pareja, con los dos UID (el menor primero) ----------
const par = (a, b) => (a < b ? a + '_' + b : b + '_' + a);
export const amistad = (u) => datos('amigos', par(mio(), u));
export const amigos = async () =>
  (await getDocs(query(collection(db, 'amigos'), where('a', 'array-contains', mio())))).docs.map((x) => {
    const a = x.data();
    return { uid: a.a.find((v) => v !== mio()), ok: a.ok, de: a.de };
  });
export const pideAmistad = async (u) => {
  const m = mio(),
    b = writeBatch(db);
  b.set(d('amigos', par(m, u)), { a: [m, u].sort(), de: m, ok: false, t: serverTimestamp() });
  b.set(d('usuarios', u, 'avisos', 'a' + m), { a: m, t: serverTimestamp() });
  await b.commit();
};
export const aceptaAmistad = async (u) => {
  const b = writeBatch(db);
  b.update(d('amigos', par(mio(), u)), { ok: true, t: serverTimestamp() });
  b.delete(d('usuarios', mio(), 'avisos', 'a' + u));
  await b.commit();
};
// quitarla, anular la petición o decir que no; a es la amistad ({ok, de}), para quitar también el aviso
export const quitaAmistad = async (u, a) => {
  const m = mio(),
    b = writeBatch(db);
  b.delete(d('amigos', par(m, u)));
  if (a && !a.ok) b.delete(a.de === m ? d('usuarios', u, 'avisos', 'a' + m) : d('usuarios', m, 'avisos', 'a' + u));
  await b.commit();
};

// ---------- Borrar la cuenta ----------
// Pide la contraseña otra vez. Antes sale de sus grupos (si lleva uno con más gente, tiene que pasar el mando),
// quita amistades, avisos y solicitudes, y suelta su nombre
export const borra = async (contrasena) => {
  const u = auth.currentUser;
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, contrasena));
  const [pv, pf] = await Promise.all([privado(), perfil()]),
    grupos = [];
  for (const g of pv?.g || []) {
    const gr = await grupo(g);
    if (!gr?.m?.[u.uid]) continue;
    if (gr.a === u.uid && Object.keys(gr.m).length > 1) throw fallo('lleva-grupo');
    if (gr.a !== u.uid) grupos.push(g); // si solo queda él, el grupo se queda para que Jorge lo borre
  }
  for (const g of grupos) await updateDoc(d('grupos', g), { ['m.' + u.uid]: deleteField(), u: u.uid });
  for (const g of pv?.s || []) await deleteDoc(d('grupos', g, 'solicitudes', u.uid)).catch(() => {});
  for (const a of await amigos()) await quitaAmistad(a.uid, a);
  for (const a of await avisos()) await quitaAviso(a.id);
  const b = writeBatch(db);
  if (pf) {
    b.delete(d('nombres', clave(pf.n)));
    b.delete(d('perfiles', u.uid));
  }
  if (pv) b.delete(d('usuarios', u.uid));
  await b.commit();
  await deleteUser(u);
};

// ---------- Las partidas de un grupo: un documento por día, una ficha por partida ----------
// Sube una ficha (e: {a, d, x}) y marca el cambio en el grupo (v), en un solo envío. ya: si el día ya está en la
// nube (si no, se crea). Si no era así (otro lo ha creado a la vez, o no existe), se prueba de la otra forma: las
// reglas no dejan pisar un día que ya existe.
export const subeFicha = async (g, dia, k, e, ya) => {
  const r = d('grupos', g, 'dias', dia),
    envia = (crea) => {
      const b = writeBatch(db);
      if (crea) b.set(r, { p: { [k]: e }, k, t: serverTimestamp() });
      else b.update(r, { ['p.' + k]: e, k, t: serverTimestamp() });
      b.update(d('grupos', g), { v: serverTimestamp() });
      return b.commit();
    };
  try {
    await envia(!ya);
  } catch (er) {
    if (!['permission-denied', 'not-found'].includes(er.code)) throw er;
    await envia(ya);
  }
};
// los días que han cambiado desde t (en milisegundos), con su hora de cambio en milisegundos
export const diasDesde = async (g, t) =>
  (
    await getDocs(query(collection(db, 'grupos', g, 'dias'), where('t', '>=', Timestamp.fromMillis(t))))
  ).docs.map((x) => ({ id: x.id, p: x.data().p, t: x.data().t.toMillis() }));
export const guardaTotales = (e) => updateDoc(d('usuarios', mio()), { e });

// ---------- Los torneos de un grupo: un documento por torneo, con el cuadro en texto ----------
// Sube el cuadro (t: {d, fin, x}) y marca el cambio en el grupo (vt), en un solo envío. ya: si ya está en la nube.
// Si no, se crea (las reglas lo crean sin acabar ni borrar: eso va después, en otro envío).
export const subeTorneo = async (g, id, t, ya) => {
  const r = d('grupos', g, 'torneos', id),
    envia = (o) => {
      const b = writeBatch(db);
      if (o) b.set(r, o);
      else b.update(r, { d: t.d, fin: !!t.fin, ...(t.x && { x: true }), t: serverTimestamp() });
      b.update(d('grupos', g), { vt: serverTimestamp() });
      return b.commit();
    };
  if (!ya)
    try {
      await envia({ o: mio(), d: t.d, m: {}, t: serverTimestamp() });
      if (!t.fin && !t.x) return;
    } catch (er) {
      if (er.code !== 'permission-denied') throw er; // ya estaba: se cambia
    }
  await envia();
};
// los torneos que han cambiado desde t (en milisegundos)
export const torneosDesde = async (g, t) =>
  (
    await getDocs(query(collection(db, 'grupos', g, 'torneos'), where('t', '>=', Timestamp.fromMillis(t))))
  ).docs.map((x) => ({ id: x.id, ...x.data(), t: x.data().t.toMillis() }));
// Baja a nu (lo guardado en el móvil, mus-nube:<g>) los días cambiados desde la última vez, si el grupo (gr, ya
// leído) dice que hay algo nuevo. Devuelve true si ha bajado algo.
export const bajaDias = async (g, nu, gr) => {
  const v = gr.v?.toMillis?.() || 0;
  if (v <= nu.v) return false;
  for (const x of await diasDesde(g, nu.t)) {
    for (const [k, e] of Object.entries(x.p || {})) nu.d[k] = { ...e, dia: x.id };
    nu.t = Math.max(nu.t, x.t);
  }
  nu.v = v;
  return true;
};
// ---------- Torneos en varios móviles (paso 5): cada partida en m[k], {lk, f, d} ----------
// Apunta en la partida k del torneo t (e: {lk, f, d}, o null para soltarla del todo). Las reglas dicen quién puede:
// quien organiza y quien lleva el grupo, todo; los demás, solo coger una libre y apuntar en la suya hasta cerrarla.
export const ponPartida = (g, t, k, e) =>
  updateDoc(d('grupos', g, 'torneos', t), new FieldPath('m', k), e || deleteField(), 'k', k, 't', serverTimestamp());
// Coger una partida para llevarla en este móvil: solo si está libre (lo cumplen las reglas). Si se soltó a medias,
// se queda con cómo iba (d). Devuelve el torneo como queda.
export const cogePartida = async (g, t, k) => {
  const x = await datos('grupos', g, 'torneos', t),
    a = x?.m?.[k] || {};
  if (!x || x.fin || x.x || a.f || (a.lk && a.lk !== mio())) throw fallo('cogida');
  const e = { lk: mio(), ...(a.d && { d: a.d }) };
  try {
    await ponPartida(g, t, k, e);
  } catch (er) {
    throw er.code === 'permission-denied' ? fallo('cogida') : er; // otro la ha cogido a la vez
  }
  return { ...x, m: { ...x.m, [k]: e }, t: Date.now() };
};
// Mirar un torneo en directo mientras se ve su cuadro: cada cambio, una lectura. El SDK lite no escucha, así que para
// esto se carga el completo (también copiado en js/firebase-13.5.1), solo la primera vez que hace falta.
let vivo = null;
const conVivo = () =>
  (vivo ||= import('./firebase-13.5.1/firebase-firestore.js').then((F) => {
    const db2 = F.getFirestore(app);
    if (FB_LOCAL) F.connectFirestoreEmulator(db2, '127.0.0.1', 8080);
    return { F, db2 };
  }));
// Devuelve con qué dejar de escuchar. fn recibe el torneo con su hora de cambio (t) en milisegundos
export const escuchaTorneo = (g, t, fn) => {
  let deja = false,
    quita = () => {};
  conVivo()
    .then(({ F, db2 }) => {
      if (deja) return;
      quita = F.onSnapshot(
        F.doc(db2, 'grupos', g, 'torneos', t),
        (s) => s.exists() && fn({ ...s.data(), t: s.data().t?.toMillis?.() || Date.now() }),
        () => {}, // sin permiso (ha salido del grupo) o sin conexión: ya avisa lo demás
      );
    })
    .catch(() => {});
  return () => {
    deja = true;
    quita();
  };
};

// Sube lo pendiente de un grupo (nu: lo guardado en el móvil, mus-nube:<g>), guardando tras cada cosa: el cuadro
// del torneo de este móvil (nu.tq), las fichas (nu.c) y lo apuntado en las partidas de los torneos (nu.mq). Las
// fichas antes: así, cuando los demás ven una partida cerrada, su ficha ya está en la nube.
// Devuelve 'partida' o 'ficha' si las reglas no han dejado subir alguna (la partida la ha cogido o soltado otro;
// la ficha no la subió él ni es el admin, o el grupo está parado): esa se quita de la cola y se queda como en la
// nube. Sin conexión, falla y lo pendiente sigue ahí.
export const subeCola = async (g, nu, guarda) => {
  let no = '';
  nu.to = nu.to || {};
  for (const [id, c] of Object.entries(nu.tq || {})) {
    try {
      await subeTorneo(g, id, c, !!nu.to[id]);
      nu.to[id] = { ...nu.to[id], o: nu.to[id]?.o || mio(), d: c.d, fin: !!c.fin, ...(c.x && { x: true }), t: Date.now() };
    } catch (er) {
      if (er.code !== 'permission-denied') throw er;
      no = 'ficha';
    }
    if (nu.tq[id] === c) delete nu.tq[id];
    guarda();
  }
  for (const [id, c] of Object.entries(nu.c || {})) {
    const f = nu.d[id],
      e = c.e ? { a: f?.a || mio(), d: c.e } : { a: f.a, d: f.d, x: true };
    try {
      await subeFicha(g, c.dia, id, e, Object.values(nu.d).some((x) => x.dia === c.dia));
      nu.d[id] = { ...e, dia: c.dia };
    } catch (er) {
      if (er.code !== 'permission-denied') throw er;
      no = no || 'ficha';
    }
    if (nu.c[id] === c) delete nu.c[id];
    guarda();
  }
  for (const [id, q] of Object.entries(nu.mq || {})) {
    const x = nu.to[q.t];
    try {
      await ponPartida(g, q.t, q.k, q.e);
      if (x) {
        x.t = Date.now();
        x.m = { ...x.m };
        if (q.e) x.m[q.k] = q.e;
        else delete x.m[q.k];
      }
    } catch (er) {
      if (!['permission-denied', 'not-found'].includes(er.code)) throw er;
      no = 'partida'; // lo más importante: deja de llevarla
      const y = await datos('grupos', g, 'torneos', q.t).catch(() => null); // cómo está de verdad
      if (y && x) x.m = y.m || {};
    }
    if (nu.mq[id] === q) delete nu.mq[id];
    guarda();
  }
  return no;
};


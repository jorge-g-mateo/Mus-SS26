// Fotos de perfil.

// Fotos: recortadas y pequeñas, solo en este dispositivo
const KF = kL('mus-fotos');
let F = {};
const esFoto = (x) => typeof x === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x);
const cara = (n) => (esFoto(F[n]) ? `<img class="fc" src="${F[n]}" alt="">` : '');
F = Object.fromEntries(Object.entries(lee(KF) || {}).filter((z) => esFoto(z[1])));
const guardaF = () => mete(KF, F);
// max: tope de tamaño del texto de la foto; si se pasa, se baja la calidad
const recorta = async (f, max = Infinity) => {
  const u = URL.createObjectURL(f);
  try {
    const i = new Image();
    i.src = u;
    await i.decode();
    const l = Math.min(i.naturalWidth, i.naturalHeight),
      c = document.createElement('canvas');
    c.width = c.height = 192;
    c.getContext('2d').drawImage(
      i,
      (i.naturalWidth - l) / 2,
      (i.naturalHeight - l) / 2,
      l,
      l,
      0,
      0,
      192,
      192,
    );
    let d;
    for (const q of [0.8, 0.65, 0.5, 0.35]) if ((d = c.toDataURL('image/jpeg', q)).length <= max) break;
    return d;
  } finally {
    URL.revokeObjectURL(u);
  }
};

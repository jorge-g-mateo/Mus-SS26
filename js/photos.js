// Fotos de perfil.

// Fotos: recortadas y pequeñas, solo en este dispositivo
const KF = 'mus-fotos';
let F = {};
const esFoto = (x) => typeof x === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x);
const cara = (n) => (esFoto(F[n]) ? `<img class="fc" src="${F[n]}" alt="">` : '');
F = Object.fromEntries(Object.entries(lee(KF) || {}).filter((z) => esFoto(z[1])));
const guardaF = () => mete(KF, F);
const recorta = async (f) => {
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
    return c.toDataURL('image/jpeg', 0.8);
  } finally {
    URL.revokeObjectURL(u);
  }
};

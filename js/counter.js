// Contador de visitas (GoatCounter): gratis, anónimo y sin cookies. No envía nombres ni partidas.
// Para quitarlo, deja CODIGO vacío.
{
  const CODIGO = 'mus-ss26';
  const base = 'https://' + CODIGO + '.goatcounter.com/';
  const cuenta = (p, bien) => {
    const i = new Image();
    if (bien) i.onload = bien;
    i.src = base + 'count?p=' + encodeURIComponent(p) + '&rnd=' + Math.random().toString(36).slice(2);
  };
  // Último número conocido, para enseñarlo también sin internet
  const pinta = (id, n) => {
    if (n == null) return;
    if (id === 'ctu') {
      $(id).innerHTML = [...String(n).padStart(5, '0')].map((d) => '<i>' + d + '</i>').join('');
      $(id).setAttribute('aria-label', n + (n === 1 ? ' visita' : ' visitas'));
    } else {
      $(id).textContent = n === 1 ? '1 móvil la tiene instalada' : n + ' móviles la tienen instalada';
      $(id).hidden = !n;
    }
  };
  const lee1 = async (id, p) => {
    pinta(id, lee('mus-' + id));
    try {
      const r = await fetch(base + 'counter/' + encodeURIComponent(p) + '.json');
      if (!r.ok) return;
      const n = Number(String((await r.json()).count).replace(/\D/g, ''));
      if (Number.isSafeInteger(n)) {
        mete('mus-' + id, n);
        pinta(id, n);
      }
    } catch (e) {}
  };
  // Solo cuenta en la página publicada, no al probar en el ordenador
  if (CODIGO && location.hostname.endsWith('.github.io')) {
    const usa = () => {
      cuenta('/uso');
      const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
      if (app && !lee('mus-instalada')) cuenta('/instalada', () => mete('mus-instalada', 1));
      lee1('ctu', '/uso');
      lee1('cti', '/instalada');
    };
    if (navigator.onLine) usa();
    else {
      pinta('ctu', lee('mus-ctu'));
      pinta('cti', lee('mus-cti'));
      addEventListener('online', usa, { once: true });
    }
  }
}

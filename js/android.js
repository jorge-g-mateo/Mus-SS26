// Android: el botón Atrás del móvil vuelve a la pantalla anterior en vez de cerrar la app.
if (/Android/.test(navigator.userAgent)) {
  document.addEventListener('click', () => {
    if (history.state !== 'mus') history.pushState('mus', '');
  });
  addEventListener('popstate', () => {
    const d = [...document.querySelectorAll('dialog[open]')].pop();
    if (d) d.close();
    else if (!$('vmarcador').hidden) $('mv').click();
    else if (!$('vhistorial').hidden && $('vhistorial').dataset.s !== 'inicio') $('hvo').click();
    else if (!$('vtorneo').hidden && $('vtorneo').dataset.s !== 'inicio') $('tvo').click();
    else if ($('vtorneo').hidden) ver('torneo');
    else return;
    history.pushState('mus', '');
  });
}

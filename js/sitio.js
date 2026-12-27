// «Más», en la barra de todas las páginas: abre el índice del sitio. Si se suma una página, se agrega acá.
const GRUPOS = [
  ['El club', [
    ['historia.html', 'Historia, de 1907 a hoy'],
    ['temporadas.html', 'Temporadas, año por año'],
    ['rivales.html', 'Historial con cada rival'],
    ['camisetas.html', 'Todas las camisetas'],
    ['estadio.html', 'El estadio en 3D'],
    ['album.html', 'El álbum de figuritas'],
  ]],
  ['Los juegos', [
    ['quien.html', '¿Quién es?'],
    ['copa.html?dia', 'Copa del Día'],
    ['grilla.html', 'La grilla leprosa'],
    ['anio.html', '¿De qué año es?'],
    ['escudo.html', '¿De quién es el escudo?'],
    ['camiseta.html', '¿De qué año es la camiseta?'],
    ['juegos.html', 'Todos los juegos y el ranking'],
  ]],
  ['La página', [
    ['agradecimientos.html', 'Agradecimientos'],
    ['fotos.html', 'Créditos de las fotos'],
    ['terminos.html', 'Términos y condiciones'],
    ['privacidad.html', 'Privacidad'],
  ]],
];
const aca = location.pathname.split('/').pop();
const enlace = ([a, t]) => `<li><a href="${a}"${a.split('?')[0] === aca ? ' aria-current="page"' : ''}>${t}</a></li>`;
const caja = document.createElement('dialog');
caja.className = 'sitio'; caja.setAttribute('aria-labelledby', 'tSitio');
caja.innerHTML = `<div class="ancho">
  <div class="ind-cabeza"><h2 id="tSitio">Todo el sitio</h2><button type="button" class="ind-cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3"/></svg></button></div>
  <nav class="ind-listas" aria-label="Todas las páginas">${GRUPOS.map(([t, l]) => `<div><h3>${t}</h3><ul>${l.map(enlace).join('')}</ul></div>`).join('')}</nav>
</div>`;
document.body.append(caja);
document.querySelector('.mas-sitio').onclick = () => { caja.showModal(); caja.scrollTop = 0; };
// con la cruz, afuera del panel o al irse: si vuelve atrás lo encuentra cerrado
caja.addEventListener('click', e => { if (e.target === caja || e.target.closest('a,.ind-cerrar')) caja.close(); });

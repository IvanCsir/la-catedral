// historia.html: los botones de año van sumando al plano lo que se fue construyendo y cambian la foto; al tocar una foto se
// abre grande (sin JavaScript, el enlace lleva a la imagen).
const NOTAS = {
  1: 'La pista medía unos 450 metros y en las curvas llegaba a los 34 grados: se podía andar a más de 100 kilómetros por hora. A un costado, la tribuna oficial.',
  2: 'En noviembre se estrena la cancha de básquet, al sur, donde hoy está la popular. En las fotos de 1933 ya se ven avisos pintados en la pista.',
  3: 'Detrás de la curva norte aparece una cancha de bochas. La familia Torres vive en el estadio desde hace dos años.',
  4: 'La cancha ya tiene luces. La tribuna oficial suma 1.600 asientos y la del este, diez escalones.',
};
// la foto de cada año: archivo, qué se ve y de dónde salió
const FOTOS = {
  1: ['aerea-1925', 'El Stadium visto desde el aire en 1925, con la pista clara alrededor de la cancha y los cerros al fondo', 'El Stadium en 1925. Álbum de Mendoza, 1939.'],
  2: ['basquet-1932', 'La cancha de básquet rodeada de gente, dentro de la curva del velódromo', 'El estreno de la cancha de básquet. La Libertad, 14 de noviembre de 1932.'],
  3: ['bochas-1940', 'Un hombre tira una bocha mientras otros tres miran, detrás de la curva de la pista', 'Ángel Garrido juega a las bochas detrás de la curva norte, en 1940. Gentileza Sebastián Garrido.'],
  4: ['torres', 'Ocho personas y una nena en la cancha, con la tribuna oficial y una torre de luz detrás', 'La familia Torres, que vivía en el estadio, delante de la tribuna oficial. Bodas de oro azul.'],
};
const plano = document.getElementById('viejo'), nota = document.getElementById('etapaNota'), botones = [...document.querySelectorAll('#etapas button')];
for (const b of botones) b.onclick = () => {
  for (const x of botones) x.setAttribute('aria-pressed', x === b);
  mostrarFoto(b.dataset.etapa);
  plano.dataset.etapa = b.dataset.etapa; nota.textContent = NOTAS[b.dataset.etapa];
  plano.setAttribute('aria-label', `Plano del estadio en ${b.textContent}: la cancha rodeada por el velódromo. ${nota.textContent}`);
};
function mostrarFoto(n) {
  const [archivo, alt, pie] = FOTOS[n], caja = document.getElementById('etapaFoto'), img = caja.querySelector('img');
  caja.querySelector('a').href = img.src = `historia/${archivo}.webp`; img.alt = alt; caja.querySelector('figcaption').textContent = pie;
}

/* ---------- Las fotos en grande ---------- */
const lupa = document.getElementById('lupa'), grande = document.getElementById('lupaFoto'), enlaces = [...document.querySelectorAll('main figure > a')];
let cual = 0;
function ampliar(i) {
  cual = (i + enlaces.length) % enlaces.length;
  const a = enlaces[cual], chica = a.querySelector('img');
  grande.src = a.href; grande.alt = chica.alt; document.getElementById('lupaPie').textContent = a.nextElementSibling.textContent;
  if (!lupa.open) { lupa.showModal(); document.documentElement.style.overflow = 'hidden'; }
}
enlaces.forEach((a, i) => { a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); ampliar(i); }; });
document.getElementById('lupaAntes').onclick = () => ampliar(cual - 1);
document.getElementById('lupaDespues').onclick = () => ampliar(cual + 1);
document.getElementById('lupaCerrar').onclick = () => lupa.close();
lupa.onclick = e => { if (!e.target.closest('button, img, figcaption')) lupa.close(); };
lupa.onkeydown = e => { if (e.key === 'ArrowLeft') ampliar(cual - 1); else if (e.key === 'ArrowRight') ampliar(cual + 1); };
lupa.onclose = () => { document.documentElement.style.overflow = ''; enlaces[cual].focus({ preventScroll: false }); };

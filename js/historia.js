// historia.html: los botones de año van sumando al plano lo que se fue construyendo.
const NOTAS = {
  1: 'La pista medía unos 450 metros y en las curvas llegaba a los 34 grados: se podía andar a más de 100 kilómetros por hora. A un costado, la tribuna oficial.',
  2: 'En noviembre se estrena la cancha de básquet, al sur, donde hoy está la popular. En las fotos de 1933 ya se ven avisos pintados en la pista.',
  3: 'Detrás de la curva norte aparece una cancha de bochas. La familia Torres vive en el estadio desde hace dos años.',
  4: 'La cancha ya tiene luces. La tribuna oficial suma 1.600 asientos y la del este, diez escalones.',
};
const plano = document.getElementById('viejo'), nota = document.getElementById('etapaNota'), botones = [...document.querySelectorAll('#etapas button')];
for (const b of botones) b.onclick = () => {
  for (const x of botones) x.setAttribute('aria-pressed', x === b);
  plano.dataset.etapa = b.dataset.etapa; nota.textContent = NOTAS[b.dataset.etapa];
  plano.setAttribute('aria-label', `Plano del estadio en ${b.textContent}: la cancha rodeada por el velódromo. ${nota.textContent}`);
};

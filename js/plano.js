// El plano del estadio en la portada: cada lugar muestra qué se ve desde ahí (vistas/, capturas del estadio 3D).
const LUGARES = {
  norte: ['Popular Norte', 'Detrás del arco, con la Platea Oeste a la derecha.', 'El arco y la cancha a lo largo, vistos desde la Popular Norte'],
  sur: ['Popular Sur', 'La tribuna más alta, detrás del alambrado.', 'La cancha detrás del alambrado, vista desde la Popular Sur'],
  oeste: ['Platea Oeste', 'La histórica, de frente al CSIR 1913.', 'La Platea Este con el CSIR 1913, vista desde las butacas de la Platea Oeste'],
  este: ['Platea Este', 'En los escalones pintados, con la cordillera de fondo.', 'La cancha y la cordillera, vistas desde la Platea Este'],
  cancha: ['El campo de juego', 'Parado en la mitad de la cancha. También podés bajar al túnel.', 'La Platea Este vista desde la mitad de la cancha'],
  playon: ['El playón', 'El ingreso a la Platea Oeste.', 'El playón de cemento al costado de la Platea Oeste'],
  tipas: ['Avenida de las Tipas', 'El paredón de atrás de la Platea Oeste, desde la calle.', 'El paredón con el nombre del club, visto desde la avenida de las Tipas'],
  frente: ['El frente del club', 'La entrada, sobre Boulogne Sur Mer.', 'El frente del club visto desde la vereda de Boulogne Sur Mer'],
  callecita: ['La callecita del sur', 'Las canchitas y la Popular Sur de atrás.', 'Las canchitas y el fondo de la Popular Sur'],
};
const $ = id => document.getElementById(id), fotos = $('vistaFotos'), lugares = [...document.querySelectorAll('#plano .lugar')];
let actual = '', turno = 0;

async function ver(a) {
  const k = a.dataset.lugar; if (k === actual) return;
  actual = k; const yo = ++turno, [nombre, nota, alt] = LUGARES[k];
  lugares.forEach(l => { l.classList.toggle('va', l === a); l.setAttribute('aria-pressed', l === a); });
  $('vistaNombre').textContent = nombre; $('vistaNota').textContent = nota;
  const im = Object.assign(new Image(), { width: 1600, height: 1000, alt }); im.src = `vistas/${k}.webp`;
  try { await im.decode(); } catch (e) { /* se muestra igual, con su texto */ }
  if (yo !== turno) return;
  // la foto se abre desde el lado del plano donde está el lugar
  const c = a.getBoundingClientRect(), f = fotos.getBoundingClientRect(), lim = v => Math.max(0, Math.min(100, v));
  im.style.setProperty('--dx', lim((c.x + c.width / 2 - f.x) / f.width * 100) + '%'); im.style.setProperty('--dy', lim((c.y + c.height / 2 - f.y) / f.height * 100) + '%');
  im.className = 'foto-abre'; fotos.append(im); setTimeout(() => { while (fotos.firstElementChild !== im && im.isConnected) fotos.firstElementChild.remove(); }, 600);
}
for (const a of lugares) {
  a.addEventListener('click', () => ver(a));
  a.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ver(a); } });
}

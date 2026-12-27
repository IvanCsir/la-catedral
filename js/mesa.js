// La portada: las figuritas sueltas del álbum. Se arrastran con el mouse o el dedo y se mezclan con el botón. Tocar una abre ese año.
const mesa = document.getElementById('mesa'), figus = [...mesa.children];
const azar = (a, b) => a + Math.random() * (b - a);
// dónde cae cada una, en partes de la mesa, y cuánto gira
const LUGARES = [[.02, .03, -7], [.36, .0, 4], [.69, .05, -3], [.0, .37, 5], [.7, .4, 7], [.05, .68, -4], [.67, .7, -6], [.21, .24, -5], [.47, .37, 3], [.3, .6, 6]];
let encima = 20;

const poner = (li, x, y, g) => { li.p = { x, y, g }; li.style.translate = `${x}px ${y}px`; li.style.rotate = `${g}deg`; };
function repartir(lugares = LUGARES) {
  const W = mesa.clientWidth, H = mesa.clientHeight;
  figus.forEach((li, i) => { const [x, y, g] = lugares[i]; poner(li, Math.min(x * W, W - li.offsetWidth), Math.min(y * H, H - li.offsetHeight), g); });
}
document.getElementById('mezclar').onclick = () => {
  const l = [...LUGARES].sort(() => Math.random() - .5).map(([x, y]) => [Math.max(0, x + azar(-.04, .04)), Math.max(0, y + azar(-.04, .04)), azar(-11, 11)]);
  for (const li of figus) li.style.zIndex = Math.ceil(azar(0, 10));
  encima = 20; repartir(l);
};
let ancho = 0;
new ResizeObserver(() => { if (mesa.clientWidth !== ancho) { ancho = mesa.clientWidth; repartir(); } }).observe(mesa);

for (const li of figus) {
  const a = li.firstElementChild; let agarre = null, movida = false;
  a.draggable = false;
  a.addEventListener('dragstart', e => e.preventDefault());
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) li.style.zIndex = ++encima; });
  li.addEventListener('pointerdown', e => { if (e.button) return; movida = false; agarre = { id: e.pointerId, x: e.clientX, y: e.clientY, de: { ...li.p }, ux: e.clientX }; });
  addEventListener('pointermove', e => { // en la ventana: en un tirón rápido el puntero sale de la figurita antes del primer aviso
    if (agarre?.id !== e.pointerId) return;
    const dx = e.clientX - agarre.x, dy = e.clientY - agarre.y;
    if (!movida) { if (Math.hypot(dx, dy) < 6) return; movida = true; li.setPointerCapture(e.pointerId); li.classList.add('en-mano'); li.style.zIndex = ++encima; }
    const g = Math.max(-14, Math.min(14, li.p.g * .9 + (e.clientX - agarre.ux) * .35)); agarre.ux = e.clientX;
    poner(li, Math.max(-li.offsetWidth * .3, Math.min(mesa.clientWidth - li.offsetWidth * .7, agarre.de.x + dx)), Math.max(-20, Math.min(mesa.clientHeight - li.offsetHeight * .6, agarre.de.y + dy)), g);
  });
  const soltar = () => { agarre = null; li.classList.remove('en-mano'); };
  addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
  li.addEventListener('click', e => { if (movida) { e.preventDefault(); movida = false; } });
}

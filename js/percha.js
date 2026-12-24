// La percha de la portada: todas las camisetas, de costado. La del medio queda grande y se puede girar en 3D ahí mismo.
// El catálogo se baja al acercarse a la sección; la tela en 3D (js/camiseta3d.js), recién al pedirla.
import { catalogo, filtros } from './catalogo.js';

const $ = id => document.getElementById(id), seccion = $('camisetas'), percha = $('percha'), ropero = percha.parentElement, caja = $('ropa3d'), linea = $('ropaLinea'), boton = $('girarla');
const calma = matchMedia('(prefers-reduced-motion:reduce)');
let lista = [], items = [], actual = -1, visor = null, turno = 0, en3d = false;

new IntersectionObserver(async ([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  try {
    const todas = await catalogo();
    $('tRopa').textContent = `Las ${todas.length} camisetas, de ${todas[0].anio} a ${todas.at(-1).anio}`;
    $('ropaTodas').textContent = `Ver las ${todas.length} juntas`;
    filtros($('ropaTipos'), todas, l => { const antes = lista[actual]; colgar(l, antes); });
    colgar(todas, todas.find(k => k.id === '428412') || todas.at(-1));   // arranca en la de la final de la Copa Argentina
  } catch (err) { $('ropaNombre').textContent = 'No se pudieron cargar las camisetas'; $('ropaNota').textContent = 'Recargá la página para probar de nuevo.'; boton.disabled = true; }
}, { rootMargin: '700px' }).observe(seccion);

// cuelga una lista y se para en la camiseta más cercana en años a la que se estaba mirando
function colgar(nueva, cerca) {
  lista = nueva; actual = -1;
  items = lista.map((k, i) => {
    const b = document.createElement('button'), im = Object.assign(new Image(), { loading: 'lazy', decoding: 'async', width: 585, height: 640, alt: '', draggable: false }); im.src = k.foto;
    b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-label', `${k.nombre}, ${k.t}`); b.append(im);
    b.onclick = () => { if (movida) return; if (i === actual) girarla(); else ir(i); };
    return b;
  });
  percha.replaceChildren(...items);
  let de = lista.indexOf(cerca); if (de < 0) de = lista.reduce((m, k, i) => Math.abs(k.anio - cerca.anio) < Math.abs(lista[m].anio - cerca.anio) ? i : m, 0);
  linea.max = lista.length - 1; $('lineaDe').textContent = lista[0].anio; $('lineaA').textContent = lista.at(-1).anio;
  centrar(de, 'instant'); ubicar();
}

const paso = () => items[0].offsetWidth || 1;
const centrar = (i, modo = calma.matches ? 'instant' : 'smooth') => percha.scrollTo({ left: i * paso(), behavior: modo });
const ir = i => centrar(Math.max(0, Math.min(lista.length - 1, i)));

let pedido = 0;
function ubicar() {
  pedido = 0; const p = percha.scrollLeft / paso(), i = Math.max(0, Math.min(lista.length - 1, Math.round(p)));
  items.forEach((b, k) => {
    const d = k - p, a = Math.abs(d); if (a > 6) return;
    b.style.setProperty('--e', Math.max(.46, 1 - a * .3)); b.style.setProperty('--x', `${-Math.sign(d) * Math.max(0, a - 1) * 12}%`);
    b.style.zIndex = 20 - Math.round(a * 2); b.style.opacity = Math.max(.25, 1 - a * .2);
  });
  if (i !== actual) elegir(i);
}
percha.addEventListener('scroll', () => { pedido ||= requestAnimationFrame(ubicar); }, { passive: true });
new ResizeObserver(() => { if (items.length && actual >= 0) { centrar(actual, 'instant'); ubicar(); } }).observe(percha);

function elegir(i) {
  items[actual]?.removeAttribute('aria-current');
  actual = i; const k = lista[i]; items[i].setAttribute('aria-current', 'true');
  cerrar3d();
  $('ropaAnio').textContent = k.anio; $('ropaNombre').textContent = `${k.nombre}, ${k.t}`; $('ropaNota').textContent = k.nota;
  seccion.style.setProperty('--tela', k.color);
  linea.value = i; linea.setAttribute('aria-valuetext', `${k.nombre}, ${k.t}`); linea.style.setProperty('--p', i / Math.max(1, lista.length - 1));
  $('ropaAntes').disabled = i === 0; $('ropaDespues').disabled = i === lista.length - 1;
}
$('ropaAntes').onclick = () => ir(actual - 1); $('ropaDespues').onclick = () => ir(actual + 1);
linea.oninput = () => centrar(+linea.value, 'instant');
percha.addEventListener('keydown', e => {
  const p = { ArrowLeft: actual - 1, ArrowRight: actual + 1, Home: 0, End: lista.length - 1 }[e.key];
  if (p != null) { e.preventDefault(); ir(p); } else if (e.key === 'Enter' && e.target === percha) girarla(); else if (e.key === 'Escape') cerrar3d();
});

// con el mouse también se arrastra (el dedo ya desliza solo)
let mano = null, movida = false;
percha.addEventListener('pointerdown', e => { movida = false; if (e.pointerType === 'mouse' && !e.button) mano = { x: e.clientX, s: percha.scrollLeft }; });
addEventListener('pointermove', e => { if (!mano) return; const d = e.clientX - mano.x; if (!movida && Math.abs(d) < 6) return; movida = true; percha.classList.add('arrastra'); percha.scrollLeft = mano.s - d; });
addEventListener('pointerup', () => { if (!mano) return; mano = null; if (movida) { const i = actual; centrar(i); setTimeout(() => { percha.classList.remove('arrastra'); movida = false; }, calma.matches ? 0 : 450); } });

/* ---------- En 3D ---------- */
function cerrar3d() { turno++; en3d = false; ropero.classList.remove('en-3d'); boton.disabled = false; boton.textContent = 'Girarla en 3D'; }
async function girarla() {
  if (en3d) return cerrar3d();
  if (actual < 0 || boton.disabled) return;
  const k = lista[actual], yo = ++turno; centrar(actual);
  boton.disabled = true; boton.textContent = 'Preparando la tela…';
  try {
    const { crearVisor } = await import('./camiseta3d.js');
    visor ??= crearVisor(caja, { quieta: true });
    await visor.mostrar(k.ficha);
    if (yo !== turno) return;
    en3d = true; ropero.classList.add('en-3d'); boton.disabled = false; boton.textContent = 'Dejar de girar';
    if (!calma.matches) presentar(yo);
  } catch (e) {
    console.warn('Sin 3D:', e.message); if (yo === turno) location.href = `camisetas.html#c${k.id}`;   // ahí se ve grande aunque no haya 3D
  }
}
boton.onclick = girarla;
let tocada = false; caja.addEventListener('pointerdown', () => { tocada = true; });
function presentar(yo) {   // una vuelta entera, para que se entienda que gira
  tocada = false; const t0 = performance.now();
  (function f(t) { if (yo !== turno || !en3d || tocada) return; const p = Math.min(1, Math.max(0, (t - t0) / 2000)), s = p * p * (3 - 2 * p); visor.angulo(p < 1 ? s * Math.PI * 2 : 0); if (p < 1) requestAnimationFrame(f); })(t0);
}
addEventListener('keydown', e => { if (en3d && e.key === 'Escape') cerrar3d(); });

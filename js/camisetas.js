// camisetas.html: la grilla con todas, los filtros y la ficha (camisetas.html#c<id> la abre derecho).
// La tela en 3D (js/camiseta3d.js) se carga recién al abrir la primera ficha.
import { catalogo, filtros } from './catalogo.js';

const $ = id => document.getElementById(id), ficha = $('probador'), tela = $('tela'), giro = $('giro'), cerca = $('cerca');
let TODAS = [], lista = [], items = new Map(), actual = null, visor = null, turno = 0;

/* ---------- La grilla ---------- */
function colgar() { $('perchero').replaceChildren(...($('orden').value === 'nuevas' ? [...lista].reverse() : lista).map(k => items.get(k.id))); }
try {
  TODAS = lista = await catalogo();
  $('titulo').textContent = `Las ${TODAS.length} camisetas de la Lepra`;
  TODAS.forEach((k, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<a href="#c${k.id}"><img src="${k.foto}" width="585" height="640" alt="" ${i < 12 ? '' : 'loading="lazy"'} decoding="async"><b>${k.t}</b><span>${k.nombre}</span></a>`;
    items.set(k.id, li);
  });
  filtros($('tipos'), TODAS, l => { lista = l; colgar(); $('cuantas').textContent = l.length === 1 ? '1 camiseta' : `${l.length} camisetas`; });
  $('orden').onchange = colgar; colgar(); abrir();
} catch (e) { console.warn(e); $('perchero').innerHTML = '<li style="grid-column:1/-1">No se pudieron cargar las camisetas. Recargá la página para probar de nuevo.</li>'; }

/* ---------- La ficha ---------- */
function mostrar(k) {
  actual = k; const yo = ++turno;
  tela.classList.remove('lista'); $('foto').src = k.foto; $('foto').alt = `${k.nombre}, ${k.t}`;
  $('vidriera').style.setProperty('--tela', k.color);
  $('anio').textContent = k.t; $('nombre').textContent = k.nombre; $('nota').textContent = k.nota;
  // en las históricas la foto es del equipo o de un jugador con ella puesta, y va de qué libro salió
  $('verdad').hidden = !k.img; $('verdad').alt = k.img ? k.pie || `Foto de la camiseta original (${k.nombre}, ${k.t})` : ''; if (k.img) $('verdad').src = k.img; else $('verdad').removeAttribute('src');
  $('deDonde').textContent = k.pie ? `${k.pie} Foto de ${k.fuente}.` : k.img ? 'La de verdad' : `Redibujada mirando las fotos de ${k.fuente}.`;
  giro.value = 0; giro.disabled = cerca.disabled = true; cerca.setAttribute('aria-pressed', false);
  // la ficha es un paso del historial, así «atrás» la cierra
  if (ficha.open || location.hash === '#c' + k.id) history.replaceState(history.state, '', '#c' + k.id); else history.pushState({ ficha: true }, '', '#c' + k.id);
  if (!ficha.open) { ficha.showModal(); document.documentElement.style.overflow = 'hidden'; }
  ficha.scrollTop = 0;
  vestir(k, yo).catch(e => { console.warn('Sin 3D:', e.message); });
}
async function vestir(k, yo) {
  const { crearVisor } = await import('./camiseta3d.js');
  visor ??= crearVisor(tela);
  if (visor.estudio) acercar(false);
  await visor.mostrar(k.ficha);
  if (yo !== turno || !visor.estudio) return;   // sin WebGL queda la foto
  tela.classList.add('lista'); giro.disabled = cerca.disabled = false;
}
function acercar(si) { const E = visor.estudio; cerca.setAttribute('aria-pressed', si); E.zoom = si ? 2.2 : 1; E.centro = si ? -18 : undefined; visor.angulo(giro.value * Math.PI / 180); }
giro.oninput = () => visor.angulo(giro.value * Math.PI / 180);
cerca.onclick = () => acercar(cerca.getAttribute('aria-pressed') !== 'true');
// girando con la mano, la barra acompaña
tela.addEventListener('pointermove', e => { if (e.buttons && visor?.estudio) giro.value = ((visor.estudio.giro * 180 / Math.PI + 180) % 360 + 360) % 360 - 180; });

const correr = n => { const l = $('orden').value === 'nuevas' ? [...lista].reverse() : lista, i = l.indexOf(actual); mostrar(l[(i + n + l.length) % l.length]); };
$('anterior').onclick = () => correr(-1); $('siguiente').onclick = () => correr(1);
$('cerrar').onclick = () => ficha.close();
ficha.onclick = e => { if (e.target === ficha) ficha.close(); };
ficha.onkeydown = e => { if (e.target === giro) return; if (e.key === 'ArrowLeft') correr(-1); else if (e.key === 'ArrowRight') correr(1); };
ficha.onclose = () => {
  turno++; document.documentElement.style.overflow = '';
  if (location.hash) { if (history.state?.ficha) history.back(); else history.replaceState(null, '', location.pathname + location.search); }
  items.get(actual.id).querySelector('a').focus({ preventScroll: true });
};
function abrir() {
  const k = TODAS.find(c => '#c' + c.id === location.hash);
  if (k) { if (!ficha.open || k !== actual) mostrar(k); } else if (ficha.open) ficha.close();
}
addEventListener('popstate', abrir);
$('perchero').onclick = e => { const a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); mostrar(TODAS.find(k => '#c' + k.id === a.hash)); };

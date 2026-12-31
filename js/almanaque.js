// «Un día como hoy» en la portada: un almanaque de los que se les arranca la hoja. Las fechas están en datos/efemerides.json;
// si para hoy no hay ninguna, abre en la más cercana. y es la temporada de temporadas.html; cap, el de historia.html (#e<cap>), y ropa, el id de una camiseta.
import { dayKey, keyUTC } from './camiseta-dias.js';
import { nombreTemporada } from './nombre-temporada.js';

const $ = id => document.getElementById(id), caja = $('almanaque'), quieto = matchMedia('(prefers-reduced-motion:reduce)');
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
let dias = [], i = 0, inicio = 0, sale = null;

// a cuántos días de hoy cae la fecha más cercana de ese día y mes, y en qué año
function lejos({ d, m }) {
  const hoy = keyUTC(dayKey()), a = new Date(hoy).getUTCFullYear();
  return [a - 1, a, a + 1].map(y => ({ y, n: Math.round((Date.UTC(y, m - 1, d) - hoy) / 864e5) })).reduce((p, q) => Math.abs(q.n) < Math.abs(p.n) || (q.n > 0 && q.n === -p.n) ? q : p);
}
function cuando(e) {
  const { y, n } = lejos(e), k = y - e.a, años = `${k} ${k === 1 ? 'año' : 'años'}`; if (!n) return `Hoy ${k === 1 ? 'se cumple' : 'se cumplen'} ${años}.`;
  const v = n < 0 ? (k === 1 ? 'se cumplió' : 'se cumplieron') : (k === 1 ? 'se cumple' : 'se cumplen'), c = n === 1 ? 'mañana' : n === -1 ? 'ayer' : n > 0 ? `en ${n} días` : `hace ${-n} días`;
  return `Hoy no hay ninguna fecha anotada, pero ${c} ${v} ${años} de esto.`;
}
function mostrar(e) {
  $('almMes').textContent = MES[e.m - 1]; $('almDia').textContent = e.d; $('almAnio').textContent = e.a;
  $('almTitulo').textContent = e.t; $('almTexto').textContent = e.diario ? `La Lepra ${e.abre}. ${e.x}` : e.x; // diario: un partido con la nota de Los Andes (scripts/efemerides-recortes.mjs)
  const enHoy = i === inicio; $('almCuando').textContent = enHoy ? cuando(e) : ''; $('almHoy').hidden = enHoy;
  const f = $('almFoto'); f.classList.toggle('prenda', !!e.ropa); f.width = e.w ?? 585; f.height = e.h ?? 640; f.src = e.foto ?? `camisetas/3d/${e.ropa}.webp`; $('almPie').textContent = e.pie;
  const v = $('almVer'); v.href = e.y ? `temporadas.html#${e.y}` : e.cap ? `historia.html#e${e.cap}` : `camisetas.html#c${e.ropa}`; v.textContent = e.y ? `Ver la temporada ${nombreTemporada(e.y)}` : e.cap ? `Ver la historia de ${parseInt(e.cap) === e.a ? e.a : 'esos años'}` : 'Ver la camiseta';
  const otros = dias[i].filter(o => o !== e).sort((p, q) => p.a - q.a); $('almOtros').hidden = !otros.length; $('almOtros').replaceChildren(...otros.map(o => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${o.a}: ${o.t}`; b.onclick = () => { mostrar(o); $('almTitulo').focus({ preventScroll: true }); }; return b; }));
}
// para adelante, la hoja se arranca y cae; para atrás, vuelve a su lugar
function pasar(d) {
  const hoja = $('almHoja'), cae = [{ transform: 'none', opacity: 1 }, { transform: 'translate(6%,8%) rotate(5deg)', opacity: 1, offset: .3 }, { transform: 'translate(29%,72%) rotate(18deg)', opacity: 1, offset: .78 }, { transform: 'translate(38%,95%) rotate(24deg)', opacity: 0 }];
  sale?.remove(); sale = null; const vieja = hoja.cloneNode(true); i = (i + d + dias.length) % dias.length; mostrar(dias[i].at(-1)); if (quieto.matches) return;
  const copia = d > 0 ? vieja : hoja.cloneNode(true); for (const q of [copia, ...copia.querySelectorAll('[id]')]) q.removeAttribute('id'); copia.classList.add('suelta'); copia.setAttribute('aria-hidden', 'true');
  if (d < 0) for (const [k, q] of [...vieja.children].entries()) hoja.children[k].textContent = q.textContent; // debajo sigue la de antes hasta que la otra se apoya
  hoja.after(copia); sale = copia; const e = dias[i].at(-1);
  copia.animate(cae, { duration: d > 0 ? 520 : 380, easing: d > 0 ? 'cubic-bezier(.45,0,.8,.6)' : 'cubic-bezier(.4,0,.2,1)', direction: d > 0 ? 'normal' : 'reverse', fill: 'both' }).onfinish = () => { copia.remove(); if (sale === copia) { sale = null; if (d < 0) { $('almMes').textContent = MES[e.m - 1]; $('almDia').textContent = e.d; $('almAnio').textContent = e.a; } } };
}
async function armar() {
  const v = await (await fetch('datos/efemerides.json')).json(); for (const e of v) { const u = dias.at(-1); if (u && u[0].d === e.d && u[0].m === e.m) u.push(e); else dias.push([e]); }
  const n = dias.map(g => lejos(g[0]).n), menos = Math.min(...n.map(Math.abs)); inicio = n.indexOf(menos); if (inicio < 0) inicio = n.indexOf(-menos); i = inicio;
  mostrar(dias[i].at(-1)); caja.classList.add('lista');
  $('almAntes').onclick = () => pasar(-1); $('almDespues').onclick = () => pasar(1);
  $('almHoy').onclick = () => { sale?.remove(); sale = null; i = inicio; mostrar(dias[i].at(-1)); $('almDespues').focus({ preventScroll: true }); };
}
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); armar().catch(() => { caja.hidden = true; }); } }, { rootMargin: '700px' }).observe(caja);

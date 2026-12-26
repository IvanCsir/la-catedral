// «La Lepra contra todos», en la portada: el balance de los clásicos y el buscador que lleva a la ficha de cada rival en rivales.html.
// Las cuentas son las de js/rivales-datos.js. Los partidos se bajan recién cuando la sección está por verse, porque pesan más que el resto de la portada.
import { rivales, balance, ventaja } from './rivales-datos.js';

const $ = id => document.getElementById(id), seccion = $('rivales'), busca = $('contraQuien');
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sinTilde = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const traer = f => fetch(f).then(r => { if (!r.ok) throw r; return r.json(); });
const SUGERIDOS = ['boca-juniors', 'river-plate', 'independiente', 'fluminense', 'fiorentina']; // lo que se ve antes de escribir
let R = null, escudos = {};

const fila = r => { // el balance es de los oficiales; si nunca jugaron uno, de los amistosos
  const b = r.of.n ? r.of : r.am, e = escudos[r.id];
  return `<li><a href="rivales.html#${r.id}">${e ? `<img src="${esc(e)}" alt="" loading="lazy" decoding="async">` : `<i aria-hidden="true">${esc(r.n[0])}</i>`}<span><b>${esc(r.n)}</b><small>${r.of.n ? '' : b.n === 1 ? 'Un amistoso: ' : 'Amistosos: '}${[b.g && cuantos(b.g, 'ganado', 'ganados'), b.e && cuantos(b.e, 'empatado', 'empatados'), b.p && cuantos(b.p, 'perdido', 'perdidos')].filter(Boolean).join(', ')}</small></span></a></li>`;
};
function listar() {
  if (!R) return; const q = sinTilde(busca.value.trim()).split(/\s+/).filter(Boolean), lejos = r => q.every(p => sinTilde(r.n).includes(p)) ? 0 : 1; // primero los que se llaman así
  const v = q.length ? R.filter(r => q.every(p => r.clave.split(/[^a-z0-9]+/).some(c => c.startsWith(p)))).sort((a, b) => lejos(a) - lejos(b)) : SUGERIDOS.map(id => R.find(r => r.id === id)).filter(Boolean);
  $('contraLista').innerHTML = v.length ? v.slice(0, 5).map(fila).join('') : '<li><p>No tenemos partidos con ese rival.</p></li>';
  $('contraAviso').textContent = q.length ? cuantos(v.length, 'rival', 'rivales') : '';
}
async function cargar() {
  const [libros, nuevas, e] = await Promise.all([traer('datos/temporadas-1913-1967.json'), traer('datos/temporadas-1968-2026.json'), traer('escudos/rivales.json').catch(() => ({}))]);
  escudos = e;
  R = rivales(libros, nuevas).map(r => ({ ...r, of: balance(r.p.filter(x => x.tipo === 'o')), am: balance(r.p.filter(x => x.tipo === 'a')), clave: sinTilde([r.n, r.nota, ...new Set(r.p.map(x => x.rival))].join(' ')) }))
    .filter(r => r.of.n || r.am.n).sort((a, b) => b.of.n - a.of.n || b.am.n - a.am.n);
  for (const a of seccion.querySelectorAll('[data-rival]')) {
    const r = R.find(x => x.id === a.dataset.rival), b = r?.of; if (!b) continue; const l = ventaja(r.p.filter(x => x.tipo === 'o'));
    a.querySelector('.cl-linea').innerHTML = `<svg viewBox="0 0 ${b.n} ${l.alto}" preserveAspectRatio="none"><path class="cero" d="M0 ${l.max}H${b.n}"/><path d="${l.d}"/></svg>`;
    a.querySelector('.cl-nums').innerHTML = [['g', 'ganados'], ['e', 'empatados'], ['p', 'perdidos']].map(([k, t]) => `<span><strong>${b[k]}</strong> ${t}</span>`).join('') + `<span class="barrita" aria-hidden="true">${['g', 'e', 'p'].map(k => `<i class="${k}" style="flex-grow:${b[k]}"></i>`).join('')}</span>`;
  }
  $('contraTodos').textContent = `Ver los ${R.filter(r => r.of.n).length} rivales`;
  listar();
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); $('clasicos').classList.add('dibuja'); } }, { threshold: .25 }).observe($('clasicos'));
}
let pedido = null;
const pedir = () => pedido ??= cargar().catch(() => { pedido = null; });   // si falla quedan los links, y se vuelve a probar al tocar el buscador
new IntersectionObserver((v, o) => { if (v.some(x => x.isIntersecting)) { o.disconnect(); pedir(); } }, { rootMargin: '700px' }).observe(seccion);
busca.onfocus = pedir; busca.oninput = listar;
busca.onkeydown = e => { if (e.key === 'Enter' && busca.value.trim()) $('contraLista').querySelector('a')?.click(); };

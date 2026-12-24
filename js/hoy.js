// Los juegos de hoy en la portada: cómo va cada uno (lo mismo que muestra juegos.html), cuánto falta para que cambien
// y los primeros del ranking de la semana. El estado sale de lo que guardó cada juego en este navegador (lepra.*).
import { dayKey, keyUTC, addDays } from './camiseta-dias.js';

const $ = id => document.getElementById(id);
const get = k => { try { return JSON.parse(localStorage.getItem('lepra.' + k)) || {}; } catch (e) { return {}; } };
const hoy = dayKey(), ayer = addDays(hoy, -1), RONDAS = ['32avos', '16avos', 'octavos', 'cuartos', 'semis', 'la final'];

// ---------- Cada escalón ----------
const enJuego = (arm, de) => arm.day === hoy && arm.guesses && arm.guesses.length ? `En juego, ${arm.guesses.length}/${de}` : '';
const conIntentos = (k, de) => { const d = get(k), h = (d.hist || {})[hoy]; return { d, hecho: h && (h.ok ? `Acertaste en ${h.n}` : 'Hoy no salió'), va: enJuego(get(k + 'arm'), de) }; };
const ESTADO = {
  quien: () => conIntentos('quien', 6),
  escudo: () => conIntentos('escudo', 6),
  camiseta: () => conIntentos('camiseta', 5),
  anio: () => { const d = get('anio'), h = (d.hist || {})[hoy]; return { d, hecho: h && (h.ok ? 'Acertaste' : 'Hoy no salió') }; },
  grilla: () => { const d = get('grilla'), h = (d.hist || {})[hoy]; return { d, hecho: h && (h.n === 9 ? 'Completa' : `${h.n} de 9`), va: get('grillaarm').day === hoy ? 'En juego' : '' }; },
  copa: () => { const d = get('stats').dia || {}, h = (d.hist || {})[hoy]; return { d, hecho: h && (h.reach === 6 ? 'Campeón' : `Afuera en ${RONDAS[h.reach]}`) }; },
};
function pintarJuegos() {
  let van = 0;
  for (const a of document.querySelectorAll('[data-juego]')) {
    const { d, hecho, va } = ESTADO[a.dataset.juego](), racha = d.ult === hoy || d.ult === ayer ? d.racha || 0 : 0, como = a.querySelector('.como');
    a.classList.toggle('hecho', !!hecho); if (hecho) van++;
    como.textContent = hecho || va || 'Jugar';
    if (racha > 1) como.append(Object.assign(document.createElement('small'), { textContent: `${racha} días seguidos` }));
  }
  $('van').textContent = van === 6 ? 'Los 6' : `${van} de 6`;
}
pintarJuegos();
addEventListener('pageshow', e => { if (e.persisted) pintarJuegos(); });
const num = Math.round((keyUTC(hoy) - keyUTC('2026-12-18')) / 864e5) + 1;
if (num > 0) $('nQuien').textContent = `N.º ${num}`;

// el escudo, en doce píxeles de ancho
const lienzo = document.querySelector('.m-escudo canvas'), escudo = new Image();
escudo.onload = () => { const c = lienzo.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(escudo, 0, 0, 12, 14); };
escudo.src = 'escudo.png';

// ---------- Cuánto falta para las 0 de Argentina ----------
const falta = $('falta'), dos = n => String(n).padStart(2, '0');
function reloj() {
  const s = Math.max(0, Math.floor((keyUTC(addDays(hoy, 1)) + 3 * 36e5 - Date.now()) / 1000));
  falta.textContent = `${dos(Math.floor(s / 3600))}:${dos(Math.floor(s % 3600 / 60))}:${dos(s % 60)}`;
  if (!s) location.reload();
}
reloj(); setInterval(reloj, 1000);

// ---------- Ranking ----------
// la cuenta y la conexión se bajan recién al acercarse a la sección
const script = src => new Promise((si, no) => { const s = document.createElement('script'); s.src = src; s.onload = si; s.onerror = no; document.head.append(s); });
const puestos = $('puestos');
async function ranking() {
  puestos.innerHTML = '<p>Cargando el ranking…</p>';
  try {
    if (!window.Cuenta) { await script('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'); await script('js/dialogos.js'); await script('js/cuenta.js'); }
    await Cuenta.ready;
    const filas = await Cuenta.rpc('general_ranking_semana', { p_device: Cuenta.device() }) || [];
    if (!filas.length) { puestos.innerHTML = '<p>Todavía no jugó nadie esta semana. El primero que termine un juego queda arriba.</p>'; return; }
    const cinco = filas.slice(0, 5), yo = filas.find(f => f.yo); if (yo && !cinco.includes(yo)) cinco.push(yo);
    const ol = document.createElement('ol');
    for (const f of cinco) {
      const li = document.createElement('li'); if (f.yo) li.className = 'yo';
      for (const t of [f.puesto, (f.apodo || 'Sin apodo') + (f.yo ? ' (vos)' : ''), `${f.puntos} puntos`]) li.append(Object.assign(document.createElement('span'), { textContent: t }));
      ol.append(li);
    }
    puestos.replaceChildren(ol);
  } catch (e) {
    puestos.innerHTML = '<p>No se pudo cargar el ranking.</p><button type="button">Probar de nuevo</button>';
    puestos.lastChild.onclick = ranking;
  }
}
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); ranking(); } }, { rootMargin: '300px' }).observe($('ranking'));

// ---------- Encabezado: se llena al pasar la portada y marca la sección que se está viendo ----------
const barra = document.querySelector('.barra');
new IntersectionObserver(([e]) => barra.classList.toggle('llena', !e.isIntersecting), { rootMargin: '-170px 0px 0px' }).observe($('portada'));
const links = [...barra.querySelectorAll('nav a')];
const ver = new IntersectionObserver(es => { for (const e of es) { const a = links.find(l => l.hash === '#' + e.target.id); if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); } }, { rootMargin: '-50% 0px -49%' });
for (const l of links) ver.observe(document.querySelector(l.hash));

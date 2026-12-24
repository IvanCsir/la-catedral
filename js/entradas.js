// Las entradas de los juegos del día (portada y juegos.html): cómo va cada juego, la fecha, el escudo pixelado y cuánto
// falta para que cambien. El estado sale de lo que guardó cada juego en este navegador (lepra.*). Estilos: css/entradas.css
import { dayKey, keyUTC, addDays } from './camiseta-dias.js';

export const hoy = dayKey();
const get = k => { try { return JSON.parse(localStorage.getItem('lepra.' + k)) || {}; } catch (e) { return {}; } };
const ayer = addDays(hoy, -1), RONDAS = ['32avos', '16avos', 'octavos', 'cuartos', 'semis', 'la final'];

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
export function pintarEntradas() {
  let van = 0;
  for (const a of document.querySelectorAll('[data-juego]')) {
    const { d, hecho, va } = ESTADO[a.dataset.juego](), racha = d.ult === hoy || d.ult === ayer ? d.racha || 0 : 0, como = a.querySelector('.como');
    a.classList.toggle('hecho', !!hecho); a.classList.toggle('va', !hecho && !!va); if (hecho) van++;
    como.textContent = hecho || va || 'Jugar';
    if (racha > 1) como.append(Object.assign(document.createElement('small'), { textContent: `${racha} días seguidos` }));
  }
  document.getElementById('van').textContent = van === 6 ? 'Los 6' : `${van} de 6`;
}

// lo que no cambia en el día: el número de ¿Quién es?, la fecha y el escudo en doce píxeles de ancho
const num = Math.round((keyUTC(hoy) - keyUTC('2026-12-18')) / 864e5) + 1;
if (num > 0) document.getElementById('nQuien').textContent = `N.º ${num}`;
for (const e of document.querySelectorAll('[data-juego] .vale')) e.textContent = `Válida solo hoy, ${+hoy.slice(8)}/${+hoy.slice(5, 7)}`;
const escudo = new Image();
escudo.onload = () => { for (const l of document.querySelectorAll('.m-escudo canvas')) { const c = l.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(escudo, 0, 0, 12, 14); } };
escudo.src = 'escudo.png';

// cuánto falta para las 0 de Argentina
const falta = document.getElementById('falta'), dos = n => String(n).padStart(2, '0');
function reloj() {
  const s = Math.max(0, Math.floor((keyUTC(addDays(hoy, 1)) + 3 * 36e5 - Date.now()) / 1000));
  falta.textContent = `${dos(Math.floor(s / 3600))}:${dos(Math.floor(s % 3600 / 60))}:${dos(s % 60)}`;
  if (!s) location.reload();
}

pintarEntradas(); reloj(); setInterval(reloj, 1000);
addEventListener('pageshow', e => { if (e.persisted) pintarEntradas(); });

// La portada debajo de la foto: los primeros del ranking de la semana y el encabezado. Las entradas están en js/entradas.js
import './entradas.js';

const $ = id => document.getElementById(id);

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
const links = [...barra.querySelectorAll('nav a')].filter(l => l.getAttribute('href').startsWith('#'));   // Historia es otra página
const ver = new IntersectionObserver(es => { for (const e of es) { const a = links.find(l => l.hash === '#' + e.target.id); if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); } }, { rootMargin: '-50% 0px -49%' });
for (const l of links) ver.observe(document.querySelector(l.hash));

// «El Gargantini, ayer y hoy», en la portada: la línea que se arrastra entre la foto de 1925 y el estadio de hoy.
const caja = document.getElementById('ayerHoy'), barra = document.getElementById('epoca');
const poner = v => { caja.style.setProperty('--v', v / 100); barra.setAttribute('aria-valuetext', v < 5 ? 'Se ve el de hoy' : v > 95 ? 'Se ve el de 1925' : `${Math.round(v)} por ciento de 1925`); };
let tocada = false;
barra.oninput = () => { tocada = true; poner(+barra.value); };
poner(+barra.value);

// La primera vez que se ve, la línea va y vuelve sola para mostrar que se mueve
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return; o.disconnect(); let t0 = 0;
  requestAnimationFrame(function paso(t) {
    if (tocada) return; t0 ||= t; const k = Math.min(1, (t - t0) / 2200); poner(50 + 28 * Math.sin(k * 2 * Math.PI) * (1 - k * .3)); if (k < 1) requestAnimationFrame(paso); else poner(+barra.value);
  });
}, { threshold: .6 }).observe(caja);

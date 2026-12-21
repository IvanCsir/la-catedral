// «Reducir movimiento» (ajuste de accesibilidad del sistema): apaga animaciones y transiciones de CSS,
// y da SUAVE para los desplazamientos hechos desde JavaScript.
(function(){
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  Object.defineProperty(window, 'SUAVE', {get: () => calma.matches ? 'auto' : 'smooth'});
  const css = document.createElement('style');
  css.textContent = '@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.01ms!important;transition-delay:0s!important;scroll-behavior:auto!important}}';
  document.head.appendChild(css);
})();

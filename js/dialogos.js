// Teclado en las ventanas emergentes ([role=dialog] que se muestran con la clase "on"):
// al abrir se lleva el foco adentro, Tab no se escapa, Escape cierra y al cerrar el foco vuelve donde estaba.
(function(){
  const FOCUSABLE = 'a[href],button:not(:disabled),input:not(:disabled),select,textarea,iframe,[tabindex]:not([tabindex="-1"])';
  const pila = [];              // ventanas abiertas, la de arriba al final: {el, volver}
  let fuera = null;             // último elemento usado fuera de una ventana (ahí vuelve el foco)

  const anotar = e => { const el = e.target.closest && e.target.closest(FOCUSABLE); if(el && !el.closest('[role=dialog]')) fuera = el; };
  document.addEventListener('focusin', anotar, true);
  document.addEventListener('click', anotar, true);   // Safari no da foco a los botones al tocarlos

  const visibles = el => [...el.querySelectorAll(FOCUSABLE)].filter(x => x.getClientRects().length);

  function enfocar(el){
    if(el.contains(document.activeElement)) return;
    // se enfoca la caja y no el primer botón, así una ventana larga arranca desde arriba
    const caja = el.firstElementChild || el;
    caja.tabIndex = -1; caja.style.outline = 'none';
    caja.focus({preventScroll:true});
  }

  function revisar(){
    const abiertas = [...document.querySelectorAll('[role=dialog].on')];
    let cerrada = null;
    for(let i = pila.length - 1; i >= 0; i--){
      if(!abiertas.includes(pila[i].el)) cerrada = pila.splice(i, 1)[0];
    }
    for(const el of abiertas){
      if(!pila.some(p => p.el === el)) pila.push({el, volver: cerrada ? cerrada.volver : fuera});
    }
    const arriba = pila[pila.length - 1];
    if(arriba){
      const titulo = arriba.el.querySelector('h3');
      if(titulo && !arriba.el.hasAttribute('aria-label')) arriba.el.setAttribute('aria-label', titulo.textContent);
      enfocar(arriba.el);
    } else if(cerrada && cerrada.volver && cerrada.volver.isConnected){
      const a = document.activeElement;
      if(!a || a === document.body || cerrada.el.contains(a)) cerrada.volver.focus({preventScroll:true});
    }
  }

  document.addEventListener('keydown', e => {
    const arriba = pila[pila.length - 1];
    if(!arriba) return;
    if(e.key === 'Escape'){
      e.preventDefault(); e.stopPropagation();
      arriba.el.click();        // igual que tocar el fondo: cada página ya sabe cerrar así
    } else if(e.key === 'Tab'){
      const f = visibles(arriba.el);
      if(!f.length){ e.preventDefault(); return; }
      const i = f.indexOf(document.activeElement);
      if(e.shiftKey && i <= 0){ e.preventDefault(); f[f.length - 1].focus(); }
      else if(!e.shiftKey && (i < 0 || i === f.length - 1)){ e.preventDefault(); f[0].focus(); }
    }
  }, true);

  // childList: algunas ventanas redibujan su contenido (el ranking) y el foco quedaría afuera
  new MutationObserver(revisar).observe(document.documentElement, {subtree:true, childList:true, attributes:true, attributeFilter:['class']});
  revisar();
})();

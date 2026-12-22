// Portada viva: de noche en Mendoza el cielo se oscurece y se prenden las torres, y la bandera flamea.
// Las fotos de día y de noche salen del modelo 3D (scripts/toma-portada.js), sin la bandera, que se dibuja acá.
(function(){
  const hero = document.querySelector('.hero'), noche = hero.querySelector('.noche'), boton = hero.querySelector('.luz');
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---------- Día y noche ----------
  // 0 = de día, 1 = de noche; en el medio, el rato en que amanece o anochece. La salida y la puesta del sol se
  // calculan para Mendoza (32,89° S, 68,84° O, UTC-3) según el día del año.
  function oscuridad(d){
    const m = new Date(d.getTime() - 3 * 36e5), h = m.getUTCHours() + m.getUTCMinutes() / 60, R = Math.PI / 180;
    const dia = (Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), m.getUTCDate()) - Date.UTC(m.getUTCFullYear(), 0, 0)) / 864e5;
    const decl = -23.44 * Math.cos(2 * Math.PI / 365 * (dia + 10)) * R;
    const medio = Math.acos(-Math.tan(-32.89 * R) * Math.tan(decl)) / R / 15, mediodia = 12 + (68.84 - 45) / 15;
    return Math.max(1 - suave(mediodia - medio - .6, mediodia - medio + .2, h), suave(mediodia + medio - .2, mediodia + medio + .6, h));
  }
  let n = -1, aMano = false;
  function poner(v){
    if (v === n) return;
    const antes = n; n = v;
    // cada foto se baja recién cuando hace falta
    if (v < 1) hero.classList.add('ver-dia');
    if (v > 0) hero.classList.add('ver-noche');
    boton.setAttribute('aria-pressed', v >= .5);
    boton.title = v >= .5 ? 'Volver al día' : 'Prender las torres';
    const mostrar = () => {
      if (n !== v) return;
      hero.style.setProperty('--noche', v);
      if (v >= .5 && antes < .5) { noche.classList.remove('prende'); void noche.offsetWidth; noche.classList.add('prende'); }
    };
    if (!v) return mostrar();
    const img = new Image(); img.onload = img.onerror = mostrar;
    img.src = getComputedStyle(noche).backgroundImage.slice(5, -2);
  }
  const segunHora = () => { if (!aMano) poner(oscuridad(new Date())); };
  segunHora(); setInterval(segunHora, 60000);
  boton.onclick = () => { aMano = true; poner(n >= .5 ? 0 : 1); };

  // ---------- Bandera ----------
  // Se dibuja en tiras verticales: cada una sube y baja con la ola, que crece desde el mástil hacia la punta
  const cv = hero.querySelector('.bandera'), c = cv.getContext('2d');
  const tela = document.createElement('canvas'); tela.width = 384; tela.height = 256;
  const g = tela.getContext('2d'); g.fillStyle = '#18225e'; g.fillRect(0, 0, 384, 256);
  let fase = 0, viento = 1, previo = 0, visible = true;
  function dibujar(){
    const W = cv.width, H = cv.height, fw = W * .92, fh = H * .62, y0 = H * .16;
    c.clearRect(0, 0, W, H);
    for (let x = 0; x < fw; x++) {
      const u = x / fw, a = u * 7 - fase, b = u * 12 - fase * 1.6;
      const y = y0 + fh * (.1 * Math.pow(u, .7) * Math.sin(a) + .03 * u * Math.sin(b) + .05 * u * u);
      c.drawImage(tela, u * 383, 0, 1, 256, x, y, 1.5, fh);
      const luz = Math.min(1, u * 3) * (Math.cos(a) * .24 + Math.cos(b) * .08);
      c.fillStyle = luz > 0 ? `rgba(190,210,255,${luz * .8})` : `rgba(0,0,20,${-luz * 1.5})`;
      c.fillRect(x, y, 1, fh);
    }
  }
  function medir(){
    const r = cv.getBoundingClientRect(), k = Math.min(3, Math.max(2, devicePixelRatio || 1));
    cv.width = Math.max(1, Math.round(r.width * k)); cv.height = Math.max(1, Math.round(r.height * k)); dibujar();
  }
  const escudo = new Image();
  escudo.onload = () => { const h = 210, w = h * escudo.width / escudo.height; g.drawImage(escudo, (384 - w) / 2, (256 - h) / 2, w, h); dibujar(); };
  escudo.src = 'escudo.png';
  new ResizeObserver(medir).observe(cv);
  // si la portada no se ve, no se dibuja
  new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; }).observe(cv);
  // mover el mouse sobre la portada levanta viento
  hero.addEventListener('pointermove', e => { viento = Math.min(2.6, viento + Math.hypot(e.movementX, e.movementY) * .006); });
  requestAnimationFrame(function cuadro(t){
    requestAnimationFrame(cuadro);
    if (!visible || calma.matches || t - previo < 30) return;
    const dt = Math.min(.1, (t - previo) / 1000); previo = t;
    viento += (1 - viento) * dt * .8; fase += dt * 5 * viento; dibujar();
  });
})();

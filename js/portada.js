// Portada viva: de noche en Mendoza el cielo se oscurece y se prenden las torres, y la bandera flamea.
// Las fotos de día y de noche salen del modelo 3D (scripts/toma-portada.js), sin la bandera, que se dibuja acá.
(function(){
  const hero = document.querySelector('.hero'), noches = hero.querySelectorAll('.noche'), noche = noches[0], boton = hero.querySelector('.luz');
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
    boton.classList.toggle('prendidas', v >= .5);
    boton.lastElementChild.textContent = v >= .5 ? 'Volver al día' : 'Prender las torres';
    const mostrar = () => {
      if (n !== v) return;
      hero.style.setProperty('--noche', v);
      if (v >= .5 && antes < .5) { noches.forEach(e => e.classList.remove('prende')); void noche.offsetWidth; noches.forEach(e => e.classList.add('prende')); }
    };
    if (!v) return mostrar();
    const img = new Image(); img.onload = img.onerror = mostrar;
    img.src = getComputedStyle(noche).backgroundImage.slice(5, -2);
  }
  const segunHora = () => { if (!aMano) poner(oscuridad(new Date())); };
  segunHora(); setInterval(segunHora, 60000);
  boton.onclick = () => { aMano = true; poner(n >= .5 ? 0 : 1); };

  // ---------- Título ----------
  // Asoma detrás de la tribuna cuando ya está la máscara (si no, se vería por delante). Con el mouse se corre distinto que
  // las torres, porque está más lejos, y al bajar la página se esconde
  const tapa = new Image(); tapa.onload = tapa.onerror = () => hero.classList.add('armada');
  tapa.src = getComputedStyle(hero.querySelector('.frente')).maskImage.slice(5, -2);
  if (!calma.matches) {
    hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') hero.style.setProperty('--mira', (1 - 2 * e.clientX / innerWidth).toFixed(3)); });
    addEventListener('scroll', () => { if (scrollY < hero.offsetHeight) hero.style.setProperty('--baja', (scrollY / hero.offsetHeight).toFixed(3)); }, { passive: true });
  }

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

  // ---------- Entrar al estadio ----------
  // Deslizando la foto hacia un costado o con el botón, la foto pasa a pantalla completa, abajo se arma el estadio 3D
  // (estadio.html?entrar, en un marco) y cuando está listo la foto se funde con él: la cámara arranca en el mismo lugar.
  // El 3D se carga recién ahí, porque armarlo tarda unos segundos y mientras tanto la página no responde.
  const escena = hero.querySelector('.escena'), entrar = hero.querySelector('.entrar'), angosta = matchMedia('(max-aspect-ratio:4/5)');
  const resto = () => document.querySelectorAll('header.barra,main,footer,.cafecito');   // al correr esto todavía no están en la página
  let dentro = null;   // { marco, aviso, salir } mientras se está en el estadio
  const tirar = x => { hero.style.setProperty('--tira', x); hero.style.setProperty('--va', Math.abs(x)); };
  const crear = (tag, cls, txt) => { const e = document.createElement(tag); e.className = cls; if (txt) e.innerHTML = txt; document.body.appendChild(e); return e; };
  const espera = ms => new Promise(r => setTimeout(r, ms));

  // minuto del día para el 3D: la hora real, salvo que allá fuera de día y acá de noche (o al revés)
  function minuto(){
    const d = new Date(Date.now() - 3 * 36e5), m = d.getUTCHours() * 60 + d.getUTCMinutes();
    return n >= .5 ? (m >= 1270 || m < 350 ? m : 1320) : (m >= 430 && m <= 1200 ? m : 930);
  }
  async function abrir(){
    if (dentro) return;
    const yo = dentro = {};
    hero.classList.remove('tirando'); hero.style.setProperty('--va', 1);
    history.pushState({ estadio: 1 }, '', '#estadio');
    resto().forEach(e => { e.inert = true; }); entrar.blur();
    yo.salir = crear('button', 'est-salir', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>');
    yo.salir.type = 'button'; yo.salir.title = 'Volver a la portada'; yo.salir.setAttribute('aria-label', 'Volver a la portada'); yo.salir.onclick = () => history.back();
    yo.aviso = crear('div', 'est-aviso', 'Entrando a La Catedral…'); yo.aviso.setAttribute('role', 'status');
    await espera(calma.matches ? 0 : 300); if (dentro !== yo) return;

    // la foto, de donde está a cubrir la pantalla. eje: altura del horizonte en la foto; foco: distancia focal, las dos
    // en fracción de su alto (salen de la cámara de scripts/toma-portada.js: 1.08 es el alto extra de la toma)
    const cel = angosta.matches, prop = cel ? 3 / 4 : 16 / 9, eje = 1.08 * (cel ? .74 : .67), foco = 1.08 * .5 / Math.tan((cel ? 76 : 53) * Math.PI / 360);
    const vw = innerWidth, vh = innerHeight, alto = Math.max(vh, vw / prop), arriba = Math.min(0, Math.max(vh - alto, vh * .62 - eje * alto));
    const r = escena.getBoundingClientRect(), hr = hero.getBoundingClientRect(), ancho = alto * prop, izq = (vw - ancho) / 2, s = r.width / ancho;
    document.documentElement.style.overflow = 'hidden'; hero.classList.add('dentro');
    Object.assign(escena.style, { left: izq + 'px', top: arriba + 'px', width: ancho + 'px', height: alto + 'px', bottom: 'auto', transform: 'none', transformOrigin: '0 0' });
    await escena.animate([
      { transform: `translate(${r.left - izq}px,${r.top - arriba}px) scale(${s})`, clipPath: `inset(${Math.max(0, hr.top - r.top) / s}px 0 ${Math.max(0, r.bottom - hr.bottom) / s}px 0)` },
      { transform: 'none', clipPath: 'inset(0 0 0 0)' },
    ], { duration: calma.matches ? 1 : 750, easing: 'cubic-bezier(.4,0,.2,1)' }).finished.catch(() => {});   // si se sale en el medio, se cancela
    if (dentro !== yo) return;
    await espera(60); if (dentro !== yo) return;   // que se pinte el último cuadro antes de que el 3D ocupe el procesador

    const q = new URLSearchParams({ entrar: '', min: minuto(), f: (foco * alto / vh).toFixed(4), y: ((arriba + eje * alto) / vh).toFixed(4) });
    yo.marco = document.createElement('iframe'); yo.marco.className = 'est3d'; yo.marco.title = 'Estadio Bautista Gargantini en 3D';
    yo.marco.src = 'estadio.html?' + q; document.body.appendChild(yo.marco);
    yo.tope = setTimeout(mostrar, 45000);   // si nunca avisa, se muestra lo que haya
  }
  async function mostrar(){
    const yo = dentro; if (!yo || !yo.marco || yo.visto) return;
    yo.visto = true; clearTimeout(yo.tope);
    yo.marco.classList.add('listo'); yo.aviso.style.opacity = 0; yo.marco.focus();
    await espera(calma.matches ? 0 : 950); if (dentro !== yo) return;
    yo.marco.contentWindow.postMessage('estadio-entrar', location.origin);
  }
  function cerrar(){
    const yo = dentro; if (!yo) return;
    dentro = null; clearTimeout(yo.tope);
    for (const e of [yo.marco, yo.aviso, yo.salir]) if (e) e.remove();
    escena.getAnimations().forEach(a => a.effect.target === escena && a.cancel());
    escena.removeAttribute('style'); hero.classList.remove('dentro'); document.documentElement.style.overflow = '';
    resto().forEach(e => { e.inert = false; }); tirar(0); entrar.focus({ preventScroll: true });
  }
  addEventListener('popstate', cerrar);
  addEventListener('keydown', e => { if (e.key === 'Escape' && dentro) history.back(); });
  addEventListener('message', e => {
    if (e.origin !== location.origin || !dentro) return;
    if (e.data === 'estadio-listo') mostrar(); else if (e.data === 'estadio-salir') history.back();
  });
  if (location.hash === '#estadio') history.replaceState(null, '', location.pathname + location.search);
  entrar.onclick = abrir;

  // el gesto: solo hacia los costados, así deslizar hacia abajo sigue bajando la página
  let g0 = null;
  hero.addEventListener('pointerdown', e => { if (!dentro && e.isPrimary && e.button === 0 && !e.target.closest('button,a')) g0 = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', e => {
    if (!g0 || e.pointerId !== g0.id) return;
    const dx = e.clientX - g0.x, dy = e.clientY - g0.y;
    if (!g0.va) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dx) < Math.abs(dy)) { g0 = null; return; }
      g0.va = true; hero.classList.add('tirando');
    }
    tirar(Math.max(-1, Math.min(1, dx / 160)));
  });
  const soltar = e => {
    if (!g0 || e.pointerId !== g0.id) return;
    const va = g0.va && e.type === 'pointerup' && Math.abs(e.clientX - g0.x) > 60; g0 = null;
    hero.classList.remove('tirando'); if (va) abrir(); else tirar(0);
  };
  addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
})();

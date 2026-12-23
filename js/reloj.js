// Reloj de los juegos del día, para que no haya tiempo de googlear.
// Las pistas (todo lo que tiene data-juego) quedan tapadas hasta tocar "Empezar"; ahí arranca el tiempo.
// La hora de vencimiento se guarda con la partida (G.fin), así que recargar, cambiar de pestaña o bloquear
// el celular no lo frena: al volver se descuentan todos los intentos que vencieron mientras tanto.
// En práctica no hay reloj.
//
// Reloj.crear({practica, partida:()=>G, segundos:()=>los del intento en curso, vencer, guardar, pintar, titulo, texto})
//   vencer: anota el intento perdido (o termina la partida), sin dibujar
//   → {arrancar, otro, revisar}
(function(){
  const css = document.createElement('style');
  css.textContent =
    '.por-empezar [data-juego]{display:none!important}'+
    '.rj-caja:empty{display:none}'+
    '.rj-caja{margin:0 0 12px}'+
    '.rj-caja.anda{position:sticky;top:6px;z-index:40}'+
    '.rj-puerta{background:var(--card);border:2px solid var(--royal);border-radius:16px;padding:20px 16px;text-align:center}'+
    ".rj-puerta h2{margin:0;font:800 30px/1 'Barlow Condensed';text-transform:uppercase;color:var(--royal)}"+
    '.rj-puerta p{margin:8px auto 14px;max-width:440px;font-size:14.5px;line-height:1.45;color:var(--night)}'+
    '.rj-puerta .btn{width:100%;max-width:320px}'+
    '.rj-barra{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:8px;background:var(--royal);color:#fff;border-radius:12px;padding:7px 12px;box-shadow:0 3px 10px rgba(10,18,51,.25)}'+
    '.rj-barra i{position:absolute;left:0;bottom:0;height:4px;width:100%;background:var(--sky);transform-origin:left}'+
    ".rj-t{font:800 24px/1 'Barlow Condensed';font-variant-numeric:tabular-nums;letter-spacing:.5px}"+
    '.rj-barra small{font-size:12.5px;font-weight:600;opacity:.85}'+
    '.rj-barra.poco{background:var(--bad)}.rj-barra.poco i{background:#fff}'+
    ".rj-mini{float:right;font:800 24px/1 'Barlow Condensed';font-variant-numeric:tabular-nums;color:var(--royal)}.rj-mini.poco{color:var(--bad)}.rj-mini:empty{display:none}";
  document.head.appendChild(css);

  const mmss = s => Math.floor(s/60)+':'+String(s%60).padStart(2,'0');

  function crear(o){
    const caja = document.getElementById('reloj');
    let estado = '';

    // descuenta lo que venció; devuelve true si venció algo
    function revisar(){
      const g = o.partida();
      if(o.practica || !g || g.done || !g.fin) return false;
      const ahora = Date.now(), max = o.segundos()*1000;
      if(g.fin - ahora > max){ g.fin = ahora + max; o.guardar(); }   // le cambiaron la hora al aparato
      let vencio = false;
      while(!g.done && g.fin <= ahora){
        o.vencer(); vencio = true;
        if(!g.done) g.fin += o.segundos()*1000;
      }
      if(vencio){ o.guardar(); o.pintar(); }
      return vencio;
    }

    function dibujar(){
      const g = o.partida();
      const nuevo = o.practica || g.done ? 'nada' : g.fin ? 'anda' : 'puerta';
      if(nuevo !== estado){
        estado = nuevo;
        document.body.classList.toggle('por-empezar', nuevo === 'puerta');
        caja.className = 'rj-caja'+(nuevo === 'anda' ? ' anda' : '');
        caja.innerHTML = nuevo === 'puerta'
          ? '<div class="rj-puerta"><h2>'+o.titulo+'</h2><p>'+o.texto+' El reloj arranca al tocar el botón y <b>no se frena</b> si salís o recargás la página.</p><button class="btn" type="button">Empezar</button></div>'
          : nuevo === 'anda' ? '<div class="rj-barra" role="timer"><span class="rj-t"></span><small>'+o.unidad+'</small><i></i></div>' : '';
        if(nuevo === 'puerta') caja.querySelector('button').onclick = ()=>{ otro(); o.guardar(); o.pintar(); dibujar(); caja.scrollIntoView({block:'start', behavior:window.SUAVE || 'auto'}); };
      }
      const falta = nuevo === 'anda' ? Math.max(0, g.fin - Date.now()) : 0;
      const s = Math.ceil(falta/1000), poco = s <= 10;
      if(nuevo === 'anda'){
        const b = caja.firstElementChild;
        b.classList.toggle('poco', poco);
        b.querySelector('.rj-t').textContent = mmss(s);
        b.querySelector('i').style.transform = 'scaleX('+Math.min(1, falta/(o.segundos()*1000))+')';
      }
      document.querySelectorAll('.rj-mini').forEach(m=>{ m.textContent = nuevo === 'anda' ? mmss(s) : ''; m.classList.toggle('poco', poco); });
    }

    // arranca el tiempo del intento que sigue (el que llama guarda la partida)
    function otro(){ if(!o.practica) o.partida().fin = Date.now() + o.segundos()*1000; }
    const paso = ()=>{ if(o.partida()){ revisar(); dibujar(); } };
    setInterval(paso, 200);
    document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) paso(); });
    return {arrancar:paso, otro, revisar};
  }
  window.Reloj = {crear};
})();

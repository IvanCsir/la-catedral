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
  // el dibujo de la entrada lo pone cada página en <template id="dibujo">; estilos en css/juego.css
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
          ? '<div class="rj-puerta"><div class="papel">'+document.getElementById('dibujo').innerHTML+'<div class="que"><b>'+o.titulo+'</b><span>'+o.texto+' El reloj arranca al tocar Empezar y <b>no se frena</b> si salís o recargás la página.</span></div></div><button class="talon" type="button"><span class="como">Empezar</span></button></div>'
          : nuevo === 'anda' ? '<div class="rj-barra" role="timer"><span class="rj-t"></span><small>'+o.unidad+'</small><i></i></div>' : '';
        if(nuevo === 'puerta') caja.querySelector('button').onclick = ()=>{ avisar(); otro(); o.guardar(); o.pintar(); dibujar(); caja.scrollIntoView({block:'start', behavior:window.SUAVE || 'auto'}); };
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

    // le avisa al servidor que se empezó el de hoy en este navegador (supabase/control-red.sql)
    function avisar(){
      const C = window.Cuenta, juego = location.pathname.split('/').pop().replace(/\.html$/, '');
      if(C) C.ready.then(()=>C.rpc('partida_empezar', {p_juego: juego})).catch(()=>{});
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

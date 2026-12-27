// La carrera de cada jugador en la Lepra, para la grilla, "¿Quién es?" y "¿De qué año es?".
// De 1913 a 1967 sale de los libros (D.anios, ver scripts/historicos.mjs) y desde 1968, de D.carreras (scripts/carreras.mjs), que junta las hojas
// de cada año, Transfermarkt y StatsCrew. Los juegos de antes de DESDE_CARRERAS salían de Transfermarkt (D.temporadas) y D.anios.
//
// De los años viejos no se sabe todo. Cada jugador lleva marcado qué se sabe de él:
//   viejo  tiene algún año de antes de 2009 fuera de Transfermarkt: sus partidos, goles y asistencias pueden ser más
//   hueco  tiene años de 1968 a 2007, donde faltan planteles: puede haber estado en más temporadas
//   golesMas, pjMas, aMas  cuántos goles, partidos o asistencias más puede tener (0: está todo; Infinity: no se sabe)
//   d      sus años, cuando hay otro con el mismo nombre
(function(){
  // Los juegos del día suman a los de antes de 2008 desde esta fecha, para no cambiar un juego que ya se jugó.
  // La práctica y la Copa libre, siempre. Entraron con el día empezado: quien ya había arrancado el juego de ese día
  // (deAntes, la partida guardada no tiene la marca v) lo sigue con la lista de antes.
  const DESDE = '2026-12-25';
  const conViejos = (dia, practica, deAntes) => practica || dia > DESDE || (dia === DESDE && deAntes === false);

  // Los juegos del día usan las carreras corregidas desde esta fecha; la práctica, siempre. Quien ya había arrancado el juego de
  // hoy con los datos de antes (la partida guardada tiene v menor que 2) lo sigue con esos.
  const DESDE_CARRERAS = '2026-12-26';
  const conCarreras = (dia, practica, previa) => practica || (dia >= DESDE_CARRERAS && !(previa && previa.day===dia && !(previa.v>=2)));
  // El juego del 26 salió con las carreras de D.previas, y las de los años que cambiaron después valen desde el 27.
  // Pasado ese día, D.previas y conPrevias se pueden borrar.
  const conPrevias = (dia, practica) => !practica && dia === DESDE_CARRERAS;
  // Desde esta fecha, en la grilla y ¿Quién es? van sólo los que jugaron en 2007 o después; en la práctica, siempre. Quien ya había
  // arrancado el juego de ese día con la lista de antes (v menor que 3) lo sigue con esa.
  const DESDE_2007 = '2026-12-27';
  const con2007 = (dia, practica, previa) => practica || (dia >= DESDE_2007 && !(previa && previa.day===dia && !(previa.v>=3)));
  const es2007 = p => p.hasta >= 2007;
  // la marca que se guarda con la partida
  const marca = (viejos, carreras, de2007) => de2007 ? 3 : carreras ? 2 : viejos ? 1 : 0;

  // de 1968 a 2007 faltan planteles; de 2016 y 2017, para los que están en uno solo, no se sabe si estuvieron en el otro
  const faltan = y => y >= 1968 && y <= 2007;
  const pudo = (p, y) => p.years.includes(y) || (y < 2008 && y > p.desde && y < p.hasta) || ((y===2016 || y===2017) && p.years.includes(4033-y));
  // Transfermarkt tiene las asistencias de estos años, y de los otros desde 2008 los partidos son sólo los de la liga (las copas que jugó la Lepra)
  const COMPLETOS = [2010,2012,2018,2019,2020,2021,2022,2023,2024,2025,2026], COPAS = {2013:1, 2014:1, 2015:2, 2017:1};
  function armarCarreras(D, previas){
    const P = {}, extra = {}, de26 = previas && D.previas || {}, nombres = Object.assign({}, D.nombres, de26.nombres);
    const de = id => { const j = D.jugadores[id]; return P[id] || (P[id] = {id:String(id), n:nombres[id] || j.n, img:j.img, de:j.de||'', years:[], pj:0, g:0, a:0, min:0, pm:{}, er:null, gl:0, viejo:false, hueco:false, pjSabe:false, posY:{}, golesMas:0, pjMas:0, aMas:0}); };
    for(const [y, l] of Object.entries(D.temporadas)) for(const r of l) extra[y+'-'+r[0]] = r;
    for(const [y, l] of Object.entries(D.anios)) if(+y < 1968) for(const [id,pos,,,gl] of l){
      const p = de(id); p.viejo = true; p.years.push(+y); p.gl += gl||0; p.golesMas = p.pjMas = p.aMas = Infinity;
      if(pos){ p.posY[y] = pos; p.pm[pos] = (p.pm[pos]||0) + 1; }
    }
    for(const [y, l] of Object.entries(Object.assign({}, D.carreras, de26.carreras))) for(const [id,pos,pj,g] of l){
      const p = de(id), t = extra[y+'-'+id];
      p.years.push(+y); p.g += g; p.pj += pj||0;
      if(pj != null) p.pjSabe = true;
      if(+y < 1996) p.golesMas = Infinity;
      if(+y < 2008){ p.viejo = true; p.hueco = true; p.pjMas = Infinity; } else if(!COMPLETOS.includes(+y)) p.pjMas += COPAS[y] || 0;
      if(!COMPLETOS.includes(+y)) p.aMas = Infinity;
      if(t){ p.a += t[6]; p.min += t[7]; if(t[8] && !p.er) p.er = [+y, t[8]]; }
      if(pos){ p.posY[y] = pos; p.pm[pos] = (p.pm[pos]||0) + (t ? t[7] : 0) + (pj||0)*(t ? 0 : 60) + 1; }
    }
    return P;
  }

  // {id: jugador}; sin viejos da lo mismo que daba antes de sumarlos
  function armar(D, viejos, carreras, previas){
    const P = carreras ? armarCarreras(D, previas) : {};
    const de = id => { const j = D.jugadores[id]; return j && (P[id] || (P[id] = {id, n:j.n, img:j.img, de:j.de||'', years:[], pj:0, g:0, a:0, min:0, pm:{}, er:null, gl:0, viejo:false, hueco:false, pjSabe:false, posY:{}})); };
    if(!carreras) for(const [y, lista] of Object.entries(D.temporadas)) for(const [id,pos,,,pj,g,a,min,edad] of lista){
      const p = de(id); if(!p) continue;
      p.years.push(+y); p.pj += pj; p.g += g; p.a += a; p.min += min; p.posY[y] = pos; p.pjSabe = true;
      p.pm[pos] = (p.pm[pos]||0) + min + 1;
      if(edad && !p.er) p.er = [+y, edad];
    }
    if(viejos && !carreras) for(const [y, lista] of Object.entries(D.anios)) for(const [id,pos,pj,g,gl] of lista){
      const p = de(id); if(!p) continue;
      p.viejo = true; if(+y >= 1968) p.hueco = true;
      if(!p.years.includes(+y)) p.years.push(+y);
      if(pos){ p.posY[y] = p.posY[y] || pos; p.pm[pos] = (p.pm[pos]||0) + 1; }
      if(pj != null){ p.pj += pj; p.g += g||0; p.pjSabe = true; }
      p.gl += gl||0;
    }
    const l = Object.values(P), veces = {};
    for(const p of l){
      p.years.sort((a,b)=>a-b);
      p.desde = p.years[0]; p.hasta = p.years[p.years.length-1]; p.temps = p.years.length;
      p.pos = (Object.entries(p.pm).sort((a,b)=>b[1]-a[1])[0] || [''])[0];
      p.edad = p.er ? p.er[1] - (p.er[0] - p.desde) : null;
      p.rango = p.desde===p.hasta ? String(p.desde) : p.desde+'–'+p.hasta;
      // de algunos se sabe el total del paso por el club y no año por año
      const paso = viejos && D.pasos[p.id];
      if(paso){ p.pj = Math.max(p.pj, paso[0]); p.g = Math.max(p.g, paso[1]); p.pjSabe = true; p.paso = true; if(carreras && p.desde>=1999 && p.hasta<=2008) p.pjMas = 0; }
      p.epoca = p.hasta >= 2009 ? 'hoy' : p.hasta >= 1968 ? 'media' : 'vieja';
      p.goles = p.g + p.gl;
      // con nombre y apellido: "Torres" o "J. Ávila" no alcanza para adivinar a nadie
      p.completo = p.n.trim().split(/\s+/).length > 1 && !/^\S\./.test(p.n);
      veces[p.n] = (veces[p.n]||0) + 1;
    }
    for(const p of l) p.d = veces[p.n] > 1 ? p.rango : '';
    return P;
  }
  window.Jugadores = {DESDE, conViejos, DESDE_CARRERAS, conCarreras, conPrevias, DESDE_2007, con2007, es2007, marca, faltan, pudo, armar};
})();

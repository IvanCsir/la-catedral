// La carrera de cada jugador en la Lepra, para la grilla, "¿Quién es?" y "¿De qué año es?".
// Junta las temporadas de Transfermarkt (2008 en adelante) con los planteles de 1913 a 2008 (D.anios, ver scripts/historicos.mjs).
//
// De los años viejos no se sabe todo. Cada jugador lleva marcado qué se sabe de él:
//   viejo  tiene algún año de antes de 2009 fuera de Transfermarkt: sus partidos, goles y asistencias pueden ser más
//   hueco  tiene años de 1968 a 2008, donde faltan planteles: puede haber estado en más temporadas
//   d      sus años, cuando hay otro con el mismo nombre
(function(){
  // Los juegos del día suman a los de antes de 2008 desde esta fecha, para no cambiar un juego que ya se jugó.
  // La práctica y la Copa libre, siempre. Entraron con el día empezado: quien ya había arrancado el juego de ese día
  // (deAntes, la partida guardada no tiene la marca v) lo sigue con la lista de antes.
  const DESDE = '2026-12-25';
  const conViejos = (dia, practica, deAntes) => practica || dia > DESDE || (dia === DESDE && deAntes === false);

  // {id: jugador}; sin viejos da lo mismo que daba antes de sumarlos
  function armar(D, viejos){
    const P = {};
    const de = id => { const j = D.jugadores[id]; return j && (P[id] || (P[id] = {id, n:j.n, img:j.img, de:j.de||'', years:[], pj:0, g:0, a:0, min:0, pm:{}, er:null, gl:0, viejo:false, hueco:false, pjSabe:false, posY:{}})); };
    for(const [y, lista] of Object.entries(D.temporadas)) for(const [id,pos,,,pj,g,a,min,edad] of lista){
      const p = de(id); if(!p) continue;
      p.years.push(+y); p.pj += pj; p.g += g; p.a += a; p.min += min; p.posY[y] = pos; p.pjSabe = true;
      p.pm[pos] = (p.pm[pos]||0) + min + 1;
      if(edad && !p.er) p.er = [+y, edad];
    }
    if(viejos) for(const [y, lista] of Object.entries(D.anios)) for(const [id,pos,pj,g,gl] of lista){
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
      if(paso){ p.pj = Math.max(p.pj, paso[0]); p.g = Math.max(p.g, paso[1]); p.pjSabe = true; p.paso = true; }
      p.epoca = p.hasta >= 2009 ? 'hoy' : p.hasta >= 1968 ? 'media' : 'vieja';
      p.goles = p.g + p.gl;
      // con nombre y apellido: "Torres" o "J. Ávila" no alcanza para adivinar a nadie
      p.completo = p.n.trim().split(/\s+/).length > 1 && !/^\S\./.test(p.n);
      veces[p.n] = (veces[p.n]||0) + 1;
    }
    for(const p of l) p.d = veces[p.n] > 1 ? p.rango : '';
    return P;
  }
  window.Jugadores = {DESDE, conViejos, armar};
})();

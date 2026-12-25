// Las jugadas de los Nacionales que pasaron en el parque, sobre la reconstrucción del Stadium (js/velodromo.js)
import * as THREE from 'three';
import { POSES, acota, equipo, mezcla, pelota, suave, tiempo } from './munecos.js';
import { ROPA, golazo, mira, tramo } from './jugadas.js';

const VIEJAS = {
  // 1973: de rojo, el 1 a 0 a Boca con el gol del Documento Ibáñez
  rojo: g => { const a = new THREE.Group(); a.position.set(0, .09, -50.5); g.add(a); return golazo(a, { nuestros: ROPA.roja, goleador: { ...ROPA.roja, numero: 9 }, rivales: ROPA.boca, arquero: { c: '#3c8f5a', manga: '#3c8f5a', corto: '#17181c' }, desde: [-4, 11], tiro: 2.5, festejo: [-7, 14] }); },
  // 1976: el Trinche Carlovich tira un caño
  dificil: g => { const T = equipo(g, 1, { ...ROPA.nacionales, numero: 5, pelo: '#4a3423', rulos: true }), R = equipo(g, 3, { c: '#e9e6dc', manga: '#e9e6dc', corto: '#2a2d38', media: '#e9e6dc' }), L = equipo(g, 3, ROPA.nacionales), b = pelota(g), X = -4, y = .09, cz = 8.6, dura = 13;
    return t => { const q = Math.max(0, t - .4) % dura;
      // viene al trote, lo encara casi parado, se la pasa por entre las piernas y lo busca del otro lado
      const zT = q < 2 ? 16.5 - q * 2.7 : q < 3 ? 11.1 - (q - 2) * .55 : q < 4.6 ? 10.55 - 5.6 * (q - 3) ** 1.25 / 1.6 ** .25 * .72 : 4.1 - (q - 4.6) * 4.5, paso = acota((q - 2.95) / 1.5), xT = X + Math.sin(paso * Math.PI) * 1.05 - Math.max(0, q - 5.5) ** 1.4 * .5, amaga = q > 1.9 && q < 3 ? Math.sin((q - 1.9) * 8.5) : 0;
      T.poner(0, xT + amaga * .1, y, zT, Math.PI + amaga * .3, q > 2.88 && q < 3.12 ? POSES.patear : POSES.correr, .25 + (q - 2.88) * 1.6, 1); T.listo();
      const toque = .5 + Math.abs(Math.sin(q * 4.4)) * .4, sale = 10.55 - .55, pasa = acota((q - 3) / 1.25), zc = sale - (1 - (1 - pasa) ** 1.6) * 6; if (q < 1.9) b.ir(X - .05, y + .12, zT - toque); else if (q < 3) b.ir(X + amaga * .28, y + .12, zT - .52); else { const m = suave(4.25, 4.7, q); b.ir(mezcla(X, xT, m), y + .12, mezcla(zc, zT - toque, m)); }
      // al que le tiraron el caño: abre las piernas, se da vuelta tarde, lo corre dos pasos y se queda
      const kr = acota((q - 4.1) / 1.5), vuelta = suave(9.5, 12, q), zr = cz - 3.2 * kr * (1 - vuelta); R.poner(0, X, y, zr, q < 3.5 || q > 9.5 ? 0 : Math.PI, q < 3.55 ? q > 2.5 ? POSES.abierto : POSES.arquero : kr <= 0 ? POSES.abierto : kr < 1 || q > 9.5 && vuelta < 1 ? POSES.correr : q > 12 ? POSES.arquero : POSES.lamento, t);
      [[-9, -1.5], [2.5, -5]].forEach(([x, w], i) => { const [a, c] = tramo(q, 4.4 + i * .4, [x, w], [X + (i ? 2.2 : -3), w + 2.5], 3.4), [e, f] = q > 9 ? tramo(q, 9, [a, c], [x, w], 3) : [a, c]; R.poner(i + 1, e, y, f, mira(e, f, xT, zT), POSES.correr); }); R.listo();
      [[-13, 9], [4.5, 7], [-8.5, 16]].forEach(([x, w], i) => { const [, z] = tramo(q, .2 + i * .3, [x, w], [x, w - 11], 2.4), [, z2] = q > 8 ? tramo(q, 8, [x, z], [x, w], 3.4) : [0, z]; L.poner(i, x, y, z2, mira(x, z2, xT, zT), POSES.correr); }); L.listo(); }; },
  // 1979: Figueroa lo da vuelta y Maradona se agarra la cabeza
  maradona: g => { const a = new THREE.Group(); a.position.set(0, .09, -50.5); g.add(a); return golazo(a, { nuestros: ROPA.nacionales, goleador: { ...ROPA.nacionales, numero: 9 }, rivales: ROPA.argentinos, arquero: { c: '#3b3f4a', manga: '#3b3f4a', corto: '#17181c' }, desde: [-3.5, 11], tiro: 2.5, festejo: [-8, 12], abatido: { ...ROPA.argentinos, numero: 10, rulos: true, pelo: '#15100d', piel: '#c58f68' } }); },
};
export function crearViejas(st) {
  const listas = new Map(); let activa = '';
  return {
    tiene: k => k in VIEJAS,
    // k: la escena que se ve ahora, o nada
    cuadro(k, dt) {
      if (activa !== k) { const v = listas.get(activa); if (v) v.g.visible = false; activa = k; if (k && !listas.has(k)) { const g = new THREE.Group(); st.escena.add(g); listas.set(k, { g, mover: VIEJAS[k](g), t: 0 }); } const e = listas.get(k); if (e) { e.g.visible = true; e.t = 0; if (dt < 0) for (let i = 0; i < 90; i++) { tiempo.pasa(1 / 15); e.t += 1 / 15; e.mover(e.t); } } }
      const e = listas.get(k); if (e) { if (dt >= 0) { tiempo.pasa(dt); e.t += dt; } e.mover(e.t); }
    },
  };
}

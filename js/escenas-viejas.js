// Las jugadas de los Nacionales que pasaron en el parque, sobre la reconstrucción del Stadium (js/velodromo.js)
import * as THREE from 'three';
import { POSES, acota, equipo, mezcla, pelota } from './munecos.js';
import { ROPA, golazo } from './jugadas.js';

const VIEJAS = {
  // 1973: de rojo, el 1 a 0 a Boca con el gol del Documento Ibáñez
  rojo: g => { const a = new THREE.Group(); a.position.set(0, .09, -50.5); g.add(a); return golazo(a, { nuestros: ROPA.roja, goleador: { ...ROPA.roja, numero: 9 }, rivales: ROPA.boca, arquero: { c: '#3c8f5a', manga: '#3c8f5a', corto: '#17181c' }, desde: [-4, 11], tiro: 2.5, festejo: [-7, 14] }); },
  // 1976: el Trinche Carlovich tira un caño
  dificil: g => { const T = equipo(g, 1, { ...ROPA.nacionales, numero: 5, pelo: '#4a3423', rulos: true }), R = equipo(g, 3, { c: '#e9e6dc', manga: '#e9e6dc', corto: '#2a2d38', media: '#e9e6dc' }), L = equipo(g, 3, ROPA.nacionales), b = pelota(g), X = -4;
    return t => { const q = Math.max(0, t - .5) % 7.5, y = .09, z = 16 - q * 2.55, cz = 9; // va hacia -z; el rival espera en cz
      const paso = acota((q - 2) / 1.5), lado = Math.sin(paso * Math.PI) * 1.15, enganche = q < 2 ? Math.sin(q * 3) * .16 : 0; T.poner(0, X + lado, y, z, Math.PI - Math.cos(paso * Math.PI) * (paso > 0 && paso < 1 ? .5 : 0), POSES.correr, t * 9.5, .75); T.listo();
      const bz = q < 1.75 ? z - .75 - Math.abs(Math.sin(q * 4.4)) * .35 : Math.max(z - .8 - Math.abs(Math.sin(q * 4.4)) * .4, cz - 3.6) > cz - 3.5 ? mezcla(16 - 1.75 * 2.55 - 1.1, cz - 3.6, acota((q - 1.75) / .85)) : z - .8 - Math.abs(Math.sin(q * 4.4)) * .35; b.position.set(X + enganche * (1 - paso), y + .13, bz); b.rotation.x = -t * 9;
      R.poner(0, X, y, cz, q < 2.7 ? 0 : Math.PI * acota((q - 2.7) / .5), q < 2.9 ? POSES.abierto : POSES.lamento, t); [[-9, -1.5], [2.5, -5]].forEach(([x, w], i) => R.poner(i + 1, x + (X - x) * .1 * q * .3, y, w, Math.atan2(X - x, z - w), POSES.arquero, t)); R.listo(); [[-13, 6], [4.5, 7], [-8.5, 14]].forEach(([x, w], i) => L.poner(i, x, y, w - q * 1.6, Math.PI, POSES.correr, t * 8.5 + i * 2, .65)); L.listo(); }; },
  // 1979: Figueroa lo da vuelta y Maradona se agarra la cabeza
  maradona: g => { const a = new THREE.Group(); a.position.set(0, .09, -50.5); g.add(a); return golazo(a, { nuestros: ROPA.nacionales, goleador: { ...ROPA.nacionales, numero: 9 }, rivales: ROPA.argentinos, arquero: { c: '#3b3f4a', manga: '#3b3f4a', corto: '#17181c' }, desde: [-3.5, 11], tiro: 2.5, festejo: [-8, 12], abatido: { ...ROPA.argentinos, numero: 10, rulos: true, pelo: '#15100d', piel: '#c58f68' } }); },
};
export function crearViejas(st) {
  const listas = new Map(); let activa = '';
  return {
    tiene: k => k in VIEJAS,
    // k: la escena que se ve ahora, o nada
    cuadro(k, dt) {
      if (activa !== k) { const v = listas.get(activa); if (v) v.g.visible = false; activa = k; if (k && !listas.has(k)) { const g = new THREE.Group(); st.escena.add(g); listas.set(k, { g, mover: VIEJAS[k](g), t: 0 }); } const e = listas.get(k); if (e) { e.g.visible = true; e.t = dt < 0 ? 6 : 0; } }
      const e = listas.get(k); if (e) { e.t += Math.max(0, dt); e.mover(e.t); }
    },
  };
}

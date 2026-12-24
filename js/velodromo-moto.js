// «Correr en la pista»: una vuelta en moto por el velódromo, con la rampa de Gaudino. Usa la escena de js/velodromo.js.
// En las curvas la velocidad tira para afuera y el peralte aguanta una parte: el resto hay que corregirlo.
import { enPista, LARGO, PISTA } from './velodromo.js';

const GUARDA = 'velodromo-moto';
const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDA)) || {}; } catch { return {}; } };
const reloj = s => s == null ? '–' : `${s.toFixed(1).replace('.', ',')} s`;

export function crearMoto(st, { panel, alAvisar }) {
  const $ = n => panel.querySelector(`[data-ver="${n}"]`), V = st.THREE.Vector3, marcas = leer(), P = {}, Q = {}, pose = { pos: new V(), q: new st.THREE.Quaternion(), f: 1, px: 0, py: 0 }, mira = new V(), arriba = new V(0, 1, 0), M = new st.THREE.Matrix4();
  let s, u, v, dobla, giro, alt, va, aire, desde, t0, corre = false, primero, temblor;
  const teclas = { gas: false, freno: false, afuera: false, adentro: false };
  const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify(marcas)); } catch {} };
  const pintar = () => { $('mejor').textContent = reloj(marcas.vuelta); $('salto').textContent = marcas.salto ? `${marcas.salto} m` : '–'; };
  function empezar() { s = LARGO - 14; u = .3; v = 0; dobla = giro = alt = va = temblor = 0; aire = false; t0 = null; primero = true; corre = true; for (const k in teclas) teclas[k] = false; st.moto.libre = true; st.moto.visible = true; $('vuelta').textContent = '–'; pintar(); }
  function salir() { corre = false; st.moto.libre = false; st.moto.visible = false; }

  function cuadro(dt, w, h) {
    dt = Math.min(dt, .04); const g = 9.8, antes = s, R = st.RAMPA; enPista(s, u, P);
    const gas = teclas.gas, quiere = (teclas.afuera ? 1 : 0) - (teclas.adentro ? 1 : 0); dobla += (quiere - dobla) * Math.min(1, dt * 7);
    if (!aire) {
      v += (gas ? 8.2 * (1 - v / 33) : -1.4 - v * v * .0012) * dt - (teclas.freno ? 12 * dt : 0); v = Math.max(0, v);
      if (u <= 0 && v > 9) v -= 14 * dt;                                     // se fue al pasto
      const pide = v * v / ((PISTA.R + u * PISTA.W) * g), agarre = .5, tira = P.e > .4 ? Math.max(0, pide - P.pend - agarre) * .42 - (v < 7 ? P.pend * .25 : 0) : 0;
      u += (dobla * .62 * Math.min(1, v / 7) + tira) * dt;
      if (u > .93) { u = .93; if (dobla > 0 || tira > .02) { v *= .8; dobla = -1; temblor = 1; } }   // roza la baranda: pierde velocidad y rebota
      if (u < -.12) u = -.12;
    } else { va -= 13 * dt; alt += va * dt; u += dobla * .25 * dt; u = Math.max(0, Math.min(.93, u)); }
    s += v * dt * (P.e > .5 ? (PISTA.R + .5 * PISTA.W) / (PISTA.R + u * PISTA.W) : 1);
    // la rampa: se sube, y al final se vuela
    const a0 = antes % LARGO, a1 = s % LARGO, sobre = u > R.u0 - .04 && u < R.u1 + .04, sub = a1 - R.s; let cab = 0;
    if (!aire && sobre && sub > 0 && sub < R.l) { alt = R.h * sub / R.l; cab = -.24; } else if (!aire && sobre && a0 < R.s + R.l && a0 > R.s && sub >= R.l) { aire = true; va = v * R.h / R.l; alt = R.h; desde = s; } else if (!aire) alt = 0;
    if (aire) { cab = Math.max(-.24, Math.min(.3, -va * .035)); if (alt <= 0 && va < 0) { aire = false; alt = 0; temblor = 1; const m = Math.round(s - desde), record = m > (marcas.salto || 0); if (m > 2) { if (record) { marcas.salto = m; guardar(); pintar(); } alAvisar(record ? `¡Salto de ${m} metros! Es tu mejor marca` : `Salto de ${m} metros`); } } }
    // la vuelta se cuenta de meta a meta, frente a la tribuna
    if (a1 < a0) { const ya = st.reloj.value; if (t0 != null) { const d = ya - t0, record = !marcas.vuelta || d < marcas.vuelta; $('vuelta').textContent = reloj(d); if (record) { marcas.vuelta = Math.round(d * 10) / 10; guardar(); pintar(); } alAvisar(record ? `${reloj(d)}: tu mejor vuelta` : `Vuelta en ${reloj(d)}`); } t0 = ya; }
    if (t0 != null) $('tiempo').textContent = reloj(st.reloj.value - t0); else $('tiempo').textContent = reloj(0);
    $('km').textContent = Math.round(v * 3.6);
    giro += ((aire ? 0 : dobla * .16 * Math.min(1, v / 10) - (P.e > .4 ? Math.min(.3, v * v / 4200) : 0)) - giro) * Math.min(1, dt * 6);
    st.alSuelo(s, u, giro, alt, st.moto.matrix, cab);
    // la cámara va atrás y un poco arriba, y mira hacia adonde dobla la pista
    enPista(s - 6.2, Math.min(u, .1 + u * .72), P);   // sin meterse entre la gente del borde
    enPista(s + 9, u * .85 + .05, Q); temblor *= Math.exp(-dt * 5); const te = window.SUAVE === 'auto' ? 0 : temblor;
    const ojo = new V(P.x - P.ox * .5, P.y + 2.15 + alt * .7 + Math.sin(st.reloj.value * 60) * .05 * te, P.z - P.oz * .5), k = primero ? 1 : 1 - Math.exp(-dt * 9); pose.pos.lerp(ojo, k); mira.lerp(new V(Q.x, Q.y + 1 + alt * .5, Q.z), k); primero = false;
    arriba.set(-P.ox * P.pend * .35, 1, -P.oz * P.pend * .35).normalize(); pose.q.setFromRotationMatrix(M.lookAt(pose.pos, mira, arriba));
    pose.f = Math.min(h, w * 1.3) / 2 / Math.tan((56 + v * .75) * Math.PI / 360); pose.px = w / 2; pose.py = h * .54; return pose;
  }
  return { empezar, salir, cuadro, teclas, get corre() { return corre; }, get v() { return v || 0; } };
}

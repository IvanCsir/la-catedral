// La ropa de cada año y el gol, para js/escenas.js y js/escenas-viejas.js
import * as THREE from 'three';
import { POSES, acota, equipo, llega, mezcla, pelota, pique, suave } from './munecos.js';

const marino = { manga: '#1d2a5c', corto: '#1d2a5c', media: '#1d2a5c' };
export const ROPA = {
  nacionales: { c: 'nacionales' }, marino: { c: 'marino', ...marino }, marino07: { c: 'marino', ...marino, corto: '#f4f4f0' }, marino90: { c: 'marino90', ...marino, corto: '#f4f4f0' }, marino99: { c: 'marino', ...marino }, blanca: { c: 'blanca', manga: '#f4f5f7', corto: '#1d2a5c', media: '#f4f5f7' }, roja: { c: 'roja', manga: '#c2202c' },
  river: { c: 'river', manga: '#f5f5f2', corto: '#17181c', media: '#f5f5f2' }, argentinos: { c: 'argentinos', manga: '#cf2230', corto: '#f4f4f0', media: '#f4f4f0' }, boca: { c: 'boca', manga: '#1c3a86', corto: '#1c3a86', media: '#1c3a86' }, huracan: { c: 'huracan', manga: '#f5f5f2', corto: '#f5f5f2', media: '#f5f5f2' }, brown: { c: 'brown', manga: '#f5f5f2', corto: '#2b55b8', media: '#f5f5f2' }, almirante: { c: 'almirante', manga: '#e0b92c', corto: '#17181c', media: '#17181c' }, gimnasia: { c: 'gimnasia', manga: '#f3f3ef', corto: '#17181c', media: '#17181c' }, flu: { c: 'flu', manga: '#7b1836', corto: '#f4f4f0', media: '#f4f4f0' },
};

// de a hasta b a paso de hombre: arranca, corre y frena. Devuelve x, z y cuánto lleva hecho
export const tramo = (t, t0, [x0, z0], [x1, z1], vel = 5.4) => { const k = llega(acota((t - t0) / (Math.hypot(x1 - x0, z1 - z0) / vel + .5))); return [mezcla(x0, x1, k), mezcla(z0, z1, k), k]; };
export const mira = (x, z, a, c) => Math.atan2(a - x, c - z);
// el lugar de cada uno en el montón: el i de n, alrededor de (x, z)
export const monton = (i, n, x, z, r = 1.15) => { const afuera = n > 6 && i % 2, a = i / n * Math.PI * 2 + .4; return [x + Math.sin(a) * (r + (afuera ? .75 : 0)), z + Math.cos(a) * (r + (afuera ? .7 : 0))]; };

// el arco está en z=0 y se ataca hacia -z. Encara con la pelota al pie, le pega, entra, y los compañeros corren a abrazarlo.
// Al final todos vuelven trotando a su lugar, así la jugada se repite sin cortes. red: el arco de munecos.js, para que la pelota la infle
export function golazo(padre, { nuestros, goleador = nuestros, rivales, arquero, desde: [dx, dz], tiro, festejo: [fx, fz], n = 7, dura = 26, bola, abatido, red }) {
  const g = new THREE.Group(); padre.add(g); const D = equipo(g, 1, { ...goleador, pelo: '#1a120d' }), L = equipo(g, n, nuestros), R = equipo(g, 4, rivales), A = equipo(g, 1, { media: '#17181c', ...arquero }), X = abatido && equipo(g, 1, abatido), b = pelota(g, bola), s = dx < 0 ? -1 : 1;
  const corre = 2.5, pega = corre + .18, entra = pega + .5, vuelve = dura - 9, S = [dx + s * 4, dz + 12.5], ax = dx * .16, v = tiro < 0 ? -1 : 1; let antes = false;
  const L0 = Array.from({ length: n }, (_, i) => [dx - s * (3 + i * 2.6 % 17), dz + 9 + i * 3.3 % 12]), L1 = L0.map(([x, z], i) => [x + s * (.6 + i % 3 * .5), z - 6.5 - i % 3]), R1 = [[dx - s * 1.7, dz + .5], [dx - s * 4.6, dz - 4.2], [dx - s * .4, dz + 4.8], [dx - s * 8, dz - 2.4]], R0 = [[dx + s * .6, dz + 7.4], [dx - s * 5, dz + 1], [dx + s * 1.2, dz + 13.6], [dx - s * 9, dz + 5]];
  const f = T => {
    const t = Math.max(0, T - .7) % dura, c = t - entra, k = acota(t / corre), q = k * k * (1.6 - .6 * k); f.gol = c > 0 && t < vuelve + 1;
    // el que lo hace
    const F0 = [dx - s * .3, dz - 1.1]; let P;
    if (t < corre) { P = [mezcla(S[0], dx, q), mezcla(S[1], dz, q)]; D.poner(0, P[0], 0, P[1], mira(...S, dx, dz), POSES.correr); }
    else if (c < .12) { const u = suave(0, 1, (t - corre) / (entra + .12 - corre)); P = [mezcla(dx, F0[0], u), mezcla(dz, F0[1], u)]; D.poner(0, P[0], 0, P[1], mira(dx, dz, tiro, 0), POSES.patear, (t - corre) / .36, s); }
    else if (t < vuelve) { const [x, z, u] = tramo(t, entra + .12, F0, [fx, fz], 5.6); P = [x, z]; D.poner(0, x, 0, z, u < 1 ? 0 : .1, u < 1 ? POSES.gritar : POSES.saltar, t, 0, .2); }
    else { const [x, z, u] = tramo(t, vuelve + .3, [fx, fz], S, 3.2); P = [x, z]; D.poner(0, x, 0, z, u < 1 ? .1 : mira(...S, dx, dz), POSES.correr); } D.listo();
    // la pelota: a los toques, el remate con comba, la red y de vuelta al medio
    if (t < pega) { const toque = Math.abs(Math.sin(t * 4.6)) * .55 * acota(t * 1.2) * (1 - suave(.8, 1, k)); const h = Math.hypot(S[0] - dx, S[1] - dz); b.ir(P[0] - (S[0] - dx) / h * (.45 + toque) - s * .06, .12, P[1] - (S[1] - dz) / h * (.45 + toque)); f.B = [b.position.x, b.position.z]; }
    else if (c < 0) { const u = (t - pega) / .5, B = f.B || [dx, dz]; b.ir(mezcla(B[0], tiro, u) + s * Math.sin(u * Math.PI) * .45, mezcla(.12, 1.35, u) + Math.sin(u * Math.PI) * .5, mezcla(B[1], -1.75, u)); }
    else { const w = acota(c / .6), z = -1.75 - Math.sin(w * Math.PI) * .4 + w * .45, u = llega(acota((t - vuelve - .6) / 5.6)); b.ir(mezcla(tiro, S[0] - s * .2, u), pique(1.35, c), mezcla(z, S[1] - .45, u)); }
    if (c > 0 && c < 1 && !antes) red?.golpe(tiro, 1.35); antes = c > 0 && c < 1;
    // los compañeros acompañan la jugada, se abalanzan y vuelven
    for (let i = 0; i < n; i++) { const a = L0[i], m = L1[i], h = monton(i, n, fx, fz), t1 = entra + .25 + i % 4 * .13; let x, z, u; if (t < t1) { [x, z] = tramo(t, .1 + i * .07, a, m, 4.6); L.poner(i, x, 0, z, mira(x, z, dx, dz - 6), POSES.correr); } else if (t < vuelve + i * .12) { const [mx, mz] = tramo(t1, .1 + i * .07, a, m, 4.6); [x, z, u] = tramo(t, t1, [mx, mz], h, 5.8 + i % 3 * .4); L.poner(i, x, 0, z, u < 1 ? 0 : mira(...h, fx, fz), u < 1 ? POSES.gritar : i % 5 === 4 ? POSES.saltar : POSES.abrazo, t, i); } else { [x, z, u] = tramo(t, vuelve + i * .12, h, a, 3.6); L.poner(i, x, 0, z, u < 1 ? 0 : mira(...a, dx, dz), POSES.correr); } } L.listo();
    // los que marcan: lo corren hasta el remate y después se lamentan
    for (let i = 0; i < 4; i++) { let x, z; if (t < vuelve + 1) { [x, z] = tramo(t, .15 + i * .1, R0[i], R1[i], 5); const ya = c > .15 + i * .2; R.poner(i, x, 0, z, ya ? mira(x, z, i % 2 ? tiro : fx * .3, i % 2 ? 0 : 30) : mira(x, z, b.position.x, b.position.z), ya ? i % 2 ? POSES.jarra : POSES.lamento : POSES.correr, t, i); } else { [x, z] = tramo(t, vuelve + 1, R1[i], R0[i], 2.6); R.poner(i, x, 0, z, mira(...R0[i], ...S), POSES.caminar); } } R.listo();
    // el arquero: achica, vuela tarde y se queda mirando la red
    const w = acota((t - pega - .06) / .62), sale = suave(0, corre, t) * .9; if (w <= 0) A.poner(0, ax, 0, .4 + sale, mira(ax, 0, b.position.x, b.position.z) * .6, POSES.arquero, t); else if (c < 1.7) A.poner(0, ax + v * w * 1.05, 0, 1.3 - w * .3, 0, POSES.volar, w, v, .42); else { const [x, z, u] = tramo(t, vuelve + 1.2, [ax + v * 1.05, 1], [ax, .4], 1.6); A.poner(0, x, 0, z, u >= 1 ? mira(ax, 0, ...S) * .6 : .35, u > 0 ? u < 1 ? POSES.caminar : POSES.arquero : POSES.lamento, t); } A.listo();
    if (X) { const x = dx - s * 8.6, z = dz + 6; X.poner(0, x, 0, z, c > 0 && t < vuelve ? mira(x, z, fx + 6 * s, fz + 14) : mira(x, z, b.position.x, b.position.z), c > .4 && t < vuelve + 2 ? POSES.lamento : POSES.jarra, t); X.listo(); }
  };
  f.grupo = g; return f;
}

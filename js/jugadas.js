// La ropa de cada año y el gol, para js/escenas.js y js/escenas-viejas.js
import * as THREE from 'three';
import { POSES, acota, equipo, mezcla, pelota } from './munecos.js';

const marino = { manga: '#1d2a5c', corto: '#1d2a5c', media: '#1d2a5c' };
export const ROPA = {
  nacionales: { c: 'nacionales' }, marino: { c: 'marino', ...marino }, marino07: { c: 'marino', ...marino, corto: '#f4f4f0' }, marino90: { c: 'marino90', ...marino, corto: '#f4f4f0' }, marino99: { c: 'marino', ...marino }, blanca: { c: 'blanca', manga: '#f4f5f7', corto: '#1d2a5c', media: '#f4f5f7' }, roja: { c: 'roja', manga: '#c2202c' },
  river: { c: 'river', manga: '#f5f5f2', corto: '#17181c', media: '#f5f5f2' }, argentinos: { c: 'argentinos', manga: '#cf2230', corto: '#f4f4f0', media: '#f4f4f0' }, boca: { c: 'boca', manga: '#1c3a86', corto: '#1c3a86', media: '#1c3a86' }, huracan: { c: 'huracan', manga: '#f5f5f2', corto: '#f5f5f2', media: '#f5f5f2' }, brown: { c: 'brown', manga: '#f5f5f2', corto: '#2b55b8', media: '#f5f5f2' }, almirante: { c: 'almirante', manga: '#e0b92c', corto: '#17181c', media: '#17181c' }, gimnasia: { c: 'gimnasia', manga: '#f3f3ef', corto: '#17181c', media: '#17181c' }, flu: { c: 'flu', manga: '#7b1836', corto: '#f4f4f0', media: '#f4f4f0' },
};

// el arco está en z=0 y se ataca hacia -z. Corre, le pega, entra y lo gritan todos; cada `dura` segundos vuelve a pasar
export function golazo(padre, { nuestros, goleador = nuestros, rivales, arquero, desde: [dx, dz], tiro, festejo: [fx, fz], n = 7, dura = 19, bola = 0xf6f6f2, abatido }) {
  const g = new THREE.Group(); padre.add(g); const D = equipo(g, 1, { ...goleador, pelo: '#1a120d' }), L = equipo(g, n, nuestros), R = equipo(g, 4, rivales), A = equipo(g, 1, { media: '#17181c', ...arquero }), X = abatido && equipo(g, 1, abatido), b = pelota(g, bola), s = dx < 0 ? -1 : 1, corre = 1.7, pega = corre + .16;
  const L0 = Array.from({ length: n }, (_, i) => [dx - s * (3 + i * 2.6 % 17), dz + 2 + i * 3.3 % 12]), R0 = [[dx - s * 2.6, dz + .6], [dx - s * 5.5, dz - 4], [dx + s * 3.2, dz + 3.4], [dx - s * 9, dz - 2]], mira = (x, z, a, c) => Math.atan2(a - x, c - z);
  const f = T => {
    const t = Math.max(0, T - .7) % dura, u = acota((t - pega) / .5), c = t - pega - .5; f.gol = c > 0;
    // la pelota
    if (t < pega) { const k = acota(t / corre); b.position.set(mezcla(dx + s * 3.4, dx, k) - s * .1, .13, mezcla(dz + 10, dz, k) - .55 - Math.abs(Math.sin(t * 5)) * .5 * (1 - k)); } else b.position.set(mezcla(dx, tiro, u) + (c > 0 ? 0 : 0), c > 0 ? Math.max(.13, 1.35 - 5 * c * c) : mezcla(.13, 1.35, u) + Math.sin(u * Math.PI) * .45, c > 0 ? -1.75 + Math.min(.5, c * .5) : mezcla(dz - .5, -1.75, u)); b.rotation.x = -t * 12 * (c > 1 ? 0 : 1);
    // el que lo hace: corre, patea y se va a festejar
    const vuela = c + .1, lejos = Math.hypot(fx - dx, fz - dz) / 6.2, kf = acota(vuela / lejos);
    if (t < corre) { const k = t / corre; D.poner(0, mezcla(dx + s * 3.4, dx, k), 0, mezcla(dz + 10, dz, k), mira(dx + s * 3.4, dz + 10, dx, dz), POSES.correr, t * 11.5); } else if (vuela < 0) D.poner(0, dx, 0, dz, mira(dx, dz, tiro, 0), POSES.patear, (t - corre) / .36, s); else D.poner(0, mezcla(dx, fx, kf), 0, mezcla(dz, fz, kf), kf < 1 ? mira(dx, dz, fx, fz) : .1, kf < 1 ? POSES.gritar : POSES.saltar, kf < 1 ? t * 11 : t, 0, .25);
    D.listo();
    L0.forEach(([x, z], i) => { const a = (i + .5) / n * 6.28, tx = fx + Math.sin(a) * (1.25 + i % 2 * .55), tz = fz + Math.cos(a) * (1.1 + i % 2 * .5) - .3, k = acota((c - .3 - i * .08) / (1.2 + Math.hypot(tx - x, tz - z) / 6.5)), q = Math.min(t, pega + .5), X0 = x, Z0 = z + 5 - q * 1.7; L.poner(i, mezcla(X0, tx, k), 0, mezcla(Z0, tz, k), k >= 1 ? mira(tx, tz, fx, fz) : k > 0 ? mira(X0, Z0, tx, tz) : mira(X0, Z0, dx, dz - 6), k >= 1 ? POSES.saltar : k > 0 ? POSES.gritar : c > 0 ? POSES.saltar : POSES.correr, k >= 1 ? t : t * (k > 0 ? 10.5 : 8) + i, k >= 1 ? i : k > 0 ? i : c > 0 ? .1 : .7); }); L.listo();
    R0.forEach(([x, z], i) => { const q = Math.min(t, pega) / pega, X1 = mezcla(x + s * 2, x, q), Z1 = mezcla(z + 7, z, q); R.poner(i, X1, 0, Z1, mira(X1, Z1, t < pega ? b.position.x : 0, t < pega ? b.position.z : -4) + (c > 2 ? i * .9 : 0), t < pega ? POSES.correr : i % 2 ? POSES.jarra : POSES.lamento, t < pega ? t * 11 + i : t, t < pega ? .95 : i); }); R.listo();
    const w = acota((t - pega - .08) / .6), v = tiro < 0 ? -1 : 1; if (w <= 0) A.poner(0, dx * .16, 0, .5, 0, POSES.arquero, t); else if (c > 2.4) A.poner(0, dx * .16 + v * .9, 0, .6, .4, POSES.lamento, t); else A.poner(0, dx * .16 + v * w * .95, 0, .4, 0, POSES.volar, w, v, .4); A.listo();
    if (X) { const x = dx - s * 8.6, z = dz + 6; X.poner(0, x, 0, z, c > 0 ? mira(x, z, fx + 6 * s, fz + 14) : mira(x, z, b.position.x, b.position.z), c > .4 ? POSES.lamento : POSES.jarra, t); X.listo(); }
  };
  f.grupo = g; return f;
}

// Cose las camisetas: corta los moldes de frente y espalda, los une por las costuras,
// simula la caída de la tela sobre un maniquí y guarda la malla en camisetas/moldes/.
//   node scripts/camisetas/coser.mjs            todos los moldes
//   node scripts/camisetas/coser.mjs entallada-v  uno solo
// Medidas en centímetros. Y hacia arriba; el cero es el punto más alto del hombro.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { MOLDES, contorno, triangular } from '../../js/camiseta-moldes.js';

const SALIDA = new URL('../../camisetas/moldes/', import.meta.url);
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mezcla = (a, b, t) => a + (b - a) * t;
const entre = (x, a, b) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const t = entre((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- El maniquí, como distancia con signo ---------- */
const TORSO = [ // y, medio ancho, media profundidad
  [4, 6, 6], [-2, 9.5, 7], [-7, 16, 8.6], [-14, 19.6, 9.8], [-24, 20.6, 10.4], [-40, 19.3, 9.4], [-54, 19.9, 9.6], [-80, 21, 10]];
function torso(x, y, z) {
  let i = 0;
  while (i < TORSO.length - 2 && y < TORSO[i + 1][0]) i++;
  const [y0, a0, b0] = TORSO[i], [y1, a1, b1] = TORSO[i + 1], t = suave(0, 1, entre((y - y0) / (y1 - y0), 0, 1));
  const a = mezcla(a0, a1, t), b = mezcla(b0, b1, t);
  const k = Math.hypot(x / a, z / b);
  if (k < 1e-4) return -Math.min(a, b);
  const g = Math.hypot(x / (a * a), z / (b * b)); // distancia de primer orden a la elipse
  return (k - 1) * k / g;
}
function capsula(px, py, pz, ax, ay, az, bx, by, bz, ra, rb) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const h = entre(((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return Math.hypot(px - ax - dx * h, py - ay - dy * h, pz - az - dz * h) - mezcla(ra, rb, h);
}
const unir = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };

// pose: cuánto se corrió la cadera y giró el torso (0 a 1); de esos tirones salen los pliegues en diagonal
function maniqui(angulo, { codo = .1, flaco = 1 }, pose = 0) {
  const c = Math.cos(angulo), s = Math.sin(angulo);
  const hx = 18.6, hy = -7.2, hz = -.6;
  const ex = hx + c * 30, ey = hy - s * 30, ez = hz + 1;
  const c2 = Math.cos(angulo + codo), s2 = Math.sin(angulo + codo);
  const mx = ex + c2 * 34, my = ey - s2 * 34, mz = ez + 5;
  return (x, y, z) => {
    const X = Math.abs(x), b = suave(-12, -62, y) * pose, g = .16 * b, xc = x - 1.9 * b;
    let d = torso(Math.abs(xc * Math.cos(g) - z * Math.sin(g)), y, xc * Math.sin(g) + z * Math.cos(g));
    d = unir(d, capsula(X, y, z, 4, -3.6, -1.2, hx, hy + .3, hz, 4.2, 5.4), 4);
    d = unir(d, capsula(X, y, z, 0, -8, -1.6, 0, 12, 0, 6.1, 5.8), 3);
    d = unir(d, capsula(X, y, z, hx, hy, hz, ex, ey, ez, 5.5, 4.7 * flaco), 1.6);
    d = unir(d, capsula(X, y, z, ex, ey, ez, mx, my, mz, 4.7 * flaco, 3.2 * flaco), 3);
    return d;
  };
}

/* ---------- La tela ---------- */
function coser(m) {
  const rnd = azar(m.semilla || 7), H = m.paso || .62;
  const { costuras, frente, espalda } = contorno(m, H);
  // vértices: las costuras se comparten entre frente y espalda
  const P = [], lado = [];
  const pos2 = [];
  const agregar = (p, l) => { P.push(p); lado.push(l); return P.length - 1; };
  const compartidos = new Map();
  const clave = p => p.c || null;
  const panel = (borde, l) => {
    const t = triangular(borde, H, rnd);
    const ids = t.puntos.map(p => {
      const k = clave(p);
      if (k && compartidos.has(k)) return compartidos.get(k);
      const i = agregar(p, k ? 2 : l);
      if (k) compartidos.set(k, i);
      return i;
    });
    return { tris: t.tris.map(a => a.map(i => ids[i])), borde: borde.map((_, i) => ids[i]) };
  };
  const F = panel(frente, 0), B = panel(espalda, 1);
  const N = P.length;
  // sentido de los triángulos: hacia afuera
  const tris = [];
  const orden = (a, b, c) => (P[b].x - P[a].x) * (P[c].y - P[a].y) - (P[c].x - P[a].x) * (P[b].y - P[a].y) > 0;
  for (const [a, b, c] of F.tris) tris.push(orden(a, b, c) ? [a, b, c] : [a, c, b]);
  const nF = tris.length;
  for (const [a, b, c] of B.tris) tris.push(orden(a, b, c) ? [a, c, b] : [a, b, c]);

  const x = new Float64Array(N * 3), v = new Float64Array(N * 3), ant = new Float64Array(N * 3);
  const A0 = m.anguloManga * Math.PI / 180, A1 = (m.brazo || 57) * Math.PI / 180;
  const medio = m.pecho / 2;
  for (let i = 0; i < N; i++) {
    const p = P[i], ax = Math.abs(p.x);
    // espesor inicial: óvalo en el torso, tubo en la manga
    let z = 0;
    const lim = medio + 1;
    if (ax < lim) z = 13 * Math.sqrt(1 - (ax / lim) ** 2) * suave(1.5, -9, p.y);
    const ux = ax - 17, uy = p.y + 8.5, l = ux * Math.cos(A0) - uy * Math.sin(A0), d = Math.abs(ux * Math.sin(A0) + uy * Math.cos(A0));
    if (l > 0 && d < 10) z = Math.max(z, 7.5 * Math.sqrt(1 - (d / 10) ** 2));
    z = Math.max(z, 5 * suave(12, 0, ax) * suave(3, -6, p.y));
    x[i * 3] = p.x; x[i * 3 + 1] = p.y + 2.5; x[i * 3 + 2] = lado[i] === 2 ? 0 : lado[i] ? -z - .3 : z + .3;
  }
  // restricciones: hilos (aristas) y flexión (vértices opuestos)
  const ar = new Map(), K = (a, b) => a < b ? a * N + b : b * N + a;
  for (const t of tris) for (let i = 0; i < 3; i++) {
    const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3], k = K(a, b);
    if (!ar.has(k)) ar.set(k, [a, b, []]);
    ar.get(k)[2].push(c);
  }
  const ruido = campo(rnd), CA = [], CB = [], L = [], C = [];
  const arruga = m.arruga ?? .012;
  const largo = (a, b) => Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y);
  const lista = [...ar.values()];
  for (let i = lista.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0;[lista[i], lista[j]] = [lista[j], lista[i]]; }
  for (const [a, b] of lista) {
    const mx = (P[a].x + P[b].x) / 2, my = (P[a].y + P[b].y) / 2;
    CA.push(a); CB.push(b); L.push(largo(a, b) * (1 + arruga * (ruido(mx * .16 + (lado[a] === 1 || lado[b] === 1 ? 50 : 0), my * .16) + .8 * ruido(mx * .45 + 90, my * .3)))); C.push(0);
  }
  for (const [a, b, op] of lista) if (op.length === 2) {
    // largo desplegado de los dos opuestos
    const e = largo(a, b), alt = c => Math.abs((P[b].x - P[a].x) * (P[c].y - P[a].y) - (P[b].y - P[a].y) * (P[c].x - P[a].x)) / e;
    const pie = c => ((P[c].x - P[a].x) * (P[b].x - P[a].x) + (P[c].y - P[a].y) * (P[b].y - P[a].y)) / e;
    CA.push(op[0]); CB.push(op[1]); L.push(Math.hypot(alt(op[0]) + alt(op[1]), pie(op[0]) - pie(op[1]))); C.push(m.flexion || 6e-6);
  }
  // los puños, el cuello y el ruedo llevan doble tela: ahí la flexión es más firme
  const nC = CA.length, cA = Int32Array.from(CA), cB = Int32Array.from(CB), cL = Float64Array.from(L), cC = Float64Array.from(C);
  const firme = new Uint8Array(N);
  const cuelloF = new Set();
  for (const pan of [[F, frente], [B, espalda]]) pan[1].forEach((p, i) => { if (p.t !== 'costura') firme[pan[0].borde[i]] = 1; if (p.t === 'cuello') cuelloF.add(pan[0].borde[i]); });
  for (let c = 0; c < nC; c++) if (cC[c] && (firme[cA[c]] || firme[cB[c]])) cC[c] *= .12;

  const PASOS = m.cuadros || 150, SUB = 16, dt = 1 / 60 / SUB, esp = .22;
  for (let q = 0; q < PASOS; q++) {
    const t = suave(0, PASOS * .55, q), sd = maniqui(mezcla(A0, A1, t), m, m.pose * suave(PASOS * .3, PASOS * .8, q));
    const infla = suave(0, 25, q), freno = q < PASOS * .7 ? .9988 : .994;
    for (let s = 0; s < SUB; s++) {
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        v[j + 1] -= 981 * dt * mezcla(.15, 1, infla);
        for (let k = 0; k < 3; k++) { v[j + k] *= freno; ant[j + k] = x[j + k]; x[j + k] += entre(v[j + k], -400, 400) * dt; }
      }
      for (let c = 0; c < nC; c++) {
        const a = cA[c] * 3, b = cB[c] * 3;
        const dx = x[a] - x[b], dy = x[a + 1] - x[b + 1], dz = x[a + 2] - x[b + 2];
        const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
        const al = cC[c] / (dt * dt), g = -(l - cL[c]) / (2 + al) / l;
        x[a] += dx * g; x[a + 1] += dy * g; x[a + 2] += dz * g;
        x[b] -= dx * g; x[b + 1] -= dy * g; x[b + 2] -= dz * g;
      }
      if (s % 2 === 1) for (let i = 0; i < N; i++) {
        const j = i * 3, X = x[j], Y = x[j + 1], Z = x[j + 2];
        const d = sd(X, Y, Z);
        if (d < esp) {
          const e = .05, gx = sd(X + e, Y, Z) - d, gy = sd(X, Y + e, Z) - d, gz = sd(X, Y, Z + e) - d, n = Math.hypot(gx, gy, gz) || 1;
          const f = esp - d;
          // roce: la tela no resbala libre sobre el cuerpo
          const mu = .35;
          x[j] += gx / n * f - (X - ant[j]) * mu; x[j + 1] += gy / n * f - (Y - ant[j + 1]) * mu; x[j + 2] += gz / n * f - (Z - ant[j + 2]) * mu;
        }
      }
      for (let j = 0; j < N * 3; j++) v[j] = (x[j] - ant[j]) / dt;
    }
    if (q % 2 === 0) separar(x, N, P, lado, H);
    if (q % 40 === 0) { let vm = 0; for (let i = 0; i < N; i++) vm += Math.hypot(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); process.stdout.write(`  ${q}/${PASOS} vel ${(vm / N).toFixed(1)}\n`); }
  }
  const sd = maniqui(A1, m, m.pose);
  const partes = { x, N, P, lado, tris, nF, F, B, frente, espalda, sd };
  return partes;
}

// ruido suave en 2D para que la tela no sea perfecta
function campo(rnd) {
  const G = new Map(), g = (i, j) => { const k = i * 7919 + j; if (!G.has(k)) G.set(k, rnd() * 2 - 1); return G.get(k); };
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = suave(0, 1, x - i), w = suave(0, 1, y - j); return mezcla(mezcla(g(i, j), g(i + 1, j), u), mezcla(g(i, j + 1), g(i + 1, j + 1), u), w); };
}

// que la tela no se atraviese a sí misma: repulsión entre vértices lejanos en el molde
function separar(x, N, P, lado, H) {
  const R = H * 1.05, celdas = new Map();
  const k = (a, b, c) => (a + 512) * 1048576 + (b + 512) * 1024 + (c + 512);
  for (let i = 0; i < N; i++) { const q = k(Math.floor(x[i * 3] / R), Math.floor(x[i * 3 + 1] / R), Math.floor(x[i * 3 + 2] / R)); let l = celdas.get(q); if (!l) celdas.set(q, l = []); l.push(i); }
  for (let i = 0; i < N; i++) {
    const X = x[i * 3], Y = x[i * 3 + 1], Z = x[i * 3 + 2], a = Math.floor(X / R), b = Math.floor(Y / R), c = Math.floor(Z / R);
    for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) for (let dc = -1; dc <= 1; dc++) {
      const l = celdas.get(k(a + da, b + db, c + dc)); if (!l) continue;
      for (const j of l) if (j > i) {
        const dx = X - x[j * 3], dy = Y - x[j * 3 + 1], dz = Z - x[j * 3 + 2], d = Math.hypot(dx, dy, dz);
        if (d >= R || d < 1e-6) continue;
        const mismo = lado[i] === lado[j] || lado[i] === 2 || lado[j] === 2;
        if (mismo && Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y) < R * 2.2) continue;
        const g = (R - d) / d * .25;
        x[i * 3] += dx * g; x[i * 3 + 1] += dy * g; x[i * 3 + 2] += dz * g;
        x[j * 3] -= dx * g; x[j * 3 + 1] -= dy * g; x[j * 3 + 2] -= dz * g;
      }
    }
  }
}

/* ---------- El cuello con solapa, apoyado sobre los hombros ---------- */
function solapa(m, c) {
  const { x, F, B, frente, espalda, sd } = c, cu = m.solapa;
  const at = i => [x[i * 3], x[i * 3 + 1], x[i * 3 + 2]];
  // vuelta completa del escote: del centro del frente, por un hombro, la espalda y el otro hombro
  const ids = [];
  const fr = F.borde.filter((_, i) => frente[i].e !== undefined).map((id, k) => ({ id, e: frente.filter(p => p.e !== undefined)[k].e }));
  const es = B.borde.filter((_, i) => espalda[i].e !== undefined).map((id, k) => ({ id, e: espalda.filter(p => p.e !== undefined)[k].e }));
  // e va de 0 (hombro izquierdo) a 1 (hombro derecho)
  fr.sort((a, b) => a.e - b.e); es.sort((a, b) => a.e - b.e);
  const med = fr.length >> 1;
  const der = fr.slice(med), izq = fr.slice(0, med + 1);
  for (const p of der) ids.push(p.id);
  for (const p of [...es].reverse()) if (ids[ids.length - 1] !== p.id) ids.push(p.id);
  for (const p of izq) if (ids[ids.length - 1] !== p.id) ids.push(p.id);
  let linea = ids.map(at);
  // parejo y suavizado
  const NS = 240, largo = [0];
  for (let i = 1; i < linea.length; i++) largo.push(largo[i - 1] + Math.hypot(...linea[i].map((v, k) => v - linea[i - 1][k])));
  const tot = largo[largo.length - 1];
  const a0 = tot * (cu.desde || 0), a1 = tot - a0;
  const muestra = d => { let i = 1; while (i < largo.length - 1 && largo[i] < d) i++; const t = (d - largo[i - 1]) / (largo[i] - largo[i - 1] || 1); return linea[i].map((v, k) => mezcla(linea[i - 1][k], v, t)); };
  let base = Array.from({ length: NS + 1 }, (_, i) => muestra(mezcla(a0, a1, i / NS)));
  for (let r = 0; r < 12; r++) base = base.map((p, i) => i && i < NS ? p.map((v, k) => v * .5 + (base[i - 1][k] + base[i + 1][k]) * .25) : p);
  const pos = [], uv = [], idx = [], NT = 26;
  const grad = (p, e = .08) => { const d = sd(...p), g = [sd(p[0] + e, p[1], p[2]) - d, sd(p[0], p[1] + e, p[2]) - d, sd(p[0], p[1], p[2] + e) - d], n = Math.hypot(...g) || 1; return [g.map(v => v / n), d]; };
  for (let i = 0; i <= NS; i++) {
    const s = i / NS, b = base[i], u = Math.abs(s - .5) * 2; // 0 en la nuca, 1 en la punta
    const fuera0 = [b[0], 0, b[2] + 1], n0 = Math.hypot(...fuera0) || 1, fuera = fuera0.map(v => v / n0);
    const pie = mezcla(cu.pie, cu.pie * (cu.pieFrente ?? .35), suave(.45, 1, u)), cae = mezcla(cu.caida, cu.punta, suave(.55, 1, u) ** 1.2);
    // pie del cuello, doblez y caída
    let p = [b[0], b[1] - .2, b[2]];
    const fila = [];
    const nPie = 7;
    for (let t = 0; t <= nPie; t++) {
      const h = t / nPie * pie;
      fila.push([[b[0] - fuera[0] * h * .12, b[1] + h, b[2] - fuera[2] * h * .12], t / nPie * pie]);
    }
    p = fila[fila.length - 1][0].slice();
    const alto = p[1];
    for (let t = 1; t <= 4; t++) { const a = t / 4 * Math.PI, r = .42; fila.push([[p[0] + fuera[0] * r * (1 - Math.cos(a)), alto + Math.sin(a) * r, p[2] + fuera[2] * r * (1 - Math.cos(a))], pie + a * r]); }
    p = fila[fila.length - 1][0].slice();
    const nCae = NT - nPie - 4, dl = cae / nCae;
    // las puntas se abren hacia los costados
    const ab = cu.abre ?? .35, haciaAfuera = Math.sign(b[0] || (s < .5 ? 1 : -1));
    for (let t = 1; t <= nCae; t++) {
      let d = [fuera[0] * .55 + haciaAfuera * ab * suave(.5, 1, u), -.95, fuera[2] * .55]; let n = Math.hypot(...d); d = d.map(v => v / n);
      p = p.map((v, k) => v + d[k] * dl);
      for (let r = 0; r < 3; r++) { const [g, dd] = grad(p), off = mezcla(1.15, .85, t / nCae); if (dd < off) p = p.map((v, k) => v + g[k] * (off - dd)); }
      const pr = fila[fila.length - 1][0], q = p.map((v, k) => v - pr[k]), nq = Math.hypot(...q); // mantener el largo
      p = pr.map((v, k) => v + q[k] / nq * dl);
      fila.push([p.slice(), pie + 1.3 + t * dl]);
    }
    for (const [q, t] of fila) { pos.push(q); uv.push([s, t]); }
  }
  // suavizar la superficie entera
  const W = NT + 1;
  for (let r = 0; r < 6; r++) { const c = pos.map(p => p.slice()); for (let i = 1; i < NS; i++) for (let t = 1; t <= NT; t++) { const k = i * W + t, v = [c[k - W], c[k + W], c[k - 1], t < NT ? c[k + 1] : c[k]]; pos[k] = pos[k].map((_, e) => c[k][e] * .5 + (v[0][e] + v[1][e] + v[2][e] + v[3][e]) * .125); } }
  for (let i = 0; i < NS; i++) for (let t = 0; t < NT; t++) { const a = i * W + t, b = a + 1, e = a + W, d = e + 1; idx.push([a, e, b], [b, e, d]); }
  const maxT = uv.reduce((a, q) => Math.max(a, q[1]), 0);
  return { pos, uv: uv.map(([s, t]) => [s, t / maxT]), idx, maxT, largo: a1 - a0 };
}

/* ---------- Guardar ---------- */
function guardar(nombre, m, c) {
  const { x, N, P, lado, tris, nF } = c;
  // las costuras se duplican: cada panel tiene su dibujo
  const pos = [], uv = [], parte = [], idx = [], mapa = new Map();
  const vert = (i, l) => { const k = i * 2 + l; if (!mapa.has(k)) { mapa.set(k, pos.length); pos.push([x[i * 3], x[i * 3 + 1], x[i * 3 + 2]]); uv.push([P[i].x, P[i].y]); parte.push(l); } return mapa.get(k); };
  // normales sobre la malla cosida, para que la costura no se marque
  const nor = new Float64Array(N * 3);
  for (const [a, b, d] of tris) {
    const u = [0, 1, 2].map(k => x[b * 3 + k] - x[a * 3 + k]), w = [0, 1, 2].map(k => x[d * 3 + k] - x[a * 3 + k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    for (const i of [a, b, d]) for (let k = 0; k < 3; k++) nor[i * 3 + k] += n[k];
  }
  const normales = [];
  tris.forEach((t, k) => idx.push(...t.map(i => vert(i, k < nF ? 0 : 1))));
  for (const [k, i] of mapa) { const j = (k >> 1) * 3, n = Math.hypot(nor[j], nor[j + 1], nor[j + 2]) || 1; normales[i] = [nor[j] / n, nor[j + 1] / n, nor[j + 2] / n]; }
  let sol = null;
  if (m.solapa) {
    sol = solapa(m, c);
    const o = pos.length, ns = sol.pos.map(() => [0, 0, 0]);
    for (const [a, b, d] of sol.idx) {
      const u = sol.pos[b].map((v, k) => v - sol.pos[a][k]), w = sol.pos[d].map((v, k) => v - sol.pos[a][k]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      for (const i of [a, b, d]) for (let k = 0; k < 3; k++) ns[i][k] += n[k];
    }
    sol.pos.forEach((p, i) => { pos.push(p); uv.push(sol.uv[i]); parte.push(2); const n = Math.hypot(...ns[i]) || 1; normales.push(ns[i].map(v => v / n)); });
    for (const t of sol.idx) idx.push(...t.map(i => i + o));
  }
  const V = pos.length, cab = Buffer.from(JSON.stringify({ v: V, i: idx.length, solapa: sol && { alto: sol.maxT, largo: sol.largo }, molde: m }));
  const b = Buffer.alloc(4 + cab.length + V * (6 + 4 + 3 + 1) + idx.length * 4 + 8);
  let o = b.writeUInt32LE(cab.length, 0); o += cab.copy(b, o);
  const q = v => Math.max(-32767, Math.min(32767, Math.round(v * 300)));
  for (const p of pos) for (const v of p) o = b.writeInt16LE(q(v), o);
  uv.forEach((p, i) => { for (const v of p) o = b.writeInt16LE(parte[i] === 2 ? Math.round(v * 32767) : q(v), o); });
  for (const n of normales) for (const v of n) o = b.writeInt8(Math.round(v * 127), o);
  for (const p of parte) o = b.writeUInt8(p, o);
  for (const i of idx) o = b.writeUInt32LE(i, o);
  fs.mkdirSync(SALIDA, { recursive: true });
  const z = zlib.gzipSync(b.subarray(0, o), { level: 9 });
  fs.writeFileSync(new URL(nombre + '.bin.gz', SALIDA), z);
  console.log(`  ${V} vértices, ${idx.length / 3} triángulos, ${(z.length / 1024).toFixed(0)} KB`);
}

const pedidos = process.argv.slice(2);
if (process.env.PRUEBA) { const [de, a, x] = JSON.parse(process.env.PRUEBA); MOLDES[a] = { ...MOLDES[de], ...x }; } // para probar medidas sin pisar los moldes
for (const [nombre, m] of Object.entries(MOLDES)) {
  if (pedidos.length && !pedidos.includes(nombre)) continue;
  const t = Date.now();
  console.log(nombre);
  guardar(nombre, m, coser(m));
  console.log(`  ${((Date.now() - t) / 1000).toFixed(0)} s`);
}

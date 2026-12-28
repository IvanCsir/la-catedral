// Los moldes de costura de las camisetas y su triangulación. Medidas en centímetros: x hacia la derecha de quien mira,
// y hacia arriba; el cero es el punto más alto del hombro. Los usan scripts/camisetas/coser.mjs (que simula la caída de la
// tela y guarda las mallas en camisetas/moldes/) y js/camiseta3d.js (que pinta encima). Si cambia una medida, hay que coser de nuevo.
// pecho: ancho de axila a axila; manga: largo desde el hombro; puno: ancho de la boca de la manga; arruga y flexion: cuánta tela
// sobra y qué tan dura es; brazo, codo y flaco: el brazo del maniquí; pose: para qué lado y cuánto corre la cadera.
const CORTES = {
  entallada: { pecho: 54.5, largo: 73, ruedo: 53.5, hombro: 21.5, caidaHombro: 4.2, manga: 23, puno: 17.5, anguloManga: 33, sisa: 25, arruga: .055, flexion: 4e-5 },
  ochentas: { pecho: 54, largo: 71, ruedo: 53, hombro: 22, caidaHombro: 4.2, manga: 21, puno: 18.5, anguloManga: 31, sisa: 25, arruga: .058, flexion: 2.5e-5 },
  ancha: { pecho: 60, largo: 77, ruedo: 60, hombro: 25, caidaHombro: 4.4, manga: 26, puno: 21.5, anguloManga: 32, sisa: 28, arruga: .06, flexion: 3e-5 },
  larga: { pecho: 57, largo: 74, ruedo: 57, hombro: 22.5, caidaHombro: 4.4, manga: 61, puno: 15, anguloManga: 47, sisa: 26, arruga: .09, flexion: 1e-5, brazo: 63, codo: .1, flaco: .85 },
};
// escote: medio ancho en el hombro, profundidad adelante y atrás, forma del frente
const ESCOTES = {
  redondo: { ancho: 8.6, frente: 8.6, atras: 2, forma: 'u' },
  v: { ancho: 8.6, frente: 13, atras: 2, forma: 'v' },
  cruzado: { ancho: 8.6, frente: 10, atras: 2, forma: 'v' },
  polo: { ancho: 8.2, frente: 14, atras: 1.6, forma: 'v', solapa: { pie: 2.6, caida: 4.6, punta: 6.4, desde: .045, abre: .3 } },
  boton: { ancho: 8, frente: 10.5, atras: 1.6, forma: 'v', solapa: { pie: 2.6, caida: 4.4, punta: 6.2, desde: .015, abre: .22 } },
  camisa: { ancho: 7.6, frente: 7.6, atras: 1.4, forma: 'u', solapa: { pie: 3, caida: 4.4, punta: 6.6, desde: .004, abre: .34, pieFrente: .8 } },
};
const junta = (c, e, semilla) => { const { solapa, ...escote } = ESCOTES[e]; return { pose: semilla % 4 === 1 ? 1.6 : -1.6, ...CORTES[c], escote, cuello: e, ...(solapa ? { solapa } : {}), semilla }; };

export const MOLDES = {
  'entallada-redondo': junta('entallada', 'redondo', 11),
  'entallada-v': junta('entallada', 'v', 23),
  'entallada-cruzado': junta('entallada', 'cruzado', 27),
  'entallada-boton': junta('entallada', 'boton', 31),
  'ochentas-redondo': junta('ochentas', 'redondo', 5),
  'ochentas-camisa': junta('ochentas', 'camisa', 37),
  'ochentas-boton': junta('ochentas', 'boton', 43),
  'ancha-redondo': junta('ancha', 'redondo', 3),
  'ancha-v': junta('ancha', 'v', 13),
  'ancha-cruzado': junta('ancha', 'cruzado', 61),
  'ancha-polo': junta('ancha', 'polo', 29),
  'larga-redondo': junta('larga', 'redondo', 53),
  'larga-v': junta('larga', 'v', 67),
  'larga-polo': junta('larga', 'polo', 71),
  'larga-camisa': junta('larga', 'camisa', 59),
};
const bez = (p0, p1, p2, p3, t) => { const u = 1 - t; return { x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x, y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y }; };
const recta = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

// Puntos y curvas del medio molde derecho. Lo usan la costura y el dibujo de la estampa.
export function puntos(m) {
  const A = m.anguloManga * Math.PI / 180, e = m.escote;
  const N = { x: e.ancho, y: 0 }, S = { x: m.hombro, y: -m.caidaHombro };
  const C1 = { x: S.x + Math.cos(A) * m.manga, y: S.y - Math.sin(A) * m.manga };
  const C2 = { x: C1.x - Math.sin(A) * m.puno, y: C1.y - Math.cos(A) * m.puno };
  const U = { x: m.pecho / 2, y: -m.sisa - 1 }, R = { x: m.ruedo / 2, y: -m.largo + 1.2 };
  return { N, S, C1, C2, U, R, A };
}
export function escoteFrente(m, t) { // t: 0 en el hombro, 1 en el centro del frente
  const e = m.escote, a = { x: e.ancho, y: 0 }, b = { x: 0, y: -e.frente };
  if (e.forma === 'u') return bez(a, { x: e.ancho * .93, y: -e.frente * .62 }, { x: e.ancho * .55, y: -e.frente }, b, t);
  if (e.forma === 'tajo') return bez(a, { x: e.ancho * .72, y: -e.frente * .34 }, { x: 1.5, y: -e.frente * .42 }, b, t);
  return bez(a, { x: e.ancho * .86, y: -e.frente * .3 }, { x: e.ancho * .36, y: -e.frente * .72 }, b, t);
}
export const escoteAtras = (m, t) => { const e = m.escote; return bez({ x: e.ancho, y: 0 }, { x: e.ancho * .8, y: -e.atras }, { x: e.ancho * .5, y: -e.atras }, { x: 0, y: -e.atras }, t); };

function muestrear(f, paso) { // parejo a lo largo de la curva
  const n = 400, q = []; let l = 0; const L = [0];
  for (let i = 0; i <= n; i++) { q.push(f(i / n)); if (i) { l += Math.hypot(q[i].x - q[i - 1].x, q[i].y - q[i - 1].y); L.push(l); } }
  const k = Math.max(2, Math.round(l / paso)), r = []; let j = 1;
  for (let i = 0; i <= k; i++) { const d = l * i / k; while (j < n && L[j] < d) j++; const t = (d - L[j - 1]) / (L[j] - L[j - 1] || 1); r.push(recta(q[j - 1], q[j], Math.min(1, t))); }
  return r;
}

export function contorno(m, H) {
  const { N, S, C1, C2, U, R } = puntos(m), h = H * .92;
  const hombro = muestrear(t => bez(N, { x: N.x + (S.x - N.x) * .4, y: S.y * .3 }, { x: S.x - 3, y: S.y + 1 }, S, t), h);
  const curvaS = muestrear(t => bez(S, { x: S.x + (C1.x - S.x) * .2, y: S.y + (C1.y - S.y) * .12 }, recta(S, C1, .5), C1, t), h);
  const arriba = [...hombro, ...curvaS.slice(1)];
  const dir = { x: C2.x - U.x, y: C2.y - U.y };
  const abajo = [...muestrear(t => bez(C2, { x: C2.x - dir.x * .5, y: C2.y - dir.y * .5 }, { x: U.x + dir.x * .12, y: U.y + dir.y * .1 }, { x: U.x + .1, y: U.y - 1.8 }, t), h),
    ...muestrear(t => bez({ x: U.x + .1, y: U.y - 1.8 }, { x: U.x - .8, y: U.y - 14 }, { x: R.x - .9, y: R.y + 20 }, R, t), h).slice(1)];
  const puno = muestrear(t => recta(C1, C2, t), h), ruedo = muestrear(t => bez(R, { x: R.x * .6, y: R.y - 1.2 }, { x: R.x * .3, y: R.y - 1.2 }, { x: 0, y: R.y - 1.2 }, t), h);
  const ef = muestrear(t => escoteFrente(m, t), h), ea = muestrear(t => escoteAtras(m, t), h);
  const esp = (l, s) => l.map((p, i) => ({ x: p.x * s, y: p.y, i }));
  const panel = esc => {
    const b = [], mete = (l, s, t, c, inv, e) => { let q = esp(l, s); if (inv) q = q.reverse(); for (const p of q) b.push({ x: p.x, y: p.y, t, ...(c ? { c: c + s + '_' + p.i } : {}), ...(e ? { e: e(p.i / (l.length - 1)) } : {}) }); };
    const cos = (l, s, c, inv) => mete(l, s, 'costura', c, inv);
    // en sentido horario desde el centro del escote hacia la derecha
    mete(esc, 1, 'cuello', null, true, t => 1 - t / 2); cos(arriba, 1, 'a', false); mete(puno, 1, 'puno', null, false); cos(abajo, 1, 'b', false); mete(ruedo, 1, 'ruedo', null, false);
    mete(ruedo, -1, 'ruedo', null, true); cos(abajo, -1, 'b', true); mete(puno, -1, 'puno', null, true); cos(arriba, -1, 'a', true); mete(esc, -1, 'cuello', null, false, t => t / 2);
    // sacar repetidos: gana el punto de costura
    const r = [];
    for (const p of b) { const u = r[r.length - 1]; if (u && Math.hypot(u.x - p.x, u.y - p.y) < 1e-6) { if (p.c && !u.c) r[r.length - 1] = { ...u, ...p }; else if (p.e !== undefined && u.e === undefined) u.e = p.e; continue; } r.push(p); }
    const a = r[0], z = r[r.length - 1]; if (Math.hypot(a.x - z.x, a.y - z.y) < 1e-6) r.pop();
    return r;
  };
  return { frente: panel(ef), espalda: panel(ea) };
}

const dentro = (pol, x, y) => { let d = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const a = pol[i], b = pol[j]; if (a.y > y !== b.y > y && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) d = !d; } return d; };

export function triangular(borde, H, rnd) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of borde) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const cel = new Map(), k = (a, b) => a * 4096 + b;
  for (const p of borde) { const q = k(Math.floor((p.x - x0) / H), Math.floor((p.y - y0) / H)); if (!cel.has(q)) cel.set(q, []); cel.get(q).push(p); }
  const cerca = (x, y) => { const a = Math.floor((x - x0) / H), b = Math.floor((y - y0) / H); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of cel.get(k(a + i, b + j)) || []) if (Math.hypot(p.x - x, p.y - y) < H * .62) return true; return false; };
  const pts = borde.map(p => p), alto = H * .866;
  let f = 0;
  for (let y = y0 + alto / 2; y < y1; y += alto, f++) for (let x = x0 + (f & 1 ? H / 2 : 0); x < x1; x += H) {
    const X = x + (rnd() - .5) * H * .22, Y = y + (rnd() - .5) * H * .22;
    if (dentro(borde, X, Y) && !cerca(X, Y)) pts.push({ x: X, y: Y });
  }
  const t = delaunay(pts);
  return { puntos: pts, tris: t.filter(([a, b, c]) => dentro(borde, (pts[a].x + pts[b].x + pts[c].x) / 3, (pts[a].y + pts[b].y + pts[c].y) / 3)) };
}

// Delaunay incremental (Bowyer-Watson) caminando de triángulo en triángulo
function delaunay(P) {
  const n = P.length, Q = P.map(p => [p.x, p.y]); Q.push([-1e4, -1e4], [1e4, -1e4], [0, 1e4]);
  const T = [], V = []; // T: vértices; V: vecino opuesto a cada vértice
  const nuevo = (a, b, c) => { T.push([a, b, c]); V.push([-1, -1, -1]); return T.length - 1; };
  nuevo(n, n + 1, n + 2);
  const cruz = (a, b, p) => (Q[b][0] - Q[a][0]) * (Q[p][1] - Q[a][1]) - (Q[b][1] - Q[a][1]) * (Q[p][0] - Q[a][0]);
  const enCirc = (t, p) => {
    const [a, b, c] = T[t], x = Q[p][0], y = Q[p][1], ax = Q[a][0] - x, ay = Q[a][1] - y, bx = Q[b][0] - x, by = Q[b][1] - y, cx = Q[c][0] - x, cy = Q[c][1] - y;
    return (ax * ax + ay * ay) * (bx * cy - cx * by) - (bx * bx + by * by) * (ax * cy - cx * ay) + (cx * cx + cy * cy) * (ax * by - bx * ay) > 0;
  };
  const orden = P.map((_, i) => i).sort((a, b) => { const fa = Math.floor(P[a].y / 3), fb = Math.floor(P[b].y / 3); return fa - fb || (fa & 1 ? P[b].x - P[a].x : P[a].x - P[b].x); });
  let ult = 0; const muerto = [];
  for (const p of orden) {
    let t = ult, g = 0;
    for (; g < 1e5; g++) { const [a, b, c] = T[t]; let s = -1; if (cruz(a, b, p) < 0) s = 2; else if (cruz(b, c, p) < 0) s = 0; else if (cruz(c, a, p) < 0) s = 1; if (s < 0 || V[t][s] < 0) break; t = V[t][s]; }
    const malos = [t], ya = new Set(malos), orilla = [];
    for (let i = 0; i < malos.length; i++) { const q = malos[i]; for (let s = 0; s < 3; s++) { const o = V[q][s]; if (o >= 0 && ya.has(o)) continue; if (o >= 0 && enCirc(o, p)) { ya.add(o); malos.push(o); } } }
    for (const q of malos) for (let s = 0; s < 3; s++) { const o = V[q][s]; if (o < 0 || !ya.has(o)) orilla.push([T[q][(s + 1) % 3], T[q][(s + 2) % 3], o, q]); }
    const porIni = new Map(), nuevos = [];
    for (const q of malos) muerto[q] = 1;
    for (const [a, b, o, q] of orilla) { const i = nuevo(a, b, p); V[i][2] = o; if (o >= 0) { const w = V[o]; for (let s = 0; s < 3; s++) if (w[s] === q && T[o][(s + 1) % 3] === b && T[o][(s + 2) % 3] === a) w[s] = i; } porIni.set(a, i); nuevos.push(i); }
    for (const i of nuevos) { const j = porIni.get(T[i][1]); V[i][0] = j; V[j][1] = i; }
    ult = nuevos[0];
  }
  const r = [];
  for (let i = 0; i < T.length; i++) if (!muerto[i] && T[i].every(v => v < n)) r.push(T[i]);
  return r;
}

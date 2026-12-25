// La gente de las escenas de historia.html desde 1968: jugadores articulados (corren, patean, vuelan, festejan), hinchadas que saltan,
// banderas, redes y papelitos. Lo usan js/escenas.js, js/jugadas.js y, sobre el velódromo, js/escenas-viejas.js. Cada muñeco mira hacia +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let semilla = 1968; export const az = () => (semilla = semilla * 16807 % 2147483647) / 2147483647, entre = (a, b) => a + (b - a) * az();
export const acota = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), suave = (a, b, x) => { const t = acota((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mezcla = (a, b, k) => a + (b - a) * k;
const lisa = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
export const pinta = (g, c) => { g = lisa(g); const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const junta = l => mergeGeometries(l);
export const caja = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const palo = (a, b, r, lados = 6) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), lados); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
export const mate = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o }), mColor = mate(0xffffff, { vertexColors: true });
export const tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// el reloj de lo que se está viendo: cada muñeco lo usa para saber a qué velocidad se mueve
export const tiempo = { t: 0, dt: 0, n: 0, pasa(dt) { this.t += dt; this.dt = dt; this.n++; } };
const TAU = Math.PI * 2, vuelta = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- El esqueleto: uno solo, que posa por todos ---------- */
const N = {}; { const nodo = (n, p, x, y, z) => { const o = N[n] = new THREE.Object3D(); o.position.set(x, y, z); o.reposo = o.position.clone(); p?.add(o); return o; };
  const r = nodo('raiz', null, 0, 0, 0), c = nodo('cadera', r, 0, .92, 0), t = nodo('torso', c, 0, .04, 0); nodo('cabeza', t, 0, .62, .01);
  for (const [l, s] of [['I', 1], ['D', -1]]) { nodo('codo' + l, nodo('brazo' + l, t, s * .205, .5, 0), 0, -.28, 0); nodo('pie' + l, nodo('rodilla' + l, nodo('pierna' + l, c, s * .092, 0, 0), 0, -.43, 0), 0, -.42, 0); } }
const NODOS = Object.values(N), GIRAN = NODOS.slice(1), LARGO = GIRAN.length * 3 + 5;
const leer = a => { GIRAN.forEach((o, i) => { a[i * 3] = o.rotation.x; a[i * 3 + 1] = o.rotation.y; a[i * 3 + 2] = o.rotation.z; }); const j = GIRAN.length * 3; a[j] = N.raiz.rotation.x; a[j + 1] = N.raiz.rotation.z; a[j + 2] = N.cadera.position.y; a[j + 3] = N.raiz.position.y; a[j + 4] = N.cadera.position.x; };
const fundir = (a, k) => { const m = (x, i) => a[i] + (x - a[i]) * k; GIRAN.forEach((o, i) => o.rotation.set(m(o.rotation.x, i * 3), m(o.rotation.y, i * 3 + 1), m(o.rotation.z, i * 3 + 2))); const j = GIRAN.length * 3; N.raiz.rotation.x = m(N.raiz.rotation.x, j); N.raiz.rotation.z = m(N.raiz.rotation.z, j + 1); N.cadera.position.y = m(N.cadera.position.y, j + 2); N.raiz.position.y = m(N.raiz.position.y, j + 3); N.cadera.position.x = m(N.cadera.position.x, j + 4); };
// cuánto mide la pierna doblada, hasta la suela: con eso el pie de apoyo toca siempre el piso
const estira = l => { const a = N['pierna' + l].rotation, b = N['rodilla' + l].rotation.x, p = a.x + b + N['pie' + l].rotation.x, s = Math.sin(p); return .43 * Math.cos(a.x) * Math.cos(a.z) + .42 * Math.cos(a.x + b) * Math.cos(a.z) + .075 * Math.cos(p) + Math.max(0, .17 * s, -.075 * s); };

// cuerpos torneados: [altura, radio] de abajo a arriba
const torno = (p, lados = 14, z = 1, dz) => { const g = new THREE.LatheGeometry(p.map(([y, r]) => new THREE.Vector2(r, y)), lados).scale(1, 1, z); if (dz) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + dz(q.getY(i))); g.computeVertexNormals(); } return lisa(g); };
const bola = (r, x, y, z, a = 1, b = 1, c = 1, s = 12) => lisa(new THREE.SphereGeometry(r, s, Math.max(6, s - 3)).scale(a, b, c).translate(x, y, z));
const geo = {
  torso: new THREE.LatheGeometry([[-.06, .168], [.06, .16], [.18, .17], [.32, .198], [.43, .212], [.5, .198], [.545, .13], [.565, .068]].map(([y, r]) => new THREE.Vector2(r, y)), 22).rotateY(Math.PI).scale(1, 1, .62),
  cadera: torno([[-.13, .02], [-.12, .15], [-.03, .178], [.05, .168]], 16, .7),
  brazo: junta([bola(.078, 0, -.012, 0, 1, .95, 1), torno([[-.215, .066], [-.2, .07], [-.08, .074], [0, .06]], 12)]),
  muneca: junta([torno([[-.3, .034], [-.2, .046], [-.06, .05]], 10)]),
  antebrazo: junta([bola(.043, 0, 0, 0), torno([[-.245, .026], [-.17, .034], [-.06, .044], [0, .041]], 10), bola(.042, 0, -.285, .004, .62, 1.15, 1, 9), bola(.018, 0, -.262, .038, 1, 1.7, 1, 6)]),
  manga: junta([bola(.052, 0, 0, 0), torno([[-.24, .038], [-.1, .053], [0, .05]], 10)]), mano: junta([bola(.042, 0, -.285, .004, .62, 1.15, 1, 9), bola(.018, 0, -.262, .038, 1, 1.7, 1, 6)]),
  corto: torno([[-.27, .113], [-.255, .118], [-.12, .112], [.02, .098], [.05, .05]], 14), muslo: torno([[-.45, .054], [-.38, .06], [-.25, .078], [-.16, .084]], 12),
  largo: torno([[-.45, .068], [-.25, .088], [0, .1], [.05, .05]], 12), rodilla: junta([bola(.057, 0, 0, .004), torno([[-.12, .054], [0, .053]], 10)]),
  media: torno([[-.415, .037], [-.34, .041], [-.22, .058], [-.13, .063], [-.075, .057]], 12, 1, y => y > -.36 && y < -.08 ? -.012 : 0), canilla: torno([[-.42, .066], [-.2, .068], [.03, .066]], 12),
  pie: junta([bola(.05, 0, -.02, .055, .92, .8, 2.45, 12), bola(.044, 0, -.012, -.035, .95, 1, 1), lisa(caja(.078, .018, .24, 0, -.066, .045))]),
  cabeza: junta([torno([[-.09, .066], [0, .056], [.08, .054]], 12), bola(.104, 0, .135, .004, .9, 1.2, 1.02, 16), bola(.066, 0, .07, .032, .95, .85, .95), bola(.017, 0, .125, .108, .85, 1.25, 1.1, 7), ...[-1, 1].map(s => bola(.024, s * .094, .125, -.004, .45, 1.15, .8, 7))]),
  ojos: junta([-1, 1].flatMap(s => [bola(.0115, s * .036, .152, .093, 1.2, .9, .6, 6), lisa(caja(.036, .008, .014, s * .037, .176, .094))])),
  pelo: junta([lisa(new THREE.SphereGeometry(.113, 18, 10, 0, TAU, 0, 1.52).scale(.93, 1.16, 1.05).rotateX(-.5).translate(0, .15, -.01)), bola(.07, 0, .1, -.058, 1.15, 1.1, .75)]),
  rulos: junta([lisa(new THREE.SphereGeometry(.13, 14, 9, 0, TAU, 0, 1.75).scale(1.02, 1.1, 1.05).rotateX(-.55).translate(0, .155, -.012)), ...Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, h = 1 - i / 26 * 1.25, r = Math.sqrt(1 - h * h) * .122; return bola(.036, Math.sin(a) * r, .165 + h * .118, Math.cos(a) * r * (Math.cos(a) > 0 && h < .35 ? .1 : 1) - .02 - (h < .35 ? .035 : 0), 1, 1, 1, 6); })]),
};

/* ---------- Las camisetas: el frente va al medio de la tela y la espalda, en los bordes ---------- */
const DIBUJO = {
  lepra: g => { g.fillStyle = '#2145ad'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.beginPath(); g.arc(152, 38, 9, 0, 7); g.fill(); g.fillStyle = '#2145ad'; g.beginPath(); g.arc(152, 38, 5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(104, 54, 48, 12); },
  nacionales: g => { g.fillStyle = '#2145ad'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(108, 0); g.lineTo(148, 0); g.lineTo(128, 26); g.fill(); g.beginPath(); g.arc(152, 40, 8, 0, 7); g.fill(); },
  roja: g => { g.fillStyle = '#c2202c'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 8); },
  river: g => { g.fillStyle = '#f5f5f2'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#c81f2d'; for (const [x, s] of [[128, 1], [0, -1], [256, -1]]) { g.beginPath(); g.moveTo(x + s * 58, 0); g.lineTo(x + s * 26, 0); g.lineTo(x - s * 58, 128); g.lineTo(x - s * 26, 128); g.fill(); } },
  argentinos: g => { g.fillStyle = '#cf2230'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 7); },
  marino: g => { g.fillStyle = '#1d2a5c'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.beginPath(); g.arc(152, 36, 7, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(108, 56, 40, 9); },
  marino90: g => { g.fillStyle = '#1d2a5c'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 9); g.beginPath(); g.arc(152, 38, 8, 0, 7); g.fill(); },
  blanca: g => { g.fillStyle = '#f4f5f7'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#1d2a5c'; g.fillRect(0, 0, 256, 6); g.beginPath(); g.arc(152, 36, 7, 0, 7); g.fill(); g.fillRect(108, 56, 40, 9); },
  boca: g => { g.fillStyle = '#1c3a86'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#e9bd2f'; g.fillRect(0, 44, 256, 36); },
  huracan: g => { g.fillStyle = '#f5f5f2'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#c81f2d'; g.fillRect(0, 0, 256, 10); g.beginPath(); g.arc(152, 40, 9, 0, 7); g.fill(); },
  brown: g => { g.fillStyle = '#f5f5f2'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#2b55b8'; for (const [x, s] of [[128, 1], [0, -1], [256, -1]]) { g.beginPath(); g.moveTo(x + s * 58, 0); g.lineTo(x + s * 26, 0); g.lineTo(x - s * 58, 128); g.lineTo(x - s * 26, 128); g.fill(); } },
  almirante: g => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#17181c' : '#e0b92c'; g.fillRect(i * 16, 0, 16, 128); } },
  flu: g => { for (let i = 0; i < 32; i++) { g.fillStyle = ['#7b1836', '#fff', '#0c6b47', '#fff'][i % 4]; g.fillRect(i * 8 + (i % 2 ? 3 : -3), 0, i % 2 ? 3 : 11, 128); } },
  gimnasia: g => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#15171c' : '#f3f3ef'; g.fillRect(i * 16, 0, 16, 128); } },
};
const camisetas = new Map();
function camiseta(tipo, numero) {
  const k = tipo + '/' + (numero || ''); if (camisetas.has(k)) return camisetas.get(k);
  const t = tela(256, 128, g => { if (DIBUJO[tipo]) DIBUJO[tipo](g); else { g.fillStyle = tipo; g.fillRect(0, 0, 256, 128); } if (numero) { g.fillStyle = ['river', 'flu', 'blanca'].includes(tipo) ? '#15171c' : '#fff'; g.font = '900 76px Saira, sans-serif'; g.textAlign = 'center'; for (const x of [0, 256]) g.fillText(numero, x, 90); } });
  t.wrapS = THREE.RepeatWrapping; camisetas.set(k, t); return t;
}
const PIELES = ['#d9a982', '#c78f68', '#e2b793', '#a9714d', '#cf9a74', '#8d5b3f'], PELOS = ['#1a120d', '#2a1d14', '#3b2a1c', '#14100e', '#4a3423', '#231811'];

/* ---------- Un equipo (o uno solo): todos con la misma ropa, cada uno con su cara y su altura ---------- */
// ropa: { c: camiseta o color, manga, corto, media, botin, piel, pelo, rulos, largo (pantalón largo), numero }
export function equipo(padre, n, ropa, { colores } = {}) {
  const r = { c: 'lepra', manga: '#2145ad', corto: '#f4f4f0', media: '#2145ad', botin: '#17181c', ...ropa }, g = new THREE.Group(), largo = !!r.largo; padre.add(g);
  const blanco = mate(0xffffff), manga = colores ? blanco : mate(r.manga), corto = mate(r.corto), L = (nodo, ge, m, tinte) => ({ nodo, ge, m, tinte });
  const partes = [L('torso', geo.torso, colores ? blanco : mate(0xffffff, { map: camiseta(r.c, r.numero) }), 'ropa'), L('cadera', geo.cadera, corto), L('cabeza', geo.cabeza, blanco, 'piel'), L('cabeza', geo.ojos, mate('#1d1512')), L('cabeza', r.rulos ? geo.rulos : geo.pelo, blanco, 'pelo'), L('brazo', geo.brazo, manga, 'ropa'),
    ...(largo ? [L('brazo', geo.muneca, manga, 'ropa'), L('codo', geo.manga, manga, 'ropa'), L('codo', geo.mano, blanco, 'piel'), L('pierna', geo.largo, corto), L('rodilla', geo.canilla, corto)] : [L('brazo', geo.muneca, blanco, 'piel'), L('codo', geo.antebrazo, blanco, 'piel'), L('pierna', geo.corto, corto), L('pierna', geo.muslo, blanco, 'piel'), L('rodilla', geo.rodilla, blanco, 'piel'), L('rodilla', geo.media, mate(r.media))]), L('pie', geo.pie, mate(r.botin))]
    .map(({ nodo, ge, m, tinte }) => { const par = !N[nodo], im = new THREE.InstancedMesh(ge, m, par ? n * 2 : n); im.frustumCulled = false; im.castShadow = im.receiveShadow = nodo !== 'cabeza' || ge !== geo.ojos; g.add(im); return { im, tinte: tinte === 'ropa' && !colores ? '' : tinte, nodos: par ? [N[nodo + 'I'], N[nodo + 'D']] : [N[nodo]] }; });
  const quien = Array.from({ length: n }, () => ({ alto: entre(.955, 1.04), v: 0, fase: az() * TAU, sello: -9, ult: new Float32Array(LARGO), de: new Float32Array(LARGO), k: 1 })), tono = new THREE.Color();
  for (let i = 0; i < n; i++) { const c = { piel: r.piel ?? PIELES[Math.floor(az() * PIELES.length)], pelo: r.pelo ?? PELOS[Math.floor(az() * PELOS.length)], ropa: colores?.[i % colores.length] }; for (const p of partes) if (p.tinte) p.nodos.forEach((_, j) => p.im.setColorAt(i * p.nodos.length + j, tono.set(c[p.tinte]))); }
  g.n = n; g.quien = quien;
  // y: altura del piso; pose: una de POSES, con sus argumentos. Si es de las que caminan (paso), la pisada sale de cuánto se movió y mira hacia donde va
  g.poner = (i, x, y, z, giro, pose = POSES.parado, ...args) => {
    const s = quien[i], dt = tiempo.dt, dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), corte = s.sello < tiempo.n - 4 || !(d < Math.max(1.3, dt * 15)), igual = s.sello === tiempo.n;
    let va = giro; if (corte) s.v = 0; else if (!igual && dt > 0) { s.v += (Math.min(9, d / dt) - s.v) * (1 - Math.exp(-dt * 11)); s.fase += d * TAU / mezcla(1.38, 3.7, suave(1.2, 6.2, s.v)); }
    if (pose.paso && s.v > .55 && !corte) va = d > .002 ? Math.atan2(dx, dz) : s.giro;
    if (corte) s.giro = va; let dobla = 0; if (!igual) { dobla = vuelta(va - s.giro) * (corte ? 1 : 1 - Math.exp(-dt * (s.v > 3 ? 8 : 6))); s.giro += dobla; } s.x = x; s.z = z;
    for (const o of NODOS) { o.position.copy(o.reposo); o.rotation.set(0, 0, 0); } N.raiz.position.y = 0;
    if (pose.paso) pose(s.fase, s.v, tiempo.t, i + s.alto * 40); else pose(...args);
    if (!pose.suelto) { const e = Math.max(estira('I'), estira('D')), base = pose.paso ? N.cadera.position.y : 0; N.cadera.position.y = Math.max(e, base); }
    if (corte || !s.pose) s.k = 1; else if (s.pose !== pose) { s.de.set(s.ult); s.k = 0; } s.pose = pose; if (s.k < 1) { if (!igual) s.k = Math.min(1, s.k + dt / (pose.entra ?? .28)); fundir(s.de, suave(0, 1, s.k)); } leer(s.ult);
    const inclina = dt > 0 ? acota(-dobla / dt * s.v * .02, -.28, .28) : 0; s.inclina = mezcla(s.inclina || 0, inclina, .15); N.raiz.rotation.z += s.inclina; N.raiz.position.set(x, y + N.raiz.position.y * s.alto, z); N.raiz.rotation.y = s.giro; N.raiz.rotation.order = 'YXZ'; N.raiz.scale.setScalar(s.alto); N.raiz.updateMatrixWorld(true); s.sello = tiempo.n;
    for (const p of partes) p.nodos.forEach((o, j) => p.im.setMatrixAt(i * p.nodos.length + j, o.matrixWorld));
  };
  g.listo = () => { for (const p of partes) p.im.instanceMatrix.needsUpdate = true; };
  return g;
}

/* ---------- Las poses ---------- */
// la pisada: f es la fase (0: la izquierda adelante) y v, los metros por segundo. De caminar a correr cambia sola
function pisar(f, v, t, i) {
  const c = suave(1.6, 4.6, v), hay = suave(.1, .9, v), A = mezcla(.40, .5 + Math.min(.42, v * .055), c) * hay;
  for (const [l, q, b] of [['I', f, 1], ['D', f + Math.PI, -1]]) {
    const s = Math.sin(q), k = Math.cos(q), vuela = Math.max(0, Math.sin(q - Math.PI + .3)) ** 1.15, apoya = Math.max(0, Math.sin(q)) ** 2, empuja = Math.max(0, Math.cos(q - Math.PI + .35)) ** 3, talon = Math.max(0, Math.cos(q + .15)) ** 4;
    N['pierna' + l].rotation.set(-A * k - (.06 + .2 * c) * hay, 0, b * .035); N['rodilla' + l].rotation.x = .06 + hay * (vuela * mezcla(.95, 1.75, c) + apoya * mezcla(.12, .42, c)); N['pie' + l].rotation.x = hay * (empuja * mezcla(.45, .75, c) - talon * mezcla(.28, .1, c) + vuela * .15 * c) - (1 - hay) * .06;
    const m = 'brazo' + l; N[m].rotation.set(A * k * mezcla(.75, 1.05, c) + .05 - .1 * c, 0, b * mezcla(.1, .2, c)); N[m].rotation.y = -b * .25 * c; N['codo' + l].rotation.x = -(.18 + 1.25 * c) - Math.max(0, -k) * .35 * hay;
  }
  N.cadera.rotation.y = -.13 * Math.cos(f) * hay; N.cadera.rotation.z = -.05 * Math.sin(f) * hay; N.torso.rotation.set(.05 + .16 * c, (.2 + .16 * c) * Math.cos(f) * hay, .05 * Math.sin(f) * hay); N.cabeza.rotation.set(-.04 - .13 * c, -(.1 + .12 * c) * Math.cos(f) * hay, 0);
  N.cadera.position.y = c * (.862 + .052 * Math.cos(f * 2 + .5)); if (hay < 1) N.cabeza.rotation.y += Math.sin(t * .6 + i) * .3 * (1 - hay);
}
const los = f => { for (const [l, s] of [['I', 1], ['D', -1]]) f(N['brazo' + l].rotation, N['codo' + l].rotation, s, N['pierna' + l].rotation, N['rodilla' + l].rotation, N['pie' + l].rotation); };
// un salto de verdad: junta fuerza, sube y cae frenando con las rodillas
function brinco(t, ritmo, alto) { const u = ((t * ritmo) % 1 + 1) % 1, aire = Math.min(.72, ritmo * Math.sqrt(alto * 8 / 9.8)); if (u < aire) { const k = u / aire; return [4 * k * (1 - k) * alto, 0, suave(0, .25, k) * (1 - suave(.8, 1, k))]; } return [0, Math.sin((u - aire) / (1 - aire) * Math.PI), 0]; }
const agacha = (d, aire = 0) => los((b, c, s, p, r, f) => { p.x = -.62 * d - .1 * aire; r.x = 1.15 * d + .3 * aire + .05; f.x = -.5 * d + .55 * aire; p.z = s * .07; });

export const POSES = {
  parado(t = 0, i = 0) { const p = Math.sin(t * .42 + i * 2.3), peso = Math.sign(p) * Math.min(1, Math.abs(p) * 2.6), res = Math.sin(t * 1.7 + i); N.cadera.position.x = peso * .035; N.cadera.rotation.z = peso * .05; N.torso.rotation.set(.03 + res * .012, Math.sin(t * .5 + i) * .08, -peso * .06); N.cabeza.rotation.set(.02, Math.sin(t * .37 + i * 1.7) * .5, 0); los((b, c, s, pi, r, f) => { b.set(.04 + res * .02, 0, s * .12); c.x = -.22; const libre = acota(-s * peso); pi.set(-.05 - libre * .12, 0, s * .085 - peso * .045); r.x = .04 + libre * .26; f.x = -pi.x - r.x; }); },
  jarra(t = 0, i = 0) { POSES.parado(t, i); los((b, c, s) => { b.set(.35, 0, s * .72); c.set(-.35, 0, -s * 1.75); }); N.cabeza.rotation.x = .16 + Math.sin(t * .5 + i) * .08; },
  correr(f, v, t, i) { pisar(f, v, t, i); },
  caminar(f, v, t, i) { pisar(f, v, t, i); },
  // el que corre a festejar: algunos con los brazos abiertos, otros con el puño en alto
  gritar(f, v, t, i) { pisar(f, v, t, i); const q = Math.floor(i) % 3, a = Math.sin(t * 7 + i); if (!q) los((b, c, s) => { b.set(-.35, 0, s * (1.45 + a * .12)); c.x = -.25; }); else if (q === 1) { N.brazoD.rotation.set(-2.75 + a * .28, 0, -.2); N.codoD.rotation.x = -.45 - a * .3; } else los((b, c, s) => { b.set(-2.55 + a * .15, 0, s * .4); c.x = -.3; }); N.cabeza.rotation.x = -.22; },
  // salta con los brazos arriba
  saltar(t, i = 0, alto = .32) { const [y, d, aire] = brinco(t + i * .37, 1.55, alto); N.raiz.position.y = y; agacha(d * .75, aire); N.torso.rotation.set(.06 + d * .22, Math.sin(t * 1.3 + i) * .12, 0); const m = Math.floor(i) % 3; los((b, c, s) => { if (m === 1 && s > 0) { b.set(-.5 - aire * .4, 0, .5); c.x = -1.1; } else { b.set(-2.7 + d * .5 + Math.sin(t * 5 + i + s) * .12, 0, s * .28); c.x = -.3 - d * .5; } }); N.cabeza.rotation.x = -.22 - d * .1; },
  // el montón: agarrados de los hombros, a los saltitos y mirando al medio
  abrazo(t, i = 0) { const [y, d, aire] = brinco(t + i * .06, 1.75, .13); N.raiz.position.y = y; agacha(d * .45, aire); N.torso.rotation.set(.3 + d * .06, Math.sin(t * .9 + i) * .07, 0); los((b, c, s) => { b.set(-1.35, 0, s * .85); c.set(-.35, 0, -s * .3); }); N.cabeza.rotation.set(.12, Math.sin(t * .8 + i * 2) * .3, 0); },
  // el que protesta: las palmas para arriba, y de a ratos señala
  reclamar(t = 0, i = 0) { POSES.parado(t, i); const k = suave(-.2, .5, Math.sin(t * .9 + i * 2.1)), s0 = Math.sin(t * 6.5 + i) * .1; los((b, c, s) => { b.set(-.55 - k * .35 + s0, 0, s * (.45 + k * .35)); c.set(-1.05 + k * .45 - s0, 0, s * .35 * k); }); if (Math.floor(i) % 3 === 0) { N.brazoD.rotation.set(-1.35 - k * .35 + s0, 0, -.1); N.codoD.rotation.set(-.2, 0, 0); } N.torso.rotation.x = .1 + k * .08; N.cabeza.rotation.set(-.08 + s0 * .5, Math.sin(t * 1.3 + i) * .16, 0); },
  // brazos cruzados arriba: el árbitro que para el partido
  basta(t = 0) { POSES.parado(t * .5, 1); const k = t % 5, a = k < 2.6 ? Math.sin(k * 4.8) * .5 : -.35, sube = k < 2.6 ? 1 : 1 - suave(2.6, 3.1, k) + suave(4.5, 5, k); los((b, c, s) => { b.set(-2.85 * sube, 0, s * (.15 - a * sube)); c.x = -.18; }); if (sube < .5) N.brazoD.rotation.set(-1.5, 0, -.25); N.cabeza.rotation.set(-.05, 0, 0); },
  lamento(t = 0, i = 0) { POSES.parado(t * .6, i); N.torso.rotation.x = .2 + Math.sin(t * .8 + i) * .05; los((b, c, s) => { b.set(-.2, 0, s * 2.45); c.set(-.12, 0, s * 1.95); }); N.cabeza.rotation.set(.24, Math.sin(t * .5 + i) * .18, 0); },
  // k: 0 arma la patada, .5 le pega, 1 termina. pie: 1 derecha, -1 zurda
  patear(k, pie = 1) { const [P, A] = pie > 0 ? ['D', 'I'] : ['I', 'D'], atras = suave(0, .3, k) * (1 - suave(.3, .5, k)), pega = suave(.3, .52, k), sigue = suave(.5, 1, k), p = N['pierna' + P].rotation, r = N['rodilla' + P].rotation, a = N['pierna' + A].rotation; p.x = atras * .95 - pega * 1.05 - sigue * .35 + sigue * k * .3; p.z = -pie * (.28 * (1 - sigue)); p.y = pie * .25 * pega; r.x = atras * 1.55 + suave(.3, .42, k) * (1 - suave(.4, .54, k)) * .9 + .12 + sigue * .35; N['pie' + P].rotation.x = .75 * (1 - sigue * .5); a.x = -.22 + pega * .42; N['rodilla' + A].rotation.x = .42 - pega * .22; N['pie' + A].rotation.x = -.2 - pega * .02; N.cadera.rotation.y = pie * (-atras * .45 + pega * .5); N.torso.rotation.set(-.12 * atras + .3 * pega, pie * (atras * .75 - pega * .7), pie * .1); const m = N['brazo' + A].rotation, o = N['brazo' + P].rotation; m.set(.35 * atras - 1.25 * pega, 0, -pie * -1 * (1.25 * (1 - sigue) + .35)); o.set(-.4 * atras + .75 * pega, 0, -pie * .55); N['codo' + A].rotation.x = -.35; N['codo' + P].rotation.x = -.5; N.cabeza.rotation.set(.34 - sigue * .3, -pie * (atras * .4 - pega * .35), 0); },
  // el arquero que espera, agazapado y a los saltitos
  arquero(t = 0) { const [y, d, aire] = brinco(t, 2.1, .03); N.raiz.position.y = y; los((b, c, s, p, r, f) => { p.set(-.62 - d * .14, 0, s * .2); r.x = .98 + d * .24; f.x = -.36 - d * .1 + aire * .3; b.set(-.75 + Math.sin(t * 2.1 + s) * .06, 0, s * .72); c.x = -.55; }); N.torso.rotation.set(.46, Math.sin(t * 1.1) * .07, 0); N.cabeza.rotation.x = -.38; },
  // el arquero que vuela: lado -1 o 1 (hacia ±x de él), k de 0 a 1; alto, cuánto se despega. Empuja con la pierna de ese lado, se estira y cae de costado
  volar(k, lado, alto = .75) { if (!lado) { POSES.arquero(0); los((b, c, s) => { b.set(-1.5 * k - .75, 0, s * .3); c.x = -.3; }); return; } const g = suave(0, .5, k), empuja = suave(0, .2, k) * (1 - suave(.2, .45, k)), cae = suave(.75, 1, k), [A, B] = lado > 0 ? ['I', 'D'] : ['D', 'I']; N.raiz.rotation.z = -lado * g * 1.52; N.raiz.position.y = Math.sin(acota((k - .08) / .92) * Math.PI) * alto + g * .17; N.cadera.position.y = .92 - .3 * (1 - suave(0, .25, k)); N.torso.rotation.set(.12 * (1 - g), -lado * .25 * g, -lado * .14 * g * (1 - cae)); los((b, c, s) => { b.set(-.75 - 2.2 * g, 0, s * mezcla(.72, .1, g)); c.x = -.55 + .45 * g; }); N['pierna' + A].rotation.set(-.5 * (1 - g) - .1 * g, 0, 0); N['rodilla' + A].rotation.x = 1.1 * (1 - suave(.05, .3, k)) + empuja * .1 + .25 * g; N['pierna' + B].rotation.set(-.55 * (1 - g) - .75 * g * (1 - cae * .5), 0, 0); N['rodilla' + B].rotation.x = .9 * (1 - g) + 1.15 * g; N['pie' + A].rotation.x = N['pie' + B].rotation.x = .5 * g; N.cabeza.rotation.set(-.25, lado * .2 * g, 0); },
  // con las piernas abiertas: por ahí pasa el caño
  abierto(t = 0) { const v = Math.sin(t * 6) * .05; los((b, c, s, p, r, f) => { p.set(-.42 + s * v, 0, s * .4); r.x = .62; f.x = -.2; b.set(-.35, 0, s * .8); c.x = -.6; }); N.torso.rotation.set(.34, v * 2, 0); N.cabeza.rotation.x = .28; },
  enAndas(t = 0) { const s0 = Math.sin(t * 4.4) * .22; los((b, c, s, p, r) => { p.set(-1.45, 0, s * .22); r.x = 1.42 + Math.sin(t * 3 + s) * .1; b.set(-2.75 + s0 * s, 0, s * .4); c.x = -.35 - s0; }); N.torso.rotation.set(Math.sin(t * 2.2) * .08, Math.sin(t * .7) * .25, Math.sin(t * 1.6) * .06); N.cabeza.rotation.x = -.15; },
  // las manos arriba y juntas: levanta una copa o lleva a alguien en andas
  levanta(t = 0) { const b0 = Math.sin(t * 4) * .06; POSES.parado(t, 0); los((b, c, s) => { b.set(-2.72 + b0, 0, -s * .12); c.x = -.28 - b0 * 2; }); N.torso.rotation.x = -.06; N.cabeza.rotation.set(-.35, 0, 0); },
  sostiene(t = 0, i = 0) { POSES.parado(t, i); los((b, c, s) => { b.set(-.35, 0, s * 1.05); c.set(-.5, 0, s * .15); }); },
  // camina llevando el trapo adelante
  lleva(f, v, t, i) { pisar(f, v, t, i); los((b, c, s) => { b.set(-.95, 0, s * .22); c.x = -1.05 + Math.sin(f) * .05; }); },
};
for (const k of ['correr', 'caminar', 'gritar', 'lleva']) POSES[k].paso = true;
for (const k of ['volar', 'enAndas']) POSES[k].suelto = true;
POSES.reclamar.entra = .5; POSES.volar.entra = .1; POSES.patear.entra = .1; POSES.arquero.entra = .7; POSES.lamento.entra = .6; POSES.jarra.entra = .6; POSES.parado.entra = .45;
// de un lugar a otro: arranca, corre y frena
export const llega = k => k <= 0 ? 0 : k >= 1 ? 1 : k < .14 ? 4.35 * k * k : k < .7 ? .0853 + (k - .14) * 1.218 : 1 - (1 - k) ** 2 * 2.587;

/* ---------- Las hinchadas: muchos, más simples, y el cuerpo lo mueve la placa. No hacen todos lo mismo: unos saltan, otros aplauden, otros miran ---------- */
export const TONOS = { lepra: ['#22337a', '#22337a', '#1b2960', '#2a3f8c', '#eef0f3', '#eef0f3', '#2a2d38', '#263a80'], sepia: ['#1d2a5c', '#f1f0ea', '#8b8577', '#3a3a42', '#d8d1c0', '#5b5f70'], flu: ['#7b1836', '#7b1836', '#0c6b47', '#f3f3f0', '#f3f3f0', '#2a2d38'], argentinos: ['#cf2230', '#cf2230', '#f3f3f0', '#2a2d38'] };
// aT: de qué parte es cada punto. x: el brazo (-1 o 1), y: la pierna, z: si va del color de la ropa
const cuerpo = (() => { const marca = (g, c, x = 0, y = 0, z = 0) => { g = pinta(g, c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([x, y, z], i * 3); g.setAttribute('aT', new THREE.BufferAttribute(a, 3)); return g; }, caño = (p, lados, z = 1) => new THREE.LatheGeometry(p.map(([y, r]) => new THREE.Vector2(r, y)), lados).scale(1, 1, z);
  return junta([marca(caño([[.82, .17], [1.08, .165], [1.32, .205], [1.42, .17], [1.47, .06]], 8, .64), '#ffffff', 0, 0, 1), marca(caño([[1.44, .05], [1.52, .062], [1.6, .1], [1.69, .1], [1.77, .055]], 7, 1.05), '#d8a883'), marca(new THREE.SphereGeometry(.112, 7, 4, 0, TAU, 0, 1.45).scale(1, 1.1, 1.06).rotateX(-.62).translate(0, 1.67, -.012), '#2b2019'),
    ...[-1, 1].flatMap(s => [marca(caño([[.02, .055], [.45, .07], [.88, .1]], 5).translate(s * .09, 0, 0), '#262b3a', 0, s), marca(caja(.085, .06, .22, s * .09, .03, .045), '#1a1b20', 0, s), marca(caño([[1.1, .05], [1.41, .062]], 5).translate(s * .22, 0, 0), '#ffffff', s, 0, 1), marca(caño([[.8, .036], [1.12, .043]], 5).translate(s * .22, 0, 0), '#d8a883', s)])]); })();
const MUEVE = `uniform float uT,uF;attribute vec3 aT;attribute vec2 aM;
float azar(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5453);}
vec3 enX(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 enZ(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
void gente(inout vec3 p,inout vec3 n){
  vec2 q=instanceMatrix[3].xz;float a=azar(q),b=azar(q+7.31),d=azar(q*1.7+3.1),anda=min(aM.y,1.);
  float ola=.5+.5*sin(q.x*.19+q.y*.15+uT*.31+sin(uT*.11)*3.),ganas=uF*(.45+b*.85)*(.62+.58*ola)*(1.-anda*.6);
  float salta=smoothstep(.34,.72,ganas),arriba=smoothstep(.3+d*.35,.62+d*.4,ganas),u=fract(uT*(1.86+.12*b)+a*.24+q.x*.011),s1=sin(6.2832*u);
  float aire=u<.56?4.*(u/.56)*(1.-u/.56):0.,dobla=u<.56?0.:sin((u-.56)/.44*3.1416);
  if(aT.y!=0.){float f=aM.x+(aT.y>0.?0.:3.1416),k=max(0.,sin(f-2.85));vec3 r=vec3(aT.y*.09,.45,0.);float g=anda*(.12+k*(.8+.5*max(0.,aM.y-1.)))*smoothstep(.5,.4,p.y);p=enX(p-r,g)+r;n=enX(n,g);r.y=.88;float h=-(.38+.22*max(0.,aM.y-1.))*anda*cos(f);p=enX(p-r,h)+r;n=enX(n,h);}
  if(aT.x!=0.){float palma=0.,alza=2.55+.3*sin(uT*(3.+2.*d)+a*6.)+.22*s1,g,z=aT.x*(.1+.22*arriba);if(b<.3&&arriba<.6){float pal=abs(sin(uT*(5.5+d*2.)+a*6.));palma=smoothstep(.1,.35,uF+.12);g=mix(.12,.62,palma);z=mix(z,-aT.x*(.3-.26*pal),palma);}else{g=mix(.1+.1*sin(uT*.8+a*6.),alza,arriba*(d<.25&&aT.x>0.?0.:1.));}g+=anda*.45*cos(aM.x+(aT.x>0.?0.:3.1416))*-1.*(1.-arriba);vec3 r=vec3(aT.x*.2,1.4,0.);float codo=smoothstep(1.14,1.02,p.y)*(.25+.35*arriba+anda*.3+palma*1.05);p=enX(p-vec3(r.x,1.11,0.),-codo)+vec3(r.x,1.11,0.);n=enX(n,-codo);p=enZ(enX(p-r,-g),z)+r;n=enZ(enX(n,-g),z);}
  float peso=sin(uT*(.7+.5*a)+a*20.)*(1.-anda);p.x+=peso*.022*p.y+.06*sin(uT*1.55+q.x*.2)*salta*p.y*.4;p.z+=.05*salta*dobla*p.y;
  p.y-=salta*dobla*.085*smoothstep(0.,.9,p.y);p.y+=salta*aire*(.1+.17*d)+anda*.02*cos(aM.x*2.);
}
`;
export function multitud(padre, puestos, reloj, { tonos = TONOS.lepra, salto = 1, sombra } = {}) {
  const g = new THREE.Group(), n = puestos.length, uF = { value: salto }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eje = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), v = new THREE.Vector3(), e = new THREE.Vector3(); padre.add(g); g.salto = uF; if (!n) { g.mover = () => {}; return g; }
  const ge = cuerpo.clone(), aM = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2), m = mate(0xffffff, { vertexColors: true }), som = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); ge.setAttribute('aM', aM);
  const pone = (s, normal) => { s.uniforms.uT = reloj; s.uniforms.uF = uF; s.vertexShader = MUEVE + (normal ? s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 gp=position;gente(gp,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=gp;').replace('#include <color_vertex>', '#include <color_vertex>\n{float pl=azar(instanceMatrix[3].zx+1.7);vColor.xyz=mix(color*mix(.5,1.12,sqrt(pl)),color*instanceColor.xyz,aT.z);}') : s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position,gn=vec3(0.);gente(transformed,gn);')); }; m.onBeforeCompile = s => pone(s, true); som.onBeforeCompile = s => pone(s);
  const A = new THREE.InstancedMesh(ge, m, n), esc = puestos.map(() => entre(.92, 1.05)), ult = puestos.map(() => null); A.customDepthMaterial = som; A.frustumCulled = false; A.castShadow = !!sombra; g.add(A);
  puestos.forEach(([x, y, z, r = 0, t], i) => { A.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromAxisAngle(eje, r), e.setScalar(esc[i]))); A.setColorAt(i, c.set(t ?? tonos[Math.floor(az() * tonos.length)])); });
  // para los que caminan: f(puesto, i) devuelve x, y, z y giro, y la pisada sale de cuánto se movió cada uno
  g.mover = f => { puestos.forEach((p, i) => { const [x, y, z, r] = f(p, i), u = ult[i], d = u ? Math.hypot(x - u[0], z - u[1]) : 0; let vel = 0, giro = r; if (u && d < 1.5 && tiempo.dt > 0) { vel = u[2] + (d / tiempo.dt - u[2]) * (1 - Math.exp(-tiempo.dt * 8)); giro = u[4] + vuelta((vel > .45 && d > .001 ? Math.atan2(x - u[0], z - u[1]) : r) - u[4]) * (1 - Math.exp(-tiempo.dt * 6)); } const fase = (u ? u[3] : az() * TAU) + (d < 1.5 ? d : 0) * TAU / mezcla(1.38, 2.9, suave(1.4, 4.5, vel)); ult[i] = [x, z, vel, fase, giro]; A.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromAxisAngle(eje, giro), e.setScalar(esc[i]))); aM.setXY(i, fase % TAU, Math.min(2, vel / 1.05)); }); A.instanceMatrix.needsUpdate = aM.needsUpdate = true; };
  return g;
}

/* ---------- Banderas, redes, papelitos, globos y carteles ---------- */
export const AZUL = '#1b2a70';
// la tela: ondas que nacen en el mástil y crecen hacia la punta, con su luz; y el que la lleva, que la hace flamear
const FLAMEA = `uniform float uT,uM;
void mece(inout vec3 p,inout vec3 n,float f){float a=uM*(.26*sin(uT*1.55+f)+.08*sin(uT*3.7+f*2.)),b=uM*.2*cos(uT*1.2+f*1.6),c=cos(a),s=sin(a),k=cos(b),j=sin(b);p=vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);p=vec3(p.x,k*p.y-j*p.z,j*p.y+k*p.z);n=vec3(c*n.x-s*n.y,s*n.x+c*n.y,n.z);n=vec3(n.x,k*n.y-j*n.z,j*n.y+k*n.z);}
void onda(inout vec3 p,inout vec3 n,float f){float x=p.x,y=p.y,g=.75+.25*sin(uT*.6+f),A=uT*5.6-x*3.4+y*.9+f,B=uT*8.9-x*6.1-y*1.9+f*2.3,C=uT*3.1-x*1.7+y*2.6+f*.7;
  float e=x*.15*g,h=x*.055,i=x*.06;p.z+=e*sin(A)+h*sin(B)+i*sin(C);
  float dx=(.15*g*sin(A)+.055*sin(B)+.06*sin(C))-3.4*e*cos(A)-6.1*h*cos(B)-1.7*i*cos(C),dy=.9*e*cos(A)-1.9*h*cos(B)+2.6*i*cos(C);n=normalize(vec3(-dx,-dy,1.));
  p.x-=x*(.035+.05*sin(A+.8)*sin(A+.8));p.y-=x*x*(.075+.03*sin(uT*1.3+f));}
`;
const tejido = tela(256, 170, (g, w, h) => { g.fillStyle = AZUL; g.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 2) { g.fillStyle = `rgba(${i % 4 ? 255 : 0},${i % 4 ? 255 : 0},${i % 4 ? 255 : 20},.035)`; g.fillRect(i, 0, 1, h); } g.strokeStyle = 'rgba(0,0,16,.35)'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); });
// puestos: x, y, z (el pie del mástil), giro y tamaño. mece: cuánto la sacuden
export function banderas(padre, puestos, reloj, { w = 1.9, h = 1.25, mastil = 3, mece = 1 } = {}) {
  const g = new THREE.Group(), uM = { value: mece }; padre.add(g); const paño = new THREE.PlaneGeometry(w, h, 18, 6).translate(w / 2, mastil - h / 2, 0);
  const con = (m, cuerpo) => { m.onBeforeCompile = s => { s.uniforms.uT = reloj; s.uniforms.uM = uM; const f = 'float ff=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3;', mover = cuerpo ? 'onda(bp,bn,ff);mece(bp,bn,ff);' : 'mece(bp,bn,ff);', luz = s.vertexShader.includes('#include <beginnormal_vertex>') && !m.isMeshDepthMaterial; s.vertexShader = FLAMEA + (luz ? s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 bp=position,bn=normal;${f}${mover}vec3 objectNormal=bn;`).replace('#include <begin_vertex>', 'vec3 transformed=bp;') : s.vertexShader.replace('#include <begin_vertex>', `vec3 bp=position,bn=vec3(0.,0.,1.);${f}${mover}vec3 transformed=bp;`)); }; m.customProgramCacheKey = () => 'bandera' + cuerpo + m.type; return m; }, prof = cuerpo => con(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), cuerpo);
  const A = new THREE.InstancedMesh(paño, con(mate(0xffffff, { map: tejido, side: THREE.DoubleSide }), true), puestos.length), B = new THREE.InstancedMesh(palo([0, 0, 0], [0, mastil, 0], .022, 6), con(mate(0xc9c6bb), false), puestos.length), o = new THREE.Object3D(); A.customDepthMaterial = prof(true); B.customDepthMaterial = prof(false); for (const x of [A, B]) { x.frustumCulled = false; x.castShadow = true; g.add(x); }
  g.poner = (i, x, y, z, r = 0, t = 1, inclina = 0) => { o.position.set(x, y, z); o.rotation.set(0, r, inclina, 'YXZ'); o.scale.setScalar(Math.max(.001, t)); o.updateMatrix(); A.setMatrixAt(i, o.matrix); B.setMatrixAt(i, o.matrix); };
  g.listo = () => { A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true; }; puestos.forEach((p, i) => g.poner(i, ...p)); return g;
}
// un arco con red. sg: hacia qué z queda la red. golpe(x, y): la pelota la infla en ese punto
const hilo = tela(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(0, 0, 64, 64); }); hilo.wrapS = hilo.wrapT = THREE.RepeatWrapping; hilo.repeat.set(24, 8);
export function arco(padre, reloj, x, z, sg) {
  const g = new THREE.Group(), uG = { value: new THREE.Vector3(0, 1, -99) }, m = new THREE.MeshBasicMaterial({ map: hilo, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false }); g.position.set(x, 0, z); padre.add(g); const p = new THREE.Mesh(junta([palo([-3.66, 0, 0], [-3.66, 2.44, 0], .06, 12), palo([3.66, 0, 0], [3.66, 2.44, 0], .06, 12), palo([-3.72, 2.44, 0], [3.72, 2.44, 0], .06, 12)]), mate(0xffffff)); p.castShadow = true;
  m.onBeforeCompile = s => { s.uniforms.uT = reloj; s.uniforms.uG = uG; s.vertexShader = 'uniform float uT;uniform vec3 uG;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat gt=max(0.,uT-uG.z),gd=distance(position.xy,uG.xy),gz=smoothstep(.2,1.8,abs(position.z));float ga=step(gt,6.)*(.62*exp(-gt*2.1)*cos(gt*7.5-gd*1.6)+.16*exp(-gt*.7))*exp(-gd*gd*.42);transformed.z+=${sg.toFixed(1)}*gz*ga;transformed.y-=gz*ga*.12;transformed.z+=${sg.toFixed(1)}*gz*.02*sin(uT*1.3+position.x*2.);`); };
  const red = new THREE.Mesh(mergeGeometries([new THREE.PlaneGeometry(7.32, 2.44, 28, 10).translate(0, 1.22, 2 * sg), new THREE.PlaneGeometry(7.32, 2, 28, 4).rotateX(Math.PI / 2).translate(0, 2.44, sg), ...[-3.66, 3.66].map(q => new THREE.PlaneGeometry(2, 2.44, 4, 10).rotateY(Math.PI / 2).translate(q, 1.22, sg))]), m); red.renderOrder = 2; g.add(p, red); g.golpe = (a, b) => { uG.value.set(a, b, reloj.value); }; return g;
}
// una caja de aire llena de papelitos que caen; k dice cuántos se ven
export function papelitos(padre, reloj, [cx, cy, cz], [sx, sy, sz], n = 900) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(.15, .11), a = new Float32Array(n * 3), b = new Float32Array(n * 2); g.index = q.index; g.setAttribute('position', q.attributes.position); for (let i = 0; i < n; i++) { a.set([entre(-sx, sx) + cx, entre(0, sy), entre(-sz, sz) + cz], i * 3); b.set([az() * 6.28, az()], i * 2); }
  g.setAttribute('o', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('v', new THREE.InstancedBufferAttribute(b, 2)); g.instanceCount = n; const uK = { value: 0 };
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: reloj, uK, uH: { value: sy }, uY: { value: cy } }, vertexShader: 'uniform float uT,uK,uH,uY;attribute vec3 o;attribute vec2 v;varying float l;varying float w;void main(){float y=mod(o.y-uT*(1.1+v.y*.9),uH);vec3 p=vec3(o.x+sin(uT*1.4+v.x)*.7,uY+y,o.z+cos(uT*1.1+v.x*2.)*.7);float r=uT*(3.+v.y*4.)+v.x;vec3 e=position;e=vec3(e.x,e.y*cos(r),e.y*sin(r));e=vec3(e.x*cos(v.x)-e.z*sin(v.x),e.y,e.x*sin(v.x)+e.z*cos(v.x));l=.72+.28*abs(cos(r));w=step(.38,v.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+e*step(fract(v.x*7.7),uK)*1.25,1.);}', fragmentShader: 'varying float l;varying float w;void main(){gl_FragColor=vec4(mix(vec3(.1,.17,.42),vec3(.97),w)*l,1.);}' })); o.frustumCulled = false; padre.add(o); let meta = 0, hasta = 0;
  return { tirar(s = 9) { meta = 1; hasta = reloj.value + s; }, siempre(k) { meta = k; hasta = Infinity; }, cuadro(dt) { if (reloj.value > hasta) meta = 0; uK.value += (meta - uK.value) * Math.min(1, dt * (meta ? 5 : .9)); o.visible = uK.value > .01; } };
}
export function globos(padre, reloj, [x0, x1, y, z0, z1], n = 160) {
  const g = new THREE.SphereGeometry(.2, 10, 8).scale(1, 1.2, 1), m = mate(0xffffff), uS = { value: -99 }; m.onBeforeCompile = s => { s.uniforms.uT = reloj; s.uniforms.uS = uS; s.vertexShader = 'uniform float uT,uS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fa=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.2)))*43758.5);float tg=max(0.,uT-uS-fa*2.5);transformed*=step(.001,uT-uS)*(1.-step(16.,uT-uS));transformed+=vec3(sin(tg*.9+fa*9.)*.5*min(1.,tg)+tg*.35,tg*(2.1+fa*1.1),cos(tg*.7+fa*7.)*.4*min(1.,tg));'); };
  const o = new THREE.InstancedMesh(g, m, n), m4 = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < n; i++) { o.setMatrixAt(i, m4.setPosition(entre(x0, x1), y + entre(0, 1), entre(z0, z1))); o.setColorAt(i, c.set(i % 2 ? '#1d2a5c' : '#f4f4f2')); } o.frustumCulled = false; padre.add(o); return { soltar() { uS.value = reloj.value; } };
}
export function cartel(padre, w, h, dibujar, { x = 0, y = 0, z = 0, giro = 0, luz, ondea } = {}) {
  const t = tela(1024, Math.round(1024 * h / w), dibujar), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h, ondea ? 48 : 1, ondea ? 6 : 1), luz ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : mate(0xffffff, { map: t, side: THREE.DoubleSide })); o.position.set(x, y, z); o.rotation.y = giro; padre.add(o);
  // la tela se mueve más abajo, donde nadie la tiene
  if (ondea) o.material.onBeforeCompile = s => { s.uniforms.uT = ondea; const f = `float oa=.5-position.y/${h.toFixed(2)}*.7,ox=position.x*${(9 / w).toFixed(3)}*2.,oh=${(h * .035).toFixed(3)};`; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `${f}vec3 objectNormal=normalize(vec3(-oa*oh*${(18 / w).toFixed(3)}*(cos(ox+uT*2.1)+.6*cos(ox*1.9-uT*3.3)),0.,1.));`).replace('#include <begin_vertex>', 'vec3 transformed=position;transformed.z+=oa*oh*(sin(ox+uT*2.1)+.32*sin(ox*1.9-uT*3.3));'); };
  return o;
}
// la pelota, con sus gajos; ir(x, y, z) la lleva rodando
const gajos = (() => { const f = (1 + Math.sqrt(5)) / 2, v = []; for (const a of [-1, 1]) for (const b of [-f, f]) v.push([0, a, b], [a, b, 0], [b, 0, a]); const V = v.map(p => new THREE.Vector3(...p).normalize()), d = new THREE.Vector3(); return tela(256, 128, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = (y + .5) / h * Math.PI, a = x / w * TAU; d.set(-Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)); let m = -1, m2 = -1; for (const p of V) { const k = p.dot(d); if (k > m) { m2 = m; m = k; } else if (k > m2) m2 = k; } const c = m > .935 ? 32 : m - m2 < .012 ? 150 : 246; im.data.set([c, c, c + 4, 255], (y * w + x) * 4); } g.putImageData(im, 0, 0); }); })();
export const pelota = (padre, c = 0xffffff) => { const o = new THREE.Mesh(new THREE.SphereGeometry(.12, 18, 12), mate(c, { map: gajos })), eje = new THREE.Vector3(), q = new THREE.Quaternion(); o.castShadow = true; padre.add(o); let ya = false; o.ir = (x, y, z) => { const dx = x - o.position.x, dy = y - o.position.y, dz = z - o.position.z, d = Math.hypot(dx, dy, dz); if (ya && d > 1e-4 && d < 6) { eje.set(dz, 0, -dx); if (eje.lengthSq() < 1e-8) eje.set(1, 0, 0); o.quaternion.premultiply(q.setFromAxisAngle(eje.normalize(), Math.min(d / .12, 1.1))); } ya = true; o.position.set(x, y, z); }; return o; };
// pique: a qué altura está una pelota que cae desde h, a los t segundos
export const pique = (h, t) => { let v = Math.sqrt(2 * 9.8 * Math.max(0, h - .12)), T = v / 9.8; if (t < T) return h - 4.9 * t * t; t -= T; for (let i = 0; i < 6; i++) { v *= .58; T = 2 * v / 9.8; if (T < .05) break; if (t < T) return .12 + v * t - 4.9 * t * t; t -= T; } return .12; };

/* ---------- Un penal: el arco está en z=0 y se patea hacia -z ---------- */
// tiro y vuelo: -1, 0 o 1 (hacia ±x); ataja si coinciden y no se va afuera. Devuelve una función que lo mueve: t son los segundos desde que arranca la carrera.
// solo: al que patea lo mueve la escena. vuelve: a los cuántos segundos caminan a su lugar para el próximo. Durante el festejo el que pateó corre a (pateador.va)
export function penal(padre, pateador, arquero, { pie = 1, red } = {}) {
  const g = new THREE.Group(), P = equipo(g, 1, pateador), A = equipo(g, 1, arquero), b = pelota(g); padre.add(g); let antes = '';
  g.mover = (t, tiro, vuelo, { afuera, alto = 1.2, reloj = 0, vuelve = 99, festeja = [4.4, 16.6], solo } = {}) => {
    const ataja = !afuera && tiro === vuelo, tx = afuera ? tiro * 5.4 : tiro * 2.75, ty = afuera ? 1.9 : alto, pega = 1.42, u = acota((t - pega) / .46), s = Math.max(0, t - pega - .46), gol = !ataja && !afuera, X0 = pie * -2.3, Z0 = 15.4, X1 = pie * -.3, Z1 = 11.42;
    const Pz = (x, z, giro, pose, ...a) => { g.xz = [x, z]; if (!solo) P.poner(0, x, 0, z, giro, pose, ...a); }, k = acota(t / 1.22), c = k * k * (1.6 - .6 * k), kv = llega(acota((t - vuelve) / 4)), fin = gol ? festeja : [X1, 10.6];
    if (kv > 0) { const [x, z] = [mezcla(fin[0], X0, kv), mezcla(fin[1], Z0, kv)]; Pz(x, z, Math.PI, kv < 1 ? POSES.caminar : POSES.parado, reloj); }
    else if (t <= .01) Pz(X0, Z0, Math.PI, POSES.parado, reloj); else if (t < 1.22) Pz(mezcla(X0, X1, c), mezcla(Z0, Z1, c), Math.PI, POSES.correr); else if (t < 1.95) { const q = (t - 1.22) / .4; Pz(X1, Z1 - acota((t - 1.3) / .6) * .8, Math.PI, POSES.patear, q, pie); }
    else if (gol) { const f = llega(acota((t - 1.95) / 2.1)); Pz(mezcla(X1, festeja[0], f), mezcla(10.62, festeja[1], f), .2, f < 1 ? POSES.gritar : POSES.saltar, reloj, 0); } else Pz(X1, 10.62, Math.PI, POSES.lamento, reloj);
    const w = acota((t - 1.3) / .66), ax = vuelo * 1.5 * suave(.05, .9, w), sale = Math.max(0, t - 2.9);
    if (t < 1.3) A.poner(0, 0, 0, .12, 0, POSES.arquero, reloj); else if (sale <= 0 || !vuelo && !afuera && sale < .1) A.poner(0, ax, 0, .12 + w * .25, 0, POSES.volar, w, vuelo, .2 + .3 * acota(ty / 1.6)); else if (kv > 0) A.poner(0, mezcla(afuera ? .4 : ax, 0, kv), 0, mezcla(afuera ? 7 : .5, .12, kv), 0, kv < 1 ? POSES.caminar : POSES.arquero, reloj);
    else if (afuera) { const f = llega(acota((sale - .5) / 2.6)); A.poner(0, mezcla(ax, .4, f), 0, mezcla(.37, 7, f), 0, sale < .5 ? POSES.parado : f < 1 ? POSES.gritar : POSES.saltar, reloj); } else A.poner(0, ax, 0, .4, 0, ataja ? POSES.saltar : POSES.lamento, reloj, 1);
    const fx = tx * .9, fy = mezcla(.12, ty, 1); if (t < pega) b.ir(0, .12, 11); else if (u < 1) b.ir((ataja ? fx * .9 : tx) * u, .12 + (ty - .12) * (u * (1.35 - .35 * u)), 11 - (ataja ? 10.55 : 12.6) * u);
    else if (kv > 0) { const [x, z] = b.fin || [0, 3]; b.ir(mezcla(x, 0, kv), .12, mezcla(z, 11, kv)); } else { if (ataja) { const r = 1 - Math.exp(-s * 1.3); b.ir(fx * .9 + tiro * r * 3.8, pique(ty, s), .45 + r * 3.2); } else if (afuera) { const r = 1 - Math.exp(-s * 1.4); b.ir(tx * (1 + r * .5), pique(ty, s), -1.6 - r * 3.4); } else { const r = acota(s / .5); b.ir(tx, pique(ty, s), -1.6 - Math.sin(r * Math.PI) * .32 + r * .25); } b.fin = [b.position.x, b.position.z]; }
    const es = t > pega + .46 && !kv ? (ataja ? 'ataja' : afuera ? 'afuera' : 'gol') : ''; if (es === 'gol' && antes !== 'gol') red?.golpe(tx, ty); antes = es; P.listo(); A.listo(); return es;
  }; g.pateador = P; g.arquero = A; g.pelota = b; return g;
}

/* ---------- Un partido: cada uno cuida su zona, se arrima a la jugada y la pelota va de pie a pie ---------- */
const BASE = [[0, 47], [-11, 34], [11, 34], [-20, 20], [0, 22], [20, 20], [-24, 3], [-11, 7], [0, 2], [11, 7], [24, 3]];
export function partido(padre, local, visita, arqueros = ['#35b27a', '#8d97a8'], centro = [0, 0], ancho = 1) {
  const E = [equipo(padre, 10, local), equipo(padre, 10, visita)], G = arqueros.map(c => equipo(padre, 1, { c, manga: c, corto: '#1b1d24', media: '#1b1d24' })), b = pelota(padre), T = 2.3, lugar = [[], []]; let ida = -1, de = [0, 0], sello = -1;
  const quien = i => [(i * 7 + 3) % 11, i % 5 < 3 ? 0 : 1], zona = (n, e, t, bx, bz) => { const s = e ? -1 : 1, [x, z] = BASE[n]; return n ? [(x * s * ancho + Math.sin(t * .33 + n * 1.7 + e * 2) * 3.5) * .8 + bx * .2, (z * s * .74 + Math.cos(t * .27 + n * 2.3) * 4) * .72 + bz * .3] : [bx * .06, z * s + acota(-bz * s * .1, -3, 0) * s]; };
  return t => {
    const i = Math.floor(t / T), h = t % T / T, [n, e] = quien(i), [m, f] = quien(i + 1), dt = tiempo.dt, corte = sello < tiempo.n - 4, bx0 = b.position.x - centro[0], bz0 = b.position.z - centro[1]; sello = tiempo.n; if (corte) ida = -1;
    for (const e2 of [0, 1]) for (let j = 0; j < 11; j++) { const p = lugar[e2][j] ??= zona(j, e2, t, 0, 0); let [x, z] = zona(j, e2, t, bx0, bz0); if (j) { const recibe = j === m && e2 === f && h > .2, lleva = j === n && e2 === e && h < .34, cerca = 1 - suave(3, 13, Math.hypot(bx0 - x, bz0 - z)); if (recibe && ida === i) [x, z] = hasta; else if (lleva) { x = p[0] + (e ? 1 : -1) * 0; z = p[1] + (e ? 5 : -5); } else { x = mezcla(x, bx0 + (e2 ? 1.6 : -1.6), cerca * .62); z = mezcla(z, bz0 + (e2 ? -2 : 2), cerca * .62); } }
      const dx = x - p[0], dz = z - p[1], d = Math.hypot(dx, dz), v = Math.min(j ? 6.6 : 3, d * 1.5); p[2] = mezcla(p[2] ?? 0, v, 1 - Math.exp(-dt * 3)); if (d > .15 && dt) { const q = Math.min(1, p[2] * dt / d); p[0] += dx * q; p[1] += dz * q; } }
    const A = lugar[e][n], Z = lugar[f][m]; if (ida !== i) { ida = i; de = [bx0, bz0]; hasta = [mezcla(Z[0], A[0], .12), mezcla(Z[1], A[1], .12)]; }
    // primero la lleva unos metros y después la pasa: sale fuerte y llega frenando
    if (h < .34) { const q = suave(0, .12, h); pasa = [mezcla(de[0], A[0], q), mezcla(de[1], A[1] + (e ? .7 : -.7) - Math.sin(h * 26) * .18, q)]; b.ir(pasa[0] + centro[0], .12, pasa[1] + centro[1]); } else { const u = (h - .34) / .66, q = 1 - (1 - u) ** 1.7, alta = i % 4 === 1 ? 3.2 : 0; b.ir(mezcla(pasa[0], hasta[0], q) + centro[0], .12 + Math.sin(u * Math.PI) * alta, mezcla(pasa[1], hasta[1], q) + centro[1]); }
    const bx = b.position.x - centro[0], bz = b.position.z - centro[1]; for (const e2 of [0, 1]) { for (let j = 0; j < 11; j++) { const p = lugar[e2][j], giro = Math.atan2(bx - p[0], bz - p[1]), q = p[0] + centro[0], z = p[1] + centro[1], pega = j === n && e2 === e && h > .27 && h < .42; j ? E[e2].poner(j - 1, q, 0, z, giro, pega ? POSES.patear : POSES.correr, (h - .27) / .15, 1) : G[e2].poner(0, q, 0, z, giro, POSES.arquero, t); } E[e2].listo(); G[e2].listo(); }
    return b.position;
  };
  var hasta, pasa;
}

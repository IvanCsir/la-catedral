// La gente de las escenas de historia.html desde 1968: jugadores articulados (corren, patean, vuelan, festejan), hinchadas que saltan,
// banderas y papelitos. Lo usan js/escenas.js, js/jugadas.js y, sobre el velódromo, js/escenas-viejas.js. Cada muñeco mira hacia +z.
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

/* ---------- El esqueleto: uno solo, que posa por todos ---------- */
const N = {}; { const nodo = (n, p, x, y, z) => { const o = N[n] = new THREE.Object3D(); o.position.set(x, y, z); o.reposo = o.position.clone(); p?.add(o); return o; };
  const r = nodo('raiz', null, 0, 0, 0), c = nodo('cadera', r, 0, .92, 0), t = nodo('torso', c, 0, 0, 0); nodo('cabeza', t, 0, .66, 0);
  for (const [l, s] of [['I', 1], ['D', -1]]) { nodo('codo' + l, nodo('brazo' + l, t, s * .235, .52, 0), 0, -.28, 0); nodo('rodilla' + l, nodo('pierna' + l, c, s * .095, 0, 0), 0, -.43, 0); } }
const NODOS = Object.values(N);

const geo = {
  torso: new THREE.CylinderGeometry(.215, .165, .56, 16, 1).scale(1, 1, .64).translate(0, .3, 0),
  corto: junta([new THREE.CylinderGeometry(.17, .19, .2, 12).scale(1, 1, .72).translate(0, -.03, 0)].map(lisa)),
  brazo: junta([new THREE.SphereGeometry(.078, 10, 8).translate(0, -.005, 0), new THREE.CylinderGeometry(.075, .062, .25, 9).translate(0, -.13, 0)].map(lisa)),
  codo: junta([new THREE.CylinderGeometry(.043, .034, .25, 8).translate(0, -.11, 0), new THREE.SphereGeometry(.045, 8, 6).translate(0, -.26, 0)].map(lisa)),
};
const cabeza = (piel, pelo, rulos) => junta([pinta(new THREE.CylinderGeometry(.055, .06, .12, 8).translate(0, -.02, 0), piel), pinta(new THREE.SphereGeometry(.112, 14, 12).scale(.94, 1.18, 1).translate(0, .13, .005), piel), pinta(new THREE.SphereGeometry(rulos ? .15 : .121, 14, 10, 0, 6.3, 0, rulos ? 1.9 : 1.5).scale(1, 1.12, 1.04).rotateX(-.42).translate(0, .145, -.012), pelo), pinta(caja(.03, .04, .03, 0, .115, .115), piel)]);
const pierna = (tela, piel, largo) => junta(largo ? [pinta(new THREE.CylinderGeometry(.092, .072, .46, 9).translate(0, -.21, 0), tela)] : [pinta(new THREE.CylinderGeometry(.105, .1, .25, 10).translate(0, -.1, 0), tela), pinta(new THREE.CylinderGeometry(.072, .055, .24, 9).translate(0, -.32, 0), piel)]);
const canilla = (media, piel, botin, largo) => junta([pinta(new THREE.CylinderGeometry(.056, .058, .1, 8).translate(0, -.02, 0), largo ? media : piel), pinta(new THREE.CylinderGeometry(.064, .043, .36, 9).translate(0, -.23, 0), media), pinta(caja(.09, .075, .25, 0, -.45, .05), botin)]);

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
  t.wrapS = THREE.RepeatWrapping; t.offset.x = .5; camisetas.set(k, t); return t;
}
const PIELES = ['#d9a982', '#c78f68', '#e2b793', '#a9714d'];

/* ---------- Un equipo (o uno solo): todos con la misma ropa ---------- */
// ropa: { c: camiseta o color, manga, corto, media, botin, piel, pelo, rulos, largo (pantalón largo), numero }
export function equipo(padre, n, ropa, { colores } = {}) {
  const r = { c: 'lepra', manga: '#2145ad', corto: '#f4f4f0', media: '#2145ad', botin: '#17181c', piel: PIELES[0], pelo: '#2a1d14', ...ropa }, g = new THREE.Group(); padre.add(g);
  const lienzo = mate(0xffffff, colores ? {} : { map: camiseta(r.c, r.numero) }), manga = mate(colores ? 0xffffff : r.manga), piel = mate(r.piel);
  const partes = [['torso', geo.torso, [lienzo, manga, manga]], ['cadera', geo.corto, mate(r.corto)], ['cabeza', cabeza(r.piel, r.pelo, r.rulos), mColor], ['brazo', geo.brazo, manga], ['codo', geo.codo, r.largo ? manga : piel], ['pierna', pierna(r.corto, r.piel, r.largo), mColor], ['rodilla', canilla(r.largo ? r.corto : r.media, r.piel, r.botin, r.largo), mColor]]
    .map(([nombre, ge, m]) => { const par = !N[nombre], im = new THREE.InstancedMesh(ge, m, par ? n * 2 : n); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; g.add(im); return { im, nodos: par ? [N[nombre + 'I'], N[nombre + 'D']] : [N[nombre]], tinte: colores && ['torso', 'brazo', 'codo'].includes(nombre) && !(nombre === 'codo' && !r.largo) }; });
  if (colores) { const c = new THREE.Color(); for (const p of partes) if (p.tinte) for (let i = 0; i < n; i++) p.nodos.forEach((_, j) => p.im.setColorAt(i * p.nodos.length + j, c.set(colores[i % colores.length]))); }
  g.n = n;
  // y: altura del piso; pose: una de POSES, con sus argumentos
  g.poner = (i, x, y, z, giro, pose = POSES.parado, ...args) => {
    for (const o of NODOS) { o.position.copy(o.reposo); o.rotation.set(0, 0, 0); } N.raiz.position.set(x, y, z); N.raiz.rotation.y = giro; N.raiz.rotation.order = 'YXZ'; pose(...args); N.raiz.updateMatrixWorld(true);
    for (const p of partes) p.nodos.forEach((o, j) => p.im.setMatrixAt(i * p.nodos.length + j, o.matrixWorld));
  };
  g.listo = () => { for (const p of partes) p.im.instanceMatrix.needsUpdate = true; };
  g.cuantos = k => { for (const p of partes) p.im.count = k * p.nodos.length; };
  return g;
}

export const POSES = {
  parado(t = 0, i = 0) { const s = Math.sin(t * 1.3 + i * 2); N.torso.rotation.set(.03, s * .06, 0); N.brazoI.rotation.set(.05, 0, .13); N.brazoD.rotation.set(.05, 0, -.13); N.codoI.rotation.x = N.codoD.rotation.x = -.2; N.cabeza.rotation.y = Math.sin(t * .7 + i) * .35; N.piernaI.rotation.z = .07; N.piernaD.rotation.z = -.07; },
  jarra(t = 0, i = 0) { POSES.parado(t, i); N.brazoI.rotation.set(.3, 0, .75); N.brazoD.rotation.set(.3, 0, -.75); N.codoI.rotation.z = -1.7; N.codoD.rotation.z = 1.7; N.cabeza.rotation.x = .2; },
  correr(f, a = 1) { const s = Math.sin(f), c = Math.cos(f); N.cadera.position.y += Math.abs(c) * .06 * a - .03; N.torso.rotation.set(.2 * a, s * .16, 0); N.piernaI.rotation.x = -s * .95 * a; N.piernaD.rotation.x = s * .95 * a; N.rodillaI.rotation.x = (.25 + Math.max(0, c) * 1.25) * a; N.rodillaD.rotation.x = (.25 + Math.max(0, -c) * 1.25) * a; N.brazoI.rotation.set(s * .85 * a, 0, .16); N.brazoD.rotation.set(-s * .85 * a, 0, -.16); N.codoI.rotation.x = N.codoD.rotation.x = -.35 - 1.1 * a; },
  caminar(f) { POSES.correr(f, .42); N.torso.rotation.x = .04; N.codoI.rotation.x = N.codoD.rotation.x = -.3; },
  // con los brazos arriba, a los saltos
  saltar(t, i = 0, alto = .42) { const f = t * 6.2 + i * 1.7, s = Math.abs(Math.sin(f)); N.raiz.position.y += s * alto; const d = 1 - s; N.piernaI.rotation.x = N.piernaD.rotation.x = -d * .35; N.rodillaI.rotation.x = N.rodillaD.rotation.x = d * .6 + .15; N.brazoI.rotation.set(-2.75 + Math.sin(f * 2) * .25, 0, .3); N.brazoD.rotation.set(-2.75 - Math.sin(f * 2) * .25, 0, -.3); N.codoI.rotation.x = N.codoD.rotation.x = -.35; N.cabeza.rotation.x = -.2; },
  gritar(f, i = 0) { POSES.correr(f, .9); N.brazoI.rotation.set(-2.5, 0, .55 + Math.sin(f) * .15); N.brazoD.rotation.set(-2.5, 0, -.55); N.codoI.rotation.x = N.codoD.rotation.x = -.2; N.cabeza.rotation.x = -.2; },
  // brazos cruzados arriba: el árbitro que para el partido
  basta(t = 0) { const a = Math.sin(t * 2.4) * .5; N.brazoI.rotation.set(-2.9, 0, -.15 + a); N.brazoD.rotation.set(-2.9, 0, .15 - a); N.piernaI.rotation.z = .09; N.piernaD.rotation.z = -.09; },
  lamento(t = 0, i = 0) { POSES.parado(t, i); N.torso.rotation.x = .3; N.brazoI.rotation.set(-2.2, 0, .55); N.brazoD.rotation.set(-2.2, 0, -.55); N.codoI.rotation.set(-2.1, 0, 0); N.codoD.rotation.set(-2.1, 0, 0); N.cabeza.rotation.x = .45; },
  // k: 0 arma la patada, .5 le pega, 1 termina. pie: 1 derecha, -1 zurda
  patear(k, pie = 1) { const [a, b, ra, rb, m, o] = pie > 0 ? [N.piernaD, N.piernaI, N.rodillaD, N.rodillaI, N.brazoI, N.brazoD] : [N.piernaI, N.piernaD, N.rodillaI, N.rodillaD, N.brazoD, N.brazoI], atras = suave(0, .3, k) * (1 - suave(.32, .55, k)), pega = suave(.32, .62, k); a.rotation.x = atras * 1.05 - pega * 1.25; ra.rotation.x = atras * 1.5 + (1 - pega) * .3; b.rotation.x = .1 + pega * .15; rb.rotation.x = .25; N.torso.rotation.set(.05 - atras * .12 + pega * .22, pie * (atras * .4 - pega * .4), 0); m.rotation.set(-.9 * atras - .4 * pega, 0, pie * (.9 + atras * .3)); o.rotation.set(.7 * pega, 0, -pie * .5); N.cabeza.rotation.x = .3; },
  // el arquero que espera, agazapado
  arquero(t = 0) { const b = Math.abs(Math.sin(t * 3.4)); N.cadera.position.y -= .13 + b * .03; N.torso.rotation.x = .42; N.piernaI.rotation.set(-.55, 0, .26); N.piernaD.rotation.set(-.55, 0, -.26); N.rodillaI.rotation.x = N.rodillaD.rotation.x = .85; N.brazoI.rotation.set(-.7, 0, .85); N.brazoD.rotation.set(-.7, 0, -.85); N.codoI.rotation.x = N.codoD.rotation.x = -.5; N.cabeza.rotation.x = -.35; },
  // el arquero que vuela: lado -1 o 1 (hacia ±x de él), k de 0 a 1; alto, cuánto se despega
  volar(k, lado, alto = .75) { if (!lado) { POSES.arquero(0); N.brazoI.rotation.set(-1.5 * k - .7, 0, .3); N.brazoD.rotation.set(-1.5 * k - .7, 0, -.3); return; } const g = suave(0, .55, k), y = Math.sin(acota(k) * Math.PI) * alto; N.raiz.rotation.z = -lado * g * 1.5; N.raiz.position.y += y + g * .16; N.brazoI.rotation.set(-2.9 * g, 0, .2); N.brazoD.rotation.set(-2.9 * g, 0, -.2); N.piernaI.rotation.x = -.3 * g; N.piernaD.rotation.x = .35 * g; N.rodillaI.rotation.x = .5 * g; N.rodillaD.rotation.x = .7 * g; },
  // con las piernas abiertas: por ahí pasa el caño
  abierto(t = 0) { N.cadera.position.y -= .1; N.piernaI.rotation.set(-.12, 0, .42); N.piernaD.rotation.set(.12, 0, -.42); N.rodillaI.rotation.x = N.rodillaD.rotation.x = .2; N.torso.rotation.x = .28; N.brazoI.rotation.set(-.3, 0, .8); N.brazoD.rotation.set(-.3, 0, -.8); N.cabeza.rotation.x = .3; },
  enAndas(t = 0) { N.piernaI.rotation.set(-1.45, 0, .22); N.piernaD.rotation.set(-1.45, 0, -.22); N.rodillaI.rotation.x = N.rodillaD.rotation.x = 1.5; const s = Math.sin(t * 5) * .25; N.brazoI.rotation.set(-2.8 + s, 0, .4); N.brazoD.rotation.set(-2.8 - s, 0, -.4); },
  // las manos arriba y juntas: levanta una copa o sostiene un trapo
  levanta(t = 0) { N.brazoI.rotation.set(-2.7, 0, -.12); N.brazoD.rotation.set(-2.7, 0, .12); N.codoI.rotation.x = N.codoD.rotation.x = -.25; N.cabeza.rotation.x = -.35; },
  sostiene(t = 0, i = 0) { POSES.parado(t, i); N.brazoI.rotation.set(-1.35, 0, .2); N.brazoD.rotation.set(-1.35, 0, -.2); N.codoI.rotation.x = N.codoD.rotation.x = -.7; },
  sentado() { N.cadera.position.y = .5; N.piernaI.rotation.x = N.piernaD.rotation.x = -1.5; N.rodillaI.rotation.x = N.rodillaD.rotation.x = 1.5; },
};

/* ---------- Las hinchadas: muchos, más simples, y el salto lo hace la placa ---------- */
export const TONOS = { lepra: ['#2145ad', '#2145ad', '#1b2f78', '#f1f2f4', '#f1f2f4', '#5f83d6', '#2a2d38', '#3a57b8'], sepia: ['#2145ad', '#f1f0ea', '#8b8577', '#3a3a42', '#d8d1c0', '#5b6b9a'], flu: ['#7b1836', '#7b1836', '#0c6b47', '#f3f3f0', '#f3f3f0', '#2a2d38'], brown: ['#17181c', '#17181c', '#d8b53a', '#f3f3f0', '#3a3a42'], argentinos: ['#cf2230', '#cf2230', '#f3f3f0', '#2a2d38'] };
const cuerpos = [false, true].map(arriba => ({ ropa: junta([caja(.4, .6, .24, 0, 1.13, 0), ...[-1, 1].map(s => arriba ? palo([s * .24, 1.36, 0], [s * .33, 1.92, .05], .055, 5) : caja(.1, .56, .13, s * .26, 1.12, 0))].map(lisa)), resto: junta([pinta(new THREE.IcosahedronGeometry(.135, 1).translate(0, 1.6, 0), '#d3a27c'), pinta(new THREE.SphereGeometry(.142, 8, 5, 0, 6.3, 0, 1.45).translate(0, 1.62, -.012), '#2b2019'), pinta(caja(.34, .84, .2, 0, .42, 0), '#2b2f3d')]) }));
export function multitud(padre, puestos, reloj, { tonos = TONOS.lepra, salto = 1, sombra, brazos = .5 } = {}) {
  const g = new THREE.Group(), uF = { value: salto }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eje = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), v = new THREE.Vector3(), e = new THREE.Vector3(); padre.add(g);
  const salta = o => { const m = mate(0xffffff, o); m.onBeforeCompile = s => { s.uniforms.uT = reloj; s.uniforms.uF = uF; s.vertexShader = 'uniform float uT,uF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fa=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.2)))*43758.5);transformed.y+=uF*(.03+.36*abs(sin(uT*(4.6+fa*.8)+fa*2.2)));'); }; return m; }, mR = salta(), mC = salta({ vertexColors: true });
  const dos = [[], []]; for (const p of puestos) dos[az() < brazos ? 1 : 0].push(p); g.capas = [];
  dos.forEach((l, j) => { if (!l.length) return; const A = new THREE.InstancedMesh(cuerpos[j].ropa, mR, l.length), B = new THREE.InstancedMesh(cuerpos[j].resto, mC, l.length); l.forEach(([x, y, z, r = 0, t], i) => { m4.compose(v.set(x, y, z), q.setFromAxisAngle(eje, r), e.setScalar(entre(.92, 1.06))); A.setMatrixAt(i, m4); B.setMatrixAt(i, m4); A.setColorAt(i, c.set(t ?? tonos[Math.floor(az() * tonos.length)])); }); for (const o of [A, B]) { o.frustumCulled = false; o.castShadow = !!sombra; g.add(o); } g.capas.push([l, A, B]); });
  g.salto = uF;
  // para una columna que camina: corre a cada uno, f(puesto) devuelve x, y, z y giro
  g.mover = f => { for (const [l, A, B] of g.capas) { l.forEach((p, i) => { const [x, y, z, r] = f(p); m4.compose(v.set(x, y, z), q.setFromAxisAngle(eje, r), e.setScalar(1)); A.setMatrixAt(i, m4); B.setMatrixAt(i, m4); }); A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true; } };
  return g;
}

/* ---------- Banderas, papelitos, globos y carteles ---------- */
const telaLepra = tela(64, 64, g => { g.fillStyle = '#2145ad'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.fillRect(0, 22, 64, 20); }), telaAzul = tela(8, 8, g => { g.fillStyle = '#2145ad'; g.fillRect(0, 0, 8, 8); });
// puestos: x, y, z (el pie del mástil), giro y tamaño
export function banderas(padre, puestos, reloj, { w = 1.9, h = 1.25, mastil = 3, lisas } = {}) {
  const g = new THREE.Group(); padre.add(g); const paño = new THREE.PlaneGeometry(w, h, 10, 1).translate(w / 2, mastil - h / 2, 0), m = mate(0xffffff, { map: lisas ? telaAzul : telaLepra, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uT = reloj; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat fb=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3;transformed.z+=sin(uT*6.-position.x*3.2+fb)*.13*position.x;transformed.y+=sin(uT*4.-position.x*2.+fb)*.05*position.x;`); };
  const A = new THREE.InstancedMesh(paño, m, puestos.length), B = new THREE.InstancedMesh(palo([0, 0, 0], [0, mastil, 0], .028, 5), mate(0xd8d8d2), puestos.length), o = new THREE.Object3D(); for (const x of [A, B]) { x.frustumCulled = false; x.castShadow = true; g.add(x); }
  g.poner = (i, x, y, z, r = 0, t = 1, inclina = 0) => { o.position.set(x, y, z); o.rotation.set(0, r, inclina, 'YXZ'); o.scale.setScalar(Math.max(.001, t)); o.updateMatrix(); A.setMatrixAt(i, o.matrix); B.setMatrixAt(i, o.matrix); };
  g.listo = () => { A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true; }; puestos.forEach((p, i) => g.poner(i, ...p)); g.paños = A; return g;
}
// una caja de aire llena de papelitos que caen; k dice cuántos se ven
export function papelitos(padre, reloj, [cx, cy, cz], [sx, sy, sz], n = 900) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(.15, .11), a = new Float32Array(n * 3), b = new Float32Array(n * 2); g.index = q.index; g.setAttribute('position', q.attributes.position); for (let i = 0; i < n; i++) { a.set([entre(-sx, sx) + cx, entre(0, sy), entre(-sz, sz) + cz], i * 3); b.set([az() * 6.28, az()], i * 2); }
  g.setAttribute('o', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('v', new THREE.InstancedBufferAttribute(b, 2)); g.instanceCount = n; const uK = { value: 0 };
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: reloj, uK, uH: { value: sy }, uY: { value: cy } }, vertexShader: 'uniform float uT,uK,uH,uY;attribute vec3 o;attribute vec2 v;varying float l;varying float w;void main(){float y=mod(o.y-uT*(1.1+v.y*.9),uH);vec3 p=vec3(o.x+sin(uT*1.4+v.x)*.7,uY+y,o.z+cos(uT*1.1+v.x*2.)*.7);float r=uT*(3.+v.y*4.)+v.x;vec3 e=position;e=vec3(e.x,e.y*cos(r),e.y*sin(r));e=vec3(e.x*cos(v.x)-e.z*sin(v.x),e.y,e.x*sin(v.x)+e.z*cos(v.x));l=.72+.28*abs(cos(r));w=step(.38,v.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+e*step(fract(v.x*7.7),uK)*1.25,1.);}', fragmentShader: 'varying float l;varying float w;void main(){gl_FragColor=vec4(mix(vec3(.18,.36,.86),vec3(.97),w)*l,1.);}' })); o.frustumCulled = false; padre.add(o); let meta = 0, hasta = 0;
  return { tirar(s = 9) { meta = 1; hasta = reloj.value + s; }, siempre(k) { meta = k; hasta = Infinity; }, cuadro(dt) { if (reloj.value > hasta) meta = 0; uK.value += (meta - uK.value) * Math.min(1, dt * (meta ? 5 : .9)); o.visible = uK.value > .01; } };
}
export function globos(padre, reloj, [x0, x1, y, z0, z1], n = 160) {
  const g = new THREE.SphereGeometry(.2, 10, 8).scale(1, 1.2, 1), m = mate(0xffffff), uS = { value: -99 }; m.onBeforeCompile = s => { s.uniforms.uT = reloj; s.uniforms.uS = uS; s.vertexShader = 'uniform float uT,uS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fa=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.2)))*43758.5);float tg=max(0.,uT-uS-fa*2.5);transformed*=step(.001,uT-uS)*(1.-step(16.,uT-uS));transformed+=vec3(sin(tg*.9+fa*9.)*.5*min(1.,tg)+tg*.35,tg*(2.1+fa*1.1),cos(tg*.7+fa*7.)*.4*min(1.,tg));'); };
  const o = new THREE.InstancedMesh(g, m, n), m4 = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < n; i++) { o.setMatrixAt(i, m4.setPosition(entre(x0, x1), y + entre(0, 1), entre(z0, z1))); o.setColorAt(i, c.set(i % 2 ? '#2f55c4' : '#f4f4f2')); } o.frustumCulled = false; padre.add(o); return { soltar() { uS.value = reloj.value; } };
}
export function cartel(padre, w, h, dibujar, { x = 0, y = 0, z = 0, giro = 0, luz } = {}) {
  const t = tela(1024, Math.round(1024 * h / w), dibujar), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), luz ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : mate(0xffffff, { map: t, side: THREE.DoubleSide })); o.position.set(x, y, z); o.rotation.y = giro; padre.add(o); return o;
}
export const pelota = (padre, c = 0xf6f6f2) => { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(.13, 2), mate(c)); o.castShadow = true; padre.add(o); return o; };

/* ---------- Un penal: el arco está en z=0 y se patea hacia -z ---------- */
// tiro y vuelo: -1, 0 o 1 (hacia ±x); ataja si coinciden y no se va afuera. Devuelve una función que lo mueve: t son los segundos desde que arranca la carrera
export function penal(padre, pateador, arquero, { pie = 1, bola = 0xf6f6f2 } = {}) {
  const g = new THREE.Group(), P = equipo(g, 1, pateador), A = equipo(g, 1, arquero), b = pelota(g, bola); padre.add(g);
  g.mover = (t, tiro, vuelo, { afuera, alto = 1.2, reloj = 0 } = {}) => {
    const k = acota(t / 1.05), pega = 1.2, u = acota((t - pega) / .52), ataja = !afuera && tiro === vuelo, tx = afuera ? tiro * 5.4 : tiro * 2.7, ty = afuera ? 1.9 : alto; let gol = !ataja && !afuera;
    if (t < 1.05) P.poner(0, mezcla(pie * -2.1, pie * -.28, k), 0, mezcla(15.2, 11.35, k), Math.PI - pie * .42 * (1 - k), t > .02 ? POSES.correr : POSES.parado, t > .02 ? t * 11 : reloj); else if (t < 1.75) P.poner(0, pie * -.28, 0, 11.35 - acota((t - 1.05) / .7) * .5, Math.PI, POSES.patear, (t - 1.05) / .32, pie); else if (gol) { const f = t - 1.75; P.poner(0, pie * -.28 + Math.min(5, f * 2.2), 0, 10.85 + Math.min(6, f * 2.7), .65, f < 2.3 ? POSES.gritar : POSES.saltar, f < 2.3 ? f * 11 : f, 0); } else P.poner(0, pie * -.28, 0, 10.85, Math.PI, POSES.lamento, reloj);
    const w = acota((t - 1.16) / .62); if (t < 1.16) A.poner(0, 0, 0, .15, 0, POSES.arquero, reloj); else if (ataja && t > 2.7) A.poner(0, vuelo * 1.6, 0, .5, 0, POSES.saltar, t - 2.7, 0); else if (afuera && t > 2.3) A.poner(0, vuelo * 1.4 - vuelo * Math.min(2, (t - 2.3) * 2.6), 0, .4 + Math.min(11, (t - 2.3) * 3.6), 0, POSES.gritar, t * 10); else A.poner(0, vuelo * 1.35 * suave(0, 1, w), 0, .15, 0, POSES.volar, w, vuelo, vuelo ? .55 : 0);
    if (t < pega) b.position.set(0, .13, 11); else if (ataja) { const z = 11 - 10.7 * u, r = acota((t - pega - .52) / .9); b.position.set(tx * .86 * u + tiro * r * 3.4, u < 1 ? .13 + (ty - .13) * u : Math.max(.13, ty * (1 - r * r * 1.6) + Math.abs(Math.sin(r * 7)) * .25 * (1 - r)), z + r * 3.4); } else { const l = afuera ? 1 + acota((t - pega - .52) / .6) * .6 : 1; b.position.set(tx * u * l, afuera ? .13 + (ty - .13) * u * l : u < 1 ? .13 + (ty - .13) * u : Math.max(.13, ty - 6 * Math.max(0, t - pega - .6) ** 2), 11 - (afuera ? 12.2 * l : 12.5) * u); }
    b.rotation.x = -t * 14 * u; P.listo(); A.listo(); return t > pega + .5 ? (ataja ? 'ataja' : afuera ? 'afuera' : 'gol') : '';
  }; g.pateador = P; g.arquero = A; return g;
}

/* ---------- Un partido: cada uno anda por su zona y la pelota va de uno a otro ---------- */
const BASE = [[0, 47], [-11, 34], [11, 34], [-20, 20], [0, 22], [20, 20], [-24, 3], [-11, 7], [0, 2], [11, 7], [24, 3]];
export function partido(padre, local, visita, arqueros = ['#35b27a', '#8d97a8'], centro = [0, 0], ancho = 1) {
  const A = equipo(padre, 10, local), B = equipo(padre, 10, visita), G = arqueros.map(c => equipo(padre, 1, { c, manga: c, corto: '#1b1d24', media: '#1b1d24' })), b = pelota(padre);
  return t => {
    const f = t / 1.7, i0 = Math.floor(f), q = j => [(j * 7 + 3) % 11, j % 5 < 3 ? 1 : -1], donde = ([n, eq], T) => [BASE[n][0] * eq * ancho + centro[0] + (n ? Math.sin(T * .5 + n * 1.7 + eq) * 5 : 0), BASE[n][1] * eq * (n ? .8 : 1) + centro[1] + (n ? Math.cos(T * .43 + n * 2.3) * 6 : 0)];
    const a = donde(q(i0), t), z = donde(q(i0 + 1), t), h = f % 1, bx = mezcla(a[0], z[0], h), bz = mezcla(a[1], z[1], h); b.position.set(bx, .2 + Math.sin(h * Math.PI) * (i0 % 3) * 1.4, bz);
    for (let n = 0; n < 11; n++) for (const [E, eq, j] of [[A, 1, 0], [B, -1, 1]]) { let [x, y] = donde([n, eq], t); const cerca = n && Math.hypot(bx - x, bz - y) < 12 ? .42 : 0; x += (bx - x) * cerca; y += (bz - y) * cerca; const giro = Math.atan2(bx - x, bz - y); if (n) E.poner(n - 1, x, 0, y, giro, POSES.correr, t * (cerca ? 10.5 : 7.5) + n * 1.3, cerca ? 1 : .6); else G[j].poner(0, x, 0, y, giro, POSES.arquero, t); }
    A.listo(); B.listo(); G[0].listo(); G[1].listo(); return b.position;
  };
}

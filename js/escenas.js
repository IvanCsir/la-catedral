// Lo que pasa en cada año del relato de historia.html, de 1968 en adelante: la caravana a San Juan, los penales, la invasión, la marcha.
// Cada escena se dibuja en un lienzo transparente. Las que tienen `foto` van arriba de una toma del estadio (vistas/historia-*.webp, sacada
// con la misma cámara por scripts/toma-historia.js); las otras arman su propio lugar y atrás sólo tienen un cielo (`cielo`).
import * as THREE from 'three';
import { POSES, TONOS, acota, az, banderas, caja, cartel, entre, equipo, globos, junta, mate, mezcla, multitud, palo, papelitos, partido, pelota, penal, pinta, suave, tela } from './munecos.js';
import { ROPA, golazo } from './jugadas.js';

export const PROPORCION = 1.6;
// p: la cámara; m: adónde mira; h: la hora de la toma, en minutos; foco: dónde está lo que importa, de 0 a 1 en el ancho de la toma
export const CAMARAS = {
  1993: { p: [-20, 2.2, -34], m: [14, 5, 50], fov: 50, h: 1080, foco: .64 },
  1999: { p: [30, 9, -30], m: [-40, 5, 30], fov: 55, h: 990, foco: .34 },
  2000: { p: [-24, 12, -48], m: [22, 4, 30], fov: 55, h: 840, foco: .62 },
  2007: { p: [5, 2.1, 25], m: [-9, 3.4, 52], fov: 52, h: 1215, foco: .34 },
  2011: { p: [6, 6.9, -67.6], m: [-3, 4.4, -20], fov: 58, h: 900, foco: .6 },
  2013: { p: [-102, 5.4, 46], m: [-88, 4.4, -20], fov: 52, h: 1150, foco: .36 },
  2015: { p: [-22, 2.4, 6], m: [44, 8, -2], fov: 50, h: 930, foco: .64 },
  2025: { p: [-28, 11, -50], m: [6, 4, 14], fov: 56, h: 690, foco: .62 },
  clasico: { p: [9, 2.3, -25], m: [6, 4.4, -56], fov: 52, h: 1000, foco: .34 },
  hoy: { p: [72, 36, -108], m: [-4, 13, 4], fov: 50, h: 1200 },
  // las que no tienen toma
  caravana: { p: [16, 4.6, 24], m: [6, 4.6, -10], fov: 46, foco: .36 },
  paternal: { p: [-3, 2.1, 22], m: [-5, 3.3, -4], fov: 50, foco: .64 },
  monumental: { p: [9, 2.4, 25], m: [7, 4.6, -6], fov: 52, foco: .36 },
  final: { p: [10, 2.5, 25], m: [7.5, 5, -6], fov: 52, foco: .36 },
  copa: { p: [3, 2.3, 26], m: [4.6, 4.4, -4], fov: 52, foco: .34 },
  maracana: { p: [-10, 2.5, 26], m: [-8, 6.4, -6], fov: 54, foco: .64 },
};

/* ---------- Piezas ---------- */
// las tribunas de hoy, con las medidas de js/oeste.js, este.js, sur.js y norte.js: origen, hacia dónde suben, largo, filas, huella, contrahuella, piso y primera fila
const TRIBUNAS = { oeste: [-39, 17.2, -1, 0, 72, 22, .85, .42, 1.65, 3.4], este: [40.2, 1.8, 1, 0, 105, 15, .7, .4, 1, 1.2], sur: [4, 54.6, 0, 1, 80.5, 29, .6, .4, .9, 1.2], norte: [.7, -53.6, 0, -1, 88.8, 15, .74, .38, .7, 5] };
let ralo = 1;   // en el celular va menos gente
function puestos(cual, { lleno = .8, de = 2, hasta = 99, paso = .62, si } = {}) {
  const [ox, oz, dx, dz, L, filas, huella, contra, piso, v0] = TRIBUNAS[cual], l = [];
  for (let r = de; r < Math.min(filas, hasta); r++) for (let u = -L / 2 + .8; u < L / 2 - .8; u += paso) { if (az() > lleno * ralo) continue; const v = v0 + (r + .45) * huella, q = u + entre(-.12, .12), x = ox + dx * v + (dz ? q : 0), z = oz + dz * v + (dx ? q : 0); if (si && !si(x, z, r, u)) continue; l.push([x, piso + (r + 1) * contra, z, Math.atan2(-dx, -dz) + entre(-.3, .3)]); }
  return l;
}
const mRed = new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, side: THREE.DoubleSide });
function arco(padre, x, z, sg) {   // sg: hacia qué z queda la red
  mRed.map ??= Object.assign(tela(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(0, 0, 64, 64); }), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: new THREE.Vector2(24, 8) });
  const g = new THREE.Group(); g.position.set(x, 0, z); padre.add(g); const p = new THREE.Mesh(junta([palo([-3.66, 0, 0], [-3.66, 2.44, 0], .06, 10), palo([3.66, 0, 0], [3.66, 2.44, 0], .06, 10), palo([-3.72, 2.44, 0], [3.72, 2.44, 0], .06, 10)]), mate(0xffffff)); p.castShadow = true;
  const red = new THREE.Mesh(junta([new THREE.PlaneGeometry(7.32, 2.44).translate(0, 1.22, 2 * sg), new THREE.PlaneGeometry(7.32, 2).rotateX(Math.PI / 2).translate(0, 2.44, sg), ...[-3.66, 3.66].map(q => new THREE.PlaneGeometry(2, 2.44).rotateY(Math.PI / 2).translate(q, 1.22, sg))]), mRed); g.add(p, red); return g;
}
// dónde cae en el piso un punto de la toma: u, de 0 a 1 en el ancho; d, a cuántos metros
const delante = (k, u, d) => { const { p, m, fov } = CAMARAS[k], a = Math.atan2(m[0] - p[0], m[2] - p[2]) - Math.atan((u * 2 - 1) * Math.tan(fov * Math.PI / 360) * PROPORCION); return [p[0] + Math.sin(a) * d, p[2] + Math.cos(a) * d, a + Math.PI]; };
const veLaCamara = (k, x, z, margen = .12) => { const { p, m, fov } = CAMARAS[k]; let a = Math.atan2(x - p[0], z - p[2]) - Math.atan2(m[0] - p[0], m[2] - p[2]); a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a) < Math.atan(Math.tan(fov * Math.PI / 360) * PROPORCION) + margen; };

// una cancha entera con las tribunas alrededor. No copia ninguna al detalle: cambian el tamaño, el techo, los colores y la gente
function cancha(c, { rx = 50, rz = 68, filas = 26, sube = .5, arranca = 1.4, cemento = 0x8d9096, tonos, visita, sector, techo, focos, carteles = '#141a3c', leyendas = [], n = 5200, curva = 3.2 }) {
  n *= ralo; const { g, k } = c, N = 120, borde = (a, d) => { const s = Math.sin(a), q = Math.cos(a), r = (Math.abs(q) ** curva + Math.abs(s) ** curva) ** (-1 / curva); return [(rx + d) * r * q, (rz + d) * r * s - 50]; };
  const pasto = tela(1024, 1408, (t, w, h) => { const X = m => w / 2 + m * w / 80, Z = m => h / 2 + m * h / 110; for (let i = 0; i < 20; i++) { t.fillStyle = i % 2 ? '#3b8240' : '#46914a'; t.fillRect(0, i * h / 20, w, h / 20 + 1); } for (let i = 0; i < 9000; i++) { t.fillStyle = `rgba(${az() < .5 ? 20 : 130},${az() < .5 ? 60 : 160},30,.06)`; t.fillRect(az() * w, az() * h, 4, 4); } t.strokeStyle = 'rgba(255,255,255,.92)'; t.lineWidth = 1.7; const R = (x, z, a, b) => t.strokeRect(X(x), Z(z), X(x + a) - X(x), Z(z + b) - Z(z)); R(-35, -50, 70, 100); R(-35, 0, 70, 0); t.beginPath(); t.arc(X(0), Z(0), 9.15 * w / 80, 0, 7); t.stroke(); for (const s of [-1, 1]) { R(-20.16, s < 0 ? -50 : 33.5, 40.32, 16.5); R(-9.16, s < 0 ? -50 : 44.5, 18.32, 5.5); t.beginPath(); t.arc(X(0), Z(s * 39), 2, 0, 7); t.stroke(); t.save(); t.beginPath(); t.rect(0, s < 0 ? Z(-33.5) : 0, w, Z(33.5)); t.clip(); t.beginPath(); t.arc(X(0), Z(s * 39), 9.15 * w / 80, 0, 7); t.stroke(); t.restore(); } });
  // el origen es el medio de la línea del arco norte, y la cancha sigue hacia +z
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(80, 110).rotateX(-Math.PI / 2).translate(0, 0, 50), mate(0xffffff, { map: pasto })), afuera = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, -.03, 50), mate(0x3c6b45)); piso.receiveShadow = true; g.add(piso, afuera);
  const prof = filas * .8, alto = arranca + filas * sube, pos = [], tiras = [[-.02, 0], [0, arranca], [prof, alto], [prof + .1, alto + 1.6], [prof + 2, alto + 1.6], [prof + 2, 0]];
  for (let i = 0; i < N; i++) for (let j = 0; j < tiras.length - 1; j++) { const P = (q, [d, y]) => { const [x, z] = borde(q / N * Math.PI * 2, d); return [x, y, z + 100]; }, A = P(i, tiras[j]), B = P(i + 1, tiras[j]), C = P(i, tiras[j + 1]), D = P(i + 1, tiras[j + 1]); pos.push(...A, ...C, ...B, ...B, ...C, ...D); }
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); t.computeVertexNormals(); g.add(new THREE.Mesh(t, mate(cemento, { side: THREE.DoubleSide })));
  const l = [], otros = []; for (let i = 0; i < n * 3 && l.length + otros.length < n; i++) { const a = az() * Math.PI * 2, f = Math.floor(az() * filas), [x, z] = borde(a, (f + .5) * .8), zz = z + 100; if (!veLaCamara(k, x, zz)) continue; (sector?.(x, zz) ? otros : l).push([x, arranca + f * sube, zz, Math.atan2(-x, 50 - zz) + entre(-.3, .3)]); }
  c.gente = [multitud(g, l, c.reloj, { tonos }), ...(otros.length ? [multitud(g, otros, c.reloj, { tonos: visita })] : [])];
  if (carteles) { const w = tela(2048, 64, (q, a, h) => { q.fillStyle = carteles; q.fillRect(0, 0, a, h); q.fillStyle = '#fff'; q.font = '800 44px Saira, sans-serif'; q.textBaseline = 'middle'; let x = 20, i = 0; while (x < a && leyendas.length) { const s = leyendas[i++ % leyendas.length]; q.fillText(s, x, h / 2 + 2); x += q.measureText(s).width + 90; } }); w.wrapS = THREE.RepeatWrapping; for (const [ancho, x, z, giro] of [[72, 0, -5.5, 0], [104, -39.5, 50, Math.PI / 2], [104, 39.5, 50, -Math.PI / 2]]) { const m = w.clone(); m.repeat.x = ancho / 32; const o = new THREE.Mesh(new THREE.PlaneGeometry(ancho, .95), focos ? new THREE.MeshBasicMaterial({ map: m }) : mate(0xffffff, { map: m })); o.position.set(x, .5, z); o.rotation.y = giro; g.add(o); } }
  if (techo) { const p2 = []; for (let i = 0; i < N; i++) { const P = (q, d, y) => { const [x, z] = borde(q / N * Math.PI * 2, d); return [x, y, z + 100]; }, A = P(i, prof * .5, alto + 13), B = P(i + 1, prof * .5, alto + 13), C = P(i, prof + 4, alto + 16), D = P(i + 1, prof + 4, alto + 16); p2.push(...A, ...C, ...B, ...B, ...C, ...D); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); q.computeVertexNormals(); g.add(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: techo, side: THREE.DoubleSide }))); }
  if (focos) { const brillo = new THREE.SpriteMaterial({ map: tela(64, 64, q => { const r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(235,242,255,.75)'); r.addColorStop(1, 'rgba(180,205,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); }), blending: THREE.AdditiveBlending, depthWrite: false }); for (let i = 0; i < 44; i++) { const [x, z] = borde(i / 44 * Math.PI * 2, techo ? prof * .5 : prof + 1), s = new THREE.Sprite(brillo); s.position.set(x, techo ? alto + 12.6 : alto + 3.4, z + 100); s.scale.setScalar(techo ? 4.6 : 3.4); g.add(s); } }
  arco(g, 0, 0, -1);
}
const animar = (c, meta, dt) => { for (const m of c.gente || []) m.salto.value += (meta - m.salto.value) * Math.min(1, dt * 3); };

/* ---------- Las escenas: arman lo suyo en g y devuelven lo que se mueve; t son los segundos desde que se empezó a ver ---------- */
const ESCENAS = {
  // 1968: unos 4.000 hinchas cruzan a San Juan en tren, ómnibus, camiones y autos
  caravana: { cielo: ['#5b8fc7', '#dfe7e6'], luz: 'dia', centro: [4, -4], crear(c) {
    const { g, reloj } = c, suelo = new THREE.Mesh(new THREE.PlaneGeometry(900, 700).rotateX(-Math.PI / 2).translate(0, -.02, -200), mate(0xb79c74)); suelo.receiveShadow = true; g.add(suelo); g.parent.fog = new THREE.Fog(0xdfe3de, 90, 560);
    const ruta = new THREE.Mesh(new THREE.PlaneGeometry(500, 8.4).rotateX(-Math.PI / 2), mate(0x55555a)); ruta.receiveShadow = true; g.add(ruta); { const r = []; for (let x = -200; x < 200; x += 9) r.push(caja(4, .02, .16, x, .02, 0)); g.add(new THREE.Mesh(junta(r), mate(0xe9e2c8))); }
    const via = [caja(500, .5, 3.6, 0, .25, -14), ...[-.75, .75].map(z => caja(500, .14, .1, 0, .57, -14 + z))]; { const m = new THREE.Mesh(junta([pinta(via[0], '#8d7d68'), pinta(via[1], '#5b5550'), pinta(via[2], '#5b5550')]), mate(0xffffff, { vertexColors: true })); m.receiveShadow = true; g.add(m); }
    // los cerros, las jarillas y los postes
    for (const [z, h, col, s] of [[-330, 62, 0x8a7f86, 1], [-250, 34, 0xa08a72, 2]]) { const p = []; for (let i = 0; i < 130; i++) { const X = -420 + i * 6.5, H = j => h * (.55 + .28 * Math.sin(j * .11 * s + s) + .2 * Math.sin(j * .31 + s * 3) + .08 * Math.sin(j * 1.3)); p.push(X, -1, z, X + 6.5, -1, z, X, H(i), z - 30, X + 6.5, -1, z, X + 6.5, H(i + 1), z - 30, X, H(i), z - 30); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.computeVertexNormals(); g.add(new THREE.Mesh(q, mate(col, { side: THREE.DoubleSide }))); }
    { const n = 460, o = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.7, 1).scale(1, .7, 1), mate(0xffffff), n), m = new THREE.Matrix4(), k = new THREE.Color(); for (let i = 0; i < n; i++) { let z = entre(-150, 18); if (Math.abs(z) < 6.5 || Math.abs(z + 14) < 3.2) z = -20 - az() * 60; const s = entre(.5, 1.7); o.setMatrixAt(i, m.makeScale(s, s, s).setPosition(entre(-150, 110), .3 * s, z)); o.setColorAt(i, k.set(['#6d7443', '#7f7f4d', '#8d8455'][i % 3])); } o.castShadow = true; g.add(o); }
    { const p = []; for (let x = -160; x < 130; x += 22) p.push(palo([x, 0, -8], [x, 6.6, -8], .1), caja(.1, .1, 1.8, x, 6.1, -8)); g.add(new THREE.Mesh(junta(p.map(q => pinta(q, '#5a4736'))), mate(0xffffff, { vertexColors: true }))); }
    const rueda = (x, z, r = .48) => pinta(new THREE.CylinderGeometry(r, r, .3, 14).rotateX(Math.PI / 2).translate(x, r, z), '#1b1b1d'), mC = mate(0xffffff, { vertexColors: true }), arma = (l, x, z, v) => { const o = new THREE.Group(), m = new THREE.Mesh(junta(l), mC); m.castShadow = m.receiveShadow = true; o.add(m); o.position.set(x, 0, z); o.v = v; o.x0 = x; g.add(o); return o; };
    // todos van hacia la izquierda (-x)
    const camion = (x, col) => { const o = arma([pinta(caja(2, 1.5, 2.2, -3.1, 1.55, 0), col), pinta(caja(1.5, .8, 2, -2.8, 2.6, 0), col), pinta(caja(.05, .6, 1.8, -3.57, 2.6, 0), '#2b3a48'), pinta(caja(1.1, .6, 2.05, -2.8, 2.65, 0), '#2b3a48'), pinta(caja(1.1, .9, 1.7, -4.6, 1.2, 0), col), pinta(caja(5.6, .18, 2.4, .9, 1.1, 0), '#4a3d30'), ...[-1.15, 1.15].flatMap(z => [0, .4].map(y => pinta(caja(5.6, .22, .08, .9, 1.45 + y, z), '#8a6a44'))), pinta(caja(.08, .8, 2.4, 3.66, 1.6, 0), '#8a6a44'), ...[-4.4, 1.6, 2.7].flatMap(q => [-1, 1].map(s => rueda(q, s)))], x, 1.9, 0), l = []; for (let i = 0; i < 26; i++) l.push([-1.5 + (i % 7) * .78 + entre(-.1, .1), 1.2, -.85 + Math.floor(i / 7) * .55, entre(-.8, .8)]); multitud(o, l, reloj, { sombra: true, tonos: TONOS.sepia }); banderas(o, [[-1.2, 1.2, .9, Math.PI, 1.05], [2.6, 1.2, -.8, Math.PI, 1.15]].map(b => [b[0], b[1], b[2], 0, b[4]]), reloj); return o; };
    const omnibus = (x, col) => { const l = [pinta(caja(9.6, 1.3, 2.4, 0, 1.15, 0), col), pinta(caja(9.4, 1.05, 2.3, 0, 2.2, 0), '#26333f'), pinta(caja(9.6, .3, 2.4, 0, 2.85, 0), '#ece7d6'), pinta(caja(9.62, .16, 2.42, 0, 1.55, 0), '#ece7d6')]; for (let i = 0; i <= 8; i++) l.push(pinta(caja(.14, 1.05, 2.4, -4.7 + i * 1.17, 2.2, 0), '#ece7d6')); for (const q of [-3.2, 3]) for (const s of [-1.05, 1.05]) l.push(rueda(q, s, .5)); const o = arma(l, x, 1.9, 0), p = []; for (let i = 0; i < 7; i++) p.push([-4 + i * 1.17, .95, 1.12, entre(-.4, .4)]); multitud(o, p, reloj, { salto: .3, brazos: .8, tonos: TONOS.sepia }); banderas(o, [[-2.4, .9, 1.25, 0, .8], [2.3, .9, 1.25, 0, .8]], reloj); return o; };
    const auto = (x, col, z = 1.9) => { const o = arma([pinta(caja(4.1, .62, 1.65, 0, .72, 0), col), pinta(caja(2.2, .56, 1.45, .25, 1.28, 0), '#2a3641'), pinta(caja(1.9, .1, 1.4, .25, 1.6, 0), col), pinta(caja(.12, .56, 1.47, .25, 1.28, 0), col), pinta(caja(.08, .14, 1.7, -2.06, .55, 0), '#d9d9d4'), pinta(caja(.05, .16, 1.2, -2.07, .85, 0), '#f3ecc8'), ...[-1.25, 1.25].flatMap(q => [-.75, .75].map(s => rueda(q, s, .34)))], x, z, 0); banderas(o, [[.9, .5, .9, 0, .75]], reloj); return o; };
    const fila = [camion(-10, '#a33b2c'), auto(-1.5, '#e8e3d2'), omnibus(8, '#2b4da8'), camion(21, '#2f5d4a'), auto(30, '#5f86b0'), auto(36.5, '#c9b25a'), omnibus(46, '#9a3f34'), camion(59, '#30509c'), auto(68, '#7a2f2a'), omnibus(-24, '#3c6f63'), auto(-35, '#dcdcd6'), camion(-46, '#8a6a2c')];
    const vagones = Array.from({ length: 8 }, (_, i) => { const loco = !i, l = loco ? [pinta(caja(13, 2.3, 2.7, 0, 2.2, 0), '#a4322a'), pinta(caja(13.05, .3, 2.74, 0, 2, 0), '#ecdca8'), pinta(caja(3, .9, 2.6, -4.4, 3.7, 0), '#a4322a'), pinta(caja(2.4, .6, 2.62, -4.4, 3.7, 0), '#27323c'), pinta(caja(8, .4, 1.8, 2, 3.5, 0), '#5c2420')] : [pinta(caja(15.4, 1.2, 2.7, 0, 1.75, 0), '#7a3a2a'), pinta(caja(15.2, .95, 2.6, 0, 2.8, 0), '#232c34'), pinta(caja(15.4, .45, 2.75, 0, 3.45, 0), '#cbbf9f')]; if (!loco) for (let j = 0; j <= 10; j++) l.push(pinta(caja(.3, .95, 2.7, -7.55 + j * 1.51, 2.8, 0), '#7a3a2a')); for (const q of [-5, -3.6, 3.6, 5]) for (const s of [-.75, .75]) l.push(rueda(q, s, .42)); const o = arma(l, i ? 16.2 * i - .8 : 0, -14, 0); o.children[0].position.y = .6; if (!loco) { const p = []; for (let j = 0; j < 10; j++) if (az() < .8) p.push([-6.8 + j * 1.51, 2.2, 1.22, entre(-.4, .4)]); multitud(o, p, reloj, { salto: .3, brazos: .8, tonos: TONOS.sepia }); banderas(o, [[-4, 2.1, 1.4, 0, .85], [3.4, 2.1, 1.4, 0, .85]], reloj); } return o; });
    // el cartel de la ruta
    cartel(g, 3.4, 1.3, (q, w, h) => { q.fillStyle = '#f2efe2'; q.fillRect(0, 0, w, h); q.fillStyle = '#1d2433'; q.fillRect(0, 0, w, 14); q.fillRect(0, h - 14, w, 14); q.font = '800 150px Saira, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('SAN JUAN', w / 2, h / 2 + 8); }, { x: 5.5, y: 2.6, z: 6.6, giro: .25 }); g.add(new THREE.Mesh(junta([palo([4.2, 0, 6.8], [4.2, 3.2, 6.8], .06), palo([6.8, 0, 6.2], [6.8, 3.2, 6.2], .06)]), mate(0x8c8c88)));
    return t => { for (const o of fila) { o.position.x = ((o.x0 - t * 4.2 + 60) % 124 + 124) % 124 - 60; o.children[0].position.y = Math.sin(t * 9 + o.x0) * .015; } for (const o of vagones) o.position.x = ((o.x0 - t * 6.4 + 95) % 220 + 220) % 220 - 95; };
  } },

  // 1979: la revancha en La Paternal. Maradona patea a la derecha del Gato Garín, que se la ataja
  paternal: { cielo: ['#4a82c0', '#d9e6ee'], luz: 'dia', centro: [0, 6], crear(c) {
    cancha(c, { rx: 42, rz: 57, filas: 11, sube: .5, cemento: 0x9a978f, tonos: TONOS.argentinos, visita: TONOS.lepra, sector: (x, z) => x > 14 && x < 28 && z < 0, leyendas: [], carteles: '#e8e4d8', n: 2200, curva: 9 });
    const P = penal(c.g, { c: 'argentinos', manga: '#cf2230', corto: '#f4f4f0', media: '#f4f4f0', pelo: '#15100d', rulos: true, piel: '#c58f68', numero: 10 }, { c: '#3c8f5a', manga: '#3c8f5a', corto: '#17181c', media: '#17181c', pelo: '#2a1d14' }, { pie: -1 }), otros = [equipo(c.g, 4, ROPA.argentinos), equipo(c.g, 4, ROPA.nacionales)];
    return (t, dt) => { const q = Math.max(0, t - 1.2) % 9; P.mover(q, -1, -1, { alto: .9, reloj: t }); otros.forEach((e, j) => { for (let i = 0; i < 4; i++) { const x = (j ? 7 : -7) * (1 + i * .28), z = 17.6 + (i % 2) * 1.1; j && q > 2 ? e.poner(i, mezcla(x, 2 + i * .8, acota((q - 2) / 2.4)), 0, mezcla(z, 3.6 + i % 2, acota((q - 2) / 2.4)), q < 4.4 ? Math.PI : Math.PI + .3, q < 4.4 ? POSES.gritar : POSES.saltar, q < 4.4 ? q * 10 + i : q, i) : e.poner(i, x, 0, z, Math.PI, j || q < 2 ? POSES.jarra : POSES.lamento, t, i); } e.listo(); }); animar(c, .12, dt); };
  } },

  // 1982: River 1 - Lepra 2, en el Monumental
  monumental: { cielo: ['#4d84c4', '#dbe7ee'], luz: 'dia', centro: [0, 10], crear(c) {
    cancha(c, { rx: 56, rz: 74, filas: 34, sube: .52, arranca: 2.2, cemento: 0xa8a69e, tonos: ['#c81f2d', '#c81f2d', '#f5f5f2', '#f5f5f2', '#2a2d38', '#8f8b80'], visita: TONOS.lepra, sector: (x, z) => x > 6 && x < 34 && z < 0, carteles: '#e9e6da', n: 6800, curva: 2.2 });
    const G = golazo(c.g, { nuestros: ROPA.nacionales, goleador: { ...ROPA.nacionales, numero: 9 }, rivales: ROPA.river, arquero: { c: '#2d6f4b', manga: '#2d6f4b', corto: '#17181c' }, desde: [4.5, 12], tiro: -2.6, festejo: [8, 15] }); return (t, dt) => { G(t); animar(c, .12, dt); if (c.gente[1]) c.gente[1].salto.value = G.gol ? 1.2 : .4; };
  } },

  // 1992: el partido con Huracán Las Heras se corta a los 55 minutos y no sigue
  1993: { foto: 1, luz: 'tarde', crear(c) {
    const { g, reloj } = c, en = (u, d) => delante('1993', u, d); c.gente = [multitud(g, [...puestos('sur', { lleno: .62 }), ...puestos('este', { lleno: .5, si: (x, z) => z > -5 })], reloj, { salto: .15, tonos: TONOS.sepia })]; arco(g, 0, 50, 1);
    const A = equipo(g, 9, ROPA.marino90), B = equipo(g, 9, ROPA.huracan), J = equipo(g, 3, { c: '#17181c', manga: '#17181c', corto: '#17181c', media: '#17181c' }), b = pelota(g), l = [[.64, 13.5], [.5, 12.5], [.79, 13], [.57, 16], [.72, 17], [.46, 18], [.84, 19], [.62, 22], [.9, 26], [.4, 25]], r = [[.57, 12.2], [.71, 12.4], [.52, 15.5], [.78, 16.4], [.66, 18], [.86, 15], [.42, 21], [.74, 24], [.55, 28]], [jx, jz, jg] = en(.64, 14); b.position.set(...(([x, z]) => [x, .13, z])(en(.59, 11)));
    const hacia = (x, z) => Math.atan2(jx - x, jz - z);
    return t => { J.poner(0, jx, 0, jz, jg, POSES.basta, t); [.38, .97].forEach((u, i) => { const [x, z, r] = en(u, 21 + i * 6); J.poner(i + 1, x, 0, z, r, POSES.jarra, t, i); });
      l.slice(1).forEach(([u, d], i) => { const [x, z] = en(u, d); A.poner(i, x, 0, z, hacia(x, z), i % 3 === 1 ? POSES.lamento : POSES.jarra, t, i); }); r.forEach(([u, d], i) => { const [x, z] = en(u, d); B.poner(i, x, 0, z, hacia(x, z) + (i > 6 ? 2 : 0), i % 3 ? POSES.jarra : POSES.parado, t, i + 4); }); A.listo(); B.listo(); J.listo(); };
  } },

  // 1999: a tres minutos del final la gente entra a la cancha. Del Bosco, en andas, de mangas cortas y con un pantalón prestado
  1999: { foto: 1, luz: 'tarde', crear(c) {
    const { g, reloj } = c, [cx, cz, cg] = delante('1999', .34, 24), n = c.liviano ? 260 : 520, l = []; c.gente = [multitud(g, [...puestos('sur', { lleno: .5, si: x => x < 32 }), ...puestos('oeste', { lleno: .5 })], reloj, { salto: .8 })]; arco(g, 0, 50, 1);
    for (let i = 0; i < n; i++) { const a = az() * 6.28, d = 4.8 + (i / n) ** .7 * 12 + az() * az() * 7, sur = i % 5 < 3; l.push([cx + Math.sin(a) * d, 0, cz + Math.cos(a) * d * .8, 0, null, sur ? entre(-32, 24) : -37, sur ? 50 : entre(-10, 46), entre(0, 5) + d * .22]); }
    const G = multitud(g, l.map(p => [p[0], 0, p[2], 0]), reloj, { sombra: true, brazos: .62, salto: .9 }), idx = new Map(); G.capas.forEach(([q]) => q.forEach(p => idx.set(p, l.find(z => z[0] === p[0] && z[2] === p[2]))));
    const D = equipo(g, 1, { ...ROPA.marino90, c: 'lepra', corto: '#8b8f98', pelo: '#1c1410', numero: 9 }), S = equipo(g, 2, { c: '#f1f2f4', manga: '#f1f2f4', corto: '#2b3550', largo: true }), F = banderas(g, Array.from({ length: 9 }, (_, i) => [cx, 0, cz, 0, 1]), reloj); let quieto = false;
    return (t, dt, otra) => { if (otra) quieto = false; const s = Math.sin(t * 5) * .06; D.poner(0, cx, 1.05 + s, cz, cg + Math.sin(t * .5) * .3, POSES.enAndas, t); D.listo(); for (let i = 0; i < 2; i++) S.poner(i, cx + (i ? .3 : -.3) * Math.cos(cg), s * .4, cz - (i ? .3 : -.3) * Math.sin(cg), cg, POSES.levanta, t); S.listo();
      for (let i = 0; i < 9; i++) { const p = l[20 + i * 27 % (n - 20)], k = suave(0, 1, (t - p[7]) / 5); F.poner(i, mezcla(p[5], p[0], k), .9, mezcla(p[6], p[2], k), .4, 1.15, Math.sin(t * 3 + i) * .22); } F.listo();
      if (quieto) return; quieto = t > 14; G.mover(p => { const q = idx.get(p), k = acota((t - q[7]) / 5), x = mezcla(q[5], q[0], k), z = mezcla(q[6], q[2], k); return [x, 0, z, Math.atan2(cx - x, cz - z)]; }); };
  } },

  // 2000: diez de trece, siete seguidos
  2000: { foto: 1, luz: 'dia', crear(c) {
    const { g, reloj } = c; c.gente = [multitud(g, [...puestos('sur', { lleno: .8, si: x => x > -38 }), ...puestos('este', { lleno: .72, si: (x, z) => z > -36 })], reloj, { salto: .9 })]; arco(g, 0, 50, 1); arco(g, 0, -50, -1);
    const P = partido(g, ROPA.marino99, { c: '#e9e6dc', manga: '#e9e6dc', corto: '#7a1f2b', media: '#e9e6dc' }), papel = papelitos(g, reloj, [6, .1, -8], [32, 14, 30], c.liviano ? 700 : 1500); papel.siempre(.5); banderas(g, puestos('sur', { lleno: .012, de: 3, hasta: 22, si: x => x > -34 }).map(p => [p[0], p[1] + .8, p[2], 0, 1.4]), reloj); return (t, dt) => { P(t); papel.cuadro(dt); };
  } },

  // 2007: Vivaldo ataja dos; el último lo patea el arquero de Brown y se va afuera
  2007: { foto: 1, luz: 'noche', centro: [-2, 42], crear(c) {
    const { g, reloj } = c, viv = { c: '#d8b53a', manga: '#d8b53a', corto: '#17181c', media: '#17181c', pelo: '#1a120d' }, a = new THREE.Group(); a.position.z = 50; a.rotation.y = Math.PI; g.add(a); arco(a, 0, 0, -1); c.gente = [multitud(g, puestos('sur', { lleno: .92, si: x => x < 36 }), reloj, { salto: .3 })]; banderas(g, puestos('sur', { lleno: .009, de: 3, hasta: 17 }).map(p => [p[0], p[1] + .8, p[2], Math.PI, 1.3]), reloj);
    const P = penal(a, ROPA.brown, viv), U = penal(a, { c: '#3a9d63', manga: '#3a9d63', corto: '#17181c', media: '#17181c', pelo: '#3b2a1c' }, viv, { pie: 1 }), L = equipo(a, 8, ROPA.marino07), papel = papelitos(a, reloj, [0, .1, 8], [17, 9, 12], 900), T = [[1, 1], [-1, -1]];
    return (t, dt) => { const q = Math.max(0, t - .8) % 28, i = Math.floor(q / 5.2), fin = i >= 2, s = q - (fin ? 10.4 : i * 5.2); P.visible = !fin; U.visible = fin; if (fin) U.mover(s, 1, -1, { afuera: true, reloj: t }); else P.mover(s, ...T[i], { alto: i ? 1.5 : .7, reloj: t });
      const gano = fin && s > 2; if (gano && s < 2.2) papel.tirar(11); papel.cuadro(dt); animar(c, gano ? 1.25 : s > 1.8 && !fin ? .9 : .15, dt);
      for (let j = 0; j < 8; j++) { const x = -10.5 + j * .95, z = 26, k = gano ? acota((s - 2 - j * .1) / 3.2) : 0, f = Math.min(11, Math.max(0, (s - 2.3) * 3.6)), ax = -1.4 + Math.min(2, Math.max(0, s - 2.3) * 2.6), r = j / 8 * 6.28, tx = ax + Math.sin(r) * 1.7, tz = 1 + f + Math.cos(r) * 1.7, X = mezcla(x, tx, k), Z = mezcla(z, tz, k); L.poner(j, X, 0, Z, k < 1 ? k ? Math.atan2(tx - x, tz - z) : Math.PI : r + Math.PI, k ? k < 1 ? POSES.gritar : POSES.saltar : POSES.sostiene, k ? k < 1 ? t * 10.5 + j : t : t, j); } L.listo(); };
  } },

  // 2011: la hinchada estrena la Popular Norte y en la cancha está River
  2011: { foto: 1, luz: 'dia', crear(c) {
    const { g, reloj } = c; c.gente = [multitud(g, puestos('norte', { lleno: .95, de: 0, hasta: 9, si: (x, z) => z > -65.2 && Math.abs(x) < 34 }), reloj, { brazos: .72, sombra: true }), multitud(g, [...puestos('sur', { lleno: .85 }), ...puestos('este', { lleno: .7, si: (x, z) => z > -30 }), ...puestos('oeste', { lleno: .6, hasta: 18 })], reloj, { salto: .7 })]; arco(g, 0, 50, 1);
    banderas(g, [[-7, -61, 1.5], [1.5, -60.2, 1.3], [9.5, -61.6, 1.4], [-14, -60, 1.5], [16, -60, 1.5]].map(([x, z, e]) => [x, 2.6, z, .15, e]), reloj); const P = partido(g, ROPA.marino07, ROPA.river, ['#35b27a', '#d8b53a'], [0, 8], .9), papel = papelitos(g, reloj, [0, .5, -56], [22, 13, 9], 1100); papel.siempre(.55); return (t, dt) => { P(t); papel.cuadro(dt); };
  } },

  // 2013: la marcha de los cien años, por el parque hasta el Gargantini
  2013: { foto: 1, luz: 'noche', centro: [-103, 28], crear(c) {
    const { g, reloj } = c, n = c.liviano ? 420 : 900, V = 1.05, L = 108, z0 = -62, l = []; for (let i = 0; i < n; i++) l.push([entre(-111, -95), 0, entre(z0, z0 + L), entre(-.25, .25)]);
    const trapos = [['CIEN AÑOS', 12], ['LA LEPRA', 38], ['1913 · 2013', -14], ['CIEN AÑOS', -40]], mano = new Map(), M = multitud(g, l, reloj, { sombra: true, brazos: .3, salto: .35 }), F = banderas(g, l.slice(0, 26).map(() => [0, 0, 0]), reloj), anda = (z, t) => ((z - z0 + t * V) % L + L) % L + z0;
    const T = trapos.map(([s, z]) => { const o = cartel(g, 6.4, 1.15, (q, w, h) => { q.fillStyle = '#16245f'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.font = '900 142px Saira, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s, w / 2, h / 2 + 8, w - 60); }, { x: -103.5 }); o.castShadow = true; o.z0 = z; o.e = equipo(g, 5, { corto: '#2b3550', largo: true }, { colores: ['#2145ad', '#f1f2f4', '#1b2f78'] }); return o; });
    return t => { const Z = T.map(o => anda(o.z0, t)); T.forEach((o, i) => { o.position.set(-103.5, 1.02, Z[i]); o.rotation.x = Math.sin(t * 2.2 + i) * .05; for (let j = 0; j < 5; j++) o.e.poner(j, -106.1 + j * 1.3, 0, Z[i] - .42, 0, f => { POSES.caminar(f); }, t * 4.4 + j * 1.9); o.e.listo(); });
      M.mover(p => { let z = anda(p[2], t), x = p[0]; if (Math.abs(x + 103.5) < 3.7) for (const q of Z) { const d = z - q; if (d > -.9 && d < 2.6) z = q - .95; } return [x + Math.sin(t * .8 + p[2]) * .12, 0, z, p[3]]; }); for (let i = 0; i < 26; i++) { const p = l[i]; F.poner(i, p[0], .9, anda(p[2], t), .2, 1.2, Math.sin(t * 2 + i) * .2); } F.listo(); };
  } },

  // 2015: la Platea Este pasa a llamarse Hugo Cirilo Mémoli; en la cancha, el clásico
  2015: { foto: 1, luz: 'dia', centro: [6, 2], crear(c) {
    const { g, reloj } = c, W = 40, H = 6.9, u0 = 15; c.gente = [multitud(g, puestos('este', { lleno: .9, de: 1, si: (x, z, r) => !(Math.abs(z - u0) < W / 2 + .4 && r > 2) }), reloj, { salto: .75 })];
    const o = cartel(g, W, H, (q, w, h) => { q.fillStyle = '#1b2f7c'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.fillRect(0, 8, w, 5); q.fillRect(0, h - 13, w, 5); q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '700 34px Saira, sans-serif'; q.fillText('PLATEA', w / 2, h * .24); q.font = '900 88px Saira, sans-serif'; q.fillText('HUGO CIRILO MÉMOLI', w / 2, h * .62, w - 40); }); o.rotation.set(0, -Math.PI / 2, 0, 'YXZ'); o.rotation.x = -.98 + .28;
    const v1 = 1.2 + 15 * .7, y1 = 1 + 15.6 * .4 + 2.2, px = 40.2 + v1; const P = partido(g, ROPA.marino07, ROPA.gimnasia, ['#35b27a', '#d8b53a'], [12, 0], .6);
    return (t, dt) => { const k = suave(.6, 3.6, t); o.scale.y = Math.max(.01, k); const s = H / 2 * k; o.position.set(px - Math.sin(.7) * s, y1 - Math.cos(.7) * s, u0); P(t); };
  } },

  // 2023: la final con Almirante Brown, en el alargue
  final: { cielo: ['#040818', '#16224e'], luz: 'noche', centro: [0, 10], crear(c) {
    cancha(c, { rx: 52, rz: 70, filas: 32, sube: .54, arranca: 2, cemento: 0x5d6270, tonos: TONOS.lepra, visita: ['#e0b92c', '#e0b92c', '#17181c', '#2a2d38'], sector: x => x < -26, focos: 1, leyendas: ['PRIMERA NACIONAL', 'LA FINAL'], n: 6800, curva: 2.4 });
    const G = golazo(c.g, { nuestros: ROPA.marino, goleador: { ...ROPA.marino, numero: 9 }, rivales: ROPA.almirante, arquero: { c: '#3a9d63', manga: '#3a9d63', corto: '#17181c' }, desde: [4, 10], tiro: -2.7, festejo: [8, 13], n: 9 }), papel = papelitos(c.g, c.reloj, [4, .1, 8], [26, 13, 14], 1300); return (t, dt) => { G(t); if (G.gol) papel.tirar(.4); papel.cuadro(dt); animar(c, G.gol ? 1.2 : .35, dt); };
  } },

  // 2025: el Gargantini cumple cien años y abre las puertas
  2025: { foto: 1, luz: 'dia', centro: [4, -8], crear(c) {
    const { g, reloj } = c, [lx, lz] = delante('2025', .63, 30), [jx, jz] = delante('2025', .55, 17), n = c.liviano ? 260 : 520, l = []; for (let i = 0; i < n; i++) { const a = az() * 6.28, d = entre(.6, 1.6), k = Math.floor(i / 4), s = Math.sin(k * 91.7) * 43758.5, r = Math.sin(k * 47.3) * 24634.6; l.push([-30 + (s - Math.floor(s)) * 62 + Math.sin(a) * d, 0, -36 + (r - Math.floor(r)) * 78 + Math.cos(a) * d, entre(-3, 3), null, az() * 6.28]); }
    const libre = l.filter(p => !(Math.hypot(p[0] - lx, p[2] - lz) < 11.5)), M = multitud(g, libre, reloj, { sombra: true, salto: .12, brazos: .25 }); c.gente = [multitud(g, [...puestos('este', { lleno: .3 }), ...puestos('sur', { lleno: .25 })], reloj, { salto: .3 })];
    const lona = cartel(g, 23, 7, (q, w, h) => { q.fillStyle = '#1b2f7c'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.fillRect(0, h * .08, w, 7); q.fillRect(0, h * .9, w, 7); q.font = '900 236px Saira, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('1925 · 2025', w / 2, h * .53, w - 60); }, { x: lx, y: .08, z: lz }); lona.rotation.set(-Math.PI / 2, 0, Math.PI + .49); lona.receiveShadow = true;
    const chicos = equipo(g, 8, { corto: '#f4f4f0' }, { colores: ['#2145ad', '#f1f2f4', '#1b2f78'] }), b = pelota(g), aire = globos(g, reloj, [-18, 26, .8, -26, 14], c.liviano ? 200 : 380), F = banderas(g, libre.filter((_, i) => i % 19 === 0).map(p => [p[0] + .4, .9, p[2], .3, 1]), reloj); let ult = -99, ant = 0;
    return (t, dt, otra) => { if (otra || t < ant) ult = -99; ant = t; if (t > .8 && t - ult > 17) { ult = t; aire.soltar(); } M.mover(p => { const q = libre[0] && p[2] * 3.1 + p[0]; return [p[0] + Math.sin(t * .22 + q) * 1.1, 0, p[2] + Math.cos(t * .19 + q) * 1.1, p[3] + Math.sin(t * .3 + q)]; });
      const [bx, bz] = [jx + Math.sin(t * .8) * 2.5, jz + Math.cos(t * 1.1) * 2.5]; b.position.set(bx, .14 + Math.abs(Math.sin(t * 2.6)) * .25, bz); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + t * .35, r = 1.3 + i % 3 * 1.2, x = bx + Math.sin(a) * r, z = bz + Math.cos(a) * r; chicos.poner(i, x, -.2, z, Math.atan2(bx - x, bz - z), POSES.correr, t * 10 + i * 1.4, .85); } chicos.listo(); };
  } },

  // 2025: Villa patea el último penal de la final con Argentinos
  copa: { cielo: ['#040818', '#16224e'], luz: 'noche', centro: [0, 8], crear(c) {
    cancha(c, { rx: 52, rz: 70, filas: 32, sube: .54, arranca: 2, cemento: 0x5d6270, tonos: TONOS.lepra, visita: TONOS.argentinos, sector: x => x < -26, focos: 1, leyendas: ['COPA ARGENTINA', 'LA FINAL'], n: 6800, curva: 2.4 });
    const P = penal(c.g, { ...ROPA.marino, numero: 22, piel: '#6e4a35', pelo: '#15100d' }, { c: '#e58f2e', manga: '#e58f2e', corto: '#17181c', media: '#17181c' }), L = equipo(c.g, 9, ROPA.marino), papel = papelitos(c.g, c.reloj, [2, .1, 9], [22, 12, 13], 1600), oro = new THREE.Group(); c.g.add(oro);
    { const m = mate(0xd9dde4, { emissive: 0x3a3f4a }), o = new THREE.Mesh(junta([new THREE.CylinderGeometry(.12, .16, .12, 14), new THREE.CylinderGeometry(.045, .07, .22, 12).translate(0, .16, 0), new THREE.SphereGeometry(.17, 16, 12).translate(0, .42, 0), palo([-.13, .3, 0], [-.27, .5, 0], .02), palo([-.27, .5, 0], [-.15, .56, 0], .02), palo([.13, .3, 0], [.27, .5, 0], .02), palo([.27, .5, 0], [.15, .56, 0], .02)]), m); o.scale.setScalar(1.35); oro.add(o); }
    return (t, dt) => { const q = Math.max(0, t - 1) % 24, r = P.mover(q, 1, -1, { alto: 1.4, reloj: t }), f = Math.max(0, q - 2.2), copa = q > 9, cx = 3.6, cz = 16; if (r === 'gol' && q < 2.2) papel.tirar(15); papel.cuadro(dt); animar(c, r ? 1.25 : .12, dt);
      if (copa) { P.pateador.poner(0, cx, 0, cz, .15, POSES.levanta, t); P.pateador.listo(); } oro.visible = copa; oro.position.set(cx + .02, 2.02 + Math.sin(t * 4) * .05, cz + .14); oro.rotation.y = t * .6;
      for (let j = 0; j < 9; j++) { const x = 14 - j * .95, z = 19, sx = -.28 + Math.min(5, Math.max(0, q - 1.75) * 2.2), sz = 10.85 + Math.min(6, Math.max(0, q - 1.75) * 2.7), a = j / 9 * 4.4 + (copa ? 1.05 : 0), R = copa ? 1.7 + j % 2 * .7 : 1.5, tx = (copa ? cx : sx) + Math.sin(a) * R * (copa ? 1.35 : 1), tz = (copa ? cz : sz) + Math.cos(a) * R, k = acota((f - j * .12) / 2.6), X = mezcla(x, tx, k), Z = mezcla(z, tz, k); L.poner(j, X, 0, Z, k && k < 1 ? Math.atan2(tx - x, tz - z) : copa ? Math.atan2(cx - X, cz + 4 - Z) : k ? a + Math.PI : Math.PI, k ? k < 1 ? POSES.gritar : POSES.saltar : POSES.sostiene, k && k < 1 ? t * 10.5 + j : t, j); } L.listo(); };
  } },

  // 2026: el 2 a 1 en el Maracaná, de blanco
  maracana: { cielo: ['#03060f', '#0c1533'], luz: 'noche', centro: [0, 10], crear(c) {
    cancha(c, { rx: 58, rz: 72, filas: 31, sube: .5, arranca: 1.6, cemento: 0x3a4a63, tonos: TONOS.flu, visita: TONOS.lepra, sector: (x, z) => x < -8 && x > -34 && z < 0, focos: 1, techo: 0x5d6a82, carteles: '#0d1c3a', leyendas: ['LIBERTADORES', 'MARACANÃ'], n: 8200, curva: 2.1 });
    const G = golazo(c.g, { nuestros: ROPA.blanca, goleador: { ...ROPA.blanca, numero: 9 }, rivales: ROPA.flu, arquero: { c: '#d8d23a', manga: '#d8d23a', corto: '#17181c' }, desde: [-4.5, 11], tiro: 2.6, festejo: [-7.5, 14], n: 9 }); return (t, dt) => { G(t); animar(c, .12, dt); if (c.gente[1]) c.gente[1].salto.value = G.gol ? 1.3 : .5; };
  } },

  // 2026: cinco a uno a Gimnasia, en el parque
  clasico: { foto: 1, luz: 'dia', centro: [0, -40], crear(c) {
    const { g, reloj } = c, a = new THREE.Group(); a.position.z = -50; g.add(a); arco(a, 0, 0, -1); c.gente = [multitud(g, [...puestos('norte', { lleno: .95, de: 3 }), ...puestos('oeste', { lleno: .7, si: (x, z) => z < 6 })], reloj, { salto: .5 })]; banderas(g, puestos('norte', { lleno: .016, de: 3, hasta: 11 }).map(p => [p[0], p[1] + .8, p[2], 0, 1.3]), reloj);
    const G = golazo(a, { nuestros: ROPA.marino, goleador: { ...ROPA.marino, numero: 9 }, rivales: ROPA.gimnasia, arquero: { c: '#d8b53a', manga: '#d8b53a', corto: '#17181c' }, desde: [4, 11], tiro: -2.6, festejo: [7, 13], n: 8 }), papel = papelitos(a, reloj, [2, .1, 4], [26, 12, 11], 1100); return (t, dt) => { G(t); if (G.gol) papel.tirar(.4); papel.cuadro(dt); animar(c, G.gol ? 1.25 : .4, dt); };
  } },
};
export const tieneGente = k => k in ESCENAS, conFoto = k => !ESCENAS[k] || !!ESCENAS[k].foto, cielo = k => ESCENAS[k]?.cielo;

/* ---------- El lienzo ---------- */
const LUZ = { dia: [0xfff3df, 2.9, 0xcfe0ff, 0x6f7a55, 1.75, [40, 70, 34]], tarde: [0xffdfb0, 2.7, 0xc4d4f5, 0x6b7050, 1.5, [-52, 46, 8]], noche: [0xf0f4ff, 2.3, 0xaebfe8, 0x44606a, 1.5, [22, 74, 26]] };
export function crearEscenas(lienzo, { liviano = false } = {}) {
  ralo = liviano ? .62 : 1;
  const render = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: 'high-performance' }); render.setClearColor(0, 0); render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFSoftShadowMap; render.toneMapping = THREE.ACESFilmicToneMapping; render.toneMappingExposure = 1.05;
  const camara = new THREE.PerspectiveCamera(50, PROPORCION, .2, 1200), listas = new Map(); let ancho = 1, alto = 1, activa = '';
  function armar(k) {
    if (listas.has(k)) return listas.get(k); const E = ESCENAS[k], escena = new THREE.Scene(), g = new THREE.Group(), reloj = { value: 0 }, [cs, is, ca, cp, ih, ps] = LUZ[E.luz], sol = new THREE.DirectionalLight(cs, is), cam = CAMARAS[k]; escena.add(g, new THREE.HemisphereLight(ca, cp, ih), sol, sol.target);
    const [x, z] = E.centro || delante(k, cam.foco ?? .5, 24); sol.target.position.set(x, 0, z); sol.position.set(x + ps[0], ps[1], z + ps[2]); sol.castShadow = true; sol.shadow.mapSize.setScalar(liviano ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 5, far: 180 }); sol.shadow.bias = -.0008; sol.shadow.normalBias = .04;
    if (E.foto) { const s = new THREE.Mesh(new THREE.PlaneGeometry(150, 170).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: E.luz === 'noche' ? .3 : .42 })); s.position.set(x, .06, z); s.receiveShadow = true; g.add(s); }
    const c = { g, reloj, liviano, k }, e = { escena, c, cam, t: 0, otra: true }; e.mover = E.crear(c); listas.set(k, e); return e;
  }
  return {
    armar, get activa() { return activa; }, reiniciar(k) { const e = listas.get(k); if (e) { e.t = 0; e.otra = true; } },
    medir(w, h, r) { ancho = w; alto = h; render.setPixelRatio(r); render.setSize(w, h, false); },
    // corte: [x, y, ancho, alto] de la toma entera en píxeles del lienzo, el mismo con el que se pone la foto
    cuadro(k, dt, [x, y, w, h]) {
      const e = armar(k); if (activa !== k) { activa = k; e.t = 0; e.otra = true; } const quieta = dt < 0; if (quieta) { if (e.otra) for (let i = 0; i < 24; i++) { e.c.reloj.value += .25; e.t += .25; e.mover(e.t, .25, !i); } } else { e.t += dt; e.c.reloj.value += dt; e.mover(e.t, dt, e.otra); } e.otra = false;
      const { p, m, fov } = e.cam, va = !ESCENAS[k].foto && !quieta ? Math.sin(e.t * .17) * .7 : 0; camara.fov = fov; camara.aspect = PROPORCION; camara.position.set(p[0] + va, p[1], p[2]); camara.lookAt(...m); camara.setViewOffset(w, h, -x, -y, ancho, alto); render.render(e.escena, camara);
    },
  };
}

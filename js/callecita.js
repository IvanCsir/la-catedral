import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from './nucleo.js';
import { M, canvasTex, std } from './materiales.js';
import { gastar } from './texturas.js';
import { FONDO_SUR, callecitaZ, flat } from './entorno.js';
import { V, beam } from './tribunas.js';
import { palmera } from './arboles.js';

// ---------- Callecita del sur y fondo de la Popular Sur ----------
// Como en Street View (agosto de 2015), salvo la pileta, que ya no está: en su lugar van las canchitas (canchas.js).
// El asfalto, las banquinas y la lista de árboles están en entorno.js.
// Azar propio: no mueve la secuencia de rnd() con la que se arma el resto del entorno.
let semilla = 1961;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

// las piezas se juntan por material
const mats = {
  hormigon: gastar(std(0xc2b6a3, { roughness: .95 }), 'hormigon'),
  poste: gastar(std(0x9b958a, { roughness: .95 }), 'hormigon'),
  blanco: gastar(std(0xfaf8f2, { roughness: .85 }), 'pintura', { fuerza: .8 }),
  panel: gastar(std(0xd6cfc2, { roughness: .9 }), 'pintura'),
  ladrillo: gastar(std(0xa86a50, { roughness: .95 }), 'hormigon'),
  sombra: std(0x35312d, { roughness: 1 }), negro: std(0x17181b, { roughness: .7 }),
  piso: gastar(std(0xbdb6a6, { roughness: .95 }), 'hormigon'), tierra: std(0x7a6046, { roughness: 1 }), cesped: std(0x8f9450, { roughness: 1 }),
  madera: std(0x94846b, { roughness: 1 }), cable: std(0x16171a, { roughness: .9 }),
  verde: std(0x24483a, { roughness: .6, metalness: .3 }), amarillo: std(0xe5b21c, { roughness: .6 }),
  pintada: std(0xcfcac0, { roughness: .95 }), yuyo: std(0xc9b176, { roughness: 1 }), vidrio: M.glass,
};
const piezas = {};
const poner = (mat, g) => (piezas[mat] ??= []).push(g);
// caja por sus límites: x0–x1, y0–y1, z0–z1
const caja = (mat, x0, x1, y0, y1, z0, z1) => poner(mat, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
// perfil [z, y] con espesor a lo largo de x
function perfil(mat, pts, x0, x1) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  poner(mat, new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(x1, 0, 0));
}

// ---------- Fondo de la Popular Sur ----------
// Friso de hormigón arriba, pórticos cada 3,7 m con la cabeza abierta hacia afuera, la panza escalonada de las gradas
// a la vista y, abajo, los locales con pilares blancos, vidrieras y una losa blanca corrida que hace de alero.
{
  const xa = -36.25, xb = 44.25, L = xb - xa, N = 22, du = L / N;      // la tribuna (sur.js)
  const ZF = 74.02, ARRIBA = 13.75, ABAJO = 10.2;                      // cara de afuera del friso
  const ZC = 72.3, ALERO = 3.7, ZR = 68.5;                             // columnas, losa y pared del fondo de los locales
  const panza = z => .9 + (z - 55.8) / 1.5 - .6;                       // cara de abajo de la losa de gradas
  // friso: hormigón a la vista con la marca del encofrado, chorreaduras y los desagües
  const W = 1024, H = Math.round(W * (ARRIBA - ABAJO) / (3 * du));
  const enc = canvasTex(W, H, (g, w, h) => {
    const m = w / (3 * du);
    g.fillStyle = '#c0b29c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += .28 * m) { g.fillStyle = `rgba(${azar() < .5 ? '70,60,48' : '196,182,160'},${.04 + azar() * .1})`; g.fillRect(0, y, w, .28 * m); }
    for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(${azar() < .5 ? '60,52,42' : '205,192,172'},${azar() * .14})`; g.fillRect(azar() * w, azar() * h, 1 + azar() * 3, 1 + azar() * 2); }
    for (let i = 0; i < 46; i++) { const x = azar() * w, a = 3 + azar() * 16; g.fillStyle = `rgba(58,48,38,${.04 + azar() * .09})`; g.fillRect(x, 0, a, h * (.3 + azar() * .7)); }
    g.fillStyle = 'rgba(52,44,36,.45)'; g.fillRect(0, h * .74, w, 2); g.fillStyle = 'rgba(214,202,182,.35)'; g.fillRect(0, h * .74 + 2, w, 2);
    for (let k = 0; k < 3; k++) { const x = (k + .5) * w / 3; g.fillStyle = '#2b2520'; g.fillRect(x - 5, h * .6, 10, 13); g.fillStyle = 'rgba(48,40,32,.3)'; g.fillRect(x - 4, h * .6 + 13, 8, h * .3); }
    g.fillStyle = 'rgba(45,38,30,.5)'; g.fillRect(0, 0, 2, h);
  });
  enc.wrapS = enc.wrapT = THREE.RepeatWrapping; enc.repeat.set(N / 3, 1);
  const friso = new THREE.Mesh(new THREE.PlaneGeometry(L + .1, ARRIBA - ABAJO), new THREE.MeshStandardMaterial({ map: enc, roughness: .95 }));
  friso.position.set((xa + xb) / 2, (ARRIBA + ABAJO) / 2, ZF); friso.receiveShadow = true; scene.add(friso);
  caja('hormigon', xa - .05, xb + .05, ABAJO, 12, 73.35, ZF - .01);
  caja('hormigon', xa - .05, xb + .05, ARRIBA - .04, ARRIBA + .06, 73.5, ZF + .04);
  // pórticos
  for (let i = 0; i <= N; i++) {
    const x = xa + i * du + (i === 0 ? .2 : i === N ? -.2 : 0), a = x - .16, b = x + .16;
    caja('hormigon', a, b, ALERO, panza(ZC), ZC - .25, ZC + .2);
    perfil('hormigon', [[ZC + .15, 8.3], [ZC + .15, 9], [73.5, 11.4], [73.9, 10.4], [73.7, 10.2]], a, b);       // cabeza abierta
    caja('blanco', x - .24, x + .24, 0, ALERO, ZC - .3, ZC + .3);                                              // pilar blanco de la planta baja
  }
  caja('hormigon', xa, xb, 8.4, 8.72, ZC - .12, ZC + .12);              // viga corrida
  // la panza escalonada
  for (let z = 61; z < 73; z += .6) caja('hormigon', xa + .05, xb - .05, panza(z) - .2, panza(z) - .04, z - .1, z + .1);
  // losa blanca y locales
  caja('blanco', xa - .1, xb + .1, ALERO, ALERO + .28, ZR, 73.45);
  caja('panel', xa, xb, 0, ALERO, ZR, ZR + .15);
  for (const x of [xa, xb - .15]) caja('blanco', x, x + .15, 0, ALERO, ZR, ZC);
  // cada vano: v vidriera, p panel con ventana alta, c pared ciega, d pared con puerta
  const vanos = 'cpppdpvpvvvvvvpvppdccd';
  for (let i = 0; i < N; i++) {
    const a = xa + i * du + .24, b = xa + (i + 1) * du - .24, z = ZC, t = vanos[i];
    const marco = (x0, x1, y0, y1, col, filas) => {
      caja('vidrio', x0, x1, y0, y1, z - .04, z);
      for (let k = 0; k <= col; k++) { const x = x0 + (x1 - x0) * k / col; caja('blanco', x - .035, x + .035, y0, y1, z - .05, z + .05); }
      for (const y of [y0, ...filas, y1]) caja('blanco', x0, x1, y - .035, y + .035, z - .05, z + .05);
    };
    if (t === 'v') { caja('blanco', a, b, 0, .25, z - .1, z + .08); marco(a, b, .25, ALERO, 4, [1, 2.5]); }
    else {
      const y1 = t === 'p' ? 2.1 : ALERO;
      if (t === 'd') { caja('panel', a, a + 1, 0, ALERO, z - .1, z + .04); caja('panel', a + 2, b, 0, ALERO, z - .1, z + .04); caja('panel', a + 1, a + 2, 2.2, ALERO, z - .1, z + .04); caja('negro', a + 1, a + 2, 0, 2.2, z - .1, z - .06); }
      else caja('panel', a, b, 0, y1, z - .1, z + .04);
      if (t === 'p') marco(a, b, y1, ALERO, 3, []);
    }
  }
  // sobre la losa, la terraza: pared de ladrillo con ventanas al fondo y una baranda baja
  caja('ladrillo', xa + .1, xb - .1, ALERO + .28, 5.1, ZR, ZR + .15);
  for (let i = 0; i < N; i++) { const a = xa + i * du + .3, b = a + du - .6; caja('vidrio', a, b, 5.1, 6, ZR, ZR + .1); caja('poste', a - .3, a, 5.1, 6.1, ZR, ZR + .15); }
  caja('hormigon', xa + .1, xb - .1, 6, 6.2, ZR - .05, ZR + .2); caja('sombra', xa + .1, xb - .1, 6.2, panza(ZR) - .2, ZR, ZR + .1);
  caja('panel', xa + 12.2 * du, xa + 13 * du, ALERO + .28, 5.3, ZC - .9, ZC - .5);     // cajón de hormigón que asoma sobre el alero
}

// ---------- Patio entre la cancha de futsal y las canchitas ----------
{
  flat(15.4, 28.2, mats.piso, -37.8, 88.2, .03);
  flat(3.4, 40.5, mats.piso, -72.3, 82.2, .025);          // la franja entre la cancha de futsal y el paredón de Las Tipas
  for (const [x0, x1, z0, z1, m] of [[-39.9, -35.3, 85.6, 97.6, 'tierra'], [-34.8, -30.9, 86.9, 94.9, 'cesped']]) {
    caja('poste', x0, x1, 0, .3, z0, z0 + .2); caja('poste', x0, x1, 0, .3, z1 - .2, z1); caja('poste', x0, x0 + .2, 0, .3, z0, z1); caja('poste', x1 - .2, x1, 0, .3, z0, z1);
    caja(m, x0 + .2, x1 - .2, 0, .22, z0 + .2, z1 - .2);
  }
}

// ---------- Alambrado del fondo del club ----------
// Postes de hormigón con la punta volcada hacia la calle, tejido romboidal sobre un cordón bajo y enredaderas secas
{
  const Z = FONDO_SUR, x0 = -73.7, x1 = 73.4, H = 2.25, paso = 3.06, n = Math.round((x1 - x0) / paso);
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n;
    caja('poste', x - .07, x + .07, 0, H + .1, Z - .07, Z + .07);
    perfil('poste', [[Z - .07, H + .02], [Z + .07, H + .02], [Z + .5, H + .48], [Z + .4, H + .57], [Z - .07, H + .16]], x - .06, x + .06);
    if (i % 8 === 3) for (const s of [-1, 1]) poner('poste', beam(V(x, 1.6, Z), V(x + s * 1.3, .1, Z), .06));       // puntales
  }
  caja('poste', x0, x1, 0, .22, Z - .1, Z + .1);
  for (const [y, z] of [[.3, Z], [1.25, Z], [H, Z], [H + .3, Z + .26], [H + .52, Z + .45]]) poner('cable', beam(V(x0, y, z), V(x1, y, z), .008));
  const rombo = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(128,126,120,.95)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); }, [(x1 - x0) / .12, (H - .2) / .12]);
  const tejido = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, H - .2), new THREE.MeshStandardMaterial({ map: rombo, transparent: true, alphaTest: .25, side: THREE.DoubleSide, roughness: .7, metalness: .3 }));
  tejido.position.set((x0 + x1) / 2, .2 + (H - .2) / 2, Z); scene.add(tejido);
  const ramas = canvasTex(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      let x = azar() * w, y = h * (.35 + azar() * .65), an = -Math.PI / 2 + (azar() - .5) * 2;
      g.strokeStyle = ['#5d4a3a', '#75604a', '#48392d'][i % 3]; g.lineWidth = 1.2 + azar() * 2.4; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 14; k++) { an += (azar() - .5) * 1.5; x += Math.cos(an) * 15; y = Math.max(6, Math.min(h - 3, y + Math.sin(an) * 12)); g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 260; i++) { g.fillStyle = ['#8a5a34', '#a4763f', '#6f7a3c'][i % 3]; g.beginPath(); g.ellipse(azar() * w, h * (.15 + azar() * .85), 3 + azar() * 3, 2 + azar() * 2, azar() * 3, 0, 7); g.fill(); }
  });
  const mr = new THREE.MeshStandardMaterial({ map: ramas, alphaTest: .4, side: THREE.DoubleSide, roughness: 1 });
  for (const [x, w] of [[-21, 9], [-11.5, 9], [21, 8], [31, 10], [46, 9]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.1), mr); m.position.set(x, 1.2, Z + .05); m.castShadow = true; scene.add(m); }
}

// ---------- La calle ----------
{
  // boca sobre la avenida: senda peatonal descascarada, línea de frenado y bolardos verdes
  const piso = (mat, w, l, x, z) => poner(mat, new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).translate(x, .075, z));
  for (let k = 0; k < 5; k++) piso('pintada', 3, .55, -73, 108.1 + k * 1.15);
  piso('pintada', .3, 4.6, -69.2, 110.9);
  for (const [x, z] of [[-75.6, 105.9], [-73, 105.7], [-75.6, 115.4]]) poner('verde', new THREE.CylinderGeometry(.1, .1, .95, 10).translate(x, .475, z));
  // en la otra punta la calle muere en la vereda, contra los bolardos amarillos y negros
  for (let k = 0; k < 4; k++) for (let j = 0; j < 5; j++) poner(j % 2 ? 'negro' : 'amarillo', new THREE.CylinderGeometry(.09, .09, .2, 10).translate(74.4 + k * .75, .1 + j * .2, 143 + k * 1.75));
  caja('piso', 81.1, 82.9, .28, .36, 147, 150);                                                                // puentecito sobre la acequia
  // yuyos secos al pie del alambrado y en el borde de la calle
  for (let i = 0; i < 330; i++) {
    const x = -60 + azar() * 112, junto = azar() < .5, z = junto ? FONDO_SUR + .3 + azar() * 1.1 : callecitaZ(x) - 4 - azar() * 1.6, alto = .25 + azar() * .5;
    for (let k = 0; k < 9; k++) { const h = alto * (.6 + azar() * .6); poner('yuyo', new THREE.ConeGeometry(.014, h, 3, 1, true).translate(0, h / 2, 0).rotateZ((azar() - .5) * 1.3).rotateX((azar() - .5) * 1.3).translate(x + (azar() - .5) * .3, 0, z + (azar() - .5) * .3)); }
  }
  palmera(-1.2, 107.4, .7);
  poner('madera', new THREE.CylinderGeometry(.3, .36, 1.5, 9).translate(1.4, .75, 108.4)); poner('madera', new THREE.CylinderGeometry(.55, .62, .7, 10).translate(-24.4, .35, 105));   // troncos cortados
  // tendido sobre postes de madera
  const ps = [-70, -44, -18.5, 20, 45].map(x => [x, callecitaZ(x) - 6.9]), alto = 7.2;
  ps.forEach(([x, z], i) => {
    poner('madera', new THREE.CylinderGeometry(.1, .15, alto, 8).translate(x, alto / 2, z));
    if (!i) return;
    const [xa, za] = ps[i - 1], pt = k => V(xa + (x - xa) * k, alto - .2 - (x - xa) * .03 * 4 * k * (1 - k), za + (z - za) * k);
    for (let k = 0; k < 10; k++) poner('cable', beam(pt(k / 10), pt((k + 1) / 10), .018));
  });
  // alumbrado verde y tachos de basura del lado del parque
  for (const x of [-66, -34, 2, 36]) { const z = callecitaZ(x) + 4.8; poner('verde', new THREE.CylinderGeometry(.07, .12, 6.4, 10).translate(x, 3.2, z)); poner('verde', beam(V(x, 6.3, z), V(x, 6.9, z - 1.3), .05)); caja('verde', x - .14, x + .14, 6.8, 6.95, z - 1.9, z - 1.2); }
  for (const x of [-24, 13]) { const z = callecitaZ(x) + 5; caja('verde', x - .45, x + .45, .35, 1.05, z - .3, z + .3); perfil('verde', [[z - .34, 1.05], [z + .34, 1.05], [z, 1.35]], x - .48, x + .48); for (const s of [-.52, .52]) caja('amarillo', x + s - .04, x + s + .04, 0, 1, z - .05, z + .05); }
}

for (const [k, lista] of Object.entries(piezas)) {
  const m = new THREE.Mesh(mergeGeometries(lista.map(g => g.index ? g.toNonIndexed() : g)), mats[k]);
  m.castShadow = m.receiveShadow = true; scene.add(m);
}

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from './nucleo.js';
import { M, canvasTex, std } from './materiales.js';
import { gastar } from './texturas.js';
import { flat, grounds } from './entorno.js';
import { V, beam, crestCanvas } from './tribunas.js';
import { enredadera, palmera } from './arboles.js';

// ---------- Frente del club sobre Boulogne Sur Mer (detrás de la Platea Este) ----------
// Tramo por tramo, como en Street View (julio de 2026). De norte (-z) a sur (+z), con Aristides en z = 0:
// casita azul y portón de rejas · cerramiento azul · enredadera · murito gris con grafitis y playón ·
// edificio gris con pérgola · murito con paneles · entrada «Desde 1913» · muro de piedra.
// Es casi todo bajo: desde la vereda se ve la platea por encima.
// Azar propio: no mueve la secuencia de rnd() con la que se arma el resto del entorno.
let semilla = 1913;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const F = 74;                 // línea del frente; la vereda va de acá hasta la acequia (x = 81,9)
const N0 = -86, S1 = 132;     // de la ciclovía a la callecita curva

// las piezas se juntan por material
const mats = {
  azul: M.wallBlue, azulOsc: M.wallBlueDark,
  gris: gastar(std(0x8f8e8a, { roughness: .92 }), 'hormigon'),
  panel: gastar(std(0x8b9094, { roughness: .85 }), 'pintura'),
  blanco: gastar(std(0xe6e5e0, { roughness: .85 }), 'pintura'),
  grafito: gastar(std(0x65686d, { roughness: .8 }), 'pintura', { fuerza: .5 }),
  pilar: gastar(std(0x777c83, { roughness: .8 }), 'pintura', { fuerza: .5 }),
  caño: gastar(std(0x8496a6, { roughness: .5, metalness: .45 }), 'metal', { fuerza: .6 }),
  reja: gastar(std(0x18244c, { roughness: .5, metalness: .35 }), 'metal'),
  chapa: gastar(std(0x9aa0a3, { roughness: .5, metalness: .4 }), 'metal'),
  escalon: gastar(std(0x8c4a3c, { roughness: .9 }), 'pintura'),
  acceso: gastar(std(0xa8a59d, { roughness: .95 }), 'hormigon'),
  amarillo: std(0xe5b21c, { roughness: .6 }), negro: std(0x17181a, { roughness: .6 }), vidrio: M.glass,
};
const piezas = {};
const poner = (mat, g) => (piezas[mat] ??= []).push(g);
// caja por sus límites: x0–x1, y0–y1, z0–z1
const caja = (mat, x0, x1, y0, y1, z0, z1) => poner(mat, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
const muro = (mat, z0, z1, h, x = F, e = .3) => caja(mat, x - e, x, 0, h, z0, z1);
function reja(mat, z0, z1, y0, y1, x = F, paso = .16) {
  for (let z = z0; z <= z1 + .01; z += paso) caja(mat, x - .15, x - .12, y0, y1, z - .015, z + .015);
  for (const y of [y0 + .08, y1 - .08]) caja(mat, x - .17, x - .1, y - .03, y + .03, z0, z1);
}
// cartel o dibujo sobre una cara que mira a la avenida
function lamina(tex, w, h, x, y, z, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .8, ...o }));
  m.rotation.y = Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m;
}

// ---------- Pisos ----------
{
  const tierra = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8f7a60'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { g.fillStyle = ['rgba(60,46,32,.22)', 'rgba(190,168,136,.25)', 'rgba(150,96,52,.3)', 'rgba(104,112,62,.2)'][i % 4]; g.fillRect(azar() * w, azar() * h, 1 + azar() * 4, 1 + azar() * 3); }
  });
  tierra.wrapS = tierra.wrapT = THREE.RepeatWrapping;
  const piso = (x0, x1, z0, z1, y) => {
    const t = tierra.clone(); t.repeat.set((x1 - x0) / 5, (z1 - z0) / 5); t.needsUpdate = true;
    grounds.push(flat(x1 - x0, z1 - z0, new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), (x0 + x1) / 2, (z0 + z1) / 2, y));   // se puede tocar para ir caminando
  };
  piso(64.4, F, N0, 95, .016);                      // adentro, entre la platea y el frente
  piso(F, 81.4, N0, S1 + 4, .02);                   // vereda: tierra con árboles…
  flat(2.5, S1 + 4 - N0, mats.acceso, 77.2, (S1 + 4 + N0) / 2, .045);   // …y el sendero de cemento en el medio
  flat(9.4, 104, mats.acceso, 69.1, -8, .03);       // playón de cemento, de la enredadera a la entrada
}

// Acceso que cruza la vereda, con su puentecito sobre la acequia y los bolardos
function acceso(z, ancho) {
  caja('acceso', F, 81.2, 0, .06, z - ancho / 2, z + ancho / 2);
  caja('acceso', 81.1, 82.9, .28, .36, z - ancho / 2, z + ancho / 2);
  for (const s of [-1, 1]) for (const x of [75.3, 79]) for (let k = 0; k < 5; k++)
    poner(k % 2 ? 'negro' : 'amarillo', new THREE.CylinderGeometry(.09, .09, .2, 10).translate(x, .1 + k * .2, z + s * (ancho / 2 + .2)));
}

// ---------- Casita azul, portón de rejas y murito (-86 a -66) ----------
{
  const x0 = 69.4, x1 = 74.6, z0 = -85.2, z1 = -78.6, H = 2.9, al = .45, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const bloques = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#141d3c'; g.fillRect(0, 0, w, h);
    const fh = h / 9, fw = w / 9;
    for (let f = 0; f < 9; f++) for (let c = -1; c < 9; c++) {
      const v = azar() * 12 | 0, x = (c + (f % 2) / 2) * fw, y = f * fh;
      g.fillStyle = `rgb(${34 + v},${48 + v},${96 + v})`; g.fillRect(x + 2, y + 2, fw - 4, fh - 4);
      g.fillStyle = 'rgba(255,255,255,.09)'; g.fillRect(x + 2, y + 2, fw - 4, 3);
    }
  });
  const casa = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, H, z1 - z0), new THREE.MeshStandardMaterial({ map: bloques, roughness: .85 }));
  casa.position.set(cx, H / 2, cz); casa.castShadow = casa.receiveShadow = true; scene.add(casa);
  // techo de chapa a cuatro aguas
  const a = [x0 - al, H, z0 - al], b = [x1 + al, H, z0 - al], c = [x1 + al, H, z1 + al], d = [x0 - al, H, z1 + al], p = [cx, H + 1.5, cz - 1], q = [cx, H + 1.5, cz + 1];
  const tri = [b, a, p, d, c, q, c, b, p, c, p, q, a, d, q, a, q, p, a, b, c, a, c, d];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3)); g.computeVertexNormals();
  const techo = new THREE.Mesh(g, mats.chapa); techo.castShadow = true; scene.add(techo);
  // ventana con reja y puerta con dos escalones, sobre la vereda
  caja('negro', x1, x1 + .03, 1.05, 2.25, -80.9, -79.8);
  for (let z = -80.8; z < -79.8; z += .15) caja('chapa', x1 + .03, x1 + .06, 1.05, 2.25, z - .012, z + .012);
  caja('azulOsc', x1, x1 + .05, .4, 2.5, -83.9, -82.9);
  caja('azulOsc', x1, x1 + .75, 0, .2, -84.2, -82.6); caja('azulOsc', x1, x1 + .4, .2, .4, -84.2, -82.6);
  // portón de dos hojas y puertita, entre pilares
  for (const z of [-78.3, -77, -72.6]) caja('azul', F - .55, F, 0, 3.1, z - .28, z + .28);
  reja('reja', -76.7, -72.9, .1, 2.6); caja('reja', F - .2, F - .08, .1, 2.6, -74.85, -74.75);
  reja('reja', -78, -77.3, .1, 2.3);
  acceso(-74.8, 4.2);
  muro('azul', -72.3, -65.6, 1.25);
}
// ---------- Cerramiento azul marino (-65,6 a -57) ----------
{
  muro('azul', -65.6, -57, 2.7, F, .14);
  for (let z = -65.6; z <= -56.9; z += 2.15) caja('azulOsc', F - .2, F + .05, 0, 2.8, z - .07, z + .07);
}
// ---------- Enredadera (-57 a -36), sobre un alambrado ----------
enredadera(F - .5, -57, -36, 3.1);
// ---------- Murito con grafitis, playón con autos y paredón blanco del fondo (-36 a -22) ----------
{
  muro('gris', -36, -22.6, 1.15);
  const graf = canvasTex(1024, 96, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
    // firmas ilegibles con aerosol, negras y amarillas
    for (const [x0, n, col] of [[70, 9, 'rgba(18,18,20,.9)'], [430, 6, 'rgba(18,18,20,.85)'], [700, 8, 'rgba(196,170,40,.75)']]) {
      g.strokeStyle = col; g.lineWidth = 6; g.beginPath();
      for (let i = 0; i < n; i++) { const x = x0 + i * 30; g.moveTo(x, 74 - azar() * 12); g.lineTo(x + 6 + azar() * 10, 20 + azar() * 16); g.quadraticCurveTo(x + 28, 30 + azar() * 20, x + 14 + azar() * 12, 72); }
      g.stroke();
    }
  });
  lamina(graf, 13, 1.1, F + .012, .58, -29.3, { transparent: true, depthWrite: false });
  caja('blanco', 55.9, 56.1, 0, 2.3, -49, -19);
  for (let z = -36; z <= -22; z += 4.4) caja('gris', 66.4, 66.7, 0, 3.4, z - .15, z + .15);   // pilares sueltos del playón
  const vidrioAuto = std(0x1d2733, { roughness: .2, metalness: .5 });
  for (const [x, z, col, giro] of [[69.6, -25.2, 0xeeeeee, .06], [69.2, -31, 0x9aa1aa, -.04], [69.8, -34.2, 0x2b2f36, .03], [69.4, -43, 0x7a1f24, 0], [69.3, -48.6, 0xd8dadd, -.05]]) {
    const g = new THREE.Group(), cm = std(col, { roughness: .35, metalness: .45 }); g.position.set(x, 0, z); g.rotation.y = giro; scene.add(g);
    for (const [w, h, d, m, px, py] of [[4.2, .7, 1.78, cm, 0, .6], [2.3, .55, 1.6, vidrioAuto, -.2, 1.22], [2.2, .06, 1.5, cm, -.2, 1.52], [3.3, .34, 1.7, M.dark, 0, .22]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(px, py, 0); b.castShadow = b.receiveShadow = true; g.add(b);
    }
  }
  acceso(-20.3, 4);     // entrada de autos entre el murito y el edificio
}
// ---------- Edificio gris con pérgola, frente a Aristides (-18 a 30) ----------
{
  const xb = 64.8, xf = 70.6;
  caja('grafito', xb, xf, 0, 3.9, -17.5, -4); caja('grafito', xb, xf, 0, 3.9, 4, 21);      // alas
  caja('grafito', xb, xf + .5, 0, 5.4, -4, 4);                                             // volumen central
  caja('grafito', xb + 1, xf + .8, 5.4, 7.6, -2.8, 2.8);                                     // cajón de arriba
  caja('pilar', xb - .1, xf + .15, 3.9, 4.1, -17.6, -4); caja('pilar', xb - .1, xf + .15, 3.9, 4.1, 4, 21.1);
  // ventanales
  for (const [z0, z1] of [[-16, -11.4], [-10.2, -5.4], [5.4, 10.2], [11.4, 16]]) {
    caja('vidrio', xf, xf + .04, .7, 2.8, z0, z1);
    for (let z = z0; z <= z1 + .01; z += (z1 - z0) / 4) caja('negro', xf, xf + .08, .7, 2.8, z - .03, z + .03);
  }
  caja('vidrio', xf + .5, xf + .54, 1, 3.3, -2, 2);
  for (const z of [-2, 0, 2]) caja('negro', xf + .5, xf + .6, 1, 3.3, z - .04, z + .04);
  // escalinata
  for (let i = 0; i < 5; i++) caja('escalon', xf + .5, F - .1 - i * .42, i * .2, (i + 1) * .2, -3.4, 3.4);
  // pérgola de caños a lo largo del frente, con la puerta despejada
  for (const [z0, z1] of [[-17.5, -4.2], [4.2, 30]]) {
    for (const x of [71, F - .15]) caja('caño', x - .07, x + .07, 3.1, 3.3, z0, z1);
    for (let z = z0; z <= z1; z += .85) caja('caño', 70.9, F + .1, 3.3, 3.38, z - .035, z + .035);
    for (let z = z0 + .1; z <= z1; z += 4.2) for (const x of [71, F - .15]) caja('caño', x - .06, x + .06, 0, 3.1, z - .06, z + .06);
    // murito con reja de caños espaciados
    muro('gris', z0, z1, .85); reja('caño', z0, z1, .85, 2.1, F, .42);
  }
  // canteros con pastos sobre la vereda, a los costados de la escalinata
  for (const [z0, z1] of [[-12, -5], [5, 12]]) {
    caja('gris', F + .1, F + 1.3, 0, .35, z0, z1);
    for (let i = 0; i < 70; i++) {
      const x = F + .3 + azar() * .8, z = z0 + .3 + azar() * (z1 - z0 - .6), h = .45 + azar() * .55;
      poner('pasto', new THREE.ConeGeometry(.07, h, 4).rotateZ((azar() - .5) * .7).rotateX((azar() - .5) * .7).translate(x, .35 + h / 2, z));
    }
  }
  mats.pasto = std(0x9a9250, { roughness: 1 });
  acceso(0, 6.6);
  palmera(68.6, 25.6, 4.6);
}
// ---------- Murito con paneles grises (30 a 47) ----------
{
  muro('gris', 30, 47, 1);
  for (let z = 30; z < 46.9; z += 4.25) { caja('panel', 72.1, 72.25, .1, 2.5, z + .1, z + 4.15); caja('blanco', 72.05, 72.3, 0, 2.7, z - .1, z + .1); }
}
// ---------- Entrada del club (47 a 60,5) ----------
{
  muro('azul', 47, 53.4, 3.1, F, .2);
  caja('azulOsc', F - .25, F + .05, 3.1, 3.25, 47, 53.4);
  const letras = (txt, w, h, px, font) => canvasTex(w, h, g => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#eef0f4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${font} ${px}px Arial, sans-serif`;
    g.fillText(txt, w / 2, h / 2 + 4, w * .96);
  });
  const o = { transparent: true, depthWrite: false };
  lamina(letras('Desde 1913', 1024, 256, 180, '700'), 5.2, 1.3, F + .015, 1.75, 50.2, o);
  // portón corredizo azul bajo la viga con el nombre
  muro('azul', 53.4, 58, 2.65, F - .15, .1);
  for (let z = 53.8; z < 58; z += .5) caja('azulOsc', F - .16, F - .11, .1, 2.6, z - .03, z + .03);
  caja('pilar', F - .5, F + .15, 2.7, 3.5, 53.2, 58.1);
  lamina(letras('INDEPENDIENTE RIVADAVIA', 1024, 124, 80, '800'), 4.8, .58, F + .165, 3.1, 55.65, o);
  // pilar con el escudo
  caja('pilar', F - .7, F + .2, 0, 3.9, 58, 60.6);
  const esc = new THREE.CanvasTexture(crestCanvas()); esc.colorSpace = THREE.SRGBColorSpace; esc.anisotropy = 8;
  lamina(esc, 2, 2, F + .215, 2.55, 59.3, o);
  acceso(55.7, 4.8);
}
// ---------- Muro bajo de piedra con contrafuertes inclinados (60,6 a 132) ----------
{
  const piedra = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#5b534a'; g.fillRect(0, 0, w, h);
    const tonos = [[142, 124, 104], [118, 108, 98], [156, 140, 120], [128, 98, 80], [104, 100, 96]];
    for (let y = 0, f = 0; y < h; y += 32, f++) for (let x = -(f % 2) * 20; x < w;) {
      const a = 26 + azar() * 30, k = .85 + azar() * .3, [r, v, b] = tonos[azar() * 5 | 0];
      g.fillStyle = `rgb(${r * k | 0},${v * k | 0},${b * k | 0})`; g.beginPath(); g.ellipse(x + a / 2, y + 16, a / 2 - 1, 13 + azar() * 3, (azar() - .5) * .3, 0, 7); g.fill();
      x += a;
    }
  });
  piedra.wrapS = piedra.wrapT = THREE.RepeatWrapping;
  const g = new THREE.BoxGeometry(.5, 1.55, S1 - 60.6), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getZ(i) + p.getX(i)) / 3.2, (p.getY(i) + .775) / 1.6);
  const m = new THREE.Mesh(g.translate(F - .25, .775, (S1 + 60.6) / 2), new THREE.MeshStandardMaterial({ map: piedra, roughness: 1 }));
  m.castShadow = m.receiveShadow = true; scene.add(m);
  for (let z = 67; z < S1; z += 9) {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(.75, 0); s.lineTo(.12, 1.7); s.lineTo(0, 1.7); s.closePath();
    poner('contra', new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false }).translate(F, 0, z - .25));
  }
  mats.contra = mats.gris;
}
// ---------- Cruce con Aristides: sendas peatonales y semáforos ----------
{
  const blanca = std(0xdcdad2, { roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const sendas = [];
  for (const z of [-12, 12]) for (let x = 84; x < 102.6; x += 1.15) sendas.push(new THREE.PlaneGeometry(.6, 3.2).rotateX(-Math.PI / 2).translate(x, .045, z));
  const sm = new THREE.Mesh(mergeGeometries(sendas), blanca); sm.receiveShadow = true; scene.add(sm);
  const luz = (c) => new THREE.MeshBasicMaterial({ color: c });
  const colores = [luz(0xd8281e), luz(0x4a3a10), luz(0x123d1c)];
  // [x del poste, z, hacia dónde va el brazo, hacia dónde mira]
  for (const [x, z, b, s] of [[79, -9, 1, -1], [105, 9.6, -1, 1]]) {
    poner('amarillo', new THREE.CylinderGeometry(.09, .12, 5.8, 10).translate(x, 2.9, z));
    poner('amarillo', beam(V(x, 5.7, z), V(x + b * 7, 5.9, z), .06));
    for (const [px, py] of [[x + b * 6.8, 5.3], [x, 3]]) {
      caja('amarillo', px - .19, px + .19, py - .55, py + .55, z - .16, z + .16);
      colores.forEach((c, i) => { const l = new THREE.Mesh(new THREE.CircleGeometry(.12, 14), c); l.position.set(px, py + .34 - i * .34, z + s * .17); if (s < 0) l.rotation.y = Math.PI; scene.add(l); });
    }
  }
}

for (const [k, lista] of Object.entries(piezas)) {
  const m = new THREE.Mesh(mergeGeometries(lista.map(g => g.index ? g.toNonIndexed() : g)), mats[k]);
  m.castShadow = m.receiveShadow = true; scene.add(m);
}

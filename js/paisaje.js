import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TILT, lerp, rnd, scene, smooth } from './nucleo.js';
import { M, canvasTex, std } from './materiales.js';
import { gastar } from './texturas.js';
import { CORRIDAS, CORRIDAS_O, TORRES, arbolesCallecita, arbolesCiclovia, arbolesCiudad, box, giaTrees, sPts } from './entorno.js';
import { buildBuildings } from './edificios.js';
import { plantForest, plantTrees } from './arboles.js';
import { V, beam } from './tribunas.js';

// Edificios altos y una grúa al sudeste (se ven detrás de la Popular Sur y del codo con la Platea Este)
{
  buildBuildings(TORRES, true);
  // grúa torre: mástil y pluma reticulados, contrapluma con contrapeso y tensores
  const crane = std(0xe39b2c, { roughness: .6 }), grua = [], Z = 212, P = (x, y, z) => V(x, y, z);
  const tramo = (a, b, r = .09) => grua.push(beam(a, b, r));
  for (const i of [-.7, .7]) for (const j of [-.7, .7]) tramo(P(132 + i, 0, Z + j), P(132 + i, 69, Z + j), .12);
  for (let y = 0, k = 0; y < 68; y += 2.3, k++) {
    const s = k % 2 ? .7 : -.7;
    for (const t of [-.7, .7]) { tramo(P(132 - s, y, Z + t), P(132 + s, y + 2.3, Z + t)); tramo(P(132 + t, y, Z - s), P(132 + t, y + 2.3, Z + s)); }
  }
  for (const j of [-.6, .6]) tramo(P(96, 69, Z + j), P(144, 69, Z + j), .12);
  tramo(P(96, 70.3, Z), P(132, 70.3, Z), .12);
  for (let x = 96, k = 0; x < 132; x += 2, k++) for (const j of [-.6, .6]) tramo(P(x, k % 2 ? 70.3 : 69, Z + (k % 2 ? 0 : j)), P(x + 2, k % 2 ? 69 : 70.3, Z + (k % 2 ? j : 0)), .06);
  tramo(P(132, 69, Z), P(132, 76, Z), .2);
  for (const x of [104, 144]) tramo(P(132, 76, Z), P(x, 69.5, Z), .05);
  tramo(P(108, 69, Z), P(108, 52, Z), .03);   // cable del gancho
  const gm = new THREE.Mesh(mergeGeometries(grua), crane); gm.castShadow = true; scene.add(gm);
  box(1.6, 1.8, 1.6, M.white, 133.4, 68, Z);                       // cabina  box(4, 3, 3, M.concreteDark, 138, 67.5, 212);
}

// ---------- Torres de iluminación ----------
// Como las de la foto: torre reticulada de acero gris verdoso que se angosta hacia arriba, con cruces
// en X en cada cara, una plataforma cuadrada con baranda arriba y el cabezal de reflectores
// individuales (5 filas × 7) montados sobre un bastidor, inclinado hacia la cancha.
// Cara de un reflector: vidrio con el brillo al centro (se prende de noche con emissiveIntensity)
const lampTex = canvasTex(64, 48, (g, w, h) => {
  g.fillStyle = '#3a3f46'; g.fillRect(0, 0, w, h);
  const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * .48);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(.55, '#dfe6ef'); gr.addColorStop(1, '#8b94a0');
  g.fillStyle = gr; g.fillRect(4, 4, w - 8, h - 8);
});
const lampMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, map: lampTex, emissive: 0xffffff, emissiveMap: lampTex, emissiveIntensity: 0, roughness: .25, metalness: .2 });
M.towerSteel = gastar(std(0x7a8478, { roughness: .55, metalness: .45 }), 'metal');
const spots = [];
// Tres torres detrás de cada platea (no en las esquinas); la del norte del lado oeste queda en el playón
for (const [tx, tz] of [[61, -38], [61, 0], [61, 38], [-71.4, 35], [-71.4, -1], [-71.4, -36.6]]) {
  const H = 40, g = new THREE.Group(); g.position.set(tx, 0, tz); scene.add(g);
  const parts = [], lv = 12;
  const cnr = (y) => { const k = lerp(2.1, .75, y / H); return [V(-k, y, -k), V(k, y, -k), V(k, y, k), V(-k, y, k)]; };
  for (let i = 0; i < lv; i++) {
    const y0 = i * H / lv, y1 = (i + 1) * H / lv, a = cnr(y0), b = cnr(y1);
    for (let j = 0; j < 4; j++) {
      const n = (j + 1) % 4;
      parts.push(beam(a[j], b[j], .12));                                    // montante
      parts.push(beam(b[j], b[n], .05));                                    // horizontal
      parts.push(beam(a[j], b[n], .04), beam(a[n], b[j], .04));             // cruz en X
    }
  }
  // base de hormigón
  parts.push(new THREE.BoxGeometry(5.2, .5, 5.2).translate(0, .25, 0));
  // plataforma con ménsulas y baranda
  const P = 2.4, pt = H + .15;
  parts.push(new THREE.BoxGeometry(2 * P, .2, 2 * P).translate(0, pt, 0));
  for (const c of cnr(H - 2.2)) parts.push(beam(c, V(Math.sign(c.x) * P * .95, pt - .1, Math.sign(c.z) * P * .95), .06));
  const rc = [V(-P, pt, -P), V(P, pt, -P), V(P, pt, P), V(-P, pt, P)];
  for (let j = 0; j < 4; j++) {
    const a = rc[j], b = rc[(j + 1) % 4];
    for (const y of [.55, 1.1]) parts.push(beam(V(a.x, pt + y, a.z), V(b.x, pt + y, b.z), .03));
    for (let k = 0; k < 4; k++) { const p = a.clone().lerp(b, k / 4); parts.push(new THREE.BoxGeometry(.05, 1.1, .05).translate(p.x, pt + .55, p.z)); }
  }
  // dos parantes que suben de la plataforma al bastidor
  for (const s of [-1, 1]) parts.push(new THREE.BoxGeometry(.14, 2.2, .14).translate(s * 1.6, pt + 1.1, 0));
  const tower = new THREE.Mesh(mergeGeometries(parts.map(x => x.index ? x.toNonIndexed() : x)), M.towerSteel); tower.castShadow = true; g.add(tower);
  g.updateMatrixWorld(true);
  // cabezal: bastidor con los reflectores, mirando hacia la cancha
  const head = new THREE.Group(); head.position.set(0, H + 4.4, 0); g.add(head);
  head.lookAt(-tx * .25, 0, -tz * .25);
  const COLS = 7, ROWS = 5, cw = 1.05, rh = .86, fw = COLS * cw + .3, fh = ROWS * rh + .3;
  const frame = [], bodies = [], faces = [];
  for (let r = 0; r <= ROWS; r++) frame.push(new THREE.BoxGeometry(fw, .1, .12).translate(0, -fh / 2 + .15 + r * rh, -.35));
  for (let c = 0; c <= COLS; c++) frame.push(new THREE.BoxGeometry(.08, fh, .12).translate(-fw / 2 + .15 + c * cw, 0, -.35));
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const x = -fw / 2 + .15 + (c + .5) * cw, y = -fh / 2 + .15 + (r + .5) * rh;
    bodies.push(new THREE.BoxGeometry(cw - .14, rh - .14, .5).translate(x, y, -.05));
    faces.push(new THREE.PlaneGeometry(cw - .2, rh - .2).translate(x, y, .205));
  }
  const fm = new THREE.Mesh(mergeGeometries(frame), M.towerSteel); fm.castShadow = true; head.add(fm);
  const bm = new THREE.Mesh(mergeGeometries(bodies), gastar(std(0x8d948c, { roughness: .5, metalness: .4 }), 'metal', { fuerza: .7 })); bm.castShadow = true; head.add(bm);
  head.add(new THREE.Mesh(mergeGeometries(faces), lampMat));
  const sp = new THREE.SpotLight(0xf3f6ff, 0, 0, .62, .55, 0);
  sp.position.set(tx, H + 3, tz); sp.target.position.set(-tx * .25, 0, -tz * .25);
  scene.add(sp, sp.target); spots.push(sp);
}

// ---------- Árboles del parque ----------
{
  const N = 1100, lista = [];
  const blocked = (x, z) =>
    (Math.abs(x) < 80 && z > -92 && z < 104) || Math.abs(x + 102) < 26 || Math.abs(x - 93) < 26 || (x > -128 && x < 119 && z > -104 && z < -84) || (x > -128 && x < 119 && z > -252 && z < -208) || (x > 100 && x < 460 && z > -16 && z < 16) || x > 100 || (x > -410 && x < -240 && z > -170) ||
    (x > -42 && x < 80 && z > 194 && z < 236) || sPts.some(p => Math.hypot(p.x - x, p.z - z) < 9) ||
    (x > 128 && x < 222 && z > -50 && z < 108) || (x > 80 && x < 195 && z > 130 && z < 250);
  let tries = 0;
  const place = (x, z, s, fixed = false, hacia = 0) => {
    if (lista.length >= N || (!fixed && blocked(x, z))) return;
    const alto = fixed ? 6.3 : (3 + rnd() * 3 * s) * 1.3, radio = fixed ? 4.5 : (2.6 + rnd() * 2.4) * s * 1.35;
    rnd();
    const giro = rnd() * 6, achate = .85 + rnd() * .3;
    const color = new THREE.Color().setHSL(.22 + rnd() * .1, .35 + rnd() * .2, .32 + rnd() * .13);
    lista.push({ x, z, alto, radio, achate, giro, color, hacia });
  };
  // Hileras de tipas sobre las dos avenidas: grandes, con las copas formando un túnel sobre la calle
  for (let z = -700; z <= 700; z += 12) { if ((z > -104 && z < -84) || (z > -250 && z < -210)) continue; const nearAri = z > -12 && z < 12; if (!(z > 100 && z < 122)) place(-89, CORRIDAS_O[z] ?? z, 1, true, -1); place(-115, z, 1, true, 1); if (!(z > 140 && z < 156)) place(80, CORRIDAS[z] ?? z, 1, true, 1); if (!nearAri) place(106, z, 1, true, -1); }
  giaTrees.forEach(([x, z]) => place(x, z, 1, true));          // árboles del bulevar, alineados en el cantero
  while (lista.length < N && tries++ < 20000) {
    const a = rnd() * Math.PI * 2, r = 85 + Math.pow(rnd(), .8) * 520;
    place(Math.cos(a) * r, Math.sin(a) * r, .9 + rnd() * .5);
  }
  plantTrees(lista);
  // árboles sueltos del lado de adentro del frente sobre Boulogne Sur Mer (ver frente.js): [x, z, escala]
  const frenteEste = [[69, -69, .6], [67.5, -62, .7], [69, -55, .55], [69.5, 34, .45], [69, 43, .6], [70, 50.5, .65], [69, 65, .55], [68, 76, .5], [69, 88, .6], [70, 101, .6], [70.5, 112, .7], [70, 123, .7]];
  const enTorre = (x, z) => TORRES.some(t => Math.abs(x - t.x) < t.w / 2 + 2 && Math.abs(z - t.z) < t.d / 2 + 2);
  plantForest(blocked, [...frenteEste, ...arbolesCallecita, ...arbolesCiclovia, ...arbolesCiudad.filter(([x, z]) => !enTorre(x, z))]);
}

// ---------- Cordillera al oeste ----------
function ridge(R, depth, hMin, hMax, span, snow, cLow, cMid, cTop) {
  const N = 240, pos = [], colr = [], idx = [], ph = [rnd() * 6, rnd() * 6, rnd() * 6, rnd() * 6];
  const C = [new THREE.Color(cLow), new THREE.Color(cMid), new THREE.Color(cTop), new THREE.Color(0xf4f6fa)];
  for (let j = 0; j <= N; j++) {
    const t = j / N, ang = Math.PI - span / 2 + span * t + TILT;
    const n = .5 + .25 * Math.sin(t * 9 + ph[0]) + .14 * Math.sin(t * 23 + ph[1]) + .07 * Math.sin(t * 61 + ph[2]) + .04 * Math.sin(t * 150 + ph[3]);
    const edge = smooth(0, .12, t) * smooth(1, .88, t);
    const H = (hMin + (hMax - hMin) * n) * (.35 + .65 * edge);
    const lv = [[R, -40, C[0]], [R + depth * .45, H * (.5 + .1 * Math.sin(t * 40 + ph[1])), C[1]], [R + depth, H, H > snow ? C[3] : C[2]]];
    lv.forEach(([r, y, cc]) => { pos.push(Math.cos(ang) * r, y, Math.sin(ang) * r); colr.push(cc.r, cc.g, cc.b); });
  }
  for (let j = 0; j < N; j++) for (let k = 0; k < 2; k++) { const a = j * 3 + k, b = (j + 1) * 3 + k; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, flatShading: true, side: THREE.DoubleSide }));
  scene.add(m);
}
ridge(3800, 500, 560, 980, 1.9, 760, 0x5e6680, 0x7d8398, 0x9ea3b4);
ridge(2700, 300, 260, 520, 2.1, 9999, 0x6e6458, 0x8a7d70, 0x9c8f80);
ridge(1600, 160, 90, 220, 1.6, 9999, 0x6d6a4e, 0x857b5f, 0x93876a);

export { lampMat, spots };

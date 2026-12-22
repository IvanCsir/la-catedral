import * as THREE from 'three';
import { TILT, rnd, scene } from './nucleo.js';
import { M, canvasTex, std } from './materiales.js';
import { gastar } from './texturas.js';
import { buildBuildings } from './edificios.js';
import { armarAcequias } from './acequias.js';

// ---------- Suelo y entorno ----------
const grassTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#6f8a4c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { const k = rnd(); g.fillStyle = `rgba(${40 + k * 60},${70 + k * 60},${20 + k * 30},.35)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
}, [700, 700]);
// Boca del túnel: hueco en el piso junto a la línea de banda oeste. Escalera que baja hacia la Platea Oeste.
// Hay una boca por cada banco de suplentes: cada una baja por su propio túnel al vestuario de ese lado.
// El banco y túnel visitante queda 15 m más al sur (hacia la Popular Sur, a la altura del centro de la platea).
const PIT = { x0: -41, x1: -36.6, depth: 2.65, dzs: [0, 15], holes: [[-6, -2], [21, 25]] };   // [z0, z1] de cada boca (mundo)
// Fosa de la Platea Este: zanja profunda entre los arbustos del borde del césped y el paredón de la tribuna
// (de ahí los alcanzapelotas sacan la pelota con un palo con red)
// Los arbustos quedan a ~2 m de la línea de banda (x = 35), como en las fotos; la fosa corre a lo largo de la
// Platea Este (de su punta norte a la sur) y el césped termina en su borde.
const FOSA_E = { x0: 38.1, x1: 40.2, z0: -50.7, z1: 54.3, depth: 2.6 };
// Plano horizontal (w × l, centrado en cx, cz) con los huecos de las bocas del túnel recortados
function holedPlane(w, l, cx, cz) {
  const W = w / 2, Lh = l / 2, hx0 = PIT.x0 - cx, hx1 = PIT.x1 - cx;
  // en coordenadas de la forma, y = cz - z (el plano se gira después)
  const hs = PIT.holes.map(([a, b]) => [cz - b, cz - a]).sort((p, q) => q[0] - p[0]);   // [y0, y1] de arriba a abajo
  const sh = new THREE.Shape();
  if (hx0 <= -W) {
    // los huecos tocan el borde izquierdo: contorno con muescas
    sh.moveTo(-W, -Lh); sh.lineTo(W, -Lh); sh.lineTo(W, Lh); sh.lineTo(-W, Lh);
    for (const [y0, y1] of hs) { sh.lineTo(-W, y1); sh.lineTo(hx1, y1); sh.lineTo(hx1, y0); sh.lineTo(-W, y0); }
    sh.closePath();
  } else {
    sh.moveTo(-W, -Lh); sh.lineTo(W, -Lh); sh.lineTo(W, Lh); sh.lineTo(-W, Lh); sh.closePath();
    for (const [y0, y1] of hs) {
      const h = new THREE.Path(); h.moveTo(hx0, y0); h.lineTo(hx0, y1); h.lineTo(hx1, y1); h.lineTo(hx1, y0); h.closePath();
      sh.holes.push(h);
    }
  }
  // la fosa de la Este, si el plano la cubre entera
  const F = FOSA_E;
  if (F.x0 - cx > -W && F.x1 - cx < W && cz - F.z1 > -Lh && cz - F.z0 < Lh) {
    const h = new THREE.Path(), a = F.x0 - cx, b = F.x1 - cx, y0 = cz - F.z1, y1 = cz - F.z0;
    h.moveTo(a, y0); h.lineTo(a, y1); h.lineTo(b, y1); h.lineTo(b, y0); h.closePath(); sh.holes.push(h);
  }
  const g = new THREE.ShapeGeometry(sh), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + W) / w, (p.getY(i) + Lh) / l);
  return g;
}
const ground = new THREE.Mesh(holedPlane(9000, 9000, 0, 0), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

function flat(w, l, mat, x, z, y = 0.02, rotY = 0, holed = false) {
  const m = new THREE.Mesh(holed ? holedPlane(w, l, x, z) : new THREE.PlaneGeometry(w, l), mat);
  m.rotation.x = -Math.PI / 2; m.rotation.z = rotY; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m;
}
// Playón interno del estadio
// pisos donde se puede tocar para ir caminando (se suman el playón y la cancha)
// Muro perimetral: al oeste sobre la avenida y al este pegado detrás de las torres de la Platea Este
const WALL = { xW: -74, xE: 64.6 };
const FX0 = WALL.xW + 3, FX1 = WALL.xE - .2, FW = FX1 - FX0, FXC = (FX0 + FX1) / 2;
const grounds = [flat(FW, 168, std(0xb7ab95), FXC, 0, 0.015, 0, true), flat(FW, 18.5, std(0xb7ab95), FXC, 93.25, 0.015)];
const callecita = [];       // pisos de la callecita del sur
// Avenida de las Tipas (al oeste)
const roadTex = canvasTex(64, 256, (g, w, h) => {
  g.fillStyle = '#3d3f43'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * .05})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
  g.fillStyle = '#e8e2c8'; g.fillRect(w / 2 - 1.5, 0, 3, h * .5);
  g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(4, 0, 1.5, h); g.fillRect(w - 5.5, 0, 1.5, h);
}, [1, 40]);
grounds.push(flat(20, 2400, new THREE.MeshStandardMaterial({ map: roadTex, roughness: .95 }), -102, 0, 0.03, -TILT * 0));
// Caminitos de polvo de ladrillo a los dos lados de la avenida, justo afuera de las hileras de árboles
const dustTex = canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = '#ab7458'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '128,78,54' : '206,158,128'},${.1 + rnd() * .2})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
}, [1, 120]);
const dustMat = new THREE.MeshStandardMaterial({ map: dustTex, roughness: 1 });
grounds.push(flat(12, 2400, dustMat, -80, 0, 0.035));     // pegado al muro del club: se entra caminando por el polvo de ladrillo
flat(5, 2400, dustMat, -119.5, 0, 0.035);
// Boulogne Sur Mer pasa detrás de la Platea Este (espejo del lado oeste)
// De este lado es de adoquines grises, con doble línea amarilla al medio (azar propio, para no mover la secuencia de rnd())
{
  let s = 77; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ado = canvasTex(2048, 1024, (g, w, h) => {      // 20 x 10 m
    g.fillStyle = '#4d4c4b'; g.fillRect(0, 0, w, h);
    for (let y = 0, f = 0; y < h; y += 8, f++) for (let x = -(f % 2) * 8; x < w; x += 16) { const v = 96 + azar() * 34 | 0; g.fillStyle = `rgb(${v},${v - 1},${v - 2})`; g.fillRect(x + 1, y + 1, 14, 6); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${azar() < .5 ? '40,38,36' : '170,165,155'},${azar() * .1})`; g.beginPath(); g.ellipse(azar() * w, azar() * h, 20 + azar() * 90, 10 + azar() * 40, azar() * 3, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(214,170,48,.88)'; g.fillRect(w / 2 - 20, 0, 12, h); g.fillRect(w / 2 + 8, 0, 12, h);
  }, [1, 240]);
  grounds.push(flat(20, 2400, new THREE.MeshStandardMaterial({ map: ado, roughness: .95 }), 93, 0, 0.03));
}
// Ciclovía detrás de la Popular Norte: une las dos avenidas. Como en Street View (julio de 2026), es un sendero angosto de
// cemento gris con líneas blancas, a unos 2 m del paredón, entre tierra con hojas secas y una arboleda del lado del parque
const CICLO = { z: -90.4, w: 3.6 };
const arbolesCiclovia = [];   // [x, z, escala] (ver plantForest)
{
  let s = 1947; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const tierra = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#86705a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${['104,84,64', '150,130,104', '112,112,66'][i % 3]},${.12 + azar() * .2})`; c.beginPath(); c.ellipse(azar() * w, azar() * h, 14 + azar() * 60, 10 + azar() * 40, azar() * 3, 0, 7); c.fill(); }
    for (let i = 0; i < 2600; i++) { c.fillStyle = ['#a8875a', '#94683f', '#b79a63', '#6d5540'][i % 4]; c.beginPath(); c.ellipse(azar() * w, azar() * h, 1.5 + azar() * 2.5, 1 + azar() * 1.4, azar() * 3, 0, 7); c.fill(); }   // hojas
  });
  tierra.wrapS = tierra.wrapT = THREE.RepeatWrapping;
  // del paredón hacia el parque, donde se funde con el césped
  const pos = [], uv = [], col = [], idx = [];
  for (let i = 0, x = -92; x <= 82; x += 2.9, i++) {
    [[-86, 1], [-97, 1], [-103 + Math.sin(x * .3) * 1.5, 0]].forEach(([z, a]) => { pos.push(x, .018, z); uv.push(x / 6, z / 6); col.push(1, 1, 1, a); });
    if (i) for (const k of [0, 1]) { const a = (i - 1) * 3 + k, b = i * 3 + k; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tierra, roughness: 1, side: THREE.DoubleSide, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.receiveShadow = true; scene.add(m);
  const encima = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k });
  flat(175, CICLO.w, gastar(std(0x7a7b79, { roughness: .95, ...encima(2) }), 'hormigon'), -4.5, CICLO.z, .045);
  const blanca = std(0xe4e4de, { roughness: .9, ...encima(3) });
  for (const k of [-1, 1]) flat(175, .1, blanca, -4.5, CICLO.z + k * (CICLO.w / 2 - .12), .05);
  const dashTex = canvasTex(64, 8, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#e4e4de'; c.fillRect(0, 0, w / 2, h); }, [175 / 2.6, 1]);
  flat(175, .12, new THREE.MeshStandardMaterial({ map: dashTex, roughness: .9, transparent: true, depthWrite: false, ...encima(3) }), -4.5, CICLO.z, .052);   // línea cortada del medio
  for (let x = -68, k = 0; x <= 68; x += 7.5, k++) { arbolesCiclovia.push([x, -95.8, .8 + azar() * .3]); if (k % 2) arbolesCiclovia.push([x + 3, -101.5, .85 + azar() * .3]); }
}
// Callecita detrás de la Popular Sur, medida sobre las panorámicas de Street View: sale de la avenida de las Tipas
// (oeste), corre casi recta a lo largo del alambrado del club y después de las canchitas dobla hacia el sur, hasta la
// vereda de Boulogne Sur Mer (ahí no sigue: la cortan los bolardos). Lo que la rodea se arma en callecita.js.
const FONDO_SUR = 102.5;      // línea del alambrado del fondo del club
const sCurve = new THREE.CatmullRomCurve3([[-100, 109.6], [-78, 110.3], [-44, 113.2], [-14, 114.8], [12, 114.4], [32, 119.5], [55, 133.5], [69, 143], [80, 148.5]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
const sPts = sCurve.getSpacedPoints(60);
const callecitaZ = x => { let i = 1; while (i < sPts.length - 1 && sPts[i].x < x) i++; const a = sPts[i - 1], b = sPts[i]; return a.z + (b.z - a.z) * (x - a.x) / (b.x - a.x); };
{
  let s = 1939; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // asfalto viejo, sin rayas, manchado de tierra; a cada costado, la cuneta de piedra bola
  const n = 160, SW = 7.4, pos = [], uv = [], idx = [], len = sCurve.getLength();
  for (let i = 0; i <= n; i++) {
    const p = sCurve.getPointAt(i / n), tg = sCurve.getTangentAt(i / n), nx = -tg.z, nz = tg.x;
    pos.push(p.x + nx * SW / 2, .06, p.z + nz * SW / 2, p.x - nx * SW / 2, .06, p.z - nz * SW / 2);   // más alto que las avenidas (0.03) para que no pelee con ellas
    uv.push(0, i / n * len / 14.8, 1, i / n * len / 14.8);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const asfalto = canvasTex(512, 1024, (c, w, h) => {
    const m = w / SW, cun = .75 * m;
    c.fillStyle = '#77716c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${azar() < .5 ? '40,36,34' : '176,164,152'},${azar() * .16})`; c.fillRect(azar() * w, azar() * h, 1 + azar() * 2, 1 + azar() * 2); }
    for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${azar() < .5 ? '58,54,52' : '146,128,110'},${.06 + azar() * .1})`; c.beginPath(); c.ellipse(azar() * w, 80 + azar() * (h - 160), 14 + azar() * 60, 20 + azar() * 70, 0, 0, 7); c.fill(); }
    // grietas y un par de baches emparchados
    c.strokeStyle = 'rgba(38,34,32,.5)'; c.lineWidth = 1.3;
    for (let i = 0; i < 16; i++) { let x = cun + azar() * (w - 2 * cun), y = azar() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (azar() - .5) * 42; y += (azar() - .35) * 34; c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = 'rgba(60,57,56,.6)'; c.fillRect(w * .58, h * .3, 62, 46); c.fillRect(w * .3, h * .72, 44, 70);
    for (const der of [0, 1]) {
      const x0 = der ? w - cun : 0;
      c.fillStyle = '#6b5d4e'; c.fillRect(x0, 0, cun, h);
      for (let y = 6; y < h; y += 11) for (let x = 5; x < cun; x += 12) { const v = 108 + azar() * 52 | 0; c.fillStyle = `rgb(${v},${v - 7},${v - 17})`; c.beginPath(); c.ellipse(x0 + x + (azar() - .5) * 4, y + (azar() - .5) * 4, 4 + azar() * 2.5, 3.5 + azar() * 2, azar() * 3, 0, 7); c.fill(); }
      // la tierra se mete sobre el borde del asfalto
      for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(134,112,88,${.12 + azar() * .22})`; c.beginPath(); c.ellipse(der ? w - cun - azar() * 22 : cun + azar() * 22, azar() * h, 5 + azar() * 16, 8 + azar() * 26, 0, 0, 7); c.fill(); }
    }
  });
  asfalto.wrapS = asfalto.wrapT = THREE.RepeatWrapping;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: asfalto, roughness: .97, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.receiveShadow = true; scene.add(m); callecita.push(m);
  // a los costados, tierra y pasto seco: del alambrado hasta unos metros más allá de la calle, donde se funde con el parque
  const seco = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#968259'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(${['122,96,70', '158,142,92', '104,112,58'][i % 3]},${.12 + azar() * .2})`; c.beginPath(); c.ellipse(azar() * w, azar() * h, 14 + azar() * 60, 10 + azar() * 40, azar() * 3, 0, 7); c.fill(); }
    for (let i = 0; i < 9000; i++) { c.fillStyle = ['rgba(196,176,120,.35)', 'rgba(88,70,46,.3)', 'rgba(112,120,60,.3)', 'rgba(150,96,52,.3)'][i % 4]; c.fillRect(azar() * w, azar() * h, 1 + azar() * 2, 1 + azar() * 4); }
  });
  seco.wrapS = seco.wrapT = THREE.RepeatWrapping;
  const vp = [], vu = [], vc = [], vi = [];
  for (let i = 0, x = -74.4; x <= 74.2; x += 2.475, i++) {
    [[FONDO_SUR, 1], [callecitaZ(x) + 8, 1], [callecitaZ(x) + 15 + Math.sin(x * .3) * 2, 0]].forEach(([z, a]) => { vp.push(x, .02, z); vu.push(x / 7, z / 7); vc.push(1, 1, 1, a); });
    if (i) for (const k of [0, 1]) { const a = (i - 1) * 3 + k, b = i * 3 + k; vi.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const vg = new THREE.BufferGeometry();
  vg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); vg.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2)); vg.setAttribute('color', new THREE.Float32BufferAttribute(vc, 4));
  vg.setIndex(vi); vg.computeVertexNormals();
  const vm = new THREE.Mesh(vg, new THREE.MeshStandardMaterial({ map: seco, roughness: 1, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  vm.receiveShadow = true; scene.add(vm); callecita.push(vm);
}
grounds.push(...callecita);
// Árboles de la callecita: [x, z, escala, especie] (0 copa redonda, 1 álamo, 2 ciprés; ver plantForest)
const arbolesCallecita = [
  [-38, 107.2, .8, 2], [-32.5, 106.4, .95, 2], [-27, 107.4, .85, 2],                                      // las coníferas grandes del lado del club
  [29, 109, .75, 1], [31.5, 107.8, .8, 1], [34, 110, .7, 1],                                              // álamos
  [40, 111, .7, 2], [44, 114.5, .8, 2], [47.5, 111.5, .7, 2], [51, 117, .85, 2], [56, 120, .8, 2], [60, 115, .7, 2], [63, 124, .8, 2],   // los cipreses del codo
];
for (let i = 9; i < sPts.length - 3; i += 3) {
  const a = sPts[i - 1], b = sPts[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, p = sPts[i];
  if (p.x < 26 && !(p.x > -42 && p.x < -23) && !(p.x > -14 && p.x < 3)) arbolesCallecita.push([p.x - nx * 5.6, p.z - nz * 5.6, .5, 0]);   // lado del club
  if (p.x > -69) arbolesCallecita.push([p.x + nx * 6, p.z + nz * 6, .56 + (i % 2) * .1, 0]);                                         // lado del parque
}armarAcequias();
// Calle Comandante Giachino, al norte de la ciclovía: bulevar con cantero central arbolado y una calle a cada lado
const GIA = { z: -230, x0: -92, x1: 83, road: 9, med: 8 };   // entre los bordes de asfalto de las dos Boulogne Sur Mer: ahí terminan la calle y el bulevar
{
  const L = GIA.x1 - GIA.x0, xc = (GIA.x0 + GIA.x1) / 2, off = GIA.med / 2 + GIA.road / 2;
  const gl = canvasTex(64, 64, (c, w, h) => {
    c.fillStyle = '#3d3f43'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * .05})`; c.fillRect(rnd() * w, rnd() * h, 1, 1); }
    c.fillStyle = '#e8e2c8'; c.fillRect(w / 2 - 2, 0, 4, h * .5);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(3, 0, 2, h); c.fillRect(w - 5, 0, 2, h);
  }, [1, L / 8]);
  const mat = new THREE.MeshStandardMaterial({ map: gl, roughness: .95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  for (const s of [-1, 1]) flat(GIA.road, L, mat, xc, GIA.z + s * off, .05, Math.PI / 2);
  const curb = std(0xcfccc4, { roughness: .9 });
  flat(L, GIA.med + 1, curb, xc, GIA.z, .052);                                              // cordón del cantero
  flat(L, GIA.med - .2, std(0x5f9f4a, { roughness: 1 }), xc, GIA.z, .056);                  // césped del cantero
}
const giaTrees = [];
for (let x = GIA.x0 + 6; x <= GIA.x1 - 6; x += 12) for (const dz of [-16, 0, 16]) giaTrees.push([x, GIA.z + dz]);   // cantero y las dos veredas
// Av. Aristides Villanueva: sale hacia el este desde la Boulogne Sur Mer del lado de la Platea Este, perpendicular a ella.
// Queda a la altura del medio de la tribuna; los edificios de la universidad se corrieron al norte para dejarle lugar.
{
  const A = { z: 0, x0: 103, x1: 800, w: 16 }, L = A.x1 - A.x0;
  const al = canvasTex(64, 64, (c, w, h) => {
    c.fillStyle = '#3d3f43'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * .05})`; c.fillRect(rnd() * w, rnd() * h, 1, 1); }
    c.fillStyle = '#e8e2c8'; c.fillRect(w / 2 - 2, 0, 4, h * .5);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(3, 0, 2, h); c.fillRect(w - 5, 0, 2, h);
  }, [1, L / 8]);
  flat(A.w, L, new THREE.MeshStandardMaterial({ map: al, roughness: .95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), (A.x0 + A.x1) / 2, A.z, .05, Math.PI / 2);
  for (let x = A.x0 + 15; x <= A.x1 - 6; x += 12) for (const dz of [-11.5, 11.5]) giaTrees.push([x, A.z + dz]);
}
// Edificios de atrás, como en la foto aérea: sobre la avenida, del codo entre la Platea Este y la Popular Sur
// hacia el sur. Una torre doble (la más alta, mitad clara y mitad oscura), una ancha de bandas oscuras, una blanca
// con balcones y una marrón, cada vez más bajas; al norte de la torre, uno marrón de pocos pisos.
const TORRES = [
  { x: 122, z: 118, w: 25, h: 62, d: 14, estilo: 0, tono: 0xf1efea },
  { x: 123, z: 132, w: 23, h: 59, d: 13.5, estilo: 2, tono: 0xa3a9b1 },
  { x: 123, z: 183, w: 22, h: 46, d: 29, estilo: 2, tono: 0xb9bfc6 },
  { x: 123, z: 233, w: 20, h: 41, d: 20, estilo: 1, tono: 0xf3f1ec },
  { x: 123, z: 274, w: 20, h: 35, d: 19, estilo: 1, tono: 0xb9794f },
  { x: 121, z: 84, w: 20, h: 22, d: 17, estilo: 3, tono: 0xa9745a },
];
const arbolesCiudad = [];   // [x, z, escala]: patios y veredas entre las casas
// Ciudad al este de la Boulogne Sur Mer (Aristides y alrededores): todo urbanizado, sin verde salvo el arbolado de las calles.
{
  const X0 = 103, X1 = 800, ZA = -500, ZB = 500;
  grounds.push(flat(X1 - X0, ZB - ZA, std(0xa9a59c, { roughness: .95 }), (X0 + X1) / 2, 0, 0.012));            // veredas / manzanas
  const cm = canvasTex(64, 64, (c, w, h) => {
    c.fillStyle = '#3d3f43'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) { c.fillStyle = `rgba(255,255,255,${rnd() * .05})`; c.fillRect(rnd() * w, rnd() * h, 1, 1); }
    c.fillStyle = '#e8e2c8'; c.fillRect(w / 2 - 2, 0, 4, h * .5);
  }, [1, 700 / 8]);
  const cmat = new THREE.MeshStandardMaterial({ map: cm, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const ew = [-450, -300, -150, 0, 150, 300, 450], ns = [290, 480, 670];
  ew.filter(z => z !== 0).forEach(z => flat(14, X1 - X0, cmat, (X0 + X1) / 2, z, .04, Math.PI / 2));
  ns.forEach(x => flat(14, ZB - ZA, cmat, x, 0, .04));
  // manzanas: lotes de ~20 m; casi todas casas de uno o dos pisos entre árboles y, cada tanto, un edificio
  const xs = [X0, ...ns, X1], zs = [ZA, ...ew, ZB];
  const lots = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const bx0 = xs[i] + (i ? 11 : 9), bx1 = xs[i + 1] - (i < xs.length - 2 ? 11 : 0), bz0 = zs[j] + (j ? 11 : 0) + (zs[j] === 0 ? 3 : 0), bz1 = zs[j + 1] - (j < zs.length - 2 ? 11 : 0) - (zs[j + 1] === 0 ? 3 : 0);
    const nx = Math.max(1, Math.floor((bx1 - bx0) / 20)), nz = Math.max(1, Math.floor((bz1 - bz0) / 20)), sx = (bx1 - bx0) / nx, sz = (bz1 - bz0) / nz;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      if (rnd() < .1) continue;
      const h = rnd() < .15 ? 16 + rnd() * 16 : 6 + rnd() * 7;
      lots.push([bx0 + (a + .5) * sx, bz0 + (b + .5) * sz, sx - 2.5, h, sz - 2.5]);
    }
  }
  const pal = [0xe8dcc4, 0xd8c9ab, 0xcfd3d6, 0xe2b99a, 0xc9a98b, 0xdcdcd2, 0xb9c4cf];
  const casas = lots.map(([x, z, w, h, d], i) => {
    const edificio = h > 16 && i % 4 === 0 && x > 230;
    if (i % 4 !== 1) arbolesCiudad.push([x + w / 2 + 1, z + d / 2 + 1, .7 + (i * 7 % 10) * .045]);
    if (i % 3) arbolesCiudad.push([x + w / 2 + 1, z, .6 + (i * 3 % 10) * .04]);
    return { x: x - 1, z: z - 1, w: w - 3 - i % 3, h: edificio ? h * .85 : 3.4 + (h > 16 ? h - 16 : h - 6) * .22 + (i % 5 === 0 ? 2.4 : 0), d: d - 3 - i % 2, tono: pal[Math.floor(rnd() * pal.length)] };
  });
  const pisa = c => TORRES.some(t => Math.abs(c.x - t.x) < (c.w + t.w) / 2 + 2 && Math.abs(c.z - t.z) < (c.d + t.d) / 2 + 2) || Math.hypot(c.x - 132, c.z - 212) < 13;   // y la base de la grúa
  buildBuildings(casas.filter(c => !pisa(c)));
}
// Canchas de tenis
const clay = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#b8603a'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#f4efe6'; g.lineWidth = 2.5; g.strokeRect(14, 12, w - 28, h - 24); g.strokeRect(26, 12, w - 52, h - 24);
  g.beginPath(); g.moveTo(26, h / 2); g.lineTo(w - 26, h / 2); g.moveTo(w / 2, 62); g.lineTo(w / 2, h - 62); g.moveTo(26, 62); g.lineTo(w - 26, 62); g.moveTo(26, h - 62); g.lineTo(w - 26, h - 62); g.stroke();
});
for (let i = 0; i < 6; i++) flat(17, 34, new THREE.MeshStandardMaterial({ map: clay, roughness: 1 }), -30 + i * 18.5, 215, 0.04);

// Edificios de la universidad (al este)
function box(w, h, d, mat, x, y, z, parent = scene, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
const facade = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#d9cfbd'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#4b5d72';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 10; x++) g.fillRect(8 + x * 25, 10 + y * 30, 15, 16);
}, [1, 1]);
const facadeMat = new THREE.MeshStandardMaterial({ map: facade, roughness: .9 });
// (los edificios sueltos de la universidad se reemplazaron por la trama urbana de más abajo)

// Muro perimetral pintado de azul, con zócalo y coronamiento más oscuros
M.wallBlue = std(0x26386f, { roughness: .85 });
M.wallBlueDark = std(0x18244c, { roughness: .8 });
gastar(M.wallBlue, 'pintura'); gastar(M.wallBlueDark, 'pintura');
{
  // Los lados que dan a las avenidas se arman por tramos: el este en frente.js y el oeste en tipas.js. El sur no tiene
  // muro sino un alambrado (callecita.js). Queda el norte, que llega hasta la casita azul.
  const xW = WALL.xW, zN = -86, H = 3.2;
  const segs = [[xW, 69.5, zN]].map(([a, b, z]) => [(a + b) / 2, z, b - a]);
  segs.forEach(([x, z, len]) => {
    const gates = [-18 - x, 18 - x];           // portones a x ±18
    const pieces = [];
    let a = -len / 2;
    gates.forEach(gc => { pieces.push([a, gc - 4]); a = gc + 4; });
    pieces.push([a, len / 2]);
    pieces.forEach(([p0, p1]) => {
      const l = p1 - p0, c = (p0 + p1) / 2;
      const w1 = box(l, H, .4, M.wallBlue, x + c, H / 2, z);
      box(l, .6, .46, M.wallBlueDark, w1.position.x, .3, w1.position.z, scene, false);   // zócalo
      box(l, .16, .5, M.wallBlueDark, w1.position.x, H + .08, w1.position.z, scene, false); // coronamiento
    });
  });
}

// Tipas de la vereda del club corridas de la hilera (una cada 12 m), porque tapaban los accesos (frente.js)
const CORRIDAS = { 56: 62, '-76': -70, '-4': -5.5 };
// y las de Av. de las Tipas (tipas.js)
const CORRIDAS_O = { '-28': -31.5, '-16': -17, '-4': -4.5, 8: 9.5, 44: 46, 56: 52.5 };

export { CORRIDAS, CORRIDAS_O, FONDO_SUR, FOSA_E, PIT, TORRES, WALL, arbolesCallecita, arbolesCiclovia, arbolesCiudad, box, callecitaZ, flat, giaTrees, grounds, sPts };

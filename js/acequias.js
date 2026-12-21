import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from './nucleo.js';
import { canvasTex, std } from './materiales.js';

// ---------- Acequias ----------
// Las acequias mendocinas al borde de cada calle: dos bordes de piedra con el agua en el medio y, cada tanto,
// un puentecito para cruzar. El piso del modelo es plano, así que se arman apenas por encima de él.
// Azar propio: no mueve la secuencia de rnd() con la que se arma el resto del entorno.
let semilla = 1922;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

// piedras claras, encaladas, con juntas oscuras
const piedra = canvasTex(128, 32, (g, w, h) => {
  g.fillStyle = '#6f6a60'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w;) {
    const a = 14 + azar() * 18, v = 165 + azar() * 60 | 0;
    g.fillStyle = `rgb(${v},${v - 6},${v - 18})`; g.beginPath(); g.roundRect(x + 1, 1, Math.min(a, w - x) - 2, h - 2, 7); g.fill();
    x += a;
  }
});
piedra.wrapS = piedra.wrapT = THREE.RepeatWrapping;
const bordes = [], fondos = [], aguas = [], puentes = [];

// caja a lo largo del tramo, corrida "lado" hacia un costado; la textura se repite cada 2 m
function pieza(lista, a, ang, largo, ancho, alto, y, lado = 0) {
  const g = new THREE.BoxGeometry(ancho, alto, largo), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) / 2, (p.getX(i) + p.getY(i)) * 2);
  lista.push(g.translate(lado, y, largo / 2).rotateY(ang).translate(a[0], 0, a[1]));
}
function tramo(a, b, cada = 36) {
  const dx = b[0] - a[0], dz = b[1] - a[1], largo = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
  if (largo < .5) return;
  for (const s of [-1, 1]) pieza(bordes, a, ang, largo, .24, .28, .14, s * .5);
  pieza(fondos, a, ang, largo, .8, .02, .05);
  pieza(aguas, a, ang, largo, .76, .02, .11);
  if (cada) for (let d = 6; d < largo - 2; d += cada) pieza(puentes, [a[0] + dx * d / largo, a[1] + dz * d / largo], ang, 2.2, 1.5, .1, .31);
}
// recta sobre el eje x o z, cortada donde pasan otras calles
function recta(eje, fijo, desde, hasta, cortes = []) {
  const p = v => eje === 'x' ? [v, fijo] : [fijo, v];
  let a = desde;
  for (const [c0, c1] of [...cortes].sort((m, n) => m[0] - n[0])) {
    if (c1 <= a || c0 >= hasta) continue;
    if (c0 > a) tramo(p(a), p(c0));
    a = c1;
  }
  if (a < hasta) tramo(p(a), p(hasta));
}

const giachino = [-244, -216], ciclovia = [-99, -85];
// Boulogne Sur Mer, de los dos lados del estadio (entre el asfalto y las tipas)
recta('z', -90.9, -700, 700, [giachino, ciclovia, [105, 116]]);
recta('z', -113.1, -700, 700);
recta('z', 81.9, -700, 700, [giachino, ciclovia, [137, 148]]);
recta('z', 104.1, -700, 700, [[-10, 10]]);
// Giachino, del lado de las veredas
for (const z of [-244, -216]) recta('x', z, -90, 81);
// ciudad: Aristides Villanueva y la cuadrícula
const ns = [290, 480, 670], ew = [-450, -300, -150, 0, 150, 300, 450];
const cruzaNS = ns.map(x => [x - 9, x + 9]), cruzaEW = ew.map(z => z ? [z - 9, z + 9] : [-10, 10]);
for (const z of ew) for (const s of [-1, 1]) recta('x', z + s * (z ? 8 : 9), 106, 800, cruzaNS);
for (const x of ns) for (const s of [-1, 1]) recta('z', x + s * 8, -500, 500, cruzaEW);
// calles curvas: una lista de puntos [x, z] por el eje y la distancia del eje a cada acequia
function acequiasEnCurva(puntos, lado) {
  for (const s of [-1, 1]) {
    const borde = puntos.map((p, i) => {
      const a = puntos[Math.max(0, i - 1)], b = puntos[Math.min(puntos.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      return [p[0] - s * lado * dz / l, p[1] + s * lado * dx / l];
    });
    for (let i = 1; i < borde.length; i++) if (borde[i][0] > -89 && borde[i][0] < 81) tramo(borde[i - 1], borde[i], 0);
  }
}
// llamar después de agregar todas las curvas
function armarAcequias() {
  const poner = (lista, mat) => { const m = new THREE.Mesh(mergeGeometries(lista), mat); m.receiveShadow = true; scene.add(m); };
  poner(bordes, new THREE.MeshStandardMaterial({ map: piedra, roughness: .95 }));
  poner(fondos, std(0x2c2a24, { roughness: 1 }));
  poner(aguas, std(0x55756c, { roughness: .12, metalness: .45 }));
  poner(puentes, std(0x9d998f, { roughness: .9 }));
}

export { acequiasEnCurva, armarAcequias };

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from './nucleo.js';
import { M, canvasTex, std } from './materiales.js';
import { gastar } from './texturas.js';
import { flat } from './entorno.js';
import { V, beam, crestCanvas } from './tribunas.js';

// ---------- Fondo de la Platea Oeste sobre Av. de las Tipas ----------
// Tramo por tramo, como en Street View (julio de 2026). De norte (-z) a sur (+z):
// portón norte · paredón con «INDEPENDIENTE» · ingreso art déco azul noche · «RIVADAVIA» · paredón con pilastras ·
// boleterías escalonadas · portón con el escudo · chapas y ladrillo hasta la esquina.
// Por encima asoma la platea: la pared vieja de bloques encalados, la escalera azul y, de ahí al sur, la
// estructura de hormigón con costillas.
// Azar propio: no mueve la secuencia de rnd() con la que se arma el resto del entorno.
let semilla = 1951;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const F = -74.2;              // cara del paredón que da a la avenida
const N0 = -86, S1 = 102.5;      // de la ciclovía a la esquina sur

// las piezas se juntan por material
const mats = {
  azul: gastar(std(0x222d4c, { roughness: .85 }), 'pintura'),
  azulOsc: gastar(std(0x182036, { roughness: .85 }), 'pintura'),
  noche: gastar(std(0x1d2542, { roughness: .8 }), 'pintura', { fuerza: .7 }),
  chapa: gastar(std(0x2a4660, { roughness: .6, metalness: .25 }), 'metal', { fuerza: .7 }),
  celeste: gastar(std(0x3a5f9c, { roughness: .5, metalness: .3 }), 'metal', { fuerza: .7 }),
  muroAzul: gastar(std(0x2c4a8c, { roughness: .85 }), 'pintura'),
  blanco: gastar(std(0xeeebe3, { roughness: .9 }), 'pintura', { fuerza: 1.3 }),
  hormigon: gastar(std(0xcbc5b8, { roughness: .95 }), 'hormigon'),
  sombra: std(0x3a3835, { roughness: 1 }),
  oxido: gastar(std(0x7c4128, { roughness: .85, metalness: .3 }), 'metal', { fuerza: 1.5 }),
  acceso: gastar(std(0xa8a59d, { roughness: .95 }), 'hormigon'),
  madera: std(0x6d5a45, { roughness: 1 }), verde: std(0x2f4a45, { roughness: .6, metalness: .3 }),
  negro: std(0x101218, { roughness: .7 }), cable: std(0x16171a, { roughness: .9 }), equipo: std(0xd5d6d2, { roughness: .6 }), vidrio: M.glass,
};
const piezas = {};
const poner = (mat, g) => (piezas[mat] ??= []).push(g);
// caja por sus límites: x0–x1, y0–y1, z0–z1
const caja = (mat, x0, x1, y0, y1, z0, z1) => poner(mat, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
// saliente del paredón hacia la avenida: sobresale s metros
const saliente = (mat, s, y0, y1, z0, z1) => caja(mat, F - s, F + .02, y0, y1, z0, z1);
// perfil [x, y] con espesor a lo largo de z
function perfil(mat, pts, z0, z1) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  poner(mat, new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0));
}
// cartel o dibujo sobre una cara que mira a la avenida
function lamina(tex, w, h, x, y, z, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .9, ...o }));
  m.rotation.y = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m;
}
const calco = { transparent: true, depthWrite: false };

// ---------- Paredón ----------
const H = 3, PASO = 2.7;
function muro(z0, z1, h = H) {
  caja('azul', F, F + .4, 0, h, z0, z1);
  saliente('azulOsc', .03, 0, .45, z0, z1);
  caja('azulOsc', F - .04, F + .44, h, h + .09, z0, z1);
}
// con pilastras cada 2,7 m
function muroPilastras(z0, z1, desde = z0) {
  muro(z0, z1);
  for (let z = desde; z <= z1 + .01; z += PASO) saliente('azulOsc', .1, 0, H + .05, z - .14, z + .14);
}
// fajas horizontales en relieve, típicas del frente viejo
function fajas(mat, s, z0, z1, y0, n, paso = .28, alto = .15) {
  for (let i = 0; i < n; i++) saliente(mat, s, y0 + i * paso, y0 + i * paso + alto, z0, z1);
}
// vano oscuro cerrado por tablillas horizontales
function persiana(z0, z1, y0, y1, s = .02) {
  saliente('negro', s, y0, y1, z0, z1);
  for (let y = y0 + .1; y < y1; y += .2) saliente('noche', s + .05, y, y + .07, z0, z1);
  for (let z = z0; z <= z1 + .01; z += (z1 - z0) / 2) saliente('noche', s + .06, y0, y1, z - .03, z + .03);
}

// Letras de molde del paredón: anchas, de trazo grueso, pintadas a mano (con los descascarados del original)
const LETRAS = {
  I: { a: .06, d: [[[0, 0], [0, 1]]] },
  N: { a: 1, d: [[[0, 1], [0, 0], [1, 1], [1, 0]]] },
  D: { a: 1, d: [[[0, 0], [.8, 0], [1, .2], [1, .8], [.8, 1], [0, 1], [0, 0], [.4, 0]]] },
  E: { a: .92, d: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, .5], [.92, .5]]] },
  P: { a: .96, d: [[[0, 1], [0, 0], [.85, 0], [1, .15], [1, .5], [.85, .62], [0, .62]]] },
  T: { a: 1, d: [[[-.12, 0], [1.12, 0]], [[.5, 0], [.5, 1]]] },
  R: { a: 1, d: [[[0, 1], [0, 0], [.85, 0], [1, .15], [1, .46], [.85, .58], [0, .58]], [[.5, .58], [1, 1.08]]] },
  V: { a: 1.1, d: [[[-.06, -.1], [.5, 1], [1.06, -.1]]] },
  A: { a: 1.1, d: [[[-.06, 1.1], [.5, 0], [1.06, 1.1]], [[.2, .72], [.8, .72]]] },
};
function letrero(texto, z0, z1, y0, y1) {
  const W = 2048, k = W / (z1 - z0), h = Math.round((y1 - y0) * k), t = .52 * k, sep = .42 * k;
  const total = [...texto].reduce((s, c) => s + LETRAS[c].a, 0), u = (W - sep * (texto.length - 1) - texto.length * t) / total;
  const tex = canvasTex(W, h, g => {
    g.strokeStyle = '#d9dad6'; g.lineJoin = 'miter'; g.miterLimit = 3;
    let x = 0;
    for (const c of texto) {
      const { a, d } = LETRAS[c], an = a * u, solo = c === 'I';
      g.save(); g.beginPath(); g.rect(x - sep * .4, 0, an + t + sep * .8, h); g.clip();
      g.lineWidth = solo ? an + t : t;
      for (const linea of d) {
        g.beginPath();
        linea.forEach(([lx, ly], i) => {
          const px = solo ? x + (an + t) / 2 : x + t / 2 + lx * an, py = solo ? ly * h : t / 2 + ly * (h - t);
          i ? g.lineTo(px, py) : g.moveTo(px, py);
        });
        g.lineCap = 'square'; g.stroke();
      }
      g.restore();
      x += an + t + sep;
    }
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(0,0,0,${.15 + azar() * .6})`; g.beginPath(); g.ellipse(azar() * W, h * (1 - azar() * azar()), 1 + azar() * 5, 1 + azar() * 3, azar() * 3, 0, 7); g.fill(); }
  });
  lamina(tex, z1 - z0, y1 - y0, F - .012, (y0 + y1) / 2, (z0 + z1) / 2, { ...calco, polygonOffset: true, polygonOffsetFactor: -2 });
}

// Portón norte (-86 a -76,5): dos pilares con fajas y la hoja corrediza a medio abrir
{
  muro(N0, -84.7);
  for (const [a, b] of [[-84.7, -82.7], [-78.5, -76.5]]) {
    caja('noche', F - .15, F + .5, 0, 3.6, a, b);
    fajas('noche', .22, a - .04, b + .04, .35, 3); fajas('noche', .22, a - .04, b + .04, 3.05, 2, .24, .12);
  }
  caja('azulOsc', F + .5, F + .58, .08, 2.75, -84.2, -80.3);
  for (let z = -82.6; z < -80.2; z += .55) caja('noche', F + .46, F + .52, .08, 2.75, z - .03, z + .03);
  // casilla de adentro, con el tanque azul arriba
  caja('blanco', -72.6, -70, 0, 2.9, -77.6, -74.4); caja('celeste', -72.8, -69.8, 2.9, 3.15, -77.8, -74.2); caja('muroAzul', -72, -70.8, 3.15, 3.8, -76.8, -75.2);
  caja('vidrio', -72.64, -72.6, 1.1, 2.1, -76.8, -75.4);
}
// Paredón de INDEPENDIENTE (-76,5 a -33,2)
{
  muro(-76.5, -33.2);
  for (let z = -73.4; z < -34; z += 3.6) saliente('azulOsc', .008, .45, H, z - .025, z + .025);   // juntas entre paños
  saliente('blanco', .02, .7, 2.5, -74.9, -73.8);
  letrero('INDEPENDIENTE', -70.3, -33.5, .6, 2.75);
}
// Ingreso (-33,2 a -19,6): cuerpo central alto, con la puerta y el portón, y un ala baja a cada lado
{
  const a = -29.6, b = -23, X = F - .2, alto = 4.7;
  for (const [z0, z1] of [[-33.2, a], [b, -19.6]]) {
    caja('noche', F - .05, F + .4, 0, 3.1, z0, z1); caja('noche', F - .12, F + .44, 3.1, 3.2, z0, z1);
    fajas('noche', .13, z0 + .1, z1 - .1, .45, 4);
  }
  // frente alrededor de los dos vanos: puerta (-28,7 a -27,7) y portón (-27,1 a -24,4)
  const vano = 2.55;
  for (const [z0, z1] of [[a, -28.7], [-27.7, -27.1], [-24.4, b]]) caja('noche', X, F + .3, 0, vano, z0, z1);
  caja('noche', X, F + .3, vano, alto, a, b);
  // zaguán techado: costados y losa
  caja('noche', F + .3, -71, 0, alto - .3, a, a + .25); caja('noche', F + .3, -71, 0, alto - .3, b - .25, b);
  caja('noche', F + .3, -70.8, 3.1, 3.35, a, b); caja('noche', X - .1, F + .5, alto, alto + .14, a - .08, b + .08);
  // cornisa con ménsulas sobre los vanos
  caja('noche', X - .28, X, 2.95, 3.1, a + .1, b - .1);
  for (let z = a + .35; z < b - .2; z += .42) caja('noche', X - .18, X, 2.78, 2.95, z - .06, z + .06);
  // pilastras y fajas escalonadas
  for (const [z0, z1] of [[a, -28.85], [-27.62, -27.18], [-24.25, b]]) { caja('noche', X - .1, X, 0, 2.78, z0 + .06, z1 - .06); for (let i = 0; i < 4; i++) caja('noche', X - .17, X, .45 + i * .28, .6 + i * .28, z0 + .02, z1 - .02); }
  for (const [z0, z1] of [[a, a + 1.2], [b - 1.2, b]]) for (let i = 0; i < 3; i++) caja('noche', X - .08, X, 3.75 + i * .26, 3.89 + i * .26, z0, z1);
  // hojas de tablillas: la puerta cerrada; del portón, una hoja cerrada y la otra abierta hacia adentro
  const hoja = (z0, z1) => { caja('negro', F, F + .04, .08, 2.4, z0, z1); for (let y = .16; y < 2.35; y += .2) caja('noche', F - .04, F, y, y + .13, z0, z1); };
  hoja(-28.7, -27.7); hoja(-27.1, -26.4);
  caja('negro', F + .3, F + 1.5, .08, 2.4, -24.42, -24.36);
  for (let z = -27; z < -24.4; z += .16) caja('blanco', F + .02, F + .05, 2.4, vano, z, z + .05);     // luz de arriba
  caja('equipo', X - .02, X, 1.75, 2.05, -27.52, -27.28); caja('equipo', X - .12, X, 1.75, 2.05, -24.1, -23.85);   // cartelitos
  // ojo de buey del ala sur
  poner('noche', new THREE.TorusGeometry(.42, .08, 8, 28).rotateY(Math.PI / 2).translate(F - .14, 2.2, -21.3));
  poner('negro', new THREE.CylinderGeometry(.4, .4, .06, 28).rotateZ(Math.PI / 2).translate(F - .13, 2.2, -21.3));
  for (const s of [-.15, .15]) caja('noche', F - .19, F - .15, 1.82, 2.58, -21.3 + s - .02, -21.3 + s + .02);
  // molinetes, del lado del playón
  for (let i = 0; i < 3; i++) { const z = -27.2 + i * 1.3; caja('azulOsc', -70.6, -70.3, 0, .95, z - .22, z + .22); if (i < 2) poner('equipo', beam(V(-70.45, .9, z + .2), V(-70.45, .9, z + .75), .025)); }
}
// Paredón de RIVADAVIA y, después, paños con pilastras (-19,6 a 35)
{
  muro(-19.6, 8.05);
  for (let z = -16.4; z < 8; z += 3.6) saliente('azulOsc', .008, .45, H, z - .025, z + .025);
  letrero('RIVADAVIA', -19.2, 6.2, .6, 2.75);
  muroPilastras(8.05, 35);
  for (const [z, y, w, h] of [[17.3, 1.3, .35, .45], [17.8, 1.25, .5, .6], [18.5, 1.45, .3, .35]]) saliente('equipo', .1, y, y + h, z, z + w);   // tableros
  saliente('chapa', .05, .1, 2.15, 21.7, 22.7); saliente('azulOsc', .07, .1, 2.15, 21.62, 21.7); saliente('azulOsc', .07, .1, 2.15, 22.7, 22.78);
  saliente('noche', .16, 0, H + .15, 29.35, 29.95);
  persiana(31.3, 32.25, .5, 2.2); persiana(32.75, 33.7, .5, 2.2);
}
// Boleterías (35 a 44,6): frente escalonado con dos pilones y tres ventanillas enrejadas
{
  caja('azul', F - .15, F + .4, 0, H, 35, 44.6); caja('azulOsc', F - .22, F + .44, H, H + .12, 35, 44.6);
  for (const [z0, z1] of [[37.8, 38.75], [41.05, 42]]) {
    caja('azul', F - .32, F + .4, 0, 3.85, z0, z1); caja('azulOsc', F - .37, F + .44, 3.85, 3.97, z0 - .04, z1 + .04);
    caja('azul', F - .22, F + .4, 3, 3.4, z0 - .5, z1 + .5);
  }
  caja('azulOsc', F - .42, F, 2.3, 2.45, 35.2, 44.4);                                          // alero corrido
  for (const [z0, z1] of [[35, 36.05], [37.65, 38.85], [40.95, 42.15], [43.75, 44.6]]) fajas('azul', .45, z0, z1, .4, 4, .42, .24);
  persiana(36.15, 37.55, .2, 2.1, .17); persiana(38.95, 40.85, .2, 2.1, .17); persiana(42.25, 43.65, .2, 2.1, .17);
}
// Paredón y portón de dos hojas con el escudo (44,6 a 61)
{
  muroPilastras(44.6, 54.4, 47.3);
  for (const z of [54.55, 61.05]) caja('azulOsc', F - .15, F + .45, 0, 3.15, z - .2, z + .2);
  caja('azul', F + .1, F + .18, .1, 2.5, 54.75, 60.85);
  for (let z = 54.75; z <= 60.9; z += 1.525) caja('azulOsc', F + .02, F + .1, .1, 2.6, z - .04, z + .04);
  for (const y of [.12, 1.3, 2.45]) caja('azulOsc', F + .04, F + .1, y, y + .08, 54.75, 60.85);
  for (let z = 54.85; z < 60.85; z += .2) poner('azulOsc', new THREE.ConeGeometry(.03, .32, 4).translate(F + .1, 2.72, z));
  const esc = new THREE.CanvasTexture(crestCanvas()); esc.colorSpace = THREE.SRGBColorSpace; esc.anisotropy = 8;
  lamina(esc, 1.05, 1.05, F - .005, 1.75, 57.05, calco);
}
// Paños lisos, chapas gastadas, el panel grafiteado y el ladrillo de la esquina (61 a 102,5)
{
  muroPilastras(61.2, 71.8, 63.8);
  caja('chapa', F + .1, F + .2, 0, 2.7, 71.8, 88.4);
  for (let z = 71.9; z < 88.5; z += 2.05) caja('azulOsc', F, F + .12, 0, 2.8, z - .05, z + .05);
  caja('blanco', F + .05, F + .2, 0, 2.7, 88.4, 90.4);
  lamina(canvasTex(256, 340, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 9;
    for (const col of ['rgba(40,66,120,.8)', 'rgba(25,26,30,.75)', 'rgba(40,66,120,.6)']) { g.strokeStyle = col; g.beginPath(); g.moveTo(30 + azar() * 40, h * .8); for (let i = 0; i < 6; i++) g.quadraticCurveTo(azar() * w, h * (.2 + azar() * .6), 25 + azar() * (w - 50), h * (.2 + azar() * .6)); g.stroke(); }
  }), 1.9, 2.5, F + .04, 1.35, 89.4, calco);
  const ladrillo = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8b8177'; g.fillRect(0, 0, w, h);
    for (let y = 0, f = 0; y < h; y += 16, f++) for (let x = -(f % 2) * 16; x < w; x += 32) { const v = azar() * 34 | 0; g.fillStyle = `rgb(${128 + v},${96 + v * .8 | 0},${76 + v * .7 | 0})`; g.fillRect(x + 1, y + 1, 30, 13); }
  });
  ladrillo.wrapS = ladrillo.wrapT = THREE.RepeatWrapping;
  for (const [z0, z1] of [[90.4, 92.2], [93.1, S1]]) {
    const t = ladrillo.clone(); t.repeat.set((z1 - z0) / 2, 1.3); t.needsUpdate = true;
    caja('hormigon', F + .05, F + .4, 0, 2.6, z0, z1); lamina(t, z1 - z0, 2.6, F + .04, 1.3, (z0 + z1) / 2);
  }
  caja('muroAzul', F + .1, F + .18, .05, 2.4, 92.2, 93.1); caja('muroAzul', F - .05, F + .45, 0, 2.8, S1 - .15, S1 + .2);
}

// ---------- Pared vieja de la platea (-18,8 a 22,4): bloques encalados ----------
const X0 = -61.84;            // fondo de la platea y de los palcos (oeste.js)
{
  const z0 = -18.8, z1 = 22.4, alto = 12.1, xf = X0 - .2;
  const bloques = canvasTex(1024, 512, (g, w, h) => {      // 8 x 4 m
    g.fillStyle = '#c4bfb2'; g.fillRect(0, 0, w, h);
    for (let y = 0, f = 0; y < h; y += 25.6, f++) for (let x = -(f % 2) * 25.6; x < w; x += 51.2) { const v = 222 + azar() * 24 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 11})`; g.fillRect(x + 1.5, y + 1.5, 48.5, 23); }
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${azar() < .6 ? '128,116,98' : '235,233,226'},${.05 + azar() * .16})`; g.beginPath(); g.ellipse(azar() * w, azar() * h, 10 + azar() * 60, 6 + azar() * 26, azar() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(82,74,62,${.05 + azar() * .1})`; g.fillRect(azar() * w, 0, 2 + azar() * 7, 60 + azar() * 380); }   // chorreaduras
  });
  bloques.wrapS = bloques.wrapT = THREE.RepeatWrapping; bloques.repeat.set((z1 - z0) / 8, alto / 4);
  caja('blanco', xf + .01, X0 + .02, 0, alto, z0, z1);
  lamina(bloques, z1 - z0, alto, xf, alto / 2, (z0 + z1) / 2);
  // resalto y caños a lo largo de la pared
  caja('blanco', xf - .1, xf, 7.6, 7.78, z0, z1);
  for (const [y, r] of [[7.35, .035], [8.6, .025]]) poner('cable', beam(V(xf - .08, y, z0 + .5), V(xf - .08, y - .15, z1 - 2), r));
  caja('blanco', xf - .06, X0 + .02, alto, alto + .12, z0, z1);
  // arriba, la franja azul entre pilares blancos, con un paño de chapas oxidadas
  caja('muroAzul', X0 - .08, X0 + .02, alto + .12, 14.15, -12.8, z1);
  const paso = 3.2;
  for (let z = -12.6, i = 0; z <= z1; z += paso, i++) {
    caja('blanco', xf - .12, X0 + .02, alto - 1.5, 14.2, z - .17, z + .17);
    if (i === 9) for (let k = 0; k < 3; k++) caja('oxido', X0 - .14, X0 - .06, alto + .5, 14, z + .25 + k * .92, z + 1.1 + k * .92);
    if (i % 4 === 1) caja('sombra', X0 - .1, X0 - .06, alto + .7, 13.9, z + .3, z + paso - .3);
  }
  // equipos de aire, con sus caños, y una ventanita
  for (const z of [.6, 5.4]) { caja('equipo', xf - .5, xf - .12, 12.4, 13.1, z, z + .95); poner('negro', new THREE.CylinderGeometry(.25, .25, .02, 20).rotateZ(Math.PI / 2).translate(xf - .505, 12.75, z + .36)); poner('cable', beam(V(xf - .1, 12.4, z + .85), V(xf - .1, 8.6, z + .85), .03)); }
  caja('sombra', xf - .02, xf + .02, 5.4, 6.3, -7.4, -5.6); caja('blanco', xf - .08, xf, 5.28, 5.4, -7.5, -5.5);
}

// ---------- Estructura nueva (22,8 a 53): costillas de hormigón y losas ----------
const COL = 22.8, VANO = 6.05, N = 5, FIN = COL + VANO * N, XB = -62.42;   // XB: fondo de los vanos
{
  for (let k = 0; k <= N; k++) {
    const z = COL + k * VANO;
    // costilla: la columna se abre hacia la calle para sostener la bandeja y termina en punta sobre el techo
    perfil('blanco', [[XB + .3, 0], [XB + .3, 16.3], [-64.75, 16.7], [-65.45, 16.3], [-65.45, 10.1], [-64.15, 6.9], [-64.15, 0]], z - .2, z + .2);
  }
  // fondo en sombra y viga baja
  caja('sombra', XB, X0 + .02, 0, 15, COL, FIN);
  caja('blanco', -64.05, -63.65, 5.9, 6.45, COL, FIN);
  caja('hormigon', -63.6, XB, 5.9, 6.1, COL, FIN);
  // bandeja: fondo inclinado, antepecho blanco con un retallo, y el techo
  perfil('hormigon', [[XB, 7.1], [-65, 9.95], [-65.05, 10.25], [XB, 10.25]], COL, FIN);
  caja('blanco', -65.2, -65, 9.9, 12.5, COL, FIN); caja('blanco', -65.27, -65.2, 9.9, 10.15, COL, FIN); caja('blanco', -65.25, -64.95, 12.5, 12.6, COL, FIN);
  caja('blanco', -65.35, X0, 14.85, 15.15, COL, FIN);
  // detrás del antepecho, puertas y ventanas de los palcos
  for (let k = 0; k < N; k++) {
    const z = COL + k * VANO;
    caja('vidrio', XB - .03, XB, 11.6, 13.9, z + .8, z + 3); caja('blanco', XB - .05, XB, 13.9, 14.85, z + .2, z + VANO - .2);
    caja('blanco', XB - .04, XB, 10.25, 13.4, z + 3.7, z + 4.7);
    if (k % 2) { caja('equipo', -65.6, -65.27, 11.2, 11.85, z + 4.4, z + 5.3); poner('cable', beam(V(-65.3, 11.2, z + 5.1), V(-65.3, 9.9, z + 5.1), .03)); }
  }
}
// Costado norte, azul, con la puerta blanca, el descanso y la escalera que baja en caracol
{
  const z = 22.6, y = 10.3;
  perfil('muroAzul', [[X0, 6.9], [-64.2, 6.9], [-65.5, 10.1], [-65.5, 17.6], [-60.4, 15.9], [-60.4, 15], [X0, 15]], z - .22, z);
  perfil('blanco', [[-65.85, 17.75], [-65.85, 17.9], [-60.2, 16.02], [-60.2, 15.87]], z - .4, z + .5);
  caja('blanco', -64.1, -63.1, y + .15, y + 2.2, z - .27, z - .2);
  caja('celeste', -65.3, -62.1, y, y + .14, z - 2, z - .2);
  const baranda = (a, b, n = 4) => {
    for (const h of [.5, 1]) poner('celeste', beam(V(a.x, a.y + h, a.z), V(b.x, b.y + h, b.z), .025));
    for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); poner('celeste', beam(p, V(p.x, p.y + 1, p.z), .022)); }
  };
  const za = z - 2, zb = 16.5, yb = 6.8, x0 = -64.2, x1 = -63.1;
  baranda(V(-65.3, y + .14, z - .25), V(-65.3, y + .14, za)); baranda(V(-65.3, y + .14, za), V(x0, y + .14, za), 2);
  for (const x of [-65.2, -62.2]) poner('celeste', beam(V(x, y, za + .2), V(-62.1, y - 1.7, za + .6), .05));   // ménsulas
  // tramo recto pegado a la pared
  const n = 14;
  for (let i = 0; i < n; i++) caja('celeste', x0, x1, y - (i + 1) * (y - yb) / n + .1, y - (i + 1) * (y - yb) / n + .14, za - (i + 1) * (za - zb) / n, za - i * (za - zb) / n);
  for (const x of [x0, x1]) { poner('celeste', beam(V(x, y, za), V(x, yb, zb), .07)); baranda(V(x, y + .1, za), V(x, yb + .1, zb), 5); }
  // caracol
  const c = V(-63.65, 0, 15.3), R = 1.1, m = 34, vueltas = 2.25 * Math.PI * 2;
  caja('celeste', -64.6, -62.7, yb, yb + .12, 15.4, 16.5);
  poner('celeste', new THREE.CylinderGeometry(.09, .09, yb + 1, 10).translate(c.x, (yb + 1) / 2, c.z));
  let ant = null;
  for (let i = 0; i <= m; i++) {
    const an = Math.PI / 2 + i / m * vueltas, h = yb * (1 - i / m), p = V(c.x + Math.cos(an) * R, h, c.z + Math.sin(an) * R);
    poner('celeste', new THREE.BoxGeometry(R, .04, .34).translate(R / 2, 0, 0).rotateY(-an).translate(c.x, h, c.z));
    poner('celeste', beam(p, V(p.x, h + .95, p.z), .018));
    if (ant) for (const k of [.05, .5, .95]) poner('celeste', beam(V(ant.x, ant.y + k, ant.z), V(p.x, p.y + k, p.z), .022));
    ant = p;
  }
}
// Punta sur: la cabinita blanca en voladizo y la escalera que baja por el costado de la tribuna
{
  caja('blanco', -65, -62.2, 11.2, 14.1, FIN + .2, FIN + 2); caja('hormigon', -65.2, -62, 14.1, 14.25, FIN + .1, FIN + 2.2);
  for (let y = 11.5; y < 14; y += .3) caja('hormigon', -65.02, -65, y, y + .03, FIN + .2, FIN + 2);
  caja('vidrio', -65.03, -65, 12.6, 13.4, FIN + .9, FIN + 1.6);
  perfil('hormigon', [[-62.2, 9.9], [-62.2, 11.2], [-65, 11.2]], FIN + .2, FIN + 2);
  const a = V(-62.4, 11.2, 0), b = V(-54.2, 0, 0), n = 38, za = FIN + .35, zb = FIN + 1.45;
  for (const z of [za, zb]) { poner('sombra', beam(V(a.x, a.y, z), V(b.x, b.y, z), .08)); for (const h of [.5, 1]) poner('sombra', beam(V(a.x, a.y + h, z), V(b.x, b.y + h, z), .025)); }
  for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n); caja('sombra', p.x - .14, p.x + .14, p.y, p.y + .04, za, zb); if (i % 5 === 0) for (const z of [za, zb]) poner('sombra', beam(V(p.x, p.y, z), V(p.x, p.y + 1, z), .022)); }
}

// ---------- Vereda y calle ----------
// Accesos de cemento que cruzan la vereda de tierra colorada, con su puentecito sobre la acequia
for (const [z, w] of [[-80.5, 4.2], [-25.8, 3.4], [4, 4], [39.9, 3], [57.8, 6]]) {
  caja('acceso', -89.9, F - .2, 0, .06, z - w / 2, z + w / 2);
  caja('acceso', -92, -89.8, .28, .36, z - w / 2, z + w / 2);
}
{
  const blanca = std(0xdcdad2, { roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), senda = [];
  for (let x = -111; x < -92.4; x += 1.15) senda.push(new THREE.PlaneGeometry(.6, 3.4).rotateX(-Math.PI / 2).translate(x, .045, 4));
  const sm = new THREE.Mesh(mergeGeometries(senda), blanca); sm.receiveShadow = true; scene.add(sm);
}
// Postes de madera con el tendido, y dos columnas de alumbrado verdes
{
  const zs = [-100, -66, -34.6, 0, 25.5, 62, 96], x = -86.4, h = 7.4;
  for (const z of zs) { poner('madera', new THREE.CylinderGeometry(.11, .15, h, 8).translate(x, h / 2, z)); caja('madera', x - .7, x + .7, h - .5, h - .38, z - .05, z + .05); }
  for (let i = 1; i < zs.length; i++) for (const dx of [-.55, 0, .55]) {
    const L = zs[i] - zs[i - 1], pt = k => V(x + dx, h - .36 - L * .03 * 4 * k * (1 - k), zs[i - 1] + L * k);
    for (let k = 0; k < 8; k++) poner('cable', beam(pt(k / 8), pt((k + 1) / 8), .02));
  }
  for (const z of [10, 51]) { poner('verde', new THREE.CylinderGeometry(.09, .15, 9, 10).translate(-88, 4.5, z)); poner('verde', beam(V(-88, 8.9, z), V(-90.6, 9.6, z), .06)); caja('verde', -91.3, -90.5, 9.5, 9.68, z - .17, z + .17); }
}
for (const [k, lista] of Object.entries(piezas)) {
  const m = new THREE.Mesh(mergeGeometries(lista.map(g => g.index ? g.toNonIndexed() : g)), mats[k]);
  m.castShadow = m.receiveShadow = true; scene.add(m);
}
// piso del zaguán y del portón norte
flat(4.4, 6.4, mats.acceso, -72.4, -26.3, .04);
flat(2.4, 4.2, mats.acceso, -73.2, -80.6, .04);

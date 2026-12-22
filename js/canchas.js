import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd, scene } from './nucleo.js';
import { M, canvasTex, std } from './materiales.js';
import { WALL, box, flat, grounds } from './entorno.js';
import { V, beam } from './tribunas.js';
import { smallGoal } from './playon.js';

// ---------- Canchitas de sintético detrás de la Popular Sur (donde estaba la pileta) ----------
// Medidas sobre la imagen satelital: un solo paño verde oscuro de 90 m, del fondo de la tribuna al alambrado de la
// callecita, que sigue de largo más allá de la punta este. Tiene cuatro canchas a lo ancho (arcos al norte y al sur)
// y, usando las mismas líneas, dos más grandes que toman dos cada una (arcos al este y al oeste). Sin alambrado entre ellas.
{
  const x0 = -30, x1 = 60, z0 = 74.1, z1 = 102.3, W = x1 - x0, D = z1 - z0, FH = 2.6;
  const lados = [[-29.5, -9.2], [-6.1, 13.8], [17.1, 36.9], [40, 59.5]], n0 = z0 + .8, n1 = z1 - 1, zm = (n0 + n1) / 2;
  const turf = canvasTex(4096, Math.round(4096 * D / W), (c, w, h) => {
    const s = w / W, X = x => (x - x0) * s, Z = z => (z - z0) * s;
    c.fillStyle = '#2c6446'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < W; x += 4) { c.fillStyle = x % 8 ? 'rgba(255,255,255,.018)' : 'rgba(0,0,0,.05)'; c.fillRect(x * s, 0, 4 * s, h); }   // rollos
    for (let i = 0; i < 30000; i++) { c.fillStyle = `rgba(${rnd() < .5 ? '14,44,28' : '150,190,150'},${rnd() * .09})`; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
    c.strokeStyle = 'rgba(238,242,236,.88)'; c.lineWidth = .1 * s;
    const linea = (...p) => { c.beginPath(); p.forEach(([x, z], i) => i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z))); c.stroke(); };
    for (const [a, b] of lados) {
      const m = (a + b) / 2;
      c.strokeRect(X(a), Z(n0), (b - a) * s, (n1 - n0) * s);
      linea([a, zm], [b, zm]); c.beginPath(); c.arc(X(m), Z(zm), 2.6 * s, 0, 7); c.stroke();
      for (const [z, d] of [[n0, 4.4], [n1, -4.4]]) linea([m - 3.6, z], [m - 3.6, z + d], [m + 3.6, z + d], [m + 3.6, z]);
    }
    // áreas de las dos grandes, sobre los costados
    for (const [x, d] of [[lados[0][0], 4.6], [lados[1][1], -4.6], [lados[2][0], 4.6], [lados[3][1], -4.6]]) linea([x, zm - 4.5], [x + d, zm - 4.5], [x + d, zm + 4.5], [x, zm + 4.5]);
  });
  grounds.push(flat(W, D, new THREE.MeshStandardMaterial({ map: turf, roughness: 1 }), (x0 + x1) / 2, (z0 + z1) / 2, .045));
  const white = std(0xf2f2f2, { roughness: .4 }), postMat = std(0x2e4a36, { roughness: .5, metalness: .4 });
  for (const [a, b] of lados) { smallGoal((a + b) / 2, n0 + .1, 'S', white); smallGoal((a + b) / 2, n1 - .1, 'N', white); }
  for (const [x, dir] of [[lados[0][0] + .1, 'E'], [lados[1][1], 'W'], [lados[2][0], 'E'], [lados[3][1] - .1, 'W']]) smallGoal(x, zm, dir, white, 5, 2.1);
  // alambrado bajo en las dos puntas (con su puerta) y donde el paño asoma de la tribuna; al sur está el del club (callecita.js)
  const mesh = canvasTex(64, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(40,80,50,.9)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke();
  });
  const posts = [];
  const fence = (xa, za, xb, zb) => {
    const len = Math.hypot(xb - xa, zb - za), t = mesh.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len / .12, FH / .12); t.needsUpdate = true;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(len, FH), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .25, side: THREE.DoubleSide, roughness: .8 }));
    p.rotation.y = -Math.atan2(zb - za, xb - xa); p.position.set((xa + xb) / 2, FH / 2, (za + zb) / 2); scene.add(p);
    const n = Math.max(1, Math.round(len / 3));
    for (let i = 0; i <= n; i++) posts.push(new THREE.BoxGeometry(.08, FH + .1, .08).translate(xa + (xb - xa) * i / n, (FH + .1) / 2, za + (zb - za) * i / n));
    posts.push(beam(V(xa, FH, za), V(xb, FH, zb), .035));
  };
  for (const x of [x0, x1]) { fence(x, z0, x, 76); fence(x, 78, x, z1); }
  fence(44.6, z0, x1, z0);
  // columnas de luz sobre el alambrado del sur, entre cancha y cancha
  for (const x of [x0 + .2, -7.65, 15.45, 38.45, x1 - .2]) {
    posts.push(new THREE.CylinderGeometry(.07, .1, 8, 8).translate(x, 4, z1 - .2), new THREE.BoxGeometry(1.8, .08, .08).translate(x, 7.9, z1 - .2));
    for (const s of [-.65, .65]) posts.push(new THREE.BoxGeometry(.6, .4, .18).rotateX(.5).translate(x + s, 8.05, z1 - .35));
  }
  const pm = new THREE.Mesh(mergeGeometries(posts.map(g => g.index ? g.toNonIndexed() : g)), postMat); pm.castShadow = true; scene.add(pm);
}
// ---------- Césped detrás de la Popular Norte ----------
// Todo el espacio entre el fondo de la Vila y el muro norte (desde la reja del playón hasta el muro
// este) es pasto; la cancha va encima
{
  const x0 = -44.2, x1 = WALL.xE - .2, z0 = -85.8, z1 = -70.5;
  const lawn = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#5a9446'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { const k = rnd(); c.fillStyle = `rgba(${k < .5 ? '35,75,25' : '140,175,85'},${rnd() * .12})`; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
    for (let i = 0; i < 18; i++) { c.fillStyle = `rgba(${rnd() < .5 ? '70,110,45' : '120,150,75'},${.15 + rnd() * .15})`; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 30, 6 + rnd() * 18, rnd() * 3, 0, 7); c.fill(); }
  }, [(x1 - x0) / 10, (z1 - z0) / 10]);
  grounds.push(flat(x1 - x0, z1 - z0, new THREE.MeshStandardMaterial({ map: lawn, roughness: 1 }), (x0 + x1) / 2, (z0 + z1) / 2, .03));
}

// ---------- Cancha de césped natural detrás de la Popular Norte ----------
// A lo ancho, entre el fondo de la Vila y el muro perimetral norte: pasto con franjas de corte,
// algo gastado frente a los arcos, líneas blancas y arcos con red; sin alambrado.
{
  const x0 = -23, x1 = 27, z0 = -85.2, z1 = -71.4, W = x1 - x0, D = z1 - z0;
  const grass = canvasTex(1024, Math.round(1024 * D / W), (c, w, h) => {
    const s = w / W;
    for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#4f8f3e' : '#5c9c48'; c.fillRect(i * w / 12, 0, w / 12 + 1, h); }
    for (let i = 0; i < 14000; i++) { const k = rnd(); c.fillStyle = `rgba(${k < .5 ? '30,70,20' : '150,180,90'},${rnd() * .08})`; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
    // pasto gastado frente a los arcos y en el medio
    for (const [x, rx] of [[1.5 * s, 4 * s], [w - 1.5 * s, 4 * s], [w / 2, 6 * s]]) {
      const gr = c.createRadialGradient(x, h / 2, 0, x, h / 2, rx);
      gr.addColorStop(0, 'rgba(150,125,85,.55)'); gr.addColorStop(1, 'rgba(150,125,85,0)');
      c.fillStyle = gr; c.fillRect(x - rx, 0, 2 * rx, h);
    }
    const m = 1 * s;
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = .12 * s;
    c.strokeRect(m, m, w - 2 * m, h - 2 * m);
    c.beginPath(); c.moveTo(w / 2, m); c.lineTo(w / 2, h - m); c.stroke();
    c.beginPath(); c.arc(w / 2, h / 2, 3 * s, 0, 7); c.stroke();
    for (const [e, d] of [[m, 1], [w - m, -1]]) c.strokeRect(Math.min(e, e + d * 5 * s), h / 2 - 4.5 * s, 5 * s, 9 * s);
  });
  grounds.push(flat(W, D, new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }), (x0 + x1) / 2, (z0 + z1) / 2, .045));
  const gm = std(0xf2f2f2, { roughness: .4 }), zc = (z0 + z1) / 2;
  smallGoal(x0 + 1, zc, 'E', gm); smallGoal(x1 - 1, zc, 'W', gm);
}

// ---------- Cancha de futsal azul entre la Platea Oeste y la Popular Sur ----------
// Piso sintético azul con la franja exterior más oscura, líneas blancas y arcos con red; sin alambrado.
{
  // A lo largo de norte a sur: un arco mira a la Platea Oeste y el otro al alambrado del sur
  const cx = -56, cz = 82.4, W = 32, L = 18, PW = 28, PL = 15;
  const court = canvasTex(768, Math.round(768 * L / W), (c, w, h) => {
    const s = w / W, X = (w - PW * s) / 2, Y = (h - PL * s) / 2;
    c.fillStyle = '#1d3f86'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#2f62c4'; c.fillRect(X, Y, PW * s, PL * s);
    for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '0,0,30'},${rnd() * .05})`; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
    c.strokeStyle = '#f4f4f4'; c.lineWidth = .08 * s;
    c.strokeRect(X, Y, PW * s, PL * s);
    c.beginPath(); c.moveTo(w / 2, Y); c.lineTo(w / 2, Y + PL * s); c.stroke();
    c.beginPath(); c.arc(w / 2, h / 2, 3 * s, 0, 7); c.stroke();
    c.fillStyle = '#f4f4f4';
    for (const [e, d] of [[X, 1], [X + PW * s, -1]]) {
      // área: dos cuartos de círculo de 6 m unidos por una recta frente al arco
      const a0 = d > 0 ? 0 : Math.PI;
      c.beginPath(); c.arc(e, h / 2 - 1.5 * s, 6 * s, Math.min(a0, -Math.PI / 2 + (d > 0 ? 0 : 2 * Math.PI)), Math.max(a0, -Math.PI / 2 + (d > 0 ? 0 : 2 * Math.PI))); c.stroke();
      c.beginPath(); c.arc(e, h / 2 + 1.5 * s, 6 * s, Math.min(a0, Math.PI / 2), Math.max(a0, Math.PI / 2)); c.stroke();
      c.beginPath(); c.moveTo(e + d * 6 * s, h / 2 - 1.5 * s); c.lineTo(e + d * 6 * s, h / 2 + 1.5 * s); c.stroke();
      c.beginPath(); c.arc(e + d * 6 * s, h / 2, .12 * s, 0, 7); c.fill();
      c.beginPath(); c.arc(e + d * 10 * s, h / 2, .12 * s, 0, 7); c.fill();
    }
  });
  grounds.push(flat(W, L, new THREE.MeshStandardMaterial({ map: court, roughness: .85 }), cx, cz, .045, Math.PI / 2));
  const gm = std(0xf2f2f2, { roughness: .4 });
  smallGoal(cx, cz - PW / 2, 'S', gm); smallGoal(cx, cz + PW / 2, 'N', gm);
}

// ---------- Lago del Parque (al oeste, del otro lado de la avenida) ----------
{
  const lx0 = -392, lx1 = -272, lz0 = -150, lz1 = 900;
  flat(lx1 - lx0 + 14, lz1 - lz0 + 14, std(0xc9c2b1), (lx0 + lx1) / 2, (lz0 + lz1) / 2, .035);            // costanera
  flat(lx1 - lx0, lz1 - lz0, new THREE.MeshStandardMaterial({ color: 0x5f7a66, roughness: .12, metalness: .35 }), (lx0 + lx1) / 2, (lz0 + lz1) / 2, .06);
  // club de regatas con techos verdes sobre la orilla este
  const green = std(0x3e7a55, { roughness: .6 });
  for (const [z, w] of [[40, 34], [92, 22]]) {
    box(14, 6, w, M.white, lx1 + 16, 3, z);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(.01, 10.5, 4, 4, 1).rotateY(Math.PI / 4).scale(1, 1, w / 14.8), green);
    r.position.set(lx1 + 16, 8, z); r.castShadow = true; scene.add(r);
  }
}

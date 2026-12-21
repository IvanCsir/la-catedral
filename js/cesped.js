import * as THREE from 'three';
import { scene } from './nucleo.js';
import { canvasTex } from './materiales.js';

// ---------- Césped ----------
// Sobre la textura de la cancha: desgaste donde más se pisa, un grano de pasto que se repite cada pocos
// metros (para que de cerca no se vea borroso) y briznas en 3D que acompañan a la cámara cuando está abajo.
// Azar propio: no mueve la secuencia de rnd() con la que se arma el resto del entorno.
let semilla = 1925;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const tactil = matchMedia('(pointer: coarse)').matches;
const ANCHO_TEX = tactil ? 1024 : 2048;

// Manchas de tono distinto y tierra asomando en los arcos, los puntos penales, el medio y junto a las bandas.
// Se pinta antes que las líneas, sobre el lienzo de la cancha (x, z en metros del mundo → px).
function desgastar(g, X, Z, s) {
  const mancha = (x, z, rx, rz, color, alfa) => {
    g.save(); g.translate(X(x), Z(z)); g.scale(rx * s, rz * s);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${color},${alfa})`); gr.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
  };
  for (let i = 0; i < 520; i++) mancha(-39 + azar() * 77, -53 + azar() * 106, 1 + azar() * 3.5, 1 + azar() * 3.5, ['25,70,20', '130,165,60', '60,120,45'][i % 3], .1 + azar() * .12);
  const tierra = (x, z, rx, rz, n, alfa) => {
    mancha(x, z, rx, rz, '150,135,75', alfa);
    for (let i = 0; i < n; i++) mancha(x + (azar() - .5) * rx * 1.6, z + (azar() - .5) * rz * 1.6, .12 + azar() * .4, .12 + azar() * .4, '140,112,70', .15 + azar() * .3);
  };
  for (const sg of [-1, 1]) {
    tierra(0, sg * 48.8, 4.8, 2.4, 90, .55);   // boca del arco
    tierra(0, sg * 39, 1.3, 1.3, 12, .3);      // punto penal
  }
  tierra(0, 0, 4, 4, 25, .2);
  for (const x of [-36.2, 36.2]) for (const sg of [-1, 1]) tierra(x, sg * 24, .9, 22, 30, .18);   // jueces de línea
}

// grano del pasto: trazos claros y oscuros alrededor del gris medio (que no cambia el color)
const grano = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, w, h);
  g.lineCap = 'round';
  for (let i = 0; i < 9000; i++) {
    const v = 55 + azar() * 150 | 0, x = azar() * w, y = azar() * h, a = -Math.PI / 2 + (azar() - .5) * 2.4, l = 5 + azar() * 12;
    g.strokeStyle = `rgba(${v},${v},${v},.85)`; g.lineWidth = 1 + azar() * 1.6;
    // se repite en los bordes para que no se note la junta
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      if (x + dx < -20 || x + dx > w + 20 || y + dy < -20 || y + dy > h + 20) continue;
      g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke();
    }
  }
}, [1, 1]);
grano.colorSpace = THREE.NoColorSpace;

// material: el de la cancha; ancho y largo en metros
function granular(material, ancho, largo) {
  material.onBeforeCompile = sh => {
    sh.uniforms.uGrano = { value: grano };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uGrano;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 gp = vMapUv * vec2(${ancho.toFixed(1)}, ${largo.toFixed(1)});   // en metros
        float fino = texture2D(uGrano, gp / 2.6).r * 2.0, grueso = texture2D(uGrano, gp.yx / 17.0 + .37).r * 2.0;
        diffuseColor.rgb *= mix(1.0, fino, .55) * mix(1.0, grueso, .3);`);
  };
}

// Briznas: matas repartidas en un cuadrado que se repite alrededor de la cámara; toman el color de la cancha
// que tienen debajo (también las líneas blancas). area: { x0, x1, z0, z1, huecos: [[x1, z0, z1]] }
function briznas(tex, area) {
  const LADO = tactil ? 16 : 24, MATAS = tactil ? 6000 : 18000, pos = [], nor = [], uv = [], idx = [];
  for (let b = 0; b < 4; b++) {
    const a = azar() * Math.PI * 2, c = Math.cos(a) * .008, s = Math.sin(a) * .008, x = (azar() - .5) * .14, z = (azar() - .5) * .14, k = pos.length / 3;
    pos.push(x - c, 0, z - s, x + c, 0, z + s, x + (azar() - .5) * .05, .045 + azar() * .04, z + (azar() - .5) * .05);
    for (let i = 0; i < 3; i++) { nor.push(0, 1, 0); uv.push(0, 0); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 1);
  }
  const g = new THREE.InstancedBufferGeometry(), lugar = new Float32Array(MATAS * 3);
  for (let i = 0; i < MATAS; i++) lugar.set([azar() * LADO, azar() * LADO, azar()], i * 3);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('lugar', new THREE.InstancedBufferAttribute(lugar, 3));
  g.setIndex(idx); g.instanceCount = MATAS;
  const n = v => v.toFixed(2), { x0, x1, z0, z1 } = area;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .9 });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 lugar;\nvarying float vAlto;')
      .replace('#include <begin_vertex>', `
        vec2 q = lugar.xy + ${n(LADO)} * floor((cameraPosition.xz - lugar.xy) / ${n(LADO)} + .5);
        float ver = step(${n(x0)}, q.x) * step(q.x, ${n(x1)}) * step(${n(z0)}, q.y) * step(q.y, ${n(z1)});
        ${area.huecos.map(([hx, a, b]) => `if (q.x < ${n(hx)} && q.y > ${n(a)} && q.y < ${n(b)}) ver = 0.0;`).join('\n')}
        ver *= 1.0 - smoothstep(${n(LADO * .3)}, ${n(LADO * .49)}, distance(q, cameraPosition.xz));   // se desvanecen a lo lejos
        float alto = ver * (.7 + .6 * lugar.z);
        vec3 transformed = vec3(position.x * step(.001, ver) + q.x, .03 + position.y * alto, position.z * step(.001, ver) + q.y);
        vAlto = position.y / .085;
        vMapUv = vec2((transformed.x - (${n(x0)})) / ${n(x1 - x0)}, (${n(z1)} - transformed.z) / ${n(z1 - z0)});`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vAlto;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= .72 + .75 * vAlto;');
  };
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false; m.receiveShadow = true; m.raycast = () => {};
  m.onBeforeRender = (r, s, camara) => { g.instanceCount = camara.position.y < 12 ? MATAS : 0; };
  scene.add(m);
}

export { ANCHO_TEX, briznas, desgastar, granular };

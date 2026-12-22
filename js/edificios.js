import * as THREE from 'three';
import { scene } from './nucleo.js';
import { canvasTex } from './materiales.js';

// ---------- Edificios de la ciudad ----------
// Fachadas a escala (un paño cada ~3 m, un piso cada ~3 m), planta baja con locales y puertas, balcones,
// techos con baranda, tanques de agua y equipos, algunas casas con tejas y ventanas prendidas de noche.
// Todo se junta en una malla por estilo, así son pocas llamadas de dibujo aunque haya cientos de edificios.
// Azar propio: no mueve la secuencia de rnd() con la que se arma el resto del entorno.
let semilla = 1913;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const elegir = a => a[Math.floor(azar() * a.length)];

const N = 4, CELDA = 64;   // cada textura es una grilla de 4 paños × 4 pisos

// Devuelve el mapa de día y el de las luces (las mismas ventanas, algunas prendidas)
function fachada(pared, ventana) {
  const luces = [];
  const mapa = canvasTex(N * CELDA, N * CELDA, (g, w, h) => {
    g.fillStyle = pared; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${azar() * .06})`; g.fillRect(azar() * w, azar() * h, 2, 2); }
    for (let f = 0; f < N; f++) for (let c = 0; c < N; c++) ventana(g, c * CELDA, f * CELDA, luces);
  }, [1, 1]);
  const brillo = canvasTex(N * CELDA, N * CELDA, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (const [x, y, a, b] of luces) if (azar() < .22) { g.fillStyle = elegir(['#ffd28a', '#ffe6bd', '#ffc46e', '#cfe0ff']); g.fillRect(x, y, a, b); }
  }, [1, 1]);
  return { mapa, brillo };
}
function vidrio(g, x, y, w, h) {
  const gr = g.createLinearGradient(x, y, x + w * .4, y + h);
  const claro = azar() * 30;
  gr.addColorStop(0, `rgb(${118 + claro},${142 + claro},${166 + claro})`); gr.addColorStop(1, '#2e3d51');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}
// sombra bajo la losa de cada piso
const losa = (g, x, y) => { g.fillStyle = '#f4f1ea'; g.fillRect(x, y + CELDA - 5, CELDA, 3); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, y + CELDA - 2, CELDA, 2); };

const estilos = [
  // departamentos: ventana con marco, alféizar y persiana a distintas alturas
  fachada('#eceae4', (g, x, y, luces) => {
    losa(g, x, y);
    g.fillStyle = '#fbfaf7'; g.fillRect(x + 13, y + 11, 38, 38);
    vidrio(g, x + 16, y + 14, 32, 32); luces.push([x + 16, y + 14, 32, 32]);
    g.fillStyle = '#c9c4b8'; g.fillRect(x + 16, y + 14, 32, elegir([0, 0, 7, 13, 22]));
    g.fillStyle = '#fbfaf7'; g.fillRect(x + 31, y + 14, 2, 32);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 11, y + 49, 42, 3);
  }),
  // con balcón: puerta ventana ancha
  fachada('#e8e4dc', (g, x, y, luces) => {
    losa(g, x, y);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 6, y + 6, 52, 8);
    vidrio(g, x + 8, y + 12, 48, 47); luces.push([x + 8, y + 12, 48, 47]);
    g.fillStyle = '#d5d2ca'; for (const dx of [8, 31, 54]) g.fillRect(x + dx, y + 12, 2, 47);
  }),
  // oficinas: banda corrida de vidrio con parantes
  fachada('#dfe1e3', (g, x, y, luces) => {
    vidrio(g, x, y + 8, CELDA, 40); luces.push([x + 2, y + 9, CELDA - 4, 38]);
    g.fillStyle = '#39424e'; for (let dx = 0; dx < CELDA; dx += 16) g.fillRect(x + dx, y + 8, 2, 40);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + 48, CELDA, 3);
  }),
  // ladrillo a la vista con postigos
  fachada('#e6ded6', (g, x, y, luces) => {
    g.fillStyle = 'rgba(90,40,20,.2)';
    for (let j = 0; j < CELDA; j += 4) { g.fillRect(x, y + j, CELDA, 1); for (let i = (j % 8) / 2; i < CELDA; i += 8) g.fillRect(x + i, y + j, 1, 4); }
    g.fillStyle = '#f3efe6'; g.fillRect(x + 20, y + 15, 24, 34);
    vidrio(g, x + 22, y + 17, 20, 30); luces.push([x + 22, y + 17, 20, 30]);
    g.fillStyle = '#6d5443'; g.fillRect(x + 13, y + 15, 7, 34); g.fillRect(x + 44, y + 15, 7, 34);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 18, y + 49, 28, 3);
  }),
];
// planta baja: vidrieras con toldo, puertas y portones de garaje
const bajos = (() => {
  const luces = [];
  const mapa = canvasTex(N * CELDA, CELDA, (g, w, h) => {
    g.fillStyle = '#d9d5cc'; g.fillRect(0, 0, w, h);
    for (let c = 0; c < N; c++) {
      const x = c * CELDA;
      if (c === 1) { g.fillStyle = '#5a4434'; g.fillRect(x + 20, 16, 24, 48); vidrio(g, x + 24, 20, 16, 16); }
      else if (c === 3) { g.fillStyle = '#8b9096'; g.fillRect(x + 6, 18, 52, 46); g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 22; y < 64; y += 6) g.fillRect(x + 6, y, 52, 1); }
      else {
        vidrio(g, x + 5, 20, 54, 38); luces.push([x + 5, 20, 54, 38]);
        g.fillStyle = '#3b3f45'; g.fillRect(x + 31, 20, 2, 38);
        g.fillStyle = c ? '#2f6b4f' : '#a5392f'; g.fillRect(x + 3, 11, 58, 9);
      }
    }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, w, 4);
  }, [1, 1]);
  const brillo = canvasTex(N * CELDA, CELDA, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffe2b0'; for (const r of luces) g.fillRect(...r);
  }, [1, 1]);
  return { mapa, brillo };
})();

// Junta caras sueltas en una sola geometría
function tanda() {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  return {
    cara(pts, n, c, t = [0, 0, 0, 0]) {
      const k = pos.length / 3, [u0, v0, u1, v1] = t, uvs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      pts.forEach((p, i) => { pos.push(...p); nor.push(...n); col.push(c.r, c.g, c.b); uv.push(...uvs[i]); });
      for (let i = 1; i < pts.length - 1; i++) idx.push(k, k + i, k + i + 1);
    },
    // caja apoyada en y0 (sin la cara de abajo, salvo que se pida)
    caja(x, y0, z, w, h, d, c, abajo = false) {
      const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, y1 = y0 + h;
      this.cara([[a, y0, f], [b, y0, f], [b, y1, f], [a, y1, f]], [0, 0, 1], c);
      this.cara([[b, y0, e], [a, y0, e], [a, y1, e], [b, y1, e]], [0, 0, -1], c);
      this.cara([[b, y0, f], [b, y0, e], [b, y1, e], [b, y1, f]], [1, 0, 0], c);
      this.cara([[a, y0, e], [a, y0, f], [a, y1, f], [a, y1, e]], [-1, 0, 0], c);
      this.cara([[a, y1, f], [b, y1, f], [b, y1, e], [a, y1, e]], [0, 1, 0], c);
      if (abajo) this.cara([[a, y0, e], [b, y0, e], [b, y0, f], [a, y0, f]], [0, -1, 0], c);
    },
    malla(mat, sombra) {
      const g = new THREE.BufferGeometry();
      for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = sombra; scene.add(m); return m;
    },
  };
}

const iluminados = [];
const matFachada = ({ mapa, brillo }, rough, metal) => {
  const m = new THREE.MeshStandardMaterial({ map: mapa, emissive: 0xffffff, emissiveMap: brillo, emissiveIntensity: 0, roughness: rough, metalness: metal, vertexColors: true });
  iluminados.push(m); return m;
};
const matEstilo = estilos.map((e, i) => matFachada(e, i === 2 ? .35 : .85, i === 2 ? .3 : 0));
const matBajo = matFachada(bajos, .7, .05);
const matLiso = new THREE.MeshStandardMaterial({ roughness: .9, vertexColors: true });
const setCityLights = k => iluminados.forEach(m => m.emissiveIntensity = .9 * k);

const color = hex => new THREE.Color(hex);
const BLANCO = color(0xffffff), HORMIGON = color(0xb8b4ab), OSCURO = color(0x4a4e55), EQUIPO = color(0xc7cacd);
const TECHOS = [0x8d8a84, 0x9c968b, 0x77756f, 0xa3563d, 0xb4aea2].map(color);
const TEJAS = [0xa9502f, 0x8f4330, 0xb8663c].map(color);
const TONOS = { ladrillo: [0xc4805c, 0xb06a4c, 0xcf9672].map(color), oficina: [0xdfe6ee, 0xc3d0da, 0xf0ece4].map(color) };
// las cuatro caras: [normal, hacia la derecha mirándola de frente]
const LADOS = [[[0, 0, 1], [1, 0, 0]], [[1, 0, 0], [0, 0, -1]], [[0, 0, -1], [-1, 0, 0]], [[-1, 0, 0], [0, 0, 1]]];

// lista: { x, z, w, h, d, tono, estilo? } (con estilo, el tono se respeta; si no, lo elige según el estilo)
function buildBuildings(lista, sombra = false) {
  const porEstilo = estilos.map(tanda), pb = tanda(), liso = tanda();
  for (const { x, z, w, h, d, tono, estilo } of lista) {
    const e = estilo ?? (h > 16 ? elegir([0, 1, 1, 2]) : elegir([0, 0, 1, 2, 3, 3]));
    const c = estilo !== undefined ? color(tono) : e === 3 ? elegir(TONOS.ladrillo) : e === 2 ? elegir(TONOS.oficina) : color(tono);
    const hb = Math.min(3.4, h * .55), pisos = Math.max(1, Math.round((h - hb) / 3)), hp = (h - hb) / pisos;
    const du = Math.floor(azar() * N), dv = Math.floor(azar() * N);   // para que no prendan todas las mismas
    LADOS.forEach(([n, r], i) => {
      const ancho = i % 2 ? d : w, fondo = i % 2 ? w : d, panos = Math.max(1, Math.round(ancho / 3.1));
      // punto de la cara: a lo ancho (s), a la altura y, separado de la pared (o)
      const p = (s, y, o = 0) => [x + r[0] * s + n[0] * (fondo / 2 + o), y, z + r[2] * s + n[2] * (fondo / 2 + o)];
      pb.cara([p(-ancho / 2, 0), p(ancho / 2, 0), p(ancho / 2, hb), p(-ancho / 2, hb)], n, BLANCO, [du / N, 0, (du + panos) / N, 1]);
      porEstilo[e].cara([p(-ancho / 2, hb), p(ancho / 2, hb), p(ancho / 2, h), p(-ancho / 2, h)], n, c, [du / N, dv / N, (du + panos) / N, (dv + pisos) / N]);
      if (e === 1 && i % 2 === 1) for (let f = 0; f < pisos; f++) {
        const y = hb + f * hp, largo = ancho - 1.2, cx = x + n[0] * (fondo / 2 + .55), cz = z + n[2] * (fondo / 2 + .55);
        const fx = o => x + n[0] * (fondo / 2 + o), fz = o => z + n[2] * (fondo / 2 + o);
        liso.caja(cx, y - .08, cz, n[0] ? 1.1 : largo, .16, n[0] ? largo : 1.1, BLANCO, true);                 // losa
        liso.caja(fx(1.05), y + .95, fz(1.05), n[0] ? .06 : largo, .07, n[0] ? largo : .06, OSCURO, true);      // pasamanos
        liso.caja(fx(1.05), y + .08, fz(1.05), n[0] ? .04 : largo, .55, n[0] ? largo : .04, c);                // antepecho
      }
    });
    // techo: tejas a dos aguas en algunas casas bajas; el resto, losa con baranda, tanque y equipos
    if (h < 9 && azar() < .4) {
      const teja = elegir(TEJAS), a = x - w / 2 - .25, b = x + w / 2 + .25, f = z + d / 2 + .25, g = z - d / 2 - .25, y = h + Math.min(2.6, d * .18);
      const inc = (y - h) / (d / 2 + .25), k = 1 / Math.hypot(1, inc);
      liso.cara([[a, h, f], [b, h, f], [b, y, z], [a, y, z]], [0, k, inc * k], teja);
      liso.cara([[b, h, g], [a, h, g], [a, y, z], [b, y, z]], [0, k, -inc * k], teja);
      liso.cara([[b, h, f], [b, h, g], [b, y, z]], [1, 0, 0], c);
      liso.cara([[a, h, g], [a, h, f], [a, y, z]], [-1, 0, 0], c);
      continue;
    }
    liso.cara([[x - w / 2, h, z + d / 2], [x + w / 2, h, z + d / 2], [x + w / 2, h, z - d / 2], [x - w / 2, h, z - d / 2]], [0, 1, 0], elegir(TECHOS));
    const t = .25, al = h > 16 ? 1 : .6;
    for (const s of [-1, 1]) {
      liso.caja(x, h, z + s * (d - t) / 2, w, al, t, c);
      liso.caja(x + s * (w - t) / 2, h, z, t, al, d - 2 * t, c);
    }
    const en = (m = 2) => [x + (azar() - .5) * Math.max(0, w - 2 * m), z + (azar() - .5) * Math.max(0, d - 2 * m)];
    // caja de escalera o sala de máquinas
    const [mx, mz] = [x - w * .18, z - d * .18], mh = h > 16 ? 3 : 2.2;
    if (w > 6 && d > 6) liso.caja(mx, h, mz, Math.min(5, w * .35), mh, Math.min(4, d * .35), HORMIGON);
    // tanque de agua sobre patas
    if (azar() < .6) {
      const tx = x + w * .22, tz = z + d * .2;
      for (const i of [-.5, .5]) for (const j of [-.5, .5]) liso.caja(tx + i, h, tz + j, .12, 1.1, .12, OSCURO);
      liso.caja(tx, h + 1.1, tz, 1.5, 1.3, 1.5, elegir([EQUIPO, HORMIGON, OSCURO]), true);
    }
    for (let i = Math.floor(azar() * 4); i > 0; i--) { const [ex, ez] = en(); liso.caja(ex, h, ez, 1.1, .7, .8, EQUIPO); }
    if (h > 16 && azar() < .5) liso.caja(mx, h + mh, mz, .12, 4 + azar() * 4, .12, OSCURO);   // antena
  }
  porEstilo.forEach((t, i) => t.malla(matEstilo[i], sombra));
  pb.malla(matBajo, sombra);
  liso.malla(matLiso, sombra);
}

export { buildBuildings, setCityLights };

import * as THREE from 'three';
import { renderer } from './nucleo.js';

// ---------- Texturas del estadio ----------
// Los materiales del estadio son colores lisos y la geometría no trae coordenadas de textura, así que el
// desgaste se calcula en el shader según la posición en el mundo (en metros): manchas, grano, chorreaduras de
// lluvia, pintura saltada, óxido, tierra en los rincones de las gradas. No cambia medidas ni colores de base.
// Azar propio: no mueve la secuencia de rnd() con la que se arma el resto de la escena.
let semilla = 4711;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const N = 512;

// Ruido de valores que se repite sin junta: suma de octavas a partir de `f0` celdas por lado
function ruido(f0, octavas, caida = .5) {
  const out = new Float32Array(N * N);
  for (let o = 0, f = f0, amp = 1; o < octavas; o++, f *= 2, amp *= caida) {
    const g = Float32Array.from({ length: f * f }, azar), eje = [];
    for (let i = 0; i < N; i++) { const p = i * f / N, a = Math.floor(p), t = p - a; eje.push([a, (a + 1) % f, t * t * (3 - 2 * t)]); }
    for (let y = 0; y < N; y++) {
      const [y0, y1, ty] = eje[y];
      for (let x = 0; x < N; x++) {
        const [x0, x1, tx] = eje[x], a = g[y0 * f + x0], b = g[y0 * f + x1], c = g[y1 * f + x0], d = g[y1 * f + x1];
        out[y * N + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
      }
    }
  }
  return out;
}
// Lleva los valores a un reparto parejo entre 0 y 1: así un umbral de .95 cubre justo el 5 % de la superficie
function parejo(a) {
  let lo = Infinity, hi = -Infinity;
  for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const B = 4096, h = new Float32Array(B + 1), k = (B - 1) / (hi - lo);
  for (const v of a) h[Math.floor((v - lo) * k) + 1]++;
  for (let i = 1; i <= B; i++) h[i] += h[i - 1];
  return a.map(v => h[Math.floor((v - lo) * k) + 1] / a.length);
}
function textura(canales) {
  const d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = Math.max(0, Math.min(255, canales[c][i] * 255));
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// R manchas · G grano fino · B grietas finas · A cascaritas de pintura
const poros = ruido(128, 2, .7), nubes = ruido(4, 6), cascara = parejo(ruido(10, 5, .62));
const grano = parejo(poros);
const nubesP = parejo(nubes);
// Grietas: recorridos quebrados que avanzan, se afinan y a veces se abren en dos
const grietas = (() => {
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.strokeStyle = '#fff'; g.lineCap = 'round';
  const rama = (x, y, a, n, w) => {
    for (let i = 0; i < n; i++) {
      const b = a + (azar() - .5) * 1.5, l = 3 + azar() * 7, x1 = x + Math.cos(b) * l, y1 = y + Math.sin(b) * l;
      g.lineWidth = w * (1 - i / n) + .35;
      for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x1 + dx, y1 + dy); g.stroke(); }
      if (azar() < .05) rama(x1, y1, a + (azar() < .5 ? -.9 : .9), n * .4 | 0, w * .6);
      x = x1; y = y1; a += (azar() - .5) * .3;
    }
  };
  for (let i = 0; i < 6; i++) rama(azar() * N, azar() * N, azar() * 6.28, 18 + azar() * 26 | 0, 1.1);
  const d = g.getImageData(0, 0, N, N).data;
  return Float32Array.from({ length: N * N }, (_, i) => d[i * 4] / 255);
})();
const uRuido = { value: textura([nubesP, grano, grietas, cascara]) };
// Relieve: pendientes del grano fino (RG) y de las ondulaciones del revoque (BA)
const pendiente = (h, k, dx, dy) => h.map((v, i) => {
  const x = i % N, y = (i - x) / N, j = ((y + dy) % N) * N + (x + dx) % N;
  return .5 - (h[j] - v) * k;
});
const fino = ruido(64, 3, .6), revoque = ruido(16, 3, .5);
const uRelieve = { value: textura([pendiente(fino, 1.1, 1, 0), pendiente(fino, 1.1, 0, 1), pendiente(revoque, 4, 1, 0), pendiente(revoque, 4, 0, 1)]) };

const COMUN = `
varying vec3 vPm; varying vec3 vNm;
uniform sampler2D uRuido, uRelieve;
uniform float uFuerza; uniform vec3 uBajo, uPolvo;
#ifdef GRADAS
uniform vec4 uGA; uniform vec3 uGB;
#endif`;

// `c` es el color ya pintado (color, dibujo o tono por instancia); deja en rugX/metX/relX lo que cambia después
const COLOR = `
  vec3 c = diffuseColor.rgb, an = abs(normalize(vNm)), ejeT, ejeB; vec2 q;
  float rugX = 0.0, metX = 1.0, relX = 1.0;
  bool piso = an.y > .6;
  if (piso) { q = vPm.xz; ejeT = vec3(1., 0., 0.); ejeB = vec3(0., 0., 1.); }
  else if (an.x > an.z) { q = vPm.zy; ejeT = vec3(0., 0., 1.); ejeB = vec3(0., 1., 0.); }
  else { q = vPm.xy; ejeT = vec3(1., 0., 0.); ejeB = vec3(0., 1., 0.); }
  float n0 = texture2D(uRuido, q / 19.0).r, n1 = texture2D(uRuido, q.yx / 4.3 + .37).r;
  float fi = texture2D(uRuido, q / .9).g, casc = texture2D(uRuido, q / 2.3 + .11).a;
#if defined(METAL)
  // caño y chapa pintados: polvo, brillo desparejo y puntos de óxido
  c *= 1.0 + uFuerza * ((n1 - .5) * .3 + (fi - .5) * .14);
  c = mix(c, uPolvo, uFuerza * .16 * (piso ? n1 : n1 * .4));
  float ox = smoothstep(1.0 - .07 * uFuerza, 1.0 - .03 * uFuerza, casc * .85 + n1 * .15);
  c = mix(c, mix(vec3(.16, .055, .02), vec3(.3, .12, .045), fi), ox * .85);
  rugX = (n1 - .4) * .3 * uFuerza + ox * .4; metX = 1.0 - ox * .8; relX = .25 + ox;
#elif defined(PLASTICO)
  c *= 1.0 + uFuerza * ((n1 - .5) * .22 + (casc - .5) * .14);
  c = mix(c, uPolvo, uFuerza * (piso ? .05 + .14 * n1 : .05 * n1));
  rugX = .06 + (n1 - .5) * .08 * uFuerza; relX = .1;
#elif defined(VIDRIO)
  // marcas de agua y tierra en los paños
  float ag = texture2D(uRuido, vec2(q.x / .8, q.y / 7.0)).r;
  float su = uFuerza * (smoothstep(.5, 1.0, ag) * .5 + smoothstep(.55, 1.0, n1) * .5);
  c = mix(c, uPolvo * 1.3, su * .3); diffuseColor.a = min(1.0, diffuseColor.a + su * .05);
  rugX = su * .22; relX = 0.0;
#elif defined(CHAPA)
  // chapa acanalada: ondas de 18 cm a lo largo del techo, que de lejos se funden para que no titilen
  float per = vPm.z / .18, nitido = 1.0 - smoothstep(.2, .6, fwidth(per)), onda = sin(per * 6.2832);
  float hoja = texture2D(uRuido, vec2(floor(vPm.z / 1.08) * .173, .4)).r;
  float corre = texture2D(uRuido, vec2(vPm.z / 1.6, vPm.x / 17.0)).r;
  c *= (1.0 + .3 * onda * nitido) * (.82 + .36 * hoja) * (1.0 + uFuerza * (n1 - .5) * .4);
  float oxc = smoothstep(.62, 1.0, corre * .7 + casc * .3) * uFuerza;
  c = mix(c, mix(vec3(.13, .05, .022), vec3(.27, .115, .05), fi), oxc * .7);
  c = mix(c, uPolvo * .8, .14 * n0 * uFuerza);
  rugX = oxc * .25; metX = 1.0 - oxc * .7; relX = .5;
  vec3 ondaN = vec3(0., 0., -cos(per * 6.2832) * .55 * nitido);
#else
  float borde = 0.0, rincon = 0.0;
  #ifdef GRADAS
  // en qué parte del escalón cae: el canto se gasta con las pisadas y en el rincón se junta la tierra
  {
    float v = dot(uGA.xy, vPm.xz) + uGA.z, y = vPm.y - uGB.x;
    if (piso) {
      float r = floor((v + .012) / uGA.w), f = v - r * uGA.w;
      if (r >= 0.0 && r < uGB.z && abs(y - (r + 1.0) * uGB.y) < .06) {
        borde = 1.0 - smoothstep(.015, .09, f); rincon = smoothstep(uGA.w - .26, uGA.w, f);
      }
    } else {
      float r = floor(y / uGB.y), f = y - r * uGB.y;
      if (r >= 0.0 && r < uGB.z && abs(v - r * uGA.w) < .05) {
        borde = smoothstep(uGB.y - .05, uGB.y, f); rincon = 1.0 - smoothstep(0.0, .14, f);
      }
    }
  }
  #endif
  // las paredes, más parejas que el piso; y lo pintado de blanco se mancha menos que lo azul
  float claro = smoothstep(.2, .7, dot(c, vec3(.33))), k = uFuerza * (piso ? 1.0 : .6) * (1.0 - .45 * claro);
  c *= 1.0 + k * ((n0 - .5) * .34 + (n1 - .5) * .26) + uFuerza * (1.0 - .4 * claro) * (fi - .5) * .22;
  if (piso) {
    c = mix(c, c * 1.35 + .012, .5 * n0 * uFuerza);                                         // lavado por el sol
    c = mix(c, uPolvo, uFuerza * (.05 + .2 * smoothstep(.5, 1.0, n1) + .22 * rincon * (.4 + n1)));  // tierra
    // manchas secas de agua y gaseosa
    float mancha = texture2D(uRuido, q / 6.1 + .63).a;
    c *= 1.0 - .2 * uFuerza * smoothstep(.78, .98, mancha);
  } else {
    // lluvia que chorrea por la pared, y salpicado de tierra al ras del suelo
    float s1 = texture2D(uRuido, vec2(q.x / 3.1, q.y / 34.0)).r, s2 = texture2D(uRuido, vec2(q.x / .9 + .4, q.y / 19.0)).r;
    c *= 1.0 - uFuerza * (1.0 - .4 * claro) * (.3 * smoothstep(.6, 1.0, s1) + .22 * smoothstep(.78, 1.0, s2) * smoothstep(.35, .8, n0));
    c = mix(c, c * 1.4 + .015, uFuerza * .25 * smoothstep(.75, 1.0, 1.0 - s1));
    if (vPm.y > -.05) c = mix(c, uPolvo * .8, uFuerza * (1.0 - smoothstep(0.0, .3 + .5 * n1, vPm.y)) * (.2 + .35 * n1));
  }
  c *= 1.0 - .38 * rincon * uFuerza;
  c = mix(c, c * 1.5 + .02, borde * uFuerza * (.25 + .5 * n1));
  #ifdef HORMIGON
  if (!piso) {
    // marcas del encofrado: tablas de 60 cm con distinto tono y la rebaba entre una y otra
    float tb = q.y / .6, junta = abs(fract(tb) - .5) * 2.0, an1 = fwidth(tb) * 2.0;
    c *= .88 + .24 * texture2D(uRuido, vec2(q.x / 40.0, floor(tb) * .137)).r;
    c *= 1.0 - .3 * smoothstep(.95 - an1, 1.0, junta) / (1.0 + an1 * 12.0);
  }
  c *= 1.0 - .2 * uFuerza * smoothstep(.86, .99, casc);
  #else
  // pintura saltada: se ve lo que hay abajo, sobre todo en los cantos
  float um = 1.0 - uFuerza * (.022 + .3 * borde), salto = smoothstep(um, um + .025, casc * .8 + fi * .2);
  c = mix(c, uBajo * (.75 + .5 * fi), salto * .8); relX += salto;
  rugX += salto * .08;
  #endif
  c *= 1.0 - .55 * uFuerza * texture2D(uRuido, q / 4.7 + .2).b;
  rugX += (n1 - .55) * .22 * uFuerza;
#endif
  diffuseColor.rgb = max(c, 0.0);`;

const TIPOS = {
  pintura: ['PINTURA', 0x8d8a83, 0x8b8070],    // cemento pintado: [define, lo que hay abajo, tierra]
  hormigon: ['HORMIGON', 0x8d8a83, 0x7d7464],  // cemento a la vista
  metal: ['METAL', 0x6b3a22, 0x8b8070],
  plastico: ['PLASTICO', 0x8d8a83, 0x94897a],
  vidrio: ['VIDRIO', 0x8d8a83, 0x9a9384],
  chapa: ['CHAPA', 0x8d8a83, 0x8b8070],
};
// Le pone la textura a un material. fuerza: cuánto desgaste (1 = normal). gradas: la tribuna (para saber dónde
// están los cantos de los escalones). bajo: color que asoma donde se saltó la pintura.
function gastar(mat, tipo, { fuerza = 1, relieve = 1, gradas = null, bajo } = {}) {
  const [def, b, p] = TIPOS[tipo], u = {
    uRuido, uRelieve, uFuerza: { value: fuerza }, uRel: { value: relieve },
    uBajo: { value: new THREE.Color(bajo ?? b) }, uPolvo: { value: new THREE.Color(p) },
  };
  if (gradas) {
    const { dir, origin: o, v0, tread, riser, base, lift, rows } = gradas;
    u.uGA = { value: new THREE.Vector4(dir.x, dir.z, -(dir.x * o.x + dir.z * o.z) - v0, tread) };
    u.uGB = { value: new THREE.Vector3(base + lift, riser, rows) };
  }
  const defs = `#define ${def}\n${gradas ? '#define GRADAS\n' : ''}`;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPm; varying vec3 vNm;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 pw = vec4(transformed, 1.0); vec3 nw = objectNormal;
        #ifdef USE_INSTANCING
          pw = instanceMatrix * pw; nw = mat3(instanceMatrix) * nw;
        #endif
        vPm = (modelMatrix * pw).xyz; vNm = mat3(modelMatrix) * nw; }`);
    sh.fragmentShader = defs + sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${COMUN}\nuniform float uRel;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${COLOR}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + rugX, .04, 1.0); metalnessFactor *= metX;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 r1 = texture2D(uRelieve, q / .7).rg - .5, r2 = texture2D(uRelieve, q / 2.9).ba - .5;
          vec2 pend = (r1 * .8 + r2 * .3) * uRel * relX;
          vec3 dn = ejeT * pend.x + ejeB * pend.y;
          #ifdef CHAPA
          dn += ondaN;
          #endif
          normal = normalize(normal + (viewMatrix * vec4(dn, 0.0)).xyz); }`);
  };
  mat.customProgramCacheKey = () => `gastado-${tipo}-${gradas ? 1 : 0}`;
  return mat;
}

// ---------- Reflejos ----------
// Cielo, horizonte con árboles y piso, para que los vidrios y los metales tengan algo que reflejar
const reflejo = (() => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#4f86c8'); gr.addColorStop(.36, '#a9cbe8'); gr.addColorStop(.485, '#e6edf0');
  gr.addColorStop(.5, '#5d6b4a'); gr.addColorStop(.56, '#5a6350'); gr.addColorStop(1, '#4a4c47');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#3d4c31';
  for (let i = 0; i < 90; i++) { const r = 3 + azar() * 7; g.beginPath(); g.arc(azar() * 512, 128, r, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(t).texture;
  t.dispose(); pm.dispose(); return env;
})();
const conReflejo = [];
function reflejar(mat, k = 1) { mat.envMap = reflejo; conReflejo.push([mat, k]); return mat; }
// dia: 0 de noche, 1 de día (lo llama setTime)
function setReflejos(dia) { for (const [m, k] of conReflejo) m.envMapIntensity = k * (.05 + .95 * dia); }

export { gastar, reflejar, setReflejos };

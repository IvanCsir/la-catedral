// Tomas del estadio de hoy que van atrás del relato en historia.html, de 1993 en adelante. Cada una sale en dos capas, para que el año
// se vea entre medio: el cielo (vistas/historia-*-cielo.webp) y el estadio con el cielo transparente (vistas/historia-*.webp).
// Uso: con el sitio servido en localhost, abrir estadio.html y en la consola:
//   const m = await import('./scripts/toma-historia.js'); await m.bajar();
import * as THREE from 'three';
import { camera, renderer, scene, viewer } from '../js/nucleo.js';
import { sky, skyU, stars } from '../js/cielo.js';
import { setTime } from '../js/hora.js';
import { nubes } from '../js/nubes.js';
import { CAMARAS, conFoto } from '../js/escenas.js';

// las cámaras son las mismas de js/escenas.js: si se cambia una, hay que volver a sacar su toma
export const TOMAS = Object.fromEntries(Object.entries(CAMARAS).filter(([k]) => conFoto(k)));
export function tomas(k, w = 1920, H = 1200) {
  nubes(); const o = TOMAS[k], cam = new THREE.PerspectiveCamera(o.fov, w / H, .05, 7000), pr = renderer.getPixelRatio(), fondo = scene.background, alfa = renderer.getClearAlpha(), color = renderer.getClearColor(new THREE.Color());
  cam.position.set(...o.p); cam.lookAt(...o.m); cam.updateMatrixWorld();
  renderer.setPixelRatio(1); renderer.setSize(w, H, false); setTime(o.h); skyU.dia.value = o.h > 1240 ? 0 : 1; sky.position.copy(cam.position); scene.background = null;
  const lienzo = () => { const c = Object.assign(document.createElement('canvas'), { width: w, height: H }); return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const sacar = () => { const [, g] = lienzo(); renderer.render(scene, cam); g.drawImage(renderer.domElement, 0, 0); return g.getImageData(0, 0, w, H); };
  const deCielo = new Set([sky, stars]), veia = scene.children.map(x => [x, x.visible]);
  for (const [x, v] of veia) x.visible = v && deCielo.has(x); const arriba = sacar();
  // sobre negro y sobre blanco: la diferencia dice cuánto tapa el estadio en cada punto
  for (const [x, v] of veia) x.visible = v && !deCielo.has(x); renderer.setClearColor(0, 1); const N = sacar(); renderer.setClearColor(0xffffff, 1); const B = sacar();
  for (const [x, v] of veia) x.visible = v; renderer.setClearColor(color, alfa); scene.background = fondo; renderer.setPixelRatio(pr); renderer.setSize(viewer.clientWidth, viewer.clientHeight, false); camera.updateProjectionMatrix();
  for (let i = 0; i < N.data.length; i += 4) { const a = 1 - Math.max(0, B.data[i] - N.data[i], B.data[i + 1] - N.data[i + 1], B.data[i + 2] - N.data[i + 2]) / 255; for (let j = 0; j < 3; j++) N.data[i + j] = a > .01 ? Math.min(255, N.data[i + j] / a) : 0; N.data[i + 3] = a * 255; }
  const pintar = d => { const [c, g] = lienzo(), [f, q] = lienzo(); q.putImageData(d, 0, 0); g.filter = 'saturate(.86) contrast(1.04)'; g.drawImage(f, 0, 0); return c; };
  return { cielo: pintar(arriba), estadio: pintar(N) };
}
const archivo = (c, w, calidad) => { const l = Object.assign(document.createElement('canvas'), { width: w, height: c.height * w / c.width }), g = l.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, l.width, l.height); return new Promise(r => l.toBlob(r, 'image/webp', calidad)); };
// las que miran desde arriba tienen mucho árbol y pesan el doble: van más chicas
export async function archivos(k) { const t = tomas(k), alta = TOMAS[k].p[1] > 30; return { [`historia-${k}`]: await archivo(t.estadio, alta ? 1600 : 1920, alta ? .6 : .74), [`historia-${k}-cielo`]: await archivo(t.cielo, 960, .7) }; }

export async function bajar() {
  for (const k in TOMAS) for (const [n, b] of Object.entries(await archivos(k))) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${n}.webp`; a.click(); }
}

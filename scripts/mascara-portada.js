// Máscara de la portada (portada-frente.webp y portada-frente-cel.webp): opaco todo lo que en la foto está adelante del
// cielo (torres, árboles, edificios, tribuna y pasto). Con ella la portada pone el título detrás de las torres.
// Usa la misma cámara que scripts/toma-portada.js: si cambia una toma, hay que rehacer las dos.
// Uso: con el sitio servido en localhost, abrir estadio.html y en la consola:
//   const m = await import('./scripts/mascara-portada.js'); await m.bajar();
import * as THREE from 'three';
import { camera, renderer, scene, viewer } from '../js/nucleo.js';
import { sky } from '../js/cielo.js';
import { ESTE } from '../js/este.js';
import { ANCHA, ALTA } from './toma-portada.js';

export async function mascara(o, ancho) {
  const w = ancho, h = Math.round(ancho * o.h / o.w), H = Math.round(h * 1.08), cam = new THREE.PerspectiveCamera(o.fov, w / H, .05, 7000);
  cam.position.set(-22, .35, 0); cam.lookAt(40, .35, 0); cam.setViewOffset(w, H, 0, -o.sube * H, w, H); cam.updateMatrixWorld();
  const antes = { pr: renderer.getPixelRatio(), fondo: scene.background, niebla: scene.fog, color: renderer.getClearColor(new THREE.Color()), alfa: renderer.getClearAlpha() };
  renderer.setPixelRatio(1); renderer.setSize(w, H, false); scene.background = null; scene.fog = null; sky.visible = false; ESTE.flag.visible = false;
  // la misma toma sobre negro y sobre blanco: donde da distinto, se ve el fondo
  const datos = [];
  for (const c of [0x000000, 0xffffff]) {
    renderer.setClearColor(c, 1); renderer.render(scene, cam);
    const l = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = l.getContext('2d', { willReadFrequently: true });
    g.drawImage(renderer.domElement, 0, 0); datos.push(g.getImageData(0, 0, w, h));
  }
  renderer.setClearColor(antes.color, antes.alfa); scene.background = antes.fondo; scene.fog = antes.niebla; sky.visible = true; ESTE.flag.visible = true;
  renderer.setPixelRatio(antes.pr); renderer.setSize(viewer.clientWidth, viewer.clientHeight, false); camera.updateProjectionMatrix();
  const [n, b] = datos, out = new ImageData(w, h);
  for (let i = 0; i < n.data.length; i += 4) out.data[i + 3] = 255 - Math.max(0, b.data[i + 1] - n.data[i + 1]);
  const l = Object.assign(document.createElement('canvas'), { width: w, height: h }); l.getContext('2d').putImageData(out, 0, 0);
  return new Promise(r => l.toBlob(r, 'image/webp', .8));
}

const bajarUno = (blob, nombre) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); };
export async function bajar(guardar = bajarUno) {
  await guardar(await mascara(ANCHA, 2560), 'portada-frente.webp');
  await guardar(await mascara(ALTA, 1200), 'portada-frente-cel.webp');
}

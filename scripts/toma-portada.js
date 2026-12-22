// Tomas de la portada (portada-3d.webp, portada-3d-cel.webp y las mismas «-noche», con las torres prendidas):
// la Platea Este desde el pasto, sobre la línea del medio, con nubes y el pasto de adelante desenfocado. Las nubes y el desenfoque son solo de esta imagen.
// Salen sin la bandera, que la portada dibuja aparte para que flamee: bandera(o) dice dónde va.
// Uso: con el sitio servido en localhost, abrir estadio.html y en la consola:
//   const m = await import('./scripts/toma-portada.js'); await m.bajar();
import * as THREE from 'three';
import { camera, renderer, scene, viewer } from '../js/nucleo.js';
import { sky, skyU } from '../js/cielo.js';
import { setTime } from '../js/hora.js';
import { ESTE } from '../js/este.js';
import { spots } from '../js/paisaje.js';

export const ANCHA = { n: 'portada-3d', w: 3840, h: 2160, fov: 53, sube: .17, hor: .67, blur: 30, focos: [[.2205, .1463], [.5, .1463], [.7795, .1463]], halo: .11, pasto: .7285 };
export const ALTA = { n: 'portada-3d-cel', w: 1500, h: 2000, fov: 76, sube: .24, hor: .74, blur: 26, focos: [[.0767, .431], [.5, .431], [.9227, .431]], halo: .2, pasto: .8025 };

let nublado = false;
function nubes() {
  if (nublado) return; nublado = true;
  const m = sky.material; skyU.dia = { value: 1 };
  m.fragmentShader = m.fragmentShader.replace('void main(){', `uniform float dia;
  float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<7;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
  void main(){`).replace('if(d.y<0.) c = bottom;', `
    vec2 q = vec2(atan(d.z,d.x)*5.2, d.y*13.) + vec2(31.7,4.2);
    float grande = vn(q*1.1+5.7), n = fb(q*1.25);
    float cl = smoothstep(.545,.68, n*.72 + grande*.30);
    float sombra = smoothstep(-.05,.09, fb(q*1.25+vec2(0.,.35)) - n + .03);
    vec3 cc = mix(vec3(.62,.70,.82), vec3(.98,.985,1.), 1.-sombra*.75);
    cc = mix(vec3(.075,.10,.19), cc, dia);
    c = mix(c, cc, cl*mix(.42,.93,dia)*smoothstep(.0,.05,d.y));
    if(d.y<0.) c = bottom;`);
  m.needsUpdate = true;
}

// un poco más de alto, para que el desenfoque no aclare el borde de abajo
const alto = o => Math.round(o.h * 1.08);
function camara(o) {
  const H = alto(o), cam = new THREE.PerspectiveCamera(o.fov, o.w / H, .05, 7000);
  cam.position.set(-22, .35, 0); cam.lookAt(40, .35, 0);
  cam.setViewOffset(o.w, H, 0, -o.sube * H, o.w, H); cam.updateMatrixWorld();
  return cam;
}
// Rectángulo de la bandera quieta en la toma: x, y, ancho y alto en fracción de la imagen
export function bandera(o) {
  const cam = camara(o), [a, b] = [[0, 1.1], [3.3, -1.1]].map(([x, y]) => {
    const p = ESTE.flag.localToWorld(new THREE.Vector3(x, y, 0)).project(cam);
    return [p.x * .5 + .5, (.5 - p.y * .5) * alto(o) / o.h];
  });
  return [a[0], a[1], b[0] - a[0], b[1] - a[1]];
}

export async function toma(o, noche = false) {
  nubes();
  const H = alto(o), cam = camara(o);
  const pr = renderer.getPixelRatio();
  renderer.setPixelRatio(1); renderer.setSize(o.w, H, false);
  skyU.dia.value = noche ? 0 : 1;
  // de noche, luces más bajas que en el recorrido: con la cámara al ras, el pasto salía quemado
  if (noche) { setTime(1320); spots.forEach(s => s.intensity *= .4); } else { setTime(930); skyU.top.value.set(0x1f66c4); skyU.bottom.value.set(0xb4d5f0); }
  sky.position.copy(cam.position); ESTE.flag.visible = false; renderer.render(scene, cam); ESTE.flag.visible = true;
  const bmp = await createImageBitmap(renderer.domElement);
  renderer.setPixelRatio(pr); renderer.setSize(viewer.clientWidth, viewer.clientHeight, false); camera.updateProjectionMatrix();
  const lienzo = () => Object.assign(document.createElement('canvas'), { width: o.w, height: o.h });
  const out = lienzo(), g = out.getContext('2d'), color = 'saturate(.86) contrast(1.04)';
  g.filter = color; g.drawImage(bmp, 0, 0); g.filter = 'none';
  // en el piso, el radio del desenfoque crece parejo desde el horizonte hacia abajo
  const yh = o.hor * H;
  for (const f of [.03, .07, .14, .26, .42, .62, .85]) {
    const r = o.blur * f, t = lienzo(), c = t.getContext('2d');
    c.filter = `${color} blur(${r}px)`; c.drawImage(bmp, -r * 2, 0, o.w + r * 4, H); c.filter = 'none';
    const gr = c.createLinearGradient(0, yh + (o.h - yh) * f * .72, 0, yh + (o.h - yh) * f * 1.15);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000');
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = gr; c.fillRect(0, 0, o.w, o.h);
    g.drawImage(t, 0, 0);
  }
  if (noche) {
    // el pasto se va oscureciendo hacia la cámara
    const p = g.createLinearGradient(0, yh, 0, o.h); p.addColorStop(0, '#c4d2c6'); p.addColorStop(1, '#5f7a6c');
    g.globalCompositeOperation = 'multiply'; g.fillStyle = p; g.fillRect(0, o.pasto * o.h, o.w, o.h);
    // resplandor de las torres prendidas
    g.globalCompositeOperation = 'lighter';
    for (const [x, y] of o.focos) {
      const r = o.halo * o.w, gr = g.createRadialGradient(x * o.w, y * o.h, 0, x * o.w, y * o.h, r);
      gr.addColorStop(0, 'rgba(235,242,255,.75)'); gr.addColorStop(.18, 'rgba(200,220,255,.36)'); gr.addColorStop(.5, 'rgba(150,185,255,.1)'); gr.addColorStop(1, 'rgba(120,160,255,0)');
      g.fillStyle = gr; g.fillRect(x * o.w - r, y * o.h - r, 2 * r, 2 * r);
    }
    g.globalCompositeOperation = 'source-over';
  }
  return new Promise(r => out.toBlob(r, 'image/webp', .86));
}

export async function bajar() {
  for (const o of [ANCHA, ALTA]) for (const noche of [false, true]) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(await toma(o, noche)); a.download = o.n + (noche ? '-noche' : '') + '.webp'; a.click();
  }
}

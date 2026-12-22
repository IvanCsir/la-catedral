import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rnd, scene } from './nucleo.js';
import { M, canvasTex, std } from './materiales.js';
import { gastar } from './texturas.js';
import { box, flat, grounds } from './entorno.js';
import { V, beam } from './tribunas.js';

// ---------- Playón de entrada (lado oeste, entre la Platea Oeste y la Popular Norte) ----------
{
  const x0 = -73.6, x1 = -39.4, z0 = -85.6, z1 = -19.4, w = x1 - x0, l = z1 - z0;
  const pave = canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = '#a9a69f'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '60,58,55' : '235,232,225'},${rnd() * .08})`; g.fillRect(rnd() * W, rnd() * H, 2, 2); }
    g.strokeStyle = 'rgba(70,68,64,.45)'; g.lineWidth = 2;
    for (let i = 0; i <= W; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); }
  }, [w / 8, l / 8]);
  grounds.push(flat(w, l, gastar(new THREE.MeshStandardMaterial({ map: pave, roughness: .95 }), 'hormigon'), (x0 + x1) / 2, (z0 + z1) / 2, .025));
  // demarcación de estacionamiento
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xe9e6dc });
  // Cancha de fútbol 5 en desuso, al fondo del playón casi llegando a la Popular Norte: sintético azul
  // gastado y descolorido, con manchones de tierra y pasto, líneas borradas y sin alambrado ni red;
  // quedan los arcos oxidados y algunos caños sueltos de lo que fue el cerco.
  // Entre la cancha y la punta de la platea queda libre: por ahí se entra a la Platea Oeste.
  const cx = -55.4, cz = -55, cw = 18, cl = 28;
  {
    const court = canvasTex(256, 384, (c, W, H) => {
      c.fillStyle = '#5f7f98'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#6a8ba3'; c.fillRect(18, 18, W - 36, H - 36);
      for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '40,40,35'},${rnd() * .07})`; c.fillRect(rnd() * W, rnd() * H, 2, 2); }
      // manchones de tierra y pasto que crece entre el sintético
      for (let i = 0; i < 26; i++) {
        c.fillStyle = rnd() < .55 ? `rgba(128,110,84,${.25 + rnd() * .35})` : `rgba(96,122,62,${.25 + rnd() * .35})`;
        c.beginPath(); c.ellipse(rnd() * W, rnd() * H, 6 + rnd() * 26, 4 + rnd() * 18, rnd() * 3, 0, 7); c.fill();
      }
      c.strokeStyle = 'rgba(235,235,230,.35)'; c.lineWidth = 3; c.setLineDash([22, 9, 5, 14]);
      c.strokeRect(18, 18, W - 36, H - 36);
      c.beginPath(); c.moveTo(18, H / 2); c.lineTo(W - 18, H / 2); c.stroke();
      c.beginPath(); c.arc(W / 2, H / 2, 30, 0, 7); c.stroke();
    });
    grounds.push(flat(cw, cl, new THREE.MeshStandardMaterial({ map: court, roughness: 1 }), cx, cz, .04));
    const rust = gastar(std(0x7a4a30, { roughness: .8, metalness: .35 }), 'metal', { fuerza: 2 });
    for (const s of [-1, 1]) {
      const gz = cz + s * (cl / 2 - 1.2);
      box(3, .07, .07, rust, cx, 2, gz, scene, false);
      for (const x of [-1.5, 1.5]) box(.07, 2, .07, rust, cx + x, 1, gz, scene, false);
    }
    // caños que quedaron del cerco (algunos faltan, otros torcidos)
    const fh = 4, posts = [];
    for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) for (const [x, z] of [[cx + s * cw / 2, cz - cl / 2 + i * cl / 6], [cx - cw / 2 + i * cw / 6, cz + s * cl / 2]]) {
      if (rnd() < .45) continue;
      const h = fh * (rnd() < .3 ? .4 + rnd() * .4 : 1);
      const p = new THREE.BoxGeometry(.08, h, .08).translate(0, h / 2, 0); p.rotateZ((rnd() - .5) * .12); p.translate(x, 0, z);
      posts.push(p);
    }
    scene.add(new THREE.Mesh(mergeGeometries(posts), rust));
  }
  // El ingreso desde la calle, con los molinetes, está en tipas.js
  for (const xr of [-67, -56]) {
    for (let z = z0 + 4; z < (xr > -64 ? cz - cl / 2 - 1.5 : -52); z += 2.7) {
      flat(5, .1, lineMat, xr, z - 1.35, .03);
      // acá había autos: se gastan los mismos números al azar para no mover el resto del entorno
      if (rnd() >= .38) { rnd(); rnd(); rnd(); }
    }
  }
  // columnas de alumbrado
  for (const z of [-80, -30]) {
    box(.18, 9, .18, M.metal, -61.5, 4.5, z);
    box(1.6, .12, .4, M.dark, -61.5, 9, z, scene, false);
  }
}

// Arco de fútbol 5 / futsal (3 × 2 m) con su red. La boca queda en (x, z) y mira hacia `dir`:
// 'E' (+x), 'W' (-x), 'S' (+z) o 'N' (-z), es decir, hacia adentro de la cancha
const GOAL_NET = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .35, side: THREE.DoubleSide, roughness: 1 });
function smallGoal(x, z, dir, frameMat) {
  const grp = new THREE.Group(), g = [], d = 1, w = 3, h = 2;
  grp.position.set(x, 0, z); grp.rotation.y = { E: 0, W: Math.PI, S: -Math.PI / 2, N: Math.PI / 2 }[dir]; scene.add(grp);
  // armado mirando a +x: la red queda hacia -x
  for (const s of [-1, 1]) {
    g.push(new THREE.BoxGeometry(.08, h, .08).translate(0, h / 2, s * w / 2));
    g.push(beam(V(0, h, s * w / 2), V(-d, 0, s * w / 2), .03));
  }
  g.push(new THREE.BoxGeometry(.08, .08, w + .08).translate(0, h, 0));
  g.push(new THREE.BoxGeometry(.05, .05, w).translate(-d, .03, 0));
  const fm = new THREE.Mesh(mergeGeometries(g), frameMat); fm.castShadow = true; grp.add(fm);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, Math.hypot(h, d)), GOAL_NET);
  back.rotation.order = 'YXZ'; back.rotation.y = Math.PI / 2; back.rotation.x = Math.atan2(d, h);
  back.position.set(-d / 2, h / 2, 0); grp.add(back);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, h), new THREE.Vector2(-d, 0)])), GOAL_NET);
    side.position.z = s * w / 2; grp.add(side);
  }
}

export { smallGoal };

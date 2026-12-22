import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lerp, rnd } from './nucleo.js';
import { ESCUDO_IMG } from './escudo.js';
import { canvasTex, std } from './materiales.js';
import { gastar } from './texturas.js';
import { FOSA_E } from './entorno.js';
import { V, beam, buildStand } from './tribunas.js';

// Letras de bloque con remates rectos y esquinas ochavadas, como las pintadas en el paredón. Cada letra son
// trazos (el eje de la pincelada) en un casillero de 1 × 1, con la y hacia abajo.
const LETRAS = (() => {
  const T = .095, B = .905, pie = (x0, x1, y = B) => [[x0, y], [x1, y]], palo = [[.24, T], [.24, B]];
  return {
    E: [pie(0, .97, T), pie(0, .97), palo, [[.24, .5], [.64, .5]], [[.875, T], [.875, .33]], [[.875, B], [.875, .67]]],
    S: [[[.89, .35], [.89, .22], [.76, T], [.24, T], [.11, .2], [.11, .39], [.24, .5], [.76, .5], [.89, .61], [.89, .8], [.76, B], [.24, B], [.11, .78], [.11, .65]]],
    T: [pie(0, 1, T), [[T, T], [T, .35]], [[B, T], [B, .35]], [[.5, T], [.5, B]], pie(.27, .73)],
    A: [[[.17, B], [.45, .04]], [[.83, B], [.55, .04]], pie(.36, .64, T), pie(.27, .73, .63), pie(0, .37), pie(.63, 1)],
    D: [[[0, T], [.7, T], [.89, .28], [.89, .72], [.7, B], [0, B]], palo],
    I: [pie(0, 1, T), pie(0, 1), [[.5, T], [.5, B]]],
    O: [[[.5, T], [.7, T], [.89, .28], [.89, .72], [.7, B], [.3, B], [.11, .72], [.11, .28], [.3, T], [.5, T]]],
    B: [[[0, T], [.72, T], [.86, .2], [.86, .39], [.75, .5], [.89, .61], [.89, .79], [.74, B], [0, B]], palo, [[.24, .5], [.75, .5]]],
    U: [[[.2, T], [.2, .75], [.35, B], [.65, B], [.8, .75], [.8, T]], pie(0, .4, T), pie(.6, 1, T)],
    G: [[[.89, .35], [.89, .25], [.7, T], [.3, T], [.11, .28], [.11, .72], [.3, B], [.7, B], [.89, .74], [.89, .56], [.54, .56]]],
    R: [[[0, T], [.73, T], [.88, .21], [.88, .42], [.74, .54], [.24, .54]], palo, [[.58, .54], [.82, B]], pie(0, .43), pie(.68, 1)],
    N: [[[.2, T], [.2, B]], [[.8, T], [.8, B]], [[.2, .1], [.8, .9]], pie(0, .3, T), pie(.6, 1, T), pie(0, .4)],
  };
})();
// Escribe la palabra ocupando justo el rectángulo dado; la I es más angosta que las demás
function letrasBloque(c, txt, x, y, w, h) {
  const an = ch => ch === 'I' ? .62 : 1, aire = .2, tot = [...txt].reduce((s, ch) => s + an(ch), 0) + aire * (txt.length - 1), u = w / tot;
  for (const ch of txt) {
    const a = an(ch);
    c.save(); c.translate(x, y); c.scale(u, h); c.lineWidth = .19; c.lineJoin = 'bevel';
    for (const tr of LETRAS[ch]) { c.beginPath(); tr.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](px * a, py)); c.stroke(); }
    c.restore(); x += (a + aire) * u;
  }
}

// Las letras gigantes de los escalones («CSIR 1913»): contornos macizos con las esquinas cortadas, en un
// casillero de 1 × 1 con la y hacia abajo. El segundo contorno es el hueco (R y 9).
const GIGANTES = {
  C: [[[.2, 0], [.88, 0], [1, .12], [1, .31], [.34, .31], [.34, .69], [1, .69], [1, .88], [.88, 1], [.2, 1], [0, .84], [0, .16]]],
  S: [[[.16, 0], [.88, 0], [1, .12], [1, .32], [.7, .32], [.66, .27], [.34, .27], [.34, .37], [.88, .37], [1, .5], [1, .85], [.86, 1], [.12, 1], [0, .87], [0, .68], [.3, .68], [.34, .73], [.66, .73], [.66, .63], [.14, .63], [0, .5], [0, .14]]],
  I: [[[0, 0], [1, 0], [1, .23], [.8, .23], [.8, .77], [1, .77], [1, 1], [0, 1], [0, .77], [.2, .77], [.2, .23], [0, .23]]],
  R: [[[0, 0], [.86, 0], [1, .13], [1, .46], [.9, .55], [1, .64], [1, 1], [.67, 1], [.67, .72], [.6, .66], [.33, .66], [.33, 1], [0, 1]], [[.33, .25], [.67, .25], [.67, .42], [.33, .42]]],
  1: [[[0, 0], [1, 0], [1, 1], [.38, 1], [.38, .3], [0, .3]]],
  9: [[[.16, 0], [.84, 0], [1, .14], [1, .86], [.86, 1], [.14, 1], [0, .88], [0, .72], [.67, .72], [.67, .6], [.14, .6], [0, .47], [0, .14]], [[.33, .24], [.67, .24], [.67, .38], [.33, .38]]],
  3: [[[.12, 0], [.86, 0], [1, .13], [1, .41], [.92, .5], [1, .59], [1, .87], [.86, 1], [.12, 1], [0, .88], [0, .73], [.67, .73], [.67, .62], [.25, .62], [.25, .39], [.67, .39], [.67, .27], [0, .27], [0, .12]]],
};

const ESTE = buildStand({
  id: 'este', name: 'Platea Este', sub: 'Lateral este · escalones con «CSIR 1913»', short: 'ESTE', banner: null,
  // OSM: todo el lateral (z -53 … 54,7, 107 m) y solo ~12 m de profundidad: tribuna larga y baja
  // Como en las fotos: solo escalones de cemento pintados de azul marino, sin asientos, con «CSIR 1913»
  // en letras blancas enormes (cortado al medio por el mástil) y el paredón de arriba con
  // «ESTADIO BAUTISTA GARGANTINI». Adelante: césped, arbustos, la fosa profunda (FOSA_E) y un paredón
  // bajo sin alambrado, donde la gente se apoya a ver el partido.
  // Corrida hacia la cancha para que la línea de banda quede cerca de los arbustos, y un poco más corta en la
  // punta norte para que entren los escalones del ingreso antes del paredón de la Popular Norte
  kind: 'platea', steps: true, origin: V(FOSA_E.x1, 0, (FOSA_E.z0 + FOSA_E.z1) / 2), dir: V(1, 0, 0), L: FOSA_E.z1 - FOSA_E.z0, rows: 15, tread: .7, riser: .4, base: 1, wall: .8,   // paredón bajo al frente: la gente se apoya desde el pasillo
  bodyMat: std(0x1f2a55, { roughness: .88 }), backH: 1.7, def: [8, .5],
  // Por detrás, como las populares: la estructura de hormigón gris a la vista, con columnas y vigas
  openBack: { mat: std(0x9c9b96, { roughness: .92 }), every: 6.6, cols: [.45, .75, 1] },
  paintCanvas(g, W, H) {
    const rh = H / this.rows;
    g.fillStyle = '#1f2a55'; g.fillRect(0, 0, W, H);
    // pintura gastada: manchas apenas más claras y más oscuras
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '10,16,40' : '70,86,140'},${rnd() * .12})`; g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 6, 1 + rnd() * 3); }
    // «CSIR 1913», de la fila 2 a la 13; inicio y fin de cada letra en fracción del largo, medidos en la foto
    g.fillStyle = '#f2f3f5';
    const yb = H - 1.6 * rh, ht = 11.2 * rh;
    for (const [ch, x0, x1] of [['C', .2075, .257], ['S', .278, .3275], ['I', .3405, .376], ['R', .3937, .4436], ['1', .554, .5893], ['9', .612, .659], ['1', .682, .7173], ['3', .736, .7836]]) {
      g.beginPath();
      for (const pol of GIGANTES[ch]) { pol.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](W * lerp(x0, x1, x), yb - ht * (1 - y))); g.closePath(); }
      g.fill('evenodd');
    }
  },
  extra(st, g) {
    // Nombre del estadio en letras blancas sobre el paredón de arriba. Medido en la foto de frente (desde la mitad
    // de la cancha): no va de punta a punta, ocupa la mitad del largo, un poco corrido a la derecha del mástil, y
    // las letras llegan casi hasta el borde de arriba. Inicio y fin de cada palabra, en fracción del largo.
    const bh = st.backH, F0 = .235, F1 = .795;
    const tex = canvasTex(4096, 128, (c, w, h) => {
      c.fillStyle = '#1f2a55'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2f3f5';
      const X = f => (f - F0) / (F1 - F0) * w;
      for (const [txt, f0, f1] of [['ESTADIO', .257, .388], ['BAUTISTA', .4235, .564], ['GARGANTINI', .599, .77]])
        letrasBloque(c, txt, X(f0), h * .05, X(f1) - X(f0), h * .86);
    });
    const pared = (f0, f1, o) => {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(st.L * (f1 - f0), bh), gastar(new THREE.MeshStandardMaterial({ roughness: .85, ...o }), 'pintura'));
      s.rotation.y = Math.PI; s.position.set(st.L * (.5 - (f0 + f1) / 2), st.top + bh / 2, st.vEnd + .34); g.add(s);
    };
    pared(0, F0, { color: 0x1f2a55 }); pared(F0, F1, { map: tex }); pared(F1, 1, { color: 0x1f2a55 });
    // Paredones laterales en las dos puntas: suben con la pendiente de los escalones, más altos que ellos,
    // y se juntan arriba con el paredón del fondo. El de la izquierda (mirando desde la cancha, punta norte)
    // tiene abajo el ingreso, con escalones desde afuera; el de la derecha (punta sur), abajo una reja.
    {
      const T = .35, ve = st.vEnd + .7;
      const topY = v => v <= st.v0 ? lerp(st.base + st.wall + 1.1, st.stepH(0) + 1.1, v / st.v0)
        : v <= st.vEnd ? lerp(st.stepH(0) + 1.1, st.top + bh, (v - st.v0) / (st.vEnd - st.v0)) : st.top + bh;
      // perfil del piso de la tribuna (frente del muro, pasillo y escalones) desde v = 0 hasta v1 (borde de fila)
      const floorPts = v1 => {
        const p = [[0, st.base + st.wall], [.35, st.base + st.wall], [.35, st.base], [st.v0, st.base]];
        for (let r = 0; st.v0 + r * st.tread < v1 - 1e-6; r++) p.push([st.v0 + r * st.tread, st.stepH(r)], [st.v0 + (r + 1) * st.tread, st.stepH(r)]);
        return p;
      };
      const ext = (pts, u0, u1) => {
        const sh = new THREE.Shape(); pts.forEach(([v, y], i) => i ? sh.lineTo(v, y) : sh.moveTo(v, y));
        const geo = new THREE.ExtrudeGeometry(sh, { depth: u1 - u0, bevelEnabled: false });
        geo.rotateY(-Math.PI / 2); geo.translate(u1, 0, 0); return geo;
      };
      const solid = [], uN = st.L / 2, uS = -st.L / 2 - T;
      const backFrom = (v1, u0) => solid.push(ext([[v1, 0], [v1, topY(v1)], [st.vEnd, st.top + bh], [ve, st.top + bh], [ve, 0]], u0, u0 + T));
      // Izquierda: muro del frente, hueco del ingreso (abierto hasta el piso del pasillo y las dos primeras filas)
      const g1 = st.v0 + 2 * st.tread;
      solid.push(ext([[0, 0], [0, topY(0)], [.35, topY(.35)], [.35, 0]], uN, uN + T));
      solid.push(ext([[.35, 0], ...floorPts(g1).slice(2), [g1, 0]], uN, uN + T));
      backFrom(g1, uN);
      // escalones desde el piso de afuera hasta el pasillo
      const n = 5, tr = .3, stp = [];
      for (let i = 0; i < n; i++) { const h = st.base * (n - i) / n; stp.push(new THREE.BoxGeometry(tr, h, g1 - .35).translate(uN + T + (i + .5) * tr, h / 2, (.35 + g1) / 2)); }
      const sm = new THREE.Mesh(mergeGeometries(stp), st.bodyMat); sm.castShadow = sm.receiveShadow = true; g.add(sm);
      // portón azul del ingreso, abierto contra el muro de afuera
      const gate = [], gh = 2, gw = g1 - .45, gu = uN + T + .05;
      for (const v of [.4, g1 - .05]) gate.push(new THREE.BoxGeometry(.1, topY(v) + .1, .1).translate(uN + T + .05, (topY(v) + .1) / 2, v));
      for (let k = 0; k <= 12; k++) gate.push(new THREE.BoxGeometry(.03, gh, .03).translate(gu + .02, gh / 2 + .05, g1 + .1 + k * gw / 12));
      for (const y of [.1, gh / 2, gh]) gate.push(new THREE.BoxGeometry(.05, .05, gw).translate(gu + .02, y, g1 + .1 + gw / 2));
      // Derecha: arriba paredón; abajo (frente y primeras cuatro filas) reja de barrotes sobre el piso
      const gR = st.v0 + 4 * st.tread;
      solid.push(ext([...floorPts(gR), [gR, 0], [0, 0]], uS, uS + T));
      backFrom(gR, uS);
      const fp = floorPts(gR), floorAt = v => { let h = fp[0][1]; for (const [pv, py] of fp) if (pv <= v + 1e-6) h = py; return h; };
      const uR = uS + T / 2;
      for (let v = .06; v < gR - .03; v += .13) { const h0 = floorAt(v), h1 = topY(v); gate.push(new THREE.BoxGeometry(.03, h1 - h0, .03).translate(uR, (h0 + h1) / 2, v)); }
      gate.push(beam(V(uR, topY(0), 0), V(uR, topY(gR), gR), .035));
      for (const v of [0, st.v0, gR]) { const h0 = floorAt(v); gate.push(new THREE.BoxGeometry(.09, topY(v) - h0 + .05, .09).translate(uR, (h0 + topY(v)) / 2, v)); }
      const wm = new THREE.Mesh(mergeGeometries(solid), st.bodyMat); wm.castShadow = wm.receiveShadow = true; g.add(wm);
      const gm = new THREE.Mesh(mergeGeometries(gate), gastar(std(0x1546b5, { metalness: .35, roughness: .5 }), 'metal')); gm.castShadow = true; g.add(gm);
    }
    // Mástil blanco en el medio, delante de la tribuna, entre «CSIR» y «1913»
    // (sale del fondo de la fosa, pegado al paredón)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .09, 12 + FOSA_E.depth, 10), gastar(std(0xe8eaec, { metalness: .5, roughness: .35 }), 'metal', { fuerza: .6 }));
    pole.position.set(0, (12 - FOSA_E.depth) / 2, -.35); pole.castShadow = true; g.add(pole);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), std(0xd9b44a, { metalness: .7, roughness: .3 }));
    ball.position.set(0, 12.1, -.35); g.add(ball);
    // Bandera azul con el escudo del club, izada arriba del mástil y ondeando (la anima waveFlag en el loop)
    {
      const FW = 3.3, FH = 2.2;
      const tex = canvasTex(768, 512, (c, w, h) => { c.fillStyle = '#1b2a6e'; c.fillRect(0, 0, w, h); });
      const img = new Image();
      img.onload = () => {
        const c = tex.image.getContext('2d'), s = tex.image.height * .78;
        c.drawImage(img, (tex.image.width - s) / 2, (tex.image.height - s) / 2, s, s); tex.needsUpdate = true;
      };
      img.src = ESCUDO_IMG;
      const geo = new THREE.PlaneGeometry(FW, FH, 30, 14).translate(FW / 2, 0, 0);
      const flag = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .8 }));
      // de frente a la cancha: la cara con el escudo derecho mira al oeste
      flag.rotation.y = Math.PI; flag.position.set(-.06, 11.85 - FH / 2, -.35); flag.castShadow = true; g.add(flag);
      flag.userData.base = Float32Array.from(geo.attributes.position.array); flag.userData.W = FW;
      st.flag = flag;
    }
  },
});
// Ondea la bandera: olas que crecen desde el mástil hacia la punta libre
function waveFlag(flag, t) {
  const pos = flag.geometry.attributes.position, b = flag.userData.base, W = flag.userData.W;
  for (let i = 0; i < pos.count; i++) {
    const x = b[i * 3], y = b[i * 3 + 1], k = x / W;
    pos.array[i * 3 + 2] = (Math.sin(x * 2.1 - t * 4.2 + y * .5) * .22 + Math.sin(x * 4.3 - t * 6.5) * .06) * k;
    pos.array[i * 3 + 1] = y - k * k * .12 + Math.sin(x * 2.1 - t * 4.2) * .03 * k;
  }
  pos.needsUpdate = true; flag.geometry.computeVertexNormals();
}

export { ESTE, waveFlag };

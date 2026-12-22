import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from './nucleo.js';
import { canvasTex } from './materiales.js';

// ---------- Árboles ----------
// Tronco con corteza manchada, ramas a la vista y copa hecha de cientos de hojas (tarjetas recortadas)
// agrupadas en penachos. Dos tipos: las tipas grandes de las avenidas, con las ramas abiertas sobre la
// calle hasta juntarse con las de enfrente, y los árboles de copa redonda del parque y las demás calles.
// Hay tres formas de cada tipo, repetidas con instancias.
// Azar propio: no mueve la secuencia de rnd() con la que se arma el resto del entorno.
let semilla = 1919;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const entre = (a, b) => a + azar() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Ramillete de hojas sobre fondo transparente, en tonos claros: el verde lo pone cada árbol
const hojas = canvasTex(256, 256, (g, w) => {
  g.clearRect(0, 0, w, w);
  for (let i = 0; i < 150; i++) {
    const a = azar() * Math.PI * 2, r = Math.sqrt(azar()) * w * .42, l = entre(13, 23), v = entre(170, 255);
    g.save(); g.translate(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); g.rotate(a + entre(-1, 1));
    g.fillStyle = `rgb(${v * .93 | 0},${v | 0},${v * .82 | 0})`;
    g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .72, l, 0); g.quadraticCurveTo(0, l * .72, -l, 0); g.fill();
    g.strokeStyle = 'rgba(60,80,30,.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * .7, 0); g.stroke();
    g.restore();
  }
});
const corteza = canvasTex(64, 128, (g, w, h) => {
  g.fillStyle = '#7d6a55'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.fillStyle = ['#a89a80', '#5d4d3d', '#8f8468', '#c0b39a'][i % 4]; g.beginPath(); g.ellipse(azar() * w, azar() * h, entre(2, 9), entre(4, 14), 0, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(35,25,15,.35)'; g.fillRect(azar() * w, azar() * h, 1, entre(3, 10)); }
}, [1, 2]);
// Las dos caras de cada hoja comparten la normal (hacia afuera de la copa), así la luz la modela como un volumen
const matHoja = new THREE.MeshStandardMaterial({ map: hojas, alphaTest: .32, alphaToCoverage: true, vertexColors: true, roughness: .8 });
const matMadera = new THREE.MeshStandardMaterial({ map: corteza, roughness: 1 });
const matTipa = new THREE.MeshStandardMaterial({ map: corteza, color: 0x8a7766, roughness: 1 });   // corteza oscura

const rama = (a, b, r0, r1, caras = 5) => {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), caras, 1, true).translate(0, d.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
  return g.translate(a.x, a.y, a.z);
};

// En pantallas táctiles (celulares) van menos hojas y un poco más grandes, para que no se trabe
const tactil = matchMedia('(pointer: coarse)').matches;
const MENOS = tactil ? .55 : 1, AGRANDE = tactil ? 1.25 : 1;

// Junta las tarjetas de hojas de una copa en una sola geometría
function follajeNuevo() {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = V(0, 0, 0);
  return {
    hoja(p, lado, n, luz, inclinacion = 1.1) {
      const k = pos.length / 3;
      q.setFromEuler(e.set(entre(-inclinacion, inclinacion), azar() * 6.3, entre(-inclinacion, inclinacion)));
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.set(x * lado, y * lado, 0).applyQuaternion(q).add(p);
        pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push((x + 1) / 2, (y + 1) / 2); col.push(luz, luz, luz);
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2);
    },
    geometria() {
      const g = new THREE.BufferGeometry();
      for (const [name, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, s));
      g.setIndex(idx); return g;
    },
  };
}
const alAzar = () => V(entre(-1, 1), entre(-1, 1), entre(-1, 1)).normalize().multiplyScalar(Math.cbrt(azar()));

// Copa redonda de radio ~1 centrada en el origen; el tronco le llega desde abajo, en y = -0,7
function copa() {
  const follaje = follajeNuevo(), maderas = [];
  const base = V(0, -.75, 0), horqueta = V(0, -.3, 0);
  maderas.push(rama(base, horqueta, .07, .055));
  // penachos repartidos en anillos, más uno arriba y otro al medio
  const penachos = [V(0, .62, 0), V(0, .05, 0)];
  for (const [n, y, r] of [[6, -.22, .66], [5, .25, .55]]) {
    const giro = azar() * 6;
    for (let i = 0; i < n; i++) {
      const a = giro + i / n * Math.PI * 2 + entre(-.25, .25), rr = r * entre(.85, 1.12);
      penachos.push(V(Math.cos(a) * rr, y + entre(-.14, .14), Math.sin(a) * rr));
    }
  }
  penachos.forEach((c, i) => {
    if (i !== 1) {
      const codo = horqueta.clone().lerp(c, .55).add(V(entre(-.08, .08), entre(-.04, .12), entre(-.08, .08)));
      maderas.push(rama(horqueta, codo, .038, .022), rama(codo, c, .022, .006));
    }
    for (let j = 0; j < Math.round(9 * MENOS); j++) {
      const p = alAzar().multiplyScalar(.3).add(c), n = p.clone().normalize(); n.y += .35; n.normalize();
      const luz = THREE.MathUtils.clamp(.8 + p.y * .3 + (p.length() - .6) * .4 + entre(-.08, .08), .45, 1.15);   // adentro y abajo, más oscuro
      follaje.hoja(p, entre(.23, .32) * AGRANDE, n, luz);
    }
  });
  return { follaje: follaje.geometria(), ramas: mergeGeometries(maderas) };
}

// Tipa, en metros: tronco inclinado que se abre a ~4 m en ramas largas y retorcidas; +x es el lado de la calle
function tipa() {
  const follaje = follajeNuevo(), maderas = [];
  const pie = V(0, 0, 0), medio = V(entre(.2, .6), 2.4, entre(-.3, .3)), horqueta = V(entre(.9, 1.5), 4.4, entre(-.3, .3));
  maderas.push(rama(pie, medio, .62, .46, 9), rama(medio, horqueta, .46, .38, 9));
  // rama quebrada en tres tramos
  const brazo = (a, b, r0, r1) => {
    const torcer = () => V(entre(-.8, .8), entre(-.3, .9), entre(-.8, .8));
    const p = a.clone().lerp(b, .34).add(torcer()), s = a.clone().lerp(b, .68).add(torcer()), rm = (r0 + r1) / 2;
    maderas.push(rama(a, p, r0, rm, 6), rama(p, s, rm, r1, 6), rama(s, b, r1, .04));
    return s;
  };
  const penacho = (c, radio, cuantas) => {
    for (let j = 0; j < Math.round(cuantas * MENOS); j++) {
      const d = alAzar(), p = V(d.x * radio, d.y * radio * .55, d.z * radio).add(c);
      const n = V(d.x * .5, d.y * .5 + .8, d.z * .5).normalize();
      follaje.hoja(p, entre(.75, 1.15) * AGRANDE, n, THREE.MathUtils.clamp(.9 + d.y * .3 + entre(-.12, .12), .55, 1.2), 1);
    }
  };
  // [x, y, z] de la punta de cada brazo: los primeros van sobre la calle y son los que forman el techo
  for (const [x, y, z] of [[11.5, 11, -2.5], [9, 12.5, 4], [5, 14.5, -1], [1, 12, 5.5], [0, 12, -5.5], [-3.5, 10, .5]]) {
    const punta = V(x + entre(-1, 1), y + entre(-.8, .8), z + entre(-1, 1));
    const codo = brazo(horqueta, punta, .27, .11);
    const hijo = codo.clone().add(V(entre(-2, 2.5), entre(.8, 2.5), entre(-3, 3)));
    maderas.push(rama(codo, hijo, .09, .03));
    penacho(punta, entre(2.4, 3), 20); penacho(hijo, entre(1.8, 2.4), 12);
  }
  return { follaje: follaje.geometria(), ramas: mergeGeometries(maderas) };
}

const instancias = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; scene.add(m); return m; };
const tmp = new THREE.Object3D();
// reparte los árboles entre las formas y arma las mallas de hojas y de ramas de cada una
function sembrar(lista, formas, madera, ubicar) {
  formas.forEach(({ follaje, ramas }, f) => {
    const grupo = lista.filter((_, i) => i % formas.length === f);
    const hm = instancias(follaje, matHoja, grupo.length), rm = instancias(ramas, madera, grupo.length);
    hm.receiveShadow = true;
    grupo.forEach((a, i) => {
      ubicar(a); tmp.updateMatrix();
      hm.setMatrixAt(i, tmp.matrix); rm.setMatrixAt(i, tmp.matrix); hm.setColorAt(i, a.color);
    });
  });
}

// lista: { x, z, alto (del tronco), radio, achate, giro, color, hacia }
// Los que tienen "hacia" (+1 la calle queda al este, -1 al oeste) son las tipas de las avenidas
function plantTrees(lista) {
  const tipas = lista.filter(a => a.hacia), redondos = lista.filter(a => !a.hacia);

  const troncos = instancias(new THREE.CylinderGeometry(.19, .34, 1, 7, 1, true).translate(0, .5, 0), matMadera, redondos.length);
  redondos.forEach(({ x, z, alto, radio }, i) => {
    tmp.position.set(x, 0, z); tmp.rotation.set(0, 0, 0); tmp.scale.set(1.25, alto + radio * .05, 1.25); tmp.updateMatrix(); troncos.setMatrixAt(i, tmp.matrix);
  });
  sembrar(redondos, [copa(), copa(), copa()], matMadera, ({ x, z, alto, radio, achate, giro }) => {
    tmp.position.set(x, alto + radio * .7, z); tmp.rotation.set(0, giro, 0); tmp.scale.set(radio, radio * achate, radio);
  });

  // las hileras siguen alineadas; cambian un poco la forma, el tamaño y la apertura de cada una
  for (const a of tipas) a.color = new THREE.Color().setHSL(entre(.2, .255), entre(.42, .56), entre(.28, .37));
  sembrar(tipas, [tipa(), tipa(), tipa()], matTipa, ({ x, z, hacia }) => {
    const s = entre(.92, 1.12);
    tmp.position.set(x, 0, z); tmp.rotation.set(0, (hacia > 0 ? 0 : Math.PI) + entre(-.25, .25), 0); tmp.scale.set(s, s, s);
  });
}

// ---------- Bosque del parque ----------
// Visto desde arriba, el estadio está metido en un bosque: copas altas que se tocan, verdes oscuros y
// variados, cipreses y álamos que sobresalen, y algunos claros de césped. Son árboles livianos (pocas hojas
// grandes, sin ramas) porque se ven de lejos; más allá de LEJOS llevan todavía menos.
const LEJOS = 250;
// Copa de alto 1 (de y = 0 a 1) y radio ~1. perfil(t): radio a la altura t
function copaLiviana(hojasN, lado, perfil, bultos) {
  const f = follajeNuevo(), giro = azar() * 6;
  for (let i = 0; i < hojasN; i++) {
    const t = (i + azar()) / hojasN, a = i * 2.39996 + entre(-.3, .3);
    const r = perfil(t) * entre(.72, 1) * (1 + bultos * Math.sin(a * 3 + giro + t * 7));
    const n = V(Math.cos(a) * (.25 + r), (t - .35) * 1.5, Math.sin(a) * (.25 + r)).normalize();
    f.hoja(V(Math.cos(a) * r, t, Math.sin(a) * r), lado * entre(.8, 1.2), n, THREE.MathUtils.clamp(.5 + t * .55 + entre(-.1, .1), .45, 1.1));
  }
  return f.geometria();
}
const redonda = t => Math.sqrt(Math.max(0, 1 - (t * 1.75 - .8) ** 2)) * .85 + .05;
const ESPECIES = [
  // [probabilidad, perfil, bultos, tamaño de hoja, hojas de cerca, radio, alto de copa / radio, matiz, saturación, luz]
  { p: .74, perfil: redonda, bultos: .16, lado: .34, n: 74, radio: [4.6, 7.6], alto: [1.35, 1.8], h: [.235, .31], s: [.32, .5], l: [.2, .32], formas: 3 },
  { p: .12, perfil: t => .95 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .9 + .08)), .7), bultos: .08, lado: .42, n: 46, radio: [2, 3], alto: [6.5, 8.5], h: [.22, .27], s: [.38, .52], l: [.26, .36], formas: 1 },   // álamos
  { p: .14, perfil: t => .95 * (1 - t) + .06, bultos: .05, lado: .42, n: 46, radio: [2, 3], alto: [5.8, 7.6], h: [.3, .37], s: [.28, .42], l: [.14, .2], formas: 1 },   // cipreses
];
// ocupado(x, z): dónde no puede ir un árbol (calles, lago, estadio). fijos: { x, z } de los que ya están.
function plantForest(ocupado, extra = []) {
  const grupos = new Map(), troncos = [], paso0 = tactil ? 13 : 9.5;
  const poner = (x, z, escala, esp) => {
    const d = Math.hypot(x, z), cerca = d < LEJOS, radio = entre(...esp.radio) * escala, copaH = radio * entre(...esp.alto), pie = esp.alto[0] > 3 ? 1 : entre(2.2, 4);
    const clave = ESPECIES.indexOf(esp) * 10 + (azar() * esp.formas | 0) + (cerca ? 0 : 100);
    if (!grupos.has(clave)) grupos.set(clave, { esp, cerca, lista: [] });
    grupos.get(clave).lista.push({ x, z, radio, copaH, pie, giro: azar() * 6.3, color: new THREE.Color().setHSL(entre(...esp.h), entre(...esp.s), entre(...esp.l)) });
    if (cerca) troncos.push([x, z, pie + copaH * .35, radio * .055]);
  };
  const especie = () => { let k = azar(); return ESPECIES.find(e => (k -= e.p) < 0) || ESPECIES[0]; };
  // anillos cada vez más ralos y de copas más grandes a medida que se alejan
  for (const [r0, r1, k] of [[0, LEJOS, 1], [LEJOS, 460, 1.4], [460, 900, 2.1]]) {
    const paso = paso0 * k;
    for (let gx = -r1; gx < r1; gx += paso) for (let gz = -r1; gz < r1; gz += paso) {
      const x = gx + azar() * paso * .9, z = gz + azar() * paso * .9, d = Math.hypot(x, z), m = 4.5 * k, salto = azar();
      if (d < r0 || d >= r1 || salto < .06) continue;
      if ([[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].some(([a, b]) => ocupado(x + a, z + b))) continue;
      // claros de césped entre las arboledas
      if (Math.sin(x * .021 + 1.3) + Math.sin(z * .026 - x * .009) + Math.sin((x + z) * .013 + 4) > 1.55) continue;
      poner(x, z, 1 + (k - 1) * .75, especie());
    }
  }
  for (const [x, z, s, e = 0] of extra) poner(x + entre(-1, 1), z + entre(-1.5, 1.5), s, ESPECIES[e]);   // e: especie
  for (const { esp, cerca, lista } of grupos.values()) {
    const n = Math.round(esp.n * (cerca ? MENOS : .42)), geo = copaLiviana(n, esp.lado * (cerca ? AGRANDE : 1.4), esp.perfil, esp.bultos);
    // la hoja es cuadrada en metros aunque la copa sea alta: se achata acá lo que después estira la escala
    const alto = (esp.alto[0] + esp.alto[1]) / 2, pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 4) {
      const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2) + pos.getY(i + 3)) / 4;
      for (let j = i; j < i + 4; j++) pos.setY(j, cy + (pos.getY(j) - cy) / alto);
    }
    const m = instancias(geo, matHoja, lista.length);
    m.castShadow = m.receiveShadow = cerca;
    lista.forEach((a, i) => {
      tmp.position.set(a.x, a.pie, a.z); tmp.rotation.set(0, a.giro, 0); tmp.scale.set(a.radio, a.copaH, a.radio); tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix); m.setColorAt(i, a.color);
    });
  }
  const tm = instancias(new THREE.CylinderGeometry(.6, 1, 1, 5, 1, true).translate(0, .5, 0), matMadera, troncos.length);
  tm.castShadow = false;
  troncos.forEach(([x, z, h, r], i) => { tmp.position.set(x, 0, z); tmp.rotation.set(0, 0, 0); tmp.scale.set(r, h, r); tmp.updateMatrix(); tm.setMatrixAt(i, tmp.matrix); });
}

// ---------- Plantas del frente sobre Boulogne Sur Mer ----------
// Cerco tupido de enredadera a lo largo de z, con el borde de arriba desparejo
function enredadera(x, z0, z1, alto) {
  const f = follajeNuevo(), borde = z => alto + Math.sin(z * .9) * .22 + Math.sin(z * 2.3 + 1) * .14;
  for (let i = 0; i < (z1 - z0) * 75 * MENOS; i++) {
    const z = entre(z0, z1), t = azar(), y = .1 + t * borde(z), cara = azar() < .6 ? 1 : -1, panza = .55 * (1 - Math.abs(t - .45) * .8);
    f.hoja(V(x + cara * panza * entre(.8, 1.15), y, z), entre(.2, .32) * AGRANDE, V(cara, t > .85 ? 1.4 : .35, 0).normalize(), THREE.MathUtils.clamp(.5 + t * .5 + entre(-.12, .12), .4, 1.1));
  }
  const mat = matHoja.clone(); mat.color.setHSL(.29, .42, .2);
  const m = new THREE.Mesh(f.geometria(), mat); m.castShadow = m.receiveShadow = true; scene.add(m);
  // relleno oscuro, para que no se vea a través
  const r = new THREE.Mesh(new THREE.BoxGeometry(.7, alto - .3, z1 - z0 - .2), new THREE.MeshStandardMaterial({ color: 0x1c2a14, roughness: 1 }));
  r.position.set(x, (alto - .3) / 2, (z0 + z1) / 2); r.castShadow = true; scene.add(r);
}
// Palmera de abanico: tronco grueso y hojas arqueadas alrededor de la punta
function palmera(x, z, alto) {
  const pos = [], idx = [];
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996, sube = 1.1 - i / 34 * 1.7, l = entre(1.7, 2.2), c = Math.cos(a), s = Math.sin(a), k = pos.length / 3;
    for (let j = 0; j <= 5; j++) {
      const t = j / 5, r = l * t * Math.cos(sube * .7), y = l * t * Math.sin(sube) - t * t * .8, an = .34 * Math.sin(Math.PI * Math.min(1, t * .85 + .1));
      pos.push(c * r - s * an, y, s * r + c * an, c * r, y - .1, s * r, c * r + s * an, y, s * r - c * an);
      if (j) for (const o of [0, 1]) { const q = k + (j - 1) * 3 + o; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const h = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x5f7a3a, roughness: .8, side: THREE.DoubleSide })); h.position.set(x, alto, z); h.castShadow = true; scene.add(h);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(.24, .34, alto, 9).translate(0, alto / 2, 0), matMadera); t.position.set(x, 0, z); t.castShadow = true; scene.add(t);
}

export { enredadera, palmera, plantForest, plantTrees };

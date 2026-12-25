// El Stadium viejo, con velódromo (1925-1967), para historia.html. No tiene nada que ver con el modelo del estadio de hoy.
// Las medidas salen de ajustar una cámara a las fotos aéreas de 1925 y 1933 y a la del clásico de 1939 (los arcos dan la escala):
// la pista da unos 440 m de vuelta y 33° de peralte, contra los 450 m y 34° que dice el libro. Lo demás es aproximado.
// En metros: x al este, z al sur, y para arriba; el centro de la cancha es el origen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PISTA = { R: 38.5, W: 6.1, E: 41.8, D: 36.6, zc: -1.4, hc: 3.9, hs: 1 };
const CANCHA = { x: 33, z: 50.5 }, TRIB = { x0: -49.7, x1: -63, z: .9, l: 19.4, y0: 1.2, y1: 9.1, filas: 17 };
// de dónde se sacaron las tres fotos que calzan sobre el modelo: x, y, z, rumbo, inclinación, giro, foco en píxeles de la foto
export const FOTOS_3D = {
  'aerea-1925': { q: [154.688, 69.565, -253.986, -2.558, -.16656, -.04673, 1463.6], w: 738, h: 479 },
  'aerea-1933': { q: [-145.086, 120.075, 146.245, .83504, -.48124, -.19809, 822.07], w: 704, h: 410 },
  'clasico-1939': { q: [19.031, 4.505, -74.834, -2.51185, -.08305, -.04849, 1800.18], w: 912, h: 584 },
};

/* ---------- La pista ---------- */
// tabla del camino, pareja por largo de cuerda (a mitad del ancho). Arranca frente a la tribuna y va como se corría: dejando la cancha a la izquierda
const N = 900, camino = [];
export let LARGO = 0;
{
  const { R, W, E, D, zc } = PISTA, p = [], suave = k => { const e = Math.max(0, 1 - k / 18); return e * e * (3 - 2 * e); };
  const recta = (x, a, b) => { for (let i = 0; i < 800; i++) { const z = a + (b - a) * i / 800; p.push([x, z + zc, Math.sign(x), 0, suave(E - Math.abs(z))]); } };
  const curva = (a0, a1, s) => { for (let i = 0; i < 1600; i++) { const a = a0 + (a1 - a0) * i / 1600, c = Math.cos(a), n = Math.sin(a) * s; p.push([R * c, s * E + D * n + zc, c, n, 1]); } };
  recta(-R, 0, E); curva(Math.PI, 0, 1); recta(R, E, -E); curva(0, Math.PI, -1); recta(-R, -E, 0);
  const medio = q => [q[0] + q[2] * W / 2, q[1] + q[3] * W / 2], ac = [0];
  for (let i = 1; i <= p.length; i++) { const a = medio(p[i - 1]), b = medio(p[i % p.length]); ac.push(ac[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  LARGO = ac[p.length];
  for (let i = 0, j = 0; i < N; i++) { const s = LARGO * i / N; while (ac[j + 1] < s) j++; camino.push(p[j]); }
}
const alto = (u, e) => { const h = PISTA.hs + (PISTA.hc - PISTA.hs) * e; return h * (.9 * u + .1 * u * u); };
// un punto de la pista: s en metros desde la meta, u de 0 (adentro) a 1 (el borde de arriba)
export function enPista(s, u, o = {}) {
  const f = (((s / LARGO) % 1) + 1) % 1 * N, i = Math.floor(f) % N, k = f - Math.floor(f), a = camino[i], b = camino[(i + 1) % N], m = j => a[j] + (b[j] - a[j]) * k, W = PISTA.W;
  const ox = m(2), oz = m(3), e = m(4), h = PISTA.hs + (PISTA.hc - PISTA.hs) * e;
  const tx = b[0] - a[0] + (b[2] - a[2]) * W * u, tz = b[1] - a[1] + (b[3] - a[3]) * W * u, l = Math.hypot(tx, tz) || 1;
  return Object.assign(o, { x: m(0) + ox * W * u, z: m(1) + oz * W * u, y: alto(u, e) + .06, ox, oz, e, tx: tx / l, tz: tz / l, pend: h * (.9 + .2 * u) / W });
}

export function crearStadium(lienzo, { liviano = false } = {}) {
  const render = new THREE.WebGLRenderer({ canvas: lienzo, powerPreference: 'high-performance' });
  render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFSoftShadowMap;
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(45, 1, .3, 5200);
  escena.fog = new THREE.Fog(0xd9dde0, 260, 2600);
  let semilla = 1925; const az = () => (semilla = semilla * 16807 % 2147483647) / 2147483647, entre = (a, b) => a + (b - a) * az();
  const reloj = { value: 0 }, fiesta = { value: 0 };

  /* ---------- Materiales y piezas ---------- */
  const mate = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const saltarin = m => { m.onBeforeCompile = s => { s.uniforms.uT = reloj; s.uniforms.uF = fiesta; s.vertexShader = 'uniform float uT,uF;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      float fa = fract(sin(dot(instanceMatrix[3].xz, vec2(12.98,78.2)))*43758.5);
      transformed.y += uF * (.1 + .42*abs(sin(uT*(5.+fa*2.)+fa*6.28)));
      if (position.y > .9 && abs(position.x) > .2) transformed.y += uF * .5 * (position.y-.8);
    #endif`); }; return m; };
  const mColor = mate(0xffffff, { vertexColors: true }), mLiso = mate(0xffffff), mColorS = saltarin(mate(0xffffff, { vertexColors: true })), mLisoS = saltarin(mate(0xffffff));
  const mCem = mate(0xcfcdc6), mCemO = mate(0x9b9a95), mMad = mate(0x5b4a3a), mBlanco = mate(0xf4f4f0), mOsc = mate(0x26282c);
  const suelta = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }, junta = l => mergeGeometries(l.map(suelta));
  const pinta = (g, c) => { g = suelta(g); const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const caja = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const palo = (a, b, r, lados = 5) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), lados); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
  const poner = (g, m, padre = escena, sombra = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sombra; o.receiveShadow = true; padre.add(o); return o; };
  const tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const mancha = (g, w, h, n, tonos, r0, r1) => { for (let i = 0; i < n; i++) { g.fillStyle = tonos[Math.floor(az() * tonos.length)]; g.globalAlpha = entre(.05, .25); g.beginPath(); g.ellipse(az() * w, az() * h, entre(r0, r1), entre(r0, r1), az() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
  // lo que se construye: k de 0 a 1 lo hace crecer desde el piso
  const obras = {}, crece = (nombre, f) => { obras[nombre] = f; return f; };
  const grupo = nombre => { const g = new THREE.Group(); escena.add(g); crece(nombre, k => { g.visible = k > .004; g.scale.y = Math.max(.001, k); }); return g; };

  /* ---------- Cielo, luz y cerros ---------- */
  const cielo = { arriba: { value: new THREE.Color() }, abajo: { value: new THREE.Color() }, uN: { value: 0 }, uT: reloj };
  const domo = new THREE.Mesh(new THREE.SphereGeometry(4600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: cielo,
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 arriba,abajo; uniform float uN,uT; varying vec3 d;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(abajo,arriba,pow(y,.55));
        vec2 q=v.xz/(y+.12)*1.6+uT*.004; float nu=n(q)*.5+n(q*2.1)*.28+n(q*4.3)*.14+n(q*8.7)*.08;
        c=mix(c,mix(vec3(1.),abajo*1.6,uN),smoothstep(.52,.86,nu)*smoothstep(.02,.22,y)*mix(.75,.12,uN));
        vec2 e=floor(v.xz/(y+.35)*150.); c+=uN*step(.9965,h(e))*smoothstep(.05,.4,y)*h(e+3.)*.9; gl_FragColor=vec4(c,1.); }` }));
  domo.renderOrder = -10; escena.add(domo);
  const sol = new THREE.DirectionalLight(0xffffff, 2.6), hemi = new THREE.HemisphereLight(0xffffff, 0x8d8a7c, 1.6); sol.position.set(70, 120, -90); sol.castShadow = true;
  sol.shadow.mapSize.setScalar(liviano ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -95, right: 95, top: 125, bottom: -125, near: 10, far: 420 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .25;
  escena.add(sol, sol.target, hemi);
  {
    const cordon = (r, h, base, dientes, c, oeste) => { const n = 260, f = 7, pos = [], ix = []; for (let j = 0; j <= f; j++) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a), q = Math.sin(a * dientes) * .3 + Math.sin(a * dientes * 2.3 + 1) * .22 + Math.sin(a * dientes * 5.1 + 2) * .14 + Math.sin(a * dientes * 11.7) * .07, k = j / f, cae = oeste ? THREE.MathUtils.smoothstep(-x, -.15, .75) : 1, rr = r - (1 - k) * r * .22 + (j && j < f ? Math.sin(i * 2.1 + j * 7) * r * .012 : 0); pos.push(x * rr, base + k * h * (.62 + q) * cae + (j && j < f ? Math.sin(i * 3.7 + j * 5) * h * .035 : 0), Math.sin(a) * rr); if (j < f && i < n) { const o = j * (n + 1) + i; ix.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); const q = g.toNonIndexed(); q.computeVertexNormals(); poner(q, mate(c, { side: THREE.DoubleSide }), escena, false).receiveShadow = false; };
    cordon(1750, 170, -6, 7, 0x8b8678, true); cordon(3300, 640, -10, 5, 0xa3a7b2, true);
  }

  /* ---------- El parque ---------- */
  const tierra = tela(1024, 1024, (g, w, h) => { g.fillStyle = '#857f64'; g.fillRect(0, 0, w, h); mancha(g, w, h, 900, ['#6c7049', '#7b7a55', '#9c9374', '#5f6a40', '#a89f80'], 8, 70); mancha(g, w, h, 5000, ['#5a6339', '#b0a688', '#6c664a'], 1, 5); });
  tierra.wrapS = tierra.wrapT = THREE.RepeatWrapping; tierra.repeat.set(34, 34);
  poner(new THREE.PlaneGeometry(5200, 5200, 40, 40).rotateX(-Math.PI / 2), mate(0xffffff, { map: tierra }), escena, false);
  const camino2 = (x, z, w, l, ry, c = 0xc4beab) => { const m = poner(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).rotateY(ry), mate(c), escena, false); m.position.set(x, .05, z); return m; };
  camino2(74, 0, 13, 1500, 0); camino2(-88, 0, 7, 700, 0); camino2(-6, -124, 7, 160, Math.PI / 2 - .06); camino2(470, -40, 9, 760, Math.PI / 2 + .1);
  {
    const copa = (r, h, y, d, c) => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 9.1 + p.getY(i) * 7.3 + p.getZ(i) * 5.7) * .16; p.setXYZ(i, p.getX(i) * r * k, p.getY(i) * h * k + y, p.getZ(i) * r * k); } g.computeVertexNormals(); return pinta(g, c); };
    const alamo = [1, 0].map(d => junta2([copa(1.35, 6.4, 8.2, d, '#fff'), copa(.95, 4.4, 12.6, d, '#fff'), pinta(palo([0, 0, 0], [0, 4, 0], .2, 4), '#b9a88f')])), tipa = [1, 0].map(d => junta2([copa(4.4, 3.2, 6.6, d, '#fff'), copa(3, 2.6, 8.9, d, '#fff'), copa(2.4, 1.5, 1.2, 0, '#c9cdb8'), pinta(palo([0, 0, 0], [0, 5, 0], .35, 4), '#a8967c')]));
    function junta2(l) { return mergeGeometries(l); }
    const A = [], T = [], libre = (x, z) => !(Math.abs(x) < 62 && Math.abs(z) < 104) && !(x < -40 && x > -84 && Math.abs(z) < 60) && Math.abs(x - 74) > 11 && Math.abs(x + 88) > 7;
    for (let z = -330; z < 330; z += 6.5) { A.push([-80, z]); if (Math.abs(z) > 8) A.push([-96, z + 2]); if (z < 300) T.push([63 + 4, z * 1.1], [82, z * 1.1 + 4]); }
    const nT = liviano ? 1100 : 3000; for (let i = 0; i < nT; i++) { const x = -110 - Math.pow(az(), 1.3) * 620, z = entre(-560, 620); if (x > -210 && x < -120 && z > 90 && z < 260) continue; (az() < .45 ? A : T).push([x, z]); }
    for (let i = 0; i < (liviano ? 160 : 420); i++) T.push([112 + Math.floor(az() * 5) * 92 + (az() < .5 ? 0 : 44) + entre(-3, 3), entre(-440, 480)]);
    for (let i = 0; i < 260; i++) { const x = entre(-75, 330), z = az() < .5 ? entre(-460, -138) : entre(118, 460); if (x > 125 && az() < .5) continue; if (z < 0 && x < 170 && x > 40 && z > -300) { if (az() < .7) continue; } (az() < .5 ? A : T).push([x, z]); }
    for (const [x, z] of [[-55, 38], [-58, 44], [-54, -34], [-60, -42], [50, 96], [-46, 92]]) A.push([x, z]);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    for (const [geo, l, tonos] of [[alamo, A, [0x7f9058, 0x8d9c63, 0x6d804c]], [tipa, T, [0x6b8450, 0x7a925c, 0x5c7545]]]) {
      for (const lejos of [false, true]) { const v = l.filter(p => libre(...p) && (Math.hypot(p[0], p[1]) > 230) === lejos), im = new THREE.InstancedMesh(lejos ? geo[1] : geo[0], mColor, v.length);
      v.forEach(([x, z], i) => { const e = entre(.7, 1.25); im.setMatrixAt(i, m.compose(new THREE.Vector3(x + entre(-1, 1), 0, z + entre(-1, 1)), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), az() * 6), new THREE.Vector3(e, e * entre(.85, 1.2), e))); im.setColorAt(i, c.set(tonos[i % 3]).multiplyScalar(entre(.85, 1.15))); });
      im.castShadow = !liviano && !lejos; im.receiveShadow = !lejos; escena.add(im);
    } }
    // las casas del otro lado de Boulogne Sur Mer
    const casa = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), mLiso, 620); let n = 0;
    for (let bx = 0; bx < 5; bx++) for (let bz = -5; bz < 6; bz++) for (let i = 0; i < 12 && n < 620; i++) { const x = 104 + bx * 92 + (i % 2 ? 56 : 12) + entre(-6, 6), z = bz * 88 + (i >> 1) * 12.5 + entre(-2, 2); casa.setMatrixAt(n, m.compose(new THREE.Vector3(x, 0, z), q.identity(), new THREE.Vector3(entre(10, 20), entre(3.5, 6), entre(8, 11.5)))); casa.setColorAt(n++, c.set([0xd8d2c4, 0xbcb3a2, 0xe8e4da, 0xa89c8a][Math.floor(az() * 4)])); }
    casa.count = n; escena.add(casa);
    // el club de regatas, a la orilla del lago: se ve al fondo en la foto de 1925
    const reg = new THREE.Group(); reg.position.set(-285, 0, 300); reg.rotation.y = -.93; escena.add(reg);
    poner(junta([caja(58, 7, 9, 0, 3.5, 0), caja(9, 13, 9, 0, 6.5, 0), new THREE.ConeGeometry(7.5, 8, 4).rotateY(Math.PI / 4).translate(0, 17, 0), caja(74, 3, 2, 0, 1.5, 12)]), mBlanco, reg, false);
  }

  /* ---------- La cancha ---------- */
  const PXM = liviano ? 10 : 14, ladoX = CANCHA.x * 2 + 3, ladoZ = CANCHA.z * 2 + 3;
  let pastoCtx, limpio; const pastoTex = tela(Math.round(ladoX * PXM), Math.round(ladoZ * PXM), (g, w, h) => {
    pastoCtx = g; g.fillStyle = '#56713a'; g.fillRect(0, 0, w, h); mancha(g, w, h, 500, ['#486230', '#637d43', '#6f8450', '#7f8456'], 10, 70); mancha(g, w, h, 9000, ['#3f572a', '#7b9157'], 1, 3);
    for (const z of [4, h / PXM - 4]) { g.globalAlpha = .5; g.fillStyle = '#9b9068'; g.beginPath(); g.ellipse(w / 2, z * PXM, 5 * PXM, 3.4 * PXM, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    const X = v => (v + ladoX / 2) * PXM, Z = v => (v + ladoZ / 2) * PXM, H = CANCHA; g.strokeStyle = '#f0efe6'; g.lineWidth = .16 * PXM; g.strokeRect(X(-H.x), Z(-H.z), H.x * 2 * PXM, H.z * 2 * PXM);
    g.beginPath(); g.moveTo(X(-H.x), Z(0)); g.lineTo(X(H.x), Z(0)); g.stroke(); g.beginPath(); g.arc(X(0), Z(0), 9.15 * PXM, 0, 7); g.stroke();
    for (const s of [-1, 1]) for (const [a, b] of [[20.16, 16.5], [9.16, 5.5]]) g.strokeRect(X(-a), Math.min(Z(s * H.z), Z(s * (H.z - b))), a * 2 * PXM, b * PXM);
  });
  limpio = pastoCtx.getImageData(0, 0, pastoCtx.canvas.width, pastoCtx.canvas.height);
  const mPasto = mate(0xffffff, { map: pastoTex, transparent: true }), pasto = poner(new THREE.PlaneGeometry(ladoX, ladoZ).rotateX(-Math.PI / 2), mPasto, escena, false); pasto.position.y = .09;
  crece('pasto', k => { mPasto.opacity = k; pasto.visible = k > .01; });
  const arcos = grupo('arcos');
  { const red = tela(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 1.2; for (let i = 0; i <= w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }), mRed = new THREE.MeshBasicMaterial({ map: red, transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false }); red.wrapS = red.wrapT = THREE.RepeatWrapping; red.repeat.set(7, 3);
    for (const s of [-1, 1]) { const z = s * CANCHA.z; poner(junta([palo([-3.66, 0, z], [-3.66, 2.44, z], .07), palo([3.66, 0, z], [3.66, 2.44, z], .07), palo([-3.72, 2.44, z], [3.72, 2.44, z], .07)]), mBlanco, arcos); const f = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 3), mRed); f.position.set(0, 1.25, z + s * .95); f.rotation.x = s * -.62; arcos.add(f); } }

  /* ---------- El velódromo ---------- */
  const COL = 7, FIL = N / 2;
  { const pos = [], uv = [], ix = [], p = {};
    for (let i = 0; i <= FIL; i++) for (let j = 0; j <= COL; j++) { enPista(LARGO * i / FIL, j / COL, p); pos.push(p.x, p.y, p.z); uv.push(j / COL, LARGO * i / FIL / 24); if (i < FIL && j < COL) { const o = i * (COL + 1) + j; ix.push(o, o + COL + 1, o + 1, o + 1, o + COL + 1, o + COL + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const t = tela(256, 1024, (g, w, h) => { g.fillStyle = '#dcd9d0'; g.fillRect(0, 0, w, h); mancha(g, w, h, 260, ['#c5c1b6', '#eae8e1', '#b3afa3'], 6, 50); mancha(g, w, h, 1800, ['#a9a598', '#f3f1ea'], .6, 2); g.strokeStyle = 'rgba(80,76,68,.38)'; g.lineWidth = 1.5; for (let y = 0; y < h; y += h / 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = '#3a3c42'; g.fillRect(w * .2, 0, 6, h); g.fillRect(w * .4, 0, 6, h); });
    t.wrapT = THREE.RepeatWrapping; const pista = poner(g, mate(0xffffff, { map: t, side: THREE.DoubleSide }));
    // por afuera: tablas y postes que sostienen el peralte, y la baranda
    const wp = [], wi = []; for (let i = 0; i <= FIL; i++) { enPista(LARGO * i / FIL, 1, p); wp.push(p.x + p.ox * .05, p.y - .1, p.z + p.oz * .05, p.x + p.ox * .05, 0, p.z + p.oz * .05); if (i < FIL) { const o = i * 2; wi.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setIndex(wi); wg.computeVertexNormals(); const pared = poner(wg, mate(0x4b443b, { side: THREE.DoubleSide }));
    const nP = 156, postes = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, 1, .2).translate(0, .5, 0), mCem, nP), m = new THREE.Matrix4(), qu = new THREE.Quaternion(); for (let i = 0; i < nP; i++) { enPista(LARGO * i / nP, 1, p); postes.setMatrixAt(i, m.compose(new THREE.Vector3(p.x + p.ox * .45, 0, p.z + p.oz * .45), qu.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(p.ox, p.oz)), new THREE.Vector3(1, p.y + .95, 1))); } postes.castShadow = true; escena.add(postes);
    const bp = []; for (let i = 0; i < 400; i++) { enPista(LARGO * i / 400, 1, p); bp.push(new THREE.Vector3(p.x + p.ox * .45, p.y + .92, p.z + p.oz * .45)); } const bar = new THREE.CatmullRomCurve3(bp, true), baranda = poner(new THREE.TubeGeometry(bar, 500, .05, 4, true), mCem); const totB = baranda.geometry.index.count;
    // primero van los postes, después la pista, tramo por tramo
    crece('pista', k => { const a = Math.min(1, k * 1.6), b = Math.max(0, Math.min(1, (k - .12) / .88)), f = Math.round(FIL * b); postes.count = Math.round(nP * a); postes.visible = a > 0; pista.geometry.setDrawRange(0, f * COL * 6); pared.geometry.setDrawRange(0, f * 6); pista.visible = pared.visible = f > 0; baranda.visible = b > .02; baranda.geometry.setDrawRange(0, Math.floor(totB * b / 24) * 24); });
    // el piso de tierra de adentro
    const sh = new THREE.Shape(); for (let i = 0; i <= 200; i++) { enPista(LARGO * i / 200, 0, p); i ? sh.lineTo(p.x, -p.z) : sh.moveTo(p.x, -p.z); } const mT = mate(0x9d9274, { transparent: true }), piso = poner(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), mT, escena, false); piso.position.y = .06; crece('piso', k => { mT.opacity = k; piso.visible = k > .01; });
  }
  // el plano de Romero, trazado con cal en el terreno
  { const linea = [], p = {}, tramos = [Array.from({ length: 181 }, (_, i) => (enPista(LARGO * i / 180, 0, p), [p.x, p.z])), Array.from({ length: 181 }, (_, i) => (enPista(LARGO * i / 180, 1, p), [p.x, p.z]))], rec = (x0, z0, x1, z1) => { const r = []; for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]]) for (let i = 0; i < 12; i++) r.push([a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12]); r.push([x0, z0]); return r; };
    tramos.push(rec(-33, -50.5, 33, 50.5), [[-33, 0], [33, 0]], Array.from({ length: 33 }, (_, i) => [9.15 * Math.cos(i / 16 * Math.PI), 9.15 * Math.sin(i / 16 * Math.PI)]), rec(TRIB.x1, TRIB.z - TRIB.l, TRIB.x0, TRIB.z + TRIB.l), rec(-12, 57, 12, 69));
    for (const t of tramos) for (let i = 1; i < t.length; i++) { const [a, b] = [t[i - 1], t[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * .3, nz = (b[0] - a[0]) / l * .3; const v = [[a[0] + nx, a[1] + nz], [a[0] - nx, a[1] - nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz]]; for (const j of [0, 1, 2, 2, 1, 3]) linea.push(v[j][0], .14, v[j][1]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(linea, 3)); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, fog: false })); escena.add(o); const tot = linea.length / 18;
    crece('trazo', k => { o.visible = k > .004; g.setDrawRange(0, Math.round(tot * Math.min(1, k)) * 6); }); crece('trazoLuz', k => { o.material.opacity = k; }); }

  /* ---------- La tribuna oficial ---------- */
  const escalon = i => ({ x: TRIB.x0 + (TRIB.x1 - TRIB.x0) * i / TRIB.filas, y: TRIB.y0 + (TRIB.y1 - TRIB.y0) * i / TRIB.filas });
  { const g = grupo('tribuna'), s = new THREE.Shape(); s.moveTo(TRIB.x0, 0); for (let i = 0; i < TRIB.filas; i++) { const a = escalon(i), b = escalon(i + 1); s.lineTo(a.x, a.y); s.lineTo(b.x, a.y); } s.lineTo(TRIB.x1, 10.2); s.lineTo(TRIB.x1 - .3, 10.2); s.lineTo(TRIB.x1 - .3, 0);
    poner(new THREE.ExtrudeGeometry(s, { depth: TRIB.l * 2, bevelEnabled: false }).translate(0, 0, TRIB.z - TRIB.l), mCem, g);
    const L = TRIB.l, z = TRIB.z, d = []; for (const s of [-1, 1]) { d.push(caja(.9, 1, .1, -59.6, 5.6, z + s * L), caja(1.1, 2.1, .1, -61, 1.05, z + s * L), caja(.8, .8, .1, -57.4, 3.2, z + s * L)); } for (let i = -8; i <= 8; i++) d.push(caja(.1, 1.1, .8, TRIB.x1 - .3, 6, z + i * 2.2)); d.push(caja(2.2, .16, 1.6, -52.4, 1.9, z)); poner(junta(d), mOsc, g, false);
    const t = grupo('techo'), v = []; for (let i = -6; i <= 6; i++) v.push(palo([TRIB.x1 - .1, 8, z + i * L / 6.1], [TRIB.x1 - .1, 12.4, z + i * L / 6.1], .11), palo([-58.6, 6.2, z + i * L / 6.1], [-58.6, 13, z + i * L / 6.1], .09)); poner(junta(v), mOsc, t);
    const te = poner(new THREE.BoxGeometry(13.4, .28, L * 2 + 2.4), mate(0x77756f), t); te.position.set(-58.6, 13.15, z); te.rotation.z = .115;
    const as = grupo('asientos'), f = []; for (let i = 5; i < TRIB.filas - 1; i++) { const e = escalon(i), h = escalon(i + 1); for (const q of [-1, 0, 1]) f.push(caja(.34, .1, L * .6, (e.x + h.x) / 2, e.y + .42, z + q * L * .65)); } poner(junta(f), mate(0x2b47b0), as);
    // la casa de los Torres, con la luz prendida
    const luzCasa = new THREE.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: 0 }), ca = new THREE.Mesh(junta([caja(.92, 1.02, .16, -59.6, 5.6, z + L), caja(1.12, 2.12, .16, -61, 1.05, z + L), caja(.82, .82, .16, -57.4, 3.2, z + L)]), luzCasa); escena.add(ca); const foco = new THREE.PointLight(0xffc46b, 0, 26, 1.6); foco.position.set(-60, 2.4, z + L + 3); escena.add(foco);
    crece('casa', k => { ca.visible = k > .01; luzCasa.opacity = k; foco.intensity = 13 * k; }); }
  // los diez escalones del este
  { const g = grupo('este'), s = new THREE.Shape(); s.moveTo(46.4, 0); for (let i = 0; i < 10; i++) { s.lineTo(46.4 + i * .8, 1 + i * .42); s.lineTo(47.2 + i * .8, 1 + i * .42); } s.lineTo(54.4, 0); poner(new THREE.ExtrudeGeometry(s, { depth: 64, bevelEnabled: false }).translate(0, 0, -34), mCemO, g); }
  // el alambrado, con los postes doblados que se ven en 1939
  { const g = grupo('cerco'), l = [], X = CANCHA.x + 2.4, Z = CANCHA.z + 2.8; for (let z = -Z; z <= Z + .1; z += Z / 14) l.push([-X, z, Math.PI / 2], [X, z, -Math.PI / 2]); for (let x = -X + X / 6; x < X - .1; x += X / 6) l.push([x, -Z, 0], [x, Z, Math.PI]);
    const geo = junta([palo([0, 0, 0], [0, 1.9, 0], .05), palo([0, 1.9, 0], [0, 2.2, .1], .05), palo([0, 2.2, .1], [0, 2.32, .38], .05)]), im = new THREE.InstancedMesh(geo, mOsc, l.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(); l.forEach(([x, z, r], i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(1, 1, 1)))); im.castShadow = true; g.add(im);
    const h = []; for (const y of [.5, 1.1, 1.7]) h.push(palo([-X, y, -Z], [X, y, -Z], .014, 3), palo([-X, y, Z], [X, y, Z], .014, 3), palo([-X, y, -Z], [-X, y, Z], .014, 3), palo([X, y, -Z], [X, y, Z], .014, 3)); poner(junta(h), mOsc, g, false); }

  /* ---------- La gente ---------- */
  const PIEL = '#c49a7c', cuerpo = (jug, rayas) => { const r = [caja(.42, .62, .24, 0, 1.13, 0), caja(.1, .56, .12, -.27, 1.12, 0), caja(.1, .56, .12, .27, 1.12, 0)]; if (!rayas) return junta(r); const v = r.map(g => pinta(g, '#f2f2ee')); for (const x of [-.14, 0, .14]) v.push(pinta(caja(.07, .625, .25, x, 1.13, 0), '#15171c')); return mergeGeometries(v); };
  const resto = (jug, sombrero) => { const v = [pinta(new THREE.IcosahedronGeometry(.135, jug ? 1 : 0).translate(0, 1.6, 0), PIEL)], pier = jug ? PIEL : '#34343a'; for (const x of [-.1, .1]) v.push(pinta(caja(.14, .84, .16, x, .42, 0), pier)); if (jug) { v.push(pinta(caja(.38, .3, .27, 0, .74, 0), jug === 'negro' ? '#1b1d24' : '#f1f1ec')); for (const x of [-.1, .1]) v.push(pinta(caja(.155, .34, .18, x, .2, 0), '#20233a')); v.push(pinta(caja(.2, .1, .22, 0, 1.7, -.02), '#2b2019')); } if (sombrero) v.push(pinta(new THREE.CylinderGeometry(.24, .24, .03, 8).translate(0, 1.69, 0), '#cfc6b0'), pinta(new THREE.CylinderGeometry(.13, .14, .12, 6).translate(0, 1.76, 0), '#cfc6b0')); return mergeGeometries(v); };
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), V = new THREE.Vector3(), EJE = new THREE.Vector3(0, 1, 0), Cc = new THREE.Color();
  function gente(l, { jug, rayas, sombrero, escala = 1, salta, sombra } = {}) {
    const g = new THREE.Group(), A = new THREE.InstancedMesh(cuerpo(jug, rayas), rayas ? (salta ? mColorS : mColor) : (salta ? mLisoS : mLiso), l.length), B = new THREE.InstancedMesh(resto(jug, sombrero), salta ? mColorS : mColor, l.length), n = l.length;
    g.mover = (i, x, y, z, ry, e = escala) => { M4.compose(V.set(x, y, z), Q4.setFromAxisAngle(EJE, ry), g.esc.setScalar(e)); A.setMatrixAt(i, M4); B.setMatrixAt(i, M4); }; g.esc = new THREE.Vector3();
    l.forEach((p, i) => { g.mover(i, p[0], p[1], p[2], p[3], escala * entre(.93, 1.05)); if (!rayas) A.setColorAt(i, Cc.set(p[4] ?? 0xffffff)); });
    g.listo = () => { A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true; }; for (const o of [A, B]) { o.frustumCulled = false; o.castShadow = !!sombra; o.receiveShadow = true; g.add(o); } g.k = k => { A.count = B.count = Math.round(n * Math.min(1, k)); g.visible = A.count > 0; }; escena.add(g); return g;
  }
  const mezcla = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(az() * (i + 1));[l[i], l[j]] = [l[j], l[i]]; } return l; };
  const sacos = [0x2c2d33, 0x44423f, 0xe9e6dc, 0xd9d4c6, 0x6b6357, 0x8a8375, 0x22242a, 0xf3f1ea, 0x2b47b0], saco = () => sacos[Math.floor(az() * sacos.length)], azul = 0x2446b8;
  { const l = [], paso = liviano ? .82 : .6; for (let i = 0; i < TRIB.filas; i++) { const a = escalon(i), b = escalon(i + 1); for (let z = -TRIB.l + .5; z < TRIB.l - .4; z += paso) if (az() < .93) l.push([(a.x + b.x) / 2 + entre(-.1, .1), a.y, TRIB.z + z + entre(-.12, .12), Math.PI / 2 + entre(-.3, .3), saco()]); } const g = gente(mezcla(l), { salta: true }); crece('gente', g.k); }
  { const l = [], p = {}, n = liviano ? 420 : 900; for (let i = 0; i < n; i++) { enPista(az() * LARGO, 1, p); if (p.x < -40 && Math.abs(p.z) < 24) continue; const f = .5 + Math.floor(az() * 2) * .5; p.e > .8 ? l.push([p.x - p.ox * f, p.y - p.pend * f, p.z - p.oz * f, Math.atan2(-p.ox, -p.oz) + entre(-.4, .4), saco()]) : l.push([p.x + p.ox * (1 + f * 2), 0, p.z, Math.atan2(-p.ox, 0) + entre(-.3, .3), saco()]); } const g = gente(l, { sombrero: true, salta: true, sombra: !liviano }); crece('borde', g.k); }
  { const l = []; for (let i = 0; i < 260; i++) { const x = entre(-24, 24), f = Math.floor(az() * 7); if (f > 4 && x > 5 && x < 24) continue; l.push([x, 0, -55 - f * 1.5 + entre(-.3, .3), entre(-.4, .4), saco()]); } crece('fondo', gente(l, { sombrero: true, salta: true, sombra: true }).k); }
  { const l = []; for (let i = 0; i < 10; i++) for (let z = -33; z < 29; z += liviano ? .95 : .66) if (az() < .9) l.push([46.8 + i * .8, 1 + i * .42, z + entre(-.15, .15), -Math.PI / 2 + entre(-.3, .3), az() < .25 ? azul : saco()]); const g = gente(mezcla(l), { salta: true }); crece('esteGente', g.k); }

  /* ---------- Lo que pasa en cada época: cada uno mueve lo suyo mientras se ve ---------- */
  const vivos = [], vivo = (nombre, g, mover) => { let k0 = 0; crece(nombre, k => { k0 = k; (g.k || (v => { g.visible = v > .02; }))(k); }); vivos.push(t => { if (k0 > .02) mover?.(t, k0); }); };
  const P = {};
  // obreros, tierra y maderas
  { const g = grupo('obra'), v = []; for (let i = 0; i < 26; i++) { const a = az() * 7, r = entre(14, 30), s = i % 2 ? 1 : -1; const c = new THREE.ConeGeometry(entre(2, 5), entre(1, 2.6), 7).toNonIndexed(); v.push(c.translate(Math.cos(a) * r, .8, s * (60 + Math.sin(a) * 9))); } for (let i = 0; i < 5; i++) v.push(new THREE.ConeGeometry(entre(4, 7), entre(2.4, 4), 8).translate(entre(-70, -52), 1.4, entre(34, 66))); poner(junta(v), mate(0x9c8c69), g);
    const m = []; for (let i = 0; i < 90; i++) { const x = entre(-32, 32), z = (i % 2 ? 1 : -1) * entre(53, 70), a = entre(-.5, .5), l = entre(2, 4.5); m.push(caja(l, .1, .22, 0, 0, 0).rotateY(a + (i % 5 ? 0 : 1.4)).translate(x, .15 + (i % 4) * .1, z)); } poner(junta(m), mMad, g);
    const l = []; for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1; l.push([entre(-30, 30), 0, s * entre(52, 72), az() * 6, az() < .7 ? 0xece8dd : 0x5d574c]); } const o = gente(l, { sombrero: true, sombra: true }); vivo('obreros', o, t => { l.forEach((q, i) => { const b = Math.sin(t * .5 + i * 2.4), a = q[3] + (b > 0 ? 0 : Math.PI); o.mover(i, q[0] + Math.sin(q[3]) * Math.sin(t * .25 + i) * 2.5, 0, q[2] + Math.cos(q[3]) * Math.sin(t * .25 + i) * 2.5, a); }); o.listo(); }); }
  // el desfile de los clubes
  const mBand = mate(0xffffff, { side: THREE.DoubleSide });
  { const col = [0xf3f1ea, azul, 0xc9c5ba, 0x3a3a40, 0xf3f1ea, 0x8c8c90], n = 200, l = Array.from({ length: n }, (_, i) => [0, 0, 0, 0, col[Math.floor(i / 25) % 6]]), g = gente(l, { jug: true, sombra: true }), ban = [], marcha = (t, e) => ((t * 1.3 - e * 16) % 128 + 128) % 128 - 72; for (let i = 0; i < 8; i++) { const b = new THREE.Group(); poner(palo([0, 0, 0], [0, 3.6, 0], .035), mMad, b); const f = poner(new THREE.PlaneGeometry(1.7, 1.1, 8, 1).translate(.85, 3, 0), i % 6 === 1 ? mate(azul, { side: THREE.DoubleSide }) : mBand, b); b.f = f; g.add(b); ban.push(b); }
    vivo('desfile', g, t => { for (let i = 0; i < n; i++) { const e = Math.floor(i / 25), f = Math.floor(i % 25 / 3); enPista(marcha(t, e) - f * 1.5, .12 + (i % 3) * .22, P); g.mover(i, P.x, P.y + Math.abs(Math.sin(t * 4 + f)) * .05, P.z, Math.atan2(P.tx, P.tz)); } ban.forEach((b, e) => { enPista(marcha(t, e) + 3, .34, P); b.position.set(P.x, P.y, P.z); b.rotation.y = Math.atan2(P.tx, P.tz) + Math.PI / 2 + Math.sin(t * 2 + e) * .15; const p = b.f.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 5 - p.getX(i) * 3) * .12 * p.getX(i)); p.needsUpdate = true; }); g.listo(); }); }
  // bicicletas y la moto: van de frente a +z, con las ruedas en el piso
  const rueda = (r, z, t = .03) => [new THREE.TorusGeometry(r, t, 5, 18).rotateY(Math.PI / 2).translate(0, r + t, z), ...[0, 1, 2, 3].map(i => palo([0, r + t + r * Math.cos(i * .785), z + r * Math.sin(i * .785)], [0, r + t - r * Math.cos(i * .785), z - r * Math.sin(i * .785)], .007, 3))];
  const jinete = (ropa, a) => [pinta(caja(.36, .58, .24, 0, 0, 0).rotateX(a).translate(0, 1.24, .1), ropa), pinta(new THREE.IcosahedronGeometry(.135, 1).translate(0, 1.58, .1 + Math.sin(a) * .42), PIEL), pinta(new THREE.IcosahedronGeometry(.145, 1).scale(1, .7, 1.1).translate(0, 1.65, .08 + Math.sin(a) * .42), '#2c241d')];
  const bici = c => mergeGeometries([...rueda(.33, -.5), ...rueda(.33, .52)].map(g => pinta(g, '#1c1d21')).concat([palo([0, .36, -.5], [0, .95, -.18], .02), palo([0, .32, 0], [0, .95, -.18], .02), palo([0, .32, 0], [0, .9, .38], .02), palo([0, .92, -.18], [0, .92, .38], .02), palo([0, .36, .52], [0, .98, .38], .02), palo([0, .32, 0], [0, .36, -.5], .02), palo([-.2, .98, .45], [.2, .98, .45], .02)].map(g => pinta(g, '#50545c')), jinete(c, .95), [[-.09, .3], [.09, .05]].flatMap(([x, y]) => [pinta(palo([x, 1, -.12], [x, .75 + y * .3, .22], .07), '#1d1e24'), pinta(palo([x, .75 + y * .3, .22], [x, .2 + y, .03], .05), PIEL)]), [-1, 1].map(s => pinta(palo([s * .18, 1.42, .3], [s * .19, 1, .46], .045), c))));
  const alSuelo = (s, u, giro = 0, salto = 0, o = M4, cabeceo = 0) => { enPista(s, u, P); const f = V.set(P.tx, 0, P.tz).clone(), a = new THREE.Vector3(P.ox, P.pend, P.oz).normalize(), up = new THREE.Vector3().crossVectors(f, a); if (up.y < 0) up.negate(); up.applyAxisAngle(f, giro); const r = new THREE.Vector3().crossVectors(up, f).normalize(); if (cabeceo) { f.applyAxisAngle(r, cabeceo); up.applyAxisAngle(r, cabeceo); } return o.makeBasis(r, up, f).setPosition(P.x, P.y + salto, P.z); };
  { const n = 30, g = new THREE.Group(), tonos = ['#2446b8', '#e8e5db', '#23252b'], ms = tonos.map(c => { const m = new THREE.InstancedMesh(bici(c), mColor, n / 3); m.frustumCulled = false; m.castShadow = true; g.add(m); return m; }); escena.add(g);
    vivo('ciclistas', g, t => { for (let i = 0; i < n; i++) { ms[i % 3].setMatrixAt(Math.floor(i / 3), alSuelo(t * 11.5 - i % 6 * 3.1 - Math.floor(i / 6) * LARGO / 5 + Math.sin(t * .4 + i) * 1.4, .3 + .22 * Math.sin(i * 1.9 + t * .23) + (i % 4 === 3 ? .22 : 0), 0)); } ms.forEach(m => { m.instanceMatrix.needsUpdate = true; }); }); }
  const moto = new THREE.Mesh(mergeGeometries([...rueda(.36, -.66, .06), ...rueda(.36, .74, .06)].map(g => pinta(g, '#17181b')).concat([caja(.2, .34, .46, 0, .5, 0), caja(.16, .1, .6, 0, .34, -.35)].map(g => pinta(g, '#5d6067')), [pinta(new THREE.IcosahedronGeometry(1, 1).scale(.15, .13, .4).translate(0, .88, .2), '#2446b8'), pinta(caja(.24, .08, .36, 0, .84, -.32), '#33261b')], [palo([-.07, .42, .74], [-.07, 1.05, .5], .025), palo([.07, .42, .74], [.07, 1.05, .5], .025), palo([-.38, 1.08, .36], [.38, 1.08, .36], .02), palo([0, .42, -.66], [0, .85, -.3], .03), palo([.13, .35, .1], [.13, .32, -.95], .035)].map(g => pinta(g, '#3b3d43')), jinete('#3a3f52', .3).map(g => g.translate(0, .02, -.24)), [-1, 1].flatMap(s => [pinta(palo([s * .2, 1.42, -.1], [s * .34, 1.1, .34], .05), '#3a3f52'), pinta(palo([s * .13, .95, -.28], [s * .2, .82, .14], .08), '#8b8168'), pinta(palo([s * .2, .82, .14], [s * .17, .34, .04], .065), '#2d221a')]))), mColor);
  moto.castShadow = true; moto.matrixAutoUpdate = false; moto.visible = false; moto.frustumCulled = false; escena.add(moto);
  // la rampa de Gaudino, en la recta del este: s y ancho en la pista
  const RAMPA = { s: LARGO * .5 - 26, l: 6, h: 1.45, u0: .08, u1: .62 };
  { const g = grupo('rampa'), q = {}, a = {}, b = {}; enPista(RAMPA.s, RAMPA.u0, a); enPista(RAMPA.s, RAMPA.u1, b); enPista(RAMPA.s + RAMPA.l, RAMPA.u0, q); const c = enPista(RAMPA.s + RAMPA.l, RAMPA.u1, {}), H = RAMPA.h, e = [a, b, q, c].map(p => [p.x, p.y, p.z]), v = []; for (let i = 0; i < 7; i++) { const k = i / 6, A = e[0].map((n, j) => n + (e[1][j] - n) * k), B = e[2].map((n, j) => n + (e[3][j] - n) * k); v.push(palo(A, [B[0], B[1] + H, B[2]], .07)); if (i % 3 === 0) v.push(palo([B[0], B[1] + H, B[2]], B, .07), palo([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], [B[0], B[1] + H, B[2]], .05), palo(A, B, .05)); } for (let i = 0; i <= 14; i++) { const k = i / 14, m = (p, r) => p.map((n, j) => n + (r[j] - n) * k + (j === 1 ? H * k : 0)); v.push(palo(m(e[0], e[2]), m(e[1], e[3]), .12, 4)); } poner(junta(v), mate(0xd8c7a0), g); }
  let salto0 = 0; crece('salto', k => { salto0 = k; });
  vivos.push(t => { if (salto0 < .02) { if (!moto.libre) moto.visible = false; return; } if (moto.libre) return; moto.visible = true; const v = 15, T = 5.2, q = (t % T) / T * T, s = RAMPA.s - 24 + q * v, sub = s - RAMPA.s; let h = 0, c = 0; if (sub > 0 && sub < RAMPA.l) { h = RAMPA.h * sub / RAMPA.l; c = -.24; } else if (sub >= RAMPA.l) { const w = (sub - RAMPA.l) / v; h = Math.max(0, RAMPA.h + 5.2 * w - 6 * w * w); c = h > 0 ? -.24 + w * .38 : 0; } alSuelo(s, .35, 0, h, moto.matrix, c); });
  // básquet
  { const g = grupo('basquet'), Z = 63, piso = poner(new THREE.PlaneGeometry(26, 15).rotateX(-Math.PI / 2), mate(0x6b6a63), g, false); piso.position.set(0, .1, Z); const li = []; for (const [w, d, x, z] of [[24, .1, 0, -6.9], [24, .1, 0, 6.9], [.1, 13.8, -12, 0], [.1, 13.8, 12, 0], [.1, 13.8, 0, 0]]) li.push(caja(w, .03, d, x, .13, Z + z)); poner(junta(li), mBlanco, g, false);
    const v = [], ta = [], ar = []; for (const s of [-1, 1]) { v.push(palo([s * 13.6, 0, Z - 1], [s * 12.3, 3.9, Z - .6], .08), palo([s * 13.6, 0, Z + 1], [s * 12.3, 3.9, Z + .6], .08), palo([s * 14.4, 0, Z], [s * 12.3, 3.3, Z], .08)); ta.push(caja(.08, 1.2, 1.8, s * 12.1, 3.5, Z)); ar.push(new THREE.TorusGeometry(.23, .025, 5, 14).rotateX(Math.PI / 2).translate(s * 11.8, 3.05, Z)); } poner(junta(v), mMad, g); poner(junta(ta), mBlanco, g); poner(junta(ar), mOsc, g);
    const l = Array.from({ length: 10 }, (_, i) => [0, .1, Z, 0, i < 5 ? azul : 0xf1efe7]), j = gente(l, { jug: true, sombra: true }), pel = poner(new THREE.IcosahedronGeometry(.13, 2), mate(0x8a4a22), j);
    vivo('basqueteros', j, t => { const lado = Math.sin(t * .22), p = []; for (let i = 0; i < 10; i++) { const x = lado * 6.5 + Math.sin(t * .7 + i * 2.1) * 3.6, z = Z + Math.cos(t * .55 + i * 1.7) * 5.4; p.push([x, z]); j.mover(i, x, .1 + Math.max(0, Math.sin(t * 3 + i * 2)) * .12, z, Math.atan2((lado > 0 ? 12 : -12) - x, Z - z)); } const f = t / 1.4, a = p[Math.floor(f) * 3 % 5], b = p[(Math.floor(f) * 3 + 3) % 5], k = f % 1; pel.position.set(a[0] + (b[0] - a[0]) * k, 1.2 + Math.sin(k * Math.PI) * 1.9, a[1] + (b[1] - a[1]) * k); j.listo(); });
    const c = []; for (let i = 0; i < 330; i++) { const a = az() * 6.283, k = 1 + az() * .28; const x = Math.cos(a) * 15.5 * k, z = Z + Math.sin(a) * 9 * k; if (z < 53.4) continue; c.push([x, 0, z, Math.atan2(-x, Z - z), saco()]); } crece('basquetGente', gente(c, { sombrero: true, salta: true, sombra: !liviano }).k); }
  // el cabrito que cortaba el pasto: va adonde se toca y deja la marca
  const cabra = new THREE.Group(); { const n = '#1d1b1c', v = [pinta(new THREE.IcosahedronGeometry(1, 1).scale(.24, .27, .46).translate(0, .62, 0), n), pinta(new THREE.IcosahedronGeometry(1, 1).scale(.12, .15, .2).translate(0, .84, .56), n), pinta(palo([0, .7, .32], [0, .85, .52], .1), n), pinta(palo([-.05, .95, .5], [-.09, 1.16, .4], .02), '#cfc7b6'), pinta(palo([.05, .95, .5], [.09, 1.16, .4], .02), '#cfc7b6'), pinta(caja(.05, .12, .1, 0, .82, -.46), n)]; for (const [x, z] of [[-.13, .3], [.13, .3], [-.13, -.3], [.13, -.3]]) v.push(pinta(palo([x, .5, z], [x, 0, z], .045), n)); const m = poner(mergeGeometries(v), mColor, cabra); m.scale.setScalar(1.25); cabra.position.set(8, .09, 22); cabra.meta = new THREE.Vector3(8, 0, 22); escena.add(cabra); }
  { let cuadro = 0, x0 = 0, z0 = 0, tB = 0; vivo('cabra', cabra, t => { const dt = Math.min(.05, Math.max(0, t - tB)); tB = t; const dx = cabra.meta.x - cabra.position.x, dz = cabra.meta.z - cabra.position.z, d = Math.hypot(dx, dz);
      if (d > .15) { const a = Math.atan2(dx, dz); let g = a - cabra.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); cabra.rotation.y += g * Math.min(1, dt * 6); const v = Math.min(d, dt * 4.4); cabra.position.x += dx / d * v; cabra.position.z += dz / d * v; cabra.children[0].position.y = Math.abs(Math.sin(t * 13)) * .09; cabra.children[0].rotation.x = 0;
        const X = (cabra.position.x + ladoX / 2) * PXM, Z = (cabra.position.z + ladoZ / 2) * PXM; if (Math.hypot(X - x0, Z - z0) > PXM * .3) { pastoCtx.fillStyle = 'rgba(158,186,104,.5)'; pastoCtx.beginPath(); pastoCtx.arc(X, Z, PXM * .85, 0, 7); pastoCtx.fill(); x0 = X; z0 = Z; } if (++cuadro % 5 === 0) pastoTex.needsUpdate = true; }
      else { cabra.children[0].position.y = 0; cabra.children[0].rotation.x = .16 + Math.sin(t * 2.4) * .05; if (cabra.quieta !== true && Math.sin(t * .37) > .995) cabra.meta.set(cabra.position.x + entre(-5, 5), 0, Math.min(44, Math.max(6, cabra.position.z + entre(-5, 5)))); } }); }
  // bochas
  { const g = grupo('bochas'), Z = -92.5, v = [caja(24, .3, .1, 0, .15, Z - 2), caja(24, .3, .1, 0, .15, Z + 2), caja(.1, .3, 4, -12, .15, Z), caja(.1, .3, 4, 12, .15, Z)]; poner(junta(v), mMad, g); const p = poner(new THREE.PlaneGeometry(24, 4).rotateX(-Math.PI / 2), mate(0xc9bd9d), g, false); p.position.set(0, .08, Z);
    const b = [[4, .6], [4.6, -.4], [5.3, .2], [3.7, -.9], [5.8, .9]].map(([x, z]) => new THREE.IcosahedronGeometry(.11, 2).translate(x, .19, Z + z)); poner(junta(b), mate(0x4b2c20), g); const l = [[-6.4, 0, Z + .3, 1.57, 0xeeeae0], [-7.6, 0, Z + 1.2, 1.9, 0x2d2f36], [-5, 0, Z - 2.7, .9, 0xeeeae0], [-3.6, 0, Z - 2.8, .6, 0xd9d4c6], [6.8, 0, Z - 2.6, -.4, 0x494b52]], o = gente(l, { sombra: true, sombrero: true }), t0 = poner(new THREE.IcosahedronGeometry(.12, 2), mate(0x7b2a20), o); vivo('bocheros', o, t => { const k = t % 6 / 6; t0.position.set(-6 + Math.min(1, k * 1.7) * 9.6, .2 + Math.max(0, .7 - k * 5), Z + .1 + k * .3); }); }
  // un partido: cada uno anda por su zona y la pelota va de uno a otro
  const pelota = poner(new THREE.IcosahedronGeometry(.16, 2), mate(0xc58d4e)); pelota.scale.setScalar(1.25); pelota.visible = false;
  const base = [[0, 47], [-11, 34], [11, 34], [-20, 20], [0, 22], [20, 20], [-24, 3], [-11, 7], [0, 2], [11, 7], [24, 3]], locales = gente(base.map(() => [0, 0, 0, 0, azul]), { jug: true, sombra: true }), rayados = gente(base.map(() => [0, 0, 0, 0]), { jug: 'negro', rayas: true, sombra: true });
  let partido = 0, fila = 0, gol = -1, festeja = 0;
  // el gol de la última jugada: dónde está cada uno (1 los nuestros, -1 los rivales)
  const jugada = { 1: { 8: [3.7, -31.4], 7: [-8, -39], 9: [12, -40], 6: [-13, -31] }, [-1]: { 0: [.3, -49.4], 1: [-4.5, -43], 2: [7.4, -44], 5: [9.6, -36.5] } };
  const jugadaEn = ([x, z], eq, n) => { const g = Math.max(0, gol), k = 1 - Math.exp(-festeja * 1.1); if (eq < 0) return n ? [x, z] : [x - 1.7 * g, z]; const [hx, hz] = n === 8 ? [1, -38] : [1 + (n - 7.5) * 1.3, -37 - n % 2]; return [x + (hx - x) * k, z + (hz - z) * k]; };
  crece('partido', k => { partido = k; }); crece('fila', k => { fila = k; });
  vivos.push(t => {
    const k = Math.max(partido, fila); locales.k(k > .3 ? 1 : 0); rayados.k(k > .3 ? 1 : 0); pelota.visible = partido > .3 || gol >= 0; if (k <= .3) return;
    if (fila > partido) { for (let i = 0; i < 11; i++) { locales.mover(i, -7, .09, 2 + i * 1.15, -Math.PI / 2); rayados.mover(i, -7, .09, -3 - i * 1.15, -Math.PI / 2); } locales.listo(); rayados.listo(); return; }
    const f = t / 1.9, i0 = Math.floor(f), q = i0 => { const n = (i0 * 7 + 3) % 11; return [n, i0 % 5 < 3 ? 1 : -1]; }, donde = ([n, eq], T) => { const [x, z] = base[n]; return [x * eq + Math.sin(T * .31 + n * 1.7 + eq) * 5, (z * eq * .82) + Math.cos(T * .27 + n * 2.3) * 6]; };
    const a = donde(q(i0), t), b = donde(q(i0 + 1), t), h = f % 1, bx = a[0] + (b[0] - a[0]) * h, bz = a[1] + (b[1] - a[1]) * h; if (gol < 0) pelota.position.set(bx, .28 + Math.sin(h * Math.PI) * (i0 % 3) * 1.3, bz);
    for (let n = 0; n < 11; n++) for (const [g, eq] of [[locales, 1], [rayados, -1]]) { let [x, z] = donde([n, eq], t); const cerca = n && Math.hypot(bx - x, bz - z) < 11 ? .45 : 0; x += (bx - x) * cerca; z += (bz - z) * cerca; let y = .09 + Math.abs(Math.sin(t * 7 + n)) * .05, mx = bx, mz = bz; const K = est.penal || 0, L = K > .01 && jugada[eq][n]; if (L) { const [lx, lz] = jugadaEn(L, eq, n); x += (lx - x) * K; z += (lz - z) * K; mx = pelota.position.x; mz = pelota.position.z; y = .09 + (gol >= 1 && eq > 0 ? Math.abs(Math.sin(t * 9 + n)) * .45 : eq < 0 && !n ? Math.sin(Math.max(0, gol) * Math.PI) * .7 : 0); } else if (K > .5 && Math.hypot(x - 3, z + 36) < 17) x += x < 0 ? -12 * K : 16 * K; g.mover(n, x, y, z, Math.atan2(mx - x, mz - z)); } locales.listo(); rayados.listo();
  });
  // la fila de chicos de los Juegos Evita, la Jazz Casino
  { const l = []; for (let i = 0; i < 1200; i++) { const d = Math.floor(i / 60), x = -25 + (d % 5) * 11 + (i % 6) * 1.15, z = -36 + Math.floor(d / 5) * 19 + Math.floor(i % 60 / 6) * 1.25; l.push([x + entre(-.08, .08), .09, z, -Math.PI / 2 + entre(-.2, .2), az() < .82 ? 0xfaf9f4 : 0x9fb6de]); } crece('chicos', gente(mezcla(l), { escala: .76, salta: true }).k); }
  { const g = grupo('jazz'), X = -24; poner(junta([caja(6, 1, 13, X, .5, 1)]), mMad, g); poner(caja(.2, 4.6, 13.4, X + 3.1, 2.6, 1), mate(0x1b2a78), g); const v = []; for (const z of [-6.4, 8.4]) v.push(palo([X - 3, 0, z], [X - 3, 5.4, z], .07)); poner(junta(v), mOsc, g); const lu = []; for (let i = 0; i <= 16; i++) lu.push(new THREE.IcosahedronGeometry(.12, 1).translate(X - 3, 5.3 - Math.sin(i / 16 * Math.PI) * .7, -6.4 + i * .925)); for (let i = 0; i < 40; i++) lu.push(new THREE.IcosahedronGeometry(.12, 1).translate(X - 3 - i * .56, 5.2 - Math.sin(i % 20 / 20 * Math.PI) * .9, i % 2 ? -6.4 : 8.4)); const o = new THREE.Mesh(junta(lu), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); g.add(o);
    const l = Array.from({ length: 9 }, (_, i) => [X + (i % 2 ? .9 : -.8), 1, -4.4 + i * 1.35, -Math.PI / 2, 0xd9d4c6]), m = gente(l, { sombra: true }), br = [pinta(caja(1.2, .9, .7, X - .4, 1.5, 7.2), '#fff'), pinta(new THREE.CylinderGeometry(.5, .5, .4, 12).rotateZ(1.57).translate(X + .3, 1.6, 1), '#d9b36a'), pinta(new THREE.ConeGeometry(.16, .7, 8).rotateZ(1.2).translate(X - 1.3, 2.2, -3), '#d9a63a'), pinta(new THREE.ConeGeometry(.16, .7, 8).rotateZ(1.2).translate(X - 1.3, 2.2, -.4), '#d9a63a')]; poner(mergeGeometries(br), mColor, g); const pl = new THREE.PointLight(0xffd9a0, 0, 46, 1.4); pl.position.set(X - 5, 5, 1); escena.add(pl); vivo('musicos', m, (t, k) => { l.forEach((p, i) => m.mover(i, p[0], p[1] + Math.abs(Math.sin(t * 3.4 + i * .7)) * .08, p[2], p[3] + Math.sin(t * 1.7 + i) * .2)); m.listo(); pl.intensity = 110 * k; }); const cero = obras.musicos; crece('musicos', k => { cero(k); if (k <= .02) pl.intensity = 0; });
    const b = []; for (let i = 0; i < 420; i++) b.push([entre(-46, -29.5), .06, entre(-15, 17), Math.PI / 2 + entre(-.7, .7), [0xe9e6dc, 0x9fb6de, 0xd98f8f, 0x2c2d33, 0xe8d28a, azul][Math.floor(az() * 6)]]); crece('baile', gente(b, { salta: true }).k); }

  /* ---------- Las luces, la lluvia y los papelitos ---------- */
  const lampara = new THREE.MeshBasicMaterial({ color: 0x8b8d92 }), brillo = new THREE.SpriteMaterial({ map: tela(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,250,232,1)'); r.addColorStop(.18, 'rgba(255,244,214,.55)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0 }), focos = [];
  { const g = grupo('torres'); for (const [x, z] of [[-50, 34], [-50, -34], [56, 36], [56, -38]]) { const v = [], H = 21, a = 1.5, b = .55; for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) v.push(palo([x + i * a, 0, z + j * a], [x + i * b, H, z + j * b], .07, 4)); for (let k = 0; k < 9; k++) { const r = q => a + (b - a) * q / 9, y = q => H * q / 9, A = r(k), B = r(k + 1); for (const s of [-1, 1]) v.push(palo([x - A, y(k), z + s * A], [x + B, y(k + 1), z + s * B], .035, 3), palo([x + A, y(k), z + s * A], [x - B, y(k + 1), z + s * B], .035, 3), palo([x + s * A, y(k), z - A], [x + s * B, y(k + 1), z + B], .035, 3)); } poner(junta(v), mCemO, g);
      const c = new THREE.Group(); c.position.set(x, H + .9, z); c.lookAt(0, -12, 0); g.add(c); poner(caja(4.6, 2.2, .2, 0, 0, -.1), mOsc, c); const l = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) l.push(new THREE.CylinderGeometry(.36, .36, .12, 10).rotateX(Math.PI / 2).translate(-1.8 + i * .9, -.5 + j, .06)); c.add(new THREE.Mesh(junta(l), lampara)); const s = new THREE.Sprite(brillo); s.position.set(x * .985, H + .9, z * .985); s.scale.setScalar(15); g.add(s); const f = new THREE.SpotLight(0xfff3d8, 0, 170, .95, .7, 1.1); f.position.set(x, H, z); f.target.position.set(x * .1, 0, z * .35); escena.add(f, f.target); focos.push(f); } }
  const luces = { k: 0, meta: 0 };
  const lluvia = (() => { const n = 5000, p = new Float32Array(n * 6), f = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = entre(-60, 60), y = entre(0, 40), z = entre(-60, 60); p.set([x, y, z, x + .05, y + 1.1, z], i * 6); f.fill(entre(.8, 1.2), i * 2, i * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('f', new THREE.BufferAttribute(f, 1)); const o = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: reloj, uK: { value: 0 }, uC: { value: new THREE.Vector3() } }, vertexShader: 'uniform float uT;uniform vec3 uC;attribute float f;varying float a;void main(){vec3 p=position;float y0=p.y;float b=floor(y0/1.1);p.y=mod(y0-uT*26.*f,40.);p.xz+=uC.xz;vec4 v=modelViewMatrix*vec4(p,1.);a=smoothstep(70.,4.,-v.z);gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform float uK;varying float a;void main(){gl_FragColor=vec4(.82,.87,.95,a*uK*.5);}' })); o.frustumCulled = false; escena.add(o); crece('lluvia', k => { o.visible = k > .01; o.material.uniforms.uK.value = k; }); return o; })();
  const papel = (() => { const n = liviano ? 1600 : 3600, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(.17, .13), a = new Float32Array(n * 3), b = new Float32Array(n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); for (let i = 0; i < n; i++) { const este = az() < .3, e = az() * 15, r = este ? { x: 47 + az() * 7, y: 3 } : escalon(e); a.set([r.x, r.y + 2, este ? entre(-32, 28) : TRIB.z + entre(-19, 19)], i * 3); b.set([(este ? -1 : 1) * entre(1, 15), entre(3, 9), entre(-6, 6), az() * 6.28], i * 4); } g.setAttribute('o', new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute('v', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    const u = { uT: reloj, u0: { value: -99 }, uL: { value: 1 } }, o = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: `uniform float uT,u0;attribute vec3 o;attribute vec4 v;varying float l;void main(){float t=max(0.,uT-u0-fract(v.w*7.3)*1.4),q=1.-exp(-1.1*t);vec3 p=o+v.xyz*q*1.25;p.y-=(.9+fract(v.w*3.1)*.7)*t;p.x+=sin(t*2.+v.w)*.6;p.z+=cos(t*1.6+v.w*2.)*.6;float s=1.;if(p.y<.14){p.y=.14;s=0.;}float r=(t*5.+v.w*3.)*s;vec3 e=position;e=vec3(e.x,e.y*cos(r),e.y*sin(r));e=vec3(e.x*cos(v.w)-e.z*sin(v.w),e.y,e.x*sin(v.w)+e.z*cos(v.w));if(s<.5)e=e.xzy;l=.75+.25*cos(r);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+e*(uT-u0<0.?0.:1.),1.);}`, fragmentShader: 'uniform float uL;varying float l;void main(){gl_FragColor=vec4(vec3(.96,.96,.93)*l*uL,1.);}' })); o.frustumCulled = false; o.visible = false; escena.add(o); return { tirar() { u.u0.value = reloj.value; o.visible = true; }, mirar(l) { u.uL.value = l; if (o.visible && reloj.value - u.u0.value > 26) o.visible = false; } }; })();

  /* ---------- El año, parado atrás de los árboles ---------- */
  const lx = document.createElement('canvas'); lx.width = 1400; lx.height = 420; const anioTex = new THREE.CanvasTexture(lx); anioTex.colorSpace = THREE.SRGBColorSpace;
  const anio = new THREE.Mesh(new THREE.PlaneGeometry(1, .3).translate(0, .15, 0), new THREE.MeshBasicMaterial({ map: anioTex, transparent: true, fog: false, depthWrite: false })); anio.renderOrder = -5; escena.add(anio); let puesto = '';
  const escribir = v => { if (v === puesto) return; puesto = v; const g = lx.getContext('2d'); g.clearRect(0, 0, 1400, 420); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 560px Saira, sans-serif'; g.fontStretch = 'expanded'; const m = g.measureText(v), e = Math.min(1.25, 1360 / m.width); g.save(); g.translate(700, 412); g.scale(e, 1); g.fillText(v, 0, 0); g.restore(); anioTex.needsUpdate = true; };

  /* ---------- El color: las fotos de la época son grises, así que el mundo también. El azul entra en 1919; los demás, en 1950 ---------- */
  const lente = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: liviano ? 2 : 4 }), uP = { t: { value: lente.texture }, uColor: { value: 0 }, uAzul: { value: 0 }, uG: { value: 0 }, uR: { value: new THREE.Vector2() }, uE: { value: 1 } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: uP, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D t;uniform float uColor,uAzul,uG,uE;uniform vec2 uR;varying vec2 v;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){ vec3 c=texture2D(t,v).rgb*uE; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
        float g=dot(c,vec3(.3,.59,.11)), b=smoothstep(.1,.26,c.b-max(c.r,c.g*.98))*uAzul; vec3 gris=vec3(smoothstep(.0,.98,g)*.96); vec2 q=v*2.-1.; gris*=1.-.2*dot(q,q)*(1.-uColor);
        c=mix(gris,c,max(uColor,b)); c+=(h(v*uR+uG)-.5)*mix(.07,.015,uColor); gl_FragColor=vec4(c,1.); }` })), plana = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), otra = new THREE.Scene(); quad.frustumCulled = false; otra.add(quad);

  /* ---------- Manejo ---------- */
  const est = {}; let ancho = 1, altura = 1, dpr = 1;
  const dia = [new THREE.Color(0x3f74b8), new THREE.Color(0xd6e4ee)], tarde = [new THREE.Color(0x33466f), new THREE.Color(0xe7b98d)], noche = [new THREE.Color(0x060b24), new THREE.Color(0x1b2858)], C1 = new THREE.Color(), C2 = new THREE.Color();
  function estado(e) {
    for (const k in e) if (est[k] !== e[k]) { est[k] = e[k]; obras[k]?.(e[k]); }
    const n = est.noche || 0, d = est.tarde || 0; C1.copy(dia[0]).lerp(tarde[0], d).lerp(noche[0], n); C2.copy(dia[1]).lerp(tarde[1], d).lerp(noche[1], n);
    if ((est.lluvia || 0) > 0) { C1.lerp(new THREE.Color(0x747c86), est.lluvia * .85); C2.lerp(new THREE.Color(0xaab0b6), est.lluvia * .85); }
    const gris = (est.color || 0); for (const c of [C1, C2]) { const l = c.r * .3 + c.g * .59 + c.b * .11; c.lerp(new THREE.Color(l, l, l), 1 - gris); }
    cielo.arriba.value.copy(C1); cielo.abajo.value.copy(C2); cielo.uN.value = n; escena.fog.color.copy(C2);
    sol.intensity = 2.7 * (1 - n * .93) * (1 - d * .35) * (1 - (est.lluvia || 0) * .7); sol.color.set(0xfff4e0).lerp(new THREE.Color(0xffb878), d * (1 - n)).lerp(new THREE.Color(0x8ea6e8), n); sol.position.set(70 - 40 * d, 120 - 62 * d, -90 + 20 * d);
    hemi.intensity = 1.55 - 1.25 * n - .35 * d; hemi.color.set(0xffffff).lerp(new THREE.Color(0x6f86cc), n * .8); uP.uColor.value = gris; uP.uAzul.value = est.azul || 0;
  }
  const rayo = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt = new THREE.Vector3(), W3 = new THREE.Vector3();
  let golT = 0, golF = null;
  const api = {
    THREE, camara, escena, lienzo, moto, RAMPA, alSuelo, pelota, papel, luces, est, estado, reloj,
    medir(w, h, r) { ancho = w; altura = h; dpr = r; render.setPixelRatio(r); render.setSize(w, h, false); lente.setSize(Math.round(w * r), Math.round(h * r)); uP.uR.value.set(w, h); },
    // pose de cámara: posición, rumbo, foco en píxeles y dónde cae el centro
    encuadrar(p) { camara.position.copy(p.pos); camara.quaternion.copy(p.q); camara.fov = 2 * Math.atan(altura / 2 / p.f) * 180 / Math.PI; camara.aspect = ancho / altura; camara.setViewOffset(ancho, altura, ancho / 2 - p.px, altura / 2 - p.py, ancho, altura); camara.updateMatrixWorld(); },
    anio(v, op, f, px) { anio.visible = op > .01; if (!anio.visible) return; escribir(v); anio.material.opacity = op * (1 - .25 * (est.noche || 0)); anio.material.color.set(0xffffff).lerp(Cc.set(0x3550b4), est.noche || 0); const d = 640, w = Math.min(ancho * .94, altura * 1.28) * d / f, dir = camara.getWorldDirection(W3); dir.y = 0; dir.normalize(); const r = (ancho / 2 - px) * d / f; anio.position.set(camara.position.x + dir.x * d - dir.z * r, camara.position.y + d * .012, camara.position.z + dir.z * d + dir.x * r); anio.scale.set(w, w, 1); anio.rotation.y = Math.atan2(-dir.x, -dir.z); },
    piso(x, y) { rayo.setFromCamera({ x: x / ancho * 2 - 1, y: 1 - y / altura * 2 }, camara); return rayo.ray.intersectPlane(plano, pt); },
    llevarCabra(x, y) { const p = api.piso(x, y); if (!p || Math.abs(p.x) > CANCHA.x || Math.abs(p.z) > CANCHA.z) return false; cabra.meta.copy(p); cabra.quieta = true; return true; },
    pastoNuevo() { pastoCtx.putImageData(limpio, 0, 0); pastoTex.needsUpdate = true; },
    proyectar(x, y, z) { W3.set(x, y, z).project(camara); return W3.z > 1 ? null : [(W3.x + 1) / 2 * ancho, (1 - W3.y) / 2 * altura]; },
    // el gol de la última jugada, en el arco norte
    patear(alEntrar) { gol = 0; golT = reloj.value; golF = alEntrar; }, get pateando() { return gol >= 0; },
    fiesta(v) { fiesta.value = v; },
    cuadro(dt) {
      reloj.value += dt; const t = reloj.value; for (const f of vivos) f(t);
      luces.k += (luces.meta - luces.k) * (dt ? Math.min(1, dt * 5) : 1); const par = luces.meta && luces.k < .9 && Math.sin(t * 47) > .1 ? .45 : 1, k = luces.k * par * (est.torres || 0); lampara.color.setRGB(.3 + k * 6, .3 + k * 5.8, .32 + k * 5); brillo.opacity = k * (.35 + .65 * (est.noche || 0)); for (const f of focos) f.intensity = 520 * k * (est.noche || 0); papel.mirar(1 - (est.noche || 0) * (1 - luces.k) * .8);
      if (gol >= 0) { gol = Math.min(1, (t - golT) / .75); const g = gol; pelota.position.set(3 - 5.6 * g, .28 + 5.2 * g * (1 - g) + 1.5 * g, -33 - 18.6 * g); if (g >= 1 && golF) { golF(); golF = null; } festeja = Math.max(0, t - golT - .75); if (g >= 1) pelota.position.y = Math.max(.2, 1.78 - 5 * festeja * festeja); if (t - golT > 6) { gol = -1; festeja = 0; } } else if (est.penal > .5) { pelota.visible = true; pelota.position.set(3, .28, -33); }
      lluvia.material.uniforms.uC.value.copy(camara.position); domo.position.copy(camara.position); uP.uG.value = Math.floor(t * 14) % 97;
      render.setRenderTarget(lente); render.render(escena, camara); render.setRenderTarget(null); render.render(otra, plana);
    },
  };
  estado({ trazo: 0, trazoLuz: 0, obra: 0, obreros: 0, pista: 0, piso: 0, pasto: 0, arcos: 0, tribuna: 0, techo: 0, cerco: 0, gente: 0, borde: 0, fondo: 0, desfile: 0, salto: 0, rampa: 0, ciclistas: 0, basquet: 0, basqueteros: 0, basquetGente: 0, cabra: 0, casa: 0, bochas: 0, bocheros: 0, partido: 0, fila: 0, penal: 0, chicos: 0, jazz: 0, musicos: 0, baile: 0, torres: 0, asientos: 0, este: 0, esteGente: 0, lluvia: 0, noche: 0, tarde: 0, color: 0, azul: 0 });
  return api;
}

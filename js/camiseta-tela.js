// El estudio de fotos de las camisetas: pone la malla cosida (camisetas/moldes/, ver scripts/camisetas/coser.mjs) bajo una luz
// de softbox y acumula muestras, una luz con sombra por muestra, hasta que la tela queda como en una foto.
// Es el mismo de la página de la Bombonera. Qué va pintado encima lo decide js/camiseta3d.js.
import * as THREE from 'three';

const RAIZ = new URL('../camisetas/moldes/', import.meta.url);
const moldes = new Map();

export function cargarMolde(nombre) {
  if (!moldes.has(nombre)) moldes.set(nombre, (async () => {
    const r = await fetch(new URL(nombre + '.bin.gz', RAIZ));
    if (!r.ok) throw new Error('No está el molde ' + nombre);
    let b = await r.arrayBuffer();
    // algunos servidores ya lo mandan descomprimido
    if (new Uint8Array(b, 0, 2)[0] === 31 && new Uint8Array(b, 0, 2)[1] === 139) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const d = new DataView(b), nc = d.getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, nc)));
    const V = cab.v; let o = 4 + nc;
    const pos = new Float32Array(V * 3), uv = new Float32Array(V * 2), nor = new Float32Array(V * 3), parte = new Float32Array(V), idx = new Uint32Array(cab.i);
    for (let i = 0; i < V * 3; i++, o += 2) pos[i] = d.getInt16(o, true) / 300;
    for (let i = 0; i < V * 2; i++, o += 2) uv[i] = d.getInt16(o, true);
    for (let i = 0; i < V * 3; i++, o++) nor[i] = d.getInt8(o) / 127;
    for (let i = 0; i < V; i++, o++) { parte[i] = d.getUint8(o); const k = parte[i] === 2 ? 1 / 32767 : 1 / 300; uv[i * 2] *= k; uv[i * 2 + 1] *= k; }
    for (let i = 0; i < cab.i; i++, o += 4) idx[i] = d.getUint32(o, true);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('parte', new THREE.BufferAttribute(parte, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    // cuánto alejarse para que entre entera, con un poco de aire
    let x = 0, y0 = 1e9, y1 = -1e9; for (let i = 0; i < V; i++) { x = Math.max(x, Math.abs(pos[i * 3])); y0 = Math.min(y0, pos[i * 3 + 1]); y1 = Math.max(y1, pos[i * 3 + 1]); }
    const encuadre = { centro: (y0 + y1) / 2, x, y: (y1 - y0) / 2 };
    return { nombre, encuadre, geo: g, pos, uv, nor, parte, ...cab };
  })());
  return moldes.get(nombre);
}

/* ---------- Tramas de tela, dibujadas por cálculo ---------- */
const tramas = new Map();
export function trama(tipo) {
  if (tramas.has(tipo)) return tramas.get(tipo);
  const n = 128, d = new Uint8Array(n * n * 4), f = {
    // jersey: columnas de espigas
    punto: (u, v) => { const c = (u * 8) % 1, w = Math.abs(c - .5) * 2, k = (v * 8 + w * .55) % 1; return (.35 + .65 * Math.sin(Math.PI * k)) * (1 - .55 * w ** 3); },
    // piqué con agujeritos
    malla: (u, v) => { const a = u * 6, b = v * 6, p = (x, y) => { const X = x - Math.round(x), Y = y - Math.round(y); return X * X + Y * Y; }; const q = Math.min(p(a, b), p(a + .5, b + .5)); return Math.min(1, .15 + q * 11); },
    // interlock brillante de los ochenta
    brillo: (u, v) => { const c = (u * 10) % 1; return .55 + .45 * Math.sin(Math.PI * c) * (.8 + .2 * Math.sin(v * Math.PI * 20)); },
    // algodón y lana: hilos cruzados e irregulares
    algodon: (u, v) => { const s = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); }; const x = u * 10, y = v * 10, i = Math.floor(x), j = Math.floor(y), t = (i + j) & 1; const h = t ? Math.sin(Math.PI * (x % 1)) : Math.sin(Math.PI * (y % 1)); return .25 + .6 * h * (.75 + .25 * s(i, j)) + .15 * s(Math.floor(u * n), Math.floor(v * n)); },
    // panal moderno
    panal: (u, v) => { const x = u * 6, y = v * 6 * 1.0, a = Math.abs((x + Math.floor(y) * .5) % 1 - .5) * 2, b = Math.abs(y % 1 - .5) * 2; return .3 + .7 * Math.min(1, Math.max(a, b * .9) ** 2 * 1.2); },
  }[tipo];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const h = Math.max(0, Math.min(1, f((i + .5) / n, (j + .5) / n))) * 255, k = (j * n + i) * 4; d[k] = d[k + 1] = d[k + 2] = h; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  tramas.set(tipo, t); return t;
}

const VERT = `
attribute float parte; varying vec3 vP, vN; varying vec2 vU; varying float vParte;
void main(){ vP=position; vN=normal; vU=uv; vParte=parte; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const FRAG = `
uniform sampler2D tFrente,tAtras,tSolapa,tRelieve,tTrama; uniform highp sampler2D tSombra; uniform mat4 mSombra;
uniform vec4 caja; uniform vec2 pasoRel; uniform vec3 luz,colLuz,ojo,interior,etiqueta; uniform float brillo,fibra,escTrama,fTrama,traslucida,hayEtiqueta,altoSolapa,largoSolapa,esAcc; uniform vec3 colAcc;
varying vec3 vP,vN; varying vec2 vU; varying float vParte;
const float PI=3.14159265;
vec2 aTex(vec2 u){ return vec2((u.x-caja.x)/caja.z,(u.y-caja.y)/caja.w); }
float ggx(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d); }
float vis(float nl,float nv,float a){ float k=(a+1.)*(a+1.)/8.; return 1./(4.*(nl*(1.-k)+k)*(nv*(1.-k)+k)); }
float felpa(float nh,float r){ float i=1./r,s=1.-nh*nh; return (2.+i)*pow(max(s,1e-4),i*.5)/(2.*PI); }
void main(){
  bool dentro=!gl_FrontFacing; vec3 N=normalize(vN),V=normalize(ojo-vP); bool sol=vParte>1.5&&esAcc<.5;
  vec3 col; float vinilo=0.; float hx=0.,hy=0.;
  vec3 dpx=dFdx(vP),dpy=dFdy(vP); vec2 ucm=sol?vec2(vU.x*largoSolapa,vU.y*altoSolapa):vU; vec2 dux=dFdx(ucm),duy=dFdy(ucm);
  float px=length(dFdx(vP))+length(dFdy(vP));
  if(esAcc>.5){ col=colAcc; vinilo=.4; }
  else {
    vec2 t=aTex(vU);
    if(sol) col=texture2D(tSolapa,vec2(vU.x,vU.y)).rgb;
    else if(vParte<.5){ vec4 c=texture2D(tFrente,t); col=c.rgb; }
    else col=texture2D(tAtras,t).rgb;
    if(dentro&&!sol){ col=interior; vinilo=0.;
      if(hayEtiqueta>.5&&vParte>.5){ vec2 e=vec2(vU.x,vU.y+4.6); if(abs(e.x)<2.9&&abs(e.y)<1.9){ col=etiqueta; if(abs(e.y-.35)<.45&&abs(e.x)<1.7) col=mix(etiqueta,interior,.75); if(abs(e.y+.85)<.16&&abs(e.x)<1.1) col=mix(etiqueta,interior,.6);} } }
    // relieve: costuras, escudo bordado, ribetes; y la trama de la tela
    if(vParte<.5&&!dentro){ vec4 r=texture2D(tRelieve,t); vinilo=r.g; float a=texture2D(tRelieve,t+vec2(pasoRel.x,0.)).r,b=texture2D(tRelieve,t+vec2(0.,pasoRel.y)).r; hx=(a-r.r)*.55/(pasoRel.x*caja.z); hy=(b-r.r)*.55/(pasoRel.y*caja.w); }
    float e=.01,k=escTrama; vec2 q=ucm*k; float h0=texture2D(tTrama,q).r; float am=fTrama*(1.-vinilo*.85)*(sol?.8:1.);
    hx+=(texture2D(tTrama,q+vec2(e,0.)).r-h0)/(e/k)*am; hy+=(texture2D(tTrama,q+vec2(0.,e)).r-h0)/(e/k)*am;
    col*=mix(1.,.86+.22*h0,(1.-vinilo)*min(1.,fTrama*60.));
  }
  // marco tangente a partir de las derivadas
  vec3 r1=cross(dpy,N),r2=cross(N,dpx); vec3 T=r1*dux.x+r2*duy.x,B=r1*dux.y+r2*duy.y; float inv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));
  if(esAcc<.5) N=normalize(N-(T*hx+B*hy)*inv);
  vec3 Ng=normalize(vN); if(dentro){ N=-N; Ng=-Ng; }
  vec3 L=luz; float nl=dot(N,L),ng=dot(Ng,L),nv=max(dot(N,V),.04);
  // sombra propia
  float visi=1.; vec4 s=mSombra*vec4(vP+Ng*(.10+.32*(1.-abs(ng)))*(ng>0.?1.:-1.),1.); vec3 sc=s.xyz*.5+.5; float dz=texture2D(tSombra,sc.xy).r; visi=sc.z-.0009>dz?0.:1.;
  vec3 H=normalize(L+V); float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);
  float d=max(nl,0.)*step(0.,ng+.15), a=mix(brillo,.34,vinilo); a*=a;
  vec3 dif=col/PI*d*.96;
  // luz que atraviesa la tela fina
  dif+=col*col/PI*max(-nl,0.)*traslucida;
  float F=.04+.96*pow(1.-vh,5.); float esp=ggx(nh,a)*vis(max(d,.001),nv,sqrt(a))*F*d;
  vec3 fel=mix(vec3(dot(col,vec3(.3,.6,.1))),vec3(1.),.35)*mix(col,vec3(1.),.4)*felpa(nh,.45)/(4.*(max(d,.001)+nv-max(d,.001)*nv))*d*fibra*(1.-vinilo);
  vec3 luzT=(dif+vec3(esp)+fel)*visi;
  // rebote entre pliegues
  luzT+=col*(.045+.16*col)*(1.-visi*step(0.,nl))/PI;
  gl_FragColor=vec4(luzT*colLuz*PI,1.);
}`;
const VERT_P = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;

export class Estudio {
  constructor(lienzo, { ancho = 1000, alto = 1000, sombra = 2048 } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.fino = r.extensions.has('EXT_color_buffer_float');
    if (!this.fino && !r.extensions.has('EXT_color_buffer_half_float')) { r.dispose(); throw new Error('la placa no acumula en coma flotante'); }
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.setClearColor(0, 0);
    this.cam = new THREE.PerspectiveCamera(17, ancho / alto, 100, 500);
    this.escena = new THREE.Scene(); this.grupo = new THREE.Group(); this.escena.add(this.grupo);
    this.camS = new THREE.OrthographicCamera(-52, 52, 52, -52, 10, 230);
    this.rtS = new THREE.WebGLRenderTarget(sombra, sombra, { depthTexture: new THREE.DepthTexture(sombra, sombra, THREE.UnsignedIntType) });
    this.matS = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.esQ = new THREE.Scene(); this.esQ.add(this.quad); this.quad.frustumCulled = false; this.camQ = new THREE.Camera();
    this.mMezcla = new THREE.ShaderMaterial({ vertexShader: VERT_P, fragmentShader: `uniform sampler2D a,b; uniform float k; varying vec2 v; void main(){ gl_FragColor=mix(texture2D(a,v),texture2D(b,v),k); }`, uniforms: { a: { value: null }, b: { value: null }, k: { value: 1 } }, depthTest: false, depthWrite: false });
    this.mFinal = new THREE.ShaderMaterial({ vertexShader: VERT_P, uniforms: { a: { value: null }, expo: { value: 1 } }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending,
      fragmentShader: `uniform sampler2D a; uniform float expo; varying vec2 v; vec3 s(vec3 c){ return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); } void main(){ vec4 c=texture2D(a,v); vec3 q=c.a>0.?c.rgb/c.a*expo:vec3(0.); q=mix(q,1.-(1.-.8)*exp(-(q-.8)/(1.-.8)),step(.8,q)); gl_FragColor=vec4(s(q)*c.a,c.a); }` });
    const u = (value) => ({ value });
    this.uni = { tFrente: u(null), tAtras: u(null), tSolapa: u(null), tRelieve: u(null), tTrama: u(null), tSombra: u(this.rtS.depthTexture), mSombra: u(new THREE.Matrix4()), caja: u(new THREE.Vector4()), pasoRel: u(new THREE.Vector2()), luz: u(new THREE.Vector3()), colLuz: u(new THREE.Vector3()), ojo: u(new THREE.Vector3()), interior: u(new THREE.Color()), etiqueta: u(new THREE.Color(.85, .85, .85)), brillo: u(.6), fibra: u(.2), escTrama: u(1), fTrama: u(.01), traslucida: u(.05), hayEtiqueta: u(1), altoSolapa: u(1), largoSolapa: u(1), esAcc: u(0), colAcc: u(new THREE.Color()) };
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uni, side: THREE.DoubleSide });
    this.mallas = []; this.giro = 0; this.cabeceo = 0; this.zoom = 1; this.n = 0;
    this.medida(ancho, alto);
  }
  medida(w, h) {
    this.w = w; this.h = h; this.r.setSize(w, h, false);
    for (const k of ['rt', 'A', 'B']) this[k]?.dispose();
    const o = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.rt = new THREE.WebGLRenderTarget(w, h, o); this.A = new THREE.WebGLRenderTarget(w, h, { ...o, type: this.fino ? THREE.FloatType : THREE.HalfFloatType, depthBuffer: false }); this.B = this.A.clone(); this.n = 0;
  }
  vestir(molde, est) {
    for (const m of this.mallas) { this.grupo.remove(m); if (m.userData.acc) { m.geometry.dispose(); m.material.dispose(); } }
    this.mallas = []; this.encuadre = molde.encuadre; const U = this.uni, tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
    for (const k of ['tFrente', 'tAtras', 'tSolapa', 'tRelieve']) U[k].value?.dispose();
    U.tFrente.value = tex(est.frente, true); U.tAtras.value = tex(est.atras, true); U.tSolapa.value = est.solapa ? tex(est.solapa, true) : null; U.tRelieve.value = tex(est.relieve);
    const c = est.caja; U.caja.value.set(c.x, c.y, c.w, c.h); U.pasoRel.value.set(1.3 / est.relieve.width, 1.3 / est.relieve.height);
    const t = est.tela; U.tTrama.value = trama(t.trama); U.escTrama.value = 1 / t.paso; U.fTrama.value = t.fuerza; U.brillo.value = t.aspereza; U.fibra.value = t.fibra; U.traslucida.value = t.traslucida ?? .05;
    U.interior.value.set(est.interior); U.hayEtiqueta.value = est.etiqueta ? 1 : 0; if (est.etiqueta) U.etiqueta.value.set(est.etiqueta);
    U.altoSolapa.value = molde.solapa?.alto || 1; U.largoSolapa.value = molde.solapa?.largo || 1;
    const poner = (g, m, acc) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.acc = acc; this.grupo.add(o); this.mallas.push(o); };
    // la solapa va al final del índice: sin cuello, no se dibuja
    const total = molde.geo.index.count, sinCuello = est.sinSolapa && molde.solapa ? total - 240 * 26 * 6 : total;
    molde.geo.setDrawRange(0, sinCuello);
    poner(molde.geo, this.mat);
    for (const a of est.accesorios || []) for (const g of accesorio(molde, a)) {
      const m = this.mat.clone(); m.uniforms = { ...U, esAcc: { value: 1 }, colAcc: { value: new THREE.Color(a.color) } }; poner(g, m, true);
    }
    this.n = 0;
  }
  encuadrar() {
    const c = this.cam, cy = this.centro ?? this.encuadre.centro, d = Math.max(this.encuadre.y, this.encuadre.x / (this.w / this.h)) / .1385 / this.zoom + 13, g = this.giro, e = this.cabeceo;
    c.aspect = this.w / this.h; c.position.set(Math.sin(g) * Math.cos(e) * d, cy + Math.sin(e) * d, Math.cos(g) * Math.cos(e) * d); c.lookAt(0, cy, 0); c.near = Math.max(5, d - 90); c.far = d + 90; c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.uni.ojo.value.copy(c.position);
  }
  // Una muestra: una luz del estudio, su sombra y la camiseta
  muestra(i) {
    const h = (n, b) => { let f = 1, r = 0; while (n > 0) { f /= b; r += f * (n % b); n = Math.floor(n / b); } return r; };
    const a = h(i + 1, 2), b = h(i + 1, 3), s = h(i + 1, 5), L = this.uni.luz.value, C = this.uni.colLuz.value;
    const cono = (x, y, z, ab) => { const e = new THREE.Vector3(x, y, z).normalize(), u = new THREE.Vector3(0, 1, 0).cross(e).normalize(), w = e.clone().cross(u), r = Math.sqrt(a) * ab, f = b * Math.PI * 2; L.copy(e).addScaledVector(u, Math.cos(f) * r).addScaledVector(w, Math.sin(f) * r).normalize(); };
    if (s < .5) { cono(-1, .8, .5, .4); C.set(2.35, 2.32, 2.27); }
    else if (s < .66) { cono(.9, .05, .85, .5); C.set(1.05, 1.08, 1.14); }
    else if (s < .93) { const y = a * 1.35 - .35, f = b * Math.PI * 2, r = Math.sqrt(Math.max(0, 1 - y * y)); L.set(Math.cos(f) * r, y, Math.sin(f) * r); if (L.z < -.2) L.z *= -1; C.setScalar(1.12); }
    else { cono(b < .5 ? -.7 : .7, .75, -.75, .3); C.set(1.5, 1.52, 1.6); }
    // la luz gira con la cámara: el estudio es fijo y gira la camiseta
    L.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.giro);
    const cs = this.camS, cy = this.encuadre.centro; cs.position.set(L.x * 120, cy + L.y * 120, L.z * 120); cs.up.set(0, Math.abs(L.y) > .95 ? 0 : 1, Math.abs(L.y) > .95 ? 1 : 0); cs.lookAt(0, cy, 0); cs.updateMatrixWorld(); cs.updateProjectionMatrix();
    this.uni.mSombra.value.multiplyMatrices(cs.projectionMatrix, cs.matrixWorldInverse);
    const r = this.r; this.escena.overrideMaterial = this.matS; r.setRenderTarget(this.rtS); r.clear(); r.render(this.escena, cs); this.escena.overrideMaterial = null;
    this.cam.setViewOffset(this.w, this.h, h(i + 1, 7) - .5, h(i + 1, 11) - .5, this.w, this.h);
    r.setRenderTarget(this.rt); r.clear(); r.render(this.escena, this.cam); this.cam.clearViewOffset();
  }
  acumular(k = 1) {
    if (!this.n) this.encuadrar();
    for (let i = 0; i < k; i++) {
      this.muestra(this.n); const u = this.mMezcla.uniforms; u.a.value = this.A.texture; u.b.value = this.rt.texture; u.k.value = 1 / (this.n + 1);
      this.quad.material = this.mMezcla; this.r.setRenderTarget(this.B); this.r.render(this.esQ, this.camQ); [this.A, this.B] = [this.B, this.A]; this.n++;
    }
    this.mFinal.uniforms.a.value = this.A.texture; this.quad.material = this.mFinal; this.r.setRenderTarget(null); this.r.clear(); this.r.render(this.esQ, this.camQ);
  }
  desechar() { for (const m of this.mallas) if (m.userData.acc) m.geometry.dispose(); for (const k of ['rt', 'A', 'B', 'rtS']) this[k].dispose(); this.r.dispose(); }
}

/* ---------- Botones y cordones ---------- */
function enTela(m, x, y, parte = 0) { // punto y normal de la tela más cercanos a una coordenada del molde
  let d = 1e9, k = 0; for (let i = 0; i < m.v; i++) if (m.parte[i] === parte) { const e = (m.uv[i * 2] - x) ** 2 + (m.uv[i * 2 + 1] - y) ** 2; if (e < d) { d = e; k = i; } }
  return { p: new THREE.Vector3().fromArray(m.pos, k * 3), n: new THREE.Vector3().fromArray(m.nor, k * 3) };
}
function preparar(g) { const n = g.attributes.position.count; g.setAttribute('parte', new THREE.BufferAttribute(new Float32Array(n), 1)); return g; }
function accesorio(m, a) {
  if (a.tipo === 'boton') return a.en.map(([x, y]) => {
    const { p, n } = enTela(m, x, y), r = a.radio || .55, perfil = [[0, .1], [r * .55, .1], [r * .7, .2], [r * .92, .2], [r, .08], [r, -.05]].map(q => new THREE.Vector2(...q));
    const g = new THREE.LatheGeometry(perfil.reverse(), 28); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)); g.translate(p.x + n.x * .14, p.y + n.y * .14, p.z + n.z * .14); return preparar(g);
  });
  if (a.tipo === 'cordon') return a.tramos.map(t => {
    const q = t.map(([x, y, s = .25, dx = 0, dy = 0, dz = 0]) => { const { p, n } = enTela(m, x, y); return p.addScaledVector(n, s).add(new THREE.Vector3(dx, dy, dz)); });
    return preparar(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q, false, 'catmullrom', .5), 60, a.radio || .17, 8));
  });
  return [];
}

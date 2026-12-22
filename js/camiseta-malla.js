// La forma de la camiseta 3D: una prenda hueca, como puesta en un maniquí invisible.
//
// Cuatro piezas: el frente y la espalda (dos paños que se juntan en los costados y los hombros, con el escote abierto),
// dos mangas en tubo (cortas o largas) y el cuello (tira de punto, o polo con solapas). Los pliegues son relieve de verdad
// en la malla, y las hendiduras se oscurecen por vértice para que se lean como arrugas de tela.
//
// Las medidas son las unidades lógicas de camiseta3d.js: ruedo en y = 0, cuello en 1.27, cuerpo de x = -0.41 a 0.41.

import * as THREE from 'three';

const NW = 0.175, YN = 1.262;           // medio ancho del escote y altura donde nace el hombro
const HX = 0.43, HY = 1.19;             // punta del hombro
const SISA = 0.8;                       // altura de la axila
const CY = 0.55;                        // centro vertical de la prenda
const FONDO = 0.19, FONDO_ATRAS = 0.14; // profundidad del pecho y de la espalda
const SISA_Z = 0.1;                     // media profundidad de la sisa

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mezcla = (a, b, t) => a+(b-a)*t;
const suave = (a, b, v) => { const t = clamp((v-a)/(b-a), 0, 1); return t*t*(3-2*t); };

// ---------- ruido y pliegues ----------
function azar(i, j){ const s = Math.sin(i*127.1+j*311.7)*43758.5453; return s-Math.floor(s); }
function ruido(x, y){
  const i = Math.floor(x), j = Math.floor(y), a = x-i, b = y-j, u = a*a*(3-2*a), v = b*b*(3-2*b);
  return mezcla(mezcla(azar(i, j), azar(i+1, j), u), mezcla(azar(i, j+1), azar(i+1, j+1), u), v);
}
const cresta = n => 1-Math.abs(2*n-1);
function pliegueCuerpo(x, y, sem){
  const n1 = ruido(x*2.4+sem, y*2+sem*0.7)*2-1;
  // caída: ondas largas, casi verticales, más marcadas hacia el ruedo
  const caida = (ruido(x*5.5+n1*0.7+sem*3, y*0.9+sem)-0.5)*0.046*(1-0.7*suave(0.45, 1.0, y));
  // arrugas en diagonal, finas y con filo
  const rama = l => Math.pow(cresta(ruido((x*0.88+l*y*0.42)*5+n1*0.9+sem*5+l, (y*0.88-l*x*0.42)*1.5+sem*2)), 4);
  const lado = x < 0 ? -1 : 1, m = suave(-0.22, 0.22, x+n1*0.1), diag = mezcla(rama(-1), rama(1), m)*0.026*(1-0.6*suave(0.7, 1.1, y));
  // tirones que salen de la axila
  const dx = Math.abs(x)-0.42, dy = y-SISA, r = Math.hypot(dx, dy), ang = Math.atan2(dy, -dx);
  const axila = Math.pow(cresta(ruido(ang*3.4+sem*7+lado, r*2.2+sem)), 2.5)*0.036*Math.exp(-r*4.2)*suave(0, 0.1, r);
  const fino = (ruido(x*13+sem+n1, y*8)-0.5)*0.006;
  return caida+diag+axila+fino;
}

// ---------- contorno ----------
const hombro = x => { const a = Math.abs(x); return a <= NW ? YN+0.03*(1-a/NW) : YN-(YN-HY)*Math.pow(clamp((a-NW)/(HX-NW), 0, 1), 1.15); };
function ancho(y, s, sem){
  if(y >= HY) return HX;
  if(y > SISA) return mezcla(0.41, HX, (y-SISA)/(HY-SISA));
  const base = 0.41-0.012*Math.sin(clamp((SISA-y)/SISA, 0, 1)*Math.PI)+0.016*suave(0.2, 0, y);
  return base+(ruido(y*7+s*9+sem, s*3)-0.5)*0.018*suave(SISA, SISA-0.15, y);
}
const sisaZ = y => y <= SISA || y >= HY ? 0 : SISA_Z*Math.sqrt(1-((y-(HY+SISA)/2)/((HY-SISA)/2))**2);
// profundidad de la prenda en (x, y), sin pliegues
function hondo(x, y, atras, w = ancho(y, 0, 0)){
  const s = clamp(Math.abs(x)/w, 0, 1), D = atras ? FONDO_ATRAS : FONDO;
  const t = clamp((hombro(x)-y)/0.3, 0, 1), arriba = 1-(1-t)*(1-t);
  const abajo = 1-0.1*suave(0.05, 0, y), k = suave(SISA-0.08, SISA+0.12, y);
  const perfil = mezcla(Math.sqrt(1-Math.pow(s, 2.6)), 1-s*s*s, k), e = sisaZ(y);
  return (e+(D*arriba*abajo-e)*perfil);
}

// el escote del frente y el de atrás, para |x| <= NW
function escote(cu){
  const tipo = cu.tipo || 'redondo', w = cu.w || 0.034;
  let yb = 1.195, ex = 2.4;
  if(tipo==='v' || tipo==='cruzado'){ yb = (cu.fondo ?? 1.07)+w*0.6; ex = 1.05; }
  else if(tipo==='polo'){ yb = cu.abierto || cu.fondo ? (cu.fondo ?? 1.1) : 1.14; ex = 1.15; }
  return {
    frente: x => YN-(YN-yb)*(1-Math.pow(clamp(Math.abs(x)/NW, 0, 1), ex)),
    atras: x => YN-0.016*(1-Math.pow(clamp(Math.abs(x)/NW, 0, 1), 2)),
    yb
  };
}

function armar(pos, uv, col, idx){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if(col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// oscurece las hendiduras: compara el relieve de cada punto con el de sus vecinos
function sombras(h, nx, ny, extra){
  const col = [], P = 4, H = (i, j) => h[clamp(j, 0, ny)*(nx+1)+clamp(i, 0, nx)];
  for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){
    const m = (H(i-P, j)+H(i+P, j)+H(i, j-P)+H(i, j+P)+H(i-P*2, j)+H(i+P*2, j))/6;
    const v = clamp(1+(H(i, j)-m)*42, 0.6, 1.1)*(extra ? extra(i, j) : 1);
    col.push(v, v, v);
  }
  return col;
}

// ---------- cuerpo ----------
const NX = 150, NY = 170;
function pano(atras, esc, uvDe, Y){
  const pos = [], uv = [], idx = [], rel = [], ys = [], sem = atras ? 17.3 : 4.1, borde = atras ? esc.atras : esc.frente;
  for(let j=0;j<=NY;j++) for(let i=0;i<=NX;i++){
    const s = Math.sin((i/NX-0.5)*Math.PI), xt = s*HX;
    const top = Math.abs(xt) < NW ? borde(xt) : hombro(xt);
    const y = top*j/NY, w = ancho(y, Math.sign(s), 0), x = s*w;
    const orilla = suave(0, 0.16, 1-Math.abs(s))*suave(0, 0.13, top-y); // los pliegues mueren en costuras y escote
    const f = pliegueCuerpo(x, y, sem)*orilla;
    const z = hondo(x, y, atras, w)+f;
    const yr = y+(ruido(x*6+3, 1)-0.5)*0.03*suave(0.12, 0, y); // ruedo apenas desparejo
    pos.push(x, Y(yr)-CY, atras ? -z : z);
    uv.push(...uvDe(x, yr, atras)); rel.push(f); ys.push(y);
  }
  const P = (i, j) => j*(NX+1)+i;
  for(let j=0;j<NY;j++) for(let i=0;i<NX;i++){
    const a = P(i, j), b = P(i+1, j), c = P(i+1, j+1), d = P(i, j+1);
    atras ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
  }
  const col = sombras(rel, NX, NY, (i, j) => {
    const s = Math.abs(Math.sin((i/NX-0.5)*Math.PI)), y = ys[P(i, j)];
    return (1-0.16*suave(0.8, 1, s)*suave(HY, SISA, y))*(1-0.1*suave(0.1, 0, y)); // costados y ruedo, algo más oscuros
  });
  return armar(pos, uv, col, idx);
}
function soldar(gF, gB){ // mismas normales a los dos lados de los costados y los hombros
  const a = gF.attributes.normal, b = gB.attributes.normal, pa = gF.attributes.position, pb = gB.attributes.position, v = new THREE.Vector3();
  for(let k=0;k<a.count;k++) if(Math.abs(pa.getZ(k)-pb.getZ(k)) < 1e-4 && Math.abs(pa.getY(k)-pb.getY(k)) < 1e-4){
    v.set(a.getX(k)+b.getX(k), a.getY(k)+b.getY(k), a.getZ(k)+b.getZ(k)).normalize();
    a.setXYZ(k, v.x, v.y, v.z); b.setXYZ(k, v.x, v.y, v.z);
  }
}

// ---------- mangas ----------
// centro: curva por donde va el tubo · alto: medio ancho visto de frente · giro: hacia dónde apunta (grados)
const CORTA = {centro:[[0.42, 0.995], [0.5, 0.93], [0.57, 0.8], [0.637, 0.675]], alto:[[0, 0.195], [0.35, 0.183], [1, 0.152]], hondo:[[0, 0.1], [1, 0.088]],
  giro:[[0, 0], [0.45, -30], [1, -45]]};
const LARGA = {centro:[[0.42, 0.995], [0.52, 0.86], [0.61, 0.62], [0.6, 0.14]], alto:[[0, 0.195], [0.22, 0.15], [0.5, 0.112], [0.9, 0.08], [0.93, 0.068], [1, 0.07]],
  hondo:[[0, 0.1], [0.4, 0.085], [0.9, 0.06], [0.93, 0.05], [1, 0.052]], giro:[[0, 0], [0.2, -42], [0.5, -72], [1, -92]]};
const tabla = (t, u) => { for(let i=1;i<t.length;i++) if(u <= t[i][0]){ const [a, va] = t[i-1], [b, vb] = t[i]; return mezcla(va, vb, suave(0, 1, (u-a)/(b-a))); } return t[t.length-1][1]; };
const bez = (p, u, k) => { const v = 1-u; return v*v*v*p[0][k]+3*v*v*u*p[1][k]+3*v*u*u*p[2][k]+u*u*u*p[3][k]; };
const NT = 72;
function manga(lado, larga, uvDe, Y){
  const M = larga ? LARGA : CORTA, NU = larga ? 150 : 70, pos = [], uv = [], idx = [], rel = [], sem = lado > 0 ? 31.7 : 58.2;
  const filas = []; let largo = 0, ant = null;
  for(let j=0;j<=NU;j++){
    const u = j/NU, cx = bez(M.centro, u, 0), cy = bez(M.centro, u, 1), a = tabla(M.alto, u), b = tabla(M.hondo, u), g = tabla(M.giro, u)*Math.PI/180;
    const nx = -Math.sin(g), ny = Math.cos(g), fila = [];
    for(let i=0;i<=NT;i++){
      const th = (i/NT*2-1)*Math.PI, c = Math.cos(th), s = Math.sin(th);
      // pliegues: tirones desde la axila y, en la larga, las arrugas que se juntan en el codo
      const n = ruido(u*(larga ? 6 : 3)+sem, th*0.8+sem)*2-1;
      let f = Math.pow(cresta(ruido(u*(larga ? 9 : 4.5)-c*1.6+n*0.8+sem*2, th*0.9+sem)), 3)*(larga ? 0.015 : 0.014);
      f += (ruido(th*1.9+sem, u*(larga ? 3 : 1.4)+n*0.4)-0.5)*0.024;
      if(larga) f += Math.pow(cresta(ruido(u*22+n, th*0.7+sem*3)), 3)*0.01*Math.exp(-(((u-0.5)/0.16)**2))*(0.5-0.5*c);
      f *= suave(0, 0.16, u)*(larga ? suave(0.97, 0.88, u) : mezcla(1, 0.45, suave(0.8, 1, u)));
      f *= 1-0.65*suave(0.1, -0.8, c)*suave(0.6, 0.3, u); // debajo del brazo casi no hay lugar para arrugas
      const e = j===0 ? 0.96 : 1, ra = (a+f)*c*e, rb = (b+f)*s*e;
      const dentro = j===0 ? -0.022 : 0; // el arranque se mete en la sisa, para que no quede luz en la costura
      fila.push([(cx+nx*ra+dentro), cy+ny*ra, rb, f]);
    }
    const tope = fila[NT/2];
    if(ant) largo += Math.hypot(tope[0]-ant[0], tope[1]-ant[1]);
    ant = tope; filas.push([largo, fila]);
  }
  for(const [t, fila] of filas){
    const q = new Array(NT+1).fill(0); // distancia a la línea de arriba de la manga, siguiendo la tela (+ adelante, - atrás)
    for(let d=-1; d<=1; d+=2) for(let i=NT/2+d; i>=0 && i<=NT; i+=d) q[i] = q[i-d]+d*Math.hypot(...[0, 1, 2].map(k=>fila[i][k]-fila[i-d][k]));
    fila.forEach((p, i)=>{ pos.push(lado*p[0], Y(p[1])-CY, p[2]); uv.push(...uvDe(lado, t, q[i])); rel.push(p[3]); });
  }
  const P = (i, j) => j*(NT+1)+i;
  for(let j=0;j<NU;j++) for(let i=0;i<NT;i++){
    const A = P(i, j), B = P(i+1, j), C = P(i+1, j+1), D = P(i, j+1);
    lado < 0 ? idx.push(A, D, C, A, C, B) : idx.push(A, C, D, A, B, C);
  }
  const col = sombras(rel, NT, NU, (i, j) => { const c = Math.cos((i/NT*2-1)*Math.PI), u = j/NU; return (1-0.22*suave(0.1, -0.9, c))*(1-0.14*suave(0.1, 0, u)); });
  const g = armar(pos, uv, col, idx), n = g.attributes.normal, v = new THREE.Vector3();
  for(let j=0;j<=NU;j++){ const a = P(0, j), b = P(NT, j); v.set(n.getX(a)+n.getX(b), n.getY(a)+n.getY(b), n.getZ(a)+n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
export function largoManga(larga){ // el largo por la línea de arriba (para pintar el puño)
  const M = larga ? LARGA : CORTA; let L = 0, a = null;
  for(let j=0;j<=200;j++){ const u = j/200, g = tabla(M.giro, u)*Math.PI/180, r = tabla(M.alto, u), p = [bez(M.centro, u, 0)-Math.sin(g)*r, bez(M.centro, u, 1)+Math.cos(g)*r];
    if(a) L += Math.hypot(p[0]-a[0], p[1]-a[1]); a = p; }
  return L;
}

// ---------- cuello ----------
// una tira de puntos (de adentro hacia afuera) que recorre el escote; u = 0 adentro, 1 en el borde de afuera
function tira(filas, cerrada, Y){
  const pos = [], uv = [], idx = [], m = filas[0].length; let L = 0;
  filas.forEach((f, i)=>{
    if(i) L += Math.hypot(...[0, 1, 2].map(k=>f[1][k]-filas[i-1][1][k]));
    f.forEach((p, k)=>{ pos.push(p[0], Y(p[1])-CY, p[2]); uv.push(p[3], L*9); });
  });
  const n = filas.length;
  for(let i=0;i<n-1;i++) for(let k=0;k<m-1;k++){ const a = i*m+k, b = a+1, c = a+m+1, d = a+m; idx.push(a, b, c, a, c, d); }
  const g = armar(pos, uv, null, idx);
  if(cerrada){ const N = g.attributes.normal, v = new THREE.Vector3();
    for(let k=0;k<m;k++){ const b = (n-1)*m+k; v.set(N.getX(k)+N.getX(b), N.getY(k)+N.getY(b), N.getZ(k)+N.getZ(b)).normalize(); N.setXYZ(k, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
  return g;
}
// apoya un punto sobre la tela, separado `alza`; cerca de la línea del hombro la separación es hacia arriba
function apoyar(x, y, atras, alza, u){
  const yt = Math.min(y, hombro(x)), z = hondo(x, yt, atras), k = suave(0.07, 0, z);
  return [x, yt+alza*k, (atras ? -1 : 1)*(z+alza*(1-k*0.6)), u];
}
function recorrido(esc, n){ // el escote entero, desde el centro del frente hacia la derecha y dando la vuelta
  const o = [];
  for(let i=0;i<=n;i++) o.push([NW*Math.sin(i/n*Math.PI/2), false]);
  for(let i=1;i<=n*2;i++) o.push([NW*Math.cos(i/(n*2)*Math.PI), true]);
  for(let i=1;i<=n;i++) o.push([-NW*Math.cos(i/n*Math.PI/2), false]);
  return o;
}
function cuelloTira(cu, esc, Y){
  const w = cu.w || 0.034, filas = [];
  for(const [x, atras] of recorrido(esc, 40)){
    const fn = atras ? esc.atras : esc.frente, y = fn(x), e = 0.002, a = Math.abs(x);
    const m = (fn(Math.min(NW, a+e))-fn(Math.max(0, a-e)))/(Math.min(NW, a+e)-Math.max(0, a-e));
    let ox = m, oy = -1, l = Math.hypot(ox, oy); ox /= l; oy /= l;
    const k = Math.pow(a/NW, 6); ox = mezcla(ox, 0.95, k); oy = mezcla(oy, -0.31, k); l = Math.hypot(ox, oy); ox /= l; oy /= l;
    if(a < 1e-6){ ox = 0; oy = -Math.hypot(1, m); } // la punta de la V, a inglete
    const sg = x < 0 ? -1 : 1, en = (d, alza, u) => apoyar(x+sg*ox*d, y+oy*d, atras, alza, u);
    const r = en(0, 0.004, 0.06), dz = atras ? 1 : -1;
    filas.push([[r[0]*0.985, r[1]-0.03, r[2]+dz*0.012, 0], [r[0]*0.99, r[1]-0.004, r[2]+dz*0.009, 0.03], r,
      en(w*0.2, 0.0095, 0.2), en(w*0.5, 0.011, 0.5), en(w*0.8, 0.009, 0.8), en(w*0.97, 0.005, 0.97), en(w, -0.003, 1)]);
  }
  return tira(filas, true, Y);
}
function cuelloPolo(cu, esc, Y){
  const filas = [], n = 36, yb = esc.yb;
  const T = [0.118, Math.min(1.075, yb-0.055)], C1 = [0.2, 1.14], S = [0.262, hombro(0.262)], C2 = [0.2, 1.17], B = [0, 1.165];
  const q2 = (a, b, c, t) => [0, 1].map(k=>(1-t)*(1-t)*a[k]+2*(1-t)*t*b[k]+t*t*c[k]);
  const der = [];
  for(let i=0;i<=n;i++){ const t = i/n, x = mezcla(0.006, NW, Math.sin(t*Math.PI/2)); der.push([x, esc.frente(x), false, q2(T, C1, S, t)]); }
  for(let i=1;i<=n;i++){ const t = i/n, x = NW*Math.cos(t*Math.PI/2); der.push([x, esc.atras(x), true, q2(S, C2, B, t)]); }
  const todo = [...der.map(p=>[1, ...p]), ...der.slice(0, -1).reverse().map(p=>[-1, ...p])];
  todo.forEach(([sg, x, y, atras, o])=>{
    const alto = 0.03*suave(0, 0.06, x+(atras ? 1 : 0)), dz = atras ? 1 : -1, z0 = hondo(x, Math.min(y, hombro(x)), atras); // el pie del cuello
    const base = [sg*x*0.97, y-0.02, (atras ? -1 : 1)*z0+dz*0.012, 0], borde = [sg*x*0.93, y+alto, (atras ? -1 : 1)*z0*0.92+dz*0.004, 0.04];
    const f = [base, borde], N = 7;
    for(let k=1;k<=N;k++){
      const t = k/N, px = mezcla(x*0.93, o[0], t), py = mezcla(y+alto, o[1], t), a = apoyar(px, py, atras, 0.012+0.016*Math.sin(Math.PI*Math.min(1, t*1.05))*(1-t*0.4), 0.04+0.93*t);
      if(k<3){ const m = k/3; a[1] = mezcla(Math.max(py, a[1]), a[1], m); } // el doblez de arriba, redondo
      f.push([sg*a[0], a[1], a[2], a[3]]);
    }
    const u = f[f.length-1]; f.push([u[0]*0.995, u[1]+0.004, u[2]-(atras ? -1 : 1)*0.01, 1]); // el canto
    filas.push(f);
  });
  return tira(filas, false, Y);
}

// ---------- la prenda entera ----------
// uvCuerpo(x, y, atras) y uvManga(lado, t, q) dan el lugar de cada punto en las telas pintadas
const hechas = {};
const una = (clave, f) => hechas[clave] || (hechas[clave] = f());
export function prenda(f, {Y, uvCuerpo, uvManga}){
  const cu = f.cuello || {}, larga = !!f.larga, esc = escote(cu), ck = [cu.tipo, cu.fondo, cu.w, !!cu.abierto].join();
  const cuerpo = una('c'+ck, ()=>{ const a = pano(false, esc, uvCuerpo, Y), b = pano(true, esc, uvCuerpo, Y); soldar(a, b); return [a, b]; });
  return {
    frente: cuerpo[0], espalda: cuerpo[1],
    mangas: [1, -1].map(l=>una('m'+l+larga, ()=>manga(l, larga, uvManga, Y))),
    cuello: una('k'+ck, ()=>cu.tipo==='polo' ? cuelloPolo(cu, esc, Y) : cuelloTira(cu, esc, Y)),
    escote: esc
  };
}

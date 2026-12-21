// Camiseta en 3D para ¿De qué año es la camiseta?
//
// La camiseta es un "almohadón" con forma de remera: una malla al frente y otra atrás que se juntan en el borde,
// infladas según la distancia al contorno. La tela se pinta en un canvas a partir de una ficha (camisetas/disenos.js):
// colores, dibujo (rayas, franjas, bandas, degradés...), cuello, puños, escudo, marca y sponsors.
//
//   import { crearVisor, pintarTela } from './js/camiseta3d.js';
//   const v = crearVisor(elemento);  v.mostrar(ficha);
//
// Los logos de marcas y sponsors están redibujados acá con formas y letras parecidas (no son los archivos
// oficiales). Si una ficha trae `img` en un logo (por ejemplo 'camisetas/logos/macro.png'), se usa esa imagen.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------- forma de la remera (medio lado derecho, de arriba al centro hacia abajo al centro) ----------
// unidades: el cuerpo va de x = -0.41 a 0.41 y de y = 0 (ruedo) a 1.27 (cuello); las mangas llegan a x = ±0.79
const MEDIA = [
  [0, 1.2], [0.07, 1.212], [0.14, 1.236], [0.2, 1.262], [0.31, 1.232], [0.43, 1.19], [0.52, 1.125], [0.62, 1.025],
  [0.71, 0.925], [0.795, 0.84], [0.735, 0.785], [0.672, 0.732], [0.6, 0.79], [0.52, 0.858], [0.425, 0.925],
  [0.405, 0.8], [0.397, 0.6], [0.397, 0.35], [0.404, 0.12], [0.41, 0.02], [0.3, 0.006], [0.15, 0], [0, 0]
];
function chaikin(pts, n){
  for(let k=0;k<n;k++){
    const o = [];
    for(let i=0;i<pts.length;i++){
      const a = pts[i], b = pts[(i+1)%pts.length];
      o.push([a[0]*.75+b[0]*.25, a[1]*.75+b[1]*.25], [a[0]*.25+b[0]*.75, a[1]*.25+b[1]*.75]);
    }
    pts = o;
  }
  return pts;
}
const CONTORNO = chaikin([...MEDIA, ...MEDIA.slice(1, -1).reverse().map(([x,y])=>[-x,y])], 2);
// Todo se describe en unidades "lógicas" (el ruedo en y = 0); de la axila para abajo el cuerpo se estira
// LARGO veces al armar la malla y al pintar, así la camiseta queda con las proporciones de una de verdad.
const AXILA = 0.6, LARGO = 1.5;
const Y = y => y < AXILA ? AXILA-(AXILA-y)*LARGO : y;
const BX0 = -0.85, BX1 = 0.85, BYL0 = -0.02, BY0 = Y(BYL0), BY1 = 1.29; // caja de la tela
export const TELA_W = 1024, TELA_H = Math.round(TELA_W*(BY1-BY0)/(BX1-BX0));
const PXU = TELA_W/(BX1-BX0); // píxeles por unidad
const px = x => (x-BX0)*PXU, py = y => (BY1-Y(y))*PXU;

function dentro(x, y){
  let c = false;
  for(let i=0, j=CONTORNO.length-1; i<CONTORNO.length; j=i++){
    const [xi, yi] = CONTORNO[i], [xj, yj] = CONTORNO[j];
    if((yi>y) !== (yj>y) && x < (xj-xi)*(y-yi)/(yj-yi)+xi) c = !c;
  }
  return c;
}
function masCercano(x, y){
  let best = Infinity, bx = x, by = y;
  for(let i=0, j=CONTORNO.length-1; i<CONTORNO.length; j=i++){
    const [ax, ay] = CONTORNO[j], [cx, cy] = CONTORNO[i];
    const dx = cx-ax, dy = cy-ay, l = dx*dx+dy*dy;
    const t = l ? Math.max(0, Math.min(1, ((x-ax)*dx+(y-ay)*dy)/l)) : 0;
    const qx = ax+t*dx, qy = ay+t*dy, d = (qx-x)**2+(qy-y)**2;
    if(d<best){ best = d; bx = qx; by = qy; }
  }
  return [bx, by, Math.sqrt(best)];
}

// malla de un lado: grilla recortada al contorno (los puntos de afuera se pegan al borde) e inflada
function mallaLado(atras){
  const NX = 150, NY = 140, pos = [], uv = [], idx = [], ok = [];
  const R = 0.13, D = 0.1;
  for(let j=0;j<=NY;j++) for(let i=0;i<=NX;i++){
    let x = BX0+(BX1-BX0)*i/NX, y = BYL0+(BY1-BYL0)*j/NY;
    const ins = dentro(x, y);
    const [cx, cy, d] = masCercano(x, y);
    if(!ins){ x = cx; y = cy; }
    const t = ins ? Math.min(d/R, 1) : 0;
    let z = D*Math.sqrt(1-(1-t)*(1-t));
    z += ins ? 0.045*Math.max(0, 1-(x/0.45)**2)*t : 0; // pecho / espalda redondeados
    pos.push(x, Y(y)-0.5, atras ? -z*0.92 : z);
    uv.push(atras ? 1-(x-BX0)/(BX1-BX0) : (x-BX0)/(BX1-BX0), (Y(y)-BY0)/(BY1-BY0));
    ok.push(ins);
  }
  const P = (i, j) => j*(NX+1)+i;
  const area = (a, b, c) => (pos[b*3]-pos[a*3])*(pos[c*3+1]-pos[a*3+1]) - (pos[c*3]-pos[a*3])*(pos[b*3+1]-pos[a*3+1]);
  const tri = (a, b, c) => {
    if(!ok[a] && !ok[b] && !ok[c]) return;
    if(area(a, b, c) <= 1e-7) return; // triángulo aplastado o dado vuelta al pegarlo al borde
    atras ? idx.push(a, c, b) : idx.push(a, b, c);
  };
  for(let j=0;j<NY;j++) for(let i=0;i<NX;i++){
    tri(P(i,j), P(i+1,j), P(i+1,j+1)); tri(P(i,j), P(i+1,j+1), P(i,j+1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ---------- utilidades de pintura ----------
function camino(c, pts){ c.beginPath(); pts.forEach(([x,y],i)=>i ? c.lineTo(px(x), py(y)) : c.moveTo(px(x), py(y))); c.closePath(); }
function silueta(c){ camino(c, CONTORNO); }
// zonas: cuerpo (sin mangas), mangas, todo
function recortar(c, zona){
  silueta(c); c.clip();
  if(zona==='mangas'){ c.beginPath(); c.rect(px(0.414), 0, TELA_W, py(0.86)); c.rect(0, 0, px(-0.414), py(0.86)); c.clip(); }
  else if(zona==='cuerpo'){ c.beginPath(); c.rect(px(-0.414), 0, px(0.414)-px(-0.414), TELA_H); c.rect(0, py(0.86), TELA_W, TELA_H); c.clip(); }
}
const U = v => v*PXU; // largo en unidades -> píxeles
function oscurecer(hex, f){
  const n = parseInt(hex.slice(1), 16), r = n>>16, g = n>>8&255, b = n&255;
  const m = v => Math.round(Math.max(0, Math.min(255, f<1 ? v*f : v+(255-v)*(f-1))));
  return 'rgb('+m(r)+','+m(g)+','+m(b)+')';
}

// dibujos de la tela: cada capa {t, c, ...}; zona: 'todo' (por defecto), 'cuerpo' o 'mangas'
function capa(c, k, atras){
  c.save(); recortar(c, k.zona || 'todo');
  c.fillStyle = c.strokeStyle = k.c || '#fff';
  if(k.alfa!=null) c.globalAlpha = k.alfa;
  const X0 = px(-0.41), X1 = px(0.41), Wc = X1-X0;
  switch(k.t){
    case 'rayas': { // verticales: n rayas del color sobre el ancho del cuerpo, w = proporción de cada raya
      const p = Wc/(k.n || 5), w = p*(k.w ?? .5), off = k.off ?? 0;
      for(let i=-4;i<(k.n || 5)+4;i++) c.fillRect(X0 + (i+off)*p + (p-w)/2, 0, w, TELA_H);
      break;
    }
    case 'finas': { // líneas finas verticales (o inclinadas con ang)
      c.translate(TELA_W/2, TELA_H/2); c.rotate((k.ang||0)*Math.PI/180); c.translate(-TELA_W/2, -TELA_H/2);
      const p = U(k.paso || 0.05), w = U(k.w || 0.006);
      for(let x=-TELA_W; x<TELA_W*2; x+=p) c.fillRect(x, -TELA_H, w, TELA_H*3);
      break;
    }
    case 'franjas': { // horizontales: n franjas desde el ruedo hasta y1, w = proporción
      const y0 = k.y0 ?? 0, y1 = k.y1 ?? 1.3, n = k.n || 6, p = (y1-y0)/n, w = k.w ?? .5;
      for(let i=0;i<n;i++) c.fillRect(0, py(y0+(i+1)*p-(1-w)*p/2), TELA_W, U(p*w));
      break;
    }
    case 'franja': // una franja horizontal entre y0 e y1
      c.fillRect(0, py(k.y1), TELA_W, U(k.y1-k.y0)); break;
    case 'banda': { // diagonal (del hombro izquierdo de quien la lleva a la cadera derecha), w de ancho
      const s = atras ? -1 : 1, a = k.ang ?? 40;
      c.translate(px(0), py(0.62)); c.rotate(s*a*Math.PI/180*(k.inv?-1:1)); c.fillRect(-TELA_W, -U((k.w||0.2)/2), TELA_W*2, U(k.w||0.2));
      break;
    }
    case 'mitad': // mitad vertical: lado 'izq' o 'der' de quien mira el frente
      if((k.lado==='izq') !== !!atras) c.fillRect(0, 0, px(0), TELA_H); else c.fillRect(px(0), 0, TELA_W, TELA_H);
      break;
    case 'degradado': { // de abajo (o arriba) hacia el medio
      const g = c.createLinearGradient(0, py(k.desde==='arriba' ? 1.27 : 0), 0, py(k.hasta ?? 0.65));
      g.addColorStop(0, k.c); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.globalAlpha = k.alfa ?? 1;
      // el degradé necesita un color con transparencia al final: se arma con el mismo color
      const n = parseInt(k.c.slice(1), 16);
      const g2 = c.createLinearGradient(0, py(k.desde==='arriba' ? 1.27 : 0), 0, py(k.hasta ?? 0.65));
      g2.addColorStop(0, k.c); g2.addColorStop(1, 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+',0)');
      c.fillStyle = g2; c.fillRect(0, 0, TELA_W, TELA_H);
      break;
    }
    case 'hombros': // canesú: la parte de arriba (hombros y mangas) desde y
      c.fillRect(0, 0, TELA_W, py(k.y ?? 1.0)); break;
    case 'costados': { // paneles a los costados del cuerpo
      const w = U(k.w || 0.08); c.fillRect(X0-U(0.1), 0, w+U(0.1), TELA_H); c.fillRect(X1-w, 0, w+U(0.1), TELA_H); break;
    }
    case 'cuadros': case 'rombos': { // grilla de rombos (o cuadros) entre y0 e y1
      const t = U(k.tam || 0.08), y0 = py(k.y1 ?? 1.3), y1 = py(k.y0 ?? 0);
      c.beginPath(); c.rect(0, y0, TELA_W, y1-y0); c.clip();
      if(k.t==='rombos'){ c.translate(TELA_W/2, (y0+y1)/2); c.rotate(Math.PI/4); c.translate(-TELA_W, -TELA_W); }
      for(let y=0; y<TELA_W*2; y+=t) for(let x=((y/t)%2 ? t : 0); x<TELA_W*2; x+=t*2) c.fillRect(x, y, t, t);
      break;
    }
    case 'puntos': { // lunares o estrellitas sueltas
      const r = U(k.r || 0.008), p = U(k.paso || 0.06);
      for(let y=0; y<TELA_H; y+=p) for(let x=(Math.round(y/p)%2 ? p/2 : 0); x<TELA_W; x+=p){ c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      break;
    }
    case 'ondas': { // líneas onduladas horizontales
      const p = U(k.paso || 0.06); c.lineWidth = U(k.w || 0.012);
      for(let y=py(k.y1 ?? 1.3); y<py(k.y0 ?? 0); y+=p){ c.beginPath(); for(let x=0;x<=TELA_W;x+=8) c.lineTo(x, y+Math.sin(x/U(k.largo||0.12)*Math.PI)*U(k.alto||0.02)); c.stroke(); }
      break;
    }
    case 'chevron': { // V grande en el pecho
      c.lineWidth = U(k.w || 0.06); c.beginPath(); c.moveTo(px(-0.45), py(k.y + 0.3)); c.lineTo(px(0), py(k.y)); c.lineTo(px(0.45), py(k.y + 0.3)); c.stroke();
      break;
    }
    case 'trazo': { // líneas sueltas (lista de puntos en unidades), para dibujos raros
      c.lineWidth = U(k.w || 0.01); c.lineCap = 'round';
      (k.lineas || []).forEach(l=>{ c.beginPath(); l.forEach(([x,y],i)=>{ const X = atras ? -x : x; i ? c.lineTo(px(X), py(y)) : c.moveTo(px(X), py(y)); }); c.stroke(); });
      break;
    }
    case 'poligono': // relleno de un polígono (en unidades)
      camino(c, (k.p || []).map(([x,y])=>[atras ? -x : x, y])); c.fill(); break;
  }
  c.restore();
}

// ---------- cuello y puños ----------
function cuello(c, f, atras){
  const k = f.cuello || {}, col = k.c || '#fff', tipo = k.tipo || 'redondo';
  c.save(); silueta(c); c.clip();
  c.lineJoin = 'round'; c.lineCap = 'butt';
  if(atras){
    c.strokeStyle = col; c.lineWidth = U(tipo==='polo' ? 0.07 : 0.032);
    c.beginPath(); c.moveTo(px(-0.21), py(1.27)); c.quadraticCurveTo(px(0), py(1.205), px(0.21), py(1.27)); c.stroke();
    if(k.ribete){ c.strokeStyle = k.ribete; c.lineWidth = U(0.008); c.beginPath(); c.moveTo(px(-0.21), py(1.245)); c.quadraticCurveTo(px(0), py(1.18), px(0.21), py(1.245)); c.stroke(); }
    c.restore(); return;
  }
  const interior = oscurecer(f.base, 0.55);
  if(tipo==='v' || tipo==='cruzado'){
    const fondo = k.fondo ?? 1.07;
    c.fillStyle = interior; c.beginPath(); c.moveTo(px(-0.16), py(1.3)); c.lineTo(px(0), py(fondo+0.03)); c.lineTo(px(0.16), py(1.3)); c.fill();
    c.strokeStyle = col; c.lineWidth = U(k.w || 0.034);
    c.beginPath(); c.moveTo(px(-0.18), py(1.29)); c.lineTo(px(0), py(fondo)); c.lineTo(px(0.18), py(1.29)); c.stroke();
    if(tipo==='cruzado'){ c.lineWidth = U(0.03); c.beginPath(); c.moveTo(px(-0.04), py(fondo+0.03)); c.lineTo(px(0.05), py(fondo+0.11)); c.stroke(); }
    if(k.ribete){ c.strokeStyle = k.ribete; c.lineWidth = U(0.008); c.beginPath(); c.moveTo(px(-0.2), py(1.27)); c.lineTo(px(0), py(fondo-0.03)); c.lineTo(px(0.2), py(1.27)); c.stroke(); }
  } else if(tipo==='polo'){
    c.fillStyle = interior; c.beginPath(); c.moveTo(px(-0.15), py(1.3)); c.quadraticCurveTo(px(0), py(1.15), px(0.15), py(1.3)); c.fill();
    // tapita con botones
    c.fillStyle = k.tapa || f.base; c.fillRect(px(-0.03), py(1.17), U(0.06), U(0.13));
    c.strokeStyle = oscurecer(f.base, 0.7); c.lineWidth = U(0.004); c.strokeRect(px(-0.03), py(1.17), U(0.06), U(0.13));
    c.fillStyle = k.botones || col; [1.12, 1.06].forEach(y=>{ c.beginPath(); c.arc(px(0), py(y), U(0.009), 0, 7); c.fill(); });
    // solapas
    c.fillStyle = col;
    [-1, 1].forEach(s=>{ c.beginPath(); c.moveTo(px(s*0.02), py(1.17)); c.lineTo(px(s*0.21), py(1.275)); c.lineTo(px(s*0.17), py(1.29)); c.lineTo(px(s*0.12), py(1.29)); c.quadraticCurveTo(px(s*0.06), py(1.24), px(s*0.0), py(1.2)); c.closePath(); c.fill(); });
    if(k.ribete){ c.strokeStyle = k.ribete; c.lineWidth = U(0.007); [-1, 1].forEach(s=>{ c.beginPath(); c.moveTo(px(s*0.03), py(1.18)); c.lineTo(px(s*0.19), py(1.27)); c.stroke(); }); }
  } else { // redondo
    c.fillStyle = interior; c.beginPath(); c.moveTo(px(-0.17), py(1.3)); c.quadraticCurveTo(px(0), py(1.13), px(0.17), py(1.3)); c.fill();
    c.strokeStyle = col; c.lineWidth = U(k.w || 0.034);
    c.beginPath(); c.moveTo(px(-0.19), py(1.285)); c.quadraticCurveTo(px(0), py(1.13), px(0.19), py(1.285)); c.stroke();
    if(k.ribete){ c.strokeStyle = k.ribete; c.lineWidth = U(0.008); c.beginPath(); c.moveTo(px(-0.21), py(1.27)); c.quadraticCurveTo(px(0), py(1.1), px(0.21), py(1.27)); c.stroke(); }
  }
  c.restore();
}
function punos(c, f){
  if(!f.punos) return;
  c.save(); silueta(c); c.clip();
  [1, -1].forEach(s=>{
    // banda del puño: franja paralela al borde de la manga
    const e1 = [s*0.795, 0.84], e2 = [s*0.672, 0.732]; // extremos del borde
    const nx = -s*0.6, ny = 0.8, w = f.anchoPuno || 0.045;
    c.fillStyle = f.punos;
    c.beginPath(); c.moveTo(px(e1[0]+s*0.03), py(e1[1]+0.02)); c.lineTo(px(e2[0]+s*0.03), py(e2[1]-0.03));
    c.lineTo(px(e2[0]+nx*w), py(e2[1]+ny*w)); c.lineTo(px(e1[0]+nx*w), py(e1[1]+ny*w)); c.closePath(); c.fill();
    if(f.ribetePuno){ c.strokeStyle = f.ribetePuno; c.lineWidth = U(0.007); c.beginPath(); c.moveTo(px(e2[0]+nx*w*1.15), py(e2[1]+ny*w*1.15)); c.lineTo(px(e1[0]+nx*w*1.15), py(e1[1]+ny*w*1.15)); c.stroke(); }
  });
  c.restore();
}

// ---------- escudo ----------
const imgs = {};
function cargar(src){
  if(!imgs[src]) imgs[src] = new Promise(ok=>{ const i = new Image(); i.onload = ()=>ok(i); i.onerror = ()=>ok(null); i.src = src; });
  return imgs[src];
}
// variantes: 'estrella' (el actual, con la estrella de la Copa Argentina 2025), 'actual' (sin estrella),
// 'blanco' / 'color' (monocromo de un color), 'monograma' (solo las letras CSIR en un círculo, como los viejos)
function escudo(c, f, ESC){
  const e = f.escudo; if(!e || e.v==='no') return;
  const x = e.x ?? 0.2, y = e.y ?? 0.985, h = U((e.h ?? 0.15)*1.15);
  c.save();
  if(e.v==='monograma' || !ESC){
    const r = h*0.42, col = e.c || '#fff';
    c.translate(px(x), py(y));
    c.strokeStyle = c.fillStyle = col;
    c.lineWidth = r*0.13; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke();
    if(e.fondo){ c.fillStyle = e.fondo; c.beginPath(); c.arc(0, 0, r*0.93, 0, 7); c.fill(); c.fillStyle = col; }
    c.font = '800 '+(r*1.0)+'px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(e.letras || 'ISR', 0, r*0.06);
    c.lineWidth = r*0.06; c.beginPath(); c.arc(0, 0, r*0.72, Math.PI*0.62, Math.PI*1.38); c.stroke();
  } else {
    const sinEstrella = e.v!=='estrella';
    const sy = sinEstrella ? 125 : 0, sh = ESC.height - sy, w = h*ESC.width/sh;
    if(e.v==='blanco' || e.v==='color'){
      const t = document.createElement('canvas'); t.width = ESC.width; t.height = sh;
      const tc = t.getContext('2d'); tc.drawImage(ESC, 0, sy, ESC.width, sh, 0, 0, ESC.width, sh);
      // bordado de un color: 'blanco' deja las partes claras del escudo, 'color' las oscuras
      const d = tc.getImageData(0, 0, t.width, t.height), p = d.data, n = parseInt((e.c || '#ffffff').slice(1), 16);
      const claro = e.v==='blanco';
      for(let i=0;i<p.length;i+=4){
        const l = (p[i]*0.3+p[i+1]*0.59+p[i+2]*0.11)/255, a = p[i+3]*(claro ? Math.max(0, l*1.4-0.3) : Math.max(0, 1.1-l*1.2));
        p[i] = n>>16; p[i+1] = n>>8&255; p[i+2] = n&255; p[i+3] = Math.min(255, a);
      }
      tc.putImageData(d, 0, 0);
      c.drawImage(t, px(x)-w/2, py(y)-h/2, w, h);
    } else c.drawImage(ESC, 0, sy, ESC.width, sh, px(x)-w/2, py(y)-h/2, w, h);
  }
  c.restore();
}

// ---------- letras y logos ----------
// texto ajustado a un ancho (en unidades), centrado en (x, y)
function texto(c, txt, x, y, ancho, o = {}){
  c.save();
  const peso = o.peso || 800, fam = o.fuente || '"Barlow Condensed", sans-serif', ital = o.italica ? 'italic ' : '';
  let tam = U(o.alto || 0.08);
  c.font = ital+peso+' '+tam+'px '+fam;
  if(o.esp) c.letterSpacing = U(o.esp)+'px';
  const m = c.measureText(txt).width;
  const sx = ancho && m > U(ancho) ? U(ancho)/m : (o.estirar && ancho ? U(ancho)/m : 1);
  c.translate(px(x), py(y)); c.scale(sx, 1);
  if(o.inclinar) c.transform(1, 0, -o.inclinar, 1, 0, 0);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if(o.borde){ c.strokeStyle = o.borde; c.lineWidth = U(o.bordeW || 0.012); c.lineJoin = 'round'; c.strokeText(txt, 0, 0); }
  c.fillStyle = o.c || '#fff'; c.fillText(txt, 0, 0);
  c.restore();
  return Math.min(m*sx, ancho ? U(ancho) : m*sx)/PXU;
}
function caja(c, x, y, w, h, col, r = 0.02, borde){
  c.save(); c.fillStyle = col; c.beginPath(); c.roundRect(px(x-w/2), py(y+h/2), U(w), U(h), U(r)); c.fill();
  if(borde){ c.strokeStyle = borde; c.lineWidth = U(0.006); c.stroke(); }
  c.restore();
}
function arco(c, x, y, r, col, grosor = 0.42){ // el arco de Macro
  c.save(); c.fillStyle = col; c.beginPath();
  c.arc(px(x), py(y), U(r), Math.PI, 0); c.lineTo(px(x+r*(1-grosor)), py(y)); c.arc(px(x), py(y), U(r*(1-grosor)), 0, Math.PI, true); c.closePath(); c.fill();
  c.beginPath(); c.arc(px(x), py(y), U(r*0.3), Math.PI, 0); c.closePath(); c.fill();
  c.restore();
}

// sponsors conocidos (o texto genérico): s = {n, c, fondo, x, y, ancho}
const SPONSORS = {
  macro(c, s){ const col = s.c || '#fff', k = (s.ancho||0.4)/0.4; arco(c, s.x, s.y+0.035*k, 0.12*k, col); texto(c, 'Macro', s.x, s.y-0.07*k, s.ancho||0.4, {c:col, fuente:'Inter, sans-serif', peso:700, alto:0.115*k}); },
  uno(c, s){ const w = s.ancho||0.36, h = w*0.42;
    if(s.fondo===undefined && s.manga===false){ texto(c, 'UNO', s.x, s.y, w, {c:s.c || '#fff', alto:w*0.42, peso:800}); return; }
    caja(c, s.x, s.y, w, h, s.fondo || '#4aa9dd', 0.025, s.borde);
    texto(c, 'UNO', s.x, s.y+h*0.08, w*0.85, {c:s.c || '#fff', alto:h*0.78, peso:800, borde:s.letraBorde, bordeW:0.008});
    if(s.sub!==false) texto(c, 'diariouno.com.ar', s.x, s.y-h*0.36, w*0.6, {c:s.c || '#fff', alto:h*0.14, fuente:'Inter, sans-serif', peso:600}); },
  sportsbet(c, s){ const col = s.c || '#333', w = s.ancho||0.32; c.save(); c.strokeStyle = col; c.lineWidth = U(0.008); c.beginPath(); c.arc(px(s.x-w*0.42), py(s.y), U(w*0.07), 0, 7); c.stroke(); c.restore();
    texto(c, 'S', s.x-w*0.42, s.y, w*0.1, {c:col, alto:w*0.1, fuente:'Inter, sans-serif', peso:800});
    texto(c, 'Sports.bet.ar', s.x+w*0.08, s.y, w*0.84, {c:col, alto:w*0.2, fuente:'Inter, sans-serif', peso:700}); },
  gobierno(c, s){ const col = s.c || '#fff', w = s.ancho||0.26; c.save(); c.strokeStyle = col; c.lineWidth = U(0.006); c.beginPath(); c.ellipse(px(s.x-w*0.38), py(s.y), U(w*0.09), U(w*0.14), 0, 0, 7); c.stroke(); c.restore();
    texto(c, 'MENDOZA', s.x+w*0.1, s.y+w*0.085, w*0.7, {c:col, alto:w*0.17, fuente:'Inter, sans-serif', peso:700});
    texto(c, 'GOBIERNO', s.x+w*0.1, s.y-w*0.085, w*0.7, {c:col, alto:w*0.17, fuente:'Inter, sans-serif', peso:700}); },
  medimas(c, s){ const col = s.c || '#fff', w = s.ancho||0.32; texto(c, 'MEDIMÁS', s.x, s.y, w, {c:col, alto:w*0.22, peso:800, estirar:true});
    texto(c, 'Sistema Mutual de Salud', s.x, s.y-w*0.15, w*0.7, {c:col, alto:w*0.06, fuente:'Inter, sans-serif', peso:500}); },
  secco(c, s){ texto(c, 'Secco', s.x, s.y, s.ancho||0.2, {c:s.c || '#fff', alto:(s.ancho||0.2)*0.42, fuente:'Georgia, serif', peso:700, italica:true}); },
  cata(c, s){ const col = s.c || '#fff', w = s.ancho||0.34; texto(c, 'CATA', s.x, s.y, w, {c:col, alto:w*0.32, peso:800, fuente:'Inter, sans-serif', esp:0.012, estirar:true});
    texto(c, 'Internacional', s.x+w*0.18, s.y-w*0.2, w*0.4, {c:col, alto:w*0.07, fuente:'Inter, sans-serif', peso:600}); },
  montemar(c, s){ const col = s.c || '#fff', w = s.ancho||0.26; c.save(); c.fillStyle = col; c.beginPath(); c.moveTo(px(s.x-w*0.5), py(s.y-w*0.05)); c.lineTo(px(s.x-w*0.42), py(s.y+w*0.07)); c.lineTo(px(s.x-w*0.34), py(s.y-w*0.05)); c.fill(); c.restore();
    texto(c, 'Montemar', s.x+w*0.08, s.y, w*0.8, {c:col, alto:w*0.17, fuente:'Inter, sans-serif', peso:700}); },
  supercanal(c, s){ const col = s.c || '#fff', w = s.ancho||0.28; c.save(); c.fillStyle = col; c.beginPath(); c.arc(px(s.x-w*0.42), py(s.y), U(w*0.06), 0, 7); c.fill(); c.restore();
    texto(c, 'supercanal', s.x+w*0.08, s.y, w*0.8, {c:col, alto:w*0.16, fuente:'Inter, sans-serif', peso:700}); },
  andesmar(c, s){ texto(c, 'ANDESMAR', s.x, s.y, s.ancho||0.34, {c:s.c || '#222', alto:(s.ancho||0.34)*0.2, peso:800, italica:true, inclinar:0.2, estirar:true}); },
  'mendoza-espiritu'(c, s){ const col = s.c || '#c0392b', w = s.ancho||0.3; texto(c, 'MendozA', s.x, s.y+w*0.04, w, {c:col, alto:w*0.27, fuente:'Georgia, serif', peso:700, italica:true});
    texto(c, 'espíritu grande', s.x+w*0.08, s.y-w*0.15, w*0.6, {c:col, alto:w*0.1, fuente:'Inter, sans-serif', peso:500}); },
  cien(c, s){ texto(c, 'Cien', s.x, s.y, s.ancho||0.22, {c:s.c || '#fff', alto:(s.ancho||0.22)*0.45, fuente:'Georgia, serif', peso:400, italica:true}); },
  yasta(c, s){ const col = s.c || '#d22', w = s.ancho||0.34; if(s.fondo) caja(c, s.x, s.y, w*1.05, w*0.36, s.fondo, 0.01); texto(c, 'Yastá', s.x-w*0.1, s.y, w*0.7, {c:col, alto:w*0.3, fuente:'Inter, sans-serif', peso:800, borde:s.borde, bordeW:0.006});
    c.save(); c.strokeStyle = s.c2 || '#2a3f8f'; c.lineWidth = U(0.006); c.beginPath(); c.arc(px(s.x+w*0.38), py(s.y), U(w*0.11), 0, 7); c.stroke(); c.restore();
    texto(c, 'BAYER', s.x+w*0.38, s.y, w*0.18, {c:s.c2 || '#2a3f8f', alto:w*0.06, fuente:'Inter, sans-serif', peso:800}); },
  xerox(c, s){ const col = s.c || '#1d3c8f', w = s.ancho||0.34; texto(c, 'XEROX', s.x, s.y+w*0.04, w, {c:col, alto:w*0.3, fuente:'Inter, sans-serif', peso:800, estirar:true});
    texto(c, 'SIX S.A.', s.x, s.y-w*0.18, w*0.5, {c:col, alto:w*0.12, fuente:'Inter, sans-serif', peso:800}); },
  aconcagua(c, s){ const col = s.c || '#fff', w = s.ancho||0.36; c.save(); c.fillStyle = col;
    for(let i=0;i<8;i++){ const a = i*Math.PI/4; c.beginPath(); c.arc(px(s.x+Math.cos(a)*w*0.07), py(s.y+w*0.2+Math.sin(a)*w*0.07), U(w*0.04), 0, 7); c.fill(); }
    c.restore(); texto(c, 'ACONCAGUA', s.x, s.y, w, {c:col, alto:w*0.17, fuente:'Inter, sans-serif', peso:800, estirar:true});
    texto(c, 'VIAJES · TURISMO', s.x, s.y-w*0.13, w*0.45, {c:col, alto:w*0.05, fuente:'Inter, sans-serif', peso:600}); },
  amaru(c, s){ const col = s.c || '#fff', w = s.ancho||0.36; texto(c, 'a.m.a.r.u.', s.x, s.y+w*0.04, w, {c:col, alto:w*0.25, peso:800, estirar:true});
    texto(c, 'ASOCIACIÓN MUTUAL AYUDA RECÍPROCA UNIDOS', s.x, s.y-w*0.13, w*0.9, {c:col, alto:w*0.04, fuente:'Inter, sans-serif', peso:600}); },
  centromed(c, s){ texto(c, 'CENTROMED', s.x, s.y, s.ancho||0.36, {c:s.c || '#fff', alto:(s.ancho||0.36)*0.17, fuente:'Inter, sans-serif', peso:800, estirar:true}); },
  guerreiro(c, s){ const col = s.c || '#fff', w = s.ancho||0.4; texto(c, 'GUERREIRO', s.x, s.y+w*0.1, w, {c:col, alto:w*0.17, fuente:'Georgia, serif', peso:700, estirar:true});
    texto(c, 'DEPORTES', s.x, s.y-w*0.1, w*0.8, {c:col, alto:w*0.17, fuente:'Georgia, serif', peso:700, estirar:true}); },
  farmacias(c, s){ const col = s.c || '#fff', w = s.ancho||0.4; // Mitre, cadena de farmacias
    texto(c, 'mitre', s.x, s.y+w*0.05, w*0.8, {c:col, alto:w*0.3, fuente:'Georgia, serif', peso:700, italica:true, inclinar:0.15});
    c.save(); c.fillStyle = col; c.translate(px(s.x+w*0.05), py(s.y+w*0.26)); c.beginPath();
    for(let i=0;i<10;i++){ const r = U(w*(i%2 ? 0.025 : 0.06)), a = -Math.PI/2+i*Math.PI/5; c.lineTo(Math.cos(a)*r, Math.sin(a)*r); } c.fill(); c.restore();
    texto(c, 'CADENA DE FARMACIAS', s.x, s.y-w*0.17, w*0.8, {c:col, alto:w*0.07, fuente:'Inter, sans-serif', peso:700}); },
  telekino(c, s){ const w = s.ancho||0.3; texto(c, 'Tele', s.x-w*0.12, s.y+w*0.13, w*0.5, {c:'#e8a020', alto:w*0.26, fuente:'Inter, sans-serif', peso:800, borde:'#c02a26', bordeW:0.004});
    texto(c, 'Kino', s.x+w*0.05, s.y-w*0.1, w*0.6, {c:'#3aa84a', alto:w*0.3, fuente:'Inter, sans-serif', peso:800, borde:'#2a5fd0', bordeW:0.004}); },
  casino(c, s){ const col = s.c || '#fff', w = s.ancho||0.34; texto(c, 'CASINO', s.x, s.y+w*0.1, w*0.75, {c:col, alto:w*0.18, fuente:'Georgia, serif', peso:400, esp:0.006});
    texto(c, 'MENDOZA', s.x, s.y-w*0.1, w, {c:col, alto:w*0.2, fuente:'Georgia, serif', peso:400}); },
  campeones(c, s){ const col = s.c || '#d9b54a'; texto(c, s.n || 'CAMPEONES', s.x, s.y, s.ancho||0.3, {c:col, alto:0.05, peso:700, italica:true}); },
};
// en las mangas (de costado, a lo largo de la manga) o en los hombros (cerca del cuello, a los dos lados)
function enLados(c, s, dibujar, x, y, ang){
  [1, -1].forEach(l=>{
    c.save(); silueta(c); c.clip();
    c.translate(px(l*x), py(y)); c.rotate(l*ang*Math.PI/180); c.translate(-px(0), -py(0));
    dibujar(l); c.restore();
  });
}
function sponsor(c, s){
  if(!s) return;
  if(s.manga) return enLados(c, s, ()=>sponsor(c, {...s, manga:false, chico:true, x:0, y:0, ancho:s.ancho || 0.16}), 0.6, 0.985, 47);
  if(s.hombro) return enLados(c, s, ()=>sponsor(c, {...s, hombro:false, chico:true, x:0, y:0, ancho:s.ancho || 0.12}), 0.3, 1.16, -18);
  const o = {x:0, y:0.72, ...s};
  if(!s.chico){ const k = o.n==='macro' ? 1.25 : 1.4; o.ancho = (o.ancho || 0.36)*k; if(o.alto) o.alto *= k; }
  if(o.img && imgs[o.img + '!']) { const i = imgs[o.img + '!']; const w = U(o.ancho || 0.4), h = w*i.height/i.width; c.drawImage(i, px(o.x)-w/2, py(o.y)-h/2, w, h); return; }
  if(SPONSORS[o.n]) return SPONSORS[o.n](c, o);
  if(o.fondo) caja(c, o.x, o.y, (o.ancho||0.4)*1.08, o.alto ? o.alto*1.5 : (o.ancho||0.4)*0.3, o.fondo, 0.015);
  texto(c, o.txt || o.n, o.x, o.y, o.ancho || 0.4, {c:o.c || '#fff', alto:o.alto || 0.08, peso:o.peso || 800, fuente:o.fuente, italica:o.italica, esp:o.esp});
}

// marcas: logo chico en el pecho (del lado de quien mira, a la izquierda) y, en algunas, adornos en mangas/hombros
const MARCAS = {
  adidas(c, m, f){ const col = m.c || '#fff';
    if(m.tiras !== false){ // las tres tiras sobre hombros y mangas
      c.save(); silueta(c); c.clip(); c.strokeStyle = col; c.lineWidth = U(0.011);
      [-1, 1].forEach(s=>{ for(let k=0;k<3;k++){ const o = (k-1)*0.024; c.beginPath(); c.moveTo(px(s*(0.22+o*0.3)), py(1.262 - Math.abs(o)*0.2 + o*0.1)); c.lineTo(px(s*(0.43+o*0.35)), py(1.19+o*0.6)); c.lineTo(px(s*(0.745+o*0.75)), py(0.82+o*0.85)); c.stroke(); } });
      c.restore();
    }
    // trébol
    const x = m.x ?? -0.2, y = m.y ?? 1.0, r = 0.022; c.save(); c.fillStyle = col;
    [[-1.3, -0.2, -0.6], [0, 0.6, 0], [1.3, -0.2, 0.6]].forEach(([dx, dy, rot])=>{ c.save(); c.translate(px(x+dx*r), py(y+dy*r)); c.rotate(rot); c.beginPath(); c.ellipse(0, 0, U(r*0.55), U(r*1.15), 0, 0, 7); c.fill(); c.restore(); });
    c.fillRect(px(x-r*2), py(y-r*0.95), U(r*4), U(r*0.22));
    c.restore(); texto(c, 'adidas', x, y-r*1.75, 0.09, {c:col, alto:0.03, fuente:'Inter, sans-serif', peso:700}); },
  kappa(c, m, f){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 0.995;
    if(m.cinta){ // la cinta con omini en los hombros
      c.save(); silueta(c); c.clip(); c.strokeStyle = m.cinta; c.lineWidth = U(0.035);
      [-1, 1].forEach(s=>{ c.beginPath(); c.moveTo(px(s*0.21), py(1.262)); c.lineTo(px(s*0.43), py(1.19)); c.lineTo(px(s*0.74), py(0.83)); c.stroke(); });
      c.strokeStyle = m.cintaLetra || col; c.lineWidth = U(0.005); c.setLineDash([U(0.012), U(0.018)]);
      [-1, 1].forEach(s=>{ c.beginPath(); c.moveTo(px(s*0.21), py(1.262)); c.lineTo(px(s*0.43), py(1.19)); c.lineTo(px(s*0.74), py(0.83)); c.stroke(); });
      c.restore();
    }
    if(m.ominiManga) enLados(c, m, ()=>omini(c, 0, 0, 0.11, m.ominiManga), 0.6, 0.985, 47);
    omini(c, x, y+0.012, 0.05, col); texto(c, 'Kappa', x, y-0.04, 0.08, {c:col, alto:0.028, fuente:'Inter, sans-serif', peso:800}); },
  puma(c, m){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 1.0; texto(c, 'PUMA', x, y, 0.1, {c:col, alto:0.04, fuente:'Inter, sans-serif', peso:800});
    c.save(); c.strokeStyle = col; c.lineWidth = U(0.006); c.beginPath(); c.moveTo(px(x-0.03), py(y+0.03)); c.quadraticCurveTo(px(x), py(y+0.06), px(x+0.04), py(y+0.035)); c.stroke(); c.restore(); },
  topper(c, m){ const col = m.c || '#1d3c8f', x = m.x ?? -0.2, y = m.y ?? 1.0;
    c.save(); c.strokeStyle = col; c.lineWidth = U(0.012); c.beginPath(); c.arc(px(x), py(y+0.02), U(0.025), 0, 7); c.stroke(); c.restore();
    texto(c, 'T', x, y+0.02, 0.03, {c:col, alto:0.03, fuente:'Inter, sans-serif', peso:800});
    texto(c, 'Topper', x, y-0.03, 0.09, {c:col, alto:0.028, fuente:'Inter, sans-serif', peso:800, italica:true}); },
  mitre(c, m){ texto(c, 'mitre', m.x ?? -0.2, m.y ?? 1.0, 0.1, {c:m.c || '#fff', alto:0.04, fuente:'Inter, sans-serif', peso:800}); },
  lyon(c, m){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 1.0;
    c.save(); c.fillStyle = col; c.beginPath(); c.moveTo(px(x-0.022), py(y+0.035)); c.lineTo(px(x+0.022), py(y+0.035)); c.lineTo(px(x), py(y-0.015)); c.closePath(); c.fill(); c.restore();
    texto(c, 'LYON', x, y-0.04, 0.07, {c:col, alto:0.024, fuente:'Inter, sans-serif', peso:800}); },
  onefit(c, m){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 1.0;
    c.save(); c.strokeStyle = col; c.lineWidth = U(0.01); c.beginPath(); c.moveTo(px(x-0.025), py(y+0.035)); c.lineTo(px(x), py(y-0.005)); c.lineTo(px(x+0.025), py(y+0.035)); c.stroke(); c.restore();
    texto(c, 'ONEFIT', x, y-0.035, 0.08, {c:col, alto:0.022, fuente:'Inter, sans-serif', peso:800}); },
  ilossso(c, m){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 1.0, w = 0.05; // escudito con IO
    c.save(); c.strokeStyle = col; c.lineWidth = U(0.007); c.beginPath(); c.moveTo(px(x-w/2), py(y+w*0.55)); c.lineTo(px(x+w/2), py(y+w*0.55)); c.lineTo(px(x+w/2), py(y)); c.quadraticCurveTo(px(x+w/2), py(y-w*0.5), px(x), py(y-w*0.65)); c.quadraticCurveTo(px(x-w/2), py(y-w*0.5), px(x-w/2), py(y)); c.closePath(); c.stroke(); c.restore();
    texto(c, 'IO', x, y, w*0.7, {c:col, alto:w*0.6, peso:800}); },
  reusch(c, m){ texto(c, 'reusch', m.x ?? -0.2, m.y ?? 1.0, 0.1, {c:m.c || '#fff', alto:0.035, fuente:'Inter, sans-serif', peso:800}); },
  dimen(c, m){ texto(c, 'DIMEN', m.x ?? -0.2, m.y ?? 1.0, 0.09, {c:m.c || '#fff', alto:0.032, peso:800}); },
  culmen(c, m){ texto(c, 'CULMEN', m.x ?? -0.2, m.y ?? 1.0, 0.1, {c:m.c || '#fff', alto:0.03, peso:800}); },
};
function omini(c, x, y, h, col){ // dos figuras sentadas espalda con espalda
  c.save(); c.fillStyle = col;
  [-1, 1].forEach(s=>{
    c.beginPath(); c.arc(px(x+s*h*0.22), py(y+h*0.34), U(h*0.11), 0, 7); c.fill();
    c.beginPath(); c.moveTo(px(x+s*h*0.05), py(y+h*0.2)); c.lineTo(px(x+s*h*0.3), py(y+h*0.18)); c.lineTo(px(x+s*h*0.48), py(y-h*0.05));
    c.lineTo(px(x+s*h*0.4), py(y-h*0.1)); c.lineTo(px(x+s*h*0.22), py(y+h*0.02)); c.lineTo(px(x+s*h*0.05), py(y-h*0.3)); c.closePath(); c.fill();
  });
  c.restore();
}
function marca(c, m, f){
  if(!m) return;
  if(MARCAS[m.n]) return MARCAS[m.n](c, m, f);
  texto(c, m.txt || m.n, m.x ?? -0.2, m.y ?? 1.0, m.ancho || 0.11, {c:m.c || '#fff', alto:m.alto || 0.032, peso:800, fuente:m.fuente, italica:m.italica});
}

// ---------- la tela entera ----------
export async function cargarRecursos(f){
  const ESC = await cargar('escudo.png');
  for(const s of [f.sponsor, ...(f.sponsors||[])]) if(s && s.img) imgs[s.img+'!'] = await cargar(s.img);
  try{ await Promise.all(['800 40px "Barlow Condensed"', '700 40px Inter', '800 40px Inter'].map(x=>document.fonts.load(x))); }catch(e){}
  return ESC;
}
export function pintarTela(f, atras, ESC){
  const cv = document.createElement('canvas'); cv.width = TELA_W; cv.height = TELA_H;
  const c = cv.getContext('2d');
  c.fillStyle = oscurecer(f.base, 0.8); c.fillRect(0, 0, TELA_W, TELA_H);
  c.save(); silueta(c); c.clip();
  c.fillStyle = f.base; c.fillRect(0, 0, TELA_W, TELA_H);
  if(f.mangas){ c.save(); recortar(c, 'mangas'); c.fillStyle = f.mangas; c.fillRect(0, 0, TELA_W, TELA_H); c.restore(); }
  c.restore();
  for(const k of f.capas || []) if(!(atras ? k.soloFrente : k.soloEspalda)) capa(c, k, atras);
  punos(c, f);
  cuello(c, f, atras);
  if(!atras){
    escudo(c, f, ESC);
    marca(c, f.marca, f);
    sponsor(c, f.sponsor);
    for(const s of f.sponsors || []) if(!s.espalda) sponsor(c, s);
  } else {
    if(f.marca && f.marca.n==='adidas') MARCAS.adidas(c, {...f.marca, x:-9}, f); // tiras también atrás
    if(f.marca && f.marca.n==='kappa' && (f.marca.cinta || f.marca.ominiManga)) MARCAS.kappa(c, {...f.marca, x:-9}, f);
    for(const s of f.sponsors || []) if(s.manga || s.hombro) sponsor(c, s);
    for(const s of f.sponsors || []) if(s.espalda) sponsor(c, {...s, y:s.y ?? 1.08});
    const n = f.numero || {};
    if(n!==false) texto(c, n.n || '10', 0, 0.62, 0.4, {c:n.c || f.sponsor?.c || '#fff', alto:0.5, peso:800, borde:n.borde, bordeW:0.01});
  }
  // sombras suaves de tela: pliegues y costuras
  c.save(); silueta(c); c.clip();
  const g = c.createLinearGradient(px(-0.41), 0, px(0.41), 0);
  g.addColorStop(0, 'rgba(0,0,0,.10)'); g.addColorStop(0.18, 'rgba(0,0,0,0)'); g.addColorStop(0.82, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.10)');
  c.fillStyle = g; c.fillRect(0, 0, TELA_W, TELA_H);
  c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 2;
  [-1, 1].forEach(s=>{ c.beginPath(); c.moveTo(px(s*0.43), py(1.19)); c.quadraticCurveTo(px(s*0.4), py(1.05), px(s*0.425), py(0.925)); c.stroke(); });
  c.restore();
  return cv;
}

// ---------- visor ----------
export function crearVisor(el, op = {}){
  let renderer;
  try{ renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:!!op.captura}); }
  catch(e){ return visorPlano(el); }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.18;
  el.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y';
  const DIST = 3.5;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20); cam.position.set(0, 0.05, DIST);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8890a8, 1.6));
  const sol = new THREE.DirectionalLight(0xffffff, 1.7); sol.position.set(1.2, 1.6, 2.4); scene.add(sol);
  const luz2 = new THREE.DirectionalLight(0xbfd4ff, 0.7); luz2.position.set(-2, 0.5, -2); scene.add(luz2);
  const grupo = new THREE.Group(); scene.add(grupo);
  const gF = mallaLado(false), gB = mallaLado(true);
  const mat = () => new THREE.MeshStandardMaterial({roughness:0.78, metalness:0, side:THREE.FrontSide});
  const mF = new THREE.Mesh(gF, mat()), mB = new THREE.Mesh(gB, mat());
  grupo.add(mF, mB);
  const ctl = new OrbitControls(cam, renderer.domElement);
  ctl.enableZoom = false; ctl.enablePan = false; ctl.enableDamping = true; ctl.dampingFactor = 0.08;
  ctl.minPolarAngle = Math.PI*0.32; ctl.maxPolarAngle = Math.PI*0.68;
  ctl.autoRotate = !op.quieta; ctl.autoRotateSpeed = 1.6;
  ctl.addEventListener('start', ()=>{ ctl.autoRotate = false; });
  const quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(quieto) ctl.autoRotate = false;
  function tam(){ const w = el.clientWidth || 300, h = el.clientHeight || 300; renderer.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); cam.position.setLength(DIST*Math.max(1, 1.05*h/w)); }
  const ro = new ResizeObserver(tam); ro.observe(el); tam();
  let vivo = true, visible = true;
  const io = new IntersectionObserver(es=>{ visible = es[0].isIntersecting; }); io.observe(el);
  (function loop(){ if(!vivo) return; requestAnimationFrame(loop); if(!visible) return; ctl.update(); renderer.render(scene, cam); })();
  const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return {
    async mostrar(f){
      const ESC = await cargarRecursos(f);
      for(const [m, atras] of [[mF, false], [mB, true]]){ if(m.material.map) m.material.map.dispose(); m.material.map = tex(pintarTela(f, atras, ESC)); m.material.needsUpdate = true; }
    },
    frente(){ ctl.autoRotate = false; cam.position.set(0, 0.05, cam.position.length()); ctl.update(); },
    angulo(a){ ctl.autoRotate = false; const L = cam.position.length(); cam.position.set(Math.sin(a)*L, 0.05, Math.cos(a)*L); ctl.update(); },
    girar(on){ ctl.autoRotate = on && !quieto; },
    captura(){ renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png'); },
    destruir(){ vivo = false; ro.disconnect(); io.disconnect(); ctl.dispose(); renderer.dispose(); renderer.domElement.remove(); }
  };
}
// sin WebGL: el frente pintado, plano
function visorPlano(el){
  const cv = document.createElement('canvas'); cv.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block';
  el.appendChild(cv);
  return {
    async mostrar(f){ const ESC = await cargarRecursos(f); const t = pintarTela(f, false, ESC); cv.width = t.width; cv.height = t.height;
      const c = cv.getContext('2d'); c.save(); silueta(c); c.clip(); c.drawImage(t, 0, 0); c.restore(); },
    frente(){}, girar(){}, captura(){ return cv.toDataURL(); }, destruir(){ cv.remove(); }
  };
}

// Camiseta en 3D para ¿De qué año es la camiseta?
//
// La forma (cuerpo hueco con pliegues, mangas en tubo y cuello con volumen) está en camiseta-malla.js. Acá se pinta la
// tela en canvas a partir de una ficha (camisetas/disenos.js): colores, dibujo (rayas, franjas, bandas, degradés...),
// puños, escudo, marca y sponsors. Van tres telas: frente, espalda y mangas (cortas, o largas con larga: true).
//
//   import { crearVisor, pintarTela } from './js/camiseta3d.js';
//   const v = crearVisor(elemento);  v.mostrar(ficha);
//
// Los logos de marcas y sponsors están redibujados acá con formas y letras parecidas (no son los archivos
// oficiales). Si una ficha trae `img` en un logo (por ejemplo 'camisetas/logos/macro.png'), se usa esa imagen.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { prenda, largoManga } from './camiseta-malla.js';

// ---------- silueta plana (medio lado derecho, de arriba al centro hacia abajo al centro), para cuando no hay WebGL ----------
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
const AXILA = 0.6, LARGO = 1.3;
const Y = y => y < AXILA ? AXILA-(AXILA-y)*LARGO : y;
const BX0 = -0.85, BX1 = 0.85, BYL0 = -0.02, BY0 = Y(BYL0), BY1 = 1.29; // caja de la tela
export const TELA_W = 1024, TELA_H = Math.round(TELA_W*(BY1-BY0)/(BX1-BX0));
const PXU = TELA_W/(BX1-BX0); // píxeles por unidad
const px = x => (x-BX0)*PXU, py = y => (BY1-Y(y))*PXU;

// ---------- utilidades de pintura ----------
function camino(c, pts){ c.beginPath(); pts.forEach(([x,y],i)=>i ? c.lineTo(px(x), py(y)) : c.moveTo(px(x), py(y))); c.closePath(); }
let PLANO = false; // true: la remera plana (sin WebGL), recortada a la silueta; false: los paños sueltos, sin recorte
function silueta(c){ if(PLANO) return camino(c, CONTORNO); c.beginPath(); c.rect(-TELA_W*2, -TELA_H*2, TELA_W*5, TELA_H*5); }
// zonas: cuerpo (sin mangas), mangas, todo
function recortar(c, zona){
  if(!PLANO) return;
  silueta(c); c.clip();
  // las mangas: por fuera del cuerpo (±0.414 arriba de la axila, ±0.43 abajo, donde la manga baja hasta el puño)
  const A = py(0.925);
  if(zona==='mangas'){ c.beginPath(); c.rect(px(0.414), 0, TELA_W, A); c.rect(px(0.43), A, TELA_W, TELA_H); c.rect(0, 0, px(-0.414), A); c.rect(0, A, px(-0.43), TELA_H); c.clip(); }
  else if(zona==='cuerpo'){ c.beginPath(); c.rect(px(-0.414), 0, px(0.414)-px(-0.414), A); c.rect(px(-0.43), A, px(0.43)-px(-0.43), TELA_H); c.clip(); }
}
const U = v => v*PXU; // largo en unidades -> píxeles
const hexN = h => parseInt(h.length===4 ? h[1]+h[1]+h[2]+h[2]+h[3]+h[3] : h.slice(1), 16); // '#fff' o '#ffffff' -> número
function luz(hex){ const n = hexN(hex); return ((n>>16)*0.3+(n>>8&255)*0.59+(n&255)*0.11)/255; }
function oscurecer(hex, f){
  const n = hexN(hex), r = n>>16, g = n>>8&255, b = n&255;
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
      // se repiten hacia los costados (cubren las mangas) salvo con unica: true
      const n = k.n || 5, p = Wc/n, w = p*(k.w ?? .5), off = (k.off ?? 0)*(atras && k.unica ? -1 : 1);
      for(let i=(k.unica ? 0 : -4); i<n+(k.unica ? 0 : 4); i++){
        const x = X0 + (i+off)*p + (p-w)/2;
        c.fillRect(atras && k.unica ? X0+X1-x-w : x, 0, w, TELA_H);
      }
      break;
    }
    case 'finas': { // líneas finas verticales (o inclinadas con ang), corridas off unidades
      c.translate(TELA_W/2, TELA_H/2); c.rotate((k.ang||0)*Math.PI/180); c.translate(-TELA_W/2, -TELA_H/2);
      const p = U(k.paso || 0.05), w = U(k.w || 0.006);
      for(let x=-TELA_W+U(k.off || 0); x<TELA_W*2; x+=p) c.fillRect(x, -TELA_H, w, TELA_H*3);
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
      c.globalAlpha = k.alfa ?? 1;
      // el degradé necesita un color con transparencia al final: se arma con el mismo color
      const n = hexN(k.c);
      const g2 = c.createLinearGradient(0, py(k.desde==='arriba' ? 1.27 : 0), 0, py(k.hasta ?? 0.65));
      g2.addColorStop(0, k.c); g2.addColorStop(1, 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+',0)');
      c.fillStyle = g2; c.fillRect(-TELA_W, -TELA_H, TELA_W*3, TELA_H*3);
      break;
    }
    case 'hombros': // canesú: la parte de arriba (hombros y mangas) desde y
      c.fillRect(-TELA_W, -TELA_H, TELA_W*3, TELA_H+py(k.y ?? 1.0)); break;
    case 'costados': { // paneles a los costados del cuerpo, de la axila (y1) al ruedo (y0); con punta se afinan hacia abajo
      const w = k.w || 0.08, y1 = k.y1 ?? 0.925, y0 = k.y0 ?? -0.1;
      [-1, 1].forEach(s=>{
        const e = s*0.43, i = s*(0.41-w);
        camino(c, k.punta ? [[e, y1], [i, y1], [s*(0.41-w*0.6), (y1+y0)/2+0.1], [s*0.4, y0], [e, y0]] : [[e, y1], [i, y1], [i, y0], [e, y0]]);
        c.fill();
      });
      break;
    }
    case 'cuadros': case 'rombos': { // grilla de rombos (o cuadros) entre y0 e y1; estirar alarga los rombos en vertical
      const t = U(k.tam || 0.08), y0 = py(k.y1 ?? 1.3), y1 = py(k.y0 ?? 0);
      c.beginPath(); c.rect(-TELA_W, y0, TELA_W*3, y1-y0); c.clip();
      c.translate(TELA_W/2, k.t==='rombos' ? y0 : (y0+y1)/2);
      if(k.t==='rombos'){ c.scale(1, k.estirar || 1); c.rotate(Math.PI/4); }
      const L = Math.ceil(TELA_W*2/t);
      for(let j=-L; j<L; j++) for(let i=-L+((j%2+2)%2); i<L; i+=2) c.fillRect(i*t, j*t, t, t);
      break;
    }
    case 'triangulos': { // filas de triángulos (arriba y abajo alternados) entre y0 e y1
      const t = U(k.tam || 0.06), h = t*0.9, ya = py(k.y1 ?? 1.3), yb = py(k.y0 ?? 0);
      for(let j=0, y=ya; y<yb; j++, y+=h) for(let x=(j%2 ? -t/2 : 0)-t; x<TELA_W+t; x+=t){
        c.beginPath(); c.moveTo(x+t*0.08, y+h*0.92); c.lineTo(x+t/2, y+h*0.1); c.lineTo(x+t*0.92, y+h*0.92); c.closePath(); c.fill();
      }
      break;
    }
    case 'puntos': { // lunares o estrellitas sueltas, entre y0 e y1
      const r = U(k.r || 0.008), p = U(k.paso || 0.06), ya = py(k.y1 ?? 1.3), yb = py(k.y0 ?? -0.1);
      // guion: rayitas horizontales en vez de puntos (filas de guiones)
      for(let j=0, y=ya; y<yb; j++, y+=p) for(let x=(j%2 ? p/2 : 0); x<TELA_W; x+=p){
        const rr = r*(k.crece ? 0.4+0.9*(y-ya)/(yb-ya) : 1);
        c.beginPath(); c.ellipse(x, y, rr*(k.guion || 1), rr, 0, 0, 7); c.fill();
      }
      break;
    }
    case 'ondas': { // líneas onduladas horizontales (o en zigzag con angular)
      const p = U(k.paso || 0.06), L = U(k.largo||0.12), A = U(k.alto||0.02); c.lineWidth = U(k.w || 0.012);
      const f = x => k.angular ? (2*Math.abs(((x/L)%2+2)%2-1)-1)*A : Math.sin(x/L*Math.PI)*A;
      for(let y=py(k.y1 ?? 1.3); y<py(k.y0 ?? 0); y+=p){ c.beginPath(); for(let x=0;x<=TELA_W;x+=8) c.lineTo(x, y+f(x)); c.stroke(); }
      break;
    }
    case 'marcaAgua': { // el monograma CSIR del escudo, grande y tenue (x, y, r en unidades)
      const m = monograma(k.c); if(!m) break;
      const r = U(k.r || 0.4), x = atras ? -(k.x ?? 0) : (k.x ?? 0);
      c.globalAlpha = k.alfa ?? 0.4; c.drawImage(m, px(x)-r, py(k.y ?? 0.4)-r, r*2, r*2);
      break;
    }
    case 'chevron': { // V grande en el pecho
      const sube = k.sube ?? 0.3; // cuánto sube hacia los hombros
      c.lineWidth = U(k.w || 0.06); c.beginPath(); c.moveTo(px(-0.45), py(k.y + sube)); c.lineTo(px(0), py(k.y)); c.lineTo(px(0.45), py(k.y + sube)); c.stroke();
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
  const interior = k.interior || oscurecer(f.base, 0.55);
  if(tipo==='v' || tipo==='cruzado'){
    const fondo = k.fondo ?? 1.07;
    c.fillStyle = interior; c.beginPath(); c.moveTo(px(-0.16), py(1.3)); c.lineTo(px(0), py(fondo+0.03)); c.lineTo(px(0.16), py(1.3)); c.fill();
    c.strokeStyle = col; c.lineWidth = U(k.w || 0.034);
    c.beginPath(); c.moveTo(px(-0.18), py(1.29)); c.lineTo(px(0), py(fondo)); c.lineTo(px(0.18), py(1.29)); c.stroke();
    if(tipo==='cruzado'){ c.lineWidth = U(0.03); c.beginPath(); c.moveTo(px(-0.04), py(fondo+0.03)); c.lineTo(px(0.05), py(fondo+0.11)); c.stroke(); }
    if(k.ribete){ c.strokeStyle = k.ribete; c.lineWidth = U(0.008); c.beginPath(); c.moveTo(px(-0.2), py(1.27)); c.lineTo(px(0), py(fondo-0.03)); c.lineTo(px(0.2), py(1.27)); c.stroke(); }
  } else if(tipo==='polo'){
    c.fillStyle = interior; c.beginPath(); c.moveTo(px(-0.15), py(1.3)); c.quadraticCurveTo(px(0), py(1.15), px(0.15), py(1.3)); c.fill();
    if(k.abierto){ // sin botones: el escote en V bajo el cuello
      c.beginPath(); c.moveTo(px(-0.07), py(1.2)); c.lineTo(px(0), py(k.fondo ?? 1.1)); c.lineTo(px(0.07), py(1.2)); c.fill();
      if(k.ribete){ c.strokeStyle = k.ribete; c.lineWidth = U(0.007); c.beginPath(); c.moveTo(px(-0.075), py(1.2)); c.lineTo(px(0), py((k.fondo ?? 1.1)-0.01)); c.lineTo(px(0.075), py(1.2)); c.stroke(); }
    } else { // tapita con botones
      c.fillStyle = k.tapa || f.base; c.fillRect(px(-0.03), py(1.17), U(0.06), U(0.13));
      c.strokeStyle = oscurecer(f.base, 0.7); c.lineWidth = U(0.004); c.strokeRect(px(-0.03), py(1.17), U(0.06), U(0.13));
      if(k.botones !== false){ c.fillStyle = k.botones || col; [1.12, 1.06].forEach(y=>{ c.beginPath(); c.arc(px(0), py(y), U(0.009), 0, 7); c.fill(); }); }
    }
    // solapas
    c.fillStyle = col;
    // solapas: echadas sobre el pecho, del cuello hasta la punta
    const sol = s => { c.beginPath(); c.moveTo(px(s*0.02), py(1.19)); c.quadraticCurveTo(px(s*0.1), py(1.2), px(s*0.2), py(1.28)); c.lineTo(px(s*0.24), py(1.26)); c.lineTo(px(s*0.13), py(1.09)); c.closePath(); };
    [-1, 1].forEach(s=>{ sol(s); c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = U(0.004); c.stroke(); });
    if(k.ribete){ c.strokeStyle = k.ribete; c.lineWidth = U(0.007); [-1, 1].forEach(s=>{ c.beginPath(); c.moveTo(px(s*0.225), py(1.25)); c.lineTo(px(s*0.125), py(1.1)); c.stroke(); }); }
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
// 'blanco' / 'color' (bordado de un color: 'blanco' deja las partes claras del escudo, 'color' las oscuras),
// 'monograma' (solo el CSIR del medio con su aro, de un color: el de los años 70-90 y el de 2017-2021).
// fondo: disco de color detrás · aro: 'estrellas' (la corona de estrellas de 2000-01)
let ESC_G = null; // el escudo cargado, para las capas que lo usan (marca de agua)
const EC = {x:223, y:387, r:152}; // el círculo del monograma dentro de escudo.png (446 x 609)
const tintes = {};
function tenido(ESC, sx, sy, sw, sh, col, claro){
  const key = [sx, sy, sw, sh, col, claro].join();
  if(tintes[key]) return tintes[key];
  const t = document.createElement('canvas'); t.width = sw; t.height = sh;
  const tc = t.getContext('2d');
  if(sw===sh && sx===EC.x-EC.r){ tc.beginPath(); tc.arc(sw/2, sh/2, sw/2, 0, 7); tc.clip(); }
  tc.drawImage(ESC, sx, sy, sw, sh, 0, 0, sw, sh);
  const d = tc.getImageData(0, 0, sw, sh), p = d.data, n = hexN(col || '#ffffff');
  for(let i=0;i<p.length;i+=4){
    const l = (p[i]*0.3+p[i+1]*0.59+p[i+2]*0.11)/255, a = p[i+3]*(claro ? Math.max(0, l*1.4-0.3) : Math.max(0, 1.1-l*1.2));
    p[i] = n>>16; p[i+1] = n>>8&255; p[i+2] = n&255; p[i+3] = Math.min(255, a);
  }
  tc.putImageData(d, 0, 0);
  return tintes[key] = t;
}
function monograma(col){ return ESC_G ? tenido(ESC_G, EC.x-EC.r, EC.y-EC.r, EC.r*2, EC.r*2, col || '#fff', true) : null; }
function estrella(c, x, y, r){
  c.beginPath();
  for(let i=0;i<10;i++){ const rr = i%2 ? r*0.42 : r, a = -Math.PI/2+i*Math.PI/5; c.lineTo(x+Math.cos(a)*rr, y+Math.sin(a)*rr); }
  c.closePath(); c.fill();
}
function escudo(c, f, ESC){
  const e = f.escudo; if(!e || e.v==='no' || !ESC) return;
  const x = e.x ?? 0.2, y = e.y ?? 0.985, h = U((e.h ?? 0.15)*1.15);
  c.save();
  if(e.v==='monograma'){
    const r = h*0.5*(e.escala ?? 1);
    if(e.fondo){ c.fillStyle = e.fondo; c.beginPath(); c.arc(px(x), py(y), r*1.06, 0, 7); c.fill(); }
    c.drawImage(monograma(e.c), px(x)-r, py(y)-r, r*2, r*2);
  } else {
    const sinEstrella = e.v!=='estrella';
    const sy = sinEstrella ? 125 : 0, sh = ESC.height - sy, w = h*ESC.width/sh;
    if(e.fondo){ c.fillStyle = e.fondo; c.beginPath(); c.arc(px(x), py(y) + (sinEstrella ? 0 : h*0.1), w*0.52, 0, 7); c.fill(); }
    if(e.v==='blanco' || e.v==='color') c.drawImage(tenido(ESC, 0, sy, ESC.width, sh, e.c, e.v==='blanco'), px(x)-w/2, py(y)-h/2, w, h);
    else c.drawImage(ESC, 0, sy, ESC.width, sh, px(x)-w/2, py(y)-h/2, w, h);
    if(e.aro==='estrellas'){ // estrellitas alrededor del escudo
      c.fillStyle = e.c || '#fff';
      for(let i=0;i<16;i++){ const a = i/16*Math.PI*2; estrella(c, px(x)+Math.cos(a)*w*0.62, py(y)+Math.sin(a)*w*0.62, w*0.06); }
    }
  }
  c.restore();
}

// ---------- letras y logos ----------
// texto ajustado a un ancho (en unidades), centrado en (x, y)
function texto(c, txt, x, y, ancho, o = {}){ return textoPx(c, txt, px(x), py(y), ancho, o); }
function textoPx(c, txt, X, Y, ancho, o = {}){ // lo mismo, centrado en píxeles
  c.save();
  const peso = o.peso || 800, fam = o.fuente || '"Barlow Condensed", sans-serif', ital = o.italica ? 'italic ' : '';
  let tam = U(o.alto || 0.08);
  c.font = ital+peso+' '+tam+'px '+fam;
  if(o.esp) c.letterSpacing = U(o.esp)+'px';
  const m = c.measureText(txt).width;
  const sx = ancho && m > U(ancho) ? U(ancho)/m : (o.estirar && ancho ? U(ancho)/m : 1);
  c.translate(X, Y); if(o.rotar) c.rotate(o.rotar*Math.PI/180); c.scale(sx, 1);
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
function arco(c, x, y, r, col, arcos = 2){ // el logo de Macro: dos arcos y el punto (hasta 2023, un solo arco grueso)
  c.save(); c.fillStyle = col;
  (arcos===1 ? [[1, 0.64]] : [[1, 0.8], [0.7, 0.5]]).forEach(([a, b])=>{
    c.beginPath(); c.arc(px(x), py(y), U(r*a), Math.PI, 0); c.lineTo(px(x+r*b), py(y)); c.arc(px(x), py(y), U(r*b), 0, Math.PI, true); c.closePath(); c.fill();
  });
  c.beginPath(); c.arc(px(x), py(y-r*0.04), U(r*(arcos===1 ? 0.34 : 0.24)), 0, 7); c.fill(); // el punto: un círculo entero sobre la base
  c.restore();
}

// logos dibujados alrededor de un punto: a = ancla(x, y) y después dx, dy en unidades, sin el estirado del cuerpo
const ancla = (x, y) => { const X0 = px(x), Y0 = py(y); return {X:d=>X0+U(d), Y:d=>Y0-U(d)}; };
function T(c, a, txt, dx, dy, ancho, o){ return textoPx(c, txt, a.X(dx), a.Y(dy), ancho, o); }
function cajaA(c, a, dx, dy, w, h, col, r = 0.02, borde, bw = 0.006){
  c.save(); c.beginPath(); c.roundRect(a.X(dx-w/2), a.Y(dy+h/2), U(w), U(h), U(r));
  if(col){ c.fillStyle = col; c.fill(); }
  if(borde){ c.strokeStyle = borde; c.lineWidth = U(bw); c.stroke(); }
  c.restore();
}
const INTER = 'Inter, sans-serif', NEGRA = '"Arial Black", "Arial Bold", Inter, sans-serif', SERIF = 'Georgia, serif';
const SCRIPT = '"Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive';
let BASE_G = '#1b2346'; // el color de la tela que se está pintando (para los huecos de algunos logos)
function emblemaMendoza(c, X, Y, w, h, col, fondo){ // el óvalo del escudo de Mendoza (logo del Gobierno)
  c.save(); c.translate(X, Y); c.fillStyle = col;
  c.beginPath(); c.ellipse(0, 0, w/2, h/2, 0, 0, 7); c.fill();
  c.fillStyle = fondo; c.beginPath(); c.ellipse(0, 0, w/2*0.76, h/2*0.84, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(0, 0, w/2*0.76, h/2*0.84, 0, 0, 7); c.clip();
  c.fillStyle = col; c.fillRect(-w, h*0.12, w*2, h); // los cerros
  c.fillRect(-w*0.035, -h*0.24, w*0.07, h*0.4); // la pica
  c.beginPath(); c.moveTo(-w*0.14, -h*0.2); c.quadraticCurveTo(0, -h*0.42, w*0.12, -h*0.26); c.lineTo(w*0.1, -h*0.18); c.closePath(); c.fill(); // el gorro frigio
  c.restore();
}
function textoArco(c, txt, X, Y, R, o){ // letras sobre un arco (centro abajo, a R píxeles)
  c.save(); c.font = (o.peso || 800)+' '+o.tam+'px '+(o.fuente || SERIF); c.fillStyle = o.c || '#fff';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const anchos = [...txt].map(l=>c.measureText(l).width*(o.ajuste || 1)), total = anchos.reduce((a, b)=>a+b, 0);
  let ang = -total/R/2;
  [...txt].forEach((l, i)=>{
    const a = ang + anchos[i]/R/2; ang += anchos[i]/R;
    c.save(); c.translate(X+Math.sin(a)*R, Y+R-Math.cos(a)*R); c.rotate(a); c.scale(o.ajuste || 1, 1); c.fillText(l, 0, 0); c.restore();
  });
  c.restore();
}

// sponsors conocidos (o texto genérico): s = {n, c, fondo, x, y, ancho}
const SPONSORS = {
  macro(c, s){ const col = s.c || '#fff', k = (s.ancho||0.4)/0.4; arco(c, s.x, s.y+0.035*k, 0.12*k, col, s.arcos); texto(c, 'Macro', s.x, s.y-0.07*k, s.ancho||0.4, {c:col, fuente:INTER, peso:700, alto:0.115*k}); },
  // UNO: estilo 'diario' (recuadro blanco con DIARIO arriba y DE MENDOZA abajo, 1997-2005), 'diario2' (barras negras y
  // DIARIO DE MENDOZA abajo, 2005-2013), 'pestaña' (caja azul con diariouno.com.ar en una pestaña, 2022), 'letras' (solo las letras)
  uno(c, s){ const w = s.ancho||0.36, a = ancla(s.x, s.y), col = s.c || '#fff';
    if(s.estilo==='letras' || (!s.estilo && s.fondo===undefined && s.chico)){ // en las mangas va solo la palabra
      T(c, a, 'UNO', 0, w*0.04, w, {c:col, alto:w*0.42, fuente:NEGRA, peso:900, borde:s.letraBorde, bordeW:0.006});
      if(s.sub !== false && !s.chico) T(c, a, 'diariouno.com.ar', 0, -w*0.21, w*0.55, {c:col, alto:w*0.06, fuente:INTER, peso:500});
      return;
    }
    if(s.estilo==='diario' || s.estilo==='diario2'){
      const h = w*0.56, tb = s.estilo==='diario' ? h*0.17 : h*0.07, bb = h*0.19, ph = h-tb-bb, pc = (bb-tb)/2;
      const linea = s.linea || (s.mono ? col : '#151515'), letra = s.mono ? col : (s.letra || '#2a2a2a');
      if(s.mono) cajaA(c, a, 0, 0, w, h, null, 0.004, col, 0.007);
      else cajaA(c, a, 0, 0, w, h, s.marco || '#fff', 0.004);
      if(!s.mono) cajaA(c, a, 0, pc, w*0.94, ph, s.fondo || '#5fb2e4', 0.002);
      c.save(); c.fillStyle = linea; const g = s.estilo==='diario2' ? h*0.07 : h*0.045;
      c.fillRect(a.X(-w*0.47), a.Y(pc+ph/2)-U(g)/2, U(w*0.94), U(g)); c.fillRect(a.X(-w*0.47), a.Y(pc-ph/2)-U(g)/2, U(w*0.94), U(g)); c.restore();
      T(c, a, 'UNO', 0, pc, w*0.8, {c:s.mono ? col : '#fff', alto:ph*0.9, fuente:NEGRA, peso:900, borde:s.mono ? null : (s.letraBorde || 'rgba(30,40,60,.55)'), bordeW:0.006, esp:-0.004});
      if(s.estilo==='diario') T(c, a, 'DIARIO', 0, h/2-tb/2, w*0.3, {c:letra, alto:tb*0.62, fuente:INTER, peso:600});
      T(c, a, s.estilo==='diario' ? 'DE MENDOZA' : 'DIARIO DE MENDOZA', 0, -h/2+bb/2-h*0.01, w*0.6, {c:letra, alto:bb*0.5, fuente:INTER, peso:600});
      return;
    }
    if(s.estilo==='pestaña'){
      const h = w*0.44;
      cajaA(c, a, 0, -h*0.6, w*0.72, h*0.42, s.tab || '#24305e', 0.02);
      T(c, a, 'diariouno.com.ar', 0, -h*0.68, w*0.62, {c:'#fff', alto:h*0.2, fuente:INTER, peso:600});
      cajaA(c, a, 0, 0, w, h, s.fondo || '#3b8fe0', 0.03);
      T(c, a, 'UNO', 0, h*0.02, w*0.86, {c:s.letra || '#fff', alto:h*0.82, fuente:NEGRA, peso:900, borde:'rgba(20,40,90,.35)', bordeW:0.005});
      return;
    }
    const h = w*0.42;
    cajaA(c, a, 0, 0, w, h, s.fondo || '#4aa9dd', 0.025, s.borde);
    T(c, a, 'UNO', 0, h*0.06, w*0.85, {c:col, alto:h*0.78, fuente:NEGRA, peso:900, borde:s.letraBorde, bordeW:0.008});
    if(s.sub!==false) T(c, a, 'diariouno.com.ar', 0, -h*0.36, w*0.6, {c:col, alto:h*0.14, fuente:INTER, peso:600}); },
  sportsbet(c, s){ const col = s.c || '#333', w = s.ancho||0.32, a = ancla(s.x, s.y);
    c.save(); c.strokeStyle = c.fillStyle = col; c.lineWidth = U(w*0.022);
    c.beginPath(); c.arc(a.X(-w*0.43), a.Y(0), U(w*0.065), 0, 7); c.stroke();
    c.beginPath(); c.arc(a.X(-w*0.43), a.Y(0), U(w*0.03), 0, 7); c.fill(); c.restore();
    T(c, a, 'Sports.bet.ar', w*0.08, 0, w*0.82, {c:col, alto:w*0.2, fuente:INTER, peso:600}); },
  gobierno(c, s){ const col = s.c || '#fff', w = s.ancho||0.26, a = ancla(s.x, s.y);
    if(s.vertical){ // el escudo grande arriba y MENDOZA GOBIERNO en una línea abajo (2021)
      emblemaMendoza(c, a.X(0), a.Y(w*0.26), U(w*0.38), U(w*0.6), col, s.relleno || BASE_G);
      T(c, a, 'MENDOZA', -w*0.21, -w*0.12, w*0.4, {c:s.cTexto || col, alto:w*0.11, fuente:INTER, peso:800});
      T(c, a, 'GOBIERNO', w*0.22, -w*0.12, w*0.42, {c:s.cTexto || col, alto:w*0.11, fuente:INTER, peso:400});
      return;
    }
    emblemaMendoza(c, a.X(-w*0.37), a.Y(0), U(w*0.17), U(w*0.27), col, s.relleno || BASE_G);
    T(c, a, 'MENDOZA', w*0.1, w*0.07, w*0.62, {c:col, alto:w*0.15, fuente:INTER, peso:700});
    T(c, a, 'GOBIERNO', w*0.1, -w*0.075, w*0.62, {c:col, alto:w*0.15, fuente:INTER, peso:400}); },
  medimas(c, s){ const col = s.c || '#fff', w = s.ancho||0.32, a = ancla(s.x, s.y);
    T(c, a, 'MEDIMÁS', 0, w*0.03, w, {c:col, alto:w*0.21, fuente:INTER, peso:600, esp:0.004, estirar:true, borde:s.borde, bordeW:0.008});
    T(c, a, 'Sistema Mutual de Salud', 0, -w*0.12, w*0.72, {c:col, alto:w*0.07, fuente:INTER, peso:400}); },
  secco(c, s){ texto(c, 'Secco', s.x, s.y, s.ancho||0.2, {c:s.c || '#fff', alto:(s.ancho||0.2)*0.42, fuente:SERIF, peso:700, italica:true, borde:s.borde, bordeW:0.006}); },
  cata(c, s){ const col = s.c || '#fff', w = s.ancho||0.34, a = ancla(s.x, s.y);
    T(c, a, 'CATA', 0, w*0.03, w, {c:col, alto:w*0.3, peso:800, fuente:INTER, esp:0.01, estirar:true, borde:s.borde, bordeW:0.006});
    T(c, a, 'Internacional', w*0.2, -w*0.16, w*0.5, {c:col, alto:w*0.09, fuente:INTER, peso:600}); },
  montemar(c, s){ const col = s.c || '#fff', w = s.ancho||0.26, a = ancla(s.x, s.y);
    cajaA(c, a, -w*0.42, w*0.01, w*0.15, w*0.12, col, 0.004);
    c.save(); c.fillStyle = BASE_G; c.beginPath(); c.moveTo(a.X(-w*0.48), a.Y(-w*0.035)); c.lineTo(a.X(-w*0.42), a.Y(w*0.05)); c.lineTo(a.X(-w*0.36), a.Y(-w*0.035)); c.fill(); c.restore();
    T(c, a, 'Montemar', w*0.1, w*0.015, w*0.78, {c:col, alto:w*0.17, fuente:INTER, peso:700});
    T(c, a, 'Compañía Financiera S.A.', w*0.14, -w*0.1, w*0.5, {c:col, alto:w*0.045, fuente:INTER, peso:400}); },
  supercanal(c, s){ const col = s.c || '#fff', w = s.ancho||0.28, a = ancla(s.x, s.y);
    c.save(); c.strokeStyle = c.fillStyle = col; c.lineWidth = U(w*0.022); c.beginPath(); c.arc(a.X(-w*0.42), a.Y(0), U(w*0.075), 0, 7); c.stroke(); c.restore();
    cajaA(c, a, -w*0.42, 0, w*0.07, w*0.06, col, 0.004);
    T(c, a, 'supercanal', w*0.08, 0, w*0.8, {c:col, alto:w*0.16, fuente:INTER, peso:600}); },
  andesmar(c, s){ texto(c, 'ANDESMAR', s.x, s.y, s.ancho||0.34, {c:s.c || '#222', alto:(s.ancho||0.34)*0.19, fuente:NEGRA, peso:900, inclinar:0.14, estirar:true}); },
  'mendoza-espiritu'(c, s){ const col = s.c || '#c0392b', w = s.ancho||0.3, a = ancla(s.x, s.y);
    T(c, a, 'MendozA', 0, w*0.05, w*0.92, {c:col, alto:w*0.25, fuente:INTER, peso:500});
    T(c, a, 'espíritu grande', 0, -w*0.13, w*0.86, {c:col, alto:w*0.13, fuente:INTER, peso:300}); },
  cien(c, s){ const col = s.c || '#fff', w = s.ancho||0.3, a = ancla(s.x, s.y); // el logo del centenario (1913-2013)
    T(c, a, 'Cien', 0, w*0.06, w*0.9, {c:col, alto:w*0.36, fuente:SCRIPT, peso:400});
    if(s.sub !== false){
      T(c, a, '1913', -w*0.33, -w*0.15, w*0.16, {c:col, alto:w*0.06, fuente:INTER, peso:600}); T(c, a, '2013', w*0.33, -w*0.15, w*0.16, {c:col, alto:w*0.06, fuente:INTER, peso:600});
      c.save(); c.fillStyle = col; c.fillRect(a.X(-w*0.24), a.Y(-w*0.15)-U(0.002), U(w*0.48), U(0.004)); c.restore();
      T(c, a, 'CLUB SPORTIVO INDEPENDIENTE RIVADAVIA', 0, -w*0.22, w*0.9, {c:col, alto:w*0.045, fuente:INTER, peso:600});
    } },
  yasta(c, s){ const col = s.c || '#d22', w = s.ancho||0.34; if(s.fondo) caja(c, s.x, s.y, w*1.05, w*0.36, s.fondo, 0.01); texto(c, 'Yastá', s.x-w*0.1, s.y, w*0.7, {c:col, alto:w*0.3, fuente:INTER, peso:800, borde:s.borde, bordeW:0.006});
    c.save(); c.strokeStyle = s.c2 || '#2a3f8f'; c.lineWidth = U(0.006); c.beginPath(); c.arc(px(s.x+w*0.38), py(s.y), U(w*0.11), 0, 7); c.stroke(); c.restore();
    texto(c, 'BAYER', s.x+w*0.38, s.y, w*0.18, {c:s.c2 || '#2a3f8f', alto:w*0.06, fuente:INTER, peso:800}); },
  xerox(c, s){ const col = s.c || '#1d3c8f', w = s.ancho||0.34, a = ancla(s.x, s.y); T(c, a, 'XEROX', 0, w*0.05, w, {c:col, alto:w*0.3, fuente:INTER, peso:800, estirar:true});
    T(c, a, 'SIX S.A.', 0, -w*0.17, w*0.5, {c:col, alto:w*0.12, fuente:INTER, peso:800}); },
  aconcagua(c, s){ const col = s.c || '#fff', w = s.ancho||0.36, a = ancla(s.x, s.y); // Aconcagua Televisión: el sol y las letras
    c.save(); c.fillStyle = col; const X = a.X(0), Y = a.Y(w*0.3);
    for(let i=0;i<16;i++){ c.save(); c.translate(X, Y); c.rotate(i*Math.PI/8); c.beginPath(); c.ellipse(0, -U(w*0.085), U(w*0.016), U(w*0.06), 0, 0, 7); c.fill(); c.restore(); }
    c.beginPath(); c.arc(X, Y, U(w*0.025), 0, 7); c.fill(); c.restore();
    T(c, a, 'ACONCAGUA', 0, 0, w, {c:col, alto:w*0.17, fuente:INTER, peso:700, estirar:true});
    T(c, a, 'TELEVISIÓN', 0, -w*0.13, w*0.7, {c:col, alto:w*0.055, fuente:INTER, peso:600, esp:0.01}); },
  amaru(c, s){ const col = s.c || '#fff', w = s.ancho||0.36, a = ancla(s.x, s.y); T(c, a, 'a.m.a.r.u.', 0, w*0.05, w, {c:col, alto:w*0.25, peso:800, estirar:true});
    T(c, a, 'ASOCIACIÓN MUTUAL AYUDA RECÍPROCA UNIDOS', 0, -w*0.13, w*0.95, {c:col, alto:w*0.045, fuente:INTER, peso:600}); },
  centromed(c, s){ texto(c, 'CENTROMED', s.x, s.y, s.ancho||0.36, {c:s.c || '#fff', alto:(s.ancho||0.36)*0.17, fuente:INTER, peso:800, estirar:true}); },
  guerreiro(c, s){ const col = s.c || '#fff', w = s.ancho||0.4, a = ancla(s.x, s.y); // GUERREIRO en arco y DEPORTES derecho
    textoArco(c, 'GUERREIRO', a.X(0), a.Y(w*0.13), U(w*1.1), {c:col, tam:U(w*0.17), fuente:'Rockwell, "Roboto Slab", Georgia, serif', peso:800, ajuste:0.92});
    T(c, a, 'DEPORTES', 0, -w*0.11, w*0.82, {c:col, alto:w*0.17, fuente:'Rockwell, "Roboto Slab", Georgia, serif', peso:800, estirar:true}); },
  farmacias(c, s){ const col = s.c || '#fff', w = s.ancho||0.4, a = ancla(s.x, s.y); // Mitre, cadena de farmacias
    T(c, a, 'mitre', 0, w*0.05, w*0.8, {c:col, alto:w*0.3, fuente:SCRIPT, peso:700, inclinar:0.1});
    c.save(); c.fillStyle = col; estrella(c, a.X(-w*0.02), a.Y(w*0.24), U(w*0.05)); c.restore();
    T(c, a, 'CADENA DE FARMACIAS', 0, -w*0.17, w*0.8, {c:col, alto:w*0.07, fuente:INTER, peso:700}); },
  telekino(c, s){ const w = s.ancho||0.3, a = ancla(s.x, s.y);
    if(s.c){ T(c, a, 'Tele', -w*0.08, w*0.12, w*0.5, {c:s.c, alto:w*0.25, fuente:NEGRA, peso:900}); T(c, a, 'Kino', w*0.04, -w*0.1, w*0.6, {c:s.c, alto:w*0.3, fuente:NEGRA, peso:900}); return; }
    c.save(); c.fillStyle = '#1d3f9a'; c.beginPath(); c.ellipse(a.X(w*0.05), a.Y(-w*0.12), U(w*0.42), U(w*0.16), -0.12, 0, 7); c.fill(); c.restore();
    T(c, a, 'Tele', -w*0.08, w*0.13, w*0.5, {c:'#f2b01e', alto:w*0.26, fuente:NEGRA, peso:900, borde:'#d0302a', bordeW:0.005});
    T(c, a, 'Kino', w*0.04, -w*0.09, w*0.62, {c:'#43b649', alto:w*0.32, fuente:NEGRA, peso:900, borde:'#e8402c', bordeW:0.005}); },
  casino(c, s){ const col = s.c || '#fff', w = s.ancho||0.34, a = ancla(s.x, s.y);
    T(c, a, 'CASINO', 0, w*0.12, w*0.72, {c:col, alto:w*0.17, fuente:SERIF, peso:400, esp:0.008});
    T(c, a, 'DE', 0, w*0.015, w*0.08, {c:col, alto:w*0.05, fuente:SERIF, peso:400});
    T(c, a, 'MENDOZA', 0, -w*0.1, w*0.9, {c:col, alto:w*0.18, fuente:SERIF, peso:400, esp:0.004}); },
  bandera(c, s){ const w = s.ancho||0.1, h = w*0.62, a = ancla(s.x, s.y); // la bandera argentina
    cajaA(c, a, 0, 0, w, h, '#fff', 0.002); cajaA(c, a, 0, h/3, w, h/3, '#74acdf', 0.001); cajaA(c, a, 0, -h/3, w, h/3, '#74acdf', 0.001);
    c.save(); c.fillStyle = '#f6b40e'; c.beginPath(); c.arc(a.X(0), a.Y(0), U(h*0.12), 0, 7); c.fill(); c.restore(); },
  ovalo(c, s){ const w = s.ancho||0.08, a = ancla(s.x, s.y); // óvalo con un texto adentro (el 1913 de 2022)
    c.save(); c.fillStyle = s.fondo || '#fff'; c.strokeStyle = s.c || '#1b2a5c'; c.lineWidth = U(0.004);
    c.beginPath(); c.ellipse(a.X(0), a.Y(0), U(w/2), U(w*0.36), 0, 0, 7); c.fill(); c.stroke(); c.restore();
    T(c, a, s.txt || '1913', 0, 0, w*0.75, {c:s.c || '#1b2a5c', alto:w*0.3, fuente:SERIF, peso:700}); },
  cannella(c, s){ const col = s.c || '#fff', w = s.ancho||0.3, a = ancla(s.x, s.y); // Stefano Cannella joyería
    c.save(); c.strokeStyle = col; c.lineWidth = U(0.007); c.lineJoin = 'round'; const X = a.X(-w*0.38), Y = a.Y(0), d = U(w*0.1);
    if(s.relleno){ c.fillStyle = s.relleno; c.beginPath(); c.moveTo(X-d, Y-d*0.35); c.lineTo(X-d*0.55, Y-d*0.8); c.lineTo(X+d*0.55, Y-d*0.8); c.lineTo(X+d, Y-d*0.35); c.lineTo(X, Y+d*0.9); c.closePath(); c.fill(); }
    c.beginPath(); c.moveTo(X-d, Y-d*0.35); c.lineTo(X-d*0.55, Y-d*0.8); c.lineTo(X+d*0.55, Y-d*0.8); c.lineTo(X+d, Y-d*0.35); c.lineTo(X, Y+d*0.9); c.closePath();
    c.moveTo(X-d, Y-d*0.35); c.lineTo(X+d, Y-d*0.35); c.moveTo(X-d*0.3, Y-d*0.35); c.lineTo(X, Y+d*0.9); c.lineTo(X+d*0.3, Y-d*0.35); c.stroke(); c.restore();
    T(c, a, 'STEFANO CANNELLA', w*0.12, w*0.04, w*0.72, {c:col, alto:w*0.09, fuente:SERIF, peso:400});
    T(c, a, 'JOYERÍA DESDE 1970', w*0.12, -w*0.07, w*0.55, {c:col, alto:w*0.065, fuente:INTER, peso:500}); },
  boreal(c, s){ const col = s.c || '#fff', w = s.ancho||0.1, a = ancla(s.x, s.y);
    c.save(); c.fillStyle = col; c.beginPath(); c.moveTo(a.X(-w*0.5), a.Y(-w*0.08)); c.lineTo(a.X(-w*0.4), a.Y(w*0.09)); c.lineTo(a.X(-w*0.3), a.Y(-w*0.08)); c.fill(); c.restore();
    T(c, a, 'BOREAL', w*0.1, 0, w*0.78, {c:col, alto:w*0.2, fuente:INTER, peso:800}); },
  octubre(c, s){ const col = s.c || '#7a2a5a', w = s.ancho||0.1, a = ancla(s.x, s.y); // Octubre Rosa con el moño
    T(c, a, 'OCTUBRE', 0, w*0.32, w, {c:col, alto:w*0.17, fuente:SERIF, peso:400});
    c.save(); c.strokeStyle = s.lazo || '#d6337a'; c.lineWidth = U(w*0.07); c.lineCap = 'round'; const X = a.X(0), Y = a.Y(0), d = U(w*0.16);
    c.beginPath(); c.moveTo(X-d, Y+d*1.3); c.bezierCurveTo(X+d*1.6, Y-d*0.6, X-d*1.6, Y-d*0.6, X+d, Y+d*1.3); c.stroke(); c.restore();
    T(c, a, 'ROSA', 0, -w*0.3, w*0.6, {c:col, alto:w*0.17, fuente:SERIF, peso:400}); },
  campeones(c, s){ const col = s.c || '#d9b54a'; texto(c, s.n || 'CAMPEONES', s.x, s.y, s.ancho||0.3, {c:col, alto:0.05, peso:700, italica:true}); },
};
// en las mangas (de costado, a lo largo de la manga) o en los hombros (cerca del cuello, a los dos lados);
// lado: 'izq' o 'der' (de quien mira el frente) para una sola manga
function enLados(c, s, dibujar, x, y, ang){
  const lados = s.lado ? [(s.lado==='izq' ? -1 : 1)*(s.atras ? -1 : 1)] : [1, -1];
  lados.forEach(l=>{
    c.save(); silueta(c); c.clip();
    c.translate(px(l*x), py(y)); c.rotate(l*ang*Math.PI/180); c.translate(-px(0), -py(0));
    dibujar(l); c.restore();
  });
}
function sponsor(c, s){
  if(!s) return;
  if(s.manga && !PLANO) return; // va en la tela de las mangas
  if(s.manga) return enLados(c, s, ()=>sponsor(c, {...s, manga:false, lado:null, chico:true, x:0, y:0, ancho:s.ancho || 0.16}), s.mx ?? 0.6, s.my ?? 0.985, s.mang ?? 47);
  if(s.hombro) return enLados(c, s, ()=>sponsor(c, {...s, hombro:false, lado:null, chico:true, x:0, y:0, ancho:s.ancho || 0.12}), s.mx ?? 0.3, s.my ?? 1.16, s.mang ?? -18);
  const o = {x:0, y:0.72, ...s};
  if(!s.chico){ const k = o.n==='macro' ? 1.25 : 1.4; o.ancho = (o.ancho || 0.36)*k; if(o.alto) o.alto *= k; }
  if(o.img && imgs[o.img + '!']) { const i = imgs[o.img + '!']; const w = U(o.ancho || 0.4), h = w*i.height/i.width; c.drawImage(i, px(o.x)-w/2, py(o.y)-h/2, w, h); return; }
  if(SPONSORS[o.n]) return SPONSORS[o.n](c, o);
  if(o.fondo) caja(c, o.x, o.y, (o.ancho||0.4)*1.08, o.alto ? o.alto*1.5 : (o.ancho||0.4)*0.3, o.fondo, 0.015);
  texto(c, o.txt || o.n, o.x, o.y, o.ancho || 0.4, {c:o.c || '#fff', alto:o.alto || 0.08, peso:o.peso || 800, fuente:o.fuente, italica:o.italica, esp:o.esp, borde:o.borde, bordeW:0.005, rotar:o.rotar});
}

// líneas pegadas a la costura del hombro (a `ds` unidades por debajo), del cuello a la manga
function alHombro(c, ds, w, col){
  c.save(); c.strokeStyle = col; c.lineWidth = U(w);
  for(const d of ds) [-1, 1].forEach(s=>{ c.beginPath(); c.moveTo(px(s*0.16), py(1.266-d)); c.lineTo(px(s*0.3), py(1.23-d)); c.lineTo(px(s*0.45), py(1.184-d)); c.stroke(); });
  c.restore();
}
// marcas: logo chico en el pecho (del lado de quien mira, a la izquierda) y, en algunas, adornos en mangas/hombros
const MARCAS = {
  adidas(c, m, f){ const col = m.c || '#fff';
    if(m.tiras !== false && !PLANO) alHombro(c, [0, 0.024], 0.011, m.cTiras || col);
    if(m.tiras !== false && PLANO){ // las tres tiras sobre hombros y mangas
      c.save(); silueta(c); c.clip(); c.strokeStyle = m.cTiras || col; c.lineWidth = U(0.011);
      [-1, 1].forEach(s=>{ for(let k=0;k<3;k++){ const o = (k-1)*0.024; c.beginPath(); c.moveTo(px(s*(0.22+o*0.3)), py(1.262 - Math.abs(o)*0.2 + o*0.1)); c.lineTo(px(s*(0.43+o*0.35)), py(1.19+o*0.6)); c.lineTo(px(s*(0.745+o*0.75)), py(0.82+o*0.85)); c.stroke(); } });
      c.restore();
    }
    if(m.atras) return;
    const x = m.x ?? -0.2, y = m.y ?? 1.0, r = 0.022; c.save(); c.fillStyle = col;
    if(m.soloTexto){ c.restore(); texto(c, 'adidas', x, y, 0.1, {c:col, alto:0.035, fuente:INTER, peso:700}); return; }
    [[-1.3, -0.2, -0.6], [0, 0.6, 0], [1.3, -0.2, 0.6]].forEach(([dx, dy, rot])=>{ c.save(); c.translate(px(x+dx*r), py(y+dy*r)); c.rotate(rot); c.beginPath(); c.ellipse(0, 0, U(r*0.55), U(r*1.15), 0, 0, 7); c.fill(); c.restore(); });
    c.fillRect(px(x-r*2), py(y-r*0.95), U(r*4), U(r*0.22));
    c.restore(); if(m.texto !== false) texto(c, 'adidas', x, y-r*1.75, 0.09, {c:col, alto:0.03, fuente:INTER, peso:700}); },
  // Kappa: cinta (la tira de omini por hombros y mangas), ominiManga / ominiHombro (un omini grande en cada manga u hombro),
  // costado (omini grandes en los costados del cuerpo), texto (solo la palabra Kappa), sinTexto (solo el omini),
  // banda (la tira cruzada al lado del cuello con la palabra Kappa, 2015): {c, letra}
  kappa(c, m, f){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 0.995;
    if(m.cinta && !PLANO){ alHombro(c, [0], 0.07, m.cinta); [-1, 1].forEach(s=>[0.25, 0.33, 0.41].forEach(x=>{ c.save(); c.translate(px(s*x), py(1.262-0.072*(x-0.175)/0.255)); c.rotate(s*(0.27+Math.PI/2)); c.translate(-px(0), -py(0)); omini(c, 0, 0, 0.05, m.cintaLetra || col); c.restore(); })); }
    if(m.cinta && PLANO){
      c.save(); silueta(c); c.clip(); c.strokeStyle = m.cinta; c.lineWidth = U(0.035);
      [-1, 1].forEach(s=>{ c.beginPath(); c.moveTo(px(s*0.21), py(1.262)); c.lineTo(px(s*0.43), py(1.19)); c.lineTo(px(s*0.74), py(0.83)); c.stroke(); });
      c.strokeStyle = m.cintaLetra || col; c.lineWidth = U(0.005); c.setLineDash([U(0.012), U(0.018)]);
      [-1, 1].forEach(s=>{ c.beginPath(); c.moveTo(px(s*0.21), py(1.262)); c.lineTo(px(s*0.43), py(1.19)); c.lineTo(px(s*0.74), py(0.83)); c.stroke(); });
      c.restore();
    }
    if(m.ominiManga && PLANO) enLados(c, m, ()=>omini(c, 0, 0, 0.11, m.ominiManga), 0.6, 0.985, 47);
    if(m.ominiHombro) enLados(c, m, ()=>omini(c, 0, 0, 0.1, m.ominiHombro), 0.36, 1.17, -25);
    if(m.costado){ c.save(); silueta(c); c.clip(); [-1, 1].forEach(s=>omini(c, s*0.375, 0.42, 0.15, m.costado)); c.restore(); }
    if(m.atras) return;
    if(m.banda){ c.save(); silueta(c); c.clip(); c.translate(px(-0.19), py(1.205)); c.rotate(-0.33); c.fillStyle = m.banda.c;
      c.fillRect(-U(0.13), -U(0.022), U(0.24), U(0.044)); c.restore();
      c.save(); c.translate(px(-0.2), py(1.2)); c.rotate(-0.33); c.translate(-px(-0.2), -py(1.2)); texto(c, 'Kappa', -0.2, 1.2, 0.1, {c:m.banda.letra || col, alto:0.03, fuente:INTER, peso:800}); c.restore();
      return;
    }
    if(m.texto){ texto(c, 'Kappa', x, y, m.ancho || 0.12, {c:col, alto:0.042, fuente:INTER, peso:800}); return; }
    if(m.sinTexto){ omini(c, x, y, 0.085*(m.tam || 1), col); return; }
    const k = m.tam || 1;
    omini(c, x, y+0.012*k, 0.05*k, col); texto(c, 'Kappa', x, y-0.04*k, 0.08*k, {c:col, alto:0.028*k, fuente:INTER, peso:800}); },
  megal(c, m){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 1.0, a = ancla(x, y); // dos triángulos y MEGAL
    c.save(); c.fillStyle = col;
    [[-0.012, 0.016], [0.01, 0.022]].forEach(([dx, h])=>{ c.beginPath(); c.moveTo(a.X(dx-h*0.6), a.Y(0.008)); c.lineTo(a.X(dx), a.Y(0.008+h)); c.lineTo(a.X(dx+h*0.6), a.Y(0.008)); c.fill(); });
    c.restore(); T(c, a, 'MEGAL', 0, -0.012, 0.08, {c:col, alto:0.024, fuente:INTER, peso:800, inclinar:0.1}); },
  puma(c, m){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 1.0, a = ancla(x, y), k = 0.075; // el puma saltando
    c.save(); c.fillStyle = col; c.beginPath();
    [[-0.5,-0.32],[-0.22,-0.1],[0.05,0.05],[0.2,0.22],[0.36,0.33],[0.48,0.3],[0.5,0.2],[0.4,0.18],[0.34,0.06],[0.24,-0.08],[0.14,-0.32],[0.05,-0.34],[0.1,-0.14],[-0.08,-0.16],[-0.3,-0.3],[-0.42,-0.44]]
      .forEach(([u, v], i)=>i ? c.lineTo(a.X(u*k), a.Y(v*k)) : c.moveTo(a.X(u*k), a.Y(v*k)));
    c.closePath(); c.fill();
    c.strokeStyle = col; c.lineWidth = U(k*0.06); c.beginPath(); c.moveTo(a.X(-0.48*k), a.Y(-0.36*k)); c.quadraticCurveTo(a.X(-0.62*k), a.Y(-0.1*k), a.X(-0.5*k), a.Y(0.05*k)); c.stroke();
    c.restore();
    if(m.texto) T(c, a, 'PUMA', 0, -k*0.6, 0.08, {c:col, alto:0.03, fuente:INTER, peso:800}); },
  topper(c, m){ const col = m.c || '#1d3c8f', x = m.x ?? -0.2, y = m.y ?? 1.0;
    const logo = (x, y, k) => { c.save(); c.strokeStyle = col; c.lineWidth = U(0.012*k); c.beginPath(); c.arc(px(x), py(y+0.02*k), U(0.025*k), 0, 7); c.stroke(); c.restore();
      texto(c, 'T', x, y+0.02*k, 0.03*k, {c:col, alto:0.03*k, fuente:INTER, peso:800});
      texto(c, 'TOPPER', x, y-0.03*k, 0.09*k, {c:col, alto:0.026*k, fuente:INTER, peso:800, italica:true}); };
    if(m.enManga) return logo(0, 0, 1.3);
    if(m.manga && PLANO) enLados(c, m, ()=>logo(0, 0, 1.3), 0.6, 0.985, 47);
    if(m.atras) return;
    logo(x, y, 1.3); },
  mitre(c, m){ if(!m.atras) texto(c, 'mitre', m.x ?? -0.2, m.y ?? 1.0, 0.1, {c:m.c || '#fff', alto:0.04, fuente:INTER, peso:800}); },
  // Lyon: el león rampante con LYON abajo (2017-2019) o, con cabeza: true, la cabeza de león en un escudito (2024-2025)
  lyon(c, m){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 1.0, a = ancla(x, y+0.012), k = 0.06;
    c.save(); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round';
    const pl = pts => { c.beginPath(); pts.forEach(([u, v], i)=>i ? c.lineTo(a.X(u*k), a.Y(v*k)) : c.moveTo(a.X(u*k), a.Y(v*k))); c.closePath(); c.fill(); };
    if(m.cabeza){
      pl([[-0.42,0.5],[0.42,0.5],[0.42,0.0],[0.0,-0.5],[-0.42,0.0]]); // escudito
      c.fillStyle = m.hueco || BASE_G; // la cabeza de león, calada
      pl([[0.28,0.32],[0.05,0.38],[-0.12,0.3],[-0.2,0.16],[-0.32,0.08],[-0.22,0.02],[-0.24,-0.08],[-0.1,-0.12],[-0.02,-0.3],[0.12,-0.2],[0.08,0.0],[0.22,0.1]]);
    } else {
      c.beginPath(); c.arc(a.X(-0.12*k), a.Y(0.42*k), U(0.16*k), 0, 7); c.fill(); // cabeza
      pl([[-0.26,0.3],[0.12,0.26],[0.24,-0.08],[0.18,-0.5],[0.06,-0.5],[0.05,-0.2],[-0.1,-0.22],[-0.14,-0.5],[-0.26,-0.5],[-0.24,0.0]]);
      c.lineWidth = U(k*0.09);
      [[[-0.2,0.24],[-0.46,0.42]], [[-0.18,0.12],[-0.46,0.12]], [[0.2,-0.1],[0.44,0.16],[0.34,0.42]]].forEach(l=>{ c.beginPath(); l.forEach(([u, v], i)=>i ? c.lineTo(a.X(u*k), a.Y(v*k)) : c.moveTo(a.X(u*k), a.Y(v*k))); c.stroke(); });
    }
    c.restore();
    texto(c, 'LYON', x, y-0.04, 0.07, {c:col, alto:0.024, fuente:INTER, peso:800}); },
  onefit(c, m){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 1.0, a = ancla(x, y), k = 0.05; // las dos efes de OneFit
    c.save(); c.fillStyle = col; c.translate(a.X(0), a.Y(0)); c.transform(1, 0, -0.25, 1, 0, 0);
    const r = (u, v, w, h) => c.fillRect(U(u*k), -U(v*k), U(w*k), U(h*k));
    r(-0.42, 0.42, 0.18, 0.84); r(0.05, 0.42, 0.18, 0.84); // los palos
    r(-0.42, 0.42, 0.5, 0.15); r(0.05, 0.42, 0.45, 0.15); // arriba
    r(-0.6, 0.06, 1.2, 0.15); // el corte del medio
    c.restore(); },
  ilossso(c, m){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 1.0, w = 0.05; // escudito con IO
    c.save(); c.strokeStyle = col; c.lineWidth = U(0.007); c.beginPath(); c.moveTo(px(x-w/2), py(y+w*0.55)); c.lineTo(px(x+w/2), py(y+w*0.55)); c.lineTo(px(x+w/2), py(y)); c.quadraticCurveTo(px(x+w/2), py(y-w*0.5), px(x), py(y-w*0.65)); c.quadraticCurveTo(px(x-w/2), py(y-w*0.5), px(x-w/2), py(y)); c.closePath(); c.stroke(); c.restore();
    texto(c, 'IO', x, y, w*0.7, {c:col, alto:w*0.6, peso:800}); },
  reusch(c, m){ texto(c, 'reusch', m.x ?? -0.2, m.y ?? 1.0, 0.1, {c:m.c || '#fff', alto:0.035, fuente:INTER, peso:800}); },
  dimen(c, m){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 1.0, a = ancla(x, y);
    c.save(); c.strokeStyle = col; c.lineWidth = U(0.004); c.beginPath(); c.ellipse(a.X(0), a.Y(0), U(0.05), U(0.016), 0, 0, 7); c.stroke(); c.restore();
    T(c, a, 'DIMEN', 0, 0, 0.07, {c:col, alto:0.022, peso:800}); },
  culmen(c, m){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 1.0, a = ancla(x, y);
    T(c, a, 'culmen', 0, 0, 0.1, {c:col, alto:0.034, fuente:INTER, peso:800});
    c.save(); c.strokeStyle = m.llama || '#d6302a'; c.lineWidth = U(0.005); c.lineCap = 'round';
    [0, 1, 2].forEach(i=>{ c.beginPath(); c.moveTo(a.X(0.03+i*0.006), a.Y(0.022+i*0.007)); c.quadraticCurveTo(a.X(0.045+i*0.006), a.Y(0.03+i*0.007), a.X(0.055+i*0.004), a.Y(0.024+i*0.008)); c.stroke(); });
    c.restore(); },
  dana(c, m){ const col = m.c || '#d6302a', x = m.x ?? -0.2, y = m.y ?? 1.0, a = ancla(x, y); // cada letra en su cajita
    [...'DANA'].forEach((l, i)=>{ const dx = (i-1.5)*0.038;
      cajaA(c, a, dx, 0, 0.034, 0.036, m.fondo || '#fff', 0.004, col, 0.004);
      T(c, a, l, dx, 0, 0.026, {c:col, alto:0.029, fuente:INTER, peso:800}); }); },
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
  if(m.atras) return;
  texto(c, m.txt || m.n, m.x ?? -0.2, m.y ?? 1.0, m.ancho || 0.11, {c:m.c || '#fff', alto:m.alto || 0.032, peso:800, fuente:m.fuente, italica:m.italica, rotar:m.rotar});
}

// ---------- la tela entera ----------
export async function cargarRecursos(f){
  const ESC = await cargar('escudo.png');
  for(const s of [f.sponsor, ...(f.sponsors||[])]) if(s && s.img) imgs[s.img+'!'] = await cargar(s.img);
  try{ await Promise.all(['800 40px "Barlow Condensed"', '700 40px Inter', '800 40px Inter'].map(x=>document.fonts.load(x))); }catch(e){}
  return ESC;
}
// lo que va sobre el paño debajo del escote: la tapita con botones del polo y la costura del ruedo
function confeccion(c, f, atras){
  const k = f.cuello || {}, osc = luz(f.base) > 0.5 ? 'rgba(0,0,0,.2)' : 'rgba(0,0,0,.38)';
  c.save(); c.strokeStyle = osc; c.lineWidth = U(0.0035);
  c.beginPath(); c.moveTo(0, py(0.022)); c.lineTo(TELA_W, py(0.022)); c.stroke();
  if(!atras && k.tipo==='polo' && !k.abierto){
    const y0 = k.tapaHasta ?? 1.0, y1 = k.fondo ?? 1.14, w = 0.056;
    if(k.tapa){ c.fillStyle = k.tapa; c.fillRect(px(-w/2), py(y1+0.03), U(w), py(y0)-py(y1+0.03)); }
    c.strokeRect(px(-w/2), py(y1+0.03), U(w), py(y0)-py(y1+0.03));
    if(k.botones !== false){
      const n = k.tapaHasta != null ? 6 : 2, paso = (y1-y0-0.03)/n;
      for(let i=0;i<n;i++){ const X = px(0), V = py(y1-0.03-i*paso), r = U(0.0095);
        c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(X+1, V+2, r*1.1, 0, 7); c.fill();
        c.fillStyle = k.botones || k.c || '#fff'; c.beginPath(); c.arc(X, V, r, 0, 7); c.fill();
        c.fillStyle = 'rgba(0,0,0,.35)'; [-1, 1].forEach(d=>{ c.beginPath(); c.arc(X+d*r*0.3, V, r*0.16, 0, 7); c.fill(); }); }
    }
  }
  c.restore();
}
export function pintarTela(f, atras, ESC, plano){
  PLANO = !!plano;
  const cv = document.createElement('canvas'); cv.width = TELA_W; cv.height = TELA_H;
  const c = cv.getContext('2d');
  ESC_G = ESC; BASE_G = f.base;
  c.fillStyle = PLANO ? oscurecer(f.base, 0.8) : f.base; c.fillRect(0, 0, TELA_W, TELA_H);
  c.save(); silueta(c); c.clip();
  c.fillStyle = f.base; c.fillRect(0, 0, TELA_W, TELA_H);
  if(f.mangas && PLANO){ c.save(); recortar(c, 'mangas'); c.fillStyle = f.mangas; c.fillRect(0, 0, TELA_W, TELA_H); c.restore(); }
  c.restore();
  for(const k of f.capas || []) if(!(atras ? k.soloFrente : k.soloEspalda) && (PLANO || k.zona!=='mangas') && k.t!=='tira') capa(c, k, atras);
  if(PLANO){ punos(c, f); cuello(c, f, atras); } else confeccion(c, f, atras);
  if(!atras){
    escudo(c, f, ESC);
    marca(c, f.marca, f);
    sponsor(c, f.sponsor);
    for(const s of f.sponsors || []) if(!s.espalda) sponsor(c, s);
  } else {
    if(f.marca && f.marca.n==='adidas') MARCAS.adidas(c, {...f.marca, x:-9}, f); // tiras también atrás
    if(f.marca && f.marca.n==='kappa') MARCAS.kappa(c, {...f.marca, x:-9, atras:true}, f);
    if(f.marca && f.marca.manga && MARCAS[f.marca.n]) MARCAS[f.marca.n](c, {...f.marca, x:-9, atras:true}, f);
    for(const s of f.sponsors || []) if(s.manga || s.hombro) sponsor(c, {...s, atras:true});
    for(const s of f.sponsors || []) if(s.espalda) sponsor(c, {...s, y:s.y ?? 1.08});
    // número: false = sin número; si no dice color, blanco sobre telas oscuras y azul sobre claras
    const n = f.numero ?? {};
    if(n!==false) texto(c, n.n || '10', 0, 0.62, 0.4, {c:n.c || (luz(f.base) > 0.55 ? '#1b2346' : '#fff'), alto:0.5, peso:800, borde:n.borde, bordeW:0.01});
  }
  if(!PLANO) return cv;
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

// ---------- la tela de las mangas ----------
// Un canvas con las dos mangas desplegadas, la derecha de quien mira en la mitad izquierda. En cada una, hacia abajo va el
// largo (t, desde el hombro) y a los costados la distancia a la línea de arriba de la manga (q: + adelante, - atrás).
const MANGA = 1024, SM = 620, TM = 24; // tamaño, píxeles por unidad y margen de arriba
const uvManga = (lado, t, q) => [((lado > 0 ? 0.25 : 0.75)*MANGA - lado*q*SM)/MANGA, 1-(TM+t*SM)/MANGA];
const LOCALES = {
  rayas(c, k, L){ if(k.unica) return; const p = 0.82/(k.n || 5), w = p*(k.w ?? .5); for(let i=-9;i<=9;i++) c.fillRect(U((i+(k.off ?? 0))*p-w/2), U(-0.1), U(w), U(L+0.2)); },
  finas(c, k, L, lado){ c.rotate(-lado*(k.ang || 0)*Math.PI/180); const p = k.paso || 0.05, w = k.w || 0.006; for(let x=-2+(k.off || 0); x<2; x+=p) c.fillRect(U(x), U(-2), U(w), U(5)); },
  franjas(c, k, L){ const p = ((k.y1 ?? 1.3)-(k.y0 ?? 0))/(k.n || 6), w = p*(k.w ?? .5); for(let t=p*0.5; t<L; t+=p) c.fillRect(U(-1), U(t), U(2), U(w)); },
  puntos(c, k, L){ const p = k.paso || 0.06, r = k.r || 0.008; for(let j=0; j*p<L; j++) for(let i=-9;i<=9;i++){ c.beginPath(); c.ellipse(U((i+(j%2)/2)*p), U(j*p), U(r*(k.guion || 1)), U(r), 0, 0, 7); c.fill(); } },
  tira(c, k, L, lado){ const q = k.q || 0; c.fillRect(U(-lado*q-(k.w || 0.05)/2), U(k.desde ?? -0.1), U(k.w || 0.05), U((k.hasta ?? L)-(k.desde ?? -0.1))); } // una tira a lo largo de toda la manga
};
export function pintarMangas(f, ESC){
  PLANO = false; ESC_G = ESC; BASE_G = f.mangas || f.base;
  const cv = document.createElement('canvas'); cv.width = cv.height = MANGA;
  const c = cv.getContext('2d'), L = largoManga(!!f.larga);
  c.fillStyle = BASE_G; c.fillRect(0, 0, MANGA, MANGA);
  for(const lado of [1, -1]){
    c.save();
    c.beginPath(); c.rect(lado > 0 ? 0 : MANGA/2, 0, MANGA/2, MANGA); c.clip();
    c.translate(MANGA*(lado > 0 ? 0.25 : 0.75), TM); c.scale(SM/PXU, SM/PXU); // de acá en más, U(1) = una unidad
    for(const k of f.capas || []){
      if(k.zona==='cuerpo' || (k.t==='trazo' && k.lineas.every(l=>l.every(([x])=>Math.abs(x) <= 0.43)))) continue; // las costuras del cuerpo no siguen en la manga
      if(LOCALES[k.t]){
        c.save(); c.fillStyle = k.c || '#fff'; if(k.alfa!=null) c.globalAlpha = k.alfa; LOCALES[k.t](c, k, L, lado); c.restore();
      } else for(const atras of [false, true]){ // el resto se dibuja en el plano de la remera, girado para seguir la manga
        if(atras ? k.soloFrente : k.soloEspalda) continue;
        const s = atras ? -lado : lado, A = 0.692, B = 0.722;
        c.save(); c.beginPath(); c.rect(s > 0 ? U(-2) : -0.5, U(-1), U(2)+0.5, U(4)); c.clip();
        const u0 = -s*(-A*(s*BX0-0.43)-B*(BY1-1.19)), v0 = B*(s*BX0-0.43)-A*(BY1-1.19);
        c.transform(A, B*s, -B*s, A, U(u0), U(v0));
        capa(c, k, atras); c.restore();
      }
    }
    // logos: centrados en la línea de arriba de la manga, como se ven de costado
    const en = (t, q, dibujar) => { c.save(); c.translate(U(-lado*q), U(t)); c.translate(-px(0), -py(0)); dibujar(); c.restore(); };
    const m = f.marca || {}, col = m.c || '#fff';
    if(m.n==='adidas' && m.tiras !== false){ c.fillStyle = m.cTiras || col; [-1, 0, 1].forEach(k=>c.fillRect(U(k*0.034-0.007), U(-0.1), U(0.014), U(L+0.2))); }
    if(m.n==='kappa' && m.cinta){ c.fillStyle = m.cinta; c.fillRect(U(-0.05), U(-0.1), U(0.1), U(L+0.2));
      for(let t=0.05; t<L-0.06; t+=0.1) en(t, 0, ()=>omini(c, 0, 0, 0.075, m.cintaLetra || col)); }
    if(m.n==='kappa' && m.ominiManga) en(0.25, 0, ()=>omini(c, 0, 0, 0.13, m.ominiManga));
    if(m.n==='topper' && m.manga) en(0.24, 0.05, ()=>MARCAS.topper(c, {...m, enManga:true}));
    for(const s of f.sponsors || []) if(s.manga && !(s.lado && (s.lado==='izq' ? -1 : 1) !== lado)){
      let t = 0.27, q = s.n==='uno' ? 0.02 : 0.065;
      if(s.mx != null){ const X = s.mx-0.43, V = (s.my ?? 0.985)-1.19; t = 0.722*X-0.692*V; q = Math.max(0.04, -0.692*X-0.722*V); }
      en(t, q, ()=>sponsor(c, {...s, manga:false, lado:null, chico:true, x:0, y:0, ancho:s.ancho || 0.16}));
    }
    // puño (o la costura del dobladillo) y sombra de la costura del hombro
    const w = (f.anchoPuno || 0.045)*(f.larga ? 1.35 : 1);
    if(f.punos){
      c.fillStyle = f.punos; c.fillRect(U(-1), U(L-w), U(2), U(w+0.2));
      if(f.larga && w > 0.05){ c.fillStyle = 'rgba(0,0,0,.09)'; for(let x=-0.5; x<0.5; x+=0.009) c.fillRect(U(x), U(L-w), U(0.004), U(w+0.2)); }
    }
    if(f.ribetePuno){ c.fillStyle = f.ribetePuno; c.fillRect(U(-1), U(L-w-0.01), U(2), U(0.01)); }
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(U(-1), U(f.punos ? L-w-0.002 : L-0.024), U(2), U(0.0035));
    c.restore();
  }
  return cv;
}
// la tira del cuello: acanalada, con el ribete cerca del borde de afuera (el canvas va de adentro hacia afuera)
function pintarCuello(f){
  const k = f.cuello || {}, polo = k.tipo==='polo', cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
  const c = cv.getContext('2d'); c.fillStyle = k.c || '#fff'; c.fillRect(0, 0, 128, 64);
  if(!polo) for(let y=0;y<64;y+=8){ c.fillStyle = 'rgba(0,0,0,.10)'; c.fillRect(8, y, 120, 3); }
  if(k.ribete){ c.fillStyle = k.ribete; c.fillRect(polo ? 106 : 94, 0, polo ? 10 : 24, 64); }
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(polo ? 118 : 121, 0, 2, 64);
  return cv;
}
// el tejido: una trama chiquita que se repite, solo relieve
function trama(){
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#999'; c.fillRect(0, 0, 64, 64);
  for(let y=0;y<8;y++) for(let x=0;x<8;x++){ c.fillStyle = (x+y)%2 ? '#d8d8d8' : '#5c5c5c'; c.beginPath(); c.ellipse(x*8+4, y*8+4, 2.6, 3.4, 0, 0, 7); c.fill(); }
  return cv;
}

// ---------- visor ----------
export function crearVisor(el, op = {}){
  let renderer;
  try{ renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:!!op.captura}); }
  catch(e){ return visorPlano(el); }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // sin mapeo de tonos: los azules oscuros quedan como en las fotos
  el.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y';
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const DIST = 3.3;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20); cam.position.set(0, 0.05, DIST);
  // las luces van con la cámara: al girarla parece que gira la camiseta, siempre bien iluminada desde arriba a la izquierda
  scene.add(cam, new THREE.HemisphereLight(0xffffff, 0x8f95a8, 1.12));
  const luces = [], sol = new THREE.DirectionalLight(0xffffff, 2.5); luces.push([sol, -1.9, 1.9, 1.9]);
  const relleno = new THREE.DirectionalLight(0xdfe8ff, 0.55); luces.push([relleno, 2.4, 0.2, 1.6]);
  for(const [l] of luces) cam.add(l, l.target);
  const alumbrar = d => luces.forEach(([l, x, y, z])=>{ l.position.set(x, y, z-d); l.target.position.set(0, 0, -d); }); // d: distancia de la cámara a la camiseta
  sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 5; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.012;
  Object.assign(sol.shadow.camera, {left:-1.1, right:1.1, top:1.1, bottom:-1.1, near:0.5, far:6});
  const grupo = new THREE.Group(); scene.add(grupo);
  const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const relieve = (rx, ry) => { const t = new THREE.CanvasTexture(trama()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
  const tela = (o = {}) => new THREE.MeshStandardMaterial({roughness:0.6, metalness:0, ...o});
  const bCuerpo = relieve(26, 24), bMangas = relieve(26, 26);
  const mats = {
    frente: tela({vertexColors:true, bumpMap:bCuerpo, bumpScale:0.08}), espalda: tela({vertexColors:true, bumpMap:bCuerpo, bumpScale:0.08}),
    mangas: tela({vertexColors:true, bumpMap:bMangas, bumpScale:0.08}), cuello: tela({side:THREE.DoubleSide}),
    adentro: tela({side:THREE.BackSide, roughness:0.95}), adentroMangas: tela({side:THREE.BackSide, roughness:0.95})
  };
  const vacia = new THREE.BufferGeometry(), pieza = m => { const x = new THREE.Mesh(vacia, m); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; grupo.add(x); return x; };
  const P = {frente:pieza(mats.frente), espalda:pieza(mats.espalda), mangas:[pieza(mats.mangas), pieza(mats.mangas)], cuello:pieza(mats.cuello),
    dentro:[pieza(mats.adentro), pieza(mats.adentro), pieza(mats.adentroMangas), pieza(mats.adentroMangas)]};
  function vestir(f, ESC){
    const g = prenda(f, {Y, uvManga, uvCuerpo:(x, y, atras)=>[((atras ? -x : x)-BX0)/(BX1-BX0), (Y(y)-BY0)/(BY1-BY0)]});
    P.frente.geometry = P.dentro[0].geometry = g.frente; P.espalda.geometry = P.dentro[1].geometry = g.espalda;
    g.mangas.forEach((m, i)=>{ P.mangas[i].geometry = P.dentro[2+i].geometry = m; });
    P.cuello.geometry = g.cuello;
    const poner = (m, cv) => { if(m.map) m.map.dispose(); const nuevo = !m.map; m.map = tex(cv); if(nuevo) m.needsUpdate = true; return m.map; };
    poner(mats.frente, pintarTela(f, false, ESC)); poner(mats.espalda, pintarTela(f, true, ESC)); poner(mats.mangas, pintarMangas(f, ESC));
    const tc = poner(mats.cuello, pintarCuello(f)); tc.wrapT = THREE.RepeatWrapping;
    // por adentro la tela se ve más apagada, del color de la base (o el que diga la ficha)
    mats.adentro.color.set((f.cuello && f.cuello.interior) || f.base).multiplyScalar(0.5); mats.adentroMangas.color.set(f.mangas || f.base).multiplyScalar(0.4);
  }
  const ctl = new OrbitControls(cam, renderer.domElement);
  ctl.enableZoom = false; ctl.enablePan = false; ctl.enableDamping = true; ctl.dampingFactor = 0.08;
  ctl.minPolarAngle = Math.PI*0.32; ctl.maxPolarAngle = Math.PI*0.68;
  ctl.autoRotate = !op.quieta; ctl.autoRotateSpeed = 1.6;
  ctl.addEventListener('start', ()=>{ ctl.autoRotate = false; });
  const quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(quieto) ctl.autoRotate = false;
  function tam(){ const w = el.clientWidth || 300, h = el.clientHeight || 300; renderer.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); const d = DIST*Math.max(1, 1.05*h/w); cam.position.setLength(d); alumbrar(d); }
  const ro = new ResizeObserver(tam); ro.observe(el); tam();
  let vivo = true, visible = true;
  const io = new IntersectionObserver(es=>{ visible = es[0].isIntersecting; }); io.observe(el);
  (function loop(){ if(!vivo) return; requestAnimationFrame(loop); if(!visible) return; ctl.update(); renderer.render(scene, cam); })();
  return {
    async mostrar(f){ vestir(f, await cargarRecursos(f)); },
    frente(){ ctl.autoRotate = false; cam.position.set(0, 0.05, cam.position.length()); ctl.update(); },
    angulo(a){ ctl.autoRotate = false; const L = cam.position.length(); cam.position.set(Math.sin(a)*L, 0.05, Math.cos(a)*L); ctl.update(); },
    girar(on){ ctl.autoRotate = on && !quieto; },
    captura(){ cam.updateMatrixWorld(); renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png'); },
    destruir(){ vivo = false; ro.disconnect(); io.disconnect(); ctl.dispose(); Object.values(mats).forEach(m=>{ if(m.map) m.map.dispose(); m.dispose(); }); bCuerpo.dispose(); bMangas.dispose(); renderer.dispose(); renderer.domElement.remove(); }
  };
}
// sin WebGL: el frente pintado, plano
function visorPlano(el){
  const cv = document.createElement('canvas'); cv.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block';
  el.appendChild(cv);
  return {
    async mostrar(f){ const ESC = await cargarRecursos(f); const t = pintarTela(f, false, ESC, true); cv.width = t.width; cv.height = t.height;
      const c = cv.getContext('2d'); c.save(); silueta(c); c.clip(); c.drawImage(t, 0, 0); c.restore(); },
    frente(){}, girar(){}, captura(){ return cv.toDataURL(); }, destruir(){ cv.remove(); }
  };
}

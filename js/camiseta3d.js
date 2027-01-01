// Camisetas en 3D: para ¿De qué año es la camiseta?, camisetas.html y la portada.
//
// La prenda es un molde de costura de verdad (js/camiseta-moldes.js), cosido y colgado de un maniquí por simulación
// (scripts/camisetas/coser.mjs) y alumbrado como en un estudio de fotos (js/camiseta-tela.js). Acá se pinta la tela sobre
// ese molde a partir de una ficha (camisetas/disenos.js): colores, dibujo (rayas, franjas, bandas, degradés...), cuello,
// puños, costuras, escudo, marca y sponsors.
//
//   import { crearVisor } from './js/camiseta3d.js';
//   const v = crearVisor(elemento);  v.mostrar(ficha);
//
// Los logos de marcas y sponsors están redibujados acá con formas y letras parecidas (no son los archivos
// oficiales). Si una ficha trae `img` en un logo (por ejemplo 'camisetas/logos/macro.png'), se usa esa imagen.

import { Estudio, cargarMolde } from './camiseta-tela.js';
import { MOLDES, puntos, escoteFrente, escoteAtras } from './camiseta-moldes.js';

// ---------- medidas ----------
// Las fichas están en unidades "lógicas": el cuerpo va de x = -0.41 a 0.41 y de y = 0 (ruedo) a 1.262 (hombro), y los dibujos
// usan píxeles lógicos (PXU por unidad). Al pintar, el lienzo está en centímetros del molde y enUnidades() hace el pase.
const TELA_W = 1024, TELA_H = 1200, PXU = TELA_W/1.7, YN = 1.262, YT = 1.29;
let M = null, PT = null, EU = 1;   // el molde que se está pintando, sus puntos y cuántas unidades hay en un centímetro
let ANCLA = null;                  // la altura de un logo: alrededor de ella, las distancias no se deforman
// de la altura lógica a la parte del largo (0 en el hombro, 1 en el ruedo), medida sobre las fotos: el escudo a un 27%, el sponsor a la mitad
const ALTURAS = [[YN, 0], [0.985, 0.27], [0.72, 0.48], [0.4, 0.74], [0, 1]];
let PAREJO = false;                // los renglones van parejos, sin acomodarse a las fotos
function parte(y){
  if(PAREJO || y >= YN) return (YN-y)/YN;
  const i = Math.max(1, ALTURAS.findIndex(([v])=>v <= y)), [a, p] = ALTURAS[y < 0 ? 4 : i-1], [b, q] = y < 0 ? [-0.4, 1.28] : ALTURAS[i];
  return p+(q-p)*(a-y)/(a-b);
}
const alto = y => YN-parte(y)*M.largo*EU;
const Y = y => ANCLA===null ? alto(y) : alto(ANCLA)+(y-ANCLA);
const px = x => TELA_W/2+x*PXU, py = y => (YT-Y(y))*PXU;
const enAncla = (y, f) => { const a = ANCLA; ANCLA = y; try{ f(); } finally{ ANCLA = a; } };
const hondo = y => parte(y)*M.largo; // de la altura lógica a los centímetros desde el hombro
function usarMolde(m){ M = m; PT = puntos(m); EU = 0.82/m.pecho; }

// ---------- utilidades de pintura ----------
function camino(c, pts){ c.beginPath(); pts.forEach(([x,y],i)=>i ? c.lineTo(px(x), py(y)) : c.moveTo(px(x), py(y))); c.closePath(); }
const U = v => v*PXU; // largo en unidades -> píxeles
const hexN = h => parseInt(h.length===4 ? h[1]+h[1]+h[2]+h[2]+h[3]+h[3] : h.slice(1), 16); // '#fff' o '#ffffff' -> número
function luz(hex){ const n = hexN(hex); return ((n>>16)*0.3+(n>>8&255)*0.59+(n&255)*0.11)/255; }
function oscurecer(hex, f){ return '#'+[16, 8, 0].map(s=>Math.round(Math.min(255, (hexN(hex)>>s&255)*f)).toString(16).padStart(2, '0')).join(''); }

// dibujos de la tela: cada capa {t, c, ...}; zona: 'todo' (por defecto), 'cuerpo' o 'mangas'
function capa(c, k, atras){
  c.save();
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
      const y0 = k.y0 ?? 0, y1 = k.y1 ?? 1.3, n = k.n || 6, p = (y1-y0)/n, w = k.w ?? .5; PAREJO = true;
      for(let i=0;i<n;i++) { const a = py(y0+(i+1)*p-(1-w)*p/2); c.fillRect(-TELA_W, a, TELA_W*3, py(y0+(i+(1-w)/2)*p)-a); }
      PAREJO = false;
      break;
    }
    case 'franja': // una franja horizontal entre y0 e y1
      c.fillRect(-TELA_W, py(k.y1), TELA_W*3, py(k.y0)-py(k.y1)); break;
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
      for(let j=0, y=ya; y<yb; j++, y+=p) for(let x=(j%2 ? p/2 : 0)-Math.ceil(TELA_W/2/p)*p; x<TELA_W*1.5; x+=p){
        const rr = r*(k.crece ? 0.4+0.9*(y-ya)/(yb-ya) : 1);
        c.beginPath(); c.ellipse(x, y, rr*(k.guion || 1), rr, 0, 0, 7); c.fill();
      }
      break;
    }
    case 'ondas': { // líneas onduladas horizontales (o en zigzag con angular)
      const p = U(k.paso || 0.06), L = U(k.largo||0.12), A = U(k.alto||0.02); c.lineWidth = U(k.w || 0.012);
      const f = x => k.angular ? (2*Math.abs(((x/L)%2+2)%2-1)-1)*A : Math.sin(x/L*Math.PI)*A;
      for(let y=py(k.y1 ?? 1.3); y<py(k.y0 ?? 0); y+=p){ c.beginPath(); for(let x=-TELA_W;x<=TELA_W*2;x+=8) c.lineTo(x, y+f(x)); c.stroke(); }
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

// ---------- la prenda, en centímetros del molde (x hacia la derecha de quien mira, y hacia abajo desde el hombro) ----------
const bez = (a, b, c, d, t) => { const u = 1-t; return [u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0], u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]]; };
function sisa(raglan){ // la costura de la manga derecha, de arriba a la axila
  const {S, U:A, N} = PT, ax = [A.x, -A.y];
  const q = raglan ? [[N.x+1.2, 0.6], [N.x+6, 7], [A.x-7, -A.y-7], ax] : [[S.x, -S.y], [S.x-2.2, 7-S.y], [S.x-2.4, -A.y-5], ax];
  return Array.from({length:41}, (_, i)=>bez(...q, i/40));
}
function recorteCuerpo(c, raglan){
  const q = sisa(raglan); c.moveTo(-q[0][0], -3); q.forEach(([x, y])=>c.lineTo(-x, y)); c.lineTo(-PT.U.x, 200); c.lineTo(PT.U.x, 200);
  [...q].reverse().forEach(([x, y])=>c.lineTo(x, y)); c.lineTo(q[0][0], -3); c.closePath();
}
const recortarCuerpo = (c, raglan) => { c.beginPath(); recorteCuerpo(c, raglan); c.clip(); };
function recortarManga(c, l, raglan){ // l: 1 la de la derecha de quien mira, -1 la otra
  c.beginPath(); c.rect(-200, -5, 400, 300); recorteCuerpo(c, raglan); c.clip('evenodd');
  c.beginPath(); c.rect(l > 0 ? 0 : -200, -5, 200, 300); c.clip();
}
const enManga = (c, l) => { c.translate(l*PT.S.x, -PT.S.y); c.scale(l, 1); c.rotate(PT.A); }; // x: del hombro al puño · y: del filo de arriba hacia abajo
function enMangaColgada(c, l){ // en píxeles lógicos: hacia abajo va el largo de la manga y a los costados la distancia al filo
  const s = Math.sin(PT.A), k = Math.cos(PT.A);
  c.transform(s, -l*k, l*k, s, l*PT.S.x, -PT.S.y); c.scale(1/(PXU*EU), 1/(PXU*EU));
}
function enUnidades(c, f){ c.save(); c.scale(1/(PXU*EU), 1/(PXU*EU)); c.translate(-px(0), -(YT-YN)*PXU); f(); c.restore(); }
function borde(d, hasta = 1){ // el filo de arriba, del cuello al puño, corrido d cm hacia adentro
  const {N, S, C1} = PT, n = p => [p.x, p.y], q = [], o = [];
  for(let i=0;i<=24;i++) q.push(bez(n(N), [N.x+(S.x-N.x)*.4, S.y*.3], [S.x-3, S.y+1], n(S), i/24));
  for(let i=1;i<=40;i++) q.push(bez(n(S), [S.x+(C1.x-S.x)*.2, S.y+(C1.y-S.y)*.12], [(S.x+C1.x)/2, (S.y+C1.y)/2], n(C1), i/40));
  const fin = Math.max(2, Math.round(q.length*hasta));
  for(let i=0;i<fin;i++){ const a = q[Math.max(0, i-1)], b = q[Math.min(q.length-1, i+1)], dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx, dy); o.push([q[i][0]+dy/l*d, -(q[i][1]-dx/l*d)]); }
  return o;
}
function lineaBorde(c, d, w, col){
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.lineJoin = 'round';
  for(const l of [1, -1]){ c.beginPath(); borde(d).forEach(([x, y], i)=>i ? c.lineTo(l*x, y) : c.moveTo(l*x, y)); c.stroke(); }
}
const escote = atras => Array.from({length:61}, (_, i)=>{ const p = (atras ? escoteAtras : escoteFrente)(M, i/60); return [p.x, -p.y]; });
function trazarEscote(c, atras){
  const q = escote(atras); c.beginPath(); c.moveTo(q[0][0]+1, q[0][1]-3); q.forEach(p=>c.lineTo(...p)); [...q].reverse().forEach(([x, y])=>c.lineTo(-x, y)); c.lineTo(-q[0][0]-1, q[0][1]-3);
  c.lineJoin = !atras && M.escote.forma==='v' ? 'miter' : 'round'; c.miterLimit = 6;
}
const REL = v => 'rgb('+v+',0,0)'; // relieve: 110 es la tela lisa; más es más alto (el verde es el brillo del vinilo)
const PUNTADA = 'rgba(0,0,12,.24)';

// el tejido acanalado de cuellos y puños: rayitas en el relieve
function canale(r, segmentos){ r.save(); r.strokeStyle = REL(118); r.lineWidth = .07; r.beginPath(); for(const [a, b] of segmentos){ r.moveTo(...a); r.lineTo(...b); } r.stroke(); r.restore(); }
function cuello(c, r, f, atras){
  const k = f.cuello || {}, col = k.c || '#fff', polo = k.tipo==='polo', w = polo ? 1.5 : (k.w || 0.034)/EU;
  const tira = (g, color, ancho) => { trazarEscote(g, atras); g.strokeStyle = color; g.lineWidth = ancho*2; g.stroke(); };
  tira(c, col, w);
  if(k.ribete && !polo){ tira(c, k.ribete, w*0.94); tira(c, col, w*0.72); }
  const q = escote(atras), todo = [...q, ...q.slice(0, -1).reverse().map(([x, y])=>[-x, y])];
  if(r){
    tira(r, REL(66), w+.13); tira(r, REL(150), w);
    if(!polo){ // las canaletas, perpendiculares al borde
      const seg = [];
      for(let i=1;i<todo.length-1;i++) for(const u of [0, .33, .66]){
        const a = todo[i-1], b = todo[i], d = todo[i+1], x = b[0]+(d[0]-b[0])*u, y = b[1]+(d[1]-b[1])*u, tx = d[0]-a[0], ty = d[1]-a[1], l = Math.hypot(tx, ty) || 1;
        seg.push([[x, y], [x+ty/l*w*.92, y-tx/l*w*.92]]);
      }
      r.save(); trazarEscote(r, atras); canale(r, seg.map(([a, b])=>[a, [2*a[0]-b[0], 2*a[1]-b[1]]])); canale(r, seg); r.restore();
    }
  }
  if(k.tipo==='cruzado' && !atras){ // una punta pasa por encima de la otra
    const y = M.escote.frente, lin = (g, color, a) => { g.save(); g.strokeStyle = color; g.lineWidth = a; g.beginPath(); g.moveTo(-.2, y+w*1.25); g.lineTo(w*.9, y-w*.2); g.stroke(); g.restore(); };
    lin(c, PUNTADA, .16); if(r) lin(r, REL(60), .2);
  }
}
function puno(c, r, f){
  const largo = M.manga, w = (f.anchoPuno || 0.045)*(f.larga ? 1.35 : 1)/EU, alto = M.puno+14;
  if(f.punos){ c.fillStyle = f.punos; c.fillRect(largo-w, -6, w+8, alto); }
  if(f.ribetePuno){ c.fillStyle = f.ribetePuno; c.fillRect(largo-w-.65, -6, .65, alto); }
  const costura = f.punos ? largo-w : largo-1.8;
  c.fillStyle = PUNTADA; c.fillRect(costura-.07, -6, .14, alto);
  if(r){
    if(f.punos){ r.fillStyle = REL(144); r.fillRect(largo-w, -6, w+8, alto); if(w > 1.6) canale(r, Array.from({length:Math.ceil(alto/.2)}, (_, i)=>[[largo-w+.1, -6+i*.2], [largo+4, -6+i*.2]])); }
    r.fillStyle = REL(62); r.fillRect(costura-.1, -6, .2, alto);
  }
}
// la tapita con botones del polo, o la abertura entera de la camisa
function tapita(f){
  const k = f.cuello || {}; if(k.tipo!=='polo' || k.cordon || !/boton|camisa/.test(M.cuello)) return null;
  const y0 = M.escote.frente, camisa = M.cuello==='camisa', hasta = camisa ? (k.tapaHasta===0 ? M.largo : k.tapaHasta || 27) : y0+6.5;
  const en = camisa ? [y0+2.5, ...[18, 27, 36, 45, 54, 63].filter(y=>y < hasta-1)] : [y0+1.9, y0+4.9];
  return {y0, hasta, camisa, w:camisa ? 3 : 2.8, botones:k.botones===false ? null : {tipo:'boton', color:k.botones || (luz(k.c || '#fff') > .3 ? k.c || '#fff' : '#d9d9d6'), en:en.map(y=>[0, -y]), radio:camisa ? .55 : .5}};
}
function confeccion(c, r, f, atras, raglan){
  const rayo = (g, col, w, traza, punt) => { g.save(); g.strokeStyle = col; g.lineWidth = w; if(punt) g.setLineDash([.3, .15]); g.beginPath(); traza(g); g.stroke(); g.restore(); };
  const costura = (traza, punt) => { rayo(c, PUNTADA, punt ? .12 : .16, traza, punt); if(r) rayo(r, REL(62), .2, traza); };
  for(const l of [1, -1]) costura(g=>sisa(raglan).forEach(([x, y], i)=>i ? g.lineTo(l*x, y) : g.moveTo(l*x, y)));
  const ruedo = d => g => { g.moveTo(-60, M.largo-d); g.quadraticCurveTo(0, M.largo-d+.8, 60, M.largo-d); };
  costura(ruedo(2.2), true);
  rayo(c, PUNTADA, .1, ruedo(1.85), true);
  const t = !atras && tapita(f);
  if(t){
    const k = f.cuello, x = t.w/2, caja = g => { g.rect(-x, t.y0-1, t.w, t.hasta-t.y0+1); };
    if(k.tapa){ c.fillStyle = k.tapa; c.beginPath(); caja(c); c.fill(); }
    if(r){ r.fillStyle = REL(140); r.beginPath(); caja(r); r.fill(); }
    costura(caja); rayo(c, PUNTADA, .1, g=>{ g.moveTo(-x+.3, t.y0); g.lineTo(-x+.3, t.hasta); g.moveTo(x-.3, t.y0); g.lineTo(x-.3, t.hasta); }, true);
  }
}

// el tajo del cuello cerrado con un cordón, como en los años diez, veinte y treinta (cuello.cordon: el color)
function acordonar(c, r, f){
  const k = f.cuello, y0 = M.escote.frente, h = 10, ojales = Array.from({length:5}, (_, i)=>[1.75-i*.27, y0+1.2+i*2]);
  const tajo = g => { g.beginPath(); g.moveTo(-1.5, y0-2); g.lineTo(1.5, y0-2); g.quadraticCurveTo(.55, y0+h*.6, 0, y0+h); g.quadraticCurveTo(-.55, y0+h*.6, -1.5, y0-2); g.closePath(); };
  c.save(); r.save(); for(const g of [c, r]){ g.lineCap = g.lineJoin = 'round'; }
  tajo(c); c.fillStyle = k.interior || oscurecer(f.base, .4); c.fill(); c.strokeStyle = PUNTADA; c.lineWidth = .3; c.stroke();
  tajo(r); r.fillStyle = REL(70); r.fill();
  const hilo = p => { for(const [g, col, w] of [[c, 'rgba(0,0,12,.35)', .62], [c, k.cordon, .42], [r, REL(165), .42]]){ g.strokeStyle = col; g.lineWidth = w; g.beginPath(); p(g); g.stroke(); } };
  for(let i=0;i<4;i++) for(const s of [1, -1]) hilo(g=>{ g.moveTo(s*ojales[i][0], ojales[i][1]); g.lineTo(-s*ojales[i+1][0], ojales[i+1][1]); });
  hilo(g=>{ g.moveTo(-ojales[0][0], ojales[0][1]); g.lineTo(ojales[0][0], ojales[0][1]); });
  // las dos puntas, que cuelgan sueltas
  hilo(g=>{ g.moveTo(.7, y0+9.2); g.bezierCurveTo(2.6, y0+11, 1.2, y0+15, 2, y0+18.5); });
  hilo(g=>{ g.moveTo(-.7, y0+9.2); g.bezierCurveTo(-2.2, y0+11.5, -.6, y0+14, -1.5, y0+16.8); });
  c.restore(); r.restore();
}
// lo que va por los hombros y las mangas de algunas marcas: las tres tiras de adidas, la cinta y los omini de Kappa
function adornos(c, f, atras){
  const m = f.marca || {}, col = m.c || '#fff';
  if(m.n==='adidas' && m.tiras !== false) for(let i=0;i<3;i++) lineaBorde(c, .8+i*1.7, .95, m.cTiras || col);
  if(m.n==='kappa' && m.cinta){
    lineaBorde(c, atras ? .8 : 2.9, atras ? 1.8 : 6, m.cinta);
    if(!atras) for(const l of [1, -1]){ const q = borde(3.3); let s = 0;
      for(let i=1;i<q.length;i++){ const dx = q[i][0]-q[i-1][0], dy = q[i][1]-q[i-1][1]; s += Math.hypot(dx, dy); if(s < (i < 6 ? 3 : 5)) continue; s = 0;
        if(q[i][0] > PT.C1.x-6) break;
        enPunto(c, l*q[i][0], q[i][1], l*(Math.atan2(dy, dx)-Math.PI/2)+(l > 0 ? Math.PI/2 : -Math.PI/2), ()=>omini(c, 0, 0, 3.6*EU, m.cintaLetra || col)); } }
  }
  if(m.n==='kappa' && m.costado) enUnidades(c, ()=>enAncla(0.42, ()=>[-1, 1].forEach(s=>omini(c, s*0.35, 0.42, 0.15, m.costado))));
}
// dibuja con las funciones lógicas alrededor de un punto en centímetros
function enPunto(c, x, y, ang, f){ c.save(); c.translate(x, y); c.rotate(ang); c.scale(1/(PXU*EU), 1/(PXU*EU)); enAncla(0, ()=>{ c.translate(-px(0), -py(0)); f(); }); c.restore(); }

// los detalles que van en el medio, arriba del pecho, bajan lo que haga falta para no quedar debajo del cuello
let CORRIDO = 0;
function medirCorrido(f){
  const k = f.cuello || {}, piso = M.escote.frente+(k.tipo==='polo' ? 1.5 : (k.w || 0.034)/EU)+3, medio = [];
  if(f.marca && f.marca.x===0 && !f.marca.banda) medio.push(f.marca.y ?? 1);
  if(f.escudo && f.escudo.x===0) medio.push((f.escudo.y ?? 0.985)+0.06);
  for(const s of f.sponsors || []) if(s.chico && Math.abs(s.x || 0) < 0.1 && s.y > 0.95) medio.push(s.y);
  const h = medio.length ? hondo(Math.max(...medio)) : piso;
  CORRIDO = Math.max(0, piso-h)/M.largo*1.1;
}
const bajar = (x, y) => Math.abs(x) < 0.1 && y > 0.9 ? y-CORRIDO : y;

// ---------- escudo ----------
const imgs = {};
function cargar(src){
  if(!imgs[src]) imgs[src] = new Promise(ok=>{ const i = new Image(); i.onload = ()=>ok(i); i.onerror = ()=>ok(null); i.src = src; });
  return imgs[src];
}
// variantes: 'estrella' (el actual, con la estrella de la Copa Argentina 2025), 'actual' (sin estrella),
// 'blanco' / 'color' (bordado de un color: 'blanco' deja las partes claras del escudo, 'color' las oscuras),
// 'monograma' (solo el CSIR del medio con su aro, de un color: el de los años 70-90 y el de 2017-2021).
// sinAro: el monograma suelto, sin el círculo (el del buzo de 1932) · fondo: disco de color detrás · aro: 'estrellas' (la corona de estrellas de 2000-01)
let ESC_G = null; // el escudo cargado, para las capas que lo usan (marca de agua)
const EC = {x:223, y:387, r:152}; // el círculo del monograma dentro de escudo.png (446 x 609)
const tintes = {};
function tenido(ESC, sx, sy, sw, sh, col, claro){
  const key = [sx, sy, sw, sh, col, claro].join();
  if(tintes[key]) return tintes[key];
  const t = document.createElement('canvas'); t.width = sw; t.height = sh;
  const tc = t.getContext('2d');
  if(sw===sh){ tc.beginPath(); tc.arc(sw/2, sh/2, sw/2, 0, 7); tc.clip(); }
  tc.drawImage(ESC, sx, sy, sw, sh, 0, 0, sw, sh);
  const d = tc.getImageData(0, 0, sw, sh), p = d.data, n = hexN(col || '#ffffff');
  for(let i=0;i<p.length;i+=4){
    const l = (p[i]*0.3+p[i+1]*0.59+p[i+2]*0.11)/255, a = p[i+3]*(claro ? Math.max(0, l*1.4-0.3) : Math.max(0, 1.1-l*1.2));
    p[i] = n>>16; p[i+1] = n>>8&255; p[i+2] = n&255; p[i+3] = Math.min(255, a);
  }
  tc.putImageData(d, 0, 0);
  return tintes[key] = t;
}
function monograma(col, sinAro){ const r = sinAro ? 134 : EC.r; return ESC_G ? tenido(ESC_G, EC.x-r, EC.y-r, r*2, r*2, col || '#fff', true) : null; }
function estrella(c, x, y, r){
  c.beginPath();
  for(let i=0;i<10;i++){ const rr = i%2 ? r*0.42 : r, a = -Math.PI/2+i*Math.PI/5; c.lineTo(x+Math.cos(a)*rr, y+Math.sin(a)*rr); }
  c.closePath(); c.fill();
}
function escudo(c, f, ESC){
  const e = f.escudo; if(!e || e.v==='no' || !ESC) return;
  const x = e.x ?? 0.2, y = bajar(x, e.y ?? 0.985), h = U((e.h ?? 0.15)*0.95);
  c.save();
  if(e.v==='monograma'){
    const r = h*0.5*(e.escala ?? 1);
    if(e.fondo){ c.fillStyle = e.fondo; c.beginPath(); c.arc(px(x), py(y), r*1.06, 0, 7); c.fill(); }
    c.drawImage(monograma(e.c, e.sinAro), px(x)-r, py(y)-r, r*2, r*2);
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
  nautilus(c, s){ const col = s.c || '#fff', w = s.ancho||0.4, a = ancla(s.x, s.y); // Gimnasio Nautilus, 1986 (el buzo del arquero)
    textoArco(c, 'GIMNASIO', a.X(0), a.Y(w*0.2), U(w*0.9), {c:col, tam:U(w*0.08), fuente:INTER, peso:800, ajuste:0.95});
    T(c, a, 'NAUTILUS', 0, 0, w, {c:col, alto:w*0.2, fuente:INTER, peso:900, estirar:true});
    T(c, a, 'MENDOZA - ARGENTINA', 0, -w*0.15, w*0.6, {c:s.c2 || '#e05a7a', alto:w*0.05, fuente:INTER, peso:700}); },
  aguila(c, s){ const col = s.c || '#fff', w = s.ancho||0.4, a = ancla(s.x, s.y); // Farmacia del Águila, 1989
    T(c, a, 'FARMACIA', 0, w*0.1, w*0.9, {c:col, alto:w*0.17, fuente:INTER, peso:800, estirar:true});
    T(c, a, 'DEL AGUILA', 0, -w*0.1, w*0.9, {c:col, alto:w*0.17, fuente:INTER, peso:800, estirar:true}); },
  aconcagua(c, s){ const col = s.c || '#fff', w = s.ancho||0.36, a = ancla(s.x, s.y); // Aconcagua Televisión: el sol y las letras
    c.save(); c.fillStyle = col; const X = a.X(0), Y = a.Y(w*0.3);
    for(let i=0;i<16;i++){ c.save(); c.translate(X, Y); c.rotate(i*Math.PI/8); c.beginPath(); c.ellipse(0, -U(w*0.085), U(w*0.016), U(w*0.06), 0, 0, 7); c.fill(); c.restore(); }
    c.beginPath(); c.arc(X, Y, U(w*0.025), 0, 7); c.fill(); c.restore();
    T(c, a, 'ACONCAGUA', 0, 0, w, {c:col, alto:w*0.17, fuente:INTER, peso:700, estirar:true});
    T(c, a, 'TELEVISIÓN', 0, -w*0.13, w*0.7, {c:col, alto:w*0.055, fuente:INTER, peso:600, esp:0.01}); },
  amaru(c, s){ const col = s.c || '#fff', w = s.ancho||0.36, a = ancla(s.x, s.y); T(c, a, 'a.m.a.r.u.', 0, w*0.05, w, {c:col, alto:w*0.25, peso:800, estirar:true});
    T(c, a, 'ASOCIACIÓN MUTUAL AYUDA RECÍPROCA UNIDOS', 0, -w*0.13, w*0.95, {c:col, alto:w*0.045, fuente:INTER, peso:600}); },
  centromed(c, s){ texto(c, 'CENTROMED', s.x, s.y, s.ancho||0.36, {c:s.c || '#fff', alto:(s.ancho||0.36)*0.17, fuente:INTER, peso:800, estirar:true}); },
  guerreiro(c, s){ const col = s.c || '#fff', w = s.ancho||0.4, a = ancla(s.x, s.y); // GUERREIRO en arco y DEPORTES derecho (txt: CERUTTI, en 1986; txt y txt2: FRIGORIFICO MANCUSO, en 1992)
    textoArco(c, s.txt || 'GUERREIRO', a.X(0), a.Y(w*0.13), U(w*1.1), {c:col, tam:U(w*0.17), fuente:'Rockwell, "Roboto Slab", Georgia, serif', peso:800, ajuste:0.92});
    T(c, a, s.txt2 || 'DEPORTES', 0, -w*0.11, w*0.82, {c:col, alto:w*0.17, fuente:'Rockwell, "Roboto Slab", Georgia, serif', peso:800, estirar:true}); },
  franja(c, s){ const col = s.c || '#fff', w = s.ancho||0.4, a = ancla(s.x, s.y), F = 'Rockwell, "Roboto Slab", Georgia, serif'; // 1987: DEPORTES en arco y GUERREIRO en una franja blanca
    textoArco(c, s.txt || 'DEPORTES', a.X(0), a.Y(w*0.21), U(w*0.4), {c:col, tam:U(w*0.16), fuente:F, peso:800, ajuste:0.92});
    cajaA(c, a, 0, -w*0.1, w*0.95, w*0.22, s.fondo || col, 0.004);
    T(c, a, s.txt2 || 'GUERREIRO', 0, -w*0.1, w*0.82, {c:s.c2 || '#1a2148', alto:w*0.15, fuente:F, peso:800, estirar:true}); },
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

// en los hombros (cerca del cuello, a los dos lados); lado: 'izq' o 'der' (de quien mira el frente) para uno solo
function enLados(c, s, dibujar, x, y, ang){
  const lados = s.lado ? [(s.lado==='izq' ? -1 : 1)*(s.atras ? -1 : 1)] : [1, -1];
  lados.forEach(l=>{
    c.save(); c.translate(px(l*x), py(y)); c.rotate(l*ang*Math.PI/180);
    enAncla(0, ()=>{ c.translate(-px(0), -py(0)); dibujar(l); }); c.restore();
  });
}
function sponsor(c, s){
  if(!s || s.manga) return; // los de las mangas, en logosManga()
  if(s.hombro) return enLados(c, s, ()=>sponsor(c, {...s, hombro:false, chico:true, x:0, y:0, ancho:s.ancho || 0.12}), s.mx ?? 0.25, s.my ?? 1.12, s.mang ?? 20);
  const o = {x:0, y:0.72, ...s};
  if(!s.chico){ const k = o.n==='macro' ? 1.12 : 1.2; o.ancho = (o.ancho || 0.36)*k; if(o.alto) o.alto *= k; }
  if(ANCLA===null){ o.y = bajar(o.x, o.y); return enAncla(o.y, ()=>dibujarSponsor(c, o)); }
  dibujarSponsor(c, o);
}
function dibujarSponsor(c, o){
  if(o.img && imgs[o.img + '!']) { const i = imgs[o.img + '!']; const w = U(o.ancho || 0.4), h = w*i.height/i.width; c.drawImage(i, px(o.x)-w/2, py(o.y)-h/2, w, h); return; }
  if(SPONSORS[o.n]) return SPONSORS[o.n](c, o);
  if(o.fondo && !o.alto && o.chico) o.alto = (o.ancho||0.16)*0.26;
  if(o.fondo) caja(c, o.x, o.y, (o.ancho||0.4)*1.08, o.alto ? o.alto*1.5 : (o.ancho||0.4)*0.3, o.fondo, 0.015);
  texto(c, o.txt || o.n, o.x, o.y, o.ancho || 0.4, {c:o.c || '#fff', alto:o.alto || 0.08, peso:o.peso || 800, fuente:o.fuente, italica:o.italica, esp:o.esp, borde:o.borde, bordeW:0.005, rotar:o.rotar});
}

// marcas: logo chico en el pecho (del lado de quien mira, a la izquierda); los adornos de hombros y mangas, en adornos()
const MARCAS = {
  adidas(c, m, f){ const col = m.c || '#fff';
    const x = m.x ?? -0.2, y = m.y ?? 1.0, r = 0.022; c.save(); c.fillStyle = col;
    if(m.soloTexto){ c.restore(); texto(c, 'adidas', x, y, 0.1, {c:col, alto:0.035, fuente:INTER, peso:700}); return; }
    [[-1.3, -0.2, -0.6], [0, 0.6, 0], [1.3, -0.2, 0.6]].forEach(([dx, dy, rot])=>{ c.save(); c.translate(px(x+dx*r), py(y+dy*r)); c.rotate(rot); c.beginPath(); c.ellipse(0, 0, U(r*0.55), U(r*1.15), 0, 0, 7); c.fill(); c.restore(); });
    c.fillRect(px(x-r*2), py(y-r*0.95), U(r*4), U(r*0.22));
    c.restore(); if(m.texto !== false) texto(c, 'adidas', x, y-r*1.75, 0.09, {c:col, alto:0.03, fuente:INTER, peso:700}); },
  // Kappa: cinta (la tira de omini por hombros y mangas), ominiHombro (un omini grande en cada hombro),
  // costado (omini grandes en los costados del cuerpo), texto (solo la palabra Kappa), sinTexto (solo el omini),
  // banda (la tira cruzada al lado del cuello con la palabra Kappa, 2015): {c, letra}
  kappa(c, m, f){ const col = m.c || '#fff', x = m.x ?? -0.2, y = m.y ?? 0.995;
    if(m.banda){ c.save(); c.translate(px(-0.19), py(1.205)); c.rotate(-0.33); c.fillStyle = m.banda.c;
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
    logo(x, y, 1.3); },
  mitre(c, m){ texto(c, 'mitre', m.x ?? -0.2, m.y ?? 1.0, 0.1, {c:m.c || '#fff', alto:0.04, fuente:INTER, peso:800}); },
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
  const y = bajar(m.x ?? -0.2, m.y ?? 1.0), k = {...m, y};
  enAncla(y, ()=>MARCAS[m.n] ? MARCAS[m.n](c, k, f) : texto(c, m.txt || m.n, m.x ?? -0.2, y, m.ancho || 0.11, {c:m.c || '#fff', alto:m.alto || 0.032, peso:800, fuente:m.fuente, italica:m.italica, rotar:m.rotar}));
}

// ---------- los paños enteros ----------
// lo que sigue a la manga en vez de al cuerpo: se dibuja con la manga colgada (x = 0 es el filo de arriba)
const LOCALES = {
  rayas(c, k, L){ if(k.unica) return; const p = 0.82/(k.n || 5), w = p*(k.w ?? .5); for(let i=-9;i<=9;i++) c.fillRect(U((i+(k.off ?? 0))*p-w/2), U(-0.1), U(w), U(L+0.2)); },
  finas(c, k, L, lado){ c.rotate(-lado*(k.ang || 0)*Math.PI/180); const p = k.paso || 0.05, w = k.w || 0.006; for(let x=-2+(k.off || 0); x<2; x+=p) c.fillRect(U(x), U(-2), U(w), U(5)); },
  franjas(c, k, L){ const p = ((k.y1 ?? 1.3)-(k.y0 ?? 0))/(k.n || 6)*M.largo*EU/YN, w = p*(k.w ?? .5); for(let t=p*0.5; t<L; t+=p) c.fillRect(U(-1), U(t), U(2), U(w)); },
  puntos(c, k, L){ const p = k.paso || 0.06, r = k.r || 0.008; for(let j=-2; j*p<L; j++) for(let i=-12;i<=12;i++){ c.beginPath(); c.ellipse(U((i+(Math.abs(j)%2)/2)*p), U(j*p), U(r*(k.guion || 1)), U(r), 0, 0, 7); c.fill(); } },
  tira(c, k, L, lado){ const q = k.q || 0; c.fillRect(U(-lado*q-(k.w || 0.05)/2), U(k.desde ?? -0.1), U(k.w || 0.05), U((k.hasta ?? L)-(k.desde ?? -0.1))); } // una tira a lo largo de toda la manga
};
function logosManga(c, f, l, lado, atras){
  const L = M.manga*EU, corta = Math.min(0.27, L*0.58), m = f.marca || {};
  const en = (t, q, dibujar) => { c.save(); enMangaColgada(c, l); c.translate(U(-lado*q), U(t)); enAncla(0, ()=>{ c.translate(-px(0), -py(0)); dibujar(); }); c.restore(); };
  if(m.n==='kappa' && m.ominiHombro && !atras) en(0.05, 0.06, ()=>omini(c, 0, 0, 0.1, m.ominiHombro));
  if(m.n==='topper' && m.manga) en(corta, 0.06, ()=>MARCAS.topper(c, {...m, enManga:true}));
  for(const s of f.sponsors || []) if(s.manga && !(s.lado && (s.lado==='izq' ? -1 : 1) !== lado)){
    let t = corta, q = 0.065;
    if(s.mx != null){ const X = s.mx-0.43, V = (s.my ?? 0.985)-1.19; t = Math.min(corta, 0.722*X-0.692*V); q = Math.max(0.05, -0.692*X-0.722*V); }
    en(t, q, ()=>sponsor(c, {...s, manga:false, lado:null, chico:true, x:0, y:0, ancho:s.ancho || 0.16}));
  }
}
// un paño: el color y, adelante, el relieve (costuras, bordados y vinilos). La espalda se pinta como la ve quien la mira de atrás.
function pintarPano(f, atras, ESC, S, W, H){
  const lienzo = () => { const cv = document.createElement('canvas'); cv.width = W*S; cv.height = H*S; const c = cv.getContext('2d'); c.scale(S, S); c.translate(W/2, 2); if(atras) c.scale(-1, 1); return c; };
  const c = lienzo(), r = atras ? null : lienzo(), raglan = (f.capas || []).some(k=>k.t==='raglan'), L = M.manga*EU;
  c.fillStyle = f.base; c.fillRect(-W/2, -2, W, H);
  if(r){ r.fillStyle = REL(110); r.fillRect(-W/2, -2, W, H); }
  const capas = (f.capas || []).filter(k=>!(atras ? k.soloFrente : k.soloEspalda) && k.t!=='raglan' && k.t!=='borde');
  BASE_G = f.base;
  c.save(); recortarCuerpo(c, raglan); enUnidades(c, ()=>{ for(const k of capas) if(k.zona!=='mangas' && k.t!=='tira') capa(c, k, atras); }); c.restore();
  for(const l of [1, -1]){
    const lado = atras ? -l : l;
    c.save(); recortarManga(c, l, raglan);
    if(f.mangas){ c.fillStyle = f.mangas; c.fillRect(-W/2, -2, W, H); }
    for(const k of capas){
      if(k.zona==='cuerpo' || (k.t==='trazo' && k.lineas.every(q=>q.every(([x])=>Math.abs(x) <= 0.43)))) continue; // las costuras del cuerpo no siguen en la manga
      if(!LOCALES[k.t]){ enUnidades(c, ()=>capa(c, k, atras)); continue; }
      c.save(); enMangaColgada(c, l); c.fillStyle = k.c || '#fff'; if(k.alfa!=null) c.globalAlpha = k.alfa; LOCALES[k.t](c, k, L, lado); c.restore();
    }
    c.restore();
  }
  for(const k of f.capas || []) if(k.t==='borde') lineaBorde(c, ((k.d || 0)+k.w/2)/EU, k.w/EU, k.c);
  adornos(c, f, atras);
  for(const k of f.capas || []) if(k.t==='raglan') for(const l of [1, -1]){ c.strokeStyle = k.c; c.lineWidth = k.w/EU; c.beginPath(); sisa(true).forEach(([x, y], i)=>i ? c.lineTo(l*x, y) : c.moveTo(l*x, y)); c.stroke(); }
  for(const l of [1, -1]){
    for(const g of [c, r]) if(g){ g.save(); recortarManga(g, l, raglan); enManga(g, l); }
    puno(c, r, f); c.restore(); if(r) r.restore();
  }
  confeccion(c, r, f, atras, raglan);
  if(!atras && f.cuello && f.cuello.cordon) acordonar(c, r, f);
  cuello(c, r, f, atras);

  // los logos van en una hoja aparte: su silueta da el relieve del bordado o el brillo del estampado
  const hoja = lienzo(), estampar = (dibujar, alto, brillo, bordado) => {
    hoja.save(); hoja.setTransform(1, 0, 0, 1, 0, 0); hoja.clearRect(0, 0, W*S, H*S); hoja.restore(); hoja.save(); dibujar(hoja); hoja.restore();
    const pegar = g => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(hoja.canvas, 0, 0); g.restore(); };
    pegar(c); if(!r) return;
    hoja.save(); hoja.globalCompositeOperation = 'source-in'; hoja.fillStyle = 'rgb('+alto+','+brillo+',0)'; hoja.fillRect(-W/2, -2, W, H);
    if(bordado){ hoja.globalCompositeOperation = 'source-atop'; hoja.strokeStyle = REL(alto-14); hoja.lineWidth = .06; hoja.beginPath(); for(let x=-W; x<W; x+=.16){ hoja.moveTo(x, -2); hoja.lineTo(x+H*.5, H); } hoja.stroke(); } // las puntadas
    hoja.restore(); pegar(r);
  };
  const mangas = (g, f) => { for(const l of [1, -1]) logosManga(g, f, l, atras ? -l : l, atras); };
  if(!atras){
    estampar(g=>enUnidades(g, ()=>{ escudo(g, f, ESC); marca(g, f.marca, f); }), 158, 0, true);
    estampar(g=>{ enUnidades(g, ()=>{ sponsor(g, f.sponsor); for(const s of f.sponsors || []) if(!s.espalda) sponsor(g, s); }); mangas(g, f); }, f.moderna ? 115 : 126, f.moderna ? 90 : 190);
  } else estampar(g=>{
    enUnidades(g, ()=>{
      for(const s of f.sponsors || []) if(s.espalda) sponsor(g, {...s, y:s.y ?? 1.08});
      // número: false = sin número; si no dice color, blanco sobre telas oscuras y azul sobre claras
      const n = f.numero ?? {};
      if(n!==false) enAncla(0.7, ()=>texto(g, n.n || '10', 0, 0.7, 0.4, {c:n.c || (luz(f.base) > 0.55 ? '#1b2346' : '#fff'), alto:0.5, peso:800, borde:n.borde, bordeW:0.01}));
    });
    mangas(g, f);
  });
  return {color:c.canvas, relieve:r && r.canvas};
}
// la solapa del polo, estirada: a lo ancho da la vuelta al cuello, y hacia abajo va del pie al filo
function pintarSolapa(f){
  const k = f.cuello, cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128;
  const c = cv.getContext('2d'); c.fillStyle = k.c || '#fff'; c.fillRect(0, 0, 1024, 128);
  if(k.ribete){ c.fillStyle = k.ribete; c.fillRect(0, 108, 1024, 10); c.fillRect(2.2, 50, 2.2, 68); c.fillRect(1019.6, 50, 2.2, 68); }
  c.fillStyle = PUNTADA; c.fillRect(0, 121, 1024, 1.5);
  return cv;
}

// las telas: trama (ver trama() en camiseta-tela.js), paso en cm, fuerza del relieve, aspereza, pelusa y cuánta luz dejan pasar
const TELAS = {
  algodon: {trama:'algodon', paso:1.5, fuerza:.05, aspereza:.85, fibra:.5, traslucida:.02},
  punto: {trama:'punto', paso:1.2, fuerza:.035, aspereza:.72, fibra:.35, traslucida:.04},
  brillo: {trama:'brillo', paso:1.3, fuerza:.018, aspereza:.43, fibra:.2, traslucida:.05},
  malla: {trama:'malla', paso:1.5, fuerza:.03, aspereza:.56, fibra:.2, traslucida:.06},
};
export function moldeDe(f){
  const k = f.cuello || {}, corte = f.larga ? 'larga' : f.corte;
  const tipo = k.tipo==='polo' ? (f.tela==='algodon' ? 'camisa' : corte==='entallada' ? 'boton' : 'polo')
    : k.tipo==='cruzado' || (k.tipo==='v' && (k.fondo ?? 1.07) >= 1.1 && corte!=='larga') ? 'cruzado' : k.tipo==='v' ? 'v' : 'redondo';
  return corte+'-'+(k.molde || tipo);
}
// Las letras de los sponsors no son las de la página: se piden acá y se espera a tenerlas antes de pintar (si no llegan, sale con la del sistema).
const LETRAS = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap';
let letras = null;
const cargarLetras = () => letras ||= Promise.race([new Promise(ok=>setTimeout(ok, 5000)), new Promise(ok=>{
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = LETRAS; l.onload = l.onerror = ok; document.head.append(l);
}).then(()=>Promise.all(['600 40px "Barlow Condensed"', '700 40px "Barlow Condensed"', '800 40px "Barlow Condensed"', '400 40px Inter', '500 40px Inter', '600 40px Inter', '700 40px Inter'].map(x=>document.fonts.load(x)))).catch(()=>{})]);
export async function cargarRecursos(f){
  ESC_G = await cargar('escudo.png');
  for(const s of [f.sponsor, ...(f.sponsors||[])]) if(s && s.img) imgs[s.img+'!'] = await cargar(s.img);
  await cargarLetras();
  return ESC_G;
}
// todo lo que el estudio necesita para vestir el molde · res: píxeles por centímetro
export function estampar(f, ESC, res = 24){
  usarMolde(MOLDES[moldeDe(f)]); ESC_G = ESC; medirCorrido(f);
  const W = Math.ceil((PT.C1.x+2)*2), H = M.largo+6, S = Math.min(res, Math.floor(4096/W)), k = f.cuello || {}, t = tapita(f);
  const a = pintarPano(f, false, ESC, S, W, H), b = pintarPano(f, true, ESC, Math.min(S, 18), W, H);
  return {frente:a.color, atras:b.color, relieve:a.relieve, solapa:M.solapa ? pintarSolapa(f) : null, caja:{x:-W/2, y:2, w:W, h:-H},
    interior:k.interior || oscurecer(f.base, .62), etiqueta:f.etiqueta===undefined ? '#d9d9d6' : f.etiqueta, tela:TELAS[f.tela] || TELAS.malla, accesorios:t && t.botones ? [t.botones] : []};
}

// ---------- visor ----------
// Quieta, la imagen se va afinando hasta TOPE luces y ahí deja de gastar batería; mientras se mueve usa las que alcance a hacer.
const TOPE = 220;
export function crearVisor(el, op = {}){
  const cv = document.createElement('canvas'); cv.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y';
  let E;
  try{ E = new Estudio(cv, {ancho:300, alto:300, sombra:op.captura ? 2048 : 1536}); } catch(e){ return visorFoto(el); }
  const calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let vivo = true, visible = true, vestida = false, turno = 0, cuadro = 0, antes = 0, tanda = 6, entrada = 0, impulso = 0, agarre = null, suplente = null;
  cv.style.opacity = 0; if(!calmo) cv.style.transition = 'opacity .25s';
  if(el.querySelector('.gira')) cv.style.height = 'calc(100% - 26px)'; // abajo queda el lugar del cartelito
  el.appendChild(cv);
  function tam(){
    const w = cv.clientWidth || 300, h = cv.clientHeight || 300, k = Math.min(op.captura ? 2 : window.devicePixelRatio || 1, 2, Math.sqrt(1.5e6/(w*h)));
    const W = Math.round(w*k), H = Math.round(h*k); if(W!==E.w || H!==E.h) E.medida(W, H);
    andar();
  }
  function andar(){ if(vivo && vestida && visible && !op.captura) cuadro = cuadro || requestAnimationFrame(paso); }
  function mover(g, e = E.cabeceo){ E.giro = g; E.cabeceo = Math.max(-.35, Math.min(.35, e)); E.n = 0; }
  function paso(t){
    cuadro = 0; if(!vivo || !visible) return;
    const d = t-antes; antes = t;
    if(d < 24) tanda = Math.min(16, tanda+1); else if(d > 40 && d < 1000) tanda = Math.max(3, Math.floor(tanda*.7));
    if(entrada){ // se presenta de costado y gira hasta quedar de frente
      if(entrada < 0) entrada = t; const p = Math.min(1, (t-entrada)/1500);
      mover(-1.1*Math.pow(1-p, 3), 0); if(p===1) entrada = 0;
    } else if(Math.abs(impulso) > .0015 && !agarre){ mover(E.giro+impulso); impulso *= .92; }
    E.acumular(cv.style.opacity==='0' ? 16 : tanda); cv.style.opacity = 1;
    if(entrada || E.n < TOPE || Math.abs(impulso) > .0015) andar();
  }
  const presentar = () => { if(op.quieta || calmo) return; entrada = -1; impulso = 0; andar(); };
  const ro = new ResizeObserver(tam), io = new IntersectionObserver(es=>{ visible = es[0].isIntersecting; andar(); });
  if(!op.captura){ ro.observe(el); io.observe(el); }
  tam();
  cv.addEventListener('pointerdown', e=>{ if(e.button) return; entrada = 0; impulso = 0; agarre = {x:e.clientX, y:e.clientY, raton:e.pointerType==='mouse'}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e=>{
    if(!agarre) return; const dx = (e.clientX-agarre.x)/el.clientWidth*3.8, dy = agarre.raton ? (e.clientY-agarre.y)/el.clientHeight*1.6 : 0;
    agarre.x = e.clientX; agarre.y = e.clientY; impulso = impulso*.4-dx*.6; mover(E.giro-dx, E.cabeceo+dy); andar();
  });
  for(const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, ()=>{ agarre = null; if(calmo) impulso = 0; impulso = Math.max(-.12, Math.min(.12, impulso)); andar(); });
  cv.addEventListener('webglcontextlost', ()=>{ if(!vivo) return; cv.style.display = 'none'; suplente = visorFoto(el); if(actual) suplente.mostrar(actual); });
  let actual = null;
  return {
    async mostrar(f){
      actual = f; if(suplente) return suplente.mostrar(f);
      const yo = ++turno, [ESC, molde] = await Promise.all([cargarRecursos(f), cargarMolde(moldeDe(f))]);
      if(yo!==turno || !vivo) return;
      E.vestir(molde, estampar(f, ESC, op.res || (el.clientWidth > 340 ? 26 : 20))); vestida = true;
      mover(0, 0); presentar(); andar();
    },
    frente(){ entrada = 0; impulso = 0; mover(0, 0); andar(); },
    angulo(a){ entrada = 0; impulso = 0; mover(a, 0); andar(); },
    girar(on){ if(on) presentar(); else { entrada = 0; andar(); } },
    captura(muestras = 110, tipo = 'image/png', calidad){ while(E.n < muestras) E.acumular(Math.min(32, muestras-E.n)); return cv.toDataURL(tipo, calidad); },
    lienzo:cv, estudio:E,
    destruir(){ vivo = false; cancelAnimationFrame(cuadro); ro.disconnect(); io.disconnect(); E.desechar(); cv.remove(); if(suplente) suplente.destruir(); }
  };
}
// si el equipo no puede con el 3D: la foto del modelo, de frente (camisetas/3d/, la saca scripts/camisetas/taller.html)
export const fotoDe = id => 'camisetas/3d/'+id+'.webp';
function visorFoto(el){
  const im = document.createElement('img'); im.alt = ''; im.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block'; el.appendChild(im);
  return { async mostrar(f){ im.src = fotoDe(f.id); }, frente(){}, angulo(){}, girar(){}, captura(){ return im.src; }, destruir(){ im.remove(); } };
}

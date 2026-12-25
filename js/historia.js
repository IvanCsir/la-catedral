// historia.html: al bajar pasan los años y el Stadium se construye atrás de los textos (js/velodromo.js). Cada .toma del HTML
// tiene acá su cámara y lo que se ve. Tres fotos calzan justo sobre la reconstrucción. Sin WebGL quedan los textos y las fotos.
import { crearStadium, FOTOS_3D, LARGO } from './velodromo.js';
import { crearMoto } from './velodromo-moto.js';
import { CAMARAS, PROPORCION, cielo, conFoto, crearEscenas, tieneGente } from './escenas.js';
import { crearViejas } from './escenas-viejas.js';

const $ = id => document.getElementById(id), raiz = document.documentElement, calma = matchMedia('(prefers-reduced-motion:reduce)');

/* ---------- Las tomas: anio, cámara (p) hacia (m), y qué cambia (e) respecto de la anterior ---------- */
const NADIE = { gente: 0, borde: 0, fondo: 0, desfile: 0, salto: 0, ciclistas: 0, partido: 0, fila: 0, basquetGente: 0, basqueteros: 0, bocheros: 0, chicos: 0, baile: 0, musicos: 0, jazz: 0, esteGente: 0, penal: 0 };
const OBRA = { trazo: 1, trazoLuz: 1, piso: 1, pista: 1, pasto: 1, arcos: 1, tribuna: 1, techo: 1 };
const TOMAS = {
  inicio: { anio: 1925, p: [25, 6.6, 73], m: [-34, 5.2, 8], fov: 58, e: { ...OBRA, trazo: 0, gente: 1, ciclistas: 1, azul: 1, cielo: .8 } },
  belgrano: { anio: 1907, p: [46, 3, 66], m: [-60, 13, -10], fov: 52, e: { ...NADIE, trazo: 0, trazoLuz: 0, piso: 0, pista: 0, pasto: 0, arcos: 0, tribuna: 0, techo: 0, azul: 0, cielo: 0 } },
  azul: { anio: 1919, p: [28, 2.6, 34], m: [-60, 15, -26], fov: 52, e: { azul: 1, cielo: 1 } },
  ropa1: { anio: 1919, p: [16, 2.4, 18], m: [-60, 20, -34], fov: 54, e: {} },
  terreno: { anio: 1922, p: [38, 92, 128], m: [-4, 0, 2], fov: 46, e: { trazo: 1, trazoLuz: 1, cielo: .4 } },
  obra: { anio: 1924, p: [31, 8, -62], m: [-30, 3.2, 14], fov: 52, e: { pista: .62, piso: 1, tribuna: 1, techo: .55, obra: 1, obreros: 1, pasto: .25, trazoLuz: .25 } },
  aerea25: { anio: 1925, foto: 'aerea-1925', e: { ...OBRA, trazo: 0, trazoLuz: 0, obra: 0, obreros: 0, cielo: 0 } },
  desfile: { anio: 1925, p: [-27, 3.4, -27], m: [-46, 4.4, 8], fov: 54, e: { gente: 1, borde: 1, desfile: 1, cielo: .6 } },
  gaudino: { anio: 1925, p: [16, 1.9, 11], m: [40, 5, 13], fov: 60, e: { desfile: 0, salto: 1, rampa: 1, gente: 1, borde: 1 } },
  parque: { anio: 1926, p: [24, 2.9, 62], m: [-14, 4.6, 78], fov: 52, e: { salto: 0, rampa: 0, ciclistas: 1 } },
  basquet: { anio: 1932, p: [25, 11, 86], m: [-10, 1, 54], fov: 50, e: { ciclistas: 0, borde: .5, basquet: 1, basqueteros: 1, basquetGente: 1, gente: .3 } },
  aerea33: { anio: 1933, foto: 'aerea-1933', e: { ...NADIE, cerco: 1, cielo: 0 } },
  cabrito: { anio: 1935, p: [13, 2.6, 33], m: [4, 1.6, 16], fov: 46, e: { cabra: 1, cielo: .6 } },
  cali: { anio: 1937, p: [6, 14, 56], m: [-34, 17, -34], fov: 50, e: { cabra: 0, tarde: .8, cielo: 1 } },
  ropa2: { anio: 1937, p: [0, 17, 48], m: [-40, 25, -34], fov: 52, e: {} },
  torres: { anio: 1938, p: [-49, 2.6, 41], m: [-58.5, 5, 20], fov: 50, e: { tarde: .6, noche: .72, casa: 1, cielo: 1 } },
  bochas: { anio: 1940, p: [-15, 3.3, -101], m: [-1, 2.1, -90], fov: 50, e: { partido: 0, fondo: 0, bochas: 1, bocheros: 1, cielo: .4 } },
  clasico: { anio: 1939, foto: 'clasico-1939', e: { casa: 0, noche: 0, tarde: 0, gente: 1, borde: 1, fondo: 1, partido: 1, cielo: 0 } },
  lodi: { anio: 1943, p: [9, 1.7, -27], m: [-1, 2.9, -52], fov: 46, e: { ...NADIE, tarde: .5, cielo: 0 } },
  evita: { anio: 1949, p: [27, 13, 38], m: [-20, 3, -8], fov: 50, e: { tarde: 0, chicos: 1, gente: 1, borde: .4, cielo: .5 } },
  color: { anio: 1950, p: [25, 4.6, 30], m: [-34, 6.4, -8], fov: 50, e: { chicos: 0, partido: 1, borde: .8, color: 1, cielo: 1 } },
  jazz: { anio: 1958, p: [-45.5, 6.4, 19], m: [-25, 3.4, 0], fov: 52, e: { ...NADIE, noche: 1, jazz: 1, musicos: 1, baile: 1, gente: .5 } },
  ropa3: { anio: 1958, p: [-36, 9, 28], m: [-10, 17, -40], fov: 54, e: {} },
  luces: { anio: 1960, p: [33, 14, 60], m: [-14, 8, -10], fov: 52, e: { ...NADIE, noche: 1, torres: 1, este: 1, asientos: 1, gente: 1, esteGente: 1, borde: .6, partido: 1 } },
  botafogo: { anio: 1961, p: [-17, 2.1, 13], m: [-6, 3, -4], fov: 50, e: { noche: 0, partido: 0, fila: 1 } },
  lluvia: { anio: 1963, p: [14, 3.2, 34], m: [-40, 8, 0], fov: 50, e: { fila: 0, partido: 1, lluvia: 1, gente: .55, esteGente: .3, borde: .2 } },
  yashin: { anio: 1966, p: [-58.4, 8.7, 8], m: [0, .5, -5], fov: 56, e: { lluvia: 0, gente: 1, esteGente: 1, borde: .8 } },
  gol: { anio: 1967, p: [9.5, 2.3, -24], m: [-1.5, 4.2, -52], fov: 50, e: { penal: 1 } },
  ropa4: { anio: 1967, p: [4, 5, -10], m: [-8, 15, -60], fov: 54, e: { penal: 0 } },
  libre: { anio: 1967, p: [98, 58, 112], m: [-6, 0, 2], fov: 46, e: { borde: .5 } },
  // de acá en adelante, `hoy` es el nombre de una escena de js/escenas.js: algunas van sobre una toma del estadio (scripts/toma-historia.js) y las otras arman su lugar. y es la altura del año en el cielo; o, cuánto se ve
  debut: { anio: 1968, hoy: 'caravana', y: 24 },
  rojo: { anio: 1973, p: [-13, 2.3, -25], m: [-4.5, 3.6, -52], fov: 50, e: { partido: 0, borde: .8 } },
  dificil: { anio: 1977, p: [4.5, 2, 15.5], m: [-7, 1.9, 5], fov: 50, e: {} },
  maradona: { anio: 1979, p: [-14, 2.4, -26], m: [-5, 3.4, -52], fov: 50, e: {} },
  garin: { anio: 1979, hoy: 'paternal', y: 22 },
  river: { anio: 1982, hoy: 'monumental', y: 21 }, ropa5: { anio: 1982, hoy: 'monumental', o: .3 },
  interior: { anio: 1993, hoy: '1993' }, delbosco: { anio: 1999, hoy: '1999' }, reducido: { anio: 2000, hoy: '2000' }, vivaldo: { anio: 2007, hoy: '2007', y: 24 }, ropa6: { anio: 2007, hoy: '2007', o: .3 },
  norte: { anio: 2011, hoy: '2011' }, cien: { anio: 2013, hoy: '2013', y: 24 }, gringo: { anio: 2015, hoy: '2015' }, alargue: { anio: 2023, hoy: 'final', y: 20, noche: 1 }, siglo: { anio: 2025, hoy: '2025', y: 22 },
  copa: { anio: 2025, hoy: 'copa', y: 20, noche: 1 }, maracana: { anio: 2026, hoy: 'maracana', y: 16, noche: 1 }, cinco: { anio: 2026, hoy: 'clasico' }, ropa7: { anio: 2026, hoy: 'clasico', o: .5 }, hoy: { anio: 2026, hoy: 'hoy', o: 0 },
};
const tomas = [...document.querySelectorAll('.toma')].map(el => ({ el, tarjeta: el.querySelector('.tarjeta,.soga') || el, ...TOMAS[el.dataset.toma], nombre: el.dataset.toma, lado: el.dataset.lado }));
{ let e = { cielo: 0 }; for (const t of tomas) t.e = e = { ...e, ...t.e }; const todas = new Set(tomas.flatMap(t => Object.keys(t.e))); for (const t of tomas) for (const k of todas) t.e[k] ??= 0; }

/* ---------- Arranque ---------- */
const viaje = $('viaje'), caja = $('escenario'), chico = matchMedia('(max-width:599px), (max-width:899px) and (orientation:portrait)'), bajo = matchMedia('(max-height:480px) and (orientation:landscape)');   // las mismas condiciones que en css/historia.css
export let st = null;
try { st = crearStadium($('lienzo'), { liviano: matchMedia('(pointer:coarse)').matches || innerWidth < 900 }); raiz.classList.add('con-3d'); } catch (e) { console.warn('Sin 3D:', e.message); raiz.classList.add('sin-3d'); }

/* ---------- Las fotos en grande ---------- */
const lupa = $('lupa'), grande = $('lupaFoto'); let cuales = [], cual = 0;
const mostrar = i => { cual = (i + cuales.length) % cuales.length; const a = cuales[cual]; grande.src = a.href; grande.alt = a.dataset.alt || a.querySelector('img')?.alt || ''; $('lupaPie').textContent = a.dataset.pie || a.closest('figure')?.querySelector('figcaption')?.textContent || ''; };
export function ampliar(a) { cuales = [...document.querySelectorAll('.viaje [data-foto]')]; mostrar(Math.max(0, cuales.findIndex(x => x.href === a.href))); lupa.showModal(); raiz.style.overflow = 'hidden'; }
for (const a of document.querySelectorAll('.viaje [data-foto]')) a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); ampliar(a); };
$('lupaAntes').onclick = () => mostrar(cual - 1); $('lupaDespues').onclick = () => mostrar(cual + 1); $('lupaCerrar').onclick = () => lupa.close();
lupa.onclick = e => { if (!e.target.closest('button, img, figcaption')) lupa.close(); };
lupa.onkeydown = e => { if (e.key === 'ArrowLeft') mostrar(cual - 1); else if (e.key === 'ArrowRight') mostrar(cual + 1); };
lupa.onclose = () => { if (!modo) raiz.style.overflow = ''; };

/* ---------- La regla de los años ---------- */
const tira = document.querySelector('.regla>div'); let enRegla = -1;
const marcas = [...document.querySelectorAll('.regla a')], epocas = marcas.map(a => tomas.findIndex(t => t.el.id === a.hash.slice(1)));
function regla(p) { let q = 0; epocas.forEach((i, n) => { if (p >= i - .5) q = n; }); if (q !== enRegla) { enRegla = q; if (tira.scrollWidth > tira.clientWidth) tira.scrollTo({ left: marcas[q].offsetLeft - (tira.clientWidth - marcas[q].offsetWidth) / 2, behavior: calma.matches ? 'instant' : 'smooth' }); } marcas.forEach((a, n) => { const de = epocas[n], hasta = epocas[n + 1] ?? tomas.length - 1; a.style.setProperty('--k', Math.max(0, Math.min(1, (p - de + .5) / (hasta - de)))); if (n === q && p > epocas[0] - .5) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }

/* ---------- Por dónde va el recorrido ---------- */
let W = 1, H = 1, centros = [];
function medir() {
  W = caja.clientWidth; H = caja.clientHeight;
  centros = tomas.map(t => { const r = t.tarjeta.getBoundingClientRect(); const y = r.top + scrollY, a = y - 80 + H / 2, b = y + r.height - H / 2 + 72; return b > a ? [a, b] : [y + r.height / 2, y + r.height / 2]; });   // si el texto no entra entero, la escena espera mientras se lee
  st?.medir(W, H, Math.min(devicePixelRatio || 1, 1.75) * calidad); for (const t of tomas) t.pose = null; ultimoP = -1;
}
function donde() { const y = scrollY + H / 2; if (y <= centros[0][1]) return 0; for (let i = 1; i < centros.length; i++) { const [a, b] = centros[i], de = centros[i - 1][1]; if (y < a) return i - 1 + (y - de) / (a - de); if (y <= b) return i; } return centros.length - 1; }
const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;

// los enlaces a un año (#e1932) dejan el texto a la vista, no el comienzo de la sección
function ira(hash, como) { const i = tomas.findIndex(t => t.el.id && '#' + t.el.id === hash); if (i < 0 || !centros.length) return false; const [a] = centros[i], arriba = tomas[i].tarjeta.getBoundingClientRect().top + scrollY; scrollTo({ top: chico.matches ? arriba - H * .45 : a - H / 2, behavior: como }); tomas[i].el.tabIndex = -1; tomas[i].el.focus({ preventScroll: true }); return true; }
if (st) for (const a of document.querySelectorAll('.viaje a[href^="#e"]')) a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; if (ira(a.hash, calma.matches ? 'instant' : 'smooth')) { e.preventDefault(); history.replaceState(null, '', a.hash); } });

/* ---------- Cámaras ---------- */
let calidad = 1, ultimoP = -1, modo = '';
const hayCalce = f => { const F = FOTOS_3D[f], arriba = 64; if (chico.matches) { const w = Math.min(W, (H - 58 - 56) * F.w / F.h); return { x: (W - w) / 2, y: 58, w, h: w * F.h / F.w }; } const tarj = Math.min(27 * 16, W * .4) + 3 * Math.max(17, Math.min(48, W * .04)), orilla = Math.max(17, Math.min(48, W * .04)), w = Math.min(W - tarj - orilla, (H - arriba - 56 - 40) * F.w / F.h); return { w, h: w * F.h / F.w, y: arriba + (H - arriba - 56 - w * F.h / F.w) / 2, x: tarj + (W - tarj - orilla - w) / 2 }; };
function pose(t) {
  if (t.pose) return t.pose; if (t.hoy) { const i = tomas.indexOf(t); return t.pose = { ...pose(tomas.findLast((x, j) => x.p && j < i)), op: 0 }; } const T = st.THREE, m = new T.Matrix4(), V = T.Vector3;
  if (t.foto) { const F = FOTOS_3D[t.foto], [x, y, z, ya, inc, gi, foco] = F.q, r = hayCalce(t.foto); t.marco = r; return t.pose = { pos: new V(x, y, z), q: new T.Quaternion().setFromEuler(new T.Euler(inc, -ya, gi, 'YXZ')), f: foco * r.w / F.w, px: r.x + r.w / 2, py: r.y + r.h / 2, op: 0 }; }
  const pos = new V(...t.p), q = new T.Quaternion().setFromRotationMatrix(m.lookAt(pos, new V(...t.m), new V(0, 1, 0))), ropa = t.nombre.startsWith('ropa'), centro = t.nombre === 'inicio' || t.nombre === 'libre' || ropa;
  return t.pose = { pos, q, f: Math.min(H, W * 1.15) / 2 / Math.tan(t.fov * Math.PI / 360), px: chico.matches || centro ? W / 2 : W * (t.lado === 'der' ? .33 : .67), py: chico.matches && !centro ? H * .34 : ropa ? H * .62 : H * .5, op: t.nombre === 'libre' ? 0 : 1 };
}
const res = { pos: null, q: null }, est = {};
function entrePoses(i, k) {
  const a = pose(tomas[i]), b = pose(tomas[Math.min(i + 1, tomas.length - 1)]); res.pos ??= new st.THREE.Vector3(); res.q ??= new st.THREE.Quaternion();
  res.pos.lerpVectors(a.pos, b.pos, k); res.pos.y += Math.sin(k * Math.PI) * Math.min(26, a.pos.distanceTo(b.pos) * .13); res.q.slerpQuaternions(a.q, b.q, k); res.f = Math.exp(mix(Math.log(a.f), Math.log(b.f), k)); res.px = mix(a.px, b.px, k); res.py = mix(a.py, b.py, k); res.op = mix(a.op, b.op, k); return res;
}

/* ---------- De 1968 en adelante: el cielo, el año, el estadio y la gente, uno arriba del otro ---------- */
const hoy = $('hoy'), hoyAnio = $('hoyAnio'), capas = new Map(), viejas = st && crearViejas(st); let gente = null, sinGente = false, medidaGente = '';
for (const { hoy: n } of tomas) if (n && !capas.has(n)) capas.set(n, ['hoyCielos', 'hoyEstadios'].map((id, i) => { const im = document.createElement(conFoto(n) ? 'img' : 'i'); if (conFoto(n)) im.alt = ''; else if (!i) im.style.background = `linear-gradient(${cielo(n)[0]},${cielo(n)[1]} 62%)`; $(id).append(im); return im; }));
const equis = t => chico.matches || t.nombre.startsWith('ropa') || t.nombre === 'libre' || t.nombre === 'inicio' ? 50 : t.lado === 'der' ? 33 : 67;
// qué parte de la toma entra en la pantalla: tapa todo, y lo que importa (foco) queda en el lado sin texto. La foto y la gente usan la misma cuenta
function corte(t) { const w = W * 1.04, h = H * 1.04, alto = Math.max(h, w / PROPORCION), ancho = alto * PROPORCION, x = w * equis(t) / 100 - ancho * (CAMARAS[t.hoy].foco ?? .5), libre = !conFoto(t.hoy); return [libre ? x : Math.min(0, Math.max(w - ancho, x)), (h - alto) / 2, ancho, alto]; }
function verHoy(i, k, an, dt) {
  const a = tomas[i], b = tomas[i + 1], op = mix(+!!a.hoy, +!!b.hoy, k);
  for (let n = Math.max(0, i - 1); n < Math.min(tomas.length, i + 4); n++) { const h = tomas[n].hoy, c = h && conFoto(h) && capas.get(h); if (c && !c[0].src) { c[0].src = `vistas/historia-${h}-cielo.webp`; c[1].src = `vistas/historia-${h}.webp`; } }   // se bajan un rato antes de que hagan falta
  hoy.style.opacity = op; hoy.style.visibility = op ? 'visible' : 'hidden';
  // las escenas se arman de a una y antes de llegar, para que no se trabe al bajar
  const lista = n => { if (sinGente || !tieneGente(n)) return; try { if (!gente) { gente = crearEscenas($('gente'), { liviano: matchMedia('(pointer:coarse)').matches || innerWidth < 900 }); medidaGente = ''; } gente.armar(n); } catch (e) { console.warn('Sin escenas:', e.message); sinGente = true; } };
  for (const t of [a, b, tomas[i + 2]]) if (t?.hoy) lista(t.hoy);
  if (!op) return;
  for (const [h, [c, e]] of capas) { const sale = a.hoy === h, entra = b.hoy === h, junto = sale && entra; c.style.opacity = junto || sale ? 1 : entra ? (a.hoy ? k : 1) : 0; e.style.opacity = junto ? 1 : entra ? (a.hoy ? suave(.1, .7, k) : 1) : sale ? 1 - suave(.4, 1, k) : 0; if ((sale || entra) && conFoto(h)) { const [x, y, w, t] = corte(entra && k >= .5 || !sale ? b : a); for (const s of [c.style, e.style]) Object.assign(s, { left: x + 'px', top: y + 'px', width: w + 'px', height: t + 'px' }); } }
  hoyAnio.textContent = an; hoyAnio.style.opacity = mix(a.o ?? 1, b.o ?? 1, k); const s = hoy.style; s.setProperty('--x', mix(equis(a), equis(b), k) + '%'); s.setProperty('--y', mix(a.y ?? 28, b.y ?? 28, k) + '%'); s.setProperty('--n', mix(a.noche || 0, b.noche || 0, k) * 100 + '%');
  if (!calma.matches) { s.setProperty('--mx', -mx * 1.6 + '%'); s.setProperty('--my', -my + '%'); }
  // la gente: una escena por vez, que se va antes de que entre la otra. Entre dos tomas de la misma escena sigue sin cortes
  const t = k < .5 ? a : b, junto = a.hoy === b.hoy, ver = junto ? 1 : k < .5 ? (b.hoy ? 1 - suave(.12, .48, k) : 1) : (a.hoy ? suave(.52, .88, k) : 1), l = $('gente'); l.style.opacity = t.hoy && gente && tieneGente(t.hoy) ? ver : 0;
  if (gente && t.hoy && tieneGente(t.hoy) && ver > .01) { const r = Math.min(devicePixelRatio || 1, 1.75) * calidad, m = [W, H, r].join(); if (m !== medidaGente) { medidaGente = m; gente.medir(Math.round(W * 1.04), Math.round(H * 1.04), r); } gente.cuadro(t.hoy, calma.matches ? -1 : dt, corte(t)); }
}

/* ---------- La foto encima de la reconstrucción ---------- */
const ventana = $('ventana'), vImg = $('ventanaFoto'), vBarra = $('ventanaBarra'); let vCual = null, vTocada = false, vX = 1;
vBarra.oninput = () => { vTocada = true; vX = vBarra.value / 100; correr(); };
const correr = () => { ventana.style.setProperty('--x', vX); vBarra.setAttribute('aria-valuetext', `${Math.round(vX * 100)}% de la foto`); };
function calzar(i, k, dt) {
  const j = k < .5 ? i : Math.min(i + 1, tomas.length - 1), t = tomas[j], cerca = 1 - 2 * Math.min(k, 1 - k), op = t.foto && !modo ? suave(.86, 1, cerca) : 0;
  ventana.style.opacity = op; ventana.classList.toggle('viva', op > .5); vBarra.disabled = op < .5; if (!op) { if (vCual && !t.foto) vCual = null; return; }
  if (vCual !== t) { vCual = t; vTocada = false; vX = 1; vBarra.value = 100; correr(); const f = t.el.querySelector('.calza img'); vImg.src = f.getAttribute('src'); const m = pose(t) && t.marco; Object.assign(ventana.style, { left: m.x + 'px', top: m.y + 'px', width: m.w + 'px', height: m.h + 'px' }); ventana.style.setProperty('--alto', m.h + 'px'); t.t0 = 0; }
  if (op > .98 && !vTocada && vX > .5) { t.t0 += dt; if (t.t0 > .7) { vX = calma.matches ? .5 : Math.max(.5, vX - dt * .42); vBarra.value = vX * 100; correr(); } }   // se corre sola hasta la mitad, para que se entienda
}

/* ---------- Lo que se toca en cada época ---------- */
let grita = 0, tinte = 1, tintaTocada = false;
let luzVista = false, prender = () => {}, mirando = 0;
const mirar = (el, seg) => { if (!chico.matches) return; const t = el.closest('.toma'); clearTimeout(mirando); for (const x of document.querySelectorAll('.mirando')) x.classList.remove('mirando'); t.classList.add('mirando'); mirando = setTimeout(() => t.classList.remove('mirando'), seg * 1000); };
const festejar = () => { grita = 1; st.papel.tirar(); };
if (st) {
  const luz = $('luces'); prender = si => { st.luces.meta = si ? 1 : 0; luz.setAttribute('aria-pressed', si); luz.textContent = si ? 'Apagar las luces' : 'Prender las luces'; };
  luz.onclick = () => { mirar(luz, 2.6); prender(!st.luces.meta); }; for (const id of ['papelitos', 'festejo']) $(id).onclick = e => { mirar(e.currentTarget, 5); festejar(); };
  for (const b of document.querySelectorAll('[data-otra]')) b.onclick = () => { mirar(b, +b.dataset.otra); gente?.reiniciar(TOMAS[b.closest('.toma').dataset.toma].hoy); };
  $('patear').onclick = () => { mirar($('patear'), 5.5); if (!st.pateando) st.patear(festejar); };
  const tinta = $('tinta'); tinta.oninput = () => { tintaTocada = true; tinte = tinta.value / 100; };
  // el cabrito va adonde se toca la cancha (los textos dejan pasar el toque)
  let baja = null; caja.addEventListener('pointerdown', e => { baja = [e.clientX, e.clientY]; });
  caja.addEventListener('pointerup', e => { if (!baja || modo || Math.hypot(e.clientX - baja[0], e.clientY - baja[1]) > 9 || (st.est.cabra || 0) < .5) return; const r = caja.getBoundingClientRect(); st.llevarCabra(e.clientX - r.left, e.clientY - r.top); });
  $('cabraAca').onclick = () => { mirar($('cabraAca'), 5); const c = chico.matches; st.llevarCabra(W * (c ? .12 + Math.random() * .76 : .5 + Math.random() * .42), H * (c ? .38 + Math.random() * .16 : .6 + Math.random() * .22)); };   // siempre a un lugar que se ve
}

/* ---------- Correr en moto y mirar por tu cuenta ---------- */
const aviso = $('aviso'); let avisoT = 0; const avisar = t => { aviso.textContent = t; aviso.classList.add('se-ve'); clearTimeout(avisoT); avisoT = setTimeout(() => aviso.classList.remove('se-ve'), 2600); };
let moto = null, orbita = null, volver = null;
const DIA = { ...NADIE, trazo: 0, trazoLuz: 0, obra: 0, obreros: 0, cabra: 0, casa: 0, lluvia: 0, noche: 0, tarde: 0, color: 0, ...Object.fromEntries(Object.entries(OBRA).filter(([k]) => !k.startsWith('trazo'))) };
const E_MOTO = { ...DIA, gente: 1, borde: 1, rampa: 1, cerco: 0, basquet: 0, bochas: 0, torres: 0, este: 0, asientos: 0, color: 0, azul: 1, cielo: .8 };
const ANIOS = {
  1925: [{ gente: .6, ciclistas: 1, azul: 1, cielo: .7 }, 'La pista medía unos 450 metros y en las curvas llegaba a los 34 grados. A un costado, la tribuna oficial.'],
  1932: [{ gente: .4, cerco: 1, basquet: 1, basqueteros: 1, basquetGente: 1, azul: 1, cielo: .7 }, 'En noviembre se estrena la cancha de básquet, al sur, donde hoy está la popular.'],
  1940: [{ gente: .8, borde: .5, partido: 1, cerco: 1, basquet: 1, bochas: 1, bocheros: 1, azul: 1, cielo: .7 }, 'Detrás de la curva norte aparece una cancha de bochas. La familia Torres vive en el estadio desde 1938.'],
  1962: [{ gente: 1, esteGente: 1, partido: 1, cerco: 1, basquet: 1, bochas: 1, torres: 1, este: 1, asientos: 1, color: 1, azul: 1, cielo: 1 }, 'La cancha ya tiene luces. La tribuna oficial suma 1.600 asientos y la del este, diez escalones.'],
};
let eModo = null;
// las chinches: dónde se sacó o qué muestra cada foto, y en qué años aparece
const CHINCHES = [['desfile-1925', [-41, 3, -6], 1925], ['gaudino-1925', [41, 5, 12], 1925], ['velodromo-1926', [6, 6, 81], 1925], ['basquet-1932', [0, 5, 63], 1932], ['ciclistas-1939', [-43, 3, 16], 1940], ['clasico-1939', [0, 5, -52], 1940], ['bochas-1940', [0, 3, -92], 1940], ['torres', [-44, 3, -9], 1962], ['pozzo-1962', [-56, 9, 6], 1962], ['botafogo-1961', [-7, 3, 0], 1962]];
let chinches = [];
function elegirAnio(a) { eModo = { ...DIA, ...Object.fromEntries(['cerco', 'basquet', 'bochas', 'torres', 'este', 'asientos', 'rampa'].map(k => [k, 0])), ...ANIOS[a][0] }; $('libreNota').textContent = ANIOS[a][1]; for (const b of document.querySelectorAll('#libreAnios button')) b.setAttribute('aria-pressed', b.dataset.anio === String(a)); for (const c of chinches) c.b.hidden = c.anio !== +a; }
async function entrar(cual) {
  if (!st || modo) return; volver = document.activeElement; const tapa = caja.getBoundingClientRect(); if (Math.abs(tapa.top) > 1) scrollTo({ top: Math.max(viaje.offsetTop, Math.min(scrollY, viaje.offsetTop + viaje.offsetHeight - H)), behavior: 'instant' });
  modo = cual; calzar(0, 0, 0); raiz.style.overflow = 'hidden'; raiz.classList.add('en-modo'); $('panelMoto').hidden = cual !== 'moto'; $('panelLibre').hidden = cual !== 'libre'; $('salir').hidden = false; for (const e of document.querySelectorAll('.barra,.toma,.regla,.salto,.relato,.pie')) e.inert = true;
  if (cual === 'moto') { moto ??= crearMoto(st, { panel: $('panelMoto'), alAvisar: avisar }); eModo = E_MOTO; moto.empezar(); caja.focus({ preventScroll: true }); avisar(matchMedia('(pointer:coarse)').matches ? 'Mantené apretado Acelerar y no te vayas al borde' : 'Flecha arriba para acelerar, izquierda y derecha para no irte al borde'); }
  else {
    st.anio('', 0); elegirAnio(1925);
    if (!chinches.length) { chinches = CHINCHES.map(([f, p, anio]) => { const a = document.querySelector(`.viaje [data-foto][href="historia/${f}.webp"]`), b = document.createElement('button'), pie = a.dataset.pie || a.closest('figure').querySelector('figcaption').textContent; b.type = 'button'; b.className = 'chinche'; b.setAttribute('aria-label', 'Ver la foto: ' + pie); b.innerHTML = `<img src="historia/${f}.webp" alt="">`; b.onclick = () => ampliar(a); $('chinches').append(b); return { b, p, anio }; }); elegirAnio(1925); }
    $('chinches').hidden = false; const { OrbitControls } = await import('three/addons/controls/OrbitControls.js'); if (modo !== 'libre') return;
    st.camara.position.set(98, 62, 112); orbita = new OrbitControls(st.camara, caja); Object.assign(orbita, { enableDamping: !calma.matches, enablePan: false, minDistance: 26, maxDistance: 260, maxPolarAngle: 1.5, autoRotate: !calma.matches, autoRotateSpeed: .5 }); orbita.target.set(-6, 1, 2); orbita.addEventListener('start', () => { orbita.autoRotate = false; }); document.querySelector('#libreAnios button').focus({ preventScroll: true });
  }
}
function salir() {
  if (!modo) return; if (modo === 'moto') moto.salir(); orbita?.dispose(); orbita = null; modo = ''; raiz.style.overflow = ''; raiz.classList.remove('en-modo'); caja.style.touchAction = ''; for (const id of ['panelMoto', 'panelLibre', 'salir', 'chinches']) $(id).hidden = true; for (const e of document.querySelectorAll('[inert]')) e.inert = false; ultimoP = -1; volver?.focus?.({ preventScroll: true });
}
if (st) {
  for (const b of document.querySelectorAll('[data-entrar]')) b.onclick = () => entrar(b.dataset.entrar); $('salir').onclick = salir; for (const b of document.querySelectorAll('#libreAnios button')) b.onclick = () => elegirAnio(b.dataset.anio);
  const T = { ArrowUp: 'gas', w: 'gas', W: 'gas', ' ': 'gas', ArrowDown: 'freno', s: 'freno', S: 'freno', ArrowRight: 'afuera', d: 'afuera', D: 'afuera', ArrowLeft: 'adentro', a: 'adentro', A: 'adentro' };
  addEventListener('keydown', e => { if (!modo || lupa.open) return; if (e.key === 'Escape') { e.preventDefault(); return salir(); } if (modo === 'moto' && T[e.key] && !(e.key === ' ' && e.target.closest('button'))) { e.preventDefault(); moto.teclas[T[e.key]] = true; } });
  addEventListener('keyup', e => { if (modo === 'moto' && T[e.key]) moto.teclas[T[e.key]] = false; }); addEventListener('blur', () => { if (moto) for (const k in moto.teclas) moto.teclas[k] = false; });
  for (const b of document.querySelectorAll('[data-tecla]')) { const k = b.dataset.tecla; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); moto.teclas[k] = true; }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { moto.teclas[k] = false; }; b.oncontextmenu = e => e.preventDefault(); }
}

/* ---------- El himno, de fondo ---------- */
let himno = null, conHimno = false;
async function ponerHimno(si) {
  conHimno = si; for (const b of document.querySelectorAll('[data-himno]')) { b.setAttribute('aria-pressed', si); b.setAttribute('aria-label', si ? 'Apagar el himno' : 'Escuchar el himno'); }
  const { crearHimno } = await import('./himno.js'); himno ??= crearHimno(() => { ponerHimno(false); avisar('No se pudo cargar el himno. Probá de nuevo en un rato'); }); himno.prender(conHimno);
}
if (st) for (const b of document.querySelectorAll('[data-himno]')) b.onclick = () => ponerHimno(!conHimno);

/* ---------- Cuadro a cuadro ---------- */
let ahora = 0, p = 0, visible = true, soloHoy = false, lento = 0, cuadros = 0, ratonX = 0, ratonY = 0, mx = 0, my = 0;
if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { ratonX = e.clientX / innerWidth - .5; ratonY = e.clientY / innerHeight - .5; }, { passive: true });
function cuadro(t) {
  requestAnimationFrame(cuadro); const dt = Math.min(.1, (t - ahora) / 1000 || 0); ahora = t; if (!visible && !modo || document.hidden || lupa.open) return;
  // si la máquina no llega, baja la definición
  if (dt >= .1) lento = cuadros = 0; else if (dt > 0) { lento += dt; if (++cuadros === 50) { if (lento / 50 > .03 && calidad > .5) { calidad = Math.max(.5, calidad * .78); const q = p; medir(); p = q; } lento = cuadros = 0; } }
  grita *= Math.exp(-dt * .28); if (grita < .02) grita = 0;
  soloHoy = false;
  if (modo === 'moto') { st.estado(eModo); st.anio('', 0); st.encuadrar(moto.cuadro(dt, W, H)); }
  else if (modo === 'libre') { st.estado(eModo); if (orbita) { orbita.update(dt); const c = st.camara, f = Math.min(H, W * 1.15) / 2 / Math.tan(23 * Math.PI / 180); c.fov = 2 * Math.atan(H / 2 / f) * 180 / Math.PI; c.aspect = W / H; c.setViewOffset(W, H, bajo.matches ? -W * .15 : 0, chico.matches && !bajo.matches ? H * .1 : 0, W, H); c.updateMatrixWorld(); for (const h of chinches) if (!h.b.hidden) { const q = st.proyectar(...h.p); h.b.style.transform = q ? `translate(${q[0]}px,${q[1]}px)` : 'translate(-999px)'; } } }
  else {
    const q = donde(); p = calma.matches || Math.abs(q - p) > 6 ? q : p + (q - p) * (1 - Math.exp(-dt * 7)); if (Math.abs(q - p) < .0004) p = q;
    const i = Math.min(tomas.length - 2, Math.floor(p)), f = p - i, k = calma.matches ? (f < .5 ? 0 : 1) : suave(.2, .8, f), a = tomas[i], b = tomas[i + 1], an = Math.round(mix(a.anio, b.anio, k)); soloHoy = !!(a.hoy && b.hoy);
    for (const n in a.e) est[n] = mix(a.e[n], b.e[n], k);
    // la foto coloreada de 1950: la barra pinta la foto y el estadio a la vez
    if (b.nombre === 'color' || a.nombre === 'color') { const aca = a.nombre === 'color' ? 1 - k : k; if (aca > .98) { if (!tintaTocada && tinte < 1) { tinte = calma.matches ? 1 : Math.min(1, tinte + dt * .4); } if (!tintaTocada) $('tinta').value = tinte * 100; } else if (b.nombre === 'color' && aca < .5) { tinte = 0; tintaTocada = false; } else if (a.nombre === 'color') tinte = Math.max(tinte, 1 - aca); est.color = b.nombre === 'color' ? tinte * aca : Math.max(tinte, k); document.querySelector('.pintar').style.setProperty('--c', est.color); }
    st.estado(est); if (a.nombre !== 'luces' && b.nombre !== 'luces') { st.luces.meta = 1; luzVista = false; } else if (b.nombre === 'luces' && k < .5 || !luzVista) { luzVista = b.nombre !== 'luces' || k >= .5; prender(false); }
    if (est.cabra > .5) st.pastoSucio = true; else if (st.pastoSucio && est.cabra < .02) { st.pastoNuevo(); st.pastoSucio = false; }
    const c = entrePoses(i, k), quieta = a.foto && k < .02 || b.foto && k > .98; mx += ((quieta ? 0 : ratonX) - mx) * Math.min(1, dt * 3); my += ((quieta ? 0 : ratonY) - my) * Math.min(1, dt * 3); if (!calma.matches) { c.q.multiply(new st.THREE.Quaternion().setFromEuler(new st.THREE.Euler(-my * .035, -mx * .06, 0, 'YXZ'))); }
    st.encuadrar(c); st.anio(String(an), c.op * .96, c.f, c.px); calzar(i, k, dt); { const v = (k < .5 ? a : b).nombre; viejas.cuadro(viejas.tiene(v) ? v : '', calma.matches ? -1 : dt); } verHoy(i, k, an, dt); regla(p);
    for (const [n, x] of tomas.entries()) x.el.classList.toggle('activa', Math.abs(n - p) < .6);
  }
  if (soloHoy) return;   // el velódromo quedó tapado: no hace falta dibujarlo
  st.fiesta(calma.matches ? 0 : Math.min(1, grita * 1.4 + (est.chicos > .5 || est.baile > .5 ? .12 : 0)));
  st.cuadro(calma.matches && modo !== 'moto' && !grita && !st.pateando && !(est.cabra > .5) ? 0 : dt);
}
if (st) {
  const arrancar = () => { medir(); if (location.hash) { ira(location.hash, 'instant'); if (document.readyState !== 'complete') addEventListener('load', () => setTimeout(() => ira(location.hash, 'instant')), { once: true }); } p = donde(); requestAnimationFrame(cuadro); raiz.classList.add('lista'); };
  new ResizeObserver(medir).observe(caja); new ResizeObserver(() => { if (centros.length) medir(); }).observe(viaje); new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(caja);
  document.fonts.load('900 100px Saira', '1925').catch(() => {}).finally(arrancar);
}

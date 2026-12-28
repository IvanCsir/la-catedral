// El álbum de figuritas de la Lepra: el puesto, con los sobres y los cambios, y el libro, que se lee a pantalla completa.
// Mirarlo puede cualquiera; para juntar hay que entrar con la cuenta de los juegos, de Google o de X (js/cuenta.js).
// Lo que tiene cada uno está en el servidor, que sortea los sobres y hace los cambios: ver supabase/album.sql.
// Las figuritas de cada año salen de datos/album.json (scripts/generar-album.mjs).
import { $, bajar, claveDia, cuantos, esc, guardado, SILUETA, suave, utc } from './album/base.js';
import { CANJE, EN_SOBRE, EPOCAS, epocaDe, repetidas, TOPE, VACIO } from './album/motor.js';
import { alQuedar } from './album/atras.js';
import { repartirHojas } from './album/hojas.js';
import { montarCambios } from './album/cambios.js';
import { alCambiar, conCuenta, llamar, pedirCuenta, pieDeCuenta } from './album/cuenta.js';
import { avisoDe, invitacion, montarGanar, olvidarInvitacion } from './album/ganar.js';

const QUIETO = suave === 'auto';
const fecha = f => new Date(utc(f)).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const rotuloEpoca = ([d, h]) => `${d} a ${Math.min(h, ultimo)}`;
let D, E = VACIO, dentro = false, actual = -1, ultimo;
const paginas = {}, figus = {};
const libroEntero = () => [...D.especiales, ...D.paginas]; // las especiales van adelante
const vistas = []; // lo que se ve de una vez: { p, h, hash, hojas }, con dos hojas, o una en las pantallas paradas. Cada hoja: { anio, figus, C, F }
const pantalla = f => { if (QUIETO || !document.startViewTransition) return f(); const t = document.startViewTransition(f); t.ready.catch(() => {}); t.finished.catch(() => {}); };

// Los pedidos van de a uno y en orden: si no, una respuesta vieja podría pisar a una nueva
let cola = Promise.resolve();
const pedir = (funcion, datos) => cola = cola.catch(() => {}).then(() => llamar(funcion, datos));
const poner = x => { E = { ...x, nuevas: x.nuevas.filter(k => figus[k]), pedidos: x.pedidos.filter(p => figus[p.ofrece]), cambios: x.cambios.filter(c => figus[c.di] && figus[c.recibi]) }; }; // una figurita puede haber salido del álbum
const tiene = p => p.figus.filter(f => E.tengo[f.id]).length;

// ---- La figurita ----
// j: jugador; e: foto del equipo; p: un momento del año; r: la camiseta titular; x: una especial, con dibujo propio
const PUESTO = { POR: 'Arquero', DFC: 'Defensor', LD: 'Lateral derecho', LI: 'Lateral izquierdo', VOL: 'Volante', MC: 'Mediocampista', MEI: 'Enganche', ED: 'Extremo derecho', EI: 'Extremo izquierdo', DC: 'Delantero' };
const jugadorDe = f => D.jugadores[f.k.slice(1)];
const deTipo = (f, t) => f.k[0] === t;
const deCual = f => deTipo(f, 'x') ? 'una de las especiales' : `de ${f.a}`;
const nombreDe = f => deTipo(f, 'j') ? jugadorDe(f)[0] : deTipo(f, 'r') ? 'La camiseta titular' : f.t;
const titulo = nombreDe;
const fechaCorta = f => new Date(utc(f)).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const detalle = f => deTipo(f, 'x') ? f.s : deTipo(f, 'j') ? (f.pj != null ? `${f.pj} PJ${f.g ? `, ${cuantos(f.g, 'gol', 'goles')}` : ''}` : f.g ? cuantos(f.g, 'gol', 'goles') : PUESTO[jugadorDe(f)[1]] ?? `Plantel ${f.a}`)
  : deTipo(f, 'p') ? (f.f ? `${fechaCorta(f.f)} de ${f.f.slice(0, 4)}` : `Temporada ${f.a}`) : deTipo(f, 'e') ? (f.gano ? paginas[f.a].copas[0] ?? `Temporada ${f.a}` : `Temporada ${f.a}`) : `Temporada ${f.t}`;
const clase = f => `figu ${{ j: 'de-jugador', p: 'de-partido', e: 'de-equipo', r: 'de-ropa', x: 'especial-f' }[f.k[0]]}${f.gano ? ' dorada' : ''}`;
const ruta = f => deTipo(f, 'j') ? jugadorDe(f)[2] : deTipo(f, 'r') ? `camisetas/3d/${f.k.slice(1)}.webp` : f.foto;
const imagen = f => `<span class="cara">${deTipo(f, 'j') ? SILUETA : ''}<img src="${esc(ruta(f))}" alt="" loading="lazy"${deTipo(f, 'j') ? ' onerror="this.remove()"' : deTipo(f, 'p') && f.h > f.w ? ' style="object-position:50% 0"' : ''}></span>`;
const cuerpo = f => `${imagen(f)}<span class="pie"><b>${esc(titulo(f))}</b><small>${esc(detalle(f))}</small></span>`;

// ---- Las hojas ----
// Todas miden lo mismo y van llenas: 4 columnas por 3 filas, o 3 por 4 cuando la pantalla está parada y se ve una sola hoja.
// Para que no queden huecos algunas figuritas van más grandes: en cada hoja, primero las que más jugaron.
const parada = matchMedia('(max-aspect-ratio:1/1)');
const tamano = () => parada.matches ? [3, 4] : [4, 3];
const NITIDA = 200; // el alto desde el que una foto aguanta un lugar grande
const alto = f => deTipo(f, 'j') ? jugadorDe(f)[4] : 1000;
// Los lugares grandes son para las fotos nítidas, y entre ellas para los que más jugaron
function sacarGrande(v) {
  let i = v.findIndex(f => !f.blanco && alto(f) >= NITIDA);
  if (i < 0) i = v.reduce((m, f, k) => !f.blanco && (m < 0 || alto(f) > alto(v[m])) ? k : m, -1);
  return v.splice(Math.max(i, 0), 1)[0];
}
function ubicar(cajas, porTipo, filas, columnas, espejo, grandes) {
  const area = c => c[3] * c[4], hoja = [];
  // Las grandes arriba, y de un lado o del otro según la hoja
  const lugares = cajas.map(([t, x, y, w, h]) => [t, espejo ? columnas - x - w : x, filas - y - h, w, h]).sort((a, b) => area(b) - area(a) || a[2] - b[2] || a[1] - b[1]);
  for (const [t, x, y, w, h] of lugares) { const f = t === 'v' && w > 1 && h > 1 ? grandes.shift() : porTipo[t].shift(); f.caja = [x, y, w, h]; hoja.push(f); }
  return hoja.sort((a, b) => a.caja[1] - b.caja[1] || a.caja[0] - b.caja[0]);
}
// La primera hoja es la del año, con la foto del equipo
function repartir(p) {
  const [C, F] = tamano(), juntas = parada.matches ? 1 : 2;
  p.vistas = [];
  let hojas;
  if (p.especial) { // más grandes que las comunes: seis bajo el título y nueve enfrente
    for (const f of p.figus) f.caja = null;
    hojas = [{ anio: true, figus: p.figus.slice(0, 6), ...(juntas > 1 ? { C: 3, F: 2 } : { C: 2, F: 3 }) }, { figus: p.figus.slice(6), C: 3, F: 3 }];
  } else {
    // La grande de la hoja del año es la foto del equipo; si ese año no hay, un momento, la camiseta o el jugador que más jugó
    const de = t => p.figus.filter(f => f.k[0] === t), equipo = de('e')[0] ?? de('p')[0] ?? de('r')[0] ?? sacarGrande([...de('j')]);
    const resto = t => de(t).filter(f => f !== equipo), v = resto('j');
    v.splice(5, 0, ...resto('r'));
    const porTipo = { a: [...resto('e'), ...resto('p')], v };
    p.equipo = equipo;
    equipo.caja = null;
    // Con pocas figuritas no siempre se llena la hoja: los lugares que sobran quedan en blanco, al final
    let cajas = [], blancos = 0;
    if (porTipo.a.length + v.length) while (!(cajas = repartirHojas(C, F, porTipo.a.length, v.length + blancos, juntas)) && blancos < C * F) blancos++;
    v.push(...Array.from({ length: blancos }, () => ({ blanco: true, k: 'b' })));
    const grandes = (cajas ?? []).map(c => c.filter(([t, , , w, h]) => t === 'v' && w > 1 && h > 1).map(() => sacarGrande(v)));
    hojas = [{ anio: true, figus: [equipo] }, ...(cajas ?? []).map((c, i) => ({ figus: ubicar(c, porTipo, F, C, i % 2 === 1, grandes[i]), C, F }))];
    if (juntas === 2 && hojas.length % 2) hojas.push({ vacia: true, figus: [], C, F });
  }
  hojas.flatMap(x => x.figus).filter(f => !f.blanco).forEach((f, i) => { f.n = i + 1; });
  for (let i = 0; i < hojas.length; i += juntas) {
    const h = i / juntas + 1, estas = hojas.slice(i, i + juntas);
    p.vistas.push(vistas.length);
    for (const f of estas.flatMap(x => x.figus)) f.v = vistas.length;
    vistas.push({ p, h, hojas: estas, hash: h > 1 ? `#${p.a}-${h}` : `#${p.a}` });
  }
}
const nombreHoja = p => p.corto ?? p.a;
const nuevasEn = v => E.nuevas.filter(k => figus[k]?.v === v);
function lugar(f) {
  if (f.blanco) return '<span class="blanco"></span>';
  const c = E.tengo[f.id];
  return c
    ? `<button type="button" class="${clase(f)}${E.nuevas.includes(f.id) ? ' pega' : ''}" data-id="${f.id}" style="--gira:${f.k[0] === 'e' ? 0 : ((f.n * 7) % 5 - 2) * (f.k[0] === 'x' ? 0 : .45)}deg;--orden:${nuevasEn(f.v).indexOf(f.id)}">${cuerpo(f)}${c > 1 ? `<span class="veces" aria-label="Tenés ${c}">×${c}</span>` : ''}</button>`
    : `<button type="button" class="hueco${f.oro ? ' oro' : ''}" data-id="${f.id}" aria-label="Te falta la ${f.n}: ${esc(titulo(f))}"><b>${f.n}</b><span>${esc(titulo(f))}</span>${f.k[0] === 'e' ? `<small>${esc(detalle(f))}</small>` : ''}</button>`;
}
const lugares = ({ figus: l, C, F }) => `<ul class="lugares" style="--c:${C};--f:${F}">${l.map(f => { const [x, y, w, h] = f.caja ?? []; return `<li${f.caja ? ` class="${h > 1 && w > 1 ? 'gran' : w > 1 && 'jr'.includes(f.k[0]) ? 'acostada' : ''}" style="grid-area:${y + 1}/${x + 1}/span ${h}/span ${w}"` : ''}>${lugar(f)}</li>`; }).join('')}</ul>`;
function deAnio({ p, hojas }) {
  if (p.especial) return `<header><h2>${esc(p.lema)}</h2></header><p class="texto">${esc(p.texto)}</p>${lugares(hojas[0])}`;
  const [g, e, l] = p.n ?? [], gol = p.gol;
  return `<header><h2>${p.a}</h2><p class="lema">${esc(p.lema)}</p></header>
    ${p.copas.length ? `<ul class="copas" aria-label="Títulos">${p.copas.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    <div class="grande${'jr'.includes(p.equipo.k[0]) ? ' acostada' : ''}">${lugar(p.equipo)}</div>
    <p class="texto">${esc(p.texto)}</p>
    <dl class="numeros">${p.n ? `<div><dt>Ganó</dt><dd>${g}</dd></div><div><dt>Empató</dt><dd>${e}</dd></div><div><dt>Perdió</dt><dd>${l}</dd></div>` : ''}${gol ? `<div class="gol"><dt>Goleador</dt><dd>${esc(gol[0])}, ${gol[1]}</dd></div>` : ''}</dl>`;
}
// El número grande cruza las dos páginas: cada una dibuja su mitad
const hojasDe = vista => vista.hojas.map((x, i) => `<section class="hoja ${i ? 'der' : 'izq'}${x.anio ? ' de-anio' : ''}${vista.p.copas.length ? ' campeon' : ''}${vista.p.especial ? ' especial' : ''}"${vista.p.especial ? '' : ` data-epoca="${epocaDe(vista.p.a)}"`}>${vista.p.especial ? '' : `<i class="cifra" aria-hidden="true">${String(vista.p.a).slice(-2)}</i>`}${x.anio ? deAnio(vista) : x.vacia ? '' : lugares(x)}</section>`).join('');

// Dar vuelta la hoja. Lo nuevo ya está abajo; encima van la página que no se mueve y la que gira, con sus dos caras.
const GIRO = 720;
let terminar = null;
function girar(sentido, viejas) {
  const libro = $('libro'), nuevas = [...libro.children].map(x => x.cloneNode(true)), una = nuevas.length === 1;
  const capa = document.createElement('div'), hoja = document.createElement('div');
  capa.className = 'giro';
  capa.inert = true;
  hoja.className = 'vuelta';
  const frente = una ? (sentido > 0 ? viejas[0] : nuevas[0]) : (sentido > 0 ? viejas[1] : nuevas[1]);
  const dorso = una ? Object.assign(document.createElement('section'), { className: 'hoja' }) : (sentido > 0 ? nuevas[0] : viejas[0]);
  frente.classList.add('frontal');
  dorso.classList.add('dorsal');
  hoja.append(frente, dorso);
  if (!una) capa.append(sentido > 0 ? viejas[0] : viejas[1]);
  else if (sentido < 0) capa.append(viejas[0]);
  capa.append(hoja);
  libro.append(capa);
  const pasos = [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)' }];
  hoja.animate(sentido > 0 ? pasos : pasos.reverse(), { duration: GIRO, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' });
  const reloj = setTimeout(() => terminar?.(), GIRO);
  terminar = () => { clearTimeout(reloj); capa.remove(); terminar = null; };
}
function mostrar(v, { sentido = 0 } = {}) {
  terminar?.();
  const vista = vistas[v], { p, h, hash } = vista, libro = $('libro'), abierto = actual >= 0, gira = sentido && abierto && !QUIETO;
  const viejas = gira ? [...libro.children] : [];
  actual = v;
  document.body.classList.add('leyendo');
  $('inicio').hidden = true;
  $('lector').hidden = false;
  libro.style.setProperty('--espera', gira ? `${GIRO - 100}ms` : '.3s');
  libro.innerHTML = hojasDe(vista);
  if (gira) girar(sentido, viejas);
  const n = tiene(p), van = p.figus.length, partes = p.vistas.length;
  $('donde').innerHTML = `<b>${nombreHoja(p)}</b><span>${n === van ? (p.especial ? 'Completas' : 'Año completo') : `Tenés ${n} de ${van}`}${partes > 1 ? `<span>, hoja ${h} de ${partes}</span>` : ''}</span><i class="llena" style="--van:${n / van}"></i>`;
  for (const [id, d, t] of [['antes', -1, 'anterior'], ['despues', 1, 'siguiente']]) {
    const otra = vistas[v + d];
    $(id).disabled = !otra;
    $(id).setAttribute('aria-label', `Hoja ${t}${!otra ? '' : `, ${nombreHoja(otra.p)}`}`);
    for (const f of otra?.hojas.flatMap(x => x.figus) ?? []) if (E.tengo[f.id]) new Image().src = ruta(f);
  }
  // Al verlas ya quedan pegadas
  const pegadas = nuevasEn(v);
  if (pegadas.length) { E = { ...E, nuevas: E.nuevas.filter(k => !pegadas.includes(k)) }; pedir('pegar', { p_figuritas: pegadas }).catch(() => {}); }
  if (location.hash !== hash) history.replaceState(history.state, '', hash);
  guardado.poner('album.anio', p.a);
  document.title = `${p.especial ? '' : `${p.a}: `}${p.lema}${h > 1 ? `, hoja ${h}` : ''}. El álbum de la Lepra`;
  $('aviso').textContent = '';
  tablero();
}
const TITULO = document.title;
function cerrarLibro() {
  if (actual < 0) return;
  terminar?.();
  actual = -1;
  document.body.classList.remove('leyendo');
  $('lector').hidden = true;
  $('inicio').hidden = false;
  document.title = TITULO;
  tablero();
}
const repintar = () => actual < 0 ? tablero() : mostrar(actual);
// Abre el libro en una hoja, o la da vuelta si ya está abierto
const abrirEn = v => alQuedar(() => {
  if (actual >= 0) return v === actual ? mostrar(v) : ir(v);
  history.pushState({ libro: true }, '', vistas[v].hash);
  pantalla(() => { mostrar(v); $('libro').focus({ preventScroll: true }); });
});
const alPuesto = () => pantalla(() => { cerrarLibro(); $('abrirAlbum').focus({ preventScroll: true }); });

// ---- El puesto y el índice ----
const DE_MUESTRA = ['2025-j', '1967-j', '2023-j', '1938-j', '1976-j']; // sin cuenta, el que más jugó de esos años: se completa al cargar
// La cancha de la portada, de día o de noche según la hora de Mendoza
const hora = +new Intl.DateTimeFormat('es-AR', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Argentina/Mendoza' }).format(new Date());
const NOCHE = hora < 7 || hora >= 20 ? '-noche' : '';
for (const x of document.querySelectorAll('[data-luz]')) x[x.tagName === 'IMG' ? 'src' : 'srcset'] = `portada-3d${x.dataset.luz === 'alta' ? '-cel' : ''}${NOCHE}.webp`;
let premios = [];
function tablero() {
  const total = Object.keys(figus).length, mias = Object.keys(E.tengo).filter(k => figus[k]).length, r = repetidas(E);
  const llenas = D.paginas.filter(p => tiene(p) === p.figus.length).length;
  $('total').textContent = `${mias.toLocaleString('es-AR')} de ${total.toLocaleString('es-AR')}`;
  $('estado').textContent = mias ? [`Tenés ${cuantos(mias, 'figurita', 'figuritas')}`, r && cuantos(r, 'repetida', 'repetidas'), llenas && cuantos(llenas, 'año completo', 'años completos')].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' y $1') + '.'
    : 'Los jugadores de cada año, de 1913 a hoy. Con tu cuenta tenés dos sobres nuevos por día, con doce figuritas cada uno, y cambiás las repetidas con otros hinchas.';
  const sinVer = E.cambios.filter(c => !c.visto), esperan = E.pedidos.length, nuevas = E.nuevas.length;
  $('avisoCambio').hidden = !sinVer.length;
  $('avisoCambio').innerHTML = sinVer.length ? `${sinVer.length === 1 ? `¡Cambio hecho! ${esc(sinVer[0].con ?? 'Otro hincha')} te dio ${esc(titulo(figus[sinVer[0].recibi]))}, ${deCual(figus[sinVer[0].recibi])}.` : `¡Se hicieron ${sinVer.length} de tus cambios!`} <button type="button" class="liso">Ver</button>` : '';
  // Los sobres ganados se avisan en el puesto hasta que se abre uno
  if (E.premios.length && actual < 0) {
    const ids = E.premios.map(p => p.id);
    premios = [...premios.filter(p => !ids.includes(p.id)), ...E.premios];
    E = { ...E, premios: [] };
    pedir('ver_premios', { p_ids: ids }).catch(() => {});
  }
  $('avisoPremio').hidden = !premios.length;
  $('avisoPremio').textContent = premios.length ? avisoDe(premios) : '';
  // Los objetos muestran lo que hay de verdad: los sobres que quedan y las últimas figuritas
  $('abrir').firstElementChild.textContent = dentro && !E.sobres ? 'Ganar sobres' : 'Abrir un sobre';
  $('cajaSobres').innerHTML = Array.from({ length: dentro ? Math.min(E.sobres, TOPE) : 2 }, (_, i) => `<i class="envase ${dibujo(dentro ? Math.max(0, E.sobres - TOPE) + i + 1 : i)}" style="--i:${i}"></i>`).join('');
  $('datoSobres').textContent = dentro && E.sobres ? `${E.sobres}` : '';
  $('datoMias').textContent = nuevas ? `${nuevas} por pegar` : r ? cuantos(r, 'repetida', 'repetidas') : '';
  $('datoCambios').textContent = sinVer.length ? '¡Cambio hecho!' : esperan ? `${esperan} esperando` : '';
  $('datoAlbum').textContent = mias ? `${mias === total ? 100 : Math.max(1, Math.floor(mias / total * 100))}%` : '';
  const muestra = [...E.nuevas, ...Object.keys(E.tengo).reverse(), ...DE_MUESTRA].filter(k => figus[k]).slice(0, 5).map(k => figus[k]);
  $('pila').innerHTML = muestra.slice(0, 3).reverse().map((f, i) => `<i style="--i:${i}">${imagen(f)}</i>`).join('');
  $('cartel').innerHTML = `${muestra.slice(3, 5).map(f => `<i>${imagen(f)}</i>`).join('')}<svg viewBox="0 0 48 30" aria-hidden="true"><path d="M2 9h38M32 2l8 7-8 7M46 22H8M16 15l-8 7 8 7"/></svg>`;
  const vuelve = guardado.leer('album.anio');
  $('abrirAlbum').href = `#${paginas[vuelve] ? vuelve : ultimo}`;
  falta();
  // Con el libro abierto: la próxima hoja con figuritas por pegar
  $('porPegar').hidden = !nuevas;
  $('porPegar').textContent = nuevas ? `Pegar ${nuevas === 1 ? 'la que queda' : `las ${nuevas} que quedan`}` : '';
  const enlace = p => `<li><a href="#${p.a}" class="${p.copas.length ? 'campeon' : ''}"${p === vistas[actual]?.p ? ' aria-current="page"' : ''} aria-label="${p.especial ? p.lema : p.a}, ${tiene(p)} de ${p.figus.length}">${p.especial ? p.lema : p.a}<i class="llena" style="--van:${tiene(p) / p.figus.length}"></i></a></li>`;
  $('decadas').innerHTML = `<section><h3>Especiales</h3><ul class="ancha">${D.especiales.map(enlace).join('')}</ul></section>` + EPOCAS.map(ep => `<section><h3>${rotuloEpoca(ep)}</h3><ul>${D.paginas.filter(p => p.a >= ep[0] && p.a <= ep[1]).map(enlace).join('')}</ul></section>`).join('');
}
function falta() {
  if (!dentro) { $('proximo').textContent = ''; return; }
  if (claveDia() !== E.dia && claveDia() !== diaPedido) { diaPedido = claveDia(); return refrescar(); } // una vez por día: el reloj de acá puede estar mal
  const t = Math.floor((864e5 - (Date.now() - 3 * 36e5) % 864e5) / 60000), resta = t < 60 ? cuantos(t + 1, 'minuto', 'minutos') : `${Math.floor(t / 60)} h ${t % 60} min`;
  $('proximo').textContent = E.sobres - E.extra >= TOPE ? `Tenés ${E.sobres} sobres. Los del día se juntan hasta seis: abrí alguno para que lleguen más.` : `${E.sobres ? `Te ${E.sobres === 1 ? 'queda un sobre' : `quedan ${E.sobres} sobres`}. ` : ''}Los próximos dos llegan en ${resta}.`;
}
let diaPedido = null;
setInterval(falta, 20000);

// ---- La cuenta ----
async function entrar() {
  const caja = $('cuenta');
  dentro = false;
  E = VACIO;
  premios = [];
  $('pieCuenta').innerHTML = '';
  if (conCuenta()) caja.innerHTML = '<p>Cargando tu álbum…</p>';
  try {
    const listo = await pedirCuenta(caja, { seguir: entrar, titulo: invitacion() ? 'Te invitaron al álbum: si entrás hoy por primera vez, empezás con un sobre más' : 'Para juntar figuritas hay que entrar con tu cuenta' });
    let tarde = false;
    if (listo) {
      poner(await pedir('mi_album'));
      if (invitacion()) { const r = await pedir('aceptar_invitacion', { p_codigo: invitacion() }); poner(r.album); tarde = !r.ok; olvidarInvitacion(); }
      dentro = true;
      caja.innerHTML = '';
      pieDeCuenta($('pieCuenta'), entrar);
    }
    repintar();
    if (!premios.length) ofrecerGanar();
    if (tarde) $('proximo').textContent = 'Las invitaciones son sólo para cuentas nuevas. Podés invitar vos con tu enlace, en «Ganar más sobres».';
  } catch (e) {
    if (/sin (sesion|apodo)/.test(e.message) && !entrar.otra) { entrar.otra = true; return entrar(); }
    console.warn(e);
    repintar();
    caja.innerHTML = '<p>No se pudo cargar tu álbum. Revisá la conexión. <button type="button" class="liso">Reintentar</button></p>';
    caja.querySelector('button').onclick = entrar;
  }
}
// Se cerró la sesión, o se borró la cuenta desde otro lado
function sinSesion() {
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  entrar();
}
// Un cambio puede hacerse mientras no se mira: se vuelve a preguntar al volver a la página, y cada minuto si hay pedidos esperando
let ultima = 0;
async function refrescar() {
  if (!dentro) return;
  ultima = Date.now();
  const antes = JSON.stringify(E.tengo);
  try { poner(await pedir('mi_album')); }
  catch (e) { if (/sin (sesion|apodo)/.test(e.message)) sinSesion(); return; }
  cambios.alDia();
  ganar.alDia();
  if (JSON.stringify(E.tengo) !== antes && !document.querySelector('dialog[open]')) repintar(); else tablero();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - ultima > 20000) refrescar(); });
setInterval(() => { if (!document.hidden && E.pedidos.length) refrescar(); }, 60000);

// ---- Cambiar con otros ----
let destino = null; // la hoja que se muestra al cerrar la ventana de cambios
const cambios = montarCambios({ figus, clase, cuerpo, imagen, titulo, detalle, album: () => E, pedir, poner, refrescar, sinSesion, ver: id => { destino = figus[id].v; $('cambios').close(); } });
$('cambios').addEventListener('close', () => { const v = destino; destino = null; if (dentro) v === null ? repintar() : abrirEn(v); });
// Sin cuenta, los objetos llevan a los botones para entrar
function conSesion(f) {
  if (dentro) return f();
  const b = $('cuenta').querySelector('a, button');
  b?.scrollIntoView({ block: 'nearest', behavior: suave });
  b?.focus({ preventScroll: true });
  if (!QUIETO) $('cuenta').animate([{ transform: 'none' }, { transform: 'translateY(-10px)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
}
$('cambiar').onclick = () => conSesion(cambios.abrir);
const ganar = montarGanar({ album: () => E, dentro: () => dentro, entrar: () => conSesion(() => {}), cambiar: () => conSesion(cambios.abrir) });
$('masSobres').onclick = ganar.abrir;
// Sale sola la primera vez que se ve el puesto y, con cuenta, una vez por día si no quedan sobres. Con una invitación no: ahí lo primero es entrar.
function ofrecerGanar() {
  const vista = guardado.leer('ganar');
  if (invitacion() || (vista && !(dentro && !E.sobres && vista !== claveDia()))) return;
  setTimeout(() => { if (actual < 0 && !document.querySelector('dialog[open]')) ganar.abrir(); }, 900);
}
$('avisoCambio').onclick = e => { if (e.target.closest('button')) cambios.abrir(); };

// ---- Mis figuritas: las que faltan pegar y las repetidas ----
function mias() {
  const caja = $('mias'), rep = Object.keys(E.tengo).filter(k => E.tengo[k] > 1 && figus[k]).sort((a, b) => E.tengo[b] - E.tengo[a] || figus[a].o - figus[b].o);
  const tira = (l, nota) => `<ul class="elegir">${l.map(k => `<li><button type="button" class="${clase(figus[k])}" data-id="${k}">${cuerpo(figus[k])}</button><span class="sobran">${nota(k)}</span></li>`).join('')}</ul>`;
  caja.innerHTML = `<div><header><h2>Mis figuritas</h2>${X}</header>
    <section><h3>Por pegar</h3>${E.nuevas.length ? `<button type="button" class="entrar" id="pegarTodas">Pegarlas en el álbum</button>${tira(E.nuevas, k => figus[k].a)}` : `<p>${E.sobres ? 'No te queda ninguna. Abrí un sobre para sumar más.' : 'No te queda ninguna.'}</p>`}</section>
    <section><h3>Repetidas</h3>${rep.length ? tira(rep, k => `${figus[k].a}, ${E.tengo[k] === 2 ? 'te sobra 1' : `te sobran ${E.tengo[k] - 1}`}`) : '<p>Todavía no tenés repetidas.</p>'}</section></div>`;
  if (!caja.open) caja.showModal();
}
const pendiente = () => { const l = [...new Set(E.nuevas.map(k => figus[k].v))].sort((a, b) => a - b); return l.find(v => v > actual) ?? l[0]; };
$('verMias').onclick = () => conSesion(mias);
$('mias').addEventListener('click', e => {
  const id = e.target.closest('[data-id]')?.dataset.id;
  if (e.target === e.currentTarget || e.target.closest('.cerrar')) return e.currentTarget.close();
  if (e.target.closest('#pegarTodas')) { e.currentTarget.close(); return abrirEn(pendiente()); }
  if (!id) return;
  e.currentTarget.close();
  if (E.nuevas.includes(id)) abrirEn(figus[id].v); else lupa(id);
});
$('porPegar').onclick = () => abrirEn(pendiente());

// ---- Abrir un sobre ----
// Hay tres sobres distintos y van rotando: el de adelante es el próximo que se abre
const dibujo = quedan => `v${3 - quedan % 3}`;
function apertura() {
  if (!E.sobres) return tablero();
  const caja = $('apertura');
  caja.innerHTML = `<div><button type="button" class="sobre envase ${dibujo(E.sobres)}" id="sobre" aria-label="Abrir el sobre, trae ${EN_SOBRE} figuritas"></button><p class="guia">Tocá el sobre para abrirlo</p></div>`;
  $('sobre').onclick = async () => {
    const sobre = $('sobre'), guia = caja.querySelector('.guia');
    sobre.disabled = true;
    guia.textContent = 'Abriendo…';
    let r;
    try { r = await pedir('abrir_sobre'); }
    catch (e) {
      if (/sin (sesion|apodo)/.test(e.message)) return sinSesion();
      console.warn(e);
      refrescar();
      if (/sin sobres/.test(e.message)) return caja.close(); // se abrió en otro lado
      sobre.disabled = false;
      guia.textContent = 'No se pudo abrir. Revisá la conexión y probá de nuevo.';
      return;
    }
    poner(r.album);
    premios = [];
    if (!sobre.isConnected) return tablero(); // cerró la ventana antes: quedan por pegar
    sobre.classList.add('roto');
    setTimeout(() => destapar({ salen: r.salen.filter(k => figus[k]), estrenos: r.estrenos.filter(k => figus[k]) }), QUIETO ? 0 : 620);
  };
  if (!caja.open) caja.showModal();
}
function destapar({ salen, estrenos }) {
  const caja = $('apertura'), n = estrenos.length, xs = salen.filter(k => deTipo(figus[k], 'x')).length;
  salen = [...salen].sort((a, b) => deTipo(figus[a], 'x') - deTipo(figus[b], 'x')); // las especiales, al final
  if (!caja.open) return;
  caja.innerHTML = `<div class="salieron"><h2 tabindex="-1">${xs ? `¡${xs > 1 ? `${xs} especiales` : 'Una especial'}!</h2><p class="cuantas">` : ''}${n === salen.length ? '¡Todas nuevas!' : n ? `${cuantos(n, 'nueva', 'nuevas')} y ${cuantos(salen.length - n, 'repetida', 'repetidas')}` : 'Todas repetidas'}${xs ? '</p>' : '</h2>'}
    <ul>${salen.map((k, i) => { const f = figus[k]; return `<li class="${'pe'.includes(f.k[0]) ? 'doble' : deTipo(f, 'x') ? 'brilla' : ''}" style="--orden:${i}"><span class="${clase(f)}">${cuerpo(f)}</span><span class="marca ${estrenos.includes(k) ? 'nueva' : ''}">${f.a}, ${estrenos.includes(k) ? 'nueva' : 'repetida'}</span></li>`; }).join('')}</ul>
    <div class="acciones">${n ? `<button type="button" class="entrar" id="pegar">Pegarlas en el álbum</button>` : ''}${E.sobres ? `<button type="button" class="${n ? 'liso' : 'entrar'}" id="otro">Abrir otro (${E.sobres})</button>` : ''}${E.sobres ? '' : '<button type="button" class="liso" id="ganarMas">Ganar más sobres</button>'}${n ? '' : '<button type="button" class="liso" id="cerrar">Cerrar</button>'}</div></div>`;
  caja.querySelector('h2').focus({ preventScroll: true });
  if ($('pegar')) $('pegar').onclick = () => { caja.close(); abrirEn(Math.min(...estrenos.map(k => figus[k].v))); };
  if ($('otro')) $('otro').onclick = apertura;
  if ($('ganarMas')) $('ganarMas').onclick = () => { caja.close(); ganar.abrir(); };
  if ($('cerrar')) $('cerrar').onclick = () => caja.close();
}
$('apertura').addEventListener('close', () => { $('apertura').innerHTML = ''; tablero(); });

// ---- Mirar una de cerca, o cambiarla por repetidas ----
const X = '<button type="button" class="cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3"/></svg></button>';
function lupa(id) {
  const f = figus[id], c = E.tengo[id], caja = $('lupa'), r = repetidas(E);
  if (c) {
    const link = deTipo(f, 'x') ? f.l : deTipo(f, 'r') ? [`camisetas.html#c${f.k.slice(1)}`, 'Verla en 3D'] : [`temporadas.html#${f.a}`, `La temporada ${f.a}, partido por partido`];
    const cred = deTipo(f, 'j') ? D.creditos[jugadorDe(f)[3]] : f.de ? [f.de, null] : null;
    const texto = deTipo(f, 'x') ? esc(f.x) : deTipo(f, 'j') ? `${PUESTO[jugadorDe(f)[1]] ? `${PUESTO[jugadorDe(f)[1]]}. ` : ''}${f.pj != null ? `En ${f.a} jugó ${cuantos(f.pj, 'partido', 'partidos')} e hizo ${f.g ? cuantos(f.g, 'gol', 'goles') : 'cero goles'}.` : `Estuvo en el plantel de ${f.a}${f.g ? ` e hizo ${cuantos(f.g, 'gol', 'goles')}` : ''}.`}`
      : deTipo(f, 'p') ? `${f.x ? `${esc(f.x)} ` : ''}${f.f ? `Fue el ${fecha(f.f)}.` : ''}${f.pie && !f.x ? ` ${esc(f.pie)}` : ''}`
      : deTipo(f, 'e') ? `${f.gano ? `${esc(paginas[f.a].copas.join(' y '))}. ` : ''}${f.pie ? esc(f.pie) : `Temporada ${f.a}.`}` : `La que usó en la temporada ${esc(f.t)}.`;
    caja.innerHTML = `<div>${X}<span class="${clase(f)}">${cuerpo(f)}</span><div class="datos"><h2>${esc(titulo(f))}</h2><p>${texto}</p>${c > 1 ? `<p>Tenés ${c}: una pegada y ${cuantos(c - 1, 'repetida', 'repetidas')}.</p><button type="button" class="entrar" id="ofrecer">Ofrecerla para cambiar</button>` : ''}<p><a href="${link[0]}">${link[1]}</a></p>${cred ? `<p class="credito">Foto: ${cred[1] ? `<a href="${esc(cred[1])}">${esc(cred[0])}</a>` : esc(cred[0])}</p>` : ''}</div></div>`;
  } else {
    caja.innerHTML = `<div>${X}<div class="datos"><h2>Te falta</h2><p>${esc(titulo(f))}, ${deCual(f)}.</p><p>${!dentro ? 'Entrá con tu cuenta para juntar figuritas: puede salir en cualquier sobre.' : r >= CANJE ? `Podés conseguirla ahora con ${CANJE} de tus ${r} repetidas, o buscar a alguien que la cambie por una.` : `Puede salir en cualquier sobre. También la podés cambiar por ${CANJE} repetidas${r ? `: por ahora tenés ${r}` : ''}.${r ? ' O buscar a alguien que la cambie por una.' : ''}`}</p>${dentro && r ? `<div class="acciones">${r >= CANJE ? `<button type="button" class="entrar" id="canjear">Usar ${CANJE} repetidas</button>` : ''}<button type="button" class="${r >= CANJE ? 'liso' : 'entrar'}" id="buscar">Buscarla en un cambio</button></div><p class="credito" role="status"></p>` : dentro ? '' : '<button type="button" class="entrar" id="aEntrar">Ir a entrar</button>'}</div></div>`;
    if ($('aEntrar')) $('aEntrar').onclick = () => { caja.close(); alQuedar(() => $('volver').click()); };
    if ($('buscar')) $('buscar').onclick = () => { caja.close(); cambios.abrir({ busca: id }); };
    if ($('canjear')) $('canjear').onclick = async e => {
      e.target.disabled = true;
      try { poner(await pedir('canjear', { p_figurita: id })); caja.close(); repintar(); $('aviso').textContent = `Conseguiste ${f.k[0] === 'e' ? 'la foto del equipo' : titulo(f)}.`; }
      catch (x) {
        if (/sin (sesion|apodo)/.test(x.message)) return sinSesion();
        console.warn(x);
        refrescar();
        e.target.disabled = false;
        const nota = caja.querySelector('[role=status]');
        if (nota) nota.textContent = /repetidas|invalida/.test(x.message) ? 'Tu álbum cambió mientras tanto. Cerrá y fijate de nuevo.' : 'No se pudo conectar. Probá de nuevo.';
      }
    };
  }
  if ($('ofrecer')) $('ofrecer').onclick = () => { caja.close(); cambios.abrir({ ofrece: id }); };
  caja.querySelector('.cerrar').onclick = () => caja.close();
  caja.showModal();
}
for (const id of ['lupa', 'apertura', 'indice']) $(id).addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
// El tornasol de las especiales sigue al mouse o al celular cuando se inclina. En reposo se mueve solo (css/album.css).
addEventListener('pointermove', e => {
  const f = e.pointerType === 'mouse' && e.target.closest?.('.especial-f');
  if (!f || QUIETO) return;
  const r = f.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  for (const [k, v] of [['--hx', `${x * 100}%`], ['--hy', `${y * 100}%`], ['--gx', `${(x - .5) * 16}deg`], ['--gy', `${(.5 - y) * 16}deg`]]) f.style.setProperty(k, v);
}, { passive: true });
if (!QUIETO) addEventListener('deviceorientation', e => {
  if (e.gamma === null) return;
  document.documentElement.style.setProperty('--hx', `${50 + Math.max(-45, Math.min(45, e.gamma)) * 1.1}%`);
  document.documentElement.style.setProperty('--hy', `${Math.max(0, Math.min(100, e.beta))}%`);
  document.body.classList.add('inclina');
}, { passive: true });
$('libro').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) lupa(b.dataset.id); });

// ---- Moverse ----
const ir = v => { if (vistas[v] && v !== actual) mostrar(v, { sentido: Math.sign(v - actual) }); };
const deHash = () => { const v = vistas.findIndex(v => v.hash === location.hash); return v < 0 ? vistas.findIndex(v => v.hash === location.hash.replace(/-\d+$/, '')) : v; }; // esa hoja puede no existir en esta pantalla
parada.addEventListener('change', () => {
  const { p, h } = vistas[actual] ?? {};
  vistas.length = 0;
  for (const q of libroEntero()) repartir(q);
  if (p) mostrar(p.vistas[Math.min(h, p.vistas.length) - 1]);
});
$('antes').onclick = () => ir(actual - 1);
$('despues').onclick = () => ir(actual + 1);
// Cerrar el libro es volver al puesto. Si se llegó derecho a una hoja, el puesto toma su lugar en el historial.
$('volver').onclick = () => {
  if (history.state?.libro) return history.back(); // sigue en hashchange
  history.replaceState(null, '', location.pathname + location.search);
  alPuesto();
};
$('abrirAlbum').onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); abrirEn(vistas.findIndex(v => v.hash === e.currentTarget.hash)); };
$('abrir').onclick = () => conSesion(() => E.sobres ? apertura() : ganar.abrir());
addEventListener('hashchange', () => {
  const v = deHash();
  if (v < 0) { if (actual >= 0) alPuesto(); } else if (actual < 0) pantalla(() => mostrar(v)); else ir(v);
});
for (const b of document.querySelectorAll('[data-indice]')) b.onclick = () => { $('indice').showModal(); $('indice').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' }); };
$('indice').addEventListener('click', e => {
  const a = e.target.closest('#decadas a');
  if (!a && !e.target.closest('.cerrar')) return;
  $('indice').close();
  if (a) { e.preventDefault(); abrirEn(vistas.findIndex(v => v.hash === a.hash)); }
});
addEventListener('keydown', e => {
  if (actual < 0 || document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowLeft') ir(actual - 1); else if (e.key === 'ArrowRight') ir(actual + 1); else if (e.key === 'Escape') $('volver').click();
});
let dedo = null;
$('lector').addEventListener('touchstart', e => { const x = e.touches[0].clientX; // desde el borde es el gesto de volver del celular; con la hoja ampliada, moverse por ella
  dedo = e.touches.length === 1 && x > 24 && x < innerWidth - 24 && !(visualViewport?.scale > 1.05) ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
$('lector').addEventListener('touchend', e => {
  if (!dedo) return;
  const x = e.changedTouches[0].clientX - dedo[0], y = e.changedTouches[0].clientY - dedo[1];
  if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 2) ir(actual + (x < 0 ? 1 : -1));
}, { passive: true });

try {
  D = await bajar('album.json');
  for (const p of D.especiales) Object.assign(p, { especial: true, copas: [] });
  let orden = 0;
  for (const p of libroEntero()) { paginas[p.a] = p; for (const f of p.figus) { f.a = p.especial ? 'Especial' : p.a; f.o = orden++; f.id = `${p.a}-${f.k}`; figus[f.id] = f; } repartir(p); }
  ultimo = D.paginas.at(-1).a;
  DE_MUESTRA.forEach((k, i) => { DE_MUESTRA[i] = paginas[parseInt(k)].figus.find(f => f.k[0] === 'j').id; });
  const pedida = deHash();
  if (pedida < 0) tablero(); else mostrar(pedida);
  entrar();
  alCambiar(entrar);
} catch (e) {
  console.error(e);
  $('estado').textContent = 'No se pudo cargar el álbum. Revisá la conexión y recargá la página.';
}

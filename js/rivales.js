// rivales.html: el historial de la Lepra contra cada rival. rivales.html#godoy-cruz abre uno. Las cuentas y los nombres de los clubes están en js/rivales-datos.js.
import { rivales, balance, ventaja } from './rivales-datos.js';
import { nombreTemporada } from './nombre-temporada.js';

const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sinTilde = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cuantos = (n, uno, varios) => `${n.toLocaleString('es-AR')} ${n === 1 ? uno : varios}`;
const traer = f => fetch(f).then(r => { if (!r.ok) throw r; return r.json(); });

let datos;
try { datos = await Promise.all([traer('datos/temporadas-1913-1967.json'), traer('datos/temporadas-1968-2026.json'), traer('escudos/rivales.json').catch(() => ({}))]); }
catch { $('bajada').textContent = 'No se pudieron cargar los partidos. Revisá la conexión y recargá la página.'; throw new Error('sin datos'); }
const [libros, nuevas, ESCUDO] = datos;
const RIVALES = rivales(libros, nuevas), POR_ID = new Map(RIVALES.map(r => [r.id, r])), HOY = Math.max(...RIVALES.map(r => r.p.at(-1).a));
for (const r of RIVALES) r.clave = sinTilde([r.n, r.nota, ...new Set(r.p.map(x => x.rival))].join(' '));

// ---------- qué partidos se cuentan ----------
const TIPOS = [['o', 'Oficiales'], ['a', 'Amistosos'], ['t', 'Todos']], DE = { o: 'oficiales', a: 'amistosos', t: 'entre oficiales y amistosos' };
let tipo = 'o', orden = ['n', -1], entero = false, abierto = null, solo = false;   // solo: pasó a amistosos por su cuenta, porque con ese rival no hay otra cosa
const cuenta = x => x.tipo !== 'x' && (tipo === 't' || x.tipo === tipo), jugados = r => r.p.filter(cuenta);
$('tipos').innerHTML = TIPOS.map(([k, n]) => `<button type="button" data-t="${k}">${n}</button>`).join('');
$('tipos').onclick = e => { const b = e.target.closest('button'); if (b) { tipo = b.dataset.t; solo = false; pintar(); } };

const escudo = r => ESCUDO[r.id] ? `<img class="esc" src="${esc(ESCUDO[r.id])}" alt="" loading="lazy" decoding="async">` : `<span class="esc sin" aria-hidden="true">${esc(r.n[0])}</span>`;
const barra = b => `<span class="barrita" aria-hidden="true">${['g', 'e', 'p'].map(k => b[k] ? `<i class="${k}" style="flex-grow:${b[k]}"></i>` : '').join('')}</span>`;
const porDecada = v => { const m = new Map(); for (const x of v) { const d = Math.floor(x.a / 10) * 10; if (!m.has(d)) m.set(d, []); m.get(d).push(x); } return [...m]; };
const signo = n => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0';

// ---------- la tabla de todos ----------
const COL = [['nombre', 'Rival', r => r.n], ['n', 'PJ', r => r.b.n, 'Partidos jugados'], ['g', 'G', r => r.b.g, 'Ganados'], ['e', 'E', r => r.b.e, 'Empatados'], ['p', 'P', r => r.b.p, 'Perdidos'], ['dif', 'Goles', r => r.b.gf - r.b.gc, 'Diferencia de gol'], ['ultimo', 'Último', r => r.hasta, 'Año del último partido']];
$('cabezal').innerHTML = COL.map(([k, n, , largo]) => `<th scope="col" class="c-${k}"><button type="button" data-k="${k}"${largo ? ` title="${largo}"` : ''}>${largo ? `<span class="oculto">${largo}</span><span aria-hidden="true">${n}</span>` : n}</button></th>`).join('');
$('cabezal').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; orden = orden[0] === k ? [k, -orden[1]] : [k, k === 'nombre' ? 1 : -1]; pintarLista(); };
const FILAS = 30;
function pintarLista() {
  const q = sinTilde($('busca').value.trim()).split(/\s+/).filter(Boolean);
  const todos = RIVALES.map(r => { const p = jugados(r); return { ...r, b: balance(p), desde: p[0]?.a, hasta: p.at(-1)?.a }; }).filter(r => r.b.n), val = COL.find(c => c[0] === orden[0])[2];
  const t = balance(todos.flatMap(jugados));
  $('bajada').innerHTML = `${cuantos(t.n, 'partido', 'partidos')} ${DE[tipo]} contra ${cuantos(todos.length, 'rival', 'rivales')}, de 1913 a hoy: ganó ${t.g.toLocaleString('es-AR')}, empató ${t.e.toLocaleString('es-AR')} y perdió ${t.p.toLocaleString('es-AR')}.`;
  // al buscar salen también los que no tienen partidos de este tipo, con los que sí tienen
  const otros = q.length ? RIVALES.filter(r => !jugados(r).length).map(r => { const p = r.p.filter(x => x.tipo !== 'x'); return { ...r, b: balance(p), desde: p[0]?.a, hasta: p.at(-1)?.a, solo: tipo === 'o' ? 'sólo amistosos' : 'sólo oficiales' }; }).filter(r => r.b.n) : [];
  const lejos = r => q.every(x => sinTilde(r.n).includes(x)) ? 0 : 1;   // primero los que se llaman así; después los que sólo lo nombran en la nota
  const v = [...todos, ...otros].filter(r => q.every(x => r.clave.includes(x))).sort((a, b) => { const x = val(a), y = val(b); return lejos(a) - lejos(b) || (typeof x === 'string' ? x.localeCompare(y, 'es') : x - y) * orden[1] || b.b.n - a.b.n || a.n.localeCompare(b.n, 'es'); });
  const corta = !entero && !q.length && v.length > FILAS + 5;
  for (const th of $('cabezal').children) { const k = th.firstChild.dataset.k; if (k === orden[0]) th.setAttribute('aria-sort', orden[1] > 0 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort'); }
  $('filas').innerHTML = (corta ? v.slice(0, FILAS) : v).map(r => `<tr><th scope="row"><a href="#${r.id}">${escudo(r)}<span class="nom">${esc(r.n)}<small>${r.desde === r.hasta ? r.desde : `${r.desde} a ${r.hasta}`}${r.solo ? `, ${r.solo}` : ''}</small></span></a>${barra(r.b)}</th><td class="pj">${r.b.n}</td><td>${r.b.g}</td><td>${r.b.e}</td><td>${r.b.p}</td><td class="c-dif">${r.b.gf}-${r.b.gc} <small>${signo(r.b.gf - r.b.gc)}</small></td><td class="c-ultimo">${r.hasta}</td></tr>`).join('');
  $('nadie').hidden = v.length > 0; document.querySelector('.rivales').hidden = !v.length;
  $('todos').hidden = !corta; $('todos').textContent = `Ver los ${v.length} rivales`;
  if (q.length) $('aviso').textContent = cuantos(v.length, 'rival', 'rivales');
}
$('todos').onclick = () => { entero = true; pintarLista(); $('filas').children[FILAS]?.querySelector('a').focus({ preventScroll: true }); };
$('busca').oninput = () => { if (abierto) { abierto = null; if (solo) { tipo = 'o'; solo = false; } history.pushState(null, '', location.pathname + location.search); pintar(); } else pintarLista(); };
$('busca').onkeydown = e => { if (e.key === 'Enter') $('filas').querySelector('a')?.click(); };

// ---------- la ficha de un rival ----------
const DONDE = { L: 'de local', V: 'de visitante', N: 'en cancha neutral' }, PASO = { g: 'Ganó', e: 'Empató', p: 'Perdió' };
const cuando = x => x.dia ?? nombreTemporada(x.a);
const partidoCorto = x => `${x.gf} a ${x.gc}${DONDE[x.donde] ? ` ${DONDE[x.donde]}` : ''}, <a href="temporadas.html#${x.a}">${cuando(x)}</a>`;
const mejor = (p, f) => p.reduce((m, x) => !m || f(x) > f(m) || (f(x) === f(m) && x.gf + x.gc > m.gf + m.gc) ? x : m, null);
function racha(p, ok) { let m = [], v = []; for (const x of p) { if (ok(x)) { v.push(x); if (v.length > m.length) m = [...v]; } else v = []; } return m; }
const tramo = v => v[0].a === v.at(-1).a ? `en ${v[0].a}` : `de ${v[0].a} a ${v.at(-1).a}`;
function ahora(p) { // la racha con la que llega al próximo
  const u = p.at(-1).r, gana = x => x.r === 'g', sinPerder = x => x.r !== 'p', sinGanar = x => x.r !== 'g', largo = f => { let n = 0; while (n < p.length && f(p.at(-1 - n))) n++; return n; };
  const [n, t] = u === 'g' && largo(gana) >= largo(sinPerder) ? [largo(gana), 'ganados seguidos'] : u === 'p' || largo(sinGanar) > largo(sinPerder) ? [largo(sinGanar), 'sin ganar'] : [largo(sinPerder), 'sin perder'];
  return n > 1 ? `${n} partidos ${t}` : '';
}
// ---------- «Reviví el historial»: los partidos en orden, con la ventaja dibujándose ----------
let cuadro = 0;
const frenar = () => { cancelAnimationFrame(cuadro); cuadro = 0; };
const PLAY = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3.500v17l15-8.500z"/></svg>', PAUSA = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>';
function pelicula(p) {
  const { v, max, min, alto, d } = ventaja(p), n = p.length, y = q => (max - q) / alto * 100, cero = max, marcas = [];
  p.forEach((x, i) => { const dec = Math.floor(x.a / 10) * 10; if (marcas.at(-1)?.[2] !== dec) marcas.push([x.a, i / n * 100, dec]); });
  let ult = -99; const anios = marcas.filter(([, x], i) => { const va = x - ult > 15 && x < 73; if (va) ult = x; return va; });
  if (anios.length > 1 && anios.at(-1)[0] === p[n - 1].a) anios.pop();
  const desde = v.findLastIndex(q => q <= 0), abajo = v.findLastIndex(q => q >= 0), hoy = v[n], dato = [];
  if (hoy > 0 && min < 0) dato.push(`La Lepra pasó arriba en ${p[desde].a} y no volvió a perder la ventaja.`); if (hoy < 0 && max > 0) dato.push(`La Lepra quedó abajo en ${p[abajo].a} y no lo pudo dar vuelta.`);
  if (max > 0) dato.push(`La mayor ventaja fue de ${max}, en ${p[v.indexOf(max) - 1].a}.`); if (min < 0) dato.push(`Lo más abajo que estuvo fue por ${-min}, en ${p[v.indexOf(min) - 1].a}.`);
  return `<figure class="peli" id="peli"><h3>Reviví el historial</h3><p class="lee">La línea sube cuando gana la Lepra y baja cuando pierde. Dale play o arrastrá hasta un año.</p>
    <div class="peli-ahora" aria-hidden="true"><b id="peliAnio"></b><p><span><b id="peliG"></b> ganados</span><span><b id="peliE"></b> empatados</span><span><b id="peliP"></b> perdidos</span></p><strong id="peliVa"></strong></div>
    <div class="peli-linea" id="peliLinea"><svg viewBox="0 0 ${n} ${alto}" preserveAspectRatio="none" aria-hidden="true">
      <defs><clipPath id="hasta"><rect id="peliHasta" x="0" y="-1" width="${n}" height="${alto + 2}"/></clipPath><clipPath id="arriba"><rect x="0" y="0" width="${n}" height="${cero}"/></clipPath><clipPath id="debajo"><rect x="0" y="${cero}" width="${n}" height="${alto - cero}"/></clipPath></defs>
      <path class="resto" d="${d}"/><g clip-path="url(#hasta)"><path class="sobre" clip-path="url(#arriba)" d="${d}L${n} ${cero}L0 ${cero}z"/><path class="bajo" clip-path="url(#debajo)" d="${d}L${n} ${cero}L0 ${cero}z"/><path class="va" d="${d}"/></g></svg>
      <i class="cero" style="top:${y(0)}%"></i>${max > 0 ? `<span class="tope" style="top:0">+${max}</span>` : ''}${min < 0 ? `<span class="tope" style="top:100%">−${-min}</span>` : ''}<i class="punto" id="peliPunto"></i></div>
    <div class="peli-anios" aria-hidden="true">${anios.map(([a, x]) => `<span style="left:${x}%">${a}</span>`).join('')}${p[n - 1].a !== p[0].a ? `<span style="right:0">${p[n - 1].a}</span>` : ''}</div>
    <div class="peli-mando"><input type="range" id="peliBarra" min="0" max="${n}" step="1" value="${n}" aria-label="Recorrer los partidos"><button type="button" class="boton" id="peliPlay"></button></div>
    <p class="peli-cual" id="peliCual"></p><figcaption>${dato.join(' ')}</figcaption></figure>`;
}
function proyectar(p) {
  const { v, max, alto } = ventaja(p), n = p.length, barra = $('peliBarra'), boton = $('peliPlay'), linea = $('peliLinea'), suma = [{ g: 0, e: 0, p: 0 }];
  for (const x of p) suma.push({ ...suma.at(-1), [x.r]: suma.at(-1)[x.r] + 1 });
  let en = -1;
  const poner = i => {
    if (i === en) return; en = i; const x = p[i - 1], q = v[i], va = q > 0 ? `La Lepra, arriba por ${q}` : q < 0 ? `La Lepra, abajo por ${-q}` : 'Van iguales';
    $('peliAnio').textContent = (x ?? p[0]).a; for (const k of ['g', 'e', 'p']) $(`peli${k.toUpperCase()}`).textContent = suma[i][k]; $('peliVa').textContent = va;
    $('peliHasta').setAttribute('width', i); $('peliPunto').style.cssText = `left:${i / n * 100}%;top:${(max - q) / alto * 100}%`;
    $('peliCual').innerHTML = x ? `${PASO[x.r]} ${partidoCorto(x)}. ${esc(x.torneo)}.` : 'Todavía no se habían enfrentado.';
    barra.value = i; barra.setAttribute('aria-valuetext', x ? `${x.dia ?? nombreTemporada(x.a)}: ${PASO[x.r]} ${x.gf} a ${x.gc}. ${va}` : 'Antes del primer partido');
  };
  const rotular = () => { boton.innerHTML = cuadro ? `${PAUSA} Pausar` : `${PLAY} ${en > 0 && en < n ? 'Seguir' : `Ver los ${n} partidos`}`; };
  const parar = () => { frenar(); rotular(); };
  boton.onclick = () => {
    if (cuadro) return parar(); if (en >= n) poner(0);
    const cada = Math.min(450, Math.max(55, 12000 / n)); let t0 = 0, base = en;   // unos doce segundos, tenga los partidos que tenga
    cuadro = requestAnimationFrame(function paso(t) { t0 ||= t; poner(Math.min(n, base + Math.floor((t - t0) / cada))); if (en < n) cuadro = requestAnimationFrame(paso); else parar(); });
    rotular();
  };
  barra.oninput = () => { frenar(); poner(+barra.value); rotular(); };
  const llevar = e => { const c = linea.getBoundingClientRect(); frenar(); poner(Math.round(Math.min(1, Math.max(0, (e.clientX - c.left) / c.width)) * n)); rotular(); };
  linea.onpointerdown = e => { if (e.button) return; linea.setPointerCapture(e.pointerId); llevar(e); }; linea.onpointermove = e => { if (linea.hasPointerCapture(e.pointerId)) llevar(e); };
  poner(n); rotular();
}

function pintarFicha() {
  frenar();
  const r = abierto, p = jugados(r), b = balance(p), otros = r.p.filter(x => x.tipo === 'x'), nombres = [...new Set(r.p.map(x => x.rival))];
  document.title = `La Lepra contra ${r.n} · La Catedral`;
  const cab = `<a class="volver" href="#">Todos los rivales</a><header class="quien">${escudo(r)}<div><h2 id="nombre" tabindex="-1">${esc(r.n)}</h2>${r.nota ? `<p>${esc(r.nota)}</p>` : ''}${r.ver.length ? `<p>Ver también: ${r.ver.map(v => `<a href="#${v}">${esc(POR_ID.get(v).n)}</a>`).join(', ')}.</p>` : ''}</div></header>`;
  if (!p.length) { $('ficha').innerHTML = `${cab}<p class="nadie">No hay partidos ${tipo === 'o' ? 'oficiales' : tipo === 'a' ? 'amistosos' : 'jugados'} registrados con este rival.${tipo !== 't' && r.p.some(x => x.tipo !== 'x') ? ' Probá con «Todos».' : ''}</p>${otros.length && tipo !== 'a' ? listado(otros) : ''}`; return; }
  const gan = p.filter(x => x.r === 'g'), per = p.filter(x => x.r === 'p'), goleada = mejor(gan, x => x.gf - x.gc), peor = mejor(per, x => x.gc - x.gf), inv = racha(p, x => x.r !== 'p'), seca = racha(p, x => x.r !== 'g'), hoy = ahora(p), ult = p.at(-1);
  const datos = [['Último partido', `${PASO[ult.r]} ${partidoCorto(ult)}`], hoy && ['Cómo viene', hoy], p.length > 1 && goleada && goleada.gf > goleada.gc && [goleada.gf - goleada.gc > 2 ? 'Mayor goleada' : 'Mejor triunfo', partidoCorto(goleada)], p.length > 1 && peor && peor.gf < peor.gc && ['Peor derrota', partidoCorto(peor)], inv.length > 2 && ['Más partidos sin perder', `${inv.length}, ${tramo(inv)}`], seca.length > 2 && ['Más partidos sin ganar', `${seca.length}, ${tramo(seca)}`]].filter(Boolean);
  const lugares = [['L', 'De local'], ['V', 'De visitante'], ['N', 'En cancha neutral'], ['', 'Sin dato de la cancha']].map(([k, n]) => [n, balance(p.filter(x => x.donde === k))]).filter(([, q]) => q.n);
  $('ficha').innerHTML = `${cab}
    <div class="marcador"><p class="g"><b>${b.g}</b>${b.g === 1 ? 'ganado' : 'ganados'}</p><p class="e"><b>${b.e}</b>${b.e === 1 ? 'empatado' : 'empatados'}</p><p class="p"><b>${b.p}</b>${b.p === 1 ? 'perdido' : 'perdidos'}</p></div>
    ${barra(b)}
    <p class="total">${cuantos(b.n, 'partido', 'partidos')} ${tipo === 't' ? DE.t : b.n === 1 ? DE[tipo].slice(0, tipo === 'o' ? -2 : -1) : DE[tipo]}. La Lepra hizo ${cuantos(b.gf, 'gol', 'goles')} y le hicieron ${b.gc}.</p>
    <div class="datos"><dl>${datos.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <table class="lugares"><thead><tr><th scope="col"><span class="oculto">Cancha</span></th>${COL.slice(1, 5).map(([, n, , l]) => `<th scope="col"><abbr title="${l}">${n}</abbr></th>`).join('')}<th scope="col">Goles</th></tr></thead><tbody>${lugares.map(([n, q]) => `<tr><th scope="row">${n}</th><td>${q.n}</td><td>${q.g}</td><td>${q.e}</td><td>${q.p}</td><td>${q.gf}-${q.gc}</td></tr>`).join('')}</tbody></table></div>
    ${p.length > 5 ? pelicula(p) : ''}
    ${listado(r.p.filter(x => cuenta(x) || (x.tipo === 'x' && tipo !== 'a')))}`;
  if ($('peli')) proyectar(p);
}
const sinJugar = g => { const n = g.filter(x => x.tipo !== 'x').length, m = g.length - n, y = m ? ` y ${m} que no ${m === 1 ? 'cuenta' : 'cuentan'}` : ''; return [n, `partido${y}`, `partidos${y}`]; };
function listado(v) { // por década, de hoy para atrás; si son muchos queda abierta la última
  v = [...v].reverse();
  const fila = x => { const c = x.tipo === 'x' ? 'n' : x.r === 'e' ? 'e0' : x.r, q = [x.goles && esc(x.goles), x.nota && `<em>${esc(x.nota)}</em>`, abierto.antes.includes(x.rival) && `<em>Se llamaba ${esc(x.rival)}.</em>`].filter(Boolean);
    return `<li class="${c}"><span class="e"><a href="temporadas.html#${x.a}" aria-label="${cuando(x)}, ver la temporada ${nombreTemporada(x.a)}">${cuando(x)}</a></span><span class="m">${x.gf == null ? '<span aria-hidden="true">–</span>' : `<span class="oculto">${x.tipo === 'x' ? '' : PASO[x.r]} </span>${x.gf} a ${x.gc}`}</span><span class="r">${esc(x.torneo)}${x.etapa && x.etapa !== 'Amistoso' ? `<small>${esc(x.etapa)}</small>` : ''}${DONDE[x.donde] ? `<small>${DONDE[x.donde]}</small>` : ''}</span><span class="q">${q.join(' ')}</span></li>`; };
  return `<section class="todos-los"><h3>Todos los partidos</h3>${v.length > 30 ? porDecada(v).map(([d, g], i) => `<details${i ? '' : ' open'}><summary>De ${Math.max(d, 1913)} a ${Math.min(d + 9, HOY)} <span>${cuantos(...sinJugar(g))}</span></summary><ol class="fechas">${g.map(fila).join('')}</ol></details>`).join('') : `<ol class="fechas">${v.map(fila).join('')}</ol>`}</section>`;
}

// ---------- ir y volver ----------
function pintar() {
  for (const b of $('tipos').children) b.setAttribute('aria-pressed', b.dataset.t === tipo);
  $('lista').hidden = !!abierto; $('ficha').hidden = !abierto; pintarLista();
  if (abierto) pintarFicha(); else { frenar(); $('ficha').innerHTML = ''; document.title = 'Historial contra cada rival · La Catedral'; }
}
let altura = 0;
$('filas').addEventListener('click', e => { if (e.target.closest('a')) altura = scrollY; });
function delLink(primera) {
  const antes = abierto; abierto = POR_ID.get(decodeURIComponent(location.hash.slice(1))) ?? null; if (solo) { tipo = 'o'; solo = false; } if (abierto && tipo === 'o' && !jugados(abierto).length && abierto.p.some(x => x.tipo === 'a')) { tipo = 'a'; solo = true; }
  pintar(); if (primera && !abierto) return;
  if (abierto) { $('contenido').scrollIntoView({ behavior: 'instant' }); if (!primera) $('nombre').focus({ preventScroll: true }); }
  else if (antes) { scrollTo({ top: altura, behavior: 'instant' }); $('filas').querySelector(`a[href="#${antes.id}"]`)?.focus({ preventScroll: true }); }
}
addEventListener('hashchange', () => delLink());
$('ficha').addEventListener('click', e => { if (!e.target.closest('.volver')) return; e.preventDefault(); history.pushState(null, '', location.pathname + location.search); delLink(); });
addEventListener('popstate', () => { if (!location.hash && abierto) delLink(); });
delLink(true);

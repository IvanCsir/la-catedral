// rivales.html: el historial de la Lepra contra cada rival. rivales.html#godoy-cruz abre uno. Las cuentas y los nombres de los clubes están en js/rivales-datos.js.
import { rivales, balance } from './rivales-datos.js';

const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sinTilde = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cuantos = (n, uno, varios) => `${n.toLocaleString('es-AR')} ${n === 1 ? uno : varios}`;
const traer = f => fetch(f).then(r => { if (!r.ok) throw r; return r.json(); });

let datos;
try { datos = await Promise.all([traer('datos/temporadas-1913-1967.json'), traer('datos/temporadas-1968-2026.json'), traer('escudos/escudos.json').catch(() => ({ clubes: [] }))]); }
catch { $('bajada').textContent = 'No se pudieron cargar los partidos. Revisá la conexión y recargá la página.'; throw new Error('sin datos'); }
const [libros, nuevas, { clubes }] = datos, ESCUDO = new Map(clubes.map(c => [c.c, c.archivo]));
const RIVALES = rivales(libros, nuevas), POR_ID = new Map(RIVALES.map(r => [r.id, r])), HOY = Math.max(...RIVALES.map(r => r.p.at(-1).a));
for (const r of RIVALES) r.clave = sinTilde([r.n, r.nota, ...new Set(r.p.map(x => x.rival))].join(' '));

// ---------- qué partidos se cuentan ----------
const TIPOS = [['o', 'Oficiales'], ['a', 'Amistosos'], ['t', 'Todos']], DE = { o: 'oficiales', a: 'amistosos', t: 'entre oficiales y amistosos' };
let tipo = 'o', orden = ['n', -1], entero = false, abierto = null;
const cuenta = x => x.tipo !== 'x' && (tipo === 't' || x.tipo === tipo), jugados = r => r.p.filter(cuenta);
$('tipos').innerHTML = TIPOS.map(([k, n]) => `<button type="button" data-t="${k}">${n}</button>`).join('');
$('tipos').onclick = e => { const b = e.target.closest('button'); if (b) { tipo = b.dataset.t; pintar(); } };

const escudo = r => ESCUDO.has(r.escudo) ? `<img class="esc" src="${esc(ESCUDO.get(r.escudo))}" alt="" loading="lazy" decoding="async">` : `<span class="esc sin" aria-hidden="true">${esc(r.n[0])}</span>`;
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
  const v = todos.filter(r => q.every(x => r.clave.includes(x))).sort((a, b) => { const x = val(a), y = val(b); return (typeof x === 'string' ? x.localeCompare(y, 'es') : x - y) * orden[1] || b.b.n - a.b.n || a.n.localeCompare(b.n, 'es'); });
  const corta = !entero && !q.length && v.length > FILAS + 5;
  for (const th of $('cabezal').children) { const k = th.firstChild.dataset.k; if (k === orden[0]) th.setAttribute('aria-sort', orden[1] > 0 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort'); }
  $('filas').innerHTML = (corta ? v.slice(0, FILAS) : v).map(r => `<tr><th scope="row"><a href="#${r.id}">${escudo(r)}<span class="nom">${esc(r.n)}<small>${r.desde === r.hasta ? r.desde : `${r.desde} a ${r.hasta}`}</small></span></a>${barra(r.b)}</th><td class="pj">${r.b.n}</td><td>${r.b.g}</td><td>${r.b.e}</td><td>${r.b.p}</td><td class="c-dif">${r.b.gf}-${r.b.gc} <small>${signo(r.b.gf - r.b.gc)}</small></td><td class="c-ultimo">${r.hasta}</td></tr>`).join('');
  $('nadie').hidden = v.length > 0; document.querySelector('.rivales').hidden = !v.length;
  $('todos').hidden = !corta; $('todos').textContent = `Ver los ${v.length} rivales`;
  if (q.length) $('aviso').textContent = cuantos(v.length, 'rival', 'rivales');
}
$('todos').onclick = () => { entero = true; pintarLista(); $('filas').children[FILAS]?.querySelector('a').focus({ preventScroll: true }); };
$('busca').oninput = () => { if (abierto) { abierto = null; history.pushState(null, '', location.pathname + location.search); pintar(); } else pintarLista(); };
$('busca').onkeydown = e => { if (e.key === 'Enter') $('filas').querySelector('a')?.click(); };

// ---------- la ficha de un rival ----------
const DONDE = { L: 'de local', V: 'de visitante', N: 'en cancha neutral' }, PASO = { g: 'Ganó', e: 'Empató', p: 'Perdió' };
const cuando = x => x.dia ?? `${x.a}`;
const partidoCorto = x => `${x.gf} a ${x.gc}${DONDE[x.donde] ? ` ${DONDE[x.donde]}` : ''}, <a href="temporadas.html#${x.a}">${cuando(x)}</a>`;
const mejor = (p, f) => p.reduce((m, x) => !m || f(x) > f(m) || (f(x) === f(m) && x.gf + x.gc > m.gf + m.gc) ? x : m, null);
function racha(p, ok) { let m = [], v = []; for (const x of p) { if (ok(x)) { v.push(x); if (v.length > m.length) m = [...v]; } else v = []; } return m; }
const tramo = v => v[0].a === v.at(-1).a ? `en ${v[0].a}` : `de ${v[0].a} a ${v.at(-1).a}`;
function ahora(p) { // la racha con la que llega al próximo
  const u = p.at(-1).r, gana = x => x.r === 'g', sinPerder = x => x.r !== 'p', sinGanar = x => x.r !== 'g', largo = f => { let n = 0; while (n < p.length && f(p.at(-1 - n))) n++; return n; };
  const [n, t] = u === 'g' && largo(gana) >= largo(sinPerder) ? [largo(gana), 'ganados seguidos'] : u === 'p' || largo(sinGanar) > largo(sinPerder) ? [largo(sinGanar), 'sin ganar'] : [largo(sinPerder), 'sin perder'];
  return n > 1 ? `${n} partidos ${t}` : '';
}
function pintarFicha() {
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
    ${p.length > 5 ? `<figure class="pulso" id="pulso"><h3>Partido por partido</h3><p class="lee">Para arriba, los que ganó; para abajo, los que perdió. Pasá por una raya para ver cuál es.</p>${porDecada(p).map(([d, v]) => `<div class="dec"><span>${d}</span><div>${v.map(x => `<i class="${x.r}" data-i="${p.indexOf(x)}"></i>`).join('')}</div></div>`).join('')}<figcaption id="cual"></figcaption></figure>` : ''}
    ${listado(r.p.filter(x => cuenta(x) || (x.tipo === 'x' && tipo !== 'a')))}`;
  const pulso = $('pulso'); if (!pulso) return; const decir = x => { $('cual').innerHTML = `${PASO[x.r]} ${partidoCorto(x)}. ${esc(x.torneo)}.`; }; decir(ult);
  pulso.onpointerover = pulso.onclick = e => { const i = e.target.closest('i'); if (!i) return; pulso.querySelector('.va')?.classList.remove('va'); i.classList.add('va'); decir(p[i.dataset.i]); };
}
const sinJugar = g => { const n = g.filter(x => x.tipo !== 'x').length, m = g.length - n, y = m ? ` y ${m} que no ${m === 1 ? 'cuenta' : 'cuentan'}` : ''; return [n, `partido${y}`, `partidos${y}`]; };
function listado(v) { // por década, de hoy para atrás; si son muchos queda abierta la última
  v = [...v].reverse();
  const fila = x => { const c = x.tipo === 'x' ? 'n' : x.r === 'e' ? 'e0' : x.r, q = [x.goles && esc(x.goles), x.nota && `<em>${esc(x.nota)}</em>`, abierto.antes.includes(x.rival) && `<em>Se llamaba ${esc(x.rival)}.</em>`].filter(Boolean);
    return `<li class="${c}"><span class="e"><a href="temporadas.html#${x.a}" aria-label="${cuando(x)}, ver la temporada ${x.a}">${cuando(x)}</a></span><span class="m">${x.gf == null ? '<span aria-hidden="true">–</span>' : `<span class="oculto">${x.tipo === 'x' ? '' : PASO[x.r]} </span>${x.gf} a ${x.gc}`}</span><span class="r">${esc(x.torneo)}${x.etapa && x.etapa !== 'Amistoso' ? `<small>${esc(x.etapa)}</small>` : ''}${DONDE[x.donde] ? `<small>${DONDE[x.donde]}</small>` : ''}</span><span class="q">${q.join(' ')}</span></li>`; };
  return `<section class="todos-los"><h3>Todos los partidos</h3>${v.length > 30 ? porDecada(v).map(([d, g], i) => `<details${i ? '' : ' open'}><summary>De ${Math.max(d, 1913)} a ${Math.min(d + 9, HOY)} <span>${cuantos(...sinJugar(g))}</span></summary><ol class="fechas">${g.map(fila).join('')}</ol></details>`).join('') : `<ol class="fechas">${v.map(fila).join('')}</ol>`}</section>`;
}

// ---------- ir y volver ----------
function pintar() {
  for (const b of $('tipos').children) b.setAttribute('aria-pressed', b.dataset.t === tipo);
  $('lista').hidden = !!abierto; $('ficha').hidden = !abierto; pintarLista();
  if (abierto) pintarFicha(); else { $('ficha').innerHTML = ''; document.title = 'Historial contra cada rival · La Catedral'; }
}
let altura = 0;
$('filas').addEventListener('click', e => { if (e.target.closest('a')) altura = scrollY; });
function delLink(primera) {
  const antes = abierto; abierto = POR_ID.get(decodeURIComponent(location.hash.slice(1))) ?? null; if (abierto && tipo === 'o' && !jugados(abierto).length && abierto.p.some(x => x.tipo === 'a')) tipo = 'a';
  pintar(); if (primera && !abierto) return;
  if (abierto) { $('contenido').scrollIntoView({ behavior: 'instant' }); if (!primera) $('nombre').focus({ preventScroll: true }); }
  else if (antes) { scrollTo({ top: altura, behavior: 'instant' }); $('filas').querySelector(`a[href="#${antes.id}"]`)?.focus({ preventScroll: true }); }
}
addEventListener('hashchange', () => delLink());
$('ficha').addEventListener('click', e => { if (!e.target.closest('.volver')) return; e.preventDefault(); history.pushState(null, '', location.pathname + location.search); delLink(); });
addEventListener('popstate', () => { if (!location.hash && abierto) delLink(); });
delLink(true);

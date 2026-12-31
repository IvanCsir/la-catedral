// temporadas.html: una hoja por temporada, de 1913 a 2026 (y antes, la de Belgrano en 1909), con la tira de fotos de arriba para elegir el año y el buscador de jugadores.
// Hasta 1967 los datos salen de los libros de Cristian Minich (datos/temporadas-1913-1967.json) y de 1968 en adelante, de RSSSF
// (datos/temporadas-1968-2026.json, que también trae los amistosos anteriores; los planteles son los de La Copa). Cada partido es [etapa, rival, goles a favor, en contra, L/V/N (null: no se sabe la cancha), goleadores (null: no hay registro), nota, 1 si no cuenta, día].
import { catalogo } from './catalogo.js';
import { idRival } from './rivales-datos.js';
import { nombreTemporada as nom, deNombre } from './nombre-temporada.js';

const $ = id => document.getElementById(id), quieto = matchMedia('(prefers-reduced-motion:reduce)'), dedo = matchMedia('(pointer:coarse)');
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sinTilde = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const alReves = n => { const [a, b] = n.split(', '); return b ? `${b} ${a}` : a; };
const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const lista = v => v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' y ' + v.at(-1);

const traer = f => fetch(`datos/${f}.json`).then(r => r.json());
const [libros, nuevas, ropa, RECORTES] = await Promise.all([traer('temporadas-1913-1967'), traer('temporadas-1968-2026'), catalogo().catch(() => []), traer('recortes').catch(() => ({}))]); // recortes: la nota de Los Andes de cada partido, por «día rival» (scripts/recortes.mjs)
const T = { ...libros.antes, ...libros.temporadas }; // antes: 1909, la hoja de Belgrano (belgrano: 1), que ninguna otra página cuenta
for (const [a, p] of Object.entries(nuevas.amistosos)) T[a]?.torneos.push({ n: 'Amistosos y torneos cortos', p, tabla: [] });
for (const [a, t] of Object.entries(nuevas.temporadas)) T[a] = { ...t, nueva: 1 };
const ANIOS = Object.keys(T).map(Number), vecino = (a, d) => ANIOS[ANIOS.indexOf(a) + d];
const cercano = a => ANIOS.reduce((p, q) => Math.abs(q - a) < Math.abs(p - a) ? q : p);
let anio = 0, jugador = null;

// ---------- los jugadores y sus años ----------
// Con más de seis años en el medio se los toma como dos personas: hay un Juan Ponce de 1925 a 1942 y otro de 1953 a 1955.
const JUG = [];
{
  const m = new Map(); // los libros ponen «Filizzola, Juan» y de 1968 en adelante es «Juan Filizzola»
  for (const a of ANIOS) for (const [q] of T[a].plantel) { const n = alReves(q); let v = m.get(n); if (!v) m.set(n, v = []); if (!v.length || a - v.at(-1).at(-1) > 6) v.push([a]); else v.at(-1).push(a); }
  for (const [n, v] of m) for (const anios of v) JUG.push({ n, anios, clave: sinTilde(n), goles: anios.reduce((s, a) => s + (T[a].nueva ? 0 : T[a].goles.find(g => alReves(g[0]) === n && !g[2])?.[1] ?? 0), 0) });
  JUG.sort((p, q) => p.n.split(' ').at(-1).localeCompare(q.n.split(' ').at(-1), 'es') || p.n.localeCompare(q.n, 'es') || p.anios[0] - q.anios[0]);
}
const deEseAnio = n => JUG.find(j => j.n === n && j.anios.includes(anio));
const tramos = v => { const t = []; for (const a of v) if (t.length && t.at(-1)[1] === a - 1) t.at(-1)[1] = a; else t.push([a, a]); return t.map(([a, b]) => a === b ? nom(a) : b === a + 1 ? `${nom(a)} y ${nom(b)}` : `${nom(a)} a ${nom(b)}`); };

// ---------- la tira de fotos ----------
const tira = $('tira'), linea = $('linea'), ESTRELLA = '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.700 7.300.9-5.400 5 1.400 7.200L12 18l-6.400 3.600L7 14.400l-5.400-5 7.300-.9z"/></svg>';
for (const a of ANIOS) {
  const t = T[a], b = document.createElement('button'), liga = t.nueva ? t.ganados.length : t.ganados.includes('liga'); b.type = 'button'; b.dataset.a = a;
  b.setAttribute('aria-label', `${nom(a)}${t.puesto ? `, ${t.puesto}` : liga ? ', campeón' : t.pos ? `, ${t.pos}º` : ''}`); b.innerHTML = `<i><img src="historia/temporadas/tira/${a}.webp" width="240" height="340" alt="" loading="lazy" decoding="async" draggable="false"></i><span${nom(a).length > 4 ? ' class="doble"' : ''}>${nom(a)}${liga ? ESTRELLA : ''}</span>`; b.onclick = () => { if (!corrio) ir(a); }; tira.append(b);
}
const tramo = a => tira.children[ANIOS.indexOf(a)];
tira.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1, Home: -999, End: 999 }[e.key]; if (!d) return; e.preventDefault(); const a = ANIOS[Math.min(ANIOS.length - 1, Math.max(0, ANIOS.indexOf(anio) + d))]; ir(a); tramo(a).focus({ preventScroll: true }); });
function centrar(suave) { const b = tramo(anio); tira.scrollTo({ left: b.offsetLeft - tira.offsetLeft - (tira.clientWidth - b.offsetWidth) / 2, behavior: suave && !quieto.matches ? 'smooth' : 'instant' }); }
linea.oninput = () => { const a = cercano(+linea.value); if (a === anio) linea.value = a; else ir(a, { suave: false }); };
let tomado = null, corrio = false; // con el mouse también se arrastra
tira.addEventListener('pointerdown', e => { corrio = false; if (e.pointerType === 'mouse' && e.button === 0) tomado = [e.clientX, tira.scrollLeft]; });
addEventListener('pointermove', e => { if (!tomado) return; const d = e.clientX - tomado[0]; if (Math.abs(d) > 5) { corrio = true; tira.classList.add('arrastra'); } if (corrio) tira.scrollLeft = tomado[1] - d; });
for (const q of ['pointerup', 'pointercancel']) addEventListener(q, () => { tomado = null; tira.classList.remove('arrastra'); });

// ---------- la hoja ----------
const PUESTO = ['Arqueros', 'Defensores', 'Mediocampistas', 'Delanteros', 'Defensores o delanteros', 'Sin registro del puesto'], DONDE = { L: 'de local', V: 'de visitante', N: 'en cancha neutral' };
const pieFoto = e => esc(e.pie) + (e.cr ? ` ${esc(e.cr)}.` : '');

function puesto(t) {
  if (t.puesto) return t.puesto;
  if (t.ganados.length === 2) return 'Campeón de la liga y de la copa';
  if (t.ganados.includes('liga')) return anio === 1916 ? 'Campeón por decisión de la Federación' : 'Campeón de la liga';
  return anio === 1921 ? 'Torneo suspendido' : anio === 1942 ? 'Se retiró del torneo' : anio === 1943 ? 'No participó' : `Terminó ${t.pos}º en la liga`;
}
function numeros(t) {
  if (!t.r) return ''; const [g, e, p, gf, gc] = t.r, n = g + e + p; if (!n) return '';
  const v = [g && cuantos(g, 'ganado', 'ganados'), e && cuantos(e, 'empatado', 'empatados'), p && cuantos(p, 'perdido', 'perdidos')].filter(Boolean);
  const fuera = t.torneos.filter(q => q.p[0][7]); // los amistosos y la Liga de los juveniles no se cuentan
  return `${!t.nueva ? 'En la liga' : fuera.length ? `Sin contar ${[fuera.some(q => q.juveniles) && 'la Liga de los juveniles', fuera.some(q => !q.juveniles) && 'los amistosos'].filter(Boolean).join(' ni ')}` : t.torneos.length > 1 ? 'Entre todos los torneos' : 'En el torneo'} jugó ${cuantos(n, 'partido', 'partidos')}: ${lista(v)}. Hizo ${cuantos(gf, 'gol', 'goles')} y le hicieron ${gc}.`;
}
function partido([etapa, rival, gf, gc, donde, goles, nota, fuera, dia]) {
  const hubo = gf !== null, c = !hubo || fuera ? 'n' : gf > gc ? 'g' : gf < gc ? 'p' : 'e0', q = [];
  if (goles) q.push(esc(goles)); else if (goles === null && gf && !dia) q.push('Sin registro de los goles'); if (nota) q.push(`<em>${esc(nota)}</em>`);
  const nota1 = diario.findIndex(x => x.k === `${dia} ${rival}`);
  return `<li class="${c}"><span class="e">${[etapa, dia].filter(Boolean).map(esc).join('<br>')}</span><span class="m">${hubo ? `<span class="oculto">${c === 'g' ? 'Ganó' : c === 'p' ? 'Perdió' : c === 'n' ? '' : 'Empató'} </span>${gf} a ${gc}` : '<span aria-hidden="true">–</span>'}</span><span class="r">${T[anio].belgrano ? esc(rival) : `<a href="rivales.html#${idRival(rival, anio)}">${esc(rival)}</a>`}${donde ? ` <small>${DONDE[donde]}</small>` : ''}</span><span class="q">${q.join(' ')}</span>${nota1 < 0 ? '' : `<a class="diario" href="${diario[nota1].foto}" data-r="${nota1}">Ver el diario<span class="oculto"> del partido con ${esc(rival)}, ${esc(dia)}</span></a>`}</li>`;
}
// los recortes del año, en el orden en que se jugaron, uno atrás del otro para hojearlos con las flechas
const fecha = d => { const [a, b, c] = d.split('/').map(Number); return c * 1e4 + b * 100 + a; };
const papel = x => /^[\d-]+-mendoza-/.test(x) ? 'Diario Mendoza' : 'Los Andes';
const recortes = t => t.torneos.flatMap(q => q.p).filter(p => p[8] && RECORTES[`${p[8]} ${p[1]}`]).sort((p, q) => fecha(p[8]) - fecha(q[8])).flatMap(([, rival, gf, gc, , , , , dia]) => {
  const k = `${dia} ${rival}`; return RECORTES[k].flatMap(([titulo, edicion, ...f]) => f.map((x, i) => ({ k, papel: papel(x), foto: `recortes-erik/con-marca/${x}.webp`, pie: `«${titulo}». ${rival}, ${gf} a ${gc}. ${papel(x)}, ${edicion}${f.length > 1 ? ` (${i + 1} de ${f.length})` : ''}.` })));
});
const tabla = v => `<table><thead><tr><th scope="col"><span class="oculto">Puesto</span></th><th scope="col">Equipo</th><th scope="col">Puntos</th></tr></thead><tbody>${v.map(([n, p], i) => `<tr${n === 'Independiente Rivadavia' ? ' class="azul"' : ''}><td>${i + 1}</td><th scope="row">${esc(n)}</th><td>${p ?? '–'}</td></tr>`).join('')}</tbody></table>`;

const cancha = $('cancha');
function once(caja, v) { // se reusan los once para que caminen de una formación a la otra
  while (caja.children.length > v.length) caja.lastChild.remove(); while (caja.children.length < v.length) { const li = document.createElement('li'); li.append(document.createElement('span')); caja.append(li); }
  const porX = [...v].sort((p, q) => p[1] - q[1] || p[2] - q[2]);
  porX.forEach(([n, x, y], i) => { const li = caja.children[i]; li.className = i ? '' : 'arquero'; li.lugar = [x, y]; li.firstChild.textContent = n; });
  acomodar(caja);
}
// En el celular la cancha va parada, con el arquero abajo. Donde dos nombres se tocan, se corren para arriba y para abajo.
function acomodar(caja) {
  const W = caja.clientWidth, H = caja.clientHeight; if (!W) return; const parada = H > W;
  const v = [...caja.children].map(li => { const [x, y] = li.lugar; return { li, x: W * (parada ? .06 + y * .88 : .045 + x * .91), y: H * (parada ? .94 - x * .89 : .05 + y * .88), w: li.offsetWidth + 4, h: li.offsetHeight + 2 }; });
  for (let k = 0, toca = true; k < 200 && toca; k++) {
    toca = false;
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const a = v[i], b = v[j], d = (a.h + b.h) / 2 - Math.abs(a.y - b.y); if (d > .5 && (a.w + b.w) / 2 > Math.abs(a.x - b.x)) { const s = (a.y < b.y || (a.y === b.y && i % 2) ? 1 : -1) * d / 2; a.y -= s; b.y += s; toca = true; } }
    for (const p of v) { p.y = Math.min(H - p.h / 2 - 3, Math.max(p.h / 2 + 3, p.y)); p.x = Math.min(W - p.w / 2 - 2, Math.max(p.w / 2 + 2, p.x)); }
  }
  for (const p of v) { p.li.style.left = `${p.x / W * 100}%`; p.li.style.top = `${p.y / H * 100}%`; }
}
const acomodarTodas = () => document.querySelectorAll('.cancha').forEach(acomodar);
addEventListener('resize', () => { acomodarTodas(); centrar(); }); document.fonts?.ready.then(acomodarTodas);
const formacion = e => e.nota + (e.dt ? ` Técnico: ${e.dt}.` : '');

const termina = k => k.t.length > 4 ? +(k.t.slice(0, 2) === '19' && k.t.slice(5) === '00' ? '2000' : k.t.slice(0, 2) + k.t.slice(5)) : +k.t; // la de 1998-99 es la de la hoja de 1999
function prenda() { // la camiseta de ese año o, si no hay, la anterior más cercana
  if (T[anio].belgrano) return { id: '19091', t: 'La albiceleste de Belgrano', sinFicha: 1 }; // no tiene ficha en camisetas.html
  if (anio < 1919) return { id: '232626', t: 'La tricolor' };
  const c = ropa.filter(k => k.grupo === 'titular' && termina(k) <= anio).at(-1); return c && { id: c.id, t: termina(c) === anio ? `La camiseta de ${c.t}` : `La camiseta de ${c.t}, la más cercana que tenemos` };
}

function pintar() {
  const t = T[anio], [e, gira] = t.equipos;
  linea.value = anio; linea.setAttribute('aria-valuetext', nom(anio)); for (const b of tira.children) { const si = +b.dataset.a === anio; b.setAttribute('aria-pressed', si); b.tabIndex = si ? 0 : -1; }
  document.title = `${nom(anio)}: ${t.titulo} · La Catedral`;
  $('anio').textContent = nom(anio); $('anio').classList.toggle('largo', nom(anio).length > 4); $('antes').disabled = anio === ANIOS[0]; $('despues').disabled = anio === ANIOS.at(-1);
  $('puesto').textContent = puesto(t); $('puesto').classList.toggle('campeon', !!(t.nueva ? t.ganados.length : t.ganados.includes('liga')));
  $('lema').textContent = t.titulo; $('resumen').textContent = t.res; $('numeros').textContent = numeros(t); $('numeros').hidden = !numeros(t);
  const k = prenda(), im = e?.foto ? e : t.foto ?? t.fotos?.[0], f = $('foto'); fotos = im ? [im, ...(t.fotos ?? []).filter(x => x !== im)] : []; f.closest('figure').classList.toggle('prenda', !im); // sin foto de ese año va la camiseta
  f.width = im?.w ?? 585; f.height = im?.h ?? 640; f.src = im?.foto ?? `camisetas/3d/${k.id}.webp`; f.alt = im ? `Foto de la temporada ${nom(anio)}` : ''; $('pie').innerHTML = im ? pieFoto(im) : `<a href="camisetas.html#c${k.id}">${esc(k.t)}</a>`;
  $('medio').hidden = !e?.once.length; if (e?.once.length) { once(cancha, e.once); cancha.style.setProperty('--remera', t.belgrano ? '#6fb3e0' : anio < 1919 ? '#6d1a2d' : '#17226b'); $('formacion').textContent = formacion(e); }
  f.closest('figure').hidden = !im && !!t.videos; // con video y sin foto, arriba va sólo el video y la camiseta baja junto a la formación
  $('ropa').hidden = !k || (!im && !t.videos); if (k) { if (k.sinFicha) $('ropa').removeAttribute('href'); else $('ropa').href = `camisetas.html#c${k.id}`; $('ropaFoto').src = `camisetas/3d/${k.id}.webp`; $('ropaPie').textContent = k.t; }
  f.classList.toggle('agranda', !!im); f.onclick = im ? () => ampliar(0) : null;
  $('cronica').hidden = !t.cronica; $('cronica').innerHTML = t.cronica ? `<h3>La temporada, contada</h3>${t.cronica.map(x => `<p>${esc(x)}</p>`).join('')}<p class="de">Según «El campeón del pueblo», de Cristian Minich, tomo ${anio < 1930 ? 1 : anio < 1944 ? 2 : 3}.</p>` : '';
  $('mas').hidden = fotos.length < 2; $('mas').innerHTML = fotos.length < 2 ? '' : `<h3>Más fotos de ${nom(anio)}</h3><div class="fotos">${fotos.slice(1).map((x, i) => `<figure><a href="${x.foto}" data-i="${i + 1}"><img src="${x.foto}" width="${x.w}" height="${x.h}" alt="${esc(x.pie)}" loading="lazy" decoding="async"></a><figcaption>${pieFoto(x)}</figcaption></figure>`).join('')}</div>`;
  $('gira').hidden = !gira; if (gira) { $('gira').innerHTML = `<h3>El equipo de la gira</h3><figure><img src="${gira.foto}" width="${gira.w}" height="${gira.h}" alt="El equipo con camiseta de franjas celestes y blancas" loading="lazy"><figcaption>${pieFoto(gira)}</figcaption></figure><figure><ul class="cancha" style="--remera:#6fb3e0"></ul><figcaption>${esc(formacion(gira))}</figcaption></figure>`; once($('gira').querySelector('.cancha'), gira.once); }
  $('videos').hidden = !t.videos; $('videos').innerHTML = t.videos ? `<h3>${t.videos.length > 1 ? 'Videos' : 'Video'} de ${nom(anio)}</h3><div class="lista">${t.videos.map(v => `<figure><button class="yt" type="button" data-yt="${esc(v.yt)}" aria-label="Ver el video: ${esc(v.pie)}"><img src="https://i.ytimg.com/vi/${esc(v.yt)}/hqdefault.jpg" width="480" height="360" alt="" loading="lazy"></button><figcaption>${pieFoto(v)}</figcaption></figure>`).join('')}</div>` : '';
  $('derecha')[t.videoAbajo ? 'append' : 'prepend']($('videos')); // el video va arriba de la foto, salvo en los años que piden la foto primero
  diario = recortes(t); const conNota = new Set(diario.map(x => x.k)).size, papeles = lista([...new Set(diario.map(x => x.papel))].sort().reverse().map(x => x === 'Los Andes' ? 'el diario Los Andes' : 'el diario Mendoza'));
  $('partidos').innerHTML = (conNota ? `<div class="hojear"><p><strong>${cuantos(conNota, 'partido', 'partidos')}</strong> con la nota que salió en ${papeles}</p><button class="boton" type="button" data-r="0">Hojear el diario</button></div>` : '') + t.torneos.map(q => `<section><h3>${esc(q.n)}</h3>${q.juveniles ? '<p class="juveniles">La jugó un equipo de juveniles: estos partidos no se cuentan.</p>' : ''}<ol class="fechas">${q.p.map(partido).join('')}</ol></section>`).join('');
  const propios = t.goles.filter(g => !g[2]), contra = t.goles.filter(g => g[2]);
  $('goleadores').hidden = !propios.length; $('goleadores').innerHTML = `<h3>Goleadores${t.golesDe ? ` en ${esc(t.golesDe)}` : ''}</h3><table><thead><tr><th scope="col">Jugador</th><th scope="col">Goles</th></tr></thead><tbody>${propios.map(([n, c]) => `<tr><th scope="row">${esc(alReves(n))}</th><td>${c}</td></tr>`).join('')}</tbody></table>${contra.length ? `<p class="contra">En contra: ${lista(contra.map(([n, c, q]) => `${esc(alReves(n))} (${esc(q)})${c > 1 ? `, ${c}` : ''}`))}.</p>` : ''}`;
  const con = t.torneos.flatMap(q => (q.tablas ?? (q.tabla?.length ? [['', q.tabla]] : [])).map(([z, v]) => [q.n + (z && `, ${z}`), v])); $('tabla').hidden = !con.length;
  $('tabla').innerHTML = con.length === 1 ? `<h3>Tabla</h3><p class="de">${t.nueva ? esc(con[0][0]) : ''}</p>${tabla(con[0][1])}` : `<h3>Tablas</h3>${con.map(([n, v]) => `<details open><summary>${esc(n)}</summary>${tabla(v)}</details>`).join('')}`;
  if (con.reduce((s, x) => s + x[1].length, 0) > 28) [...$('tabla').querySelectorAll('details')].slice(1).forEach(d => { d.open = false; }); // si son muchas, queda abierta la primera
  $('plantel').hidden = !t.plantel.length; $('plantel').innerHTML = `<h3>${t.nueva && t.plantel.length < 18 ? `${cuantos(t.plantel.length, 'jugador', 'jugadores')} de ese año</h3><p>Son los que conocemos: el plantel está incompleto.</p>` : `${cuantos(t.plantel.length, 'jugador', 'jugadores')} en el plantel</h3>`}<div class="puestos">${PUESTO.map((p, i) => [p, t.plantel.filter(x => x[1] === i)]).filter(x => x[1].length).map(([p, v]) => `<div><h4>${p}</h4>${v.map(([n]) => `<button type="button" data-n="${esc(alReves(n))}">${esc(alReves(n))}</button>`).join('')}</div>`).join('')}</div>`;
  $('notas').innerHTML = t.notas.map(n => `<p>${esc(n)}</p>`).join(''); $('notas').hidden = !t.notas.length;
  for (const [id, d, n] of [['abajoAntes', -1, 'Volver a'], ['abajoDespues', 1, 'Seguir con']]) { const a = vecino(anio, d); $(id).hidden = !a; $(id).textContent = `${n} ${a && nom(a)}`; }
  marcar();
}
// ---------- las fotos en grande: la de arriba y las de «Más fotos», con flechas (como en historia.html), y los recortes del diario, que además se acercan para leerlos ----------
let fotos = [], diario = [], serie = [], cual = 0;
const lupa = $('lupa'), grande = $('lupaFoto'), marco = grande.closest('figure'), zoom = $('lupaZoom');
function mostrar(i) { cual = (i + serie.length) % serie.length; const x = serie[cual]; acercar(false); grande.src = x.foto; grande.alt = x.pie; $('lupaPie').textContent = x.pie + (x.cr ? ` ${x.cr}.` : ''); $('lupaAntes').hidden = $('lupaDespues').hidden = serie.length < 2; if (serie === diario) new Image().src = serie[(cual + 1) % serie.length].foto; } // el recorte que sigue se va bajando
function ampliar(i, v = fotos) { serie = v; lupa.classList.toggle('lee', v === diario); zoom.hidden = v !== diario; mostrar(i); lupa.showModal(); document.documentElement.style.overflow = 'hidden'; }
function acercar(si, x = .5, y = 0) { // x, y: el punto de la imagen que se tocó, de 0 a 1
  const w = Math.max(grande.naturalWidth * (innerWidth < 640 ? .75 : 1), grande.clientWidth * 1.6); lupa.classList.toggle('cerca', si); grande.style.width = si ? `${w}px` : ''; zoom.setAttribute('aria-pressed', si); zoom.setAttribute('aria-label', si ? 'Ver entero' : 'Acercar para leer');
  if (si) { marco.tabIndex = 0; marco.scrollTo(x * grande.clientWidth - marco.clientWidth / 2, y * grande.clientHeight - marco.clientHeight / 2); } else marco.removeAttribute('tabindex');
}
zoom.onclick = () => acercar(!lupa.classList.contains('cerca'));
grande.onclick = ev => { if (serie !== diario) return; const r = grande.getBoundingClientRect(); acercar(!lupa.classList.contains('cerca'), (ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height); };
$('partidos').addEventListener('click', ev => { const a = ev.target.closest('[data-r]'); if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); ampliar(+a.dataset.r, diario); });
$('mas').addEventListener('click', ev => { const a = ev.target.closest('a[data-i]'); if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); ampliar(+a.dataset.i); });
// los videos: al tocar la miniatura entra el reproductor de YouTube (sin cookies hasta que se da play)
$('videos').addEventListener('click', ev => { const b = ev.target.closest('button[data-yt]'); if (!b) return; const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.yt)}?autoplay=1&rel=0`; f.title = b.getAttribute('aria-label').replace(/^Ver el video: /, ''); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; b.replaceWith(f); });
$('lupaAntes').onclick = () => mostrar(cual - 1); $('lupaDespues').onclick = () => mostrar(cual + 1); $('lupaCerrar').onclick = () => lupa.close();
lupa.onclick = ev => { if (!ev.target.closest('button, img, figcaption')) lupa.close(); };
lupa.onkeydown = ev => { if (document.activeElement === marco) return; if (ev.key === 'ArrowLeft') mostrar(cual - 1); else if (ev.key === 'ArrowRight') mostrar(cual + 1); };
lupa.onclose = () => { document.documentElement.style.overflow = ''; };

function ir(a, { suave = true, url = true } = {}) { if (a === anio) return; anio = a; pintar(); centrar(suave); if (url) history.replaceState(null, '', `#${nom(a)}`); }
$('antes').onclick = () => ir(vecino(anio, -1)); $('despues').onclick = () => ir(vecino(anio, 1));
for (const [id, d] of [['abajoAntes', -1], ['abajoDespues', 1]]) $(id).onclick = () => { ir(vecino(anio, d)); $('hoja').focus({ preventScroll: true }); $('hoja').scrollIntoView({ behavior: 'instant' }); };
const delLink = () => { const a = deNombre(decodeURIComponent(location.hash.slice(1))); return T[a] ? a : a > ANIOS[0] && a < ANIOS.at(-1) ? cercano(a) : 0; };
addEventListener('hashchange', () => { const a = delLink(); if (a) ir(a, { url: false }); });

// ---------- el buscador ----------
function marcar() { // los años de un jugador quedan prendidos en la tira y marcados en la barra
  $('marcas').innerHTML = (jugador?.anios ?? []).map(a => `<i style="left:calc(8px + (100% - 16px)*${(a - ANIOS[0]) / (ANIOS.at(-1) - ANIOS[0])})"></i>`).join('');
  tira.classList.toggle('marca-a', !!jugador); for (const b of tira.children) b.classList.toggle('juega', !!jugador?.anios.includes(+b.dataset.a));
  for (const b of $('plantel').querySelectorAll('[data-n]')) b.setAttribute('aria-pressed', !!jugador && jugador.n === b.dataset.n && jugador.anios.includes(anio));
}
function elegir(j) {
  jugador = j; const caja = $('elegido'); caja.textContent = '';
  if (j) {
    const p = document.createElement('p'), b = document.createElement('button'); p.innerHTML = `<strong>${esc(j.n)}</strong> estuvo en el plantel ${j.anios.length === 1 ? `en ${nom(j.anios[0])}` : `${j.anios.length} temporadas: ${lista(tramos(j.anios))}`}.${j.goles ? ` Hizo ${cuantos(j.goles, 'gol', 'goles')}${j.anios.at(-1) > 1967 ? ' hasta 1967' : ''}, según el libro.` : ''}`;
    b.type = 'button'; b.textContent = 'Borrar'; b.onclick = () => { elegir(null); (dedo.matches ? tramo(anio) : $('busca')).focus({ preventScroll: true }); }; caja.append(p, b);
  }
  marcar();
}
const busca = $('busca'), hallados = $('hallados'); let salen = [];
function tomar(j) { hallados.hidden = true; busca.value = ''; if (!j.anios.includes(anio)) ir(j.anios[0]); elegir(j); }
busca.oninput = () => {
  const q = sinTilde(busca.value.trim()); hallados.hidden = q.length < 2; if (q.length < 2) return; const pal = q.split(/[\s,]+/);
  salen = JUG.filter(j => pal.every(p => j.clave.split(/[\s,]+/).some(c => c.startsWith(p)))); hallados.innerHTML = salen.length ? salen.map((j, i) => `<li><button type="button" data-i="${i}">${esc(j.n)}<span>${nom(j.anios[0])}${j.anios.length > 1 ? `${nom(j.anios[0]).length > 4 || nom(j.anios.at(-1)).length > 4 ? ' a ' : '–'}${nom(j.anios.at(-1))}` : ''}</span></button></li>`).join('') : '<li><p>No tenemos a nadie con ese nombre.</p></li>';
};
hallados.onclick = e => { const b = e.target.closest('button'); if (!b) return; tomar(salen[b.dataset.i]); if (dedo.matches) tramo(anio).focus({ preventScroll: true }); else busca.focus({ preventScroll: true }); };   // en el celular no vuelve al buscador: el teclado taparía lo que se encontró
if (dedo.matches) busca.onfocus = () => setTimeout(() => busca.closest('.buscar').scrollIntoView({ block: 'start', behavior: quieto.matches ? 'auto' : 'smooth' }), 250);   // deja lugar para la lista arriba del teclado
busca.closest('.buscar').addEventListener('keydown', e => {
  if (e.key === 'Escape') { hallados.hidden = true; busca.focus(); return; } if (hallados.hidden) return;
  if (e.key === 'Enter' && e.target === busca && salen.length) { e.preventDefault(); tomar(salen[0]); return; }
  const v = [...hallados.querySelectorAll('button')], i = v.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); v[Math.min(i + 1, v.length - 1)]?.focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? v[i - 1] : busca).focus(); }
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('.buscar')) hallados.hidden = true; });
$('plantel').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; if (b.getAttribute('aria-pressed') === 'true') return elegir(null); elegir(deEseAnio(b.dataset.n)); $('elegido').scrollIntoView({ block: 'center', behavior: quieto.matches ? 'auto' : 'smooth' }); };

ir(delLink() || ANIOS.find(a => !T[a].belgrano), { suave: false, url: false });

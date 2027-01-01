// El tuit de «Un día como hoy»: arma el de la fecha con datos/efemerides.json y lo publica en X por medio de Buffer. Lo corre .github/workflows/tuit.yml.
//   node scripts/tuit.mjs                     muestra los de hoy y mañana, sin publicar; con BUFFER_CLAVE, además prueba la conexión
//   node scripts/tuit.mjs --fecha 2027-11-10  muestra los de otro día
//   node scripts/tuit.mjs --todos             muestra los de todas las efemérides y controla el largo y la imagen
//   node scripts/tuit.mjs --publicar          deja programados en Buffer los de hoy y mañana, cada uno a su hora (hace falta BUFFER_CLAVE)
// Salen todas las del día, una en cada horario de HORAS: primero las escritas a mano y después las de los partidos con la nota de Los Andes o del diario Mendoza (diario: 1, de scripts/efemerides-recortes.mjs). La hora la cumple Buffer, no GitHub:
// el workflow corre varias veces por día porque GitHub a veces saltea corridas, y alcanza con que llegue una entre hoy y ayer. Lo que ya está en Buffer no se repite.
// BUFFER_CANAL (el id) sólo hace falta si en Buffer hay más de una cuenta de X.
import fs from 'fs';
import { nombreTemporada } from '../js/nombre-temporada.js';

const RAIZ = new URL('../', import.meta.url), SITIO = 'https://lacatedralazul.com.ar/', API = process.env.BUFFER_API || 'https://api.buffer.com', LARGO = 280, CIERRE = '#IndependienteRivadavia', CLUB = 'Independiente Rivadavia';
const { BUFFER_CLAVE: clave, BUFFER_CANAL: canalPedido, GITHUB_STEP_SUMMARY: resumen } = process.env;
const args = process.argv.slice(2), publicar = args.includes('--publicar'), iF = args.indexOf('--fecha'), pedida = iF < 0 ? '' : args[iF + 1] ?? '';
// en Argentina, que no cambia la hora en verano. Se usan en este orden: con cuatro o menos en el día salen cada dos horas, hasta las 16:17, y los demás se suman sólo si hacen falta. Si se cambian, cambiar también el README
const HORAS = ['10:17', '12:17', '14:17', '16:17', '18:17', '20:17', '11:17', '13:17', '15:17', '17:17', '19:17', '10:47', '12:47', '14:47', '16:47'], ZONA = '-03:00';
const decir = t => { console.log(t); if (resumen) fs.appendFileSync(resumen, t + '\n\n'); };
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

// X cuenta doble lo que no es alfabeto latino ni puntuación común (los emojis, por ejemplo), y cada link, 23
const largo = t => [...t.replace(/https:\/\/\S+/g, '·'.repeat(23))].reduce((n, c) => { const k = c.codePointAt(0); return n + (k <= 4351 || (k >= 8192 && k <= 8205) || (k >= 8208 && k <= 8223) || (k >= 8242 && k <= 8247) ? 1 : 2); }, 0);
const imagen = e => e.foto ?? `camisetas/tuit/${e.ropa}.jpg`;
// «Los Andes, 3 de mayo de 1976.» y, si la nota salió en los dos, «Los Andes y Diario Mendoza, 3 de mayo de 1976.»
const creditos = pie => { const v = [...pie.matchAll(/». ((?:Los Andes|Diario Mendoza)), (\d+ de \S+ de \d{4})\./g)].map(x => x.slice(1)); return v.length < 2 ? pie.slice(pie.lastIndexOf('». ') + 3) : v[0][1] === v[1][1] ? `${v[0][0]} y ${v[1][0]}, ${v[0][1]}.` : `${v.map(x => x.join(', ')).join('; ')}.`; };
// `otras`: más fotos sólo para el tuit (X muestra hasta cuatro), y `pie_tuit`, el epígrafe que las nombra a todas; el almanaque usa `foto` y `pie`
const imagenes = e => [imagen(e), ...(e.otras ?? [])], epigrafe = e => e.pie_tuit ?? e.pie;
// el mismo destino que el botón del almanaque de la portada (js/almanaque.js)
const enlace = (e, hay) => e.y ? `${hay ? 'Toda la temporada' : `La temporada ${nombreTemporada(e.y)}`}: ${SITIO}temporadas.html#${e.y}` : e.cap ? `La historia: ${SITIO}historia.html#e${e.cap}` : e.ropa ? `La camiseta: ${SITIO}camisetas.html#c${e.ropa}` : '';

// cómo le fue en la temporada del link, con las mismas cuentas que la hoja de temporadas.html (js/temporadas.js)
const leer = f => JSON.parse(fs.readFileSync(new URL(`datos/${f}.json`, RAIZ)));
const T = (() => { const l = leer('temporadas-1913-1967'), n = leer('temporadas-1968-2026'), t = { ...l.temporadas }; for (const [a, v] of Object.entries(n.temporadas)) t[a] = { ...v, nueva: 1 }; return t; })();
const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`, lista = v => v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' y ' + v.at(-1);
function puesto(t, a) {
  if (t.puesto) return t.puesto;
  if (t.ganados.length === 2) return 'Campeón de la liga y de la copa';
  if (t.ganados.includes('liga')) return a === 1916 ? 'Campeón por decisión de la Federación' : 'Campeón de la liga';
  return a === 1921 ? 'Torneo suspendido' : a === 1942 ? 'Se retiró del torneo' : a === 1943 ? 'No participó' : t.pos ? `Terminó ${t.pos}º en la liga` : '';
}
function numeros(t) {
  const [g, e, p, gf, gc] = t.r ?? [0, 0, 0], n = g + e + p; if (!n) return '';
  const v = [g && cuantos(g, 'ganado', 'ganados'), e && cuantos(e, 'empatado', 'empatados'), p && cuantos(p, 'perdido', 'perdidos')].filter(Boolean);
  const fuera = t.torneos.filter(q => q.p[0][7]); // los amistosos y la Liga de los juveniles no se cuentan
  return `${!t.nueva ? 'En la liga' : fuera.length ? `Sin contar ${[fuera.some(q => q.juveniles) && 'la Liga de los juveniles', fuera.some(q => !q.juveniles) && 'los amistosos'].filter(Boolean).join(' ni ')}` : t.torneos.length > 1 ? 'Entre todos los torneos' : 'En el torneo'} jugó ${cuantos(n, 'partido', 'partidos')}: ${lista(v)}. Hizo ${cuantos(gf, 'gol', 'goles')} y le hicieron ${gc}.`;
}
// de lo más completo a lo más corto: el puesto y los números, el puesto con ganados, empatados y perdidos, sólo el puesto, nada
function temporada(e) {
  const t = e.y && T[e.y], p = t && puesto(t, e.y); if (!p) return [];
  const n = numeros(t), cab = `📊 La temporada ${nombreTemporada(e.y)}: ${p[0].toLowerCase()}${p.slice(1)}.`;
  return n ? [`${cab} ${n}`, `${cab} ${n.replace(/ Hizo .*/, '')}`, `${cab.slice(0, -1)}, con ${n.replace(/.*partidos?: |\. Hizo .*/g, '')}.`, cab] : [cab];
}

// Los partidos con la nota del diario: «Un día como hoy de 1980, Independiente Rivadavia enfrentaba a … por la fecha …», cómo salió, el título del diario, la temporada y el link.
// De lo que se puede sumar, va lo que más llena el tuit: primero que entre el título de la nota y, con eso, lo más largo. El crédito y el link van siempre.
function textoPartido(e) {
  const arma = (x, pie, d, link, fin) => `🔵 Un día como hoy de ${e.a}, ${CLUB} ${e.abre}.\n\n${x}\n\n📰 ${pie}${d && `\n\n${d}`}\n\n${link}${fin ? `\n\n${CIERRE}` : ''}`;
  const tit = `${e.t}${/[.!?]$/.test(e.t) ? '' : '.'}`, credito = creditos(e.pie), link = enlace(e), solo = link.slice(link.indexOf('https:')), prueba = [];
  for (const x of e.diario ? [e.x] : [`${tit} ${e.x}`, `${tit} ${e.res}`, e.x, e.res]) for (const pie of [e.pie, credito]) prueba.push(...[...temporada(e), ''].flatMap(d => [1, 0].map(fin => arma(x, pie, d, enlace(e, d), fin))).concat(arma(x, pie, '', solo, 0)).sort((p, q) => largo(q) - largo(p)));
  const v = (e.res ?? e.x).split(/(?<=\.) (?=\p{Lu})/u); for (let k = v.length - 1; k; k--) prueba.push(arma(v.slice(0, k).join(' '), credito, '', solo, 0)); // si ni así entra, se sacan las últimas oraciones
  const t = prueba.find(q => largo(q) <= LARGO); if (!t) throw new Error(`No entra en ${LARGO}: ${e.d}/${e.m}/${e.a}`); return t;
}
function texto(e) {
  if (e.abre) return textoPartido(e);
  // el nombre del club va siempre, arriba, para que el tuit salga al buscarlo en X (el hashtag solo no alcanza y a veces no entra)
  const base = `🔵 ${CLUB} · Un día como hoy, en ${e.a}\n\n${e.t}${/[.!?]$/.test(e.t) ? '' : '.'} ${e.x}`;
  // el epígrafe va siempre, porque la camiseta puede ser de otro año y hay fotos que piden el crédito, y el link también. Si no entra todo,
  // primero se saca el cierre y se va achicando la temporada, y si no, sólo la primera oración del epígrafe y la última, que es el crédito; lo último que se saca es el link
  const pieT = epigrafe(e), v = pieT.split(/(?<=\.) (?=\S)/), corto = v.length > 2 ? `${v[0]} ${v.at(-1)}` : pieT;
  const link = enlace(e), solo = link.slice(link.indexOf('https:')); // sin el rótulo, para cuando no entra
  const prueba = [];
  const ts = temporada(e); if (ts.length) prueba.push([ts[0], pieT, 1, enlace(e, 1)]); // el cierre sólo si entra todo: el nombre ya está arriba
  for (const d of ts) prueba.push([d, pieT, 0, enlace(e, 1)]);
  prueba.push(...[[pieT, 1, link], [pieT, 0, link], [corto, 1, link], [corto, 0, link], [v.at(-1), 1, link], [v.at(-1), 0, link], [v.at(-1), 0, solo], [v.at(-1), 0, '']].map(x => ['', ...x]));
  for (const [d, pie, fin, l] of prueba) { const t = `${base}\n\n${e.foto ? (e.otras?.length ? 'Fotos: ' : 'Foto: ') : ''}${pie}${d && `\n\n${d}`}${l && `\n\n${l}`}${fin ? `\n\n${CIERRE}` : ''}`; if (largo(t) <= LARGO) return t; }
  throw new Error(`No entra en ${LARGO}: ${e.d}/${e.m}/${e.a}`);
}
// La respuesta, debajo del tuit, con los once. `formo` (el número de la formación en la temporada de la efeméride, contando desde 1) dice que es la del
// partido de ese día: «Formaron así». Si no, y la foto es de un equipo, va una formación de la temporada con el partido del que es, porque la foto
// casi nunca es de ese partido. Sin formación en la temporada, los nombres del epígrafe de la foto. Si no hay ninguna de las tres, no hay respuesta.
const FOTO_EQUIPO = /equipo|formaci[oó]n|plantel|campe[oó]n|refuerzos|minip[oó]ster|juntos|Arriba:|De izquierda a derecha/i; // en el epígrafe, sin los títulos entre comillas («El campeón del pueblo»)
const NOMBRES = /(?:Arriba|De izquierda a derecha|Parados|Sentados)[:,][\s\S]*/;
const fotos = new Map; // foto -> [temporada, epígrafe], de las hojas de temporadas.html
for (const [a, t] of Object.entries(T)) for (const f of [t.foto, ...(t.fotos ?? []), ...(t.equipos ?? [])]) if (f?.foto && !fotos.has(f.foto)) fotos.set(f.foto, [+a, f.pie ?? '']);
// los once, de atrás para adelante y de derecha a izquierda, como los da js/temporadas.js: una línea nueva donde hay un salto en la cancha
function lineas(once) {
  const v = [...once].sort((p, q) => p[1] - q[1]), g = [];
  for (const j of v) { const u = g.at(-1); if (u && j[1] - u.at(-1)[1] < .1) u.push(j); else g.push([j]); }
  return g.map(l => l.sort((p, q) => q[2] - p[2]).map(j => j[0]).join(', ')).join('; ') + '.';
}
function respuesta(e) {
  const a = e.y ?? e.a, t = T[a], eq = (t?.equipos ?? []).filter(f => f.once?.length), dt = f => f.dt ? `\nDT: ${f.dt}.` : '';
  const prueba = [];
  if (e.formo) {
    const f = eq[e.formo - 1]; if (!f) throw new Error(`${e.d}/${e.m}/${e.a}: la temporada ${a} no tiene la formación ${e.formo}`);
    prueba.push(`Formaron así:\n${lineas(f.once)}${dt(f)}`, `Formaron así:\n${lineas(f.once)}`);
  } else {
    if (!e.foto) return '';
    const [af, pf = ''] = fotos.get(e.foto) ?? [];
    if (!FOTO_EQUIPO.test(`${e.pie} ${pf}`.replace(/«[^»]*»/g, ''))) return '';
    if (eq.length) {
      const f = eq.find(x => x.foto === e.foto) ?? eq[0], cab = `Una formación de ${nombreTemporada(a)}:\n${lineas(f.once)}`;
      prueba.push(`${cab}${dt(f)}\n\n${f.nota}`, `${cab}\n\n${f.nota}`, `${cab}${dt(f)}`, cab);
    } else {
      const pie = [pf, e.pie].find(x => NOMBRES.test(x)); if (!pie) return '';
      const n = pie.match(NOMBRES)[0].trim(), antes = pie.slice(0, pie.indexOf(n)).trim(), cab = `Una formación de ${nombreTemporada(af ?? a)}, la de la foto:\n${n}`;
      prueba.push(antes ? `${cab}\n\n${antes}` : cab, cab);
    }
  }
  const r = prueba.find(x => largo(x) <= LARGO); if (!r) throw new Error(`No entra la respuesta en ${LARGO}: ${e.d}/${e.m}/${e.a}`);
  return r;
}
function delDia(todas, fecha) { // todas las del día, cada una con su hora. Cuál va primero cambia con el año
  const [y, m, d] = fecha.split('-').map(Number), v = todas.filter(e => e.d === d && e.m === m && e.a < y), rotar = q => q.map((_, i) => q[(y + i) % q.length]);
  const orden = [...rotar(v.filter(e => !e.diario)), ...rotar(v.filter(e => e.diario))], horas = HORAS.slice(0, orden.length).sort();
  if (orden.length > HORAS.length) throw new Error(`El ${fecha} tiene ${orden.length} efemérides y hay ${HORAS.length} horarios: sumar en HORAS`);
  return orden.map((e, i) => ({ fecha, h: horas[i], e }));
}

const q = JSON.stringify; // un texto de JSON también vale como texto de GraphQL
async function buffer(query) {
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${clave}` }, body: q({ query }), signal: AbortSignal.timeout(30000) });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || j.errors?.length) throw new Error(`Buffer respondió ${r.status}: ${j?.errors?.map(e => e.message).join('; ') ?? 'sin detalle'}${r.status === 401 ? ' (la clave no sirve o venció)' : ''}`);
  return j.data;
}
async function canal() {
  const { account } = await buffer('query { account { organizations { id name } } }'), v = [];
  for (const o of account.organizations) v.push(...(await buffer(`query { channels(input: { organizationId: ${q(o.id)} }) { id name service } }`)).channels);
  const x = v.filter(c => /^(twitter|x)$/i.test(c.service) && (!canalPedido || c.id === canalPedido));
  if (x.length !== 1) throw new Error(x.length ? `En Buffer hay ${x.length} cuentas de X. Poné en BUFFER_CANAL el id de una: ${x.map(c => `${c.name} = ${c.id}`).join(', ')}` : `No encontré la cuenta de X en Buffer. Conectadas: ${v.map(c => `${c.name} (${c.service})`).join(', ') || 'ninguna'}`);
  return x[0];
}

async function main() {
  const todas = leer('efemerides');
  if (args.includes('--todos')) {
    let mal = 0;
    for (const e of todas) { const t = texto(e), falta = imagenes(e).some(i => !fs.existsSync(new URL(i, RAIZ))); mal += falta; const r = respuesta(e); console.log(`${falta ? 'FALTA LA IMAGEN ' : ''}[${largo(t)}] ${imagenes(e).join(' ')}\n${t}\n${r && `\n↳ Respuesta [${largo(r)}]:\n${r}\n`}`); }
    console.log(`${todas.length} tuits, ${mal} sin imagen`); process.exitCode = mal ? 1 : 0; return;
  }
  if (pedida && (!/^\d{4}-\d\d-\d\d$/.test(pedida) || isNaN(Date.parse(pedida)))) throw new Error('La fecha va como 2027-11-10');
  if (publicar && pedida) throw new Error('Con «publicar» no va la fecha: se programan los de hoy y mañana, cada uno en su día, porque dicen «Un día como hoy»');
  if (publicar && !clave) throw new Error('Falta BUFFER_CLAVE');
  const manana = new Date(Date.parse(`${hoy}T12:00:00Z`) + 864e5).toISOString().slice(0, 10), fechas = pedida ? [pedida] : [hoy, manana], tuits = [];
  for (const fecha of fechas) {
    const v = delDia(todas, fecha);
    if (!v.length) decir(`No hay ninguna efeméride para el ${fecha}: ese día no sale ningún tuit.`);
    tuits.push(...v);
  }
  for (const { fecha, h, e } of tuits) decir(`Tuit del ${fecha} a las ${h} (${largo(texto(e))} de ${LARGO}):\n\n${texto(e)}\n\n${e.otras?.length ? 'Imágenes' : 'Imagen'}: ${imagenes(e).map(i => SITIO + i).join(' ')}${respuesta(e) && `\n\nAbajo, como respuesta (${largo(respuesta(e))} de ${LARGO}):\n\n${respuesta(e)}`}`);
  if (!publicar) { if (clave) decir(`Conexión con Buffer: bien. Cuenta de X: ${(await canal()).name}.`); decir('Es una prueba: no se publicó nada.'); return; }
  if (!tuits.length) return;
  const c = await canal(); let tarde = 0, mal = 0;
  for (const { fecha, h, e } of tuits) {
    // si GitHub corrió tan tarde que la hora ya pasó, sale en un rato, de a uno cada diez minutos
    let cuando = new Date(`${fecha}T${h}:00${ZONA}`); const ya = Date.now() + 5 * 60000;
    if (cuando < ya) cuando = new Date(ya + tarde++ * 10 * 60000);
    const urls = imagenes(e).map(i => SITIO + i); let falta = '';
    for (const url of urls) { const foto = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(30000) }); if (!foto.ok) { falta = `(${foto.status}): ${url}`; break; } }
    if (falta) { decir(`Error: una imagen del ${fecha} a las ${h} no está en el sitio ${falta}`); mal++; continue; }
    // con respuesta va como hilo: Buffer publica el primero con la foto y el segundo abajo, como respuesta. Si Buffer no acepta el hilo, sale el tuit solo
    const fotosB = `[${urls.map(url => `{ image: { url: ${q(url)} } }`).join(', ')}]`, abajo = respuesta(e);
    const crear = hilo => buffer(`mutation {
    createPost(input: { text: ${q(texto(e))}, channelId: ${q(c.id)}, schedulingType: automatic, mode: customScheduled, dueAt: ${q(cuando.toISOString())}, assets: ${fotosB}${hilo ? `, metadata: { twitter: { thread: [{ text: ${q(texto(e))}, assets: ${fotosB} }, { text: ${q(abajo)} }] } }` : ''} }) { __typename ... on PostActionSuccess { post { id } } ... on MutationError { message } }
  }`);
    let { createPost: r } = await crear(!!abajo).catch(x => { if (!abajo) throw x; return { createPost: { message: x.message } }; });
    if (abajo && !r?.post && !/same content/i.test(r?.message ?? '')) { decir(`Buffer no aceptó el hilo del ${fecha} a las ${h} (${r?.message ?? 'sin detalle'}): sale el tuit sin la respuesta.`); ({ createPost: r } = await crear(false)); }
    const hora = cuando.toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    if (r?.post) decir(`Programado en Buffer para el ${hora.replace(', ', ' a las ')}, en ${c.name}.`);
    // si el workflow corre dos veces el mismo día, Buffer no acepta el repetido: ya estaba programado
    else if (/same content/i.test(r?.message ?? '')) decir(`El del ${fecha} a las ${h} ya estaba en Buffer: no se programó de nuevo.`);
    // el plan gratis guarda diez por cuenta: lo que no entra (el 25 de mayo y pocos días más) lo programa otra corrida, cuando ya salieron algunos
    else if (/limit/i.test(r?.message ?? '') && !/character/i.test(r.message)) decir(`Buffer tiene la cola llena: el del ${fecha} a las ${h}, si no estaba, lo programa la próxima corrida (${r.message}).`);
    else { decir(`Error: Buffer no aceptó el del ${fecha} a las ${h}: ${r?.message ?? r?.__typename ?? 'sin detalle'}`); mal++; }
  }
  if (mal) process.exitCode = 1;
}
main().catch(e => { decir(`Error: ${e.message}`); process.exitCode = 1; });

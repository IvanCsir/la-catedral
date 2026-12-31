// Arma datos/album.json (el álbum de figuritas, año por año) y supabase/figuritas.sql (las figuritas que el servidor puede sortear).
//
//   node scripts/generar-album.mjs
//
// Cada año tiene las fotos del equipo, los jugadores que estuvieron en el plantel y tienen foto (fotos-album/jugadores.json),
// la camiseta titular y algunos momentos de «Un día como hoy» con foto propia. Los años con menos fotos tienen menos figuritas.
// Adelante van dos hojas de especiales (ídolos, y joyas y hazañas), con dibujo propio: scripts/album/especiales.mjs.
// Cada vez que cambia el álbum hay que correrlo y ejecutar supabase/figuritas.sql en Supabase (SQL Editor).
import { readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const RAIZ = path.resolve(import.meta.dirname, '..');
const leer = async f => JSON.parse(await readFile(path.join(RAIZ, f), 'utf8'));
const existe = f => access(path.join(RAIZ, f)).then(() => true, () => false);

// Los planteles de cada año: copa-datos.js (D.anios hasta 1967, D.carreras desde 1968, como js/jugadores.js)
const ctx = { window: {} };
vm.runInNewContext((await readFile(path.join(RAIZ, 'copa-datos.js'), 'utf8')).replace(/^\uFEFF/, ''), ctx);
const C = ctx.window.COPA_DATOS;
const A = await leer('fotos-album/jugadores.json');
const T = { ...(await leer('datos/temporadas-1913-1967.json')).temporadas, ...(await leer('datos/temporadas-1968-2026.json')).temporadas };
const EQ = await leer('fotos-album/equipos/equipos.json');
const EF = (await leer('datos/efemerides.json')).filter(e => !e.diario).map(e => e.abre ? { ...e, foto: undefined, ...e.antes } : e); // sin las notas de Los Andes: las que ya estaban siguen con la foto de antes
const ropa = [...(await leer('camisetas/camisetas.json')).camisetas, ...(await leer('camisetas/historicas.json')).camisetas];

const conFoto = Object.fromEntries(A.jugadores.filter(j => j.foto).map(j => [j.id, j]));
const clave = s => s.replace(/\.[a-z]+$/, '').split('/').pop().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
const fechaDe = (a, m, d) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const nombreLibro = s => s.includes(', ') ? s.split(', ').reverse().join(' ') : s; // «Fernández, Domingo» -> «Domingo Fernández»
const POR = { liga: 'Liga Mendocina', provincial: 'Torneo Provincial', regional: 'Torneo Regional', ascenso: 'Ascenso', copa: 'Copa' };
// Fotos guardadas que no van como foto del equipo: otro club, veteranos, inferiores, o la misma toma que ya está
const FUERA = new Set(['1909-belgrano.webp', '1917-quinta-division.webp', '1945-veteranos.webp', '1975-12-15-veteranos.webp', '1976-05-25-los-andes.webp', '1953-equipo-color.webp']);
const EN_LUGAR = { 'historia/club/equipo-1968.webp': 'fotos-album/equipos/1968-equipo-color.webp' }; // la misma toma, más grande
const MAX_EQUIPOS = 3, MAX_MOMENTOS = 3, CHICA = 320;
// La foto de cada temporada desde 1968 no siempre es del equipo: ésas van como momento, con este título
const MOMENTO = {
  'historia/club/carlovich-1976.webp': 'El Trinche Carlovich', 'historia/club/river-1982.webp': 'Con River en el Nacional',
  'historia/club/aldosivi-1996.webp': 'Con Aldosivi en Mar del Plata', 'historia/club/ascenso-2007.webp': 'El festejo del ascenso',
  'historia/club/ortega-2009.webp': 'Ariel Ortega', 'historia/club/union-2010.webp': 'Bajo la lluvia, con Unión',
  'historia/club/norte-2011.webp': 'La Popular Norte', 'historia/club/river-2011.webp': 'Con River en la B Nacional',
  'historia/club/centenario-2013.webp': 'La marcha de los cien años', 'historia/club/festejo-2024.webp': 'Un gol en Primera',
  'historia/club/copa-2025.webp': 'La Copa Argentina',
};
const REPETIDO = new Set(['1954-j-273765356']); // J. M. García: casi seguro el mismo M. García que ya está en ese año, con la misma foto
const enEquipo = new Set(); // todas las fotos que ya son de un equipo, de cualquier año: no se repiten como momento

const jugadores = {}, fuentes = {}, paginas = [], momentoUsado = new Set();
for (const a of Object.keys(T).map(Number).sort((x, y) => x - y)) {
  const t = T[a], figus = [], usadas = new Set();
  // ---- Las fotos del equipo ----
  const fotos = [];
  for (const e of t.equipos ?? []) if (e.foto) fotos.push({ foto: e.foto, w: e.w, h: e.h, pie: e.pie, de: e.cr });
  if (t.foto?.foto && !MOMENTO[t.foto.foto]) fotos.push({ foto: t.foto.foto, w: t.foto.w, h: t.foto.h, pie: t.foto.pie });
  for (const e of EQ) {
    if (FUERA.has(e.archivo) || +e.fecha.slice(0, 4) !== a) continue;
    const f = `fotos-album/equipos/${e.archivo}`;
    if (Object.values(EN_LUGAR).includes(f)) continue;
    fotos.push({ foto: f, w: e.w, h: e.h, pie: e.epigrafe ?? '', de: e.fuente });
  }
  for (const f of fotos) if (EN_LUGAR[f.foto]) { const o = EQ.find(e => `fotos-album/equipos/${e.archivo}` === EN_LUGAR[f.foto]); Object.assign(f, { foto: EN_LUGAR[f.foto], w: o.w, h: o.h, de: o.fuente }); }
  const buenas = fotos.filter(f => f.w >= CHICA), equipo = (buenas.length ? buenas : fotos).filter(f => !usadas.has(f.foto) && usadas.add(f.foto)).slice(0, MAX_EQUIPOS);
  for (const f of equipo) enEquipo.add(f.foto);
  const gano = (t.ganados ?? []).length > 0;
  equipo.forEach((f, i) => figus.push({ k: `e${clave(f.foto)}`, foto: f.foto, w: f.w, h: f.h, t: i ? 'Otra foto del equipo' : gano ? 'El equipo campeón' : `El equipo de ${a}`, pie: f.pie || '', ...(f.de ? { de: f.de } : {}), ...(i === 0 && gano ? { gano: 1 } : {}) }));

  // ---- Momentos: la foto de la temporada que no es del equipo, y los de «Un día como hoy» con foto propia ----
  if (t.foto && MOMENTO[t.foto.foto] && !momentoUsado.has(t.foto.foto)) {
    momentoUsado.add(t.foto.foto);
    figus.push({ k: `p${clave(t.foto.foto)}`, foto: t.foto.foto, w: t.foto.w, h: t.foto.h, t: MOMENTO[t.foto.foto], pie: t.foto.pie });
  }
  const momentos = EF.filter(e => e.foto && (e.y ?? e.a) === a).sort((x, y) => (x.a - y.a) || (x.m - y.m) || (x.d - y.d));
  for (const e of momentos) {
    if (figus.filter(f => f.k[0] === 'p').length >= MAX_MOMENTOS) break;
    if (enEquipo.has(e.foto) || momentoUsado.has(e.foto) || Object.values(EN_LUGAR).includes(e.foto) || EN_LUGAR[e.foto] || T[e.y ?? e.a]?.equipos?.some(q => q.foto === e.foto)) continue;
    momentoUsado.add(e.foto);
    figus.push({ k: `p${clave(e.foto)}`, foto: e.foto, w: e.w, h: e.h, t: e.t, x: e.x, f: fechaDe(e.a, e.m, e.d), pie: e.pie || '' });
  }

  // ---- La camiseta titular ----
  const temp = k => k.t.length > 4 ? +k.t.slice(0, 4) + 1 : +k.t;
  for (const k of ropa) if (/^Titular/.test(k.tipo) && !k.fuera && !k.antecedente && temp(k) === a && await existe(`camisetas/3d/${k.id}.webp`) && !figus.some(f => f.k[0] === 'r'))
    figus.push({ k: `r${k.id}`, t: k.t });

  // ---- Los jugadores del plantel que tienen foto ----
  const plantel = a < 1968 ? (C.anios[a] ?? []).map(([id, pos, pj, g, gl]) => ({ id, pos, pj, g: (g ?? 0) + (gl ?? 0) })) : (C.carreras[a] ?? []).map(([id, pos, pj, g]) => ({ id, pos, pj, g }));
  const vistos = new Set();
  const jj = plantel.filter(p => conFoto[p.id] && !REPETIDO.has(`${a}-j${p.id}`) && !vistos.has(p.id) && vistos.add(p.id))
    .sort((x, y) => (y.pj ?? -1) - (x.pj ?? -1) || (y.g ?? 0) - (x.g ?? 0) || conFoto[x.id].n.localeCompare(conFoto[y.id].n, 'es'));
  for (const p of jj) {
    const j = conFoto[p.id];
    jugadores[p.id] ??= [j.n, j.puesto ?? p.pos ?? '', `fotos-album/${j.foto}`, j.fuente, j.h];
    fuentes[j.fuente] = 1;
    figus.push({ k: `j${p.id}`, ...(p.pj != null ? { pj: p.pj } : {}), ...(p.g ? { g: p.g } : {}) });
  }
  if (!figus.length) continue;

  // ---- La página ----
  const copas = !gano ? [] : a >= 1968 ? [t.puesto] : t.ganados.map(g => g === 'copa' ? (t.torneos?.find(q => /copa/i.test(q.n))?.n ?? 'Copa') : POR[g] ?? g);
  const gol = t.goles?.[0];
  paginas.push({ a, lema: t.titulo, texto: t.res, copas, ...(t.r ? { n: t.r.slice(0, 3) } : {}), ...(gol ? { gol: [nombreLibro(gol[0]), gol[1]] } : {}), figus });
}

// ---- Las especiales ----
const A_ = (a, b) => a === b ? `${a}` : b === a + 1 ? `${a} y ${b}` : `${a} a ${b}`;
function idolo(k, id, t, x, de) {
  const suyas = paginas.flatMap(p => p.figus.filter(f => f.k === `j${id}`).map(f => ({ a: p.a, ...f }))), j = conFoto[id];
  if (!suyas.length) throw new Error(`el ídolo ${t} no está en el álbum`);
  const suma = q => suyas.reduce((s, f) => s + (f[q] ?? 0), 0);
  return { k: `x${k}`, t, s: suyas.length === 3 ? `${suyas[0].a}, ${suyas[1].a} y ${suyas[2].a}` : A_(suyas[0].a, suyas.at(-1).a), x: x.replace('{g}', suma('g')).replace('{pj}', suma('pj')), foto: `album-img/esp/${k}.webp`, de: de ?? A.fuentes[j.fuente].txt, l: [`temporadas.html#${suyas[0].a}`, `Su primera temporada, ${suyas[0].a}`] };
}
const LIBRO = '«El campeón del pueblo», de Cristian Minich';
const cosa = (k, t, s, x, de, l) => ({ k: `x${k}`, t, s, x, foto: `album-img/esp/${k}.webp`, ...(de ? { de } : {}), l });
const anio = (a, h = `La temporada ${a}, partido por partido`) => [`temporadas.html#${a}`, h];
const especiales = [
  { a: 'idolos', corto: 'Ídolos', lema: 'Los ídolos', texto: 'Quince que hicieron grande a la Lepra, de los primeros años a la Copa Argentina.', figus: [
    idolo('aguero', -17706000, 'Isaac Agüero', 'Estuvo desde el primer equipo, el de 1913. Hizo {g} goles con la camiseta tricolor.'),
    idolo('andia', -43965439, 'Andrés Andía', 'Hizo {g} goles, y uno valió un título: el 1 a 0 a Gimnasia en la final del torneo de 1918.'),
    idolo('gonzalez', -1229683873, 'Vicente González', 'Hizo {g} goles en cinco temporadas, las primeras en el Stadium del parque.'),
    idolo('vazquez', -993663133, 'Ernesto Vázquez', 'Hizo {g} goles entre 1929 y 1937.'),
    idolo('flores', -1036161850, 'Desiderio Flores', 'Hizo {g} goles entre 1936 y 1942.'),
    idolo('fernandez', -1420618733, 'Domingo Fernández', 'Le bastaron dos temporadas para hacer {g} goles. En la primera, la de 1938, salió campeón.'),
    idolo('braconi', -1409131482, 'Orlando Braconi', 'Hizo {g} goles. Fue delantero del tricampeón, con Roberto López y Osvaldo Aliendro.'),
    idolo('lopez', -252841216, 'Roberto «Arbolito» López', 'El que más goles hizo en la Lepra: {g}. Con dos suyos se ganaron las finales de 1967.', `${LIBRO}`),
    idolo('cortez', -1764101967, 'Luis «Conejo» Cortez', 'Volante. Fue el capitán la tarde de 1966 en que vino la Unión Soviética.', 'Diario UNO, equipo de 1968'),
    idolo('vergara', -605191199, 'Antonio Vergara', 'Doce temporadas seguidas en el club, con los Nacionales en el medio.'),
    idolo('memoli', -1985820023, 'Hugo «Gringo» Mémoli', 'Capitán. Jugó cinco Nacionales, fue a River y volvió. Una platea del Gargantini lleva su nombre.'),
    idolo('carlovich', -1864522888, 'Tomás «Trinche» Carlovich', 'Con él en el equipo se ganó la liga de 1976. Volvió en 1979.', 'El Gráfico'),
    idolo('delbosco', -872014248, 'Claudio Del Bosco', 'Hizo {g} goles. Con dos suyos a Villa Mitre se consiguió el primer ascenso a la B Nacional.'),
    idolo('caballero', 87835, 'Diego Caballero', 'Jugó {pj} partidos e hizo {g} goles entre 2008 y 2014.'),
    idolo('arce', 970518, 'Álex Arce', 'Hizo {g} goles en {pj} partidos. Ascendió a Primera en 2023 y volvió para ganar la Copa Argentina.'),
  ] },
  { a: 'joyas', corto: 'Joyas', lema: 'Joyas y hazañas', texto: 'Lo que nos hace ser la Lepra, y los días que no se olvidan.', figus: [
    cosa('escudo', 'El escudo', 'Con la estrella', 'La estrella es por la Copa Argentina de 2025.', null, ['historia.html', 'La historia del club']),
    cosa('tricolor', 'La primera camiseta', '1913', 'Rayas finas verdes, bordó y blancas. El azul llegó en 1919.', null, ['camisetas.html#c232626', 'Verla en 3D']),
    cosa('bautista', 'Bautista Gargantini', 'El que le da nombre', 'Presidente del club y vicegobernador. En 1922 pidió el terreno del parque para la cancha.', LIBRO, ['historia.html#e1922', 'Un pedazo del parque']),
    cosa('estadio', 'El Gargantini', 'Desde 1925', 'La cancha del parque, desde el aire, en 1933.', 'La Libertad, 26 de junio de 1933. Gentileza Rubén Lloveras', ['estadio.html', 'Recorrer la cancha']),
    cosa('himno', 'La marcha de Los Azules', '1958', 'La Jazz Casino la tocó en los carnavales de 1958 y quedó como himno del club.', LIBRO, ['historia.html', 'Escucharla en la historia del club']),
    cosa('trofeo', 'La Copa Argentina', '2025', 'Se ganó sin perder un partido, con tres series por penales.', null, anio(2025)),
    cosa('gira', 'La gira por América', '1937', 'México, Costa Rica, El Salvador, Colombia y Venezuela.', LIBRO, anio(1937)),
    cosa('ultima', 'El gol de la última jugada', '1967', 'Arbolito López lo hizo contra Godoy Cruz, forzó las finales con San Martín y terminó en título. La foto es del festejo.', `${LIBRO}. Los Andes, 24 de noviembre de 1967`, anio(1967)),
    cosa('nacionales', 'Los Nacionales', '1968 a 1982', 'Las seis veces que la Lepra jugó el Nacional con los grandes. El equipo es de esa época; no sabemos de qué año.', null, anio(1968)),
    cosa('ascenso1999', 'El primer ascenso', '27 de junio de 1999', '2 a 0 a Villa Mitre, con dos goles de Del Bosco, y a la B Nacional.', 'Los Andes', anio(1999)),
    cosa('ascenso2007', 'El ascenso por penales', '5 de julio de 2007', 'Aranda hizo el 2 a 1 a un minuto del final, y Vivaldo atajó dos penales.', null, anio(2007)),
    cosa('ascenso2023', '¡A Primera!', '29 de octubre de 2023', '2 a 0 a Almirante Brown en el alargue, en Córdoba, con goles de Sánchez y Ramis.', null, anio(2023)),
    cosa('copa', 'Campeones de la Copa', '5 de noviembre de 2025', '2 a 2 con Argentinos Juniors y 5 a 3 en los penales.', null, anio(2025)),
    cosa('maracana', 'Victoria en el Maracaná', '15 de abril de 2026', '2 a 1 a Fluminense en la primera Libertadores, con goles de Sartori y Arce.', null, anio(2026)),
    cosa('clasico', 'Cinco en el clásico', '26 de abril de 2026', '5 a 1 a Gimnasia en el Gargantini, el primer clásico en Primera desde 1982.', null, anio(2026)),
  ] },
];
for (const f of especiales.flatMap(p => p.figus)) if (!await existe(f.foto)) throw new Error(`falta ${f.foto}`);

const creditos = Object.fromEntries(Object.keys(fuentes).sort().map(k => [k, [A.fuentes[k]?.txt ?? k, A.fuentes[k]?.url ?? null]]));
const D = { fuente: 'Temporadas: «El campeón del pueblo», de Cristian Minich (1913-1967), y RSSSF (desde 1968). Fotos: ver cada figurita.', jugadores, creditos, especiales, paginas };
await writeFile(path.join(RAIZ, 'datos', 'album.json'), JSON.stringify(D) + '\n');

// ---- El catálogo para Supabase ----
const ids = [...especiales, ...paginas].flatMap(p => p.figus.map(f => `${p.a}-${f.k}`));
if (new Set(ids).size !== ids.length || ids.some(k => !/^[\w-]+$/.test(k))) throw new Error('hay claves repetidas o raras');
const renglones = [];
for (let i = 0; i < ids.length; i += 12) renglones.push(ids.slice(i, i + 12).join(' '));
await writeFile(path.join(RAIZ, 'supabase', 'figuritas.sql'), `-- Generado por scripts/generar-album.mjs: ${ids.length} figuritas. No editar a mano.
begin;
create temp table catalogo on commit drop as select regexp_split_to_table($$${renglones.join('\n')}$$, '\\s+') as id;
insert into public.figuritas (id) select id from catalogo on conflict (id) do update set fuera = false;
update public.figuritas f set fuera = true where not exists (select 1 from catalogo c where c.id = f.id);
commit;
`);
const por = t => paginas.reduce((s, p) => s + p.figus.filter(f => f.k[0] === t).length, 0);
console.log(`${paginas.length} años, ${ids.length} figuritas: ${por('e')} de equipos, ${por('j')} de jugadores, ${por('p')} momentos, ${por('r')} camisetas, ${especiales.flatMap(p => p.figus).length} especiales`);
console.log(paginas.map(p => `${p.a}:${p.figus.length}`).join(' '));

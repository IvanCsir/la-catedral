// Arma datos/album.json (el álbum de figuritas, año por año) y supabase/figuritas.sql (las figuritas que el servidor puede sortear).
//
//   node scripts/generar-album.mjs
//
// Cada año tiene las fotos del equipo, los jugadores que estuvieron en el plantel y tienen foto (fotos-album/jugadores.json),
// la camiseta titular y algunos momentos de «Un día como hoy» con foto propia. Los años con menos fotos tienen menos figuritas.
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
const EF = await leer('datos/efemerides.json');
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
  const jj = plantel.filter(p => conFoto[p.id] && !vistos.has(p.id) && vistos.add(p.id))
    .sort((x, y) => (y.pj ?? -1) - (x.pj ?? -1) || (y.g ?? 0) - (x.g ?? 0) || conFoto[x.id].n.localeCompare(conFoto[y.id].n, 'es'));
  for (const p of jj) {
    const j = conFoto[p.id];
    jugadores[p.id] ??= [j.n, j.puesto ?? p.pos ?? '', `fotos-album/${j.foto}`, j.fuente];
    fuentes[j.fuente] = 1;
    figus.push({ k: `j${p.id}`, ...(p.pj != null ? { pj: p.pj } : {}), ...(p.g ? { g: p.g } : {}) });
  }
  if (!figus.length) continue;

  // ---- La página ----
  const copas = !gano ? [] : a >= 1968 ? [t.puesto] : t.ganados.map(g => g === 'copa' ? (t.torneos?.find(q => /copa/i.test(q.n))?.n ?? 'Copa') : POR[g] ?? g);
  const gol = t.goles?.[0];
  paginas.push({ a, lema: t.titulo, texto: t.res, copas, ...(t.r ? { n: t.r.slice(0, 3) } : {}), ...(gol ? { gol: [nombreLibro(gol[0]), gol[1]] } : {}), figus });
}

const creditos = Object.fromEntries(Object.keys(fuentes).sort().map(k => [k, [A.fuentes[k]?.txt ?? k, A.fuentes[k]?.url ?? null]]));
const D = { fuente: 'Temporadas: «El campeón del pueblo», de Cristian Minich (1913-1967), y RSSSF (desde 1968). Fotos: ver cada figurita.', jugadores, creditos, paginas };
await writeFile(path.join(RAIZ, 'datos', 'album.json'), JSON.stringify(D) + '\n');

// ---- El catálogo para Supabase ----
const ids = paginas.flatMap(p => p.figus.map(f => `${p.a}-${f.k}`));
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
console.log(`${paginas.length} años, ${ids.length} figuritas: ${por('e')} de equipos, ${por('j')} de jugadores, ${por('p')} momentos, ${por('r')} camisetas`);
console.log(paginas.map(p => `${p.a}:${p.figus.length}`).join(' '));

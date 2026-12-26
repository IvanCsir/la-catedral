// Planteles anteriores a Transfermarkt para los juegos: los de 1913 a 1967 (datos/temporadas-1913-1967.json,
// ver scripts/antiguos.mjs), los seis Nacionales que jugó el club, los años de la Liga Mendocina
// de los que hay alguna formación (datos/planteles-1913-1998.json), y 1999 a 2008 (datos/planteles-1999-2008.json).
//
//   node scripts/historicos.mjs              -> muestra la fuerza de cada jugador
//   node scripts/historicos.mjs --escribir   -> la guarda en copa-datos.js
//
// generar-copa-datos.mjs también llama a esto, así que regenerar Transfermarkt no los borra.
// Van en claves aparte de las temporadas de Transfermarkt:
//   historicos  los planteles de la Copa, con la fuerza de cada uno
//   antes       los planteles de la Copa como iban hasta el 24/12/2026 (0 = igual que en historicos)
//   anios       año por año, para la grilla, "¿Quién es?" y "¿De qué año es?" (js/jugadores.js):
//               [id, puesto o "", partidos, goles en esos partidos, goles en la liga], sin los del final que no se saben
//   sumados     los planteles de 1969 a 2005 completados con las hojas de cada año, desde el 25/12/2026, y
//   nombres     los nombres completos que aparecieron ahí (scripts/planteles-hojas.mjs)
//   pasos       id -> [partidos, goles] de todo su paso por el club, para los que sólo se sabe eso
//
// FUERZA = nivel de la temporada + ajuste del jugador (no hay valor de mercado para estos años)
//   nivel  = según la categoría, calibrado con los años de B Nacional de Transfermarkt (2009-2013),
//            donde el promedio de los 11 mejores da 72-75
//   ajuste = ídolo del club +6 (Del Bosco +7)
//            titular en una formación conocida (finales de 1999 y 2007) +3
//            según los partidos por temporada de su paso por el club (Wikipedia): 15 o más +3, 8 o más +1, menos de 4 -3
//            5 goles o más por temporada +1
//            2008: de -3 a +4 según los partidos que registra ESPN, y hasta -4 más a los que jugaron poco,
//                  como hace generar-copa-datos.mjs con los minutos de Transfermarkt
//            sin ningún dato -3
//            Nacionales (1968 a 1982): igual que 2008, con los partidos del libro de la AFA (son todos),
//                  más +1 desde 3 goles y +2 desde 5 (son torneos de 14 a 18 partidos)
//            Liga Mendocina (1970 a 1994): titular en la formación de RSSSF +3, entró desde el banco +1, sólo en una
//                  foto 0, sólo los años en Wikipedia -3; +1 si está en más de un año del grupo, +1 con 5 goles o más
//                  en la liga y +1 si fue habitual (la mitad de los partidos) en un Nacional a 2 años o menos
//            1913 a 1967: nivel 72 si salió campeón de la liga y si no 71. Son más de la mitad de los planteles: con dos menos,
//                  como la Liga Mendocina de después, el once quedaba más de un punto abajo y la Copa se hacía más difícil;
//                  titular en una formación de ese año +3, si no 0 si estuvo dos años o más en el club y -3 si estuvo uno;
//                  +1 desde tres años en el club y +1 con 5 goles o más ese año
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { armarAntiguos } from './antiguos.mjs';
import { sumarHojas } from './planteles-hojas.mjs';
import { armarCarreras } from './carreras.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FUENTE = path.join(RAIZ, 'datos', 'planteles-1999-2008.json');
const FUENTE_NACIONALES = path.join(RAIZ, 'datos', 'planteles-1913-1998.json');
const FOTOS = path.join(RAIZ, 'datos', 'fotos-jugadores.json'); // de dónde sale cada jugadores/<nombre>.jpg
const NACIONALES = ['1968', '1973', '1977', '1979', '1980', '1982'];
// años con formaciones sueltas de la Liga Mendocina: nombre del plantel -> años que junta.
// Va un plantel por año. De 1969, 1974, 1975 y 1995 a 1998 hay menos de cinco nombres: van con el año de al lado.
const LIGA = {
  '1969-70': [1969, 1970], '1971': [1971], '1972': [1972], '1974-76': [1974, 1975, 1976], '1978': [1978], '1981': [1981],
  '1986': [1986], '1988': [1988], '1989': [1989], // de 1983 a 1985, 1987 y 1990 a 1992 no hay nada
  '1993': [1993], '1994-98': [1994, 1995, 1996, 1997, 1998],
};
// como iban hasta el 24/12/2026, cuando la Copa empezaba en 1968: los usan las Copas de antes (ver ponerPlanteles en copa.html)
const LIGA_ANTES = {
  '1970-72': [1970, 1971, 1972], '1976': [1976], '1986-89': [1986, 1988, 1989], '1993-94': [1993, 1994],
};
const ANTES = { ...LIGA_ANTES, '2003-06': [2003, 2004, 2005, 2006] };
const DATOS = path.join(RAIZ, 'copa-datos.js');

// planteles de la Copa: nombre que se muestra -> años de datos/planteles-1999-2008.json que junta.
// De 2003 hay seis jugadores, así que va con 2004.
// El nombre va al ranking del servidor: tiene que ser "aaaa" o "aaaa-aa" (ver supabase/planteles-historicos.sql).
const PLANTELES = {
  ...Object.fromEntries(NACIONALES.map(a => [a, [+a]])),
  ...LIGA,
  '1999': [1999], '2000': [2000], '2001': [2001], '2002': [2002],
  '2003-04': [2003, 2004], '2005': [2005], '2006': [2006],
  '2007': [2007], '2008': [2008],
  ...ANTES,
};
const NIVEL = {
  // Nacionales, en Primera: los 11 mejores quedan entre los de la B Nacional (72-75) y los de Primera de hoy (78-83),
  // ordenados por la campaña (porcentaje de puntos que da RSSSF)
  '1968': 70, // 13º, 30 %
  '1973': 71, // 10º de su zona, 43 %
  '1977': 73, // 3º de su zona, 61 %
  '1979': 71, // 6º de su zona, 39 %
  '1980': 69, // último de su zona sin ganar, 18 %
  '1982': 74, // cuartos de final, 58 %
  // Liga Mendocina, sin descontar la categoría: con 69 o 70 los 11 mejores quedan como los de 1999 a 2013
  '1969-70': 69, '1971': 69, '1972': 69, '1974-76': 69, '1978': 70, '1981': 69, '1986': 69, '1988': 69, '1989': 69, '1993': 70, '1994-98': 70,
  '1970-72': 69, '1976': 69, '1986-89': 69, '1993-94': 70, // 70 a los que salieron campeones
  '1999': 70, // Argentino A, campeón
  '2000': 72, '2001': 72, '2002': 72, // B Nacional
  '2003-04': 71, '2005': 71, '2006': 71, '2003-06': 71, // Argentino A; casi todos "sin datos", con 69 los 11 mejores daban 69,8 y quedaba muy por debajo del resto
  '2007': 70, // Argentino A, campeón
  '2008': 70, // B Nacional; con 72 los 11 mejores daban casi 76, por los partidos de ESPN
};
const IDOLOS = { 'Hugo Mémoli': 7, 'Roberto López': 6, 'Tomás Carlovich': 6, 'Antonio Vergara': 6, 'Luis Cortez': 6, 'Claudio Del Bosco': 7, 'Carlos Paratore': 6, 'Claudio García': 6, 'Felipe Canedo': 6, 'Jorge Vivaldo': 6, 'Gabriel Solís': 6, 'Adrián Aranda': 6 };
const TITULARES = {
  1999: ['Walter Bernabé', 'Felipe Canedo', 'Ariel Macia', 'Pablo Pérez', 'Cristian Gautier', 'Claudio García', 'Eduardo Moyano', 'Carlos Rosas', 'Gastón Martínez', 'Sergio Di Marco', 'Claudio Del Bosco'],
  2007: ['Jorge Vivaldo', 'Rodrigo Abaurre', 'Leonardo Ramos', 'Federico Pomba', 'Gastón Martínez', 'Oscar Negri', 'Jorge Priotti', 'Gabriel Solís', 'Carlos Cordone', 'Emmanuel Torres', 'Adrián Aranda'],
};
const SIN_DATOS = -3;
const LINEAS = ['DFC', 'MC', 'DC']; // el puesto cuando sólo se sabe la línea
// los mismos valores que generar-copa-datos.mjs usa con los minutos
const AJUSTE_MIN = -3, AJUSTE_MAX = 4, CASTIGO_POCOS = 4, UMBRAL_POCOS = 0.25;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// código de los que no están en Transfermarkt: un número negativo fijo sacado del nombre.
// Tiene que ser número (el ranking del servidor sólo acepta números) y no chocar con los de Transfermarkt, que son positivos.
function idHistorico(n) {
  let h = 0x811c9dc5;
  for (const c of slug(n)) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return String(-(h % 2000000000 + 1));
}
// en la Copa van con un nombre y el apellido: "Carlos Secundino Benítez" -> "Carlos Benítez"
const NOMBRES = {
  'José Héctor Cabaleiro': 'Héctor Cabaleiro', 'Francisco Eduardo Bazán': 'Eduardo Bazán', // así los nombraban
  'Eduardo Miguel Méndez': 'Eduardo Miguel Méndez', // hay otro Eduardo Méndez en Transfermarkt
};
function nombreCorto(n) {
  if (NOMBRES[n]) return NOMBRES[n];
  // de algunos sólo se sabe el apellido o la inicial: "Galvarne", "J.C.Gutiérrez" -> "J. C. Gutiérrez"
  if (/^(\S\.)*[^\s.]+$/.test(n)) return n.replace(/\./g, '. ');
  const [, pila, apellido] = n.match(/^(.+?)\s+(Del \S+|\S+)$/);
  return ((pila.match(/^(Juan Carlos|José Carlos|Miguel Ángel)\b/) || [])[0] || pila.split(' ')[0]) + ' ' + apellido;
}
const esHistorico = id => id.startsWith('-') || id.startsWith('h-');

function temporadasDelPaso(paso) {
  const [d, h] = paso.split('–').map(Number);
  return Math.max(1, h > d ? h - d : 1);
}

// ajuste de los años de Liga Mendocina; veces = las apariciones del jugador en los años del grupo
function ajusteLiga(veces, anios, nacionales) {
  const por = [], n = veces[0].n;
  let v = Math.max(...veces.map(j => {
    if (j.fuentes.includes('rsssf')) return j.suplente ? 1 : 3;
    return j.fuentes.some(f => f.startsWith('fotos')) ? 0 : SIN_DATOS;
  }));
  por.push({ 3: 'titular', 1: 'suplente', 0: 'foto' }[v] || 'sin datos');
  if (veces.length > 1) { v++; por.push(`${veces.length} años`); }
  if (veces.some(j => j.goles_liga >= 5)) { v++; por.push('goleador'); }
  const habitual = NACIONALES.find(a => anios.some(x => Math.abs(a - x) <= 2) && nacionales[a].some(j =>
    j.n === n && j.pj >= Math.max(...nacionales[a].map(x => x.pj || 0)) / 2));
  if (habitual) { v++; por.push('habitual en ' + habitual); }
  return { v, por: por.join(', ') };
}

function ajuste(j, anio, maxPj, veces, nacionales) {
  if (IDOLOS[j.n]) return { v: IDOLOS[j.n], por: 'ídolo' };
  const liga = LIGA[anio] || LIGA_ANTES[anio];
  if (liga) return ajusteLiga(veces, liga, nacionales);
  const nacional = NACIONALES.includes(anio);
  if ((nacional || anio === '2008') && j.pj != null) {
    const parte = j.pj / maxPj;
    const castigo = CASTIGO_POCOS * Math.max(0, 1 - parte / UMBRAL_POCOS);
    const goles = !nacional ? 0 : j.goles >= 5 ? 2 : j.goles >= 3 ? 1 : 0;
    return { v: AJUSTE_MIN + (AJUSTE_MAX - AJUSTE_MIN) * parte - castigo + goles, por: nacional ? `${j.pj} pj y ${j.goles} g` : `${j.pj} pj en ESPN` };
  }
  let v = null, por = [];
  if ((TITULARES[anio] || []).includes(j.n)) { v = 3; por.push('titular'); }
  if (j.pj_paso != null) {
    const t = temporadasDelPaso(j.paso), pj = j.pj_paso / t, g = j.goles_paso / t;
    const w = pj >= 15 ? 3 : pj >= 8 ? 1 : pj < 4 ? -3 : 0;
    v = v == null ? w : Math.max(v, w);
    if (g >= 5) v += 1;
    por.push(`${pj.toFixed(0)} pj y ${g.toFixed(0)} g por temporada`);
  }
  if (v == null) return { v: SIN_DATOS, por: 'sin datos' };
  return { v, por: por.join(', ') };
}

function ajusteAntiguo(p, anio) {
  if (IDOLOS[p.corto]) return { v: IDOLOS[p.corto], por: 'ídolo' };
  const n = Object.keys(p.anios).length, por = [];
  let v = p.anios[anio].titular ? 3 : n > 1 ? 0 : SIN_DATOS;
  por.push(v === 3 ? 'titular' : v ? 'sin datos' : 'en el plantel');
  if (n >= 3) { v++; por.push(`${n} años en el club`); }
  if (p.anios[anio].goles >= 5) { v++; por.push('goleador'); }
  return { v, por: por.join(', ') };
}

// Devuelve { historicos: {año: filas}, antes, anios, pasos, jugadores: {id: {n, img}} } con las filas de historicos en el formato de copa-datos.js:
// [id, puesto, número, fuerza, partidos, goles, asistencias, minutos, edad]
export function armarHistoricos(jugadoresExistentes = {}) {
  const temporadas = { ...JSON.parse(fs.readFileSync(FUENTE, 'utf8')).temporadas };
  const nacionales = JSON.parse(fs.readFileSync(FUENTE_NACIONALES, 'utf8')).temporadas;
  for (const a of [...NACIONALES, ...new Set(Object.values(LIGA).flat())]) temporadas[a] = nacionales[a].jugadores.map(j => ({ ...j, n: j.pos ? nombreCorto(j.n) : j.n }));
  const historicos = {}, jugadores = {}, detalle = {}, codigos = new Map();
  for (const [anio, anios] of Object.entries(PLANTELES)) {
    // un jugador que está en varios años del período cuenta una vez
    const porNombre = new Map(), veces = {};
    for (const a of anios) for (const j of temporadas[a] || []) if (j.pos) {
      (veces[j.n] ??= []).push(j);
      // en la Liga Mendocina gana el puesto de la formación, que es más preciso que el de una foto
      const ya = porNombre.get(j.n);
      if (!ya || ((LIGA[anio] || LIGA_ANTES[anio]) && LINEAS.includes(ya.pos) && !LINEAS.includes(j.pos))) porNombre.set(j.n, j);
    }
    const conPuesto = [...porNombre.values()];
    const maxPj = Math.max(1, ...conPuesto.map(j => j.pj || 0));
    const filas = conPuesto.map(j => {
      const id = j.tm || idHistorico(j.clave || j.n);
      // dos nombres con el mismo código romperían las fichas
      if (codigos.has(id) && codigos.get(id) !== (j.clave || j.n)) throw new Error(`código repetido ${id}: ${codigos.get(id)} y ${j.n}`);
      codigos.set(id, j.clave || j.n);
      if (!jugadoresExistentes[id]) jugadores[id] = { n: j.n, img: null }; // la foto la pone ponerFotos
      const aj = ajuste(j, anio, maxPj, veces[j.n], temporadas);
      const rt = Math.round(clamp(NIVEL[anio] + aj.v, 55, 90));
      (detalle[anio] ??= []).push({ n: j.n, pos: j.pos, rt, por: aj.por });
      return [id, j.pos, 0, rt, j.pj || 0, j.goles || 0, 0, 0, 0];
    }).sort((x, y) => y[3] - x[3]);
    historicos[anio] = filas;
  }

  // ---------- año por año, desde 1968: también los años con pocos nombres, que no llegan a plantel ----------
  const anios = {}, pasos = {};
  const recortar = f => { while (f.length > 2 && f.at(-1) == null) f.pop(); return f; };
  const primero = new Map(); // nombre -> [id, primer año]
  const todos = { ...nacionales };
  for (const [a, t] of Object.entries(todos)) if (+a < 1968) delete todos[a]; else todos[a] = t.jugadores.map(j => ({ ...j, n: j.pos ? nombreCorto(j.n) : j.n }));
  for (const [a, l] of Object.entries(temporadas)) todos[a] = l;
  const conocidos = new Set(codigos.keys());
  for (const a of Object.keys(todos).sort()) for (const j of todos[a]) {
    const id = j.tm || idHistorico(j.clave || j.n);
    // sin puesto, sólo si es alguien que ya está o si se sabe nombre y apellido
    if (!j.pos && !conocidos.has(id) && (!/\S\s+\S/.test(j.n) || j.n.includes('.'))) continue;
    if (codigos.has(id) && !j.tm && slug(codigos.get(id)) !== slug(j.clave || j.n)) throw new Error(`código repetido ${id}: ${codigos.get(id)} y ${j.n}`);
    if (!codigos.has(id)) codigos.set(id, j.clave || j.n);
    if (!jugadoresExistentes[id] && !jugadores[id]) jugadores[id] = { n: j.n, img: null };
    if (!primero.has(j.n)) primero.set(j.n, [id, +a]);
    if (!(anios[a] ??= []).some(f => f[0] === id)) anios[a].push(recortar([id, j.pos || '', j.pj ?? null, j.pj != null ? j.goles || 0 : null, j.goles_liga ?? null]));
    if (j.pj_paso != null) (pasos[id] ??= {})[j.paso] = [j.pj_paso, j.goles_paso || 0];
  }
  for (const id of Object.keys(pasos)) pasos[id] = Object.values(pasos[id]).reduce((x, y) => [x[0] + y[0], x[1] + y[1]]);

  // ---------- 1913 a 1967 ----------
  const { gente, campeones } = armarAntiguos();
  for (const p of gente) {
    p.corto = p.completo ? nombreCorto(p.n) : p.n;
    // el que siguió jugando después de 1967 es el mismo de los planteles de arriba
    const sigue = p.completo && primero.get(p.corto);
    p.sigue = sigue && sigue[1] - p.hasta <= 3 && !gente.some(q => q !== p && q.hasta > p.hasta && nombreCorto(q.n) === p.corto);
    p.id = p.sigue ? sigue[0] : idHistorico(p.n + ' ' + p.desde);
    if (!p.sigue) {
      if (codigos.has(p.id)) throw new Error(`código repetido ${p.id}: ${codigos.get(p.id)} y ${p.n}`);
      codigos.set(p.id, p.n); jugadores[p.id] = { n: p.n, img: null };
    }
    for (const [a, x] of Object.entries(p.anios)) (anios[a] ??= []).push(recortar([p.id, p.pos || '', null, null, x.goles || null]));
  }
  for (const a of Object.keys(anios).filter(a => +a < 1968)) {
    NIVEL[a] = campeones.includes(+a) ? 72 : 71;
    historicos[a] = gente.filter(p => p.pos && p.anios[a]).map(p => {
      const aj = ajusteAntiguo(p, a), rt = Math.round(clamp(NIVEL[a] + aj.v, 55, 90));
      (detalle[a] ??= []).push({ n: p.n, pos: p.anios[a].copa, rt, por: aj.por });
      return [p.id, p.anios[a].copa, 0, rt, 0, p.anios[a].goles, 0, 0, 0];
    }).sort((x, y) => y[3] - x[3]);
  }
  // los planteles de las Copas de antes; 0 = el mismo que en historicos
  const antes = {};
  for (const a of [...NACIONALES, '1976', '1978', '1981', '1999', '2000', '2001', '2002', '2007', '2008', ...Object.keys(ANTES)]) antes[a] = ANTES[a] ? historicos[a] : 0;
  for (const a of Object.keys(ANTES)) { delete historicos[a]; delete detalle[a]; }
  return { historicos, antes, anios, pasos, jugadores, detalle, siguen: gente.filter(p => p.sigue).map(p => `${p.n} (${p.desde}-${p.hasta}) = ${p.corto}, desde ${primero.get(p.corto)[1]}`) };
}

// Suma a los datos los planteles completados con las hojas (sumados y nombres) y a los jugadores que sólo están ahí.
// Antes de esto correr scripts/partidos-rsssf.mjs, si cambiaron los datos de las hojas.
export function completar(datos, ver) {
  const { sumados, nombres, jugadores, gente } = sumarHojas(datos, { IDOLOS, NIVEL, codigo: idHistorico }, ver);
  Object.assign(datos.jugadores, jugadores);
  // los planteles ya publicados quedan fijos, para no cambiar los sorteos; con --copa se arman de nuevo
  const fijos = process.argv.includes('--copa') ? sumados : datos.sumados ?? sumados;
  const falta = Object.values(fijos.pone).flat().find(r => !datos.jugadores[r[0]]); if (falta) throw new Error('falta en jugadores el ' + falta[0] + ' de la Copa');
  Object.assign(datos, { sumados: fijos, nombres });
  const c = armarCarreras(datos, gente, idHistorico, ver);
  Object.assign(datos.jugadores, c.jugadores);
  datos.carreras = c.carreras;
}

// Foto guardada (jugadores/<nombre>.jpg) para los que no tienen retrato de Transfermarkt.
// Va por nombre: si más adelante llega un homónimo, la foto queda para el que ya la tenía.
export function ponerFotos(jugadores) {
  const { fotos } = JSON.parse(fs.readFileSync(FOTOS, 'utf8'));
  for (const f of Object.keys(fotos)) if (!fs.existsSync(path.join(RAIZ, 'jugadores', f + '.jpg'))) throw new Error('falta jugadores/' + f + '.jpg');
  const archivo = j => `jugadores/${slug(j.n)}.jpg`, lista = Object.values(jugadores), usadas = new Set();
  for (const j of lista) if (j.img && j.img.startsWith('jugadores/')) {
    if (fotos[slug(j.n)]) usadas.add(j.img = archivo(j)); else j.img = null; // se sacó de la lista
  }
  for (const j of lista) if (!j.img && fotos[slug(j.n)] && !usadas.has(archivo(j))) usadas.add(j.img = archivo(j));
}

// ---------- uso directo ----------
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const src = fs.readFileSync(DATOS, 'utf8');
  const bom = src.charCodeAt(0) === 0xFEFF ? '\uFEFF' : '';
  const datos = JSON.parse(src.slice(bom.length).replace(/^window\.COPA_DATOS=/, '').replace(/;\s*$/, ''));
  // los jugadores que sólo estaban por los históricos se rearman de cero
  for (const id of Object.keys(datos.jugadores)) if (esHistorico(id)) delete datos.jugadores[id];
  const { historicos, antes, anios, pasos, jugadores, detalle, siguen } = armarHistoricos(datos.jugadores);
  for (const [a, l] of Object.entries(detalle)) {
    const rts = l.map(x => x.rt).sort((x, y) => y - x), top = rts.slice(0, 11);
    console.log(`\n=== ${a} (${l.length} jugadores) · nivel ${NIVEL[a]} · 11 mejores ${(top.reduce((s, x) => s + x, 0) / top.length).toFixed(1)}`);
    for (const x of l.sort((p, q) => q.rt - p.rt)) console.log(`${x.pos.padEnd(3)} ${String(x.rt).padStart(3)}  ${x.n.padEnd(26)} ${x.por}`);
  }
  console.log('\nDe antes de 1968 que siguieron:\n  ' + siguen.join('\n  '));
  Object.assign(datos.jugadores, jugadores);
  Object.assign(datos, { historicos, antes, anios, pasos });
  console.log('\nCompletados con las hojas:');
  completar(datos, true);
  if (process.argv.includes('--escribir')) {
    ponerFotos(datos.jugadores);
    fs.writeFileSync(DATOS, bom + 'window.COPA_DATOS=' + JSON.stringify(datos) + ';\n');
    console.log('\ncopa-datos.js actualizado');
  }
}

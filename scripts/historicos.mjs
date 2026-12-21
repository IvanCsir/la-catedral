// Planteles anteriores a Transfermarkt (datos/planteles-1999-2008.json) para el juego de la Copa.
//
//   node scripts/historicos.mjs              -> muestra la fuerza de cada jugador
//   node scripts/historicos.mjs --escribir   -> la guarda en copa-datos.js (clave "historicos")
//
// generar-copa-datos.mjs también llama a esto, así que regenerar Transfermarkt no los borra.
// Van en una clave aparte porque sólo los usa la Copa: la grilla y el "quién es" cuentan
// partidos y goles por temporada, y de estos años casi no hay.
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
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FUENTE = path.join(RAIZ, 'datos', 'planteles-1999-2008.json');
const DATOS = path.join(RAIZ, 'copa-datos.js');

// planteles de la Copa: nombre que se muestra -> años de datos/planteles-1999-2008.json que junta.
// 2003 a 2006 tienen pocos jugadores cada uno, así que van juntos (la etapa en el Argentino A).
// El nombre va al ranking del servidor: tiene que ser "aaaa" o "aaaa-aa" (ver supabase/planteles-historicos.sql).
const PLANTELES = {
  '1999': [1999], '2000': [2000], '2001': [2001], '2002': [2002],
  '2003-06': [2003, 2004, 2005, 2006],
  '2007': [2007], '2008': [2008],
};
const NIVEL = {
  '1999': 70, // Argentino A, campeón
  '2000': 72, '2001': 72, '2002': 72, // B Nacional
  '2003-06': 71, // Argentino A; casi todos "sin datos", con 69 los 11 mejores daban 69,8 y quedaba muy por debajo del resto
  '2007': 70, // Argentino A, campeón
  '2008': 70, // B Nacional; con 72 los 11 mejores daban casi 76, por los partidos de ESPN
};
const IDOLOS = { 'Claudio Del Bosco': 7, 'Carlos Paratore': 6, 'Claudio García': 6, 'Felipe Canedo': 6, 'Jorge Vivaldo': 6, 'Gabriel Solís': 6, 'Adrián Aranda': 6 };
const TITULARES = {
  1999: ['Walter Bernabé', 'Felipe Canedo', 'Ariel Macia', 'Pablo Pérez', 'Cristian Gautier', 'Claudio García', 'Eduardo Moyano', 'Carlos Rosas', 'Gastón Martínez', 'Sergio Di Marco', 'Claudio Del Bosco'],
  2007: ['Jorge Vivaldo', 'Rodrigo Abaurre', 'Leonardo Ramos', 'Federico Pomba', 'Gastón Martínez', 'Oscar Negri', 'Jorge Priotti', 'Gabriel Solís', 'Carlos Cordone', 'Emmanuel Torres', 'Adrián Aranda'],
};
const SIN_DATOS = -3;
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
const esHistorico = id => id.startsWith('-') || id.startsWith('h-');

function temporadasDelPaso(paso) {
  const [d, h] = paso.split('–').map(Number);
  return Math.max(1, h > d ? h - d : 1);
}

function ajuste(j, anio, maxPj) {
  if (IDOLOS[j.n]) return { v: IDOLOS[j.n], por: 'ídolo' };
  if (anio === '2008' && j.pj != null) {
    const parte = j.pj / maxPj;
    const castigo = CASTIGO_POCOS * Math.max(0, 1 - parte / UMBRAL_POCOS);
    return { v: AJUSTE_MIN + (AJUSTE_MAX - AJUSTE_MIN) * parte - castigo, por: `${j.pj} pj en ESPN` };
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

// Devuelve { historicos: {año: filas}, jugadores: {id: {n, img}} } con las filas en el formato de copa-datos.js:
// [id, puesto, número, fuerza, partidos, goles, asistencias, minutos, edad]
export function armarHistoricos(jugadoresExistentes = {}) {
  const fuente = JSON.parse(fs.readFileSync(FUENTE, 'utf8'));
  const historicos = {}, jugadores = {}, detalle = {}, codigos = new Map();
  for (const [anio, anios] of Object.entries(PLANTELES)) {
    // un jugador que está en varios años del período cuenta una vez
    const porNombre = new Map();
    for (const a of anios) for (const j of fuente.temporadas[a] || []) if (j.pos && !porNombre.has(j.n)) porNombre.set(j.n, j);
    const conPuesto = [...porNombre.values()];
    const maxPj = Math.max(1, ...conPuesto.map(j => j.pj || 0));
    const filas = conPuesto.map(j => {
      const id = j.tm || idHistorico(j.n);
      // dos nombres con el mismo código romperían las fichas
      if (codigos.has(id) && codigos.get(id) !== j.n) throw new Error(`código repetido ${id}: ${codigos.get(id)} y ${j.n}`);
      codigos.set(id, j.n);
      if (!jugadoresExistentes[id]) jugadores[id] = { n: j.n, img: null };
      const aj = ajuste(j, anio, maxPj);
      const rt = Math.round(clamp(NIVEL[anio] + aj.v, 55, 90));
      (detalle[anio] ??= []).push({ n: j.n, pos: j.pos, rt, por: aj.por });
      return [id, j.pos, 0, rt, j.pj || 0, j.goles || 0, 0, 0, 0];
    }).sort((x, y) => y[3] - x[3]);
    historicos[anio] = filas;
  }
  return { historicos, jugadores, detalle };
}

// ---------- uso directo ----------
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const src = fs.readFileSync(DATOS, 'utf8');
  const bom = src.charCodeAt(0) === 0xFEFF ? '\uFEFF' : '';
  const datos = JSON.parse(src.slice(bom.length).replace(/^window\.COPA_DATOS=/, '').replace(/;\s*$/, ''));
  // los jugadores que sólo estaban por los históricos se rearman de cero
  for (const id of Object.keys(datos.jugadores)) if (esHistorico(id)) delete datos.jugadores[id];
  const { historicos, jugadores, detalle } = armarHistoricos(datos.jugadores);
  for (const [a, l] of Object.entries(detalle)) {
    const rts = l.map(x => x.rt).sort((x, y) => y - x), top = rts.slice(0, 11);
    console.log(`\n=== ${a} (${l.length} jugadores) · nivel ${NIVEL[a]} · 11 mejores ${(top.reduce((s, x) => s + x, 0) / top.length).toFixed(1)}`);
    for (const x of l.sort((p, q) => q.rt - p.rt)) console.log(`${x.pos.padEnd(3)} ${String(x.rt).padStart(3)}  ${x.n.padEnd(26)} ${x.por}`);
  }
  if (process.argv.includes('--escribir')) {
    Object.assign(datos.jugadores, jugadores);
    datos.historicos = historicos;
    fs.writeFileSync(DATOS, bom + 'window.COPA_DATOS=' + JSON.stringify(datos) + ';\n');
    console.log('\ncopa-datos.js actualizado');
  }
}

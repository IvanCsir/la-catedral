// Arma datos/temporadas-1968-2026.json: los partidos de la Lepra que registra RSSSF desde 1968, para temporadas.html. Los de Mendoza (la Liga
// hasta 1995 y la de los juveniles de 1997 a 2009, que no se cuenta, el Regional, el Interior, los amistosos) y los goleadores los lee partidos-mendoza.mjs; los seis Nacionales salen de nacionales-1968-1982.json.
//   node scripts/partidos-rsssf.mjs <carpeta> --bajar      baja las páginas de RSSSF a esa carpeta (una sola vez)
//   node scripts/partidos-rsssf.mjs <carpeta> [--escribir]  las lee, controla cada torneo contra la tabla de RSSSF y escribe el JSON
// Lo que RSSSF no trae o tiene mal (la Libertadores 2026, los goleadores recientes, los fallos de escritorio) y el texto de cada hoja están en datos/partidos-aparte.json.
import fs from 'fs';
import vm from 'vm';
import { leerMendoza, PAGINAS, escribir } from './partidos-mendoza.mjs';
import { leerTablas, PAGINAS_TABLAS } from './tablas-rsssf.mjs';
const [dir, ...op] = process.argv.slice(2), aqui = new URL('../', import.meta.url);
if (!dir) { console.error('Falta la carpeta'); process.exit(1); }

// Por página: [desde qué renglón, año de la hoja, torneo, cuándo se jugó (t: de agosto a junio, c: en el año, s: al revés), qué control lleva, etapas de los que no son fechas]
// El control es [ganados, empatados, perdidos, goles a favor, en contra] de la tabla de RSSSF.
const P = {
  'arg3-int95': [[0, 1995, 'Torneo del Interior 1994/95, primera etapa', 't', [5, 1, 2, 10, 7]], [2265, 1995, 'Torneo del Interior 1994/95, segunda etapa', 't', [1, 2, 3, 6, 15]]],
  'arg3-int96': [[0, 1995, 'Argentino A 1995/96, Zona Centro', 'c', [7, 4, 3, 29, 14]], [560, 1996, 'Argentino A 1995/96, Zona Campeonato', 't', [6, 3, 5, 21, 21]], [1120, 1996, 'Argentino A 1995/96, fase final', 't', [4, 2, 4, 12, 14]]],
  'arg3-int97': [[0, 1997, 'Argentino A 1996/97, Zona Cuyo', 't', [3, 2, 3, 10, 6]], [515, 1997, 'Argentino A 1996/97, segunda fase', 't', [7, 2, 5, 20, 16]], [820, 1997, 'Argentino A 1996/97, fase final', 't', [5, 1, 2, 16, 7]]],
  'arg3-int98': [[0, 1998, 'Argentino A 1997/98, primera fase', 't', [7, 4, 5, 21, 14]]],
  'arg3-int99': [[0, 1999, 'Argentino A 1998/99, primera fase', 't', [8, 4, 2, 28, 17]], [233, 1999, 'Argentino A 1998/99, fase final', 't', [7, 1, 2, 21, 9]]],
  'arg2-00': [[0, 2000, 'B Nacional 1999/2000, Zona Interior', 't', [13, 6, 11, 52, 53]], [1318, 2000, 'Reducido por el segundo ascenso', 't', 0, ['Primera ronda, ida', 'Primera ronda, vuelta']]],
  'arg2-01': [[0, 2001, 'B Nacional 2000/01, Zona Interior', 't', [9, 8, 15, 38, 37]]],
  'arg2-02': [[0, 2002, 'B Nacional 2001/02, Apertura', 't', [7, 10, 7, 31, 24]], [1160, 2002, 'B Nacional 2001/02, Clausura', 't', [3, 4, 7, 10, 20]]],
  'arg3-int03': [[0, 2003, 'Argentino A 2002/03, Apertura', 't', [4, 2, 4, 16, 13]], [150, 2003, 'Final del Apertura', 't', 0, ['Semifinal de zona, ida', 'Semifinal de zona, vuelta', 'Final de zona, ida', 'Final de zona, vuelta']], [300, 2003, 'Argentino A 2002/03, Clausura', 't', [3, 4, 3, 19, 23]], [600, 2003, 'Final del Clausura', 't', 0, ['Semifinal de zona, ida', 'Semifinal de zona, vuelta']]],
  'arg3-int04': [[0, 2004, 'Argentino A 2003/04, Apertura', 't', [4, 3, 3, 18, 14]], [150, 2004, 'Argentino A 2003/04, Clausura', 't', [4, 1, 5, 14, 14]]],
  'arg3-int06': [[0, 2006, 'Argentino A 2005/06, Apertura', 't', [4, 5, 2, 12, 10]], [138, 2006, 'Final del Apertura', 't', 0, ['Octavos, ida', 'Octavos, vuelta']], [200, 2006, 'Argentino A 2005/06, Clausura', 't', [3, 5, 3, 16, 17]], [488, 2006, 'Final del Clausura', 't', 0, ['Octavos, ida', 'Octavos, vuelta', 'Cuartos, ida', 'Cuartos, vuelta']]],
  'arg3-int07': [[0, 2007, 'Argentino A 2006/07, Apertura', 't', [8, 4, 2, 16, 11]], [390, 2007, 'Final del Apertura', 't', 0, ['Cuartos, ida', 'Cuartos, vuelta']], [430, 2007, 'Argentino A 2006/07, Clausura', 't', [7, 5, 2, 22, 15]], [820, 2007, 'Final del Clausura', 't', 0, ['Cuartos, ida', 'Cuartos, vuelta', 'Semifinal, ida', 'Semifinal, vuelta']], [920, 2007, 'Final por el ascenso', 't', 0, ['Ida', 'Vuelta']]],
  'arg2-08': [[0, 2008, 'B Nacional 2007/08', 't', [13, 8, 17, 50, 51]]],
  'arg2-09': [[0, 2009, 'B Nacional 2008/09', 't', [13, 11, 14, 46, 48]]],
  'arg2-2010': [[0, 2010, 'B Nacional 2009/10', 't', [12, 11, 15, 47, 58]]],
  arg2011: [[0, 2011, 'B Nacional 2010/11', 't', [9, 13, 16, 44, 49]], [1484, 2011, 'Promoción', 't', 0, ['Ida', 'Vuelta']]],
  arg2012: [[0, 2012, 'B Nacional 2011/12', 't', [11, 12, 15, 35, 50]]],
  arg2013: [[0, 2013, 'Copa Argentina 2012/13', 't', 0, ['Ronda previa']], [1100, 2013, 'B Nacional 2012/13', 't', [12, 12, 14, 33, 36]]],
  arg2014: [[0, 2014, 'Copa Argentina 2013/14', 't', 0, ['Segunda ronda']], [1300, 2014, 'B Nacional 2013/14', 't', [12, 19, 11, 50, 51]]],
  arg2015: [[0, 2015, 'Copa Argentina 2014/15', 'c', 0, ['32avos de final', '16avos de final']], [1200, 2014, 'B Nacional 2014', 'c', [6, 4, 10, 16, 22]]],
  arg2015a: [[0, 2015, 'B Nacional 2015', 'c', [13, 12, 17, 38, 46]]],
  arg2016: [[0, 2016, 'B Nacional 2016', 'c', [4, 8, 9, 14, 26]]],
  arg2017: [[0, 2017, 'Copa Argentina 2016/17', 't', 0, ['32avos de final']], [1200, 2017, 'B Nacional 2016/17', 't', [16, 19, 9, 48, 44]], [5000, 0]],
  arg2018: [[0, 2018, 'B Nacional 2017/18', 't', [7, 10, 7, 20, 19]]],
  arg2019: [[0, 2019, 'Copa Argentina 2018/19', 't', 0, ['32avos de final', '16avos de final']], [1160, 2019, 'B Nacional 2018/19', 't', [9, 9, 6, 25, 19]], [1762, 2019, 'Reducido por el segundo ascenso', 't', 0, ['Cuartos, ida', 'Cuartos, vuelta', 'Semifinal, ida', 'Semifinal, vuelta']]],
  arg2020: [[0, 2020, 'Primera Nacional 2019/20', 't', [6, 6, 9, 26, 29]], [2190, 2020, 'Torneo Transición 2020', 's', [1, 1, 5, 3, 11]], [5000, 0]],
  arg2021: [[0, 2021, 'Primera Nacional 2021', 'c', [14, 14, 6, 47, 39]], [1880, 2021, 'Reducido por el segundo ascenso', 'c', 0, ['Primera fase, ida', 'Primera fase, vuelta']], [4000, 0]],
  arg2022: [[0, 2022, 'Copa Argentina 2022', 'c', [1, 0, 1, 2, 1], ['32avos de final', '16avos de final']], [1200, 2022, 'Primera Nacional 2022', 'c', [15, 11, 10, 45, 34]], [2170, 2022, 'Reducido por el segundo ascenso', 'c', 0, ['Primera fase', 'Segunda fase']]],
  arg2023: [[0, 2023, 'Copa Argentina 2023', 'c', 0, ['32avos de final']], [1300, 2023, 'Primera Nacional 2023', 'c', [20, 8, 6, 51, 33]], [2325, 2023, 'Final por el ascenso', 'c', 0, ['Final']]],
  arg2024: [[0, 2024, 'Copa de la Liga 2024', 'c', [2, 2, 10, 13, 25]], [400, 2024, 'Liga Profesional 2024', 'c', [10, 8, 9, 23, 25]], [1100, 2024, 'Copa Argentina 2024', 'c', [1, 0, 1, 2, 2], ['32avos de final', '16avos de final']]],
  arg2025: [[0, 2025, 'Torneo Apertura 2025', 'c', [7, 6, 4, 20, 18]], [500, 2025, 'Torneo Clausura 2025', 'c', [3, 7, 6, 14, 17]], [990, 2026, 'Supercopa Argentina 2025', 'c', 0, ['Final']], [1005, 2025, 'Copa Argentina 2025', 'c', [3, 3, 0, 10, 6], ['32avos de final', '16avos de final', 'Octavos de final', 'Cuartos de final', 'Semifinal', 'Final']]],
  arg2026: [[0, 2026, 'Torneo Apertura 2026', 'c', [10, 4, 3, 30, 17]], [470, 2026, 'Torneo Clausura 2026', 'c', [6, 5, 6, 21, 26]], [1000, 2026, 'Copa Argentina 2026', 'c', [3, 1, 0, 6, 1], ['32avos de final', '16avos de final', 'Octavos de final', 'Cuartos de final']]],
};
if (op.includes('--bajar')) {
  fs.mkdirSync(dir, { recursive: true });
  for (const u of [...Object.keys(P).map(f => `tablesa/${f}`), ...PAGINAS, ...PAGINAS_TABLAS]) { const f = u.split('/').pop(), r = await fetch(`https://www.rsssf.org/${u}.html`); if (!r.ok) throw new Error(`${f}: ${r.status}`); fs.writeFileSync(`${dir}/${f}.html`, Buffer.from(await r.arrayBuffer())); }
  process.exit();
}

// ---------- los nombres ----------
const N = [ // sobre el nombre ya sin «CA», «Club Atlético», etc.; la segunda columna puede depender de la página
  [/^(a\.? brown( \(arrecifes\))?|brown \(a\)|alte\. brown \(arr\.\))$/i, 'Almirante Brown de Arrecifes'], [/^(almirante|alte\.) brown$/i, 'Almirante Brown'], [/^brown( \(adrogu[eé]\))?$/i, 'Brown de Adrogué'],
  [/guillermo brown|gmo\.? ?brown/i, 'Guillermo Brown'], [/^aldosivi/i, 'Aldosivi'], [/^alvarado/i, 'Alvarado'], [/argentinos juniors/i, 'Argentinos Juniors'], [/rafaela$/i, 'Atlético de Rafaela'],
  [/^(atl\.?|atlético|de)? ?tucumán/i, 'Atlético Tucumán'], [/alianza/i, 'Juventud Alianza'], [/^arsenal/i, 'Arsenal'], [/crucero del norte/i, 'Crucero del Norte'], [/^boca unidos/i, 'Boca Unidos'], [/ramón santamarina|santamarina$/i, 'Santamarina'],
  [/^(c\.a\.i\.|c\. de act\. infantiles)$/i, 'CAI de Comodoro Rivadavia'], [/^c(ent(ral|\.))?\.? córdoba \((r|rosario)\)$/i, 'Central Córdoba de Rosario'], [/^cent(ral|\.) córdoba/i, 'Central Córdoba de Santiago'],
  [/^central norte/i, 'Central Norte de Salta'], [/^chacarita/i, 'Chacarita Juniors'], [/^cipolletti/i, 'Cipolletti'], [/^concepción/i, 'Concepción FC'], [/^cultural argentino/i, 'Cultural Argentino'], [/^def(ensores|\.) de belgrano/i, 'Defensores de Belgrano'],
  [/^def(ensa|\.) y justicia/i, 'Defensa y Justicia'], [/merlo$/i, 'Deportivo Merlo'], [/riestra/i, 'Deportivo Riestra'], [/^douglas haig/i, 'Douglas Haig'], [/^estación quequén/i, 'Estación Quequén'], [/^estudiantes de la plata/i, 'Estudiantes de La Plata'],
  [/^estudiantes \(río iv\)/i, 'Estudiantes de Río Cuarto'], [/^ferro carril oeste/i, 'Ferro'], [/midland/i, 'Midland'], [/^flandria/i, 'Flandria'], [/^general belgrano/i, 'General Belgrano de La Pampa'], [/paz juniors/i, 'General Paz Juniors'], [/^germinal/i, 'Germinal'],
  [/^gimnasia (y esgrima )?\(m\)$|^gimnasia y esgrima \((mdz|mendoza)\)$/i, 'Gimnasia y Esgrima de Mendoza'], [/^gimnasia \(?er\)?$/i, 'Gimnasia y Esgrima de Concepción del Uruguay'], [/^gimnasia y t(iro)?$/i, 'Gimnasia y Tiro'],
  [/^(de )?gimnasia y esgrima (lp|la plata)$/i, 'Gimnasia y Esgrima La Plata'], [/^gimnasia (y esgrima )?(j|\(.*(j|jujuy)\))$/i, 'Gimnasia y Esgrima de Jujuy'], [/antonio franco/i, 'Guaraní Antonio Franco'], [/^godoy cruz/i, 'Godoy Cruz'], [/^güemes/i, 'Güemes de Santiago'],
  [/^grupo universitario/i, 'Grupo Universitario de Tandil'], [/^huracán \((san rafael|sr)\)/i, 'Huracán de San Rafael'], [/^huracán \(ta\)/i, 'Huracán de Tres Arroyos'], [/^huracán \(buenos aires\)/i, 'Huracán'], [/^huracán las heras/i, 'Huracán Las Heras'],
  [/^independiente v\. ?o\./i, 'Independiente de Villa Obrera'], [/^independiente( \(avellaneda\))?$/i, 'Independiente de Avellaneda'], [/^instituto/i, 'Instituto'], [/antoniana/i, 'Juventud Antoniana'], [/^juv(entud|\.) unida (univ|\(san luis)/i, 'Juventud Unida Universitario'],
  [/juventud unida$/i, 'Juventud Unida de Gualeguaychú'], [/^juventud$/i, 'Juventud de Pergamino'], [/^los andes/i, 'Los Andes'], [/^maipú/i, 'Deportivo Maipú'], [/^madryn/i, 'Deportivo Madryn'], [/^morón/i, 'Deportivo Morón'], [/^mataderos/i, 'Mataderos de Necochea'],
  [/^mitre/i, 'Mitre de Santiago'], [/^olimpo/i, 'Olimpo'], [/^patronato/i, 'Patronato'], [/^quilmes/i, 'Quilmes'], [/^racing (\(?cba\.?\)?|de córdoba)$/i, 'Racing de Córdoba'], [/^san lorenzo \(la rioja\)/i, 'San Lorenzo de La Rioja'], [/^san lorenzo de almagro/i, 'San Lorenzo'],
  [/^san martín \(el bañado\)/i, 'San Martín de El Bañado'], [/^san martín \(monte comán\)/i, 'San Martín de Monte Comán'], [/^san martín (m|\((m|mendoza)\))$/i, 'San Martín de Mendoza'], [/^san martín (sj|\((sj|san juan)\))$/i, 'San Martín de San Juan'],
  [/^san martín (t|\((t|sm de tucumán)\)|sc)$/i, 'San Martín de Tucumán'], [/^sarmiento/i, 'Sarmiento'], [/desamparados/i, 'Sportivo Desamparados'], [/italiano$/i, 'Sportivo Italiano'], [/^sacachispas/i, 'Sacachispas'], [/^talleres/i, 'Talleres de Córdoba'],
  [/^unión \(villa krause\)/i, 'Unión de Villa Krause'], [/^unión.santiago/i, 'Unión Santiago'], [/^unión de sunchales/i, 'Unión de Sunchales'], [/^unión/i, 'Unión de Santa Fe'], [/^vélez/i, 'Vélez'], [/^villa mitre/i, 'Villa Mitre'], [/^paraná$/i, 'Atlético Paraná'], [/^agropecuario/i, 'Agropecuario'],
  [/^newell/i, "Newell's"], [/^racing club$/i, 'Racing'], [/^argentino de quilmes/i, 'Argentino de Quilmes'],
];
const PROPIO = { // los que cambian según el torneo
  'arg3-int99': { 'San Martín': 'San Martín de Monte Comán', 'Huracán': 'Huracán de San Rafael' }, 'arg3-int04': { 'Gimnasia y Esgrima': 'Gimnasia y Esgrima de Mendoza' }, 'arg3-int06': { 'Huracán': 'Huracán de Comodoro Rivadavia', 'Racing': 'Racing de Olavarría' },
  'arg3-int07': { 'San Martín': 'San Martín de Mendoza', 'Racing': 'Racing de Córdoba', 'Rivadavia': 'Rivadavia de Lincoln' }, 'arg2-08': { 'San Martín': 'San Martín de Tucumán' }, arg2018: { 'CA San Martín': 'San Martín de Tucumán' }, arg2023: { 'CA Racing': 'Racing de Córdoba' }, arg2026: { 'CA Gimnasia y Esgrima': 'Gimnasia y Esgrima de Mendoza' },
};
PROPIO.arg2015a = { 'Club Atlético Unión': 'Unión de Mar del Plata' };
const GEJ = 'Gimnasia y Esgrima de Jujuy';
function nombre(n, f) {
  if (PROPIO[f]?.[n]) return PROPIO[f][n];
  if (/^AA Estudiantes/.test(n)) return 'Estudiantes de Río Cuarto'; if (/^(CS|Club Sportivo) Estudiantes/.test(n)) return 'Estudiantes de San Luis'; if (/^CA Estudiantes/.test(n)) return 'Estudiantes de Buenos Aires';
  if (/^(CS|Club Sportivo) Belgrano/.test(n)) return 'Sportivo Belgrano';
  let c = n.replace(/ (Bautista Gargantini|Mendoza), .*$/, '').replace(/^(Club de Gimnasia)/, 'Gimnasia').replace(/^(CSyD|CSyA|CSD|CyB|CS y Atlético|C\. y Biblioteca|Club Social y Deportivo|Club Atlético|Club Deportivo|Club Sportivo|Asociación A\.|AMd Personal de|AMSyD|Club|CA|CD|Cd|CS|AA) /, '').replace(/ (AFBC|AdFBC|Soc\. Civ\.|Sociedad C\.|SC|FC|AC|SCA|Antonio Tomba)$/, (m, s) => s === 'SC' || s === 'FC' ? m : '').trim();
  if (/^Atlético Club$/.test(c)) c = n;
  if (/^Gimnasia (y )?Esgrima$/.test(c)) return / y /.test(c) ? GEJ : 'Gimnasia y Esgrima de Mendoza'; // en 2015 estaban los dos: RSSSF le saca la «y» al mendocino
  for (const [r, t] of N) if (r.test(c)) return t;
  return c;
}

// ---------- la lectura ----------
const CLUB = /^(cs |club sportivo )?ind[a-z]*\.? ?riv(\.|adavia|adavai)?( ?\((mza\.?|mendoza)\))?$/i, MES = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const texto = f => new TextDecoder('windows-1252').decode(fs.readFileSync(`${dir}/${f}.html`)).replace(f === 'arg3-int98' ? /<\/?(br|p|pre|tr|div|h[1-6]|b)\b[^>]*>/gi : /\r(?!\n)/g, '\n').replace(f === 'arg3-int98' ? /<[^>]*>/g : /<[^>\n]*>/g, '').replace(f === 'arg3-int98' ? /&nbsp;&nbsp;/g : /\r/g, f === 'arg3-int98' ? '\n' : '')
  .replace(/\r/g, '').replace(/&nbsp;/g, ' ').replace(/&eacute;/g, 'é').replace(/&amp;/g, '&').replace(/\t/g, '    ').split('\n');
const DIA = /[\[(](?:\w{3},? )?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? (\d+)((?:-(?:[A-Z][a-z]{2} )?\d+)*)(?:,? ?([A-Z][a-z]{2}))?[\],;) }]/i; // «Mar 16-17-19»: la fecha se repartió en esos días y no se sabe cuál fue
const JUEGO = /^(.+?)\s+(?:\[ ?(\d+)\] *)?(\d+) ?- *(\d+)(?: *\[ ?(\d+)\])?\s+(\S.*)$/;

function goleadores(L, i, propio, gf, gc) { // en 1999 a 2002 van en el renglón de abajo: [los del local - los del visitante]
  let t = ''; for (let k = i + 1; k < i + 4; k++) { const l = (L[k] ?? '').trim(); if (!t && !/^\[/.test(l)) return null; t += (t ? ' ' : '') + l; if (/\]$/.test(l)) break; }
  if (!/^\[.*\]$/.test(t) || /^\[(Abandoned|Remaining|awarded|Agg)/i.test(t) || DIA.test(t + ' ')) return null;
  t = t.slice(1, -1); const lados = t.split(/ - /); let v;
  if (gf && gc) { if (lados.length !== 2) return null; v = lados[propio]; } else if (gf) v = t; else return '';
  const w = v.split(/,(?![^(]*\))/).map(x => x.trim().replace(/\s+/g, ' ')), n = w.reduce((s, x) => s + (+(x.match(/\((\d+)/)?.[1] ?? 1)), 0); if (n !== gf) return null;
  const e = w.map(x => x.replace(/\(o\.?g\.?\)/i, '(en contra)').replace(/\((\d+), ?(\d+) pen\)/i, (_, a, b) => `(${a}, ${b === '1' ? 'uno' : b} de penal)`).replace(/\(pen\)/i, '(de penal)'));
  return e.length > 1 ? e.slice(0, -1).join(', ') + ' y ' + e.at(-1) : e[0];
}

const T = {}, avisos = [];
const hoja = a => T[a] ??= []; const torneo = (a, n) => { const h = hoja(a); let t = h.find(x => x.n === n); if (!t) h.push(t = { n, p: [], tabla: [] }); return t; };
for (const f in P) {
  const L = texto(f); let dia = null, hasta = null, sem = '', ronda = '', interior = false; const cuenta = new Map();
  L.forEach((l, i) => {
    if (/^Zona Interior/.test(l)) interior = true;
    const m = l.match(JUEGO), d = !m && (l + ' ').match(DIA); if (d) { d[1] = d[1][0].toUpperCase() + d[1].slice(1).toLowerCase();  dia = [+d[2], MES.indexOf(d[1]) + 1]; sem = d[4] ?? ''; const u = d[3].match(/(?:-([A-Z][a-z]{2}) (\d+)(?:-(\d+))*|-(\d+))$/); hasta = u && (u[4] ? (m2 => [+u[4], m2 ? MES.indexOf(m2[1]) + 1 : dia[1]])(d[3].match(/([A-Z][a-z]{2}) /)) : [+(u[3] ?? u[2]), MES.indexOf(u[1]) + 1]); }
    const r = !m && l.match(/^\s*(?:Round (\d+)|(First|Second) legs?\b)/i); if (r) ronda = r[1] ? `Fecha ${r[1]}` : '';
    if (!m) return;
    let [, a, p1, g1, g2, p2, resto] = m; let [b, ...x] = resto.split(/\s{2,}|\s*(?=\[)/); a = a.trim(); b = b.trim(); let extra = x.join(' ').trim();
    const es = n => CLUB.test(n) || (f === 'arg2-00' && interior && /^(i\. )?rivadavia$|^independiente$/i.test(n)); const local = es(a); if (!local && !es(b)) return;
    if (/abandoned 1-1 at 35/i.test(L[i + 1] ?? '')) return; // lo que se jugó antes de una suspensión: abajo está el partido completo
    const seg = P[f].filter(s => i + 1 >= s[0]).at(-1), [, anio, tor, cuando, , etapas] = seg; if (!anio) return; // amistosos
    const n = cuenta.get(seg) ?? 0; cuenta.set(seg, n + 1);
    const [gf, gc] = local ? [+g1, +g2] : [+g2, +g1], pen = (extra.match(/\[(\d+)-(\d+) pen\]/) ?? [0, p1, p2]).slice(1).map(Number), propios = local ? pen : [pen[1], pen[0]];
    const base = tor.match(/^Supercopa/) ? 2026 : anio, y = cuando === 'c' ? base : cuando === 's' ? (dia[1] >= 7 ? base : base + 1) : dia[1] >= 8 ? base - 1 : base;
    if (sem && new Date(Date.UTC(y, dia[1] - 1, dia[0])).toUTCString().slice(0, 3) !== sem.slice(0, 3)) avisos.push(`${f}:${i + 1} ${dia.join('/')}/${y} no fue ${sem}`);
    const copa = /^(Copa Argentina|Supercopa)|^Final por el ascenso$/.test(tor) && anio !== 2007, notas = [];
    if (/\baet\b/.test(extra)) notas.push('En el alargue.'); if (propios[0]) notas.push(`${propios[0] > propios[1] ? 'Ganó' : 'Perdió'} ${propios.join(' a ')} por penales.`);
    if (/abandoned at 0-0 in 5m/.test(extra)) notas.push('Se suspendió a los 5 minutos y se lo dieron por perdido.');
    if (!copa && local && /Malvinas Argentinas, Mendoza/.test(extra)) notas.push('En el Malvinas Argentinas.');
    torneo(anio, tor).p.push([etapas ? etapas[n] ?? '?' : ronda, nombre(a === b ? b : local ? b : a, f), gf, gc, copa ? 'N' : local ? 'L' : 'V', goleadores(L, i, local ? 0 : 1, gf, gc), notas.join(' ') || null, 0, !hasta ? `${dia.join('/')}/${y}` : `${dia[1] === hasta[1] ? dia[0] : dia.join('/')} al ${hasta.join('/')}/${y}`]);
  });
}

// ---------- lo que en RSSSF está de otra forma, y lo que viene de otro lado ----------
const aparte = JSON.parse(fs.readFileSync(new URL('datos/partidos-aparte.json', aqui)));
for (const [a, n, ...p] of aparte.partidos) torneo(a, n).p.push(p);
for (const [f, buena] of Object.entries(aparte.fechas)) for (const t of Object.values(T).flat()) for (const p of t.p) if (p[8] === f) p[8] = buena;
const orden = p => { if (!p?.[8]) return NaN; const [d, m, y] = p[8].replace(/^(\d+) al \d+\//, '$1/').replace(/ al .*\//, '/').split('/'); return y * 1e4 + m * 100 + +d; }; // de «16 al 19/3/2000», el primer día
const ordenar = t => { if (t.p.every(p => p[8])) t.p.sort((p, q) => orden(p) - orden(q)); }, empieza = t => orden(t.p[0]); // si hay partidos sin día, quedan en el orden de la página
for (const a in T) for (const t of T[a]) ordenar(t);
// ---------- Mendoza, los Nacionales y los goleadores ----------
const plano = f => { const b = fs.readFileSync(`${dir}/${f}.html`); let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('windows-1252').decode(b); } return t.replace(/<[^>\n]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').split(/\r?\n/); };
const mza = leerMendoza(plano), nac = JSON.parse(fs.readFileSync(new URL('datos/nacionales-1968-1982.json', aqui))).nacionales, controles = [];
for (const p of aparte.amistosos) { const v = mza.amistosos[p[8].split('/')[2]] ??= [], i = v.findIndex(q => q[8] === p[8]); if (i < 0) v.push(p); else v[i] = p; } // los que la lista general no trae o trae con menos datos
for (const [a, n, p, control, juveniles] of mza.ligas) { const t = torneo(a, n); t.p.push(...p); if (juveniles) Object.assign(t, { juveniles: 1, fila: control }); if (control) controles.push([a, n, control]); }
for (const a in nac) torneo(+a, `Campeonato Nacional ${a}`).p.push(...nac[a].partidos.map(([dia, donde, rival, gf, gc, goles]) => ['', rival, gf, gc, donde === 'M' ? 'L' : donde, gf ? goles || null : '', donde === 'M' ? 'En el Malvinas Argentinas.' : null, 0, `${dia}/${a === '1977' && dia.endsWith('/1') ? 1978 : a}`]));
const dias = f => { const [d, m, y] = f.replace(/^(\d+)(\/\d+)? al (\d+)\/(\d+)\//, (_, d, m, _h, n) => `${d}${m ?? '/' + n}/`).split('/').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const claves = n => n.replace(/Comisión de Actividades Infantiles/, 'CAI').toLowerCase().normalize('NFD').replace(/[^a-z ]/g, '').split(' ').filter(x => x.length > 2 && !/^(club|deportivo|atletico|san|los|las|del|juniors|buenos|aires)$/.test(x)), usados = new Set;
const autores = new Map; // partido → [[nombre, goles]], para sumar los goleadores del año
for (const a in T) for (const t of T[a]) if (!t.juveniles) for (const p of t.p) if (p[2] !== null) {
  const w = claves(p[1]), g = mza.goles.filter(g => !usados.has(g) && g.gf === p[2] && g.gc === p[3] && Math.abs(dias(g.fecha) - dias(p[8])) <= 9 && claves(g.rival).some(x => w.includes(x) || (x.length > 4 && w.some(z => z.startsWith(x.slice(0, 5)))))).sort((x, y) => Math.abs(dias(x.fecha) - dias(p[8])) - Math.abs(dias(y.fecha) - dias(p[8])))[0];
  if (!g) continue; usados.add(g); if (g.v) { for (const x of g.v) x[0] = x[0].replace('Valdermarín', 'Valdemarín'); autores.set(p, g.v); if (p[5] === null) p[5] = escribir(g.v); }
  if (a === '2000' || / al /.test(p[8])) p[8] = g.fecha; // la página de esa temporada sólo da el día en que empezó cada fecha
}

// una fecha repetida justo antes de un salto es que la página se olvidó de un encabezado
const num = p => +(p?.[0].match(/^Fecha (\d+)$/)?.[1] ?? NaN);
for (const t of Object.values(T).flat()) t.p.forEach((p, i, v) => { if (num(p) === num(v[i - 1]) && num(v[i + 1]) === num(p) + 2) p[0] = `Fecha ${num(p) + 1}`; });
for (const a of [2025, 2026]) for (const t of T[a]) if (/^Torneo (Apertura|Clausura)/.test(t.n) && t.p[16]) t.p[16][0] = 'Octavos de final';
const deLaPrimera = () => Object.values(T).flat().filter(t => !t.juveniles).flatMap(t => t.p); // las correcciones van por el día, y ese día pudieron jugar también los juveniles
for (const [fecha, goles] of Object.entries(aparte.goles)) { const v = [...deLaPrimera(), ...Object.values(mza.amistosos).flat()].filter(p => p[8] === fecha); if (v.length !== 1) throw new Error(`Goles del ${fecha}: ${v.length} partidos`); v[0][5] = goles; }
for (const [f, buena] of Object.entries(aparte.fechas)) for (const p of deLaPrimera()) if (p[8] === f) p[8] = buena; // los de Mendoza, que entran después de los de arriba
for (const [f, buena] of Object.entries(aparte.fechas)) for (const [a, v] of Object.entries(mza.amistosos)) for (const p of v.filter(q => q[8] === f)) { // después de los goles, que van con la fecha de RSSSF; puede cambiar de año
  p[8] = buena; const b = buena.split('/')[2]; if (b !== a) { v.splice(v.indexOf(p), 1); (mza.amistosos[b] ??= []).push(p); }
}
for (const [fecha, r] of Object.entries(aparte.resultados)) { const v = deLaPrimera().filter(p => p[8] === fecha); if (v.length !== 1) throw new Error(`Resultado del ${fecha}: ${v.length} partidos`); const p = v[0]; [p[2], p[3], p[4] = p[4]] = r; if (!r[0]) p[5] = ''; } // los que RSSSF tiene al revés o distintos del diario; el tercero, si está, es la cancha
for (const [fecha, nota] of Object.entries(aparte.notas)) { const v = deLaPrimera().filter(p => p[8] === fecha); if (v.length !== 1) throw new Error(`Nota del ${fecha}: ${v.length} partidos`); v[0][6] = nota; }

let mal = 0, malJuveniles = 0; const suma = v => { const r = [0, 0, 0, 0, 0]; for (const [, , f, c, , , n, fuera] of v) if (f === null) r[/^Ganó/.test(n) ? 0 : 2]++; else if (!fuera) { r[f > c ? 0 : f === c ? 1 : 2]++; r[3] += f; r[4] += c; } return r; };
for (const [a, n, control] of [...Object.values(P).flat().map(s => [s[1], s[2], s[4]]), ...controles]) if (a && control) { const s = suma(torneo(a, n).p); if (`${s}` !== `${control}`) { if (torneo(a, n).juveniles) malJuveniles++; else mal++; console.log(`≠ ${n}: partidos ${s.join('-')}, tabla ${control.join('-')}`); } }
for (const x of avisos) console.log('día', x);
const enCrudo = new Map([['arg3-int98', texto('arg3-int98')]]), paraTablas = f => enCrudo.get(f) ?? enCrudo.set(f, fs.existsSync(`${dir}/${f}.html`) ? plano(f) : []).get(f);
const paginasDe = a => { const y = String(a).slice(2); return [`arg-mendoza${y}`, `arg-mendoza-prov${y}`, `arg${y}`, `argint${String(a - 1).slice(2)}b`, `arg3-int${y}`, `arg2-${y}`, `arg2-${a}`, `arg${a}`, `arg${a + 1}`, `arg${a}a`, `arg-mendoza${String(a - 1).slice(2)}`, ...(a === 1995 ? ['arg3-int96'] : [])]; }; // la Liga de los juveniles que empezó a mitad del año anterior; la Zona Centro del Argentino A 1995/96 va en 1995
const sinTabla = leerTablas(paraTablas, paginasDe, T, nombre, aparte.tablas); if (sinTabla.length) console.log('sin tabla:', sinTabla.join('; '));
for (const t of Object.values(T).flat()) if (t.juveniles) for (const p of t.p) p[7] = 1; // ya controlados con su tabla: se ven pero no se cuentan
if (op.includes('--tablas')) for (const a in T) for (const t of T[a]) for (const [tit, v, de] of t.tablas) console.log(`${a} ${t.n}${tit && `, ${tit}`} (${de ?? 'Wikipedia'}): ${v.map((x, i) => `${i + 1} ${x[0]} ${x[1]}`).join(' · ')}`);

// ---------- los planteles y las formaciones ----------
// Los planteles son los de La Copa (copa-datos.js), que ya juntó los libros, RSSSF, Transfermarkt y los diarios. Acá van sólo los nombres y la línea
// en la que jugaban: los partidos y los goles de esas fuentes están incompletos en muchos años.
global.window = {}; vm.runInThisContext(fs.readFileSync(new URL('copa-datos.js', aqui), 'utf8').replace(/^\uFEFF/, ''));
const copa = global.window.COPA_DATOS, LINEA = { POR: 0, DFC: 1, LD: 1, LI: 1, MC: 2, MCD: 2, VOL: 2, MEI: 2, DC: 3, EI: 3, ED: 3 }; // sin puesto: 5
const plantel = a => { const v = new Map; for (const x of [...(copa.anios[a] ?? []), ...(copa.temporadas[a] ?? [])]) { const n = copa.jugadores[x[0]].n; if (!v.has(n)) v.set(n, LINEA[x[1]] ?? 5); } return [...v]; };
// Las formaciones vienen de la derecha a la izquierda y del arco propio al ajeno.
const ANCHO = { 1: [.5], 2: [.66, .34], 3: [.82, .5, .18], 4: [.89, .63, .37, .11], 5: [.92, .71, .5, .29, .08] };
const formacion = ([nota, dt, once]) => { const v = once.split('; ').map(l => l.split(', ')), x = [.1, ...(v.length === 5 ? [.3, .48, .66, .84] : [.31, .55, .8])]; if (v.flat().length !== 11) throw new Error('No son once: ' + once); return { nota, ...(dt && { dt }), once: v.flatMap((l, i) => l.map((n, j) => [n, x[i], ANCHO[l.length][j]])) }; };
const temporadas = {};
const quienes = p => autores.get(p) ?? p[5]?.split(/, (?!uno|de penal|\d)| y /).filter(Boolean).map(x => [x.replace(/ \(.*/, ''), +(x.match(/\((\d)/)?.[1] ?? 1), /contra/.test(x)]), sinIniciales = n => n.replace(/^(?:[A-ZÁÉÍÓÚÑ][a-z]?\.\s?)+(?=\S)/, '');
const llano = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/rr/g, 'r');
const conGoleadores = (v, partidos, equipo, aparte) => { // se suman los del archivo aparte y, en los años con pocos nombres, los de la formación y los que hicieron goles, aunque no se sepa de qué jugaban
  const largo = v.length >= 18, esta = n => v.some(([x]) => llano(' ' + x.replace(/\./, ' ')).includes(' ' + llano(sinIniciales(n)))), suma = new Set;
  for (const [i, l] of (aparte ?? []).entries()) for (const n of l.split(', ').filter(Boolean)) { const ya = v.find(([x]) => llano(x) === llano(n)); if (!ya) v.push([n, i > 3 ? 5 : i]); else if (ya[1] === 5 && i < 4) ya[1] = i; } // arqueros, defensores, medio, ataque y sin puesto
  if (largo) return v;
  for (const [n, x] of equipo?.once ?? []) if (!esta(n)) v.push([n, x < .2 ? 0 : x < .4 ? 1 : x < .7 ? 2 : 3]);
  for (const p of partidos) for (const [n, , og] of (p[2] && quienes(p)) || []) if (!og && !esta(n)) suma.add(n.replace(/\.(?=\S)/g, '. '));
  return [...v, ...[...suma].sort((a, b) => sinIniciales(a).localeCompare(sinIniciales(b))).map(n => [n, 5])];
};
// "nombres": el nombre completo de los que otras fuentes dan con el apellido o la inicial; "fuera": los que alguna fuente pone en el club y ese año jugaban en otro
const corregido = (v, a) => {
  const r = v.filter(([n]) => !aparte.fuera[a]?.includes(n)).map(([n, l]) => [aparte.nombres[a]?.[n] ?? n, l]), sin = [...Object.keys(aparte.nombres[a] ?? {}), ...(aparte.fuera[a] ?? [])].filter(n => !v.some(x => x[0] === n));
  if (sin.length || new Set(r.map(x => x[0])).size < r.length) throw new Error(`${a}: nombres que no están o que se repiten (${sin.join(', ')})`);
  return r;
};
const mejores = v => { // sólo si se sabe quién hizo todos los goles del año
  const c = {}; for (const p of v) { if (!p[2]) continue; const g = quienes(p); if (!g) return []; for (const [n, k, og] of g) if (!og) { const ap = sinIniciales(n), x = c[ap] ??= { t: 0, n: {} }; x.t += k; x.n[n] = (x.n[n] ?? 0) + k; } }
  return Object.entries(c).flatMap(([ap, x]) => { const ini = Object.keys(x.n).filter(n => n !== ap); return ini.length > 1 ? Object.entries(x.n).map(([n, k]) => [n.replace(/\.(?=\S)/g, '. '), k]) : [[ap, x.t]]; }).sort((p, q) => q[1] - p[1] || p[0].localeCompare(q[0])).filter(x => x[1] > 1).slice(0, 12);
};
for (const a of Object.keys(T).sort()) { // los torneos de los juveniles van después de los de la Primera y como vienen, que es en orden
  const h = aparte.hojas[a]; if (!h) throw new Error('Falta la hoja de ' + a); const p = T[a].filter(t => !t.juveniles).flatMap(t => t.p), am = mza.amistosos[a]; T[a].forEach(ordenar);
  const equipos = aparte.formaciones[a] ? [formacion(aparte.formaciones[a])] : [];
  temporadas[a] = { ...h, equipos, torneos: [...T[a].filter(t => !t.juveniles).sort((p, q) => empieza(p) - empieza(q)), ...T[a].filter(t => t.juveniles)], plantel: corregido(conGoleadores(plantel(a), p, equipos[0], aparte.planteles[a]), a), goles: nac[a] ? nac[a].goleadores : mejores(p), ...(nac[a] && { golesDe: 'el Nacional' }), notas: [...(h.notas ?? []), ...(nac[a] ? [`Técnico en el Nacional: ${nac[a].dt}.`] : [])], r: suma(p) };
  if (am) temporadas[a].torneos.push({ n: 'Amistosos y torneos cortos', p: am.sort((x, y) => orden(x) - orden(y)) });
}
const viejos = Object.fromEntries(Object.entries(mza.amistosos).filter(([a]) => a < 1968 && a !== '1937').map(([a, v]) => [a, v.sort((x, y) => orden(x) - orden(y))])); // los de 1937, la gira por América, están en los libros
const todos = Object.values(temporadas).flatMap(t => t.torneos.filter(q => !q.juveniles).flatMap(q => q.p)), juveniles = Object.values(temporadas).flatMap(t => t.torneos.filter(q => q.juveniles).flatMap(q => q.p));
console.log(`${todos.length} partidos en ${Object.keys(temporadas).length} temporadas, y ${juveniles.length} de la Liga de los juveniles; ${mal} torneos no cierran con su tabla (y ${malJuveniles} de los juveniles, casi todos por un gol o dos: así están en RSSSF); sin goleadores: ${todos.filter(p => p[2] && p[5] === null).length}`);
if (op.includes('--rivales')) console.log([...new Set(todos.map(p => p[1]))].sort().join(' | '));
if (op.includes('--escribir')) {
  const linea = o => JSON.stringify(o); // un partido por renglón, para que se lea el diff
  const s = Object.entries(temporadas).map(([a, t]) => { const { torneos, ...r } = t; return `"${a}":{${linea(r).slice(1, -1)},"torneos":[\n${torneos.map(q => `{"n":${linea(q.n)},${q.juveniles ? '"juveniles":1,' : ''}${q.tablas?.length ? `"tablas":${linea(q.tablas.map(x => x.slice(0, 2)))},` : ''}"p":[\n${q.p.map(linea).join(',\n')}\n]}`).join(',\n')}\n]}`; }).join(',\n');
  fs.writeFileSync(new URL('datos/temporadas-1968-2026.json', aqui), `{"fuente":${linea(aparte.fuente)},"temporadas":{\n${s}\n},"amistosos":{\n${Object.entries(viejos).map(([a, v]) => `"${a}":[\n${v.map(linea).join(',\n')}\n]`).join(',\n')}\n}}\n`);
}

// Lee las páginas de RSSSF sobre el fútbol mendocino que arma Pablo Ciullini con el diario Los Andes: la Liga Mendocina de 1968 a 1995 (y la de los juveniles,
// de 1997 a 2009, que arma con Diario Uno), el Provincial, el Regional, el Torneo del Interior, los torneos cortos, los amistosos y los goleadores de los torneos nacionales. La usa partidos-rsssf.mjs.
const MES = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), IDA = ['Ida', 'Vuelta'], SEMI = ['Semifinal, ida', 'Semifinal, vuelta'];
// página → [desde qué renglón, torneo, control [g,e,p,gf,gc] de la tabla (0: no hay), etapas de los partidos que no tienen fecha]. Un torneo puede venir en dos tramos.
const LIGA = {
  68: [[20, 'Liga Mendocina 1968', [15, 6, 12, 39, 37]], [218, 'Final por el Regional 1968', 0, IDA], [252, 'Liga Mendocina 1968'], [560]],
  69: [[20, 'Liga Mendocina 1969', [13, 12, 2, 48, 30]], [226, 'Torneo de los 4 (1969)', 0, ['Semifinal']], [262, 'Liga Mendocina 1969'], [483, 'Clasificación a la Copa Argentina 1970', 0, ['Semifinal']], [530]],
  70: [[152, 'Liga Mendocina 1970, Zona B', [9, 3, 2, 27, 13]], [346, 'Torneo de los 4 (1970)', [0, 0, 2, 3, 5]], [403, 'Liga Mendocina 1970, Grupo Campeonato', [9, 3, 2, 25, 12]], [597], [730, 'Torneo de los 6 (1970)', [3, 1, 1, 10, 7]]],
  71: [[20, 'Liga Mendocina 1971', [17, 2, 7, 42, 20]], [284, 'Final por el Regional 1971', 0, IDA], [336, 'Liga Mendocina 1971'], [495, 'Torneo de los 4 (1971)', [1, 1, 1, 5, 6]]],
  72: [[10, 'Liga Mendocina 1972', [16, 5, 3, 48, 20]], [399, 'Final por el Nacional 1973', 0, ['Ida', 'Vuelta', 'Primer desempate, ida', 'Primer desempate, vuelta', 'Segundo desempate, ida', 'Segundo desempate, vuelta']]],
  73: [[20, 'Liga Mendocina 1973', [9, 9, 4, 39, 29]], [339, 'Torneo de los 7 (1973)', [4, 2, 0, 10, 6]], [421, 'Final por el Nacional 1974', 0, IDA]],
  74: [[10, 'Liga Mendocina 1974', [10, 6, 6, 39, 27]], [349, 'Torneo de los 7 (1974)', [2, 3, 1, 11, 6]]],
  75: [[10, 'Liga Mendocina 1975', [11, 7, 4, 40, 19]], [331, 'Torneo de los 4 (1975)', [0, 2, 1, 2, 3]]],
  76: [[10, 'Liga Mendocina 1976', [11, 10, 1, 41, 18]]],
  77: [[10, 'Liga Mendocina 1977', [12, 5, 3, 38, 14]], [322, 'Torneo de los 4 (1977)', [1, 2, 0, 2, 0]]],
  78: [[10, 'Liga Mendocina 1978', [14, 11, 2, 37, 20]], [236, 'Desempate por el Nacional 1979', 0, ['Desempate']], [241, 'Liga Mendocina 1978']],
  79: [[20, 'Liga Mendocina 1979', [14, 7, 6, 51, 35]]],
  80: [[22, 'Torneo Apertura 1980', [3, 4, 2, 10, 8]], [191, 'Final del Apertura', 0, [...SEMI, 'Final, ida', 'Final, vuelta']], [265, 'Torneo Clausura 1980', [6, 7, 5, 20, 20]], [523, 'Final del Clausura', 0, [...SEMI, 'Final, ida', 'Final, vuelta']], [583, 'Final de la Liga', 0, IDA]],
  81: [[25, 'Torneo Apertura 1981', [7, 8, 3, 25, 20]], [246, 'Final del Apertura', 0, ['Semifinal', 'Tercer puesto']], [274, 'Torneo Clausura 1981', [7, 0, 2, 17, 8]], [396, 'Final del Clausura', 0, ['Semifinal', 'Final']], [444, 'Desempate por el Regional 1982', 0, ['Segunda final']]],
  82: [[27, 'Torneo Apertura 1982', [3, 2, 5, 15, 23]], [239, 'Torneo Clausura 1982', [6, 1, 3, 16, 10]], [405, 'Final del Clausura', 0, [...SEMI, 'Tercer puesto, ida', 'Tercer puesto, vuelta']]],
  83: [[27, 'Torneo Apertura 1983', [4, 2, 4, 13, 12]], [224, 'Torneo Clausura 1983', [3, 5, 2, 9, 7]]],
  84: [[24, 'Torneo Apertura 1984', [2, 5, 4, 14, 17]], [243, 'Torneo Clausura 1984', [3, 3, 5, 12, 18]]],
  85: [[24, 'Torneo Apertura 1985', [4, 4, 3, 18, 17]], [283, 'Torneo Clausura 1985', [5, 3, 3, 16, 12]]],
  86: [[21, 'Torneo Clasificatorio 1986', [7, 1, 3, 16, 6]], [200, 'Final del Clasificatorio', 0, ['Reducido, semifinal', 'Reducido, final', 'Final']], [253, 'Torneo Oficial 1986', [6, 4, 2, 15, 9]], [476, 'Clasificación al Interior 1987', 0, ['Ida', 'Vuelta', 'Final']]],
  87: [[16, 'Torneo Apertura 1987', [4, 5, 3, 14, 9]], [241, 'Torneo Oficial 1987', [7, 3, 3, 16, 8]], [427, 'Ronda final 1987', [2, 1, 2, 6, 4]], [512, 'Clasificación al Interior 1988', 0, ['Primera ronda', 'Segunda ronda', 'Segunda ronda']]],
  88: [[23, 'Torneo Apertura 1988', [7, 3, 2, 22, 8]], [219, 'Torneo Clausura 1988', [6, 4, 2, 17, 11]], [412, 'Hexagonal 1988', [1, 2, 2, 6, 7]]],
  89: [[15, 'Torneo Apertura 1989', [5, 6, 1, 16, 7]], [270, 'Torneo General 1989', [13, 6, 5, 33, 17]], [652, 'Final del General', 0, ['Final']]],
  90: [[15, 'Torneo Apertura 1990', [8, 1, 3, 25, 16]], [256, 'Torneo Oficial 1990', [8, 9, 7, 29, 25]]],
  91: [[15, 'Torneo Apertura 1991', [3, 4, 4, 12, 14]], [205, 'Torneo Oficial 1991', [13, 5, 4, 30, 14]], [529, 'Desempate por el segundo puesto', 0, ['Desempate']]],
  92: [[14, 'Torneo Transitorio 1992', [8, 9, 3, 31, 21]], [350, 'Clasificación al Interior 1993', 0, ['Desempate']]],
  93: [[26, 'Liga Mendocina, Apertura 1992', [12, 6, 2, 36, 16]], [366, 'Liga Mendocina, Clausura 1993', [5, 7, 6, 21, 21]], [637, 'Final de la Liga', 0, ['Final']]],
  94: [[14, 'Liga Mendocina, Apertura 1993', [7, 6, 5, 25, 18]], [287, 'Liga Mendocina, Clausura 1994', [10, 3, 5, 34, 23]], [546, 'Final de la Liga', 0, ['Final']], [600], [1204, 'Torneo Transitorio 1994', [4, 2, 5, 10, 11]], [1379]],
  95: [[20, 'Liga Mendocina 1995', [8, 9, 9, 36, 34]], [448, 'Clasificación al Argentino A', [1, 2, 0, 4, 3]]],
};
// La Liga de 1997 a 2009, que jugó un equipo de juveniles (desde 2007, en la Formativa) mientras la Primera estaba en el Argentino A o la B Nacional: se ven en
// cada año pero no se cuentan (en 1996 no la jugó). Por página: [desde qué renglón, torneo, control, etapas, año de la hoja, año de los días que no lo dicen].
// Un torneo que empieza a mitad de año va en la hoja del año siguiente, como la temporada de la Primera. Un renglón sin torneo corta.
export const JUVENILES = {
  97: [[14, 'Liga Mendocina, Clasificatorio 1997', [2, 3, 7, 9, 19], 0, 1997, 1997], [239], [262, 'Liga Mendocina, Apertura 1997', [4, 8, 14, 25, 43], 0, 1998, 1997], [650],
    [1220, 'Liga Mendocina, Primera B, Clausura 1998', [8, 1, 1, 35, 9], 0, 1998, 1998], [1354, 'Liga Mendocina, Primera B, final del Clausura 1998', 0, ['Cuartos de final', 'Semifinal', 'Final'], 1998, 1998]],
  98: [[17, 'Liga Mendocina, Apertura 1998', [3, 6, 3, 15, 10], 0, 1999, 1998], [236, 'Liga Mendocina, Apertura 1998', 0, ['Interzonal', 'Interzonal'], 1999, 1998], [261],
    [392, 'Liga Mendocina, Clausura 1999', [5, 5, 2, 27, 12], 0, 1999, 1999], [622, 'Liga Mendocina, Clausura 1999', 0, ['Interzonal', 'Interzonal'], 1999, 1999], [648],
    [666, 'Liga Mendocina, final del Clausura 1999', 0, ['Semifinal'], 1999, 1999], [673]],
  99: [[18, 'Liga Mendocina, Apertura 1999', [3, 3, 6, 14, 15], 0, 2000, 1999], [244, 'Liga Mendocina, Apertura 1999', 0, ['Interzonal', 'Interzonal'], 2000, 1999], [272],
    [317, 'Liga Mendocina, reducido por el descenso 1999', 0, ['Semifinal'], 2000, 1999], [341]],
  '00': [[329, 'Liga Mendocina 2000', [6, 5, 11, 19, 34], 0, 2000, 2000], [850]],
  '01': [[158, 'Liga Mendocina, Apertura 2001', [5, 4, 2, 19, 16], 0, 2001, 2001], [287, 'Liga Mendocina, Apertura 2001', 0, ['Interzonal'], 2001, 2001], [346],
    [483, 'Liga Mendocina, Clausura 2001', [2, 2, 6, 15, 22], 0, 2002, 2001], [589, 'Liga Mendocina, Clausura 2001', 0, ['Interzonal'], 2002, 2001], [611]],
  '02': [[19, 'Liga Mendocina, Clasificatorio 2002', [2, 2, 4, 5, 11], 0, 2002, 2002], [122], [354, 'Liga Mendocina, Oficial 2002', [5, 4, 8, 19, 23], 0, 2003, 2002], [678]],
  '03': [[27, 'Liga Mendocina, Apertura 2003', [4, 3, 7, 20, 22], 0, 2003, 2003], [287], [421, 'Liga Mendocina, Clausura 2003', [6, 2, 6, 23, 23], 0, 2004, 2003], [702]],
  '04': [[24, 'Liga Mendocina, Apertura 2004', [6, 0, 7, 23, 24], 0, 2004, 2004], [230], [366, 'Liga Mendocina, Clausura 2004', [5, 1, 7, 14, 14], 0, 2005, 2004], [612]],
  '05': [[24, 'Liga Mendocina, Apertura 2005', [7, 5, 3, 28, 24], 0, 2005, 2005], [283], [429, 'Liga Mendocina, Clausura 2005', [4, 3, 8, 17, 23], 0, 2006, 2005], [706]],
  '06': [[24, 'Liga Mendocina, Apertura 2006', [1, 4, 10, 18, 34], 0, 2006, 2006], [270], [403, 'Liga Mendocina, Clausura 2006', [6, 4, 5, 21, 20], 0, 2007, 2006],
    [685, 'Liga Mendocina, promoción 2006', 0, ['Promoción'], 2007, 2006], [703]],
  '07': [[24, 'Liga Mendocina, Apertura 2007', [7, 3, 2, 18, 8], 0, 2007, 2007], [191], [642, 'Liga Mendocina, Clausura 2007', [4, 1, 7, 20, 26], 0, 2008, 2007], [800],
    [1142, 'Liga Mendocina, final de la Formativa 2007', 0, ['Final'], 2008, 2007], [1155]],
  '08': [[24, 'Liga Mendocina, Apertura 2008', [7, 3, 4, 24, 13], 0, 2008, 2008], [184], [466, 'Liga Mendocina, Clausura 2008', [8, 4, 2, 32, 12], 0, 2009, 2008], [628],
    [803, 'Liga Mendocina, final de la Formativa 2008', 0, ['Final'], 2009, 2008], [819]],
  '09': [[204, 'Liga Mendocina, Apertura 2009', [3, 2, 1, 11, 2], 0, 2009, 2009], [296, 'Liga Mendocina, Apertura 2009, segunda fase', [4, 2, 3, 15, 14], 0, 2009, 2009], [415],
    [587, 'Liga Mendocina, Clausura 2009', [5, 4, 3, 19, 15], 0, 2010, 2009], [805]],
};
const ERRATA = { '2/6/2008': '2/7/2008' }; // en la página de los juveniles de 2008, la fecha 12 del Apertura (entre el 25 de junio y el 9 de julio)
const PROV = { prov75: [[1, 'Campeonato Provincial 1975', 0], [149, 'Final del Provincial', 0, ['Desempate']]], prov76: [[1, 'Campeonato Provincial 1976', [4, 3, 1, 19, 11]]] };
export const PAGINAS = [...[...Object.keys(LIGA), ...Object.keys(JUVENILES)].map(y => `tablesa/arg-mendoza${y}`), ...Object.keys(PROV).map(p => `tablesa/arg-mendoza-${p}`), ...['clubsreg', 'clubstint', 'clubscup', 'campnac', 'campnac2', 'cv'].map(p => `tablesa/arg-mendoza-${p}`), 'tablesm/mendoza-friendlies', 'tables/63indrivadavia'];

const IR = /^(independiente|indep\.?|ind\.) ?riv(adavia|\.)?$/i, JUEGO = /^(.+?)\s+(?:\[(\d+)\])?\s*(\d+)\s?-\s?(\d+)\s*(?:\[(\d+)\])?\s+(\S.*?)\s*$/, DIA = /^\s*\[(?:\w{3},? )?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? (\d+)(?:,? ?(\d{4}))?/i;
const ARREGLO = [ // los nombres como en las temporadas de los libros
  [/^boca juniors$/i, 'Boca de Bermejo'], [/^c\.? ?d(ep|\.)?\.? ?rivadavia$|^centro dep(ortivo|\.) ?rivadavia$/i, 'Centro Deportivo Rivadavia'], [/^hurac[aá]n (lh|las heras)$/i, 'Huracán Las Heras'], [/^boca juniors.*bermejo.*$/i, 'Boca de Bermejo'], [/^tracción y talleres$/i, 'Tracción y Talleres'], [/^godoy cruz.*$/i, 'Godoy Cruz'], [/^atl+[ée]tico (club )?san martín.*$|^a\.c\. ?san martín$/i, 'Atlético San Martín'], [/^deportivo guaymal+én$/i, 'Deportivo Guaymallén'], [/^cec$/i, 'Centro Empleados de Comercio'],
];
const LUGAR = { SJ: 'San Juan', SL: 'San Luis', SR: 'San Rafael', GA: 'General Alvear', VM: 'Villa Mercedes', LR: 'La Rioja', LP: 'La Pampa', SF: 'Santa Fe', RJ: 'Río de Janeiro', PA: 'Pará', 'Gral.Deheza': 'General Deheza', 'Gral.Cabrera': 'General Cabrera', 'G.Cabr': 'General Cabrera', 'S.Francisco': 'San Francisco', 'Río IV': 'Río Cuarto', Tun: 'Tunuyán', Riv: 'Rivadavia', Brazil: 'Brasil', Czechoslovakia: 'Checoslovaquia', USA: 'Estados Unidos', Switzerland: 'Suiza', Italy: 'Italia', Mexico: 'México', 'Tunuyá': 'Tunuyán' };
const PROPIOS = { Peru: 'Selección de Perú', Czechoslovakia: 'Selección de Checoslovaquia', USSR: 'Unión Soviética', 'Argentina Youth': 'Selección juvenil argentina', 'New York Cosmos (USA)': 'Cosmos de Nueva York', 'San Juan Combined': 'Combinado de San Juan', 'San Luis Combined': 'Combinado de San Luis', 'Chile Combined': 'Combinado de Chile', 'Primera B Select': 'Combinado de la Primera B', 'Laussane-Sports (Switzerland)': 'Lausanne-Sport de Suiza', 'Newell\'s Old Boys': "Newell's", 'Racing Club': 'Racing', Independiente: 'Independiente de Avellaneda', 'San Lorenzo de Almagro': 'San Lorenzo', 'AC Fiorentina (Italy)': 'Fiorentina', 'Guarany FC (PA) (Brazil)': 'Guarany de Brasil', 'Bangu AC (Brazil)': 'Bangu de Brasil', 'América (RJ) (Brazil)': 'América de Río de Janeiro', 'Internacional Bratislava (Czechoslovakia)': 'Inter Bratislava', 'Asociación Santiago (Chile)': 'Asociación Santiago de Chile', 'Santiago League (Chile)': 'Liga de Santiago de Chile', 'Valparaíso Combined (Chile)': 'Combinado de Valparaíso', 'Liga Argentina de Football': 'Liga Argentina', 'Asociación Amateurs': 'Asociación Amateurs', 'Quilmes AC': 'Quilmes', 'Estudiantes BA': 'Estudiantes de Buenos Aires', 'Universidad de Chile (Chile)': 'Universidad de Chile', 'Mexico City XI (Mexico)': 'Combinado de Ciudad de México', 'Jalisco Select': 'Selección de Jalisco', 'Caracas Select (Venezuela)': 'Selección de Caracas', 'Arbol Verde (San Juan)': 'Árbol Verde de San Juan', 'Jorge Newbery (Junín, BA)': 'Jorge Newbery de Junín', 'Dep.Guaymallén/J.Newbery': 'Deportivo Guaymallén y Jorge Newbery', 'Arizu- Villa Atuel (SR)': 'Arizu de Villa Atuel', 'Boca Juniors Bermejo': 'Boca de Bermejo', 'Universidad de Chile U-20': 'Universidad de Chile sub-20', 'Estudiante (Río Cuarto)': 'Estudiantes de Río Cuarto', 'Ledesma': 'Atlético Ledesma', 'Atlético Ledesma (Jujuy)': 'Atlético Ledesma', 'Independiente Dolores (G.Cabr)': 'Independiente Dolores de General Cabrera' };
export function rival(n, liga) {
  n = n.trim().replace(/\s+/g, ' '); if (PROPIOS[n]) return PROPIOS[n];
  for (const [r, t] of ARREGLO) if ((liga || r.source !== '^boca juniors$') && r.test(n)) return t;
  return n.replace(/- ?Villa Atuel/, ' de Villa Atuel').replace(/^Sp\. ?/, 'Sportivo ').replace(/ ?\(([^)]*)\)?/g, (_, l) => ` de ${LUGAR[l] ?? l}`).replace(/ de Mza\.?$/, ' de Mendoza').replace(/^Sport Club Pacífico|^SC Pacífico/, 'Pacífico');
}
const TILDE = { Alvarez: 'Álvarez', Avila: 'Ávila', Avalos: 'Ávalos', Ibañez: 'Ibáñez', Baez: 'Báez', Nuñez: 'Núñez', Diaz: 'Díaz', Avaca: 'Ávaca' };
// «A.Alvarez - C.Del Bosco (2)» → [['A.Álvarez', 1], ['C.Del Bosco', 2]]
const partes = t => t.split(/\s+-\s+|\s*[;,]\s*/).map(x => x.trim()).filter(Boolean).map(x => { const n = +(x.match(/\((\d+)\)/)?.[1] ?? 1); return [x.replace(/\s*\(\d+\)/, '').replace(/\((p|pen)\)/i, '').trim().replace(/[A-Za-zñ]+$/, w => TILDE[w] ?? w), n, /\((og|e\/c|ec)\)|og$/i.test(x)]; });
const y = v => v.length > 1 ? v.slice(0, -1).join(', ') + ' y ' + v.at(-1) : v[0] ?? '';
const apellido = n => n.replace(/^(?:[A-ZÁÉÍÓÚÑ][a-z]?\.\s?)+(?=\S)/, '');
export function escribir(v) { const veces = {}; for (const [n] of v) (veces[apellido(n)] ??= new Set).add(n); return y(v.map(([n, c, og]) => `${veces[apellido(n)].size > 1 ? n.replace(/\.(?=\S)/g, '. ') : apellido(n)}${og ? ' (en contra)' : c > 1 ? ` (${c})` : ''}`)); }
// el renglón de abajo de algunos partidos: «[R.Muñoz 31; E.Figueroa 77p]», primero los del local
function conMinutos(t, lado, gf, gc) {
  const l = t.trim().slice(1, -1).split(';'); const s = gf && gc ? (l.length === 2 ? l[lado] : null) : gf ? (l.length === 1 ? l[0] : null) : null; if (s == null) return null;
  const v = []; for (let x of s.split(',').map(x => x.trim())) { const p = /\dp$/.test(x), og = /og$/.test(x), solo = /^\d+(\+\d+)?(p|gg)?$/.test(x), n = +(x.match(/\((\d)\)/)?.[1] ?? 1); if (solo) { if (!v.length) return null; v.at(-1)[1]++; if (p) v.at(-1)[3] = 1; continue; } v.push([x.replace(/\s*\(\d\)/, '').replace(/\s+\d+(\+\d+)?(p|og|gg)?$/, '').replace(/[A-Za-zñ]+$/, w => TILDE[w] ?? w), n, og, p]); }
  if (v.reduce((s, x) => s + x[1], 0) !== gf) return null;
  return y(v.map(([n, c, og, p]) => apellido(n) + (og ? ' (en contra)' : c > 1 ? ` (${c}${p ? ', uno de penal' : ''})` : p ? ' (de penal)' : '')));
}
const cancha = (resto, local) => { const c = resto.match(/\[at ([^\]]+)\]/)?.[1]; if (!c || /^independiente riv/i.test(c)) return !c || local ? null : 'En el Gargantini.'; return /malvinas/i.test(c) ? 'En el Malvinas Argentinas.' : `En la cancha de ${rival(c, 1)}.`; };
const pena = (a, b) => a === undefined ? null : `${+a > +b ? 'Ganó' : 'Perdió'} ${a} a ${b} por penales.`;

export function leerMendoza(texto) { // texto(página) → renglones. Devuelve { ligas: [[año, torneo, partidos, control, 1 si es de los juveniles]], amistosos: { año: partidos }, goles: [{ fecha, gf, gc, rival, goles, v }] }
  const ligas = [], amistosos = {}, goles = [];
  const deLiga = (pag, y0, segs, juveniles) => {
    const L = texto(pag); let dia = null, ronda = '', yy = y0; const T = new Map, cuenta = new Map;
    L.forEach((l, i) => {
      const seg = segs.filter(s => i + 1 >= s[0]).at(-1); if (!seg?.[1]) return;
      const d = l.match(DIA); if (d) { const m = MES.indexOf(d[1][0].toUpperCase() + d[1].slice(1).toLowerCase()) + 1; yy = d[3] ? +d[3] : seg[5] ? seg[5] : y0 === 1993 && /Apertura/.test(seg[1]) ? 1992 : y0 === 1994 && /Apertura/.test(seg[1]) ? 1993 : y0; dia = `${+d[2]}/${m}/${yy}`; if (juveniles) dia = ERRATA[dia] ?? dia; return; }
      const r = l.match(/^\s*Round (\d+)/); if (r) { ronda = `Fecha ${r[1]}`; if (juveniles) dia = ''; return; } // en las de juveniles, una fecha sin día no lleva el de la anterior
      if (/^\s*\d+\.|^\s*\[|^[^[]*;/.test(l)) return;
      const t = T.get(seg[1]) ?? T.set(seg[1], { p: [], control: seg[2], a: seg[4] ?? y0 }).get(seg[1]), poner = (etapa, x) => t.p.push(x);
      const w = l.match(/^(.*?)\s+(wp-lp|lp-wp)\s+([^[]*)/); if (w && (IR.test(w[1].trim()) || IR.test(w[3].trim()))) { if (/Later the match/.test(l)) { t.despues = 1; return; } const lo = IR.test(w[1].trim()), gano = (w[2] === 'wp-lp') === lo; poner(0, [ronda, rival(lo ? w[3] : w[1], 1), null, null, lo ? 'L' : 'V', '', gano ? 'Ganó los puntos.' : 'No se presentó y perdió los puntos.', 0, dia]); return; }
      const m = l.match(JUEGO); if (!m) return; const b = m[6].split(/\s{2,}|\t|\s*(?=\[)/)[0].trim(), a = m[1].trim(), lo = IR.test(a); if (!lo && !IR.test(b)) return;
      if (/Suspended.*; continued/i.test(l)) { const sig = (L[i + 1] ?? '') + (L[i + 2] ?? '') + (L[i + 3] ?? ''); if (/Riv.*\d-\d|\d-\d.*Riv/.test(sig)) return; }
      const gf = +(lo ? m[3] : m[4]), gc = +(lo ? m[4] : m[3]), n = cuenta.get(seg) ?? 0; cuenta.set(seg, n + 1); const notas = [];
      if (t.despues) { notas.push('Primero se lo dieron por perdido y después se jugó.'); t.despues = 0; }
      const su = l.match(/Suspended in '?(\d+)/i); if (su) notas.push(`Se suspendió a los ${su[1]} minutos${/not continued/.test(l) ? ' y no siguió' : /both teams lost points/.test(l) ? ' y los dos perdieron los puntos' : ''}.`);
      const lu = l.match(/\[Later (.+?) won points/); if (lu) notas.push(`Después le dieron los puntos a ${rival(lu[1], 1)}.`);
      const c = cancha(l, lo); if (c) notas.push(c); if (/\[aet\]/.test(l)) notas.push('En el alargue.'); const pe = m[2] && pena(lo ? m[2] : m[5], lo ? m[5] : m[2]); if (pe) notas.push(pe);
      const ab = /^\s*\[.*[A-Za-zñ)]\]?\s*$|^\s*\[.*\]\s*$/.test(L[i + 1] ?? '') && !DIA.test(L[i + 1]) ? conMinutos(L[i + 1], lo ? 0 : 1, gf, gc) : null;
      poner(0, [seg[3] ? seg[3][n] ?? '?' : ronda, rival(lo ? b : a, 1), gf, gc, lo ? 'L' : 'V', gf ? ab : '', notas.join(' ') || null, 0, dia]);
    });
    for (const [n, t] of T) if (t.p.length) ligas.push([t.a, n, t.p, t.control, juveniles]);
  };
  for (const k in LIGA) deLiga(`arg-mendoza${k}`, 1900 + +k, LIGA[k]);
  for (const k in JUVENILES) deLiga(`arg-mendoza${k}`, 0, JUVENILES[k], 1);
  for (const k in PROV) deLiga(`arg-mendoza-${k}`, 1900 + +k.slice(4), PROV[k]);

  // las páginas de los clubes: fecha, torneo, ciudad, [estadio], equipo, resultado, equipo, goleadores. Casi siempre el mendocino va primero, aunque sea visitante
  const fila = l => { const f = l.match(/(\d\d)[./](\d\d)[./](\d{4})/), m = f && l.slice(f.index + 10).match(/^(.*?)\s*(?:\[(\d+)[\]}])?\s*\b(\d+)-(\d+)(?!\d)\s*(?:\[(\d+)\])?\s*(\S.*)$/); if (!m) return null;
    const izq = m[1].trim().split(/\s{2,}|\t+/).map(x => x.trim()).filter(Boolean), der = m[6].split(/\s{2,}|\t+/).map(x => x.trim()).filter(Boolean), a = izq.at(-1), b = der[0].replace(/\s*\[.*$/, ''); const lo = IR.test(a); if (!lo && !IR.test(b)) return null;
    const crudo = (l.slice(f.index).match(/\[([^\]]*[A-Za-zñ][^\]]*)\]/)?.[1] ?? (/^\d/.test(l) ? der[1] : '') ?? '').trim(), lados = crudo.split(/\s*\/\s*/), gf = +(lo ? m[3] : m[4]), gc = +(lo ? m[4] : m[3]);
    let v = partes(lados.length > 1 ? lados[lo ? 0 : 1] : crudo); if (v.reduce((s, x) => s + x[1], 0) !== gf || /\?/.test(crudo) || (lados.length === 1 && !lo && gc)) v = null;
    return { fecha: `${+f[1]}/${+f[2]}/${f[3]}`, anio: +f[3], mes: +f[2], antes: izq.slice(0, -1), lo, rival: lo ? b : a, gf, gc, pen: m[2] && [lo ? m[2] : m[5], lo ? m[5] : m[2]], v: gf ? v : [], crudo, prev: l.slice(0, f.index) }; };
  const ETAPA = [[/^Group \w+ - (.*)$/, '$1'], [/Zona Oeste A - /, ''], [/^Round (\d+)$/, 'Fecha $1'], [/^Quarterfinals$/, 'Cuartos de final'], [/^Semifinals$/, 'Semifinal'], [/^Finals? ?(Winners)?$/, 'Final'], [/^Third Stage$/, 'Tercera etapa']];
  const REG = {}, casa = x => /^Mendoza$|Guaymall|Maipú|Las Heras|Godoy Cruz/i.test(x.antes.at(-1) ?? '');
  for (const pag of ['arg-mendoza-clubsreg', 'arg-mendoza-clubstint']) for (const l of texto(pag)) {
    const x = fila(l); if (!x) continue; const interior = pag.endsWith('tint'), tor = x.antes[0];
    const a = interior ? x.anio + (x.mes === 12 ? 1 : 0) : x.anio + (x.mes >= 10 ? 1 : 0), local = x.lo && casa(x) ;
    let e = interior ? (/Final Round|Third Stage/.test(tor) ? 'Ronda final' : /Second Stage/.test(tor) ? 'Segunda etapa' : /Zonal/.test(tor) ? 'Zonal Noroeste, cuartos' : a === 1995 ? 'Primera etapa' : 'Zona') : tor.replace(/^Torneo Regional - /, ''); if (!interior) for (const [r, t] of ETAPA) e = e.replace(r, t);
    const n = interior ? `Torneo del Interior ${a - 1}/${String(a).slice(2)}` : a === 1968 || a === 1980 ? `Torneo Regional ${a}` : `Torneo Regional ${a - 1}/${String(a).slice(2)}`;
    if (a === 1995) { goles.push(x); continue; } // esa temporada sale de la página del torneo
    (REG[n] ??= [a, []])[1].push([e, rival(x.rival), x.gf, x.gc, local ? 'L' : 'V', x.v ? escribir(x.v) : null, x.pen ? pena(...x.pen) : null, 0, x.fecha]);
  }
  for (const n in REG) { const [a, p] = REG[n], s = {}; for (const q of p) { const k = q[0]; if (/^(Semifinal|Cuartos de final|Final|Tercera etapa|Zonal Noroeste, cuartos)$/.test(k)) { s[k] = (s[k] ?? 0) + 1; q[0] = `${k}, ${s[k] === 1 ? 'ida' : 'vuelta'}`; } } ligas.push([a, n, p, 0]); }

  // los goleadores de la B Nacional, Primera, los Nacionales y las copas
  for (const pag of ['arg-mendoza-campnac', 'arg-mendoza-campnac2', 'arg-mendoza-clubscup']) for (const l of texto(pag)) { const x = fila(l); if (x?.antes.length) goles.push({ ...x, pag }); }

  // los amistosos y los torneos cortos, por año calendario
  const amigo = (f, etapa, p) => { const v = amistosos[+f.split('/')[2]] ??= []; if (!v.some(q => q[8] === f && q[2] === p[1] && q[3] === p[2])) v.push([etapa, ...p, 1, f]); };
  const TORNEO = [[/Cuadrangular 63rd Anniversary.*/, 'Cuadrangular 63º Aniversario'], [/Estadio Parque de Mayo Inauguration/, 'Inauguración del Parque de Mayo'], [/^Cuadrangular Internacional Vendimia$/, 'Cuadrangular Vendimia'], [/ Independiente Rivadavia$/, '']];
  for (const l of texto('mendoza-friendlies')) { if (!/^\d\d\.\d\d\.\d{4}/.test(l)) continue; const x = fila(l); if (!x) continue; let e = l.trim().split(/\t+/).at(-1).trim(); e = /^(Torneo|Cuadrangular|Copa|Estadio|Feria)/.test(e) ? TORNEO.reduce((s, [r, t]) => s.replace(r, t), e) : 'Amistoso'; amigo(x.fecha, e, [rival(x.rival), x.gf, x.gc, x.lo ? 'L' : 'V', x.gf ? null : '', x.pen ? pena(...x.pen) : null]); }
  let tit = '', a = 0, dia = null;
  for (const l of texto('arg-mendoza-cv')) {
    const t = l.match(/^((?:Torneo|Copa|Cuadrangular|Triangular|Primer|Segundo)[^[\d]*(?:\d+° [^[\d]*)?(19\d\d|20\d\d)?(?:\/\d\d)?)\s*(\(.*\))?\s*$/); if (t && t[2]) { tit = t[1].trim().replace(/\s*(19|20)\d\d(\/\d\d)?$/, ''); a = +t[2]; dia = null; continue; }
    const d = l.match(DIA); if (d) { const m = MES.indexOf(d[1][0].toUpperCase() + d[1].slice(1).toLowerCase()) + 1; dia = `${+d[2]}/${m}/${d[3] ?? a}`; if (d[3]) a = +d[3]; continue; }
    if (/^\s*\d+\.|^\s*\[|^[^[]*;/.test(l) || !dia || a >= 2002) continue; const m = l.match(JUEGO); if (!m) continue; const b = m[6].split(/\s{2,}|\t|\s*(?=\[)/)[0].trim(), lo = IR.test(m[1].trim()); if (!lo && !IR.test(b)) continue;
    const pe = m[2] && pena(lo ? m[2] : m[5], lo ? m[5] : m[2]), gf = +(lo ? m[3] : m[4]), c = cancha(l, lo); amigo(dia, tit, [rival(lo ? b : m[1], 1), gf, +(lo ? m[4] : m[3]), lo ? 'L' : 'V', gf ? null : '', [c, pe].filter(Boolean).join(' ') || null]);
  }
  amigo('27/1/1976', 'Cuadrangular 63º Aniversario', ['Huracán Las Heras', 2, 0, 'L', 'Clavelino y Lombardo', null]);
  return { ligas, amistosos, goles };
}

// Las tablas de posiciones de cada torneo desde 1968, leídas de las mismas páginas de RSSSF que los partidos. La usa partidos-rsssf.mjs.
// Una tabla es de un torneo si la fila de la Lepra tiene los mismos ganados, empatados, perdidos y goles que suman sus partidos: así no se puede
// colar la de otro año. Las que RSSSF tiene con un gol o dos de diferencia, y las de zonas que son sólo una parte del torneo, están en APARTE.
import { rival } from './partidos-mendoza.mjs';
export const PAGINAS_TABLAS = ['arg68', 'arg73', 'arg77', 'arg79', 'arg80', 'arg82', 'argint80', 'argint85b', 'argint87', 'argint88', 'argint90', 'argint93', 'argint94', 'arg3-int05'].map(f => `tablesa/${f}`);

const APARTE = [ // [año, torneo, página, fila de la Lepra en la tabla, título si el torneo tiene más de una]
  [1973, 'Liga Mendocina 1973', 'arg-mendoza73', [9, 9, 4, 39, 29]], [1973, 'Torneo de los 7 (1973)', 'arg-mendoza73', [4, 2, 0, 10, 7]], [1975, 'Campeonato Provincial 1975', 'arg-mendoza-prov75', [6, 1, 2, 11, 8]],
  [1977, 'Campeonato Nacional 1977', 'arg77', [6, 5, 3, 24, 20]], [1980, 'Torneo Regional 1980', 'argint80', [6, 3, 1, 16, 8], 'Zona'], [1982, 'Campeonato Nacional 1982', 'arg82', [8, 4, 4, 28, 30]],
  [1987, 'Torneo del Interior 1986/87', 'argint87', [9, 6, 1, 29, 10], 'Zona'], [1988, 'Torneo del Interior 1987/88', 'argint88', [1, 3, 2, 8, 8]], [1989, 'Torneo General 1989', 'arg-mendoza89', [13, 6, 5, 33, 17]],
  [1990, 'Torneo del Interior 1989/90', 'argint90', [3, 2, 1, 12, 9], 'Primera zona'], [1990, 'Torneo Oficial 1990', 'arg-mendoza90', [8, 9, 7, 29, 25]],
  [1993, 'Torneo del Interior 1992/93', 'argint93', [3, 3, 0, 8, 3], 'Primera zona'], [1993, 'Torneo del Interior 1992/93', 'argint93', [2, 2, 2, 12, 10], 'Segunda zona'],
  [1994, 'Liga Mendocina, Apertura 1993', 'arg-mendoza94', [7, 6, 5, 25, 18]], [1994, 'Torneo del Interior 1993/94', 'argint94', [5, 3, 2, 17, 12], 'Zona'],
  [2000, 'B Nacional 1999/2000, Zona Interior', 'arg2-00', [13, 6, 11, 52, 53]], [2002, 'B Nacional 2001/02, Apertura', 'arg2-02', [7, 10, 7, 31, 24]],
  [2024, 'Copa de la Liga 2024', 'arg2024', [2, 2, 10, 13, 25], 'Zona A', 15], [2025, 'Torneo Apertura 2025', 'arg2025', [7, 6, 3, 20, 17], 'Zona A'], [2025, 'Torneo Clausura 2025', 'arg2025', [3, 7, 6, 14, 17], 'Zona A', 15], // la general del torneo no es oficial
  [2026, 'Torneo Apertura 2026', 'arg2026', [10, 4, 2, 29, 15], 'Zona B'], [2026, 'Torneo Clausura 2026', 'arg2026', [6, 5, 5, 21, 24], 'Zona B'],
];
// los nombres largos, como en las temporadas de los libros
const LARGO = [
  [/Juventud Alianza|^Alianza.*San Juan/, 'Juventud Alianza de San Juan'], [/Las Paredes/, 'Defensores de Las Paredes'], [/^Alianza Fut/, 'Alianza Futbolística de Villa Mercedes'], [/Arizu/, 'Arizu de Villa Atuel'], [/Esquiú/, 'Defensores de Esquiú'], [/San Lorenzo de Alem/, 'San Lorenzo de Alem de Catamarca'],
  [/^Rosario Central/, 'Rosario Central'], [/^Vélez/, 'Vélez'], [/^River/, 'River Plate'], [/^Boca Juniors/, 'Boca Juniors'], [/^Newell/, "Newell's"], [/^Racing( Club)?$/, 'Racing'], [/^Independiente \(Ave/, 'Independiente de Avellaneda'], [/^Independiente$/, 'Independiente de Avellaneda'], [/^Huracán \(BUE/, 'Huracán'], [/^Huracán \(IWh/, 'Huracán de Ingeniero White'],
  [/^Belgrano \(COR/, 'Belgrano'], [/^Los Andes \(LdZ/, 'Los Andes'], [/^San Lorenzo( de Almagro)?$/, 'San Lorenzo'], [/^Estudiantes LP/, 'Estudiantes de La Plata'], [/^Sarmiento \(Jun/, 'Sarmiento'], [/^Instituto/, 'Instituto'],
];
export function equipo(n, f, nombre) { // la ciudad entre paréntesis sólo queda donde hace falta para no confundir
  n = n.replace(/\s+/g, ' ').trim().replace(/ (Asociación|Sociedad|Asoc\.|Soc\.) Civil$| Asociación de Fomento.*$/, ''); if (/^arg-mendoza/.test(f)) return rival(n, 1);
  if (/^arg\d\d$|^argint/.test(f)) { for (const [r, t] of LARGO) if (r.test(n)) return t; return rival(n).replace(/^Atl\. ?/, 'Atlético '); }
  const [, base, lugar = ''] = n.match(/^(.*?)\s*(?:\(([^)]*)\)?)?$/);
  const DE = [[/tucum/i, 'T'], [/san juan|s\. ?juan/i, 'SJ'], [/mendoza|mdz|mza/i, 'M'], [/jujuy|^j$/i, 'Jujuy'], [/monte com/i, 'Monte Comán'], [/ba[ñn]ado/i, 'El Bañado'], [/san rafael/i, 'San Rafael'], [/tres arr/i, 'TA'], [/entre r|uruguay|cdu/i, 'ER']];
  if (/^(San Martín|Gimnasia( y Esgrima)?|Huracán)$/.test(base) && lugar) { const c = DE.find(x => x[0].test(lugar)); if (c) return nombre(`${base} (${c[1]})`, f); if (/comodoro/i.test(lugar)) return 'Huracán de Comodoro Rivadavia'; }
  if (/^Racing$/.test(base) && lugar) return /cba|córdoba/i.test(lugar) ? 'Racing de Córdoba' : `Racing de ${lugar}`; if (/^Atlético$/.test(base) && /tucum/i.test(lugar)) return 'Atlético Tucumán'; if (/rafaela/i.test(base)) return 'Atlético de Rafaela';
  if (/^(Central|Cent\.) Córdoba$/.test(base) && lugar) return nombre(`Central Córdoba (${/ros|^r$/i.test(lugar) ? 'R' : 'SdE'})`, f); if (/^San Lorenzo$/.test(base) && /rioja/i.test(lugar)) return 'San Lorenzo de La Rioja'; if (/^Estudiantes$/.test(base) && lugar) return `Estudiantes de ${rival('X (' + lugar + ')').slice(5)}`;
  if (/^San Martín\b.*(Tucumán|SM de)/.test(n)) return 'San Martín de Tucumán'; if (/San Martín \(San Juan\)/.test(n)) return 'San Martín de San Juan'; if (/Gimnasia y Esgrima/.test(base) && /jujuy/i.test(lugar)) return 'Gimnasia y Esgrima de Jujuy'; if (/Gimnasia y Esgrima/.test(base) && /mendoza/i.test(lugar)) return 'Gimnasia y Esgrima de Mendoza';
  if (/^(Alte\. |Almirante )Brown$/.test(base) && /arrec/i.test(lugar)) return 'Almirante Brown de Arrecifes'; if (/^(General|Gral\.) ?Belgrano$/.test(base)) return 'General Belgrano de La Pampa'; if (/^C\.?A\.?I|Act\. Inf/.test(base)) return 'CAI de Comodoro Rivadavia'; if (/^Independiente$/.test(base) && /obrera/i.test(lugar)) return 'Independiente de Villa Obrera'; if (/^Unión$/.test(base) && lugar) return nombre(`Unión (${lugar})`, f);
  return nombre(base, f);
}
const FIJOS = { 'San Martín': 'San Martín de Tucumán', 'Estudiantes de Bs.As.': 'Estudiantes de Buenos Aires', 'Pacífico de Gral.Alvear': 'Pacífico de General Alvear', 'Pacífico de Gral Alvear': 'Pacífico de General Alvear' }; // el San Martín a secas es el de Tucumán: el de San Juan viene con la ciudad
const NOS = /ind[a-z]*\.? ?riv|^i\. rivadavia/i;
// puesto, equipo, jugados, ganados, empatados, perdidos, [de local y de visitante], goles, puntos
const FILA = /^[\^P\s]*(?:(\d+)\s*[.)]?)?\s*([A-ZÁÉÍÓÚÑ][^\d]*?(?:\d+ de [A-ZÁÉÍÓÚa-z]+[^\d]*?)?)\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)(?:\s+\d+\s+\d+\s+\d+\s+\d+\s+\d+\s+\d+)?\s+(\d+)\s*[- :]\s*(\d+)(?:\s+[+-]?\d+(?=\s+\d))?\s+(-?\d+)(?!,)(.*)$/;

function bloques(L) {
  const v = []; let b = null, ult = -9;
  L.flatMap(l => l.length > 300 ? l.split(/(?<=[\d\]-])\s+(?=\d{1,2}\. [A-Z])/) : [l]).forEach((l, i) => { // la página de 1997/98 tiene cada tabla en un solo renglón
    const m = l.replace(/\t/g, '    ').match(FILA); if (!m || Math.abs(m[3] - m[4] - m[5] - m[6]) > 1) return; const k = m[1] ? +m[1] : null;
    if (!b || i - ult > 5 || (k && k < Math.max(...b.f.map(x => x.k)) - 1)) { b = { i: i + 1, f: [] }; v.push(b); } ult = i;
    b.f.push({ k, n: m[2].trim(), r: m.slice(4, 9).map(Number), pt: +m[9], x: m[10].trim() });
  });
  return v;
}
export function leerTablas(texto, paginas, T, nombre, sueltas) { // T: { año: [torneos] }; los de la Liga de los juveniles traen la fila de su tabla (fila), porque varias no cierran con sus partidos. Le pone a cada torneo sus tablas: [[título, [[equipo, puntos], …]], …]
  const cache = new Map, leer = f => cache.get(f) ?? cache.set(f, bloques(texto(f))).get(f), sin = [];
  for (const a in T) for (const t of T[a]) {
    const aparte = APARTE.filter(x => x[0] === +a && x[1] === t.n), r = [0, 0, 0, 0, 0]; t.tablas = [];
    for (const [, , f, c, , , , fuera] of t.p) if (f !== null && !fuera) { r[f > c ? 0 : f === c ? 1 : 2]++; r[3] += f; r[4] += c; }
    const pedidas = aparte.length ? aparte : /^(Final|Copa Arg|Reducido|Promoción|Desempate|Serie|Supercopa)|Interior \d{4}$|^Liga Mendocina, (.*final|reducido|promoción)/.test(t.n) ? [] : paginas(+a, t.n).map(f => [a, t.n, f, t.fila || r]);
    for (const [, , f, fila, tit, cuantos] of pedidas) {
      const b = leer(f).find(b => b.f.length > 2 && b.f.length <= (cuantos ?? 99) && b.f.some(x => NOS.test(x.n) && `${x.r}` === `${fila}`)); if (!b) continue;
      t.tablas.push([tit ?? '', b.f.map(x => [NOS.test(x.n) ? 'Independiente Rivadavia' : (n => FIJOS[n] ?? n)(equipo(x.n, f, nombre)), x.pt]), `${f}:${b.i}`, b.f.reduce((s, x) => [s[0] + x.r[0] - x.r[2], s[1] + x.r[3] - x.r[4]], [0, 0]), b.f.map(x => x.k)]); if (!aparte.length) break;
    }
    for (const [y, n, tit, v] of sueltas) if (y === a && n === t.n) t.tablas.push([tit, v]);
    if (pedidas.length && !t.tablas.length) sin.push(`${a} ${t.n}`); if (aparte.length && t.tablas.length !== aparte.length) sin.push(`${a} ${t.n} (aparte)`);
  }
  return sin;
}

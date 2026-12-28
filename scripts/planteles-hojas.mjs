// Los planteles de la Copa de 1969 a 2005 que tenían pocos nombres, completados con las hojas de cada año
// (datos/temporadas-1968-2026.json: planteles, formaciones y goleadores). Lo llama scripts/historicos.mjs, que explica la FUERZA.
//
// Van aparte de historicos, en dos claves de copa-datos.js, para que las Copas del Día y los desafíos anteriores den lo mismo
// y los otros juegos no cambien:
//   sumados  {quita: planteles de historicos que ya no van, pone: {plantel: filas}} (ver ponerPlanteles en copa.html)
//   nombres  id -> el nombre más completo, de los que en los planteles viejos figuran sólo con el apellido
//
// QUIÉN ES QUIÉN: el mismo nombre con más de seis años en el medio son dos personas (tres si es una inicial, dos si es sólo el apellido). Un nombre más corto ("Naves") se junta con
//   el completo ("Alberto Naves") si hay un solo candidato, a dos años o menos y nunca juntos en un año.
// PUESTO: el de la formación de ese año; si no, el de un año cercano, si es de la misma línea; si no, la línea que dice la hoja.
//   Los que no tienen puesto en ninguna hoja sólo van si hicieron tres goles o más ese año (delanteros).
// FUERZA: los que ya estaban la conservan, o les queda la de esta regla si es más alta (menos en los Nacionales, donde sale de los partidos).
//   Titular en la formación +3, si no 0 con dos años o más en el club y -3 con uno; +1 desde tres años y +1 con 5 goles o más ese año.
import fs from 'node:fs';

const T = JSON.parse(fs.readFileSync(new URL('../datos/temporadas-1968-2026.json', import.meta.url), 'utf8')).temporadas;
// NOMBRES: {año: {nombre corto: completo}}. Quién es quién se arma con los cortos, que son los de las formaciones y los goles, y el completo se pone al final.
// FUERA: {año: [los que ese año jugaban en otro club]}
const { formaciones: F, nombres: NOMBRES, fuera: FUERA } = JSON.parse(fs.readFileSync(new URL('../datos/partidos-aparte.json', import.meta.url), 'utf8'));
const corto = (n, a) => Object.entries(NOMBRES[a] ?? {}).find(x => x[1] === n)?.[0] ?? n;

// plantel -> años que junta. Los que tienen menos de diez nombres con puesto van con el de al lado
const uno = (...v) => Object.fromEntries(v.map(a => [a, [a]]));
const PLANTELES = {
  ...uno(1969, 1970, 1971, 1972, 1974, 1975, 1976, 1977, 1978, 1979, 1981), '1983-85': [1983, 1984, 1985], ...uno(1986, 1987, 1988),
  '1989-90': [1989, 1990], ...uno(1991, 1992, 1993), '1994-95': [1994, 1995], ...uno(1996), '1997-98': [1997, 1998], ...uno(2000, 2001, 2002, 2003, 2004, 2005),
};
const QUITA = ['1969-70', '1974-76', '1989', '1994-98', '2003-04'];
const NACIONALES = [1977, 1979];
// el nivel de los que no están en NIVEL de historicos.mjs; en la liga, 70 a los que salieron campeones y si no 69
// de 2000 a 2004 va uno o dos menos que el de los que ya estaban: con el mismo, el once quedaba arriba de los de Primera de 1973
const NIVEL = { '1996': 70, '1997-98': 71, '2000': 70, '2001': 71, '2003': 70, '2004': 70 };
// años que se supieron con los planteles ya en juego: van a las carreras (scripts/carreras.mjs) y no a la Copa, para no cambiar los sorteos
const SIN_COPA = { 'Horacio García': 2000 };
// el mismo, escrito de otra manera
const MISMO = { 'O. Vaporacki': 'O. Vaporaki', 'Garín': 'Ernesto Garín' };

const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/ +/g, ' ').trim();
const LINEA = { POR: 0, DFC: 1, LD: 1, LI: 1, MC: 2, VOL: 2, MEI: 2, DC: 3, EI: 3, ED: 3 }, DE_LINEA = ['POR', 'DFC', 'MC', 'DC'];
// "J. C. Cabrera" -> [["j", "c"], "cabrera"]; "Claudio Del Bosco" -> [["claudio"], "del bosco"]
const DOBLES = /^(.*?)\s*((?:Del?|De la|Di|Dalla|Vargas|Rodríguez) \S+)$/;
function partir(n) {
  const v = n.replace(/\.(?=\S)/g, '. ').match(DOBLES) || n.replace(/\.(?=\S)/g, '. ').match(/^(.*?)\s*(\S+)$/);
  return [plano(v[1]).split(' ').filter(Boolean), plano(v[2])];
}
const compatibles = (a, b) => a.every((x, i) => i >= b.length || x === b[i] || ((x.length === 1 || b[i].length === 1) && x[0] === b[i][0]));
const largo = p => p.pila.join('').length, hueco = ([x]) => !x ? 2 : x.length === 1 ? 3 : 6;

// cada línea va de la derecha a la izquierda
function puestos(once) {
  const l = once.split('; ').map(x => x.split(', ')), P = {}, medio = l.slice(2, -1);
  const pon = (nombres, v) => nombres.forEach((n, i) => { P[n] ??= v[i]; });
  pon(l[0], ['POR']);
  pon(l[1], { 5: ['LD', 'DFC', 'DFC', 'DFC', 'LI'], 4: ['LD', 'DFC', 'DFC', 'LI'], 3: ['DFC', 'DFC', 'DFC'], 2: ['DFC', 'DFC'] }[l[1].length]);
  medio.forEach((m, i) => pon(m, i ? m.map(() => 'MEI') : { 5: ['MC', 'MC', 'VOL', 'MC', 'MC'], 4: ['MC', 'MC', 'MC', 'MC'], 3: ['MC', 'VOL', 'MC'], 2: ['VOL', 'MC'], 1: ['VOL'] }[m.length]));
  pon(l.at(-1), { 5: ['ED', 'MC', 'DC', 'MEI', 'EI'], 4: ['ED', 'DC', 'DC', 'EI'], 3: ['ED', 'DC', 'EI'], 2: ['DC', 'DC'], 1: ['DC'] }[l.at(-1).length]);
  return P;
}

export function sumarHojas({ jugadores, historicos, anios, temporadas = {} }, { IDOLOS, NIVEL: NIVELES, codigo }, ver = false) {
  // ---------- la gente: primero los que ya están en los juegos, después los de las hojas ----------
  const gente = [], avisos = [];
  const nueva = (n, id) => { const [pila, ap] = partir(n), p = { id, n, era: n, pila, ap, anios: new Set, puesto: {}, linea: {}, goles: {} }; gente.push(p); return p; };
  const porId = new Map;
  for (const [a, l] of [...Object.entries(anios), ...Object.entries(temporadas)]) if (+a >= 1964) for (const [id, pos] of l) {
    if (MISMO[jugadores[id].n]) continue;
    if (!porId.has(id)) porId.set(id, nueva(jugadores[id].n, id));
    const p = porId.get(id); p.anios.add(+a); if (pos) p.puesto[a] = pos;
  }
  const dist = (p, a) => Math.min(...[...p.anios].map(x => Math.abs(x - a)));
  function quien(n, a, nombres) {
    const [pila, ap] = partir(n);
    const mismo = gente.filter(p => (p.n === n || p.otros?.has(n)) && dist(p, a) <= hueco(pila)).sort((x, y) => (y.era === n) - (x.era === n) || dist(x, a) - dist(y, a))[0];
    if (mismo) return mismo;
    const cerca = gente.filter(p => p.ap === ap && compatibles(pila, p.pila) && dist(p, a) <= 2 && !(p.anios.has(a) && nombres.some(x => x !== n && (x === p.n || p.otros?.has(x)))));
    if (cerca.length > 1) avisos.push(`${a} ${n}: puede ser ${cerca.map(p => p.n).join(' o ')}`);
    if (cerca.length !== 1) return nueva(n);
    const p = cerca[0]; (p.otros ??= new Set([p.n])).add(n);
    if (pila.join('').length > largo(p) && !(p.pila[0]?.length > 1)) { avisos.push(`${a} ${p.n} = ${n}`); Object.assign(p, { n, pila }); } else avisos.push(`${a} ${n} = ${p.n}`);
    return p;
  }
  for (let a = 1968; a <= 2006; a++) {
    const plantel = T[a].plantel.map(([n, l]) => [corto(n, a), l]).map(([n, l]) => [MISMO[n] ?? n, l]), nombres = plantel.map(x => x[0]), de = new Map;
    // los nombres completos primero, para que los cortos encuentren a quién juntarse
    for (const [n, l] of [...plantel].sort((x, y) => partir(y[0])[0].join('').length - partir(x[0])[0].join('').length)) {
      const p = quien(n, a, nombres); de.set(n, p); p.anios.add(a); if (l < 4) p.linea[a] = l; if (NOMBRES[a]?.[n]) p.completo = NOMBRES[a][n];
    }
    // la formación y los goles nombran de otra manera: valen si en el año hay uno solo que pueda ser
    const alguien = x => { const n = x.replace('Vaporacki', 'Vaporaki'), [pila, ap] = partir(n), v = de.has(n) ? [de.get(n)] : [...new Set(de.values())].filter(p => p.ap === ap && compatibles(pila, p.pila)); return v.length === 1 ? v[0] : null; };
    if (F[a]) for (const [n, pos] of Object.entries(puestos(F[a][2]))) { const p = alguien(n); if (p) { (p.titular ??= new Set).add(a); p.puesto[a] = p.puesto[a] && !DE_LINEA.includes(p.puesto[a]) ? p.puesto[a] : pos; } else avisos.push(`${a} ${n}, de la formación: no se sabe quién es`); }
    for (const t of T[a].torneos) if (!/amistosos/i.test(t.n) && !t.juveniles) for (const x of t.p) for (const g of (x[2] && x[5] ? x[5].split(/, (?!uno|de penal|\d)| y /) : [])) {
      if (/contra/.test(g)) continue; const p = alguien(g.replace(/ \(.*/, '')); if (p) p.goles[a] = (p.goles[a] || 0) + +(g.match(/\((\d)/)?.[1] ?? 1);
    }
    for (const [n, g] of T[a].golesDe ? [] : T[a].goles) { const p = alguien(n); if (p) (p.total ??= {})[a] = g; }
  }
  // ---------- los planteles ----------
  const pone = {}, detalle = {}, nuevos = {}, usados = new Set(Object.keys(jugadores));
  const donde = Object.keys(historicos).flatMap(k => { const d = +k.slice(0, 4), h = k.length > 4 ? +(k.slice(0, 2) + k.slice(-2)) : d; return Array.from({ length: h - d + 1 }, (_, i) => [d + i, k]); });
  const filaDe = (id, a) => { const k = donde.find(x => x[0] === a)?.[1]; return k && historicos[k].find(r => r[0] === id); };
  function puestoEn(p, a) {
    const l = p.linea[a] ?? LINEA[p.puesto[a]];
    const v = Object.entries(p.puesto).map(([x, pos]) => [Math.abs(x - a), pos]).sort((x, y) => x[0] - y[0]);
    if (p.puesto[a] && !DE_LINEA.slice(1).includes(p.puesto[a])) return p.puesto[a];
    const igual = v.find(([d, pos]) => d <= 6 && !DE_LINEA.includes(pos) && LINEA[pos] === l);
    if (p.titular?.has(a) && p.puesto[a]) return p.puesto[a]; // en la formación de ese año jugó en el medio de su línea
    if (igual) return igual[1];
    if (p.puesto[a]) return p.puesto[a];
    if (l != null) return DE_LINEA[l];
    const otra = v.find(([d]) => d <= 6)?.[1] ?? DE_LINEA[Object.entries(p.linea).sort((x, y) => Math.abs(x[0] - a) - Math.abs(y[0] - a)).find(x => Math.abs(x[0] - a) <= 6)?.[1]];
    return otra ?? (p.goles[a] >= 3 ? 'DC' : null);
  }
  for (const [k, son] of Object.entries(PLANTELES)) {
    const nivel = NIVEL[k] ?? NIVELES[k] ?? (son.some(a => T[a].ganados.includes('liga')) ? 70 : 69);
    const filas = [];
    for (const p of gente) {
      const suyos = son.filter(a => p.anios.has(a) && SIN_COPA[p.n] !== a); if (!suyos.length) continue;
      const a = suyos.find(x => p.titular?.has(x)) ?? suyos[0], pos = suyos.map(x => puestoEn(p, x)).find(Boolean), ya = suyos.map(x => p.id && filaDe(p.id, x)).find(Boolean);
      // el que ya estaba sólo cambia de "defensor" a "lateral", por ejemplo, si la formación de ese año lo dice
      const queda = ya && (NACIONALES.includes(+k) || !DE_LINEA.includes(ya[1]) || !p.titular?.has(a) || LINEA[p.puesto[a]] !== LINEA[ya[1]]);
      if (!pos) { avisos.push(`${k} ${p.n}: sin puesto, no va`); continue; }
      const n = p.anios.size - (p.n in SIN_COPA), por = []; let v;
      if (IDOLOS[p.n]) { v = IDOLOS[p.n]; por.push('ídolo'); } else {
        v = p.titular?.has(a) ? 3 : n > 1 ? 0 : -3; por.push(v === 3 ? 'titular' : v ? 'un año' : `${n} años`);
        if (n >= 3) { v++; por.push(`${n} años en el club`); }
        if (suyos.some(x => p.goles[x] >= 5)) { v++; por.push('goleador'); }
      }
      let rt = nivel + v;
      if (ya && (NACIONALES.includes(+k) || ya[3] >= rt)) { rt = ya[3]; por.splice(0, 9, 'como estaba'); }
      filas.push({ p, pos: queda ? ya[1] : pos, rt, por: por.join(', '), pj: ya?.[4] || 0, g: ya?.[5] || suyos.reduce((s, x) => s + (p.total?.[x] || 0), 0), era: !!ya });
    }
    for (const f of filas) if (!f.p.id) {
      const id = codigo(f.p.n), repe = usados.has(id); // un homónimo de otra época
      f.p.id = repe ? codigo(`${f.p.n} ${Math.min(...f.p.anios)}`) : id;
      if (usados.has(f.p.id)) throw new Error(`código repetido ${f.p.id}: ${f.p.n}`);
      usados.add(f.p.id); nuevos[f.p.id] = { n: f.p.n, img: null };
    }
    filas.sort((x, y) => y.rt - x.rt);
    pone[k] = filas.map(f => [f.p.id, f.pos, 0, f.rt, f.pj, f.g, 0, 0, 0]);
    detalle[k] = { nivel, filas: filas.map(f => ({ n: f.p.n, pos: f.pos, rt: f.rt, por: f.por, era: f.era })) };
  }
  for (const [a, l] of Object.entries(FUERA)) for (const p of gente) if (l.includes(p.n)) p.anios.delete(+a);
  for (const p of gente) if (p.completo && p.id) p.n = p.completo;
  const nombres = Object.fromEntries(gente.filter(p => p.id && (jugadores[p.id] ?? nuevos[p.id]).n !== p.n && Object.values(pone).some(l => l.some(r => r[0] === p.id))).map(p => [p.id, p.n]));
  if (ver) {
    for (const [k, d] of Object.entries(detalle)) {
      const top = d.filas.slice(0, 11), c = {}; for (const f of d.filas) c[f.pos] = (c[f.pos] || 0) + 1;
      console.log(`\n=== ${k}: ${d.filas.filter(f => f.era).length} -> ${d.filas.length} · nivel ${d.nivel} · 11 mejores ${(top.reduce((s, x) => s + x.rt, 0) / top.length).toFixed(1)} · ${Object.entries(c).map(x => x.join(' ')).join(', ')}`);
      console.log('  ' + d.filas.map(f => `${f.era ? '' : '+'}${f.n} ${f.pos} ${f.rt} (${f.por})`).join('; '));
    }
    console.log('\nNombres completos: ' + Object.entries(nombres).map(([id, n]) => `${(jugadores[id] ?? nuevos[id]).n} = ${n}`).join('; ') + '\n\n' + avisos.join('\n'));
  }
  // para scripts/carreras.mjs: la gente con su puesto y sus goles de cada año
  for (const p of gente) p.en = a => ({ pos: puestoEn(p, a) ?? 0, g: Math.max(p.goles[a] || 0, p.total?.[a] || 0) });
  return { sumados: { quita: QUITA, pone }, nombres, jugadores: nuevos, gente };
}

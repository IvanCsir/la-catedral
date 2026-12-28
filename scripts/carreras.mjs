// La carrera de cada jugador de 1968 a hoy, para la grilla, ¿Quién es? y ¿De qué año es? (js/jugadores.js). Lo llama scripts/historicos.mjs.
//   carreras  {año: [[id, puesto o 0, partidos o null, goles]]}
//
// QUIÉNES   hasta 2007, los planteles de las hojas (scripts/planteles-hojas.mjs); de 2008 en adelante, Transfermarkt más los que faltaban:
//           de 2009 y de 2013 a 2017 tiene sólo de 4 a 13 partidos por temporada, y se completa con datos/jugados-2008-2018.json (StatsCrew),
//           que tiene a todos los que jugaron en la liga. Desde 2008 no falta nadie.
//           Los que están en `planteles` de datos/partidos-aparte.json y no jugaron van con 0 partidos, como en temporadas.html.
// PARTIDOS  hasta 2007 sólo los de los Nacionales; después, el más alto de las dos fuentes (StatsCrew no cuenta las copas).
// GOLES     los de los partidos de las hojas, que desde 1996 tienen el goleador de todos los oficiales. Si otra fuente da uno más, va ese.
import fs from 'node:fs';

const leer = f => JSON.parse(fs.readFileSync(new URL(`../datos/${f}`, import.meta.url), 'utf8')).temporadas;
const T = leer('temporadas-1968-2026.json'), LIGA = leer('jugados-2008-2018.json');
const PLANTELES = JSON.parse(fs.readFileSync(new URL('../datos/partidos-aparte.json', import.meta.url), 'utf8')).planteles;
const HOJAS = 2006, LIGA_HASTA = 2018, ULTIMO = Math.max(...Object.keys(T).map(Number));
const PUESTO = { G: 'POR', D: 'DFC', M: 'MC', F: 'DC' };
// el mismo jugador, con otro de sus nombres o escrito distinto (nombre de StatsCrew o de las hojas -> el nuestro)
const ES = {
  'Emanuel Torres': 'Emmanuel Torres', 'Carlos Torres': 'Emmanuel Torres', 'Federico Lezcano': 'Federico Lescano', 'Ezequiel Palacio': 'Roberto Palacio',
  'Patricio Pomba': 'Federico Pomba', 'Lucio Ceresetto': 'Lucio Cereseto', 'Emanuel Guirado': 'Néstor Guirado', 'Daniel Garipe': 'César Garipe', 'José Brusco': 'Sebastián Brusco',
  'Diego Cabaña': 'Daniel Cabaña', 'Cristian Gautier': 'Hernán Gautier', 'Carlos Rearte': 'Javier Rearte', 'Alexis Vizcarra': 'Alexis Viscarra', 'Eyal Strahman': 'Eial Strahman',
  'Garín': 'Ernesto Garín', 'Piriz Alves': 'Víctor Píriz', 'Giarrizo': 'Fernando Giarrizzo', 'Landa Garza': 'Patricio Landa', 'Banegas': 'Leandro Benegas', 'Di Santo': 'Lautaro Disanto',
  'Michelli': 'Ezequiel Michelli', 'Marchio': 'Julián Marchioni', 'Nigro': 'Franco Negri',
};
// los que en las hojas quedaron como dos (y los que tienen el mismo nombre con tres años o menos en el medio)
const UNIR = { 'A. Pregrasso': 'Adolfo Pregrasso', 'Omar Arturo Antonietti': 'Omar Antonietti' };
// lo que dos con el mismo apellido hicieron en un año, cuando la hoja no aclara (por StatsCrew, la ficha de Diego Cardozo en Wikipedia y el blog de José Carluccio)
const DE_QUIEN = { '2007 R. Gómez': 'Rodrigo Gómez', '2014 Cardozo': 'Diego Cardozo', '2015 Cardozo': 'Diego Cardozo', '2015 Méndez': 'José Méndez', '2015 Torres': 'Emmanuel Torres', '2008 Fernández': 'Marcos Fernández', '2008 Torres': 'Emmanuel Torres', '2017 Rodríguez': 'Sergio Rodríguez', '2017 Rodríguez Budes': 'Sergio Rodríguez' };

const palabras = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ').split(' ').filter(Boolean);
// ¿"R. Gómez" o "Gómez" puede ser "Rodrigo Gómez"?
const puede = (corto, largo) => { const c = palabras(corto), l = palabras(largo); return c.every(w => w.length > 1 ? l.includes(w) : l.some(x => x[0] === w)); };

// [[nombre, goles]] de un partido de la hoja
const goleadores = t => [...(t || '').matchAll(/([^,()]+?)(?: \(([^)]*)\))?(?:, | y |$)/g)].filter(m => !/contra/.test(m[2] || '')).map(m => [m[1].trim(), +(m[2]?.match(/^\d+/)?.[0] ?? 1)]);

export function armarCarreras(datos, gente, codigo, ver = false) {
  const { jugadores, anios, temporadas } = datos, C = {}, nuevos = {}, avisos = [];
  const nombre = id => nuevos[id]?.n ?? datos.nombres?.[id] ?? jugadores[id].n;
  const alta = (n, a) => { let id = codigo(n); if (jugadores[id] || nuevos[id]) id = codigo(`${n} ${a}`); if (jugadores[id] || nuevos[id]) throw new Error(`código repetido: ${n}`); nuevos[id] = { n, img: null }; return id; };
  const poner = (a, id, d) => { const f = (C[a] ??= new Map).get(id) ?? { pos: 0, pj: null, g: 0 }; C[a].set(id, { pos: f.pos || d.pos || 0, pj: d.pj == null ? f.pj : Math.max(f.pj ?? 0, d.pj), g: Math.max(f.g, d.g || 0) }); };

  // ---------- hasta 2006: las hojas ----------
  const uno = {}, va = p => Math.min(...p.anios), viene = p => Math.max(...p.anios); // uno: de los que tenían dos códigos, cuál queda
  for (const p of gente) if (p.id && va(p) >= 1968) { const o = gente.find(q => q !== p && q.id && q.n === (UNIR[p.n] ?? p.n) && (UNIR[p.n] || va(q) < va(p)) && va(p) - viene(q) <= 3 && va(q) - viene(p) <= 3); if (o) uno[p.id] = o.id; }
  for (const p of gente) for (const a of p.anios) if (a >= 1968 && a <= HOJAS) { if (!p.id) { p.id = alta(p.n, a); if (p.completo) nuevos[p.id].n = p.completo; } poner(a, uno[p.id] ?? p.id, p.en(a)); }
  // ---------- los planteles que ya estaban ----------
  for (const [id, j] of Object.entries(jugadores)) if (ES[j.n] && ES[j.n] !== j.n && j.n !== 'Cristian Gautier') { const o = Object.keys(jugadores).find(x => jugadores[x].n === ES[j.n]); if (o) uno[id] = o; }
  for (const [a, l] of Object.entries(anios)) if (+a >= 1968) for (const [id, pos, pj, g, gl] of l) if (+a > HOJAS || C[a].has(uno[id] ?? id)) poner(a, uno[id] ?? id, { pos, pj: pj || null, g: (g || 0) + (gl || 0) });
  for (const [a, l] of Object.entries(temporadas)) for (const [id, pos, , , pj, g] of l) poner(a, id, { pos, pj: +a === 2008 ? null : pj, g });
  // ---------- 2008 a 2018: todos los que jugaron en la liga ----------
  const quien = (n, a, lejos) => {
    const cerca = d => [...new Set(Object.entries(C).filter(([x]) => Math.abs(x - a) <= d).flatMap(([, m]) => [...m.keys()]))];
    const m = ES[n] ?? n;
    for (const d of lejos ? [0, 1, 3, 6] : [0]) { const v = cerca(d), x = v.filter(id => nombre(id) === m), y = x.length ? x : v.filter(id => puede(m, nombre(id))); if (y.length) return y.length === 1 ? y[0] : null; }
  };
  for (const t of LIGA) {
    const suma = new Map;
    for (const [n, p, pj, g] of t.jugadores) {
      const son = t.anios, a = son.at(-1), suyo = son.map(x => quien(n, x)).find(Boolean) ?? quien(n, a, true) ?? alta(ES[n] ?? n, a);
      if (suma.has(suyo)) throw new Error(`${t.t}: ${n} y ${suma.get(suyo)} son ${nombre(suyo)}`);
      suma.set(suyo, n);
      if (ver && palabras(n).join() !== palabras(nombre(suyo)).join()) avisos.push(`${t.t}: ${n} = ${nombre(suyo)}`);
      // la página de 2016 junta esa temporada, de 21 fechas, con la 2016/17: el que jugó más estuvo en la segunda, y los partidos van juntos en la última suya
      const en = son.filter(x => C[x].has(suyo)); if (!en.length || (son.length > 1 && pj > 21 && !en.includes(2017))) en.push(2017 === a ? 2017 : a);
      const u = Math.max(...en), otros = son.filter(x => x !== u).reduce((s, x) => s + (C[x].get(suyo)?.g || 0), 0);
      for (const x of en) if (x !== u) C[x].get(suyo).pj = 0;
      const f = C[u].get(suyo), pos = PUESTO[p[0]] ?? 0;
      if (t.t === '2014') C[u].set(suyo, { pos: f?.pos || pos, pj: Math.max(f?.pj ?? 0, (f?.liga ?? 0) + pj), g: Math.max(f?.g ?? 0, (f?.gl ?? 0) + g) });
      else { poner(u, suyo, { pos, pj, g: Math.max(0, g - otros) }); if (t.t === '2013-14') Object.assign(C[u].get(suyo), { liga: pj, gl: g }); }
    }
  }
  // ---------- los goles de cada partido, de 2007 en adelante ----------
  const cuenta = {};
  for (let a = HOJAS + 1; a <= ULTIMO; a++) for (const t of T[a].torneos) if (!/amistosos/i.test(t.n) && !t.juveniles) for (const x of t.p) for (const [n, g] of goleadores(x[5])) {
    const id = quien(DE_QUIEN[`${a} ${n}`] ?? n, a) ?? (a === HOJAS + 1 ? alta(DE_QUIEN[`${a} ${n}`] ?? n, a) : null);
    if (!id) { avisos.push(`${a} ${n} (${g}): ${id === null ? 'puede ser más de uno' : 'no está en el plantel'}`); continue; }
    (cuenta[id] ??= {})[a] = (cuenta[id][a] || 0) + g;
  }
  for (const [id, v] of Object.entries(cuenta)) {
    for (const [a, g] of Object.entries(v)) if (+a <= LIGA_HASTA - 1) poner(a, id, { g });
    // desde 2018 Transfermarkt está completo, pero corta las temporadas en otro lado: se comparan los totales
    const suyas = Object.entries(C).filter(([a, m]) => +a >= LIGA_HASTA && m.has(id)), tm = suyas.reduce((s, [, m]) => s + m.get(id).g, 0), hoja = Object.entries(v).reduce((s, [a, g]) => s + (+a >= LIGA_HASTA ? g : 0), 0);
    if (hoja > tm) { const [a] = suyas.sort((x, y) => (v[y[0]] || 0) - y[1].get(id).g - (v[x[0]] || 0) + x[1].get(id).g)[0]; C[a].get(id).g += hoja - tm; }
  }
  // ---------- los que estuvieron en el plantel sin jugar, de 2007 en adelante ----------
  for (const [a, lineas] of Object.entries(PLANTELES)) if (+a > HOJAS) lineas.forEach((l, i) => {
    for (const n of l.split(', ').filter(Boolean)) {
      if (quien(n, +a)) continue;
      const id = quien(n, +a, true) ?? alta(ES[n] ?? n, +a);
      poner(a, id, { pos: ['POR', 'DFC', 'MC', 'DC', 0][i], pj: 0 });
      if (ver) avisos.push(`${a} ${n}: en el plantel, sin partidos`);
    }
  });
  const carreras = Object.fromEntries(Object.entries(C).map(([a, m]) => [a, [...m].map(([id, f]) => [id, f.pos, f.pj, f.g])]));
  if (ver) {
    console.log('\nCarreras (plantel, y los que se suman a los que tenían los juegos; goles de antes y de ahora):');
    for (const [a, l] of Object.entries(carreras)) { const ya = new Set([...(anios[a] || []), ...(temporadas[a] || [])].map(r => r[0])), ga = [...(anios[a] || []).map(r => (r[3] || 0) + (r[4] || 0)), ...(temporadas[a] || []).map(r => r[5])].reduce((s, x) => s + x, 0);
      console.log(`${a}: ${ya.size} -> ${l.length} · goles ${ga} -> ${l.reduce((s, r) => s + r[3], 0)}`); }
    console.log(avisos.join('\n'));
  }
  return { carreras, jugadores: nuevos };
}

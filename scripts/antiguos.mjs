// Quién es quién en los planteles de 1913 a 1967 (datos/temporadas-1913-1967.json), para los juegos.
//
// El libro nombra a la misma persona de varias formas ("Baglione", "Baglione, Pedro"). Acá se juntan:
//   - el mismo nombre con más de seis años en el medio son dos personas (igual que en js/temporadas.js)
//   - un nombre más corto se suma al completo si hay un solo candidato, a dos años o menos y nunca juntos en un plantel
//
// PUESTO: el libro no lo da y en la lista tiene un solo color para defensores y delanteros, así que sale de las formaciones: las del libro (dónde está parado) y las de RSSSF (datos/planteles-1913-1998.json).
// Si nunca aparece en una: arquero con línea 0, mediocampista con línea 2, delantero si hizo tres goles o más en un año.
// Los demás quedan sin puesto: están en la grilla y en "¿De qué año es?", pero no en la Copa ni de misterioso.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = f => JSON.parse(fs.readFileSync(path.join(RAIZ, 'datos', f), 'utf8')).temporadas;
const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').trim();
const partes = n => { const [ap, pila = ''] = n.split(', '); return [ap, pila]; };
const esInicial = pila => !!pila && /^(\S\.\s*)+$/.test(pila);
const completo = pila => !!pila && !esInicial(pila);
// ¿"J. M." o "" pueden ser "Juan Manuel"?
function compatible(corto, largo) {
  if (!corto) return true;
  if (!esInicial(corto) || !largo) return false;
  const a = corto.match(/\p{L}(?=\.)/gu).map(plano), b = largo.split(/[\s.]+/).filter(Boolean).map(x => plano(x)[0]);
  return a.every((x, i) => b[i] === x);
}
const linea = x => x < 0.2 ? 'POR' : x < 0.38 ? 'DFC' : x < 0.62 ? 'MC' : 'DC';
// El puesto para la Copa, donde hacen falta laterales y extremos: el de hoy con el mismo número que tenía en el 2-3-5
// (el half derecho era el 4, que hoy es lateral). El equipo ataca hacia la derecha, así que la izquierda está arriba:
// los que siguieron en 1968 lo confirman (Vergara lateral izquierdo, Yácomo derecho, Fernández y Albornoz extremos).
const corte = (y, puestos, cortes) => puestos[cortes.filter(c => y >= c).length];
const enCopa = (x, y) => ({
  POR: () => 'POR',
  DFC: () => corte(y, ['LI', 'DFC'], [0.5]),                                    // 3 y 2
  MC: () => corte(y, ['DFC', 'VOL', 'LD'], [0.38, 0.62]),                       // 6, 5 y 4
  DC: () => corte(y, ['EI', 'MEI', 'DC', 'MC', 'ED'], [0.21, 0.42, 0.58, 0.78]), // 11, 10, 9, 8 y 7
})[linea(x)]();

// [{ n, desde, hasta, pos, completo, anios: { año: { goles, titular, copa } } }], donde copa es el puesto para la Copa, por orden de aparición.
// También nombres (como figura en el libro) y votos ([año, puesto] de cada formación), para scripts/lineas-antiguos.mjs
export function armarAntiguos() {
  const T = leer('temporadas-1913-1967.json'), RS = leer('planteles-1913-1998.json');
  let gente = [];
  const porNombre = new Map();
  for (const a of Object.keys(T).map(Number)) for (const [n, l] of T[a].plantel) {
    let v = porNombre.get(n); if (!v) porNombre.set(n, v = []);
    let p = v.at(-1);
    if (!p || a - p.anios.at(-1) > 6) { const [ap, pila] = partes(n); v.push(p = { ap, pila, anios: [], lineas: [], nombres: new Set([n]) }); gente.push(p); }
    p.anios.push(a); p.lineas.push(l);
  }
  // juntar los nombres cortos con el completo
  for (let sigue = true; sigue;) {
    sigue = false;
    for (const c of gente) {
      if (completo(c.pila)) continue;
      const cerca = gente.filter(p => p !== c && plano(p.ap) === plano(c.ap) && p.pila.length > c.pila.length && compatible(c.pila, p.pila)
        && Math.min(...p.anios.flatMap(x => c.anios.map(y => Math.abs(x - y)))) <= 2);
      if (cerca.length !== 1) continue;
      const p = cerca[0];
      if (p.anios.some(a => c.anios.includes(a)) || p.lineas.includes(0) !== c.lineas.includes(0)) continue;
      p.anios.push(...c.anios); p.lineas.push(...c.lineas); c.nombres.forEach(n => p.nombres.add(n));
      gente = gente.filter(x => x !== c); sigue = true; break;
    }
  }
  // 1916 no tiene lista de jugadores, pero sí la formación: se agregan los que estuvieron un año antes o después
  for (const a of Object.keys(T).map(Number)) if (!T[a].plantel.length) for (const e of T[a].equipos) for (const [n] of e.once) {
    const [, pila, ap] = n.match(/^((?:\p{L}\.\s*)*)(.+)$/u);
    const son = gente.filter(p => plano(p.ap) === plano(ap) && p.anios.some(x => Math.abs(x - a) <= 1) && compatible(pila.trim(), p.pila));
    if (son.length > 1) throw new Error(`${a}: ${n} puede ser más de uno`);
    if (son.length) son[0].anios.push(a);
    else gente.push({ ap, pila: pila.trim(), anios: [a], lineas: [], nombres: new Set() });
  }
  // goles, y años en que sólo figura como goleador
  for (const p of gente) {
    p.goles = {};
    const d = Math.min(...p.anios), h = Math.max(...p.anios);
    for (const a of Object.keys(T).map(Number)) for (const [n, g, contra] of T[a].goles || []) {
      if (contra || !p.nombres.has(n) || a < d - 2 || a > h + 2) continue;
      p.goles[a] = (p.goles[a] || 0) + g;
      if (!p.anios.includes(a)) p.anios.push(a);
    }
    p.anios.sort((x, y) => x - y);
  }
  // formaciones: a quién corresponde cada nombre ("A. López", "Belmonte")
  const sinDueno = [];
  const votos = new Map(gente.map(p => [p, []]));
  function votar(a, nombre, pos, copa) {
    const w = nombre.replace(/\./g, '. ').trim().split(/\s+/);
    for (let k = 0; k < w.length; k++) { // el apellido puede tener más de una palabra: "Dalla Benetta"
      const ap = plano(w.slice(k).join(' ')), pila = w.slice(0, k).join(' ');
      const son = gente.filter(p => p.anios.includes(a) && plano(p.ap) === ap && (!pila || !p.pila || compatible(pila, p.pila) || plano(p.pila).split(' ')[0] === plano(pila).split(' ')[0]));
      if (son.length === 1) { votos.get(son[0]).push([a, pos, copa]); return; }
      if (son.length) break;
    }
    sinDueno.push(`${a} ${nombre}`);
  }
  for (const a of Object.keys(T).map(Number)) {
    for (const e of T[a].equipos) for (const [n, x, y] of e.once) votar(a, n, linea(x), enCopa(x, y));
    for (const j of RS[a]?.jugadores || []) if (j.pos && j.fuentes.includes('rsssf')) votar(a, j.n, j.pos);
  }
  const gentes = gente.map(p => {
    const masVeces = l => { const c = {}; for (const x of l) if (x) c[x] = (c[x] || 0) + 1; return Object.keys(c).sort((x, y) => c[y] - c[x])[0] || null; };
    let pos = masVeces(votos.get(p).map(v => v[1]));
    if (p.lineas.includes(0)) pos = 'POR';
    else if (!pos && Math.max(0, ...Object.values(p.goles)) >= 3) pos = 'DC';
    else if (!pos && p.lineas.length && p.lineas.every(l => l === 2)) pos = 'MC';
    // en la Copa, el de la formación de ese año; si no estuvo, el que más ocupó en las otras
    const copa = a => pos === 'POR' ? 'POR' : masVeces(votos.get(p).filter(v => v[0] === a).map(v => v[2])) || masVeces(votos.get(p).map(v => v[2])) || pos;
    const anios = {};
    for (const a of p.anios) anios[a] = { goles: p.goles[a] || 0, titular: votos.get(p).some(v => v[0] === a), copa: copa(a) };
    return { n: p.pila ? `${p.pila} ${p.ap}` : p.ap, completo: completo(p.pila), desde: p.anios[0], hasta: p.anios.at(-1), pos, anios, nombres: p.nombres, votos: votos.get(p) };
  });
  const campeones = Object.keys(T).map(Number).filter(a => T[a].ganados.includes('liga'));
  return { gente: gentes, sinDueno, campeones };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { gente, sinDueno } = armarAntiguos();
  for (const p of gente) console.log(`${p.pos || '-'}`.padEnd(4), p.n.padEnd(28), Object.entries(p.anios).map(([a, x]) => a.slice(2) + (x.titular ? '*' : '') + (x.goles ? `(${x.goles})` : '')).join(' '));
  console.log(`\n${gente.length} jugadores, ${gente.filter(p => p.pos).length} con puesto, ${gente.filter(p => p.completo).length} con nombre y apellido`);
  console.log('De las formaciones, sin jugador claro: ' + sinDueno.join(', '));
}

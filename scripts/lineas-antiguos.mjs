// Corrige la línea de cada jugador en los planteles de 1913 a 1967 (datos/temporadas-1913-1967.json), para temporadas.html.
//
// En el libro la línea viene por color y hay uno solo para defensores y delanteros. Cada año, la línea sale de:
//   1. la formación de ese año (las del libro o las de RSSSF)
//   2. si no estuvo en ninguna, la de las formaciones de otros años que no contradiga al color; si empatan, la del año más cercano
//   3. si nunca estuvo en una, el color: arquero o mediocampista; y de los otros, delantero si hizo tres goles o más en un año
//      (de los que sí tienen formación, nueve de cada diez con esos goles eran delanteros)
//   4. si no, queda 4: defensor o delantero, no se sabe cuál
//
// Uso: node scripts/lineas-antiguos.mjs [--escribir]. Se puede correr de nuevo: no cambia lo ya corregido.
import fs from 'node:fs';
import { armarAntiguos } from './antiguos.mjs';

const ARCHIVO = new URL('../datos/temporadas-1913-1967.json', import.meta.url);
const LINEA = { POR: 0, DFC: 1, MC: 2, DC: 3 };
const NOMBRES = ['arquero', 'defensor', 'mediocampista', 'delantero', 'defensor o delantero'];

// la que más se repite; si empatan, la del año más cercano
function masVeces(votos, anio) {
  const cuenta = {}, lejos = {};
  for (const [a, l] of votos) { cuenta[l] = (cuenta[l] || 0) + 1; lejos[l] = Math.min(lejos[l] ?? 99, Math.abs(a - anio)); }
  return +Object.keys(cuenta).sort((x, y) => cuenta[y] - cuenta[x] || lejos[x] - lejos[y])[0];
}

export function lineaDe(p, anio, color) {
  if (color === 0) return 0;
  const votos = p.votos.map(([a, pos]) => [a, LINEA[pos]]).filter(v => v[1]); // un arquero con otro color es un homónimo
  const posibles = color === 2 ? [2] : [1, 3, 4];
  for (const v of [votos.filter(v => v[0] === anio), votos]) {
    const van = v.filter(x => posibles.includes(x[1]));
    if (v.length) return masVeces(van.length ? van : v, anio);
  }
  if (color === 2 || color === 3) return color;
  return Object.values(p.anios).some(x => x.goles >= 3) ? 3 : 4;
}

const { gente } = armarAntiguos();
const cambios = {};
let n = 0;
const nuevo = fs.readFileSync(ARCHIVO, 'utf8').split('\n').map(renglon => {
  const m = renglon.match(/^"(\d{4})":/);
  if (!m) return renglon;
  const anio = +m[1];
  return renglon.replace(/"plantel":(\[(?:\["(?:[^"\\]|\\.)*",\d\],?)*\])/, (_, lista) => '"plantel":' + JSON.stringify(JSON.parse(lista).map(([nombre, color]) => {
    const p = gente.find(g => g.nombres.has(nombre) && g.anios[anio]);
    if (!p) throw new Error(`${anio}: no encuentro a ${nombre}`);
    const linea = lineaDe(p, anio, color); n++;
    if (linea !== color) (cambios[`${NOMBRES[color]} -> ${NOMBRES[linea]}`] ??= []).push(`${nombre} ${anio}`);
    return [nombre, linea];
  })));
}).join('\n');
for (const [k, v] of Object.entries(cambios)) console.log(`${k} (${v.length}): ${v.join('; ')}\n`);
const total = Object.values(JSON.parse(nuevo).temporadas).reduce((s, t) => s + t.plantel.length, 0);
if (n !== total) throw new Error(`quedaron ${total - n} sin revisar`);
console.log(`${n} revisados, ${Object.values(cambios).flat().length} cambian`);
if (process.argv.includes('--escribir')) fs.writeFileSync(ARCHIVO, nuevo);

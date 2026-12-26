// El historial de la Lepra contra cada club del juego de los escudos, de los partidos oficiales de 1913 a hoy. Las cuentas y los nombres salen de js/rivales-datos.js, como en rivales.html.
//   node scripts/historial-escudos.mjs --escribir    guarda escudos/historial.json: {id del club: [jugados, ganados, empatados, perdidos, goles a favor, en contra, año del último, id en rivales.html]}
// Correrlo cuando cambian las hojas o los escudos. Los que se definieron por penales cuentan como empates.
import fs from 'node:fs';
import { rivales, balance } from '../js/rivales-datos.js';

const leer = f => JSON.parse(fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const { clubes } = leer('escudos/escudos.json'), R = rivales(leer('datos/temporadas-1913-1967.json'), leer('datos/temporadas-1968-2026.json'));
const salida = {}, sin = [];
for (const c of clubes) {
  const r = R.find(x => x.escudo === c.c), p = r?.p.filter(x => x.tipo === 'o') ?? [], b = balance(p);
  if (b.n) salida[c.id] = [b.n, b.g, b.e, b.p, b.gf, b.gc, p.at(-1).a, r.id]; else sin.push(c.c);
}
console.log(`${Object.keys(salida).length} clubes con historial; nunca jugaron: ${sin.join(', ')}`);
if (process.argv.includes('--escribir')) fs.writeFileSync(new URL('../escudos/historial.json', import.meta.url), '{\n' + Object.entries(salida).map(([k, v]) => ` "${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');

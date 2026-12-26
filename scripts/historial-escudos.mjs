// El historial de la Lepra contra cada club del juego de los escudos, de los partidos oficiales de 1913 a hoy. Las cuentas y los nombres salen de js/rivales-datos.js, como en rivales.html.
//   node scripts/historial-escudos.mjs --escribir    guarda escudos/historial.json: {id del club: [jugados, ganados, empatados, perdidos, goles a favor, en contra, año del último, id en rivales.html]}
//   y escudos/rivales.json: {id del rival en rivales.html: su escudo}, que son los del juego más los de escudos/rivales/<id del rival>.webp. Para sumar uno alcanza con dejar ahí el archivo y correr esto.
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
const guardar = (f, t) => { if (process.argv.includes('--escribir')) fs.writeFileSync(new URL('../escudos/' + f, import.meta.url), t); };
guardar('historial.json', '{\n' + Object.entries(salida).map(([k, v]) => ` "${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');

// los escudos de los rivales: el archivo propio, si hay; si no, el del juego
const propios = new Set(fs.readdirSync(new URL('../escudos/rivales/', import.meta.url))), juego = new Map(clubes.map(c => [c.c, c.archivo]));
const de = R.map(r => [r.id, propios.has(r.id + '.webp') ? `escudos/rivales/${r.id}.webp` : juego.get(r.escudo)]), faltan = de.filter(([, a]) => !a).map(([id]) => id);
const sobran = [...propios].filter(a => !R.some(r => r.id + '.webp' === a));
if (sobran.length) console.warn('no son de ningún rival:', sobran.join(', '));
console.log(`${de.length - faltan.length} de ${de.length} rivales con escudo; faltan: ${faltan.join(', ')}`);
guardar('rivales.json', '{\n' + de.filter(([, a]) => a).map(([id, a]) => ` "${id}": "${a}"`).join(',\n') + '\n}\n');

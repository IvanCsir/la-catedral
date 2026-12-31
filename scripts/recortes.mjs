// Arma datos/recortes.json con el índice de recortes-erik/README.md: de cada partido, el título de la nota, el día de la edición y sus imágenes (las que llevan la marca, en recortes-erik/con-marca/).
// node scripts/recortes.mjs [años…]   (sin años, van todos)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const anios = process.argv.slice(2), sale = {}; let n = 0, imagenes = 0;
for (const l of readFileSync('recortes-erik/README.md', 'utf8').split('\n')) {
  const m = l.match(/^\| (\[.+?\)) \| (\d+\/\d+\/(\d{4})), (.+) \d+-\d+ \([LVN]\), .+ \| (\d+\/\d+\/\d{4}), imagen [\d, ]+ \| «(.*)» \|$/); if (!m) { if (/^\| \[/.test(l)) throw Error(`No se entiende: ${l}`); continue; }
  const [, links, dia, a, rival, edicion, titulo] = m; if (anios.length && !anios.includes(a)) continue;
  const f = [...links.matchAll(/\]\((.+?)\.webp\)/g)].map(x => x[1]), k = `${dia} ${rival}`;
  for (const x of f) if (!existsSync(`recortes-erik/con-marca/${x}.webp`)) throw Error(`Falta ${x}`); if (sale[k]) throw Error(`Repetido: ${k}`);
  sale[k] = [titulo, edicion, ...f]; n++; imagenes += f.length;
}
writeFileSync('datos/recortes.json', `{\n${Object.entries(sale).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n`);
console.log(`${n} partidos, ${imagenes} imágenes`);

// Arma datos/recortes.json con los índices de recortes-erik/ (README.md, el de Los Andes, y mendoza.md, el del diario Mendoza): de cada partido, sus notas, y de cada nota, el título, el día de la edición y sus imágenes (las que llevan la marca, en recortes-erik/con-marca/). El diario sale del nombre de la imagen.
// node scripts/recortes.mjs [años…]   (sin años, van todos)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const anios = process.argv.slice(2), sale = {}; let n = 0, imagenes = 0;
for (const indice of ['README', 'mendoza']) for (const l of readFileSync(`recortes-erik/${indice}.md`, 'utf8').split('\n')) {
  const m = l.match(/^\| (\[.+?\)) \| (\d+\/\d+\/(\d{4})), (.+) \d+-\d+ \([LVN]\), .+ \| (\d+\/\d+\/\d{4}), imagen [\d, ]+ \| «(.*)» \|$/); if (!m) { if (/^\| \[/.test(l)) throw Error(`No se entiende: ${l}`); continue; }
  const [, links, dia, a, rival, edicion, titulo] = m; if (anios.length && !anios.includes(a)) continue;
  const f = [...links.matchAll(/\]\((?:con-marca\/)?(.+?)\.webp\)/g)].map(x => x[1]), k = `${dia} ${rival}`;
  for (const x of f) if (!existsSync(`recortes-erik/con-marca/${x}.webp`)) throw Error(`Falta ${x}`); if (sale[k]?.some(v => /^[\d-]+-mendoza-/.test(v[2]) === (indice === 'mendoza'))) throw Error(`Repetido: ${k}`);
  (sale[k] ??= []).push([titulo, edicion, ...f]); n++; imagenes += f.length;
}
writeFileSync('datos/recortes.json', `{\n${Object.entries(sale).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n`);
console.log(`${Object.keys(sale).length} partidos, ${n} notas, ${imagenes} imágenes`);

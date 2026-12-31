// Las camisetas que se muestran en la portada y en camisetas.html: de la más vieja a la más nueva, con cómo se nombran y
// en qué grupo de los filtros van. Son las del juego (las que tienen foto y ficha 3D y no están marcadas fuera) más las históricas.
import DISENOS from '../camisetas/disenos.js';
import { jugables } from './camiseta-dias.js';

export const GRUPOS = { titular: 'Titulares', suplente: 'Suplentes', tercera: 'Terceras', especial: 'Especiales', arquero: 'Arquero', practica: 'Entrenamiento' };
const grupo = t => /^Titular/.test(t) ? 'titular' : /^Suplente/.test(t) ? 'suplente' : /^Tercera/.test(t) ? 'tercera' : /^Arquero/.test(t) ? 'arquero' : /^(Entrenamiento|Precalentamiento)/.test(t) ? 'practica' : 'especial';
const nombre = t => t.replace(/^Precalentamiento( \d)?$/, 'Camiseta de precalentamiento$1').replace(/^Entrenamiento$/, 'Camiseta de entrenamiento').replace(/^Arquero$/, 'Camiseta de arquero').replace(/^Especial · /, 'Especial, ').replace(/^Tercera$/, 'Tercera camiseta');

// Las de 1909 a 1967 (camisetas/historicas.json) salen de los libros de Cristian Minich, que dio permiso para usar las fotos
// (historia/, con su epígrafe en pie). También van ahí la de 1976, las de adidas de 1977 a 1982 (y el arquero de 1982), las de 1986 (Cerutti Deportes y el arquero, Nautilus), 1988 (Xerox, la titular y la del arquero) y 1989 (Farmacia del Águila), 1987 y 1990 (Guerreiro Deportes) y 1992 (Frigorífico Mancuso), dibujadas con fotos de esas temporadas. No entran en el juego. La de Belgrano, que fue otro club, sólo va en historia.html.
export const historicas = async () => (await (await fetch('camisetas/historicas.json')).json()).camisetas.map(k => ({
  ...k, id: String(k.id), ficha: DISENOS[k.id], grupo: grupo(k.tipo), foto: `camisetas/3d/${k.id}.webp`,
  nombre: nombre(k.tipo), anio: k.t.slice(0, 4), color: DISENOS[k.id].base,
}));

export async function catalogo() {
  const [datos, viejas] = await Promise.all([fetch('camisetas/camisetas.json').then(r => r.json()), historicas()]), orden = Object.keys(GRUPOS);
  return [...jugables(datos, DISENOS).map(k => ({
    ...k, id: String(k.id), ficha: DISENOS[k.id], grupo: grupo(k.tipo), foto: `camisetas/3d/${k.id}.webp`,
    nombre: nombre(k.tipo), anio: k.t.slice(0, 4), color: DISENOS[k.id].base,
    nota: `${/^Sin marca/.test(k.marca) ? 'Hecha por el club' : 'Marca ' + k.marca}. ${k.torneo}.`,
  })), ...viejas.filter(k => !k.antecedente)].sort((a, b) => a.t.localeCompare(b.t) || orden.indexOf(a.grupo) - orden.indexOf(b.grupo));
}
// botones de filtro, con cuántas hay de cada una
export function filtros(caja, lista, alElegir) {
  for (const g of ['', ...Object.keys(GRUPOS)]) {
    const n = lista.filter(k => !g || k.grupo === g).length, b = document.createElement('button');
    b.type = 'button'; b.innerHTML = `${g ? GRUPOS[g] : 'Todas'}<span>${n}</span>`; b.setAttribute('aria-pressed', !g);
    b.onclick = () => { for (const x of caja.children) x.setAttribute('aria-pressed', x === b); alElegir(lista.filter(k => !g || k.grupo === g)); };
    caja.append(b);
  }
}

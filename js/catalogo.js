// Las camisetas que se muestran en la portada y en camisetas.html: de la más vieja a la más nueva, con cómo se nombran y
// en qué grupo de los filtros van. Son las mismas del juego (las que tienen foto y ficha 3D y no están marcadas fuera).
import DISENOS from '../camisetas/disenos.js';
import { jugables } from './camiseta-dias.js';

export const GRUPOS = { titular: 'Titulares', suplente: 'Suplentes', tercera: 'Terceras', especial: 'Especiales', arquero: 'Arquero', practica: 'Entrenamiento' };
const grupo = t => /^Titular/.test(t) ? 'titular' : /^Suplente/.test(t) ? 'suplente' : /^Tercera/.test(t) ? 'tercera' : /^Arquero/.test(t) ? 'arquero' : /^(Entrenamiento|Precalentamiento)/.test(t) ? 'practica' : 'especial';
const nombre = t => t.replace(/^Precalentamiento( \d)?$/, 'Camiseta de precalentamiento$1').replace(/^Entrenamiento$/, 'Camiseta de entrenamiento').replace(/^Arquero$/, 'Camiseta de arquero').replace(/^Especial · /, 'Especial, ').replace(/^Tercera$/, 'Tercera camiseta');

export async function catalogo() {
  const datos = await (await fetch('camisetas/camisetas.json')).json(), orden = Object.keys(GRUPOS);
  return jugables(datos, DISENOS).map(k => ({
    ...k, id: String(k.id), ficha: DISENOS[k.id], grupo: grupo(k.tipo), foto: `camisetas/3d/${k.id}.webp`,
    nombre: nombre(k.tipo), anio: k.t.slice(0, 4), color: DISENOS[k.id].base,
    nota: `${/^Sin marca/.test(k.marca) ? 'Hecha por el club' : 'Marca ' + k.marca}. ${k.torneo}.`,
  })).sort((a, b) => a.t.localeCompare(b.t) || orden.indexOf(a.grupo) - orden.indexOf(b.grupo));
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

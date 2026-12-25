// El historial de la Lepra contra cada club del juego de los escudos, de los partidos oficiales de datos/temporadas-1968-2026.json.
//   node scripts/historial-escudos.mjs --escribir    guarda escudos/historial.json: {id del club: [jugados, ganados, empatados, perdidos, goles a favor, en contra, año del último]}
// Correrlo cuando cambian las hojas o los escudos. Los que se definieron por penales cuentan como empates.
import fs from 'node:fs';

const leer = f => JSON.parse(fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const { temporadas } = leer('datos/temporadas-1968-2026.json'), { clubes } = leer('escudos/escudos.json');
const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// club del juego -> cómo lo nombran las hojas, si no es igual
const ES = {
  'Estudiantes (Río Cuarto)': ['Estudiantes de Río Cuarto'], 'Central Córdoba (Santiago del Estero)': ['Central Córdoba de Santiago'], 'Independiente': ['Independiente de Avellaneda'],
  'Sarmiento (Junín)': ['Sarmiento', 'Sarmiento de Junín'], 'Talleres (Córdoba)': ['Talleres de Córdoba'], 'Unión (Santa Fe)': ['Unión de Santa Fe'], 'Belgrano (Córdoba)': ['Belgrano'],
  'Gimnasia y Esgrima (Mendoza)': ['Gimnasia y Esgrima', 'Gimnasia y Esgrima de Mendoza', 'Gimnasia de Mendoza'], 'Racing Club': ['Racing'], 'Agropecuario (Carlos Casares)': ['Agropecuario'],
  'Central Norte (Salta)': ['Central Norte de Salta'], 'Colón (Santa Fe)': ['Colón'], 'Ferrocarril Midland': ['Midland'], 'Güemes (Santiago del Estero)': ['Güemes de Santiago'], 'Mitre (Santiago del Estero)': ['Mitre de Santiago'],
  'Racing (Córdoba)': ['Racing de Córdoba'], 'San Martín (San Juan)': ['San Martín de San Juan'], 'Gimnasia y Esgrima (Jujuy)': ['Gimnasia y Esgrima de Jujuy', 'Gimnasia de Jujuy'], 'San Martín (Tucumán)': ['San Martín de Tucumán'],
  'Ciudad de Bolívar': ['Bolívar'], 'Gimnasia y Tiro (Salta)': ['Gimnasia y Tiro'], 'San Martín (Mendoza)': ['Atlético San Martín', 'San Martín de Mendoza'], 'Alvarado (Mar del Plata)': ['Alvarado'], 'Boca Unidos (Corrientes)': ['Boca Unidos'],
  'Costa Brava (General Pico)': ['Costa Brava de General Pico'], 'Douglas Haig (Pergamino)': ['Douglas Haig'], 'Germinal (Rawson)': ['Germinal'], 'Juventud Unida Universitario (San Luis)': ['Juventud Unida Universitario'],
  'Kimberley (Mar del Plata)': ['Kimberley'], 'Santamarina (Tandil)': ['Santamarina'], 'Círculo Deportivo (Otamendi)': ['Círculo Deportivo'], 'Gimnasia y Esgrima (Concepción del Uruguay)': ['Gimnasia y Esgrima de Concepción del Uruguay'],
  'Olimpo (Bahía Blanca)': ['Olimpo'], 'Sportivo Belgrano (San Francisco)': ['Sportivo Belgrano'], 'Villa Mitre (Bahía Blanca)': ['Villa Mitre'], 'Guillermo Brown (Puerto Madryn)': ['Guillermo Brown'], 'Brown (Adrogué)': ['Brown de Adrogué'],
  'Estudiantes de La Plata': ['Estudiantes de La Plata', 'Estudiantes'], 'Gimnasia y Esgrima La Plata': ['Gimnasia de La Plata'], 'Ferro Carril Oeste': ['Ferro'], 'Vélez Sarsfield': ['Vélez'], "Newell's Old Boys": ["Newell's"],
};
const partidos = {};
for (const [a, t] of Object.entries(temporadas)) for (const q of t.torneos) if (!/amistosos/i.test(q.n)) for (const x of q.p) if (!x[7] && x[2] != null) (partidos[plano(x[1])] ??= []).push([+a, x[2], x[3], x[6] || '']);
const salida = {}, sin = [];
for (const c of clubes) {
  const l = (ES[c.c] ?? [c.c]).flatMap(n => { const v = partidos[plano(n)] ?? []; if (ES[c.c] && !v.length) console.log(`sin partidos con ese nombre: ${n}`); return v; });
  if (!l.length) { sin.push(c.c); continue; }
  const g = l.filter(p => /dieron por ganado/.test(p[3]) || (p[1] > p[2] && !/dieron por perdido/.test(p[3]))).length, d = l.filter(p => /dieron por perdido/.test(p[3]) || (p[1] < p[2] && !/dieron por ganado/.test(p[3]))).length;
  salida[c.id] = [l.length, g, l.length - g - d, d, l.reduce((s, p) => s + p[1], 0), l.reduce((s, p) => s + p[2], 0), Math.max(...l.map(p => p[0]))];
}
console.log(`${Object.keys(salida).length} clubes con historial; nunca jugaron: ${sin.join(', ')}`);
if (process.argv.includes('--escribir')) fs.writeFileSync(new URL('../escudos/historial.json', import.meta.url), '{\n' + Object.entries(salida).map(([k, v]) => ` "${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');

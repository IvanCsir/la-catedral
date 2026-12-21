// Baja los escudos de los rivales a escudos/ y arma escudos/escudos.json.
//
//   node scripts/bajar-escudos.mjs
//
// Clubes: los de copa-datos.js (Primera y Primera Nacional) más los que figuran
// en Transfermarkt para el Torneo Federal A y la Primera B Metropolitana.
// Un escudo ya bajado no se vuelve a pedir.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(RAIZ, 'escudos');
const INDICE = path.join(DIR, 'escudos.json');
const PAUSA_MS = 1500;
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'Accept-Language': 'es-AR,es;q=0.9',
};
// liga de copa-datos.js / código de Transfermarkt -> nombre corto que usamos
const LIGAS_TM = [
  { codigo: 'ARG3', liga: 'FEDA', nombre: 'Torneo Federal A' },
  { codigo: 'URL3', liga: 'BMET', nombre: 'Primera B Metropolitana' },
];
const NOMBRE_LIGA = { ARGC: 'Primera División', ARG2: 'Primera Nacional', FEDA: 'Torneo Federal A', BMET: 'Primera B Metropolitana' };

// nombre corto, como lo dice un hincha: sin "CA", "Club Atlético", etc., y con la ciudad cuando hace falta
const CORTOS = {
  'CD Godoy Cruz Antonio Tomba': 'Godoy Cruz', 'Quilmes AC': 'Quilmes', 'Instituto ACC': 'Instituto', 'Racing Club': 'Racing Club',
  'CA San Lorenzo de Almagro': 'San Lorenzo', 'CA Talleres': 'Talleres (Córdoba)', 'Club Atlético Belgrano': 'Belgrano (Córdoba)',
  'CA Central Córdoba (SdE)': 'Central Córdoba (Santiago del Estero)', 'CA Sarmiento (Junin)': 'Sarmiento (Junín)',
  'Club de Gimnasia y Esgrima La Plata': 'Gimnasia y Esgrima La Plata', 'Gimnasia y Esgrima de Mendoza': 'Gimnasia y Esgrima (Mendoza)',
  'Club Atlético Gimnasia y Esgrima (Jujuy)': 'Gimnasia y Esgrima (Jujuy)', 'Club Atlético Tucumán': 'Atlético Tucumán',
  'AMSD Atlético de Rafaela': 'Atlético de Rafaela', 'CA Estudiantes': 'Estudiantes de Buenos Aires', 'CA Colón': 'Colón (Santa Fe)',
  'CA Mitre': 'Mitre (Santiago del Estero)', 'CA Güemes': 'Güemes (Santiago del Estero)', 'CA Central Norte': 'Central Norte (Salta)',
  'Club de Gimnasia y Tiro': 'Gimnasia y Tiro (Salta)', 'CA Agropecuario': 'Agropecuario (Carlos Casares)', 'Club Ciudad de Bolivar': 'Ciudad de Bolívar',
  'Club Atlético San Martín (Tucumán)': 'San Martín (Tucumán)', 'Sportivo AC (Las Parejas)': 'Sportivo Las Parejas',
  'Centro Juventud Antoniana': 'Juventud Antoniana', 'Club Villa Mitre': 'Villa Mitre (Bahía Blanca)', 'CA Kimberley': 'Kimberley (Mar del Plata)',
  'CA Alvarado': 'Alvarado (Mar del Plata)', 'CB Ramón Santamarina': 'Santamarina (Tandil)', 'CA Germinal': 'Germinal (Rawson)',
  'CA Costa Brava': 'Costa Brava (General Pico)', 'Club Sol de Mayo': 'Sol de Mayo (Viedma)', 'CSA Guillermo Brown': 'Guillermo Brown (Puerto Madryn)',
  'Club Gimnasia y Esgrima (Conc. del Uruguay)': 'Gimnasia y Esgrima (Concepción del Uruguay)', 'CA Douglas Haig': 'Douglas Haig (Pergamino)',
  'CA Juventud Unida Universitario': 'Juventud Unida Universitario (San Luis)', 'CA Boca Unidos': 'Boca Unidos (Corrientes)',
  'CA El Linqueño': 'El Linqueño (Lincoln)', 'Club Olimpo': 'Olimpo (Bahía Blanca)', 'Club Cipolletti': 'Cipolletti',
  'Círculo Deportivo': 'Círculo Deportivo (Otamendi)', 'CA Tucumán Central': 'Tucumán Central', 'CA Defensores de Vilelas': 'Defensores de Vilelas (Chaco)',
  'Club Deportivo Rincón': 'Deportivo Rincón (Rincón de los Sauces)',
};
const corto = n => CORTOS[n] || n.replace(/^(Club Atlético|Club de|Club|CA|CS|CSD|CASD|CAS|CSA|CSB|CSC|CSCD|CB|AA|AMSD|AC|CD)\s+/, '').replace(/\s+(FC|AC|ACC)$/, '');

const esperar = ms => new Promise(r => setTimeout(r, ms));
let ultima = 0;
async function pedir(url) {
  const falta = ultima + PAUSA_MS - Date.now();
  if (falta > 0) await esperar(falta);
  ultima = Date.now();
  const r = await fetch(url, { headers: HEADERS });
  if (!r.ok) throw new Error(url + ' -> HTTP ' + r.status);
  return r;
}
const desHtml = s => s.replace(/&amp;/g, '&').replace(/&#039;|&apos;/g, "'").replace(/&quot;/g, '"');

// 1) clubes de copa-datos.js
const texto = fs.readFileSync(path.join(RAIZ, 'copa-datos.js'), 'utf8');
const json = JSON.parse(texto.slice(texto.indexOf('{'), texto.lastIndexOf('}') + 1));
const clubes = new Map(); // id -> {id, n, liga}
for (const c of json.clubes) {
  const id = c.img && c.img.match(/wappen\/\w+\/(\d+)\.png/)?.[1];
  if (!id) { console.warn('sin escudo:', c.n); continue; }
  clubes.set(id, { id, n: c.n, liga: c.liga });
}

// 2) clubes del Federal A y la B Metro
for (const L of LIGAS_TM) {
  const html = await (await pedir(`https://www.transfermarkt.com.ar/x/startseite/wettbewerb/${L.codigo}`)).text();
  const tabla = html.slice(html.indexOf('class="items"'));
  const cuerpo = tabla.slice(0, tabla.indexOf('</tbody>'));
  const filas = [...cuerpo.matchAll(/<td class="hauptlink no-border-links"><a title="([^"]+)" href="\/[^"]*\/verein\/(\d+)/g)];
  console.log(L.nombre + ':', filas.length, 'clubes');
  for (const [, n, id] of filas) if (!clubes.has(id)) clubes.set(id, { id, n: desHtml(n), liga: L.liga });
}

// 3) bajar los escudos
fs.mkdirSync(DIR, { recursive: true });
let nuevos = 0;
const fallas = [];
for (const c of clubes.values()) {
  const archivo = path.join(DIR, c.id + '.png');
  c.archivo = 'escudos/' + c.id + '.png';
  if (fs.existsSync(archivo)) continue;
  try {
    const r = await pedir(`https://img.a.transfermarkt.technology/wappen/big/${c.id}.png`);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('no es PNG');
    fs.writeFileSync(archivo, buf);
    nuevos++;
  } catch (e) { fallas.push(c.n + ': ' + e.message); }
}

for (const c of clubes.values()) c.c = corto(c.n);
const lista = [...clubes.values()].filter(c => fs.existsSync(path.join(RAIZ, c.archivo)))
  .sort((a, b) => Object.keys(NOMBRE_LIGA).indexOf(a.liga) - Object.keys(NOMBRE_LIGA).indexOf(b.liga) || a.n.localeCompare(b.n, 'es'));
fs.writeFileSync(INDICE, JSON.stringify({ ligas: NOMBRE_LIGA, clubes: lista }, null, 1) + '\n');
console.log(`listo: ${lista.length} escudos (${nuevos} nuevos) en escudos/`);
if (fallas.length) console.log('fallaron:\n  ' + fallas.join('\n  '));

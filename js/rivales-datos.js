// Los partidos de la Lepra juntados por rival, de 1913 a hoy. Lo usan rivales.html, temporadas.html (el link de cada rival) y scripts/historial-escudos.mjs.
// Sale todo de las hojas (datos/temporadas-*.json): no hay otra copia de los partidos.
const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slug = s => plano(s).replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Los clubes que las hojas nombran de más de una forma, o que conviene aclarar. nombre que se muestra -> { de: cómo figura en las hojas (con @desde-hasta si ese nombre
// fue de otro club en otra época), nota, antes: los nombres viejos que se aclaran en cada partido, ver: otros rivales con los que tiene que ver, escudo: cómo se llama en escudos/escudos.json, si no es igual }.
// Salen de la tabla histórica de la Liga Mendocina (arg-mendozaalltime) y las fechas de fundación (argfound) de RSSSF, y de Unidiversidad. Los que cambiaron de nombre van juntos; los que nacieron de una fusión y los equipos que dos clubes armaron juntos, aparte.
const CLUBES = {
  'Gimnasia y Esgrima de Mendoza': { de: ['Gimnasia y Esgrima', 'Gimnasia de Mendoza'], escudo: 'Gimnasia y Esgrima (Mendoza)' },
  'Godoy Cruz': { de: ['Sportivo Godoy Cruz'], antes: ['Sportivo Godoy Cruz'], nota: 'Hasta 1930, cuando se unió con el club de la bodega Tomba, se llamaba Sportivo Godoy Cruz.' },
  'Atlético San Martín': { de: ['San Martín de Mendoza', 'San Martín@1950-2100'], escudo: 'San Martín (Mendoza)', nota: 'El de la ciudad de San Martín, en Mendoza.', ver: ['San Martín (1915 y 1917)', 'Palmira / San Martín'] },
  'San Martín (1915 y 1917)': { de: ['San Martín@1900-1949'], nota: 'Un equipo de los primeros torneos. No es el Atlético San Martín, que se fundó en 1927.', ver: ['Atlético San Martín'] },
  'Gutiérrez Sport Club': { de: ['General Gutiérrez', 'Gutiérrez Sport Club Giol'], antes: ['General Gutiérrez', 'Gutiérrez Sport Club Giol'], nota: 'Antes se llamó General Gutiérrez y, por unos años, Gutiérrez Sport Club Giol.', ver: ['Deportivo Maipú / Gutiérrez Sport Club', 'Gutiérrez/Martelén'] },
  'Luján Sport Club': { de: [], ver: ['Luján de Cuyo'] },
  'Luján de Cuyo': { de: [], nota: 'Nació en 2000 de la unión de Luján Sport Club, Chacras de Coria y Mayor Drummond. Los partidos con esos tres van aparte.', ver: ['Luján Sport Club', 'Chacras de Coria', 'Mayor Drummond'] },
  'Andes Talleres': { de: [], nota: 'Nació en 1933 de la unión de Tracción y Talleres con Andes. RSSSF le suma los partidos con Tracción y Talleres; acá van aparte.', ver: ['Tracción y Talleres'] },
  'Tracción y Talleres': { de: [], nota: 'En 1933 se unió con Andes y formaron Andes Talleres.', ver: ['Andes Talleres'] },
  'Atlético Palmira': { de: [], ver: ['Palmira / San Martín'] },
  'Deportivo Maipú': { de: [], nota: 'Se fundó en 1927. RSSSF le suma los partidos con el viejo Sportivo Maipú; acá van aparte.', ver: ['Sportivo Maipú', 'Deportivo Maipú / Gutiérrez Sport Club'] },
  'Sportivo Maipú': { de: [], ver: ['Deportivo Maipú'] },
  'Huracán Las Heras': { de: [], nota: 'RSSSF le suma los partidos con Canillitas, Matienzo y Huracán Bombal; acá van aparte.', ver: ['Atlético Canillitas', 'Benjamín Matienzo', 'Huracán Bombal'] },
  'Atlético Canillitas': { de: [], ver: ['Huracán Las Heras'] },
  'Benjamín Matienzo': { de: [], ver: ['Huracán Las Heras'] },
  'Huracán Bombal': { de: [], ver: ['Huracán Las Heras'] },
  'Atlético Argentino': { de: [], nota: 'RSSSF le suma los partidos con Nacional Vélez Pacífico; acá van aparte.', ver: ['Nacional Vélez Pacífico'] },
  'Nacional Vélez Pacífico': { de: [], nota: 'El equipo que armaron juntos Nacional, Vélez Sársfield y Pacífico.', ver: ['Nacional F. C.', 'Pacífico', 'Atlético Argentino'] },
  'Deportivo Guaymallén': { de: ['Rodeo de la Cruz'], antes: ['Rodeo de la Cruz'], nota: 'Hasta 1942 se llamaba Rodeo de la Cruz.', ver: ['Deportivo Guaymallén / Jorge Newbery', 'Jorge Newbery / Rodeo de la Cruz'] },
  'Jorge Newbery': { de: [], ver: ['Deportivo Guaymallén / Jorge Newbery', 'Jorge Newbery / Rodeo de la Cruz'] },
  'Deportivo Guaymallén / Jorge Newbery': { de: ['Guaymallén / Newbery', 'Deportivo Guaymallén y Jorge Newbery'], ver: ['Deportivo Guaymallén', 'Jorge Newbery'] },
  'Nacional': { de: ['Nacional F. C.@1900-1925'], ver: ['Nacional Sport Club', 'Nacional F. C.'] },
  'Nacional F. C.': { de: [], ver: ['Nacional', 'Nacional Vélez Pacífico'] },
  'Pacífico': { de: ['Pacífico@1900-1949'], ver: ['Vélez Sársfield / Pacífico', 'Nacional Vélez Pacífico'] },
  'Pacífico de General Alvear': { de: ['Pacífico@1950-2100'] },
  'José Néstor Lencinas': { de: ['Lencinas'] },
  'Racing (Mendoza)': { de: ['Racing@1900-1930'], nota: 'El de la liga mendocina de los años veinte, no el de Avellaneda.', ver: ['Racing Club'] },
  'Racing Club': { de: ['Racing@1931-2100'], nota: 'El de Avellaneda.' },
  'Vélez Sarsfield': { de: ['Vélez'] },
  'Vélez Sársfield (Mendoza)': { de: ['Vélez Sársfield'] }, // con tilde, el mendocino de 1924
  'Independiente': { de: ['Independiente de Avellaneda'], nota: 'El de Avellaneda.' },
  'Estudiantes de La Plata': { de: ['Estudiantes'] },
  'Estudiantes de San Luis': { de: ['Sportivo Estudiantes de San Luis'] },
  'Sportivo Desamparados': { de: ['Desamparados', 'Sportivo Desamparados de San Juan'] },
  'Independiente Villa Obrera': { de: ['Independiente de Villa Obrera', 'Independiente Villa Obrera de San Juan'] },
  'Atlético de la Juventud de San Juan': { de: ['Atlético de la Juventud (SJ)'], ver: ['Juventud Alianza'] },
  'Juventud Alianza': { de: ['Atlético de la Juventud Alianza'], ver: ['Atlético de la Juventud de San Juan'] },
  'Ferro Carril Oeste': { de: ['Ferro'] },
  "Newell's Old Boys": { de: ["Newell's"] },
  'Gimnasia y Esgrima La Plata': { de: ['Gimnasia de La Plata'] },
  'Gimnasia y Esgrima de Jujuy': { de: ['Gimnasia de Jujuy'], escudo: 'Gimnasia y Esgrima (Jujuy)' },
  'Gimnasia y Esgrima de Concepción del Uruguay': { de: [], escudo: 'Gimnasia y Esgrima (Concepción del Uruguay)' },
  'Sarmiento de Junín': { de: ['Sarmiento'], escudo: 'Sarmiento (Junín)' },
  'Deportivo Sarmiento de Tunuyán': { de: ['Deportivo Sarmiento'] },
  'Sportivo Pedal de San Rafael': { de: ['Sportivo Pedal'] },
  'Belgrano de Córdoba': { de: ['Belgrano'], escudo: 'Belgrano (Córdoba)' },
  'Instituto': { de: ['Instituto de Córdoba'] },
  'Talleres de Córdoba': { de: [], escudo: 'Talleres (Córdoba)' },
  'Racing de Córdoba': { de: [], escudo: 'Racing (Córdoba)' },
  'Sportivo Belgrano': { de: ['Sportivo Belgrano de San Francisco'], escudo: 'Sportivo Belgrano (San Francisco)' },
  'Atenas de Río Cuarto': { de: [], escudo: 'Atenas (Río Cuarto)' },
  'Estudiantes de Río Cuarto': { de: [], escudo: 'Estudiantes (Río Cuarto)' },
  'Unión de Santa Fe': { de: [], escudo: 'Unión (Santa Fe)' },
  'Colón': { de: [], escudo: 'Colón (Santa Fe)' },
  'San Martín de San Juan': { de: [], escudo: 'San Martín (San Juan)' },
  'San Martín de Tucumán': { de: [], escudo: 'San Martín (Tucumán)' },
  'Central Córdoba de Santiago': { de: [], escudo: 'Central Córdoba (Santiago del Estero)' },
  'Güemes de Santiago': { de: [], escudo: 'Güemes (Santiago del Estero)' },
  'Mitre de Santiago': { de: [], escudo: 'Mitre (Santiago del Estero)' },
  'Central Norte de Salta': { de: [], escudo: 'Central Norte (Salta)' },
  'Gimnasia y Tiro': { de: [], escudo: 'Gimnasia y Tiro (Salta)' },
  'Agropecuario': { de: [], escudo: 'Agropecuario (Carlos Casares)' },
  'Ferrocarril Midland': { de: ['Midland'] },
  'Ciudad de Bolívar': { de: ['Bolívar'] },
  'Alvarado': { de: [], escudo: 'Alvarado (Mar del Plata)' },
  'Kimberley': { de: [], escudo: 'Kimberley (Mar del Plata)' },
  'Boca Unidos': { de: [], escudo: 'Boca Unidos (Corrientes)' },
  'Costa Brava de General Pico': { de: [], escudo: 'Costa Brava (General Pico)' },
  'Douglas Haig': { de: [], escudo: 'Douglas Haig (Pergamino)' },
  'Germinal': { de: [], escudo: 'Germinal (Rawson)' },
  'Juventud Unida Universitario': { de: [], escudo: 'Juventud Unida Universitario (San Luis)' },
  'Santamarina': { de: [], escudo: 'Santamarina (Tandil)' },
  'Círculo Deportivo': { de: [], escudo: 'Círculo Deportivo (Otamendi)' },
  'Olimpo': { de: [], escudo: 'Olimpo (Bahía Blanca)' },
  'Villa Mitre': { de: [], escudo: 'Villa Mitre (Bahía Blanca)' },
  'Guillermo Brown': { de: [], escudo: 'Guillermo Brown (Puerto Madryn)' },
  'Brown de Adrogué': { de: [], escudo: 'Brown (Adrogué)' },
};
const ALIAS = new Map(); // nombre en las hojas -> [[desde, hasta, club]]
for (const [club, { de }] of Object.entries(CLUBES)) for (const d of de) {
  const [n, anios = '1900-2100'] = d.split('@'), [desde, hasta] = anios.split('-').map(Number);
  if (!ALIAS.has(n)) ALIAS.set(n, []); ALIAS.get(n).push([desde, hasta, club]);
}
export const club = (nombre, anio) => ALIAS.get(nombre)?.find(([d, h]) => anio >= d && anio <= h)?.[2] ?? nombre;
export const idRival = (nombre, anio) => slug(club(nombre, anio));

// Cada partido: a (año de la hoja), torneo, etapa, rival (como figura en la hoja), gf, gc, donde (L, V, N o vacío), goles, nota, dia, tipo y r (g, e o p).
// tipo: o, oficial; a, amistoso, torneo corto o la gira de 1937; x, no se cuenta (no se jugó, se dieron los puntos o se anuló).
// Los que se definieron por penales son empates, y vale lo que decidió el tribunal cuando se suspendieron.
export function rivales(libros, nuevas) {
  const R = new Map(), dia = d => { const [a, b, c] = d.split('/').map(Number); return c * 1e4 + b * 100 + a; };
  const sumar = (a, torneo, amistoso, [etapa, rival, gf, gc, donde, goles, nota, fuera, d]) => {
    const n = club(rival, a), id = slug(n); if (!R.has(id)) R.set(id, { id, n, nota: CLUBES[n]?.nota, antes: CLUBES[n]?.antes ?? [], ver: (CLUBES[n]?.ver ?? []).map(slug), escudo: CLUBES[n]?.escudo ?? n, p: [] });
    const tipo = gf == null ? 'x' : amistoso || /Jugaron un amistoso/.test(nota) ? 'a' : fuera ? 'x' : 'o';
    const r = gf == null ? '' : /dieron por ganado/.test(nota) ? 'g' : /dieron por perdido(?! y después se jugó)/.test(nota) ? 'p' : gf > gc ? 'g' : gf < gc ? 'p' : 'e';
    R.get(id).p.push({ a, torneo, etapa, rival, gf, gc, donde: donde || '', goles, nota, dia: d, tipo, r, orden: d ? dia(d) : a > 1967 ? a * 1e4 : 0 }); // de 1968 en adelante, los pocos sin día van al empezar su año
  };
  for (const [a, t] of Object.entries(libros.temporadas)) {
    for (const q of t.torneos) for (const x of q.p) sumar(+a, q.n, /^Gira/.test(q.n), x);
    for (const x of nuevas.amistosos[a] ?? []) sumar(+a, 'Amistosos y torneos cortos', true, x);
  }
  for (const [a, t] of Object.entries(nuevas.temporadas)) for (const q of t.torneos) for (const x of q.p) sumar(+a, q.n, /^Amistosos/.test(q.n), x);
  // Hasta 1967 los oficiales no tienen el día: van en el orden de los libros y los amistosos, al final de su año
  for (const c of R.values()) { c.p = c.p.map((x, i) => [x, i]).sort(([x, i], [y, j]) => x.a > 1967 && y.a > 1967 ? x.orden - y.orden || i - j : x.a - y.a || i - j).map(([x]) => x); c.ver = c.ver.filter(v => R.has(v)); }
  return [...R.values()];
}
export function balance(p) {
  const b = { n: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0 };
  for (const x of p) if (x.tipo !== 'x') { b.n++; b[x.r]++; b.gf += x.gf; b.gc += x.gc; }
  return b;
}
// La ventaja después de cada partido (ganados menos perdidos), arrancando de 0, y la línea que la dibuja en un SVG de n por alto con viewBox: un partido, un paso
export function ventaja(p) {
  const v = [0]; for (const x of p) v.push(v.at(-1) + (x.r === 'g' ? 1 : x.r === 'p' ? -1 : 0));
  const max = Math.max(...v), min = Math.min(...v), alto = Math.max(1, max - min);
  return { v, max, min, alto, d: 'M' + v.map((y, i) => `${i} ${max - y}`).join('L') };
}

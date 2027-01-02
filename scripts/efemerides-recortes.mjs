// Suma a datos/efemerides.json los partidos que tienen la nota del diario, Los Andes o Mendoza (datos/recortes.json): una efeméride por partido, con diario: 1, que se rehace entera cada vez.
// Si ese partido ya tenía su efeméride escrita a mano, quedan el título y el texto, y la foto pasa a ser la nota del diario. No toca las que ya usan un recorte de recortes/.
//   node scripts/efemerides-recortes.mjs            muestra cómo quedan las frases
//   node scripts/efemerides-recortes.mjs --escribir lo guarda
// `antes` es la foto que tenía una escrita a mano: la sigue usando el álbum (scripts/generar-album.mjs).
// `abre` es el arranque del tuit («enfrentaba a … por la fecha … del …») y `res`, cómo salió, para cuando no entra el texto escrito a mano; ver scripts/tuit.mjs.
import { readFileSync, writeFileSync } from 'node:fs';

const leer = f => JSON.parse(readFileSync(`datos/${f}.json`, 'utf8')), R = leer('recortes'), T = leer('temporadas-1968-2026').temporadas, E = leer('efemerides').filter(e => !e.diario);
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fecha = f => { const [d, m, a] = f.split('/').map(Number); return `${d} de ${MES[m - 1]} de ${a}`; };
const min = s => s[0].toLowerCase() + s.slice(1), quien = r => /^Selección /.test(r) ? `la ${min(r)}` : r;
function medida(f) { // el ancho y el alto de un webp
  const b = readFileSync(f), t = b.toString('latin1', 12, 16);
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; if (t === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (t === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, (n >> 14 & 0x3fff) + 1]; } throw Error(`No se pudo medir ${f}`);
}
// «la fecha 3 del Torneo Oficial», «la final de ida del Regional». El año del torneo va sólo si no es el del partido
const ETAPA = { Final: 'la final', 'Final, ida': 'la final de ida', 'Final, vuelta': 'la final de vuelta', Ida: 'la final de ida', Vuelta: 'la final de vuelta', Semifinal: 'la semifinal', 'Semifinal, ida': 'la semifinal de ida', 'Semifinal, vuelta': 'la semifinal de vuelta', 'Tercer puesto': 'el tercer puesto', Zona: 'la zona', 'Ronda final': 'la ronda final', 'Primera ronda': 'la primera ronda', 'Segunda ronda': 'la segunda ronda', 'Cuartos de final, ida': 'la ida de los cuartos de final', 'Cuartos de final, vuelta': 'la vuelta de los cuartos de final', 'Tercera etapa, ida': 'la ida de la tercera etapa', 'Tercera etapa, vuelta': 'la vuelta de la tercera etapa', 'Reducido, final': 'la final del reducido', 'Reducido, semifinal': 'la semifinal del reducido', 'Zonal Noroeste, cuartos, ida': 'la ida de los cuartos del Zonal Noroeste', 'Zonal Noroeste, cuartos, vuelta': 'la vuelta de los cuartos del Zonal Noroeste', 'Primera final': 'la primera final', 'Segunda final': 'la segunda final', Desempate: 'el desempate', 'Primer desempate, ida': 'la ida del primer desempate', 'Primer desempate, vuelta': 'la vuelta del primer desempate', 'Segundo desempate, ida': 'la ida del segundo desempate', 'Segundo desempate, vuelta': 'la vuelta del segundo desempate', 'Tercer puesto, vuelta': 'la vuelta del tercer puesto' };
function torneo(n, etapa, a) {
  if (n === 'Amistosos y torneos cortos') return etapa === 'Amistoso' ? 'en un amistoso' : /, desempate$/.test(etapa) ? `por el desempate del ${etapa.slice(0, -11)}` : `por ${/^Copa/.test(etapa) ? 'la' : 'el'} ${etapa}`;
  let t = n.replace(/ \((\d{4})\)$/, ' $1'); t = t.replace(new RegExp(` ${a}$`), '');
  if (n === 'Desempate por el segundo puesto') return `por el ${min(n)}`;
  if (/^Final por /.test(t) && ETAPA[etapa]) return `por ${ETAPA[etapa]} ${t.slice(6)}`; // «por la final de ida por el Nacional 1973»
  t = t.replace(/^Final (del|de la) /, ''); // «Final del Apertura» junta semifinales y finales
  if (/^(Desempate|Ronda final|Clasificación)/.test(t)) t = min(t).replace('al Interior', 'al Torneo del Interior');
  if (etapa === 'Desempate' && /^desempate/.test(t)) return `por el ${t}`;
  const la = /^(Liga|clasificación|ronda final)/.test(t), de = la ? `de la ${t}` : `del ${t}`, f = etapa.match(/^Fecha (\d+)$/);
  if (!etapa) return `por ${la ? 'la' : 'el'} ${t}`; if (f) return `por la fecha ${f[1]} ${de}`;
  if (!ETAPA[etapa]) throw Error(`Falta la etapa «${etapa}» de ${n}`); return `por ${ETAPA[etapa]} ${de}`;
}
function contar(rival, gf, gc, donde, goles, nota) {
  const f = (nota ?? '').split(/(?<=\.) /).filter(Boolean), corte = f.find(x => /^Se suspendió/.test(x)), lugar = f.find(x => /^En (la cancha|el (Malvinas|Gargantini))/.test(x)), alargue = f.includes('En el alargue.');
  const resto = f.filter(x => x !== corte && x !== lugar && x !== 'En el alargue.'), r = quien(rival), donde2 = lugar ? `, ${min(lugar).slice(0, -1)}` : donde === 'L' ? ', de local' : donde === 'V' ? ', de visitante' : '';
  const v = gf > gc ? [`${gf} a ${gc} a ${r}`, `Ganó ${gf} a ${gc}`, `Ganaba ${gf} a ${gc}`] : gf < gc ? [`Derrota ${gc} a ${gf} con ${r}`, `Perdió ${gc} a ${gf}`, `Perdía ${gc} a ${gf}`] : [`${gf} a ${gc} con ${r}`, `Empató ${gf} a ${gc}`, `Empataba ${gf} a ${gc}`];
  if (corte) v[0] = `Suspendido con ${r}`;
  const x = [corte ? `${v[2]}${donde2}, cuando ${min(corte).replace(' y no siguió', '')} No siguió.` : `${v[1]}${alargue ? ' en el alargue' : ''}${donde2}.`, ...resto.map(s => s.replace(/^Perdió (\d+) a (\d+) por penales/, 'Perdió $2 a $1 por penales'))];
  goles = goles?.replace(' og (en contra)', ' (en contra)').replace(/ y (?=(?:Hi|Hí|I|Í))/, ' e '); if (goles) x.push(/\(\d+\)|, | y /.test(goles) ? `Los goles azules fueron de ${goles}.` : `El gol azul fue de ${goles}.`);
  return [v[0], x.join(' ')];
}
const sale = [], mano = [], veces = {}; let n = 0;
for (const k of Object.keys(R)) { const dia = k.split(' ')[0]; veces[dia] = (veces[dia] ?? 0) + 1; }
for (const [y, t] of Object.entries(T)) for (const q of t.torneos) for (const [etapa, rival, gf, gc, donde, goles, nota, , dia] of q.p) {
  const c = dia && R[`${dia} ${rival}`]; if (!c) continue; n++;
  const [d, m, a] = dia.split('/').map(Number), fs = [...c.map(v => v[2]), ...c.flatMap(v => v.slice(3))].map(x => `recortes-erik/con-marca/${x}.webp`), [w, h] = medida(fs[0]);
  const abre = `enfrentaba a ${quien(rival)} ${torneo(q.n, etapa, a)}`, foto = { foto: fs[0], w, h, pie: c.map(([titulo, edicion, x]) => `«${titulo}». ${/^[\d-]+-mendoza-/.test(x) ? 'Diario Mendoza' : 'Los Andes'}, ${fecha(edicion)}.`).join(' '), ...(fs.length > 1 && { otras: fs.slice(1, 4) }) }; // X muestra hasta cuatro
  const [tt, x] = contar(rival, gf, gc, donde, goles, nota);
  // una escrita a mano de ese día y ese año habla siempre del partido: se controló con las 84 que coinciden
  const ya = E.find(e => e.d === d && e.m === m && e.a === a && (veces[dia] < 2 || `${e.t} ${e.x}`.includes(rival.split(' ')[0]))); // el 30/5/1982 hubo dos partidos: la Primera por el Nacional y los juveniles por el Apertura
  if (ya) { mano.push(`${dia}  ${ya.t}  <-  ${abre}`); if (!ya.foto?.startsWith('recortes/')) { if (ya.foto && !ya.abre) ya.antes = { foto: ya.foto, w: ya.w, h: ya.h, pie: ya.pie }; for (const k of ['foto', 'w', 'h', 'pie', 'pie_tuit', 'ropa', 'otras', 'abre', 'res']) delete ya[k]; Object.assign(ya, { y: +y, abre, res: x }, foto); } continue; }
  sale.push({ d, m, a, t: tt, x: `${x}`, y: +y, abre, ...foto, diario: 1 });
}
const todas = [...sale, ...E].map((e, i) => [e, i]).sort(([p, i], [q, j]) => p.m - q.m || p.d - q.d || (q.diario ?? 0) - (p.diario ?? 0) || (p.diario ? p.a - q.a : i - j)).map(x => x[0]); // las de mano, al final de su día: el almanaque abre en la última
if (process.argv.includes('--escribir')) writeFileSync('datos/efemerides.json', `[\n${todas.map(e => JSON.stringify(e)).join(',\n')}\n]\n`);
else { console.log(mano.join('\n')); for (const e of sale) console.log(`${e.d}/${e.m}/${e.a} | ${e.t} | ${e.abre} | ${e.x}`); }
console.log(`${n} partidos con nota: ${sale.length} efemérides nuevas y ${mano.length} que ya estaban. En total, ${todas.length}.`);

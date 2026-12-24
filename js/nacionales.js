// Los partidos de los seis Nacionales, en historia.html (datos/nacionales-1968-1982.json).
const $ = id => document.getElementById(id), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const GRANDES = ['Boca Juniors', 'River Plate', 'Racing', 'Independiente de Avellaneda', 'San Lorenzo'], DONDE = { L: 'de local', V: 'de visitante', M: 'en el Malvinas Argentinas' };
const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const N = (await (await fetch('datos/nacionales-1968-1982.json')).json()).nacionales, ANIOS = Object.keys(N);
const cuenta = v => { const c = [0, 0, 0, 0, 0]; for (const [, , , f, k] of v) { c[f > k ? 0 : f === k ? 1 : 2]++; c[3] += f; c[4] += k; } return `Jugó ${cuantos(v.length, 'partido', 'partidos')}: ganó ${c[0] || 'ninguno'}, empató ${c[1]} y perdió ${c[2]}. Hizo ${cuantos(c[3], 'gol', 'goles')} y le hicieron ${c[4]}.`; };
function ver(cual) {
  for (const b of $('nacAnios').children) b.setAttribute('aria-pressed', b.dataset.v === cual);
  const t = N[cual], v = t ? t.partidos.map(p => [cual, p]) : ANIOS.flatMap(a => N[a].partidos.filter(p => GRANDES.includes(p[2])).map(p => [a, p]));
  $('nacRes').innerHTML = t ? `<h3>${esc(t.puesto)}</h3><p>${esc(t.res)}</p><p>${cuenta(t.partidos)}</p><p>Técnico: ${esc(t.dt)}. ${t.goleadores.length > 1 ? 'Los que más goles hicieron' : 'Goleador'}: ${t.goleadores.map(([n, g]) => `${esc(n)} (${g})`).join(', ')}.</p>` : `<h3>Contra los cinco grandes</h3><p>${cuenta(v.map(x => x[1]))}</p>`;
  $('nacLista').innerHTML = v.map(([a, [dia, donde, rival, f, c, goles]]) => { const y = a === '1977' && dia.endsWith('/1') ? 1978 : a; return `<li class="${f > c ? 'g' : f < c ? 'p' : 'e0'}"><span class="e">${dia}${t && +y === +a ? '' : '/' + y}</span><span class="m"><span class="oculto">${f > c ? 'Ganó' : f < c ? 'Perdió' : 'Empató'} </span><span>${f} a ${c}</span></span><span class="r">${esc(rival)} <small>${DONDE[donde]}</small></span><span class="q">${esc(goles)}</span></li>`; }).join('');
}
for (const v of [...ANIOS, 'grandes']) { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v; b.textContent = v === 'grandes' ? 'Contra los grandes' : v; b.onclick = () => ver(v); $('nacAnios').append(b); }
ver('1982');

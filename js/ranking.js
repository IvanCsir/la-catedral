// Tablas de ranking de los pop-ups de cada juego: los 10 primeros, tu puesto aparte
// y un botón que pasa el mismo pop-up a la lista completa (con buscador y "ir a mi puesto").
(function(){
const TOP = 10;
const esc = s => String(s).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const med = p => p===1 ? '🥇' : p===2 ? '🥈' : p===3 ? '🥉' : p;
let tablas = [];

const css = document.createElement('style');
css.textContent = `
.rkt td.md{font-size:19px}
.rkt tr.yo td:first-child{color:var(--royal);box-shadow:inset 4px 0 var(--gold,#d9a521)}
.rk-yo{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;background:#fff4d6;border:1px solid #f0dc9c;border-radius:12px;padding:7px 12px;margin:2px 0 8px;font-size:13.5px;color:var(--night)}
.rk-yo b.n{font:800 22px/1 'Barlow Condensed';color:var(--royal)}
.rk-yo small{color:var(--muted)}
.rk-all{display:block;width:100%;margin:2px 0 10px;border:1.5px solid var(--royal);background:transparent;color:var(--royal);border-radius:12px;font:800 16px 'Barlow Condensed';letter-spacing:.8px;text-transform:uppercase;padding:9px;cursor:pointer}
.rk-all:hover{background:var(--royal);color:#fff}
.rk-full,.rk-yo,.rk-all{align-self:stretch}
.rk-full .rk-hd{position:sticky;top:calc(-1 * var(--rkp,18px));z-index:2;background:var(--card);margin:calc(-1 * var(--rkp,18px)) calc(-1 * var(--rkp,18px)) 0;padding:14px var(--rkp,18px) 10px;border-bottom:1px solid var(--line)}
.rk-full .rk-hd .rk-t{display:flex;align-items:center;gap:10px;margin-bottom:8px}
.rk-full .rk-hd h3{margin:0 !important;font:800 22px/1 'Barlow Condensed' !important;text-transform:uppercase;color:var(--royal)}
.rk-full .rk-hd h3 small{display:block;margin-top:3px;font:500 12.5px Inter,system-ui,sans-serif;text-transform:none;color:var(--muted)}
.rk-full .rk-back{flex:none;border:1.5px solid var(--line);background:transparent;color:var(--royal);border-radius:999px;padding:6px 11px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}
.rk-full .rk-tools{display:flex;gap:8px}
.rk-full .rk-tools input{flex:1;min-width:0;border:1.5px solid var(--line);border-radius:10px;padding:8px 10px;font:500 14.5px Inter,system-ui,sans-serif;color:var(--night);background:#fff}
.rk-full .rk-tools input:focus{outline:none;border-color:var(--sky)}
.rk-full .rk-tools button{flex:none;border:0;border-radius:10px;background:var(--gold,#d9a521);color:#2b1f00;font:700 13px Inter,system-ui,sans-serif;padding:8px 11px;cursor:pointer}
.rk-full .rkt{margin-top:4px}
.rk-full .rk-none{margin:16px 0;text-align:center;color:var(--muted);font-size:14px}
.rk-full .rk-ft{margin-top:10px}
`;
document.head.appendChild(css);

function fila(t, r){
  const cls = [r.yo ? 'yo' : '', r.puesto<=3 ? 'top'+r.puesto : ''].join(' ').trim();
  return '<tr'+(cls ? ' class="'+cls+'"' : '')+(r.yo ? ' data-yo' : '')+'><td'+(r.puesto<=3 ? ' class="md"' : '')+'>'+med(r.puesto)+'</td><td>'+esc(r.apodo||'—')+
    (r.cuenta ? ' <span class="ck" title="Entró con Google">✓</span>' : '')+(r.yo ? ' <small>(vos)</small>' : '')+'</td>'+
    t.celdas.map(f=>'<td class="r">'+f(r)+'</td>').join('')+'</tr>';
}
function filas(t, rows){
  let h = '', last = 0;
  for(const r of rows){
    if(r.puesto > last+1 && last) h += '<tr class="sep"><td colspan="'+(t.celdas.length+2)+'">⋯</td></tr>';
    h += fila(t, r); last = r.puesto;
  }
  return h;
}

// rows: lo que devuelve el servidor (puesto, apodo, cuenta, yo, ...); celdas: funciones para las columnas de la derecha
window.RkTabla = function(rows, celdas){
  if(tablas.length > 30) tablas = tablas.slice(-10);
  const t = {rows, celdas, id:'rk'+Math.random().toString(36).slice(2)};
  tablas.push(t);
  const top = rows.slice(0, TOP), yo = rows.find(r=>r.yo), fuera = yo && !top.includes(yo);
  let h = '';
  if(yo) h += '<div class="rk-yo">Tu puesto: <b class="n">'+yo.puesto+'°</b> <span>de '+rows.length+'</span></div>';
  h += '<table class="rkt">'+filas(t, top);
  if(fuera) h += '<tr class="sep"><td colspan="'+(celdas.length+2)+'">⋯</td></tr>'+fila(t, yo);
  h += '</table>';
  if(rows.length > TOP) h += '<button class="rk-all" type="button" data-rkall="'+t.id+'">Ver todo el ranking · '+rows.length+'</button>';
  return h;
};

function verTodo(btn){
  const t = tablas.find(x=>x.id===btn.dataset.rkall), box = btn.closest('.box2');
  if(!t || !box) return;
  // se guarda lo que había (con sus botones andando) para volver
  const prev = [...box.childNodes], titulo = box.querySelector('h3'), cls = box.className;
  const tit = titulo ? titulo.textContent : 'Ranking', tab = box.querySelector('.seg button.on');
  const v = document.createElement('div'); v.className = 'rk-full';
  v.style.setProperty('--rkp', getComputedStyle(box).paddingTop);
  v.innerHTML = '<div class="rk-hd"><div class="rk-t"><button class="rk-back" type="button">← Volver</button><h3>'+esc(tit)+'<small>'+(tab ? esc(tab.textContent)+' · ' : '')+t.rows.length+' en la tabla</small></h3></div>'+
    '<div class="rk-tools"><input type="search" placeholder="Buscar un apodo…" aria-label="Buscar un apodo" autocomplete="off">'+(t.rows.some(r=>r.yo) ? '<button type="button" class="rk-ir">'+(window.ic ? ic('pin') : '📍')+' Mi puesto</button>' : '')+'</div></div>'+
    '<div class="rk-lst"></div><div class="rk-ft"><button class="rk-all rk-back2" type="button">← Volver</button></div>';
  const lst = v.querySelector('.rk-lst'), q = v.querySelector('input');
  const pintar = ()=>{
    const s = q.value.trim().toLowerCase(), rows = s ? t.rows.filter(r=>String(r.apodo||'').toLowerCase().includes(s)) : t.rows;
    lst.innerHTML = rows.length ? '<table class="rkt">'+filas(t, rows)+'</table>' : '<p class="rk-none">Nadie con ese apodo.</p>';
  };
  const ir = ()=>{
    if(q.value){ q.value = ''; pintar(); }
    const tr = lst.querySelector('tr[data-yo]'); if(tr) tr.scrollIntoView({block:'center'});
  };
  const volver = ()=>{ box.className = cls; box.replaceChildren(...prev); box.scrollTop = 0; };
  q.addEventListener('input', pintar);
  v.querySelector('.rk-back').onclick = volver;
  v.querySelector('.rk-back2').onclick = volver;
  if(v.querySelector('.rk-ir')) v.querySelector('.rk-ir').onclick = ir;
  pintar();
  box.replaceChildren(v); box.scrollTop = 0;
  const yo = t.rows.find(r=>r.yo); if(yo && yo.puesto > TOP) ir();
}
document.addEventListener('click', e=>{
  const b = e.target.closest && e.target.closest('[data-rkall]');
  if(b){ e.preventDefault(); e.stopPropagation(); verTodo(b); }
}, true);
})();

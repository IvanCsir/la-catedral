// Tablas de ranking de las ventanas de cada juego: los 10 primeros, tu puesto aparte
// y un botón que pasa la misma ventana a la lista completa (con buscador y "ir a mi puesto").
// Estilos en css/juego.css; usa js/iconos.js.
(function(){
const TOP = 10;
const esc = s => String(s).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const med = p => p<=3 ? '<span class="med m'+p+'">'+p+'</span>' : p;
// en la semana se suman los seis juegos: lo que hizo en cada uno va debajo del apodo
const JUEGOS = [['detective','¿Quién es?','quien'],['trofeo','Copa del Día','copa'],['grilla','La grilla leprosa','grilla'],['calendario','¿De qué año es?','anio'],['escudo','¿De quién es el escudo?','escudo'],['camiseta','¿De qué año es la camiseta?','camiseta']];
const detalle = r => 'quien' in r && 'grilla' in r ? '<div class="rk-det">'+JUEGOS.map(j=>'<span title="'+j[1]+'">'+ic(j[0])+(r[j[2]]||0)+'</span>').join('')+'</div>' : '';
let tablas = [];

function fila(t, r){
  return '<tr'+(r.yo ? ' class="yo" data-yo' : '')+'><td>'+med(r.puesto)+'</td><td>'+esc(r.apodo||'Sin apodo')+
    (r.cuenta ? ' <span class="ck" title="Entró con su cuenta">✓</span>' : '')+(r.yo ? ' (vos)' : '')+detalle(r)+'</td>'+
    t.celdas.map(f=>'<td class="r">'+f(r)+'</td>').join('')+'</tr>';
}
const salto = t => '<tr class="sep"><td colspan="'+(t.celdas.length+2)+'">⋯</td></tr>';
function filas(t, rows){
  let h = '', last = 0;
  for(const r of rows){
    if(r.puesto > last+1 && last) h += salto(t);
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
  if(yo) h += '<p class="rk-yo">Vas <b>'+yo.puesto+'.º</b> de '+rows.length+'</p>';
  h += '<table class="rkt">'+filas(t, top);
  if(fuera) h += salto(t)+fila(t, yo);
  h += '</table>';
  if(rows.length > TOP) h += '<button class="btn ghost rk-all" type="button" data-rkall="'+t.id+'">Ver el ranking completo, '+rows.length+' hinchas</button>';
  return h;
};

function verTodo(btn){
  const t = tablas.find(x=>x.id===btn.dataset.rkall), box = btn.closest('.box2');
  if(!t || !box) return;
  // se guarda lo que había (con sus botones andando) para volver
  const prev = [...box.childNodes], titulo = box.querySelector('h3'), cls = box.className;
  const tit = titulo ? titulo.textContent : 'Ranking', tab = box.querySelector('.seg button.on');
  const v = document.createElement('div'); v.className = 'rk-full';
  v.innerHTML = '<div class="rk-hd"><h3>'+esc(tit)+'</h3><p>'+(tab ? esc(tab.textContent)+', ' : '')+t.rows.length+' en la tabla</p>'+
    '<div class="rk-tools"><input type="search" placeholder="Buscar un apodo" aria-label="Buscar un apodo" autocomplete="off">'+(t.rows.some(r=>r.yo) ? '<button type="button" class="btn rk-ir">Mi puesto</button>' : '')+'</div></div>'+
    '<div class="rk-lst"></div><button class="btn ghost rk-all rk-back" type="button">Volver</button>';
  const lst = v.querySelector('.rk-lst'), q = v.querySelector('input');
  const pintar = ()=>{
    const s = q.value.trim().toLowerCase(), rows = s ? t.rows.filter(r=>String(r.apodo||'').toLowerCase().includes(s)) : t.rows;
    lst.innerHTML = rows.length ? '<table class="rkt">'+filas(t, rows)+'</table>' : '<p class="rk-none">Nadie con ese apodo.</p>';
  };
  const ir = ()=>{
    if(q.value){ q.value = ''; pintar(); }
    const tr = lst.querySelector('tr[data-yo]'); if(tr) tr.scrollIntoView({block:'center'});
  };
  q.addEventListener('input', pintar);
  v.querySelector('.rk-back').onclick = ()=>{ box.className = cls; box.replaceChildren(...prev); box.scrollTop = 0; };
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

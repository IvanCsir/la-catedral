// juegos.html: el ranking de la semana, los campeones y tu podio para compartir. Las entradas del día están en js/entradas.js
import './flyer.js';
import { hoy as today } from './entradas.js';
import { keyUTC, addDays } from './camiseta-dias.js';

const $ = id => document.getElementById(id);
if(window.Cuenta) Cuenta.chip($('btnCuenta')); else $('btnCuenta').style.display = 'none';
const get = k => { try{ const v = localStorage.getItem('lepra.'+k); return v ? JSON.parse(v) : null; }catch(e){ return null; } };
if(matchMedia('(max-width:1000px)').matches) $('puntaje').open = false;

// Ranking general de la semana
const esc = s => String(s).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const RK_TOP = 10;
let rkRows = [];
const JUEGOS = [['detective','¿Quién es?','quien'],['trofeo','Copa del Día','copa'],['grilla','La grilla leprosa','grilla'],['calendario','¿De qué año es?','anio'],['escudo','¿De quién es el escudo?','escudo'],['camiseta','¿De qué año es la camiseta?','camiseta']];
const rkMed = p => p<=3 ? '<span class="med m'+p+'">'+p+'</span>' : p;
const rkCab = '<thead><tr><th class="n"><span class="oculto">Puesto</span></th><th>Hincha</th>'+JUEGOS.map(j=>'<th class="j" title="'+j[1]+'">'+ic(j[0])+'<span class="oculto">'+j[1]+'</span></th>').join('')+'<th class="r">Puntos</th></tr></thead>';
// el detalle por juego va en columnas o, si no entran, abajo del apodo
const rkFila = r => '<tr'+(r.yo?' class="yo" data-yo':'')+'><td class="n">'+rkMed(r.puesto)+'</td><td class="hincha">'+esc(r.apodo||'Sin apodo')+(r.cuenta?' <span class="ck" title="Entró con Google">✓</span>':'')+(r.yo?' (vos)':'')+
  '<div class="bd">'+JUEGOS.map(j=>'<span title="'+j[1]+'">'+ic(j[0])+(r[j[2]]||0)+'</span>').join('')+'</div></td>'+JUEGOS.map(j=>'<td class="j">'+(r[j[2]]||0)+'</td>').join('')+'<td class="r"><b>'+r.puntos+'</b></td></tr>';
async function cargarRanking(){
  const el = $('rkBody');
  if(!window.Cuenta){ el.innerHTML = '<p>No se pudo cargar el ranking.</p>'; return; }
  try{
    await Cuenta.ready;
    const rows = await Cuenta.rpc('general_ranking_semana', {p_device:Cuenta.device()});
    rkRows = rows || [];
    if(!rkRows.length){ el.innerHTML = '<p>Todavía no jugó nadie esta semana. El primero que termine un juego queda arriba.</p>'; return; }
    // en la página: los 10 primeros y, si estás más abajo, tu fila aparte
    const top = rkRows.slice(0, RK_TOP), yo = rkRows.find(r=>r.yo), yoFuera = yo && !top.includes(yo);
    let h = '';
    if(yo) h += '<p class="rk-yo">'+(yo.puesto>1 ? 'Vas <b>'+yo.puesto+'.º</b> de '+rkRows.length+', con <b>'+yo.puntos+' puntos</b>. Estás a '+(rkRows[0].puntos-yo.puntos)+' del primero.' : 'Vas <b>primero</b> entre '+rkRows.length+', con <b>'+yo.puntos+' puntos</b>.')+'</p>';
    h += '<table class="rkt">'+rkCab+'<tbody>'+top.map(rkFila).join('');
    if(yoFuera) h += '<tr class="sep"><td colspan="9">⋯</td></tr>'+rkFila(yo);
    h += '</tbody></table>';
    if(rkRows.length > RK_TOP) h += '<button class="boton hueco rk-all" id="rkAll" type="button">Ver el ranking completo, '+rkRows.length+' hinchas</button>';
    el.innerHTML = h;
    if($('rkAll')) $('rkAll').onclick = abrirRanking;
    if($('rkPop').classList.contains('on')) pintarRanking();
  }catch(e){
    el.innerHTML = '<p>No se pudo cargar el ranking. <button class="linkish" id="rkRetry" type="button">Probar de nuevo</button></p>';
    $('rkRetry').onclick = ()=>{ el.innerHTML = '<p>Cargando el ranking…</p>'; cargarRanking(); };
  }
}
function pintarRanking(){
  const q = $('rkQ').value.trim().toLowerCase();
  const rows = q ? rkRows.filter(r=>String(r.apodo||'').toLowerCase().includes(q)) : rkRows;
  $('rkPopSub').textContent = rkRows.length+' hinchas, de lunes a domingo';
  $('rkIr').hidden = !rkRows.some(r=>r.yo);
  $('rkLst').innerHTML = rows.length
    ? '<table class="rkt">'+rkCab+'<tbody>'+rows.map(rkFila).join('')+'</tbody></table>'
    : '<p class="none">Nadie con ese apodo esta semana.</p>';
}
function irAMiPuesto(){
  if($('rkQ').value){ $('rkQ').value = ''; pintarRanking(); }
  const tr = $('rkLst').querySelector('tr[data-yo]'); if(!tr) return;
  const lst = $('rkLst'); lst.scrollTop = tr.offsetTop - lst.clientHeight/2 + tr.offsetHeight/2;
}
function abrirRanking(){
  $('rkQ').value = ''; pintarRanking();
  $('rkPop').classList.add('on'); document.body.style.overflow = 'hidden';
  $('rkLst').scrollTop = 0;
  // si estás más abajo de lo que se ve, te lleva a tu puesto
  const yo = rkRows.find(r=>r.yo); if(yo && yo.puesto > RK_TOP) irAMiPuesto();
}
function cerrarRanking(){ $('rkPop').classList.remove('on'); document.body.style.overflow = ''; }
$('rkPopX').onclick = cerrarRanking;
$('rkPop').addEventListener('click', e=>{ if(e.target.id==='rkPop') cerrarRanking(); });
$('rkQ').addEventListener('input', pintarRanking);
$('rkIr').onclick = irAMiPuesto;
// Campeones: el podio de cada semana cerrada (y el tuyo, si estuviste)
const PODIOS = [,['título','títulos'],['segundo puesto','segundos puestos'],['tercer puesto','terceros puestos']];
const INICIO = '2026-12-14';
const semNum = l => Math.round((keyUTC(l) - keyUTC(INICIO)) / (7*864e5)) + 1;
const fmt = (k, o) => new Date(keyUTC(k)).toLocaleDateString('es-AR', Object.assign({timeZone:'UTC'}, o));
// la primera semana arrancó el viernes 18, cuando salieron los rankings
const semFechas = l => { const d = l===INICIO ? '2026-12-18' : l, h = addDays(l, 6);
  const dd = k => fmt(k,{weekday:'short'}).replace('.','')+' '+fmt(k,{day:'numeric'});
  return dd(d)+' al '+dd(h)+' de '+fmt(h,{month:'long'}); };
async function cargarCampeones(){
  if(!window.Cuenta) return;
  let rows;
  try{ await Cuenta.ready; rows = await Cuenta.rpc('campeones', {p_device:Cuenta.device()}) || []; }catch(e){ return; }
  const mio = $('mio'), ult = $('campUlt'), hof = $('hof');
  mio.className = 'mio'; mio.innerHTML = ''; ult.innerHTML = ''; hof.hidden = true;
  if(!rows.length) return;
  const semanas = [];
  rows.forEach(r=>{ let s = semanas.find(x=>x.lunes===r.lunes); if(!s) semanas.push(s = {lunes:r.lunes, prov:r.provisorio, rows:[]}); s.rows.push(r); });
  semanas.sort((a,b)=>a.lunes < b.lunes ? 1 : -1);
  const pasada = semanas[0], pasadaEsLaUltima = pasada.lunes === addDays(today, -7 - ((new Date(keyUTC(today)).getUTCDay()+6)%7));
  const nombre = r => esc(r.apodo)+(r.cuenta?' <span class="ck" title="Entró con Google">✓</span>':'');

  // tu podio: el de la semana pasada (durante toda la semana siguiente) y tu palmarés
  const yo = rows.filter(r=>r.yo);
  if(yo.length){
    const enUlt = pasadaEsLaUltima && pasada.rows.find(r=>r.yo);
    const t = [1,2,3].map(p=>[p, yo.filter(r=>r.puesto===p && !r.provisorio).length]).filter(x=>x[1]);
    const palm = t.map(x=>x[1]+' '+PODIOS[x[0]][x[1]>1?1:0]).join(', ');
    if(enUlt){
      const p = enUlt.puesto, sn = 'la semana '+semNum(pasada.lunes);
      mio.classList.add(p===2?'plata':p===3?'bronce':'oro');
      mio.innerHTML = '<div class="md" aria-hidden="true">'+p+'</div><div><b>'+(p===1 ? '¡Saliste campeón de '+sn+'!' : '¡Terminaste '+p+'.º en '+sn+'!')+'</b>'+
        '<span>'+enUlt.puntos+' puntos en el ranking.'+(pasada.prov ? ' Se confirma a las 00:15.' : '')+(t.length && (t.length>1 || t[0][1]>1) ? ' Tus podios: '+palm+'.' : '')+'</span></div>'+
        (pasada.prov ? '' : '<button class="boton ver" type="button" id="mioVer">Compartir</button>');
      if(!pasada.prov){
        $('mioVer').onclick = ()=>abrirPodio(enUlt, false);
        // el pop-up sale solo la primera vez que entrás después del cierre
        const visto = pasada.lunes+':'+enUlt.jugador;
        if(get('campvisto')!==visto){ try{ localStorage.setItem('lepra.campvisto', JSON.stringify(visto)); }catch(e){} abrirPodio(enUlt, true); }
      }
    }else if(t.length){
      mio.classList.add(t[0][0]===1?'oro':t[0][0]===2?'plata':'bronce');
      mio.innerHTML = '<div class="md" aria-hidden="true">'+t[0][0]+'</div><div><b>Tus podios: '+palm+'</b><span>Están en la tabla de campeones, más abajo.</span></div>';
    }
    if(mio.innerHTML) mio.classList.add('on');
  }

  // el campeón de la semana pasada, arriba del ranking
  if(pasadaEsLaUltima){
    const c = pasada.rows.filter(r=>r.puesto===1);
    ult.innerHTML = '<div class="camp">Campeón'+(c.length>1?'es':'')+' de la semana '+semNum(pasada.lunes)+'<b>'+c.map(nombre).join(', ')+'</b>'+c[0].puntos+' puntos'+(pasada.prov?', se confirma a las 00:15':'')+'</div>';
  }

  // tabla de campeones
  let h = '';
  semanas.forEach(s=>{
    h += '<div><h3>Semana '+semNum(s.lunes)+'<small>'+semFechas(s.lunes)+(s.prov?', se confirma a las 00:15':'')+'</small></h3><table class="rkt">';
    s.rows.forEach(r=>{
      const sh = r.yo && !r.provisorio ? '<button class="shr" type="button" data-l="'+r.lunes+'" title="Compartir tu podio" aria-label="Compartir tu podio">'+ic('compartir')+'</button>' : '';
      h += '<tr class="'+(r.yo?'yo':'')+'"><td class="n">'+rkMed(r.puesto)+'</td><td class="hincha">'+nombre(r)+(r.yo?' (vos)':'')+sh+'</td><td class="r"><b>'+r.puntos+'</b></td></tr>';
    });
    h += '</table></div>';
  });
  // más títulos (cuando ya hay varias semanas)
  if(semanas.length > 1){
    const tit = {};
    rows.filter(r=>r.puesto===1 && !r.provisorio).forEach(r=>{ const t = tit[r.jugador] || (tit[r.jugador] = {r, n:0}); t.n++; if(r.lunes > t.r.lunes) t.r = r; });
    const lista = Object.values(tit).sort((a,b)=>b.n-a.n).slice(0,10);
    if(lista.length){
      h += '<div><h3>Más títulos<small>Semanas ganadas</small></h3><table class="rkt">' + lista.map(t=>'<tr class="'+(rows.some(r=>r.yo && r.jugador===t.r.jugador)?'yo':'')+'"><td class="hincha">'+nombre(t.r)+'</td><td class="r"><b>'+t.n+'</b></td></tr>').join('') + '</table></div>';
    }
  }
  $('hofBody').innerHTML = h; hof.hidden = false;
  $('hofBody').querySelectorAll('.shr').forEach(b=>b.onclick = ()=>abrirPodio(rows.find(r=>r.yo && r.lunes===b.dataset.l), false));
}

// ---------- pop-up del podio e imagen para compartir (1080x1920, formato historia) ----------
const EX = 'Saira, "Arial Black", sans-serif', IN = 'Saira, system-ui, sans-serif'; // EX va ancha: 'expanded 900 90px '+EX
const CANON = 'ivancsir.github.io/la-catedral/juegos.html';
const siteLink = () => (!/^https?:$/.test(location.protocol) || /claude|usercontent|localhost|127\.0\.0\.1/.test(location.host)) ? CANON : (location.host + location.pathname).replace(/\/$/,'');
const inApp = /Instagram|FBAN|FBAV|FB_IAB|Messenger|Line\/|musical_ly|Bytedance|TikTok|Snapchat|Twitter/i.test(navigator.userAgent);
const METAL = {1:'#efbb3a', 2:'#d5dbe6', 3:'#de9a5c'};
const TITULO = {1:'¡Campeón!', 2:'¡Subcampeón!', 3:'¡Tercer puesto!'};
const fit = (c, t, max, size, w, fam)=>{ do{ c.font = (fam===EX ? 'expanded ' : '')+w+' '+size+'px '+fam; size -= 2; } while(c.measureText(t).width > max && size > 10); };
const loadImg = src => new Promise(ok=>{ const i = new Image(); i.onload = ()=>ok(i); i.onerror = ()=>ok(null); i.src = src; });
function textoPodio(r){
  const n = semNum(r.lunes), que = r.puesto===1 ? '🏆 Salí campeón' : r.puesto===2 ? '🥈 Salí segundo' : '🥉 Terminé tercero';
  return que+' de la Semana '+n+' de Los juegos de la Catedral con '+r.puntos+' pts'+(r.jugadores>1 ? ', entre '+r.jugadores+' hinchas' : '')+
    ' (🕵️ '+r.quien+' · 🏆 '+r.copa+' · 🔲 '+r.grilla+' · 📅 '+r.anio+' · 🛡️ '+(r.escudo||0)+' · 👕 '+(r.camiseta||0)+'). ¿Me ganás esta semana? https://'+siteLink();
}
async function dibujarPodio(r){
  try{ await Promise.all(['expanded 900 150px '+EX,'600 30px '+IN,'700 30px '+IN].map(f=>document.fonts.load(f))); }catch(e){}
  const TARJ = [['quien-tapado.jpg','¿Quién es?',r.quien],['copa.jpg','Copa del Día',r.copa],['grilla.jpg','La grilla',r.grilla],['anio.jpg','¿De qué año es?',r.anio],['escudo-pixelado.png','El escudo',r.escudo],['camiseta.jpg','La camiseta',r.camiseta]];
  const [escudo, ...fotos] = await Promise.all([loadImg('escudo.png'), ...TARJ.map(t=>loadImg('entradas/'+t[0]))]);
  const W = 1080, H = 1920, M = 64, A = W - 2*M, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), metal = METAL[r.puesto] || METAL[3], cielo = '#d5e2f3', noche = '#0d1440', tiza = '#f2f3f5';
  await window.Flyer.fondoFoto(c, 'festejo', 760, .34);
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  // encabezado
  if(escudo){ const h = 128, w = escudo.width*h/escudo.height; c.drawImage(escudo, M, 64, w, h); }
  c.fillStyle = tiza; c.font = 'expanded 900 42px '+EX; c.fillText('Los juegos de la Catedral', M + 116, 138);
  c.fillStyle = cielo; c.font = '600 30px '+IN; c.fillText('Semana '+semNum(r.lunes)+', '+semFechas(r.lunes), M + 117, 180);
  // quién y qué
  c.fillStyle = tiza; fit(c, r.apodo || 'Sin apodo', A, 76, 900, EX); c.fillText(r.apodo || 'Sin apodo', M, 372);
  c.fillStyle = metal; fit(c, TITULO[r.puesto], A, 164, 900, EX); c.fillText(TITULO[r.puesto], M - 5, 520);
  c.fillStyle = cielo; c.font = '600 36px '+IN; c.fillText('de la semana'+(r.jugadores > 1 ? ', entre '+r.jugadores+' hinchas' : ''), M, 598);
  // el podio: tu escalón va del color de tu medalla y con tus puntos
  const piso = 1100, ew = A/3;
  c.textAlign = 'center';
  for(const [p, i, h] of [[2,0,300],[1,1,430],[3,2,240]]){
    const x = M + i*ew, y = piso - h, yo = p===r.puesto;
    c.fillStyle = yo ? metal : p===1 ? '#2b3f9e' : '#1f2f7d'; c.fillRect(x, y, ew + (i<2 ? 1 : 0), h);
    c.fillStyle = yo ? noche : '#7f93d6'; c.font = 'expanded 900 '+(yo ? 130 : 110)+'px '+EX; c.fillText(String(p), x + ew/2, y + 122);
    if(yo){
      c.font = 'expanded 900 58px '+EX; c.fillText(String(r.puntos), x + ew/2, y + 182);
      c.font = '700 26px '+IN; c.fillText(r.puntos===1 ? 'punto' : 'puntos', x + ew/2, y + 212);
    }
  }
  c.textAlign = 'left';
  // un cuadro por juego, con la foto de su entrada
  const sep = 14, tw = (A - 2*sep)/3, th = 330, fh = 226;
  TARJ.forEach(([src, nm, v], i)=>{
    const x = M + (i%3)*(tw+sep), y = 1128 + Math.floor(i/3)*(th+sep), f = fotos[i];
    c.fillStyle = '#1a2766'; c.fillRect(x, y, tw, th);
    if(f && src.endsWith('.png')){ // el escudo, a cuadraditos enteros
      const k = Math.floor((fh-20)/f.height); c.fillStyle = cielo; c.fillRect(x, y, tw, fh);
      c.imageSmoothingEnabled = false; c.drawImage(f, Math.round(x + (tw - f.width*k)/2), Math.round(y + (fh - f.height*k)/2), f.width*k, f.height*k); c.imageSmoothingEnabled = true;
    } else if(f){ const sh = f.width*fh/tw; c.drawImage(f, 0, 0, f.width, sh, x, y, tw, fh); }
    c.fillStyle = tiza; c.font = 'expanded 900 46px '+EX; const n = String(v || 0); c.fillText(n, x + 16, y + fh + 54);
    const nw = c.measureText(n).width; c.fillStyle = metal; c.font = '700 26px '+IN; c.fillText(v===1 ? 'punto' : 'puntos', x + 16 + nw + 9, y + fh + 53);
    c.fillStyle = cielo; fit(c, nm, tw - 32, 29, 600, IN); c.fillText(nm, x + 16, y + fh + 90);
  });
  // pie
  c.fillStyle = '#efbb3a'; c.fillRect(0, H - 100, W, 100);
  c.fillStyle = noche; c.font = 'expanded 900 34px '+EX; c.fillText('¿Me ganás?', M, H - 38);
  const qw = c.measureText('¿Me ganás?').width, link = siteLink();
  c.textAlign = 'right'; fit(c, link, A - qw - 30, 30, 700, IN); c.fillText(link, W - M, H - 39);
  return new Promise(ok=>{ try{ cv.toBlob(ok, 'image/png'); }catch(e){ ok(null); } });
}
let podio = null;
async function abrirPodio(r, auto){
  if(!r) return;
  const n = semNum(r.lunes), st = podio = {r, text:textoPodio(r)};
  $('popT').textContent = (r.puesto===1 ? '¡Campeón!' : r.puesto===2 ? '¡Subcampeón!' : '¡Tercer puesto!');
  $('popSub').innerHTML = '<b>'+esc(r.apodo)+'</b>, semana '+n+', con '+r.puntos+' puntos'+(r.jugadores>1 ? ' entre '+r.jugadores+' hinchas' : '');
  $('popImg').removeAttribute('src'); $('popTip').className = 'tip'; $('popTip').textContent = 'Preparando la imagen…';
  $('pop').classList.add('on');
  if(auto) confeti(r.puesto);
  const blob = await dibujarPodio(r).catch(()=>null);
  if(podio!==st) return;
  if(!blob){ $('popTip').textContent = 'No se pudo generar la imagen en este navegador. Igual podés contarlo en el grupo.'; return; }
  st.url = URL.createObjectURL(blob);
  try{ st.file = new File([blob], 'podio-semana-'+n+'.png', {type:'image/png'}); }catch(e){}
  // con data: URL el "mantener apretado → guardar imagen" funciona también en navegadores internos
  await new Promise(ok=>{ const fr = new FileReader(); fr.onload = ()=>{ st.data = fr.result; ok(); }; fr.onerror = ok; fr.readAsDataURL(blob); });
  if(podio!==st) return;
  $('popImg').src = st.data || st.url;
  const can = !inApp && st.file && navigator.canShare && navigator.canShare({files:[st.file]});
  $('popShare').innerHTML = can ? 'Compartir' : 'Descargar';
  $('popTip').classList.toggle('warn', inApp);
  $('popTip').textContent = inApp ? 'Mantené apretada la imagen y elegí "Guardar imagen". Si no aparece, abrí esta página en Chrome o Safari (menú ⋯ → Abrir en el navegador).'
    : can ? 'Tocá Compartir y elegí Instagram → Historia, o mandala por WhatsApp.' : 'Descargala o mantené apretada la imagen para guardarla.';
}
function cerrarPodio(){ $('pop').classList.remove('on'); }
$('popClose').onclick = cerrarPodio;
$('pop').addEventListener('click', e=>{ if(e.target.id==='pop') cerrarPodio(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape'){ cerrarPodio(); cerrarRanking(); } });
$('popShare').onclick = async ()=>{
  const st = podio; if(!st || !st.url) return;
  if(!inApp && st.file && navigator.canShare && navigator.canShare({files:[st.file]})){
    try{ await navigator.share({files:[st.file], text:st.text}); return; }catch(e){ if(e && e.name==='AbortError') return; }
  }
  const a = document.createElement('a'); a.href = st.url; a.download = st.file ? st.file.name : 'podio.png';
  document.body.appendChild(a); a.click(); a.remove();
  $('popTip').textContent = 'Si no se descargó, mantené apretada la imagen para guardarla.';
};
$('popWa').onclick = ()=>{ if(podio) window.open('https://wa.me/?text='+encodeURIComponent(podio.text), '_blank'); };
// papelitos al abrir el pop-up la primera vez
function confeti(p){
  const cv = $('confeti'); if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
  cv.hidden = false; cv.width = innerWidth*dpr; cv.height = innerHeight*dpr; c.scale(dpr, dpr);
  const cols = [METAL[p].c, '#8fb4e8', '#ffffff', '#17226b', METAL[p].a];
  const ps = Array.from({length:140}, ()=>({x:Math.random()*innerWidth, y:-20-Math.random()*innerHeight*.6, vx:(Math.random()-.5)*2.4, vy:2+Math.random()*3.5, r:Math.random()*6, w:6+Math.random()*6, h:8+Math.random()*8, vr:(Math.random()-.5)*.3, col:cols[Math.random()*cols.length|0]}));
  const t0 = performance.now();
  (function f(t){
    c.clearRect(0,0,innerWidth,innerHeight);
    ps.forEach(q=>{ q.x += q.vx; q.y += q.vy; q.r += q.vr; c.save(); c.translate(q.x, q.y); c.rotate(q.r); c.fillStyle = q.col; c.fillRect(-q.w/2, -q.h/2, q.w, q.h*Math.abs(Math.cos(q.r*2))); c.restore(); });
    if(t - t0 < 4500) requestAnimationFrame(f); else { c.clearRect(0,0,innerWidth,innerHeight); cv.hidden = true; }
  })(t0);
}
cargarRanking(); cargarCampeones();
if(window.Cuenta) Cuenta.onChange(()=>{ cargarRanking(); cargarCampeones(); });

// Cuenta para los rankings. La usan la portada, juegos.html y las páginas de los juegos (con css/catedral.css).
// Se puede entrar al ranking de dos formas:
//   - con Google (botón propio de Google + Supabase Auth) o con X (redirección de Supabase): marcado con ✓, misma racha en todos los dispositivos.
//     Con Google se elige un apodo; con X el apodo es el @ de la cuenta y lo pone el servidor (supabase/arroba-x.sql)
//   - solo con apodo: queda atado a este navegador (código al azar guardado acá)
// Necesita antes: <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
//
//   Cuenta.ready              -> promesa: se resuelve cuando ya se sabe si hay sesión (y el apodo)
//   Cuenta.user / .apodo      -> usuario de Supabase (o null) y el apodo de la cuenta (o null)
//   Cuenta.device()           -> código de este navegador (para jugar sin cuenta)
//   Cuenta.apodoLocal         -> apodo para jugar sin cuenta (o null)
//   Cuenta.onChange(fn)       -> avisa cuando se entra, se sale o cambia el apodo
//   Cuenta.rpc(fn, args)      -> llama a una función de Supabase con la sesión, si la hay
//   Cuenta.pedirEntrar()      -> ventana con los botones de Google y de X
//   Cuenta.pedirApodo()       -> elegir el apodo de la cuenta; devuelve el apodo o null
//   Cuenta.pedirApodoLocal()  -> elegir el apodo para jugar sin cuenta; devuelve el apodo o null
//   Cuenta.abrir()            -> ventana "Tu cuenta"
(function(){
const SB_URL = 'https://czlxunxehmzmhklqhyaf.supabase.co';
const SB_KEY = 'sb_publishable_ul7AqPk0XI2nFLjq7bZfHg_k4UOwd2E'; // clave publicable: es pública por diseño
const GOOGLE_CLIENT_ID = '69121708587-3795qqa43d7vhu0h8m818lffd5suqben.apps.googleusercontent.com'; // público
// navegadores internos de Instagram, Facebook, TikTok, etc.: Google no deja iniciar sesión ahí, y X vuelve a otro navegador
const inApp = /Instagram|FBAN|FBAV|FB_IAB|Messenger|Line\/|musical_ly|Bytedance|TikTok|Snapchat|Twitter|; wv\)/i.test(navigator.userAgent);
const esc = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls = {
  get(k){ try{ const v = localStorage.getItem('lepra.'+k); return v ? JSON.parse(v) : null; }catch(e){ return null; } },
  set(k, v){ try{ localStorage.setItem('lepra.'+k, JSON.stringify(v)); }catch(e){} }
};

function device(){
  let d = ls.get('device');
  if(!d){
    d = (crypto.randomUUID && crypto.randomUUID()) || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c=>{ const r = Math.random()*16|0; return (c==='x' ? r : (r&3|8)).toString(16); });
    ls.set('device', d);
  }
  return d;
}

const subs = [];
let client = null, user = null, apodo = null;
const emit = ()=>subs.forEach(f=>{ try{ f(); }catch(e){ console.error(e); } });

async function rpc(fn, args){
  if(!client) throw new Error('sin conexion');
  const t = new Promise((_, rej)=>setTimeout(()=>rej(new Error('sin conexion')), 9000));
  const {data, error} = await Promise.race([client.rpc(fn, args || {}), t]);
  if(error) throw new Error(error.message || 'error');
  return data;
}
async function cargarPerfil(){
  if(!user){ apodo = null; return; }
  try{ const p = await rpc('mi_perfil'); apodo = p && p.apodo || null; }catch(e){ apodo = null; }
}
// lo jugado con apodo en este navegador pasa a la cuenta (una vez por cuenta y navegador)
async function vincular(){
  if(!user || ls.get('vinculado')===user.id) return;
  try{ await rpc('vincular_dispositivo', {p_device: device()}); ls.set('vinculado', user.id); }catch(e){}
}

// si se canceló o falló el ingreso, Supabase vuelve con el error en la dirección: se limpia y se avisa
const fallo = new URLSearchParams(location.search).has('error');
if(fallo){
  const u = new URL(location.href);
  for(const k of ['error','error_code','error_description']) u.searchParams.delete(k);
  if(/(^#|&)error=/.test(u.hash)) u.hash = '';
  history.replaceState(history.state, '', u.pathname + u.search + u.hash);
}

let listo;
const ready = new Promise(r=>listo = r);
try{
  client = window.supabase.createClient(SB_URL, SB_KEY, {auth:{flowType:'pkce', persistSession:true, autoRefreshToken:true, detectSessionInUrl:true, storageKey:'lepra.sesion'},
    global:{headers:{'x-lepra-device': device()}}}); // el navegador va en todas las llamadas (supabase/control-red.sql)
  let primera = true;
  client.auth.onAuthStateChange((ev, session)=>{
    const antes = user && user.id, ahora = session && session.user || null;
    user = ahora;
    // el callback no puede esperar llamadas a Supabase: se hacen fuera
    setTimeout(async ()=>{
      if(primera || (ahora && ahora.id)!==antes){ await cargarPerfil(); if(user && apodo) await vincular(); }
      if(primera){ primera = false; listo(); }
      emit();
    }, 0);
  });
}catch(e){
  console.warn('No se pudo cargar la cuenta', e);
  listo();
}

// ---------- Google (botón propio de Google: muestra el nombre de la app y esta página, no la de Supabase) ----------
let nonce = null, gis = null;
async function sha256(s){
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
function cargarGoogle(){
  if(gis) return gis;
  gis = new Promise((res, rej)=>{
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = async ()=>{
      try{
        const raw = [...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
        google.accounts.id.initialize({client_id: GOOGLE_CLIENT_ID, callback: conGoogle, nonce: await sha256(raw), ux_mode:'popup', auto_select:false, itp_support:true});
        nonce = raw; res();
      }catch(e){ rej(e); }
    };
    s.onerror = ()=>rej(new Error('no cargó Google'));
    document.head.appendChild(s);
  });
  gis.catch(()=>{ gis = null; });
  return gis;
}
async function conGoogle(resp){
  const err = box.querySelector('.cta-err');
  if(err) err.textContent = 'Entrando…';
  const {error} = await client.auth.signInWithIdToken({provider:'google', token: resp.credential, nonce});
  if(error){ if(err) err.textContent = 'No se pudo entrar. Probá de nuevo.'; console.warn(error); return; }
  cerrar(true);
}
// pasando por Supabase: X siempre, y Google si no carga su botón
function entrarRedireccion(provider){
  if(!client) return;
  client.auth.signInWithOAuth({provider, options:{redirectTo: location.origin + location.pathname + location.search}});
}

async function salir(){ if(client) await client.auth.signOut(); user = null; apodo = null; emit(); }
async function guardarApodo(a){
  const r = await rpc('guardar_apodo', {p_apodo: a});
  apodo = r && r.apodo || a; await vincular(); emit(); return apodo;
}
const nombreGoogle = ()=>{
  const m = user && user.user_metadata || {};
  return (m.full_name || m.name || '').split(' ')[0] || '';
};

// ---------- ventanas ----------
const css = document.createElement('style');
css.textContent = `
.cta-sheet{position:fixed;inset:0;z-index:300;background:rgba(6,10,38,.78);display:none;align-items:center;justify-content:center;padding:.8rem}
.cta-sheet.on{display:flex}
.cta-box{background:#fff;color:var(--noche-club);border-radius:6px;padding:1.4rem;width:min(420px,100%);max-height:100%;overflow:auto;display:flex;flex-direction:column;gap:.7rem}
.cta-box h3{font-weight:850;font-stretch:110%;font-size:1.7rem;line-height:1.1;letter-spacing:-.01em}
.cta-box p,.cta-box small{font-size:1rem;color:#36416e;text-wrap:pretty}
.cta-box a{color:inherit}
.cta-box input{width:100%;height:54px;padding:0 1rem;border:2px solid var(--noche-club);border-radius:4px;font-weight:600;font-size:1.1rem}
.cta-err{color:#b3261e;font-weight:600;min-height:1.5em;text-align:center}
.cta-btn{display:flex;align-items:center;justify-content:center;gap:.6rem;width:100%;min-height:50px;padding:.3rem 1rem;border:2px solid var(--noche-club);border-radius:4px;background:var(--noche-club);color:#fff;font-weight:700;cursor:pointer}
.cta-btn:hover{background:var(--azul-claro);border-color:var(--azul-claro)}
.cta-btn.ghost{background:none;color:var(--noche-club)}
.cta-btn.ghost:hover{background:var(--noche-club);border-color:var(--noche-club);color:#fff}
.cta-g,.cta-g:hover{background:#fff;color:#1f1f1f;border-color:#c9ccd6}
.cta-g,.cta-x{width:min(320px,100%);min-height:40px;margin:0 auto;border-radius:99px;font-size:.95rem}
.cta-x{background:#000;border-color:#000}
.cta-x:hover{background:#272c30;border-color:#272c30}
.cta-gbtn{display:flex;justify-content:center;min-height:44px;align-items:center}
.cta-o{display:flex;align-items:center;gap:.7rem;color:#4a5480}
.cta-o::before,.cta-o::after{content:"";flex:1;height:2px;background:#d5dae8}
.cta-me{display:flex;align-items:center;gap:.8rem;background:var(--cielo);border-radius:4px;padding:.7rem .9rem}
.cta-me img{width:44px;height:44px;border-radius:4px;flex:none;object-fit:cover}
.cta-me b{display:block}
.cta-me span{font-size:.95rem;color:#36416e;word-break:break-all}
`;
document.head.appendChild(css);
const sheet = document.createElement('div');
sheet.className = 'cta-sheet'; sheet.setAttribute('role','dialog'); sheet.setAttribute('aria-modal','true');
sheet.innerHTML = '<div class="cta-box"></div>';
const box = sheet.firstChild;
let alCerrar = null;
function cerrar(v){ sheet.classList.remove('on'); const f = alCerrar; alCerrar = null; if(f) f(v); }
sheet.addEventListener('click', e=>{ if(e.target===sheet) cerrar(null); });
const montar = ()=>{ if(!sheet.isConnected) document.body.appendChild(sheet); };
const abrirCon = (html, res)=>{ montar(); if(alCerrar && alCerrar!==res){ const f = alCerrar; alCerrar = null; f(null); } alCerrar = res || null; box.innerHTML = html; sheet.classList.add('on'); };

const G_ICON = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const X_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.250h3.308l-7.227 8.260 8.502 11.240H16.170l-5.214-6.817L4.990 21.750H1.680l7.730-8.835L1.254 2.250H8.080l4.713 6.231zm-1.161 17.520h1.833L7.084 4.126H5.117z"/></svg>';

function abrirEnNavegador(){
  const url = location.href;
  abrirCon('<h3>Abrilo en el navegador</h3>'+
    '<p>No se puede iniciar sesión desde el navegador de Instagram, Facebook, TikTok o X. Abrí esta página en <b>Chrome</b> o <b>Safari</b> y entrá desde ahí.</p>'+
    '<small>Tocá los tres puntitos (⋯) arriba a la derecha y elegí <b>"Abrir en el navegador"</b>, o copiá el link. También podés seguir jugando solo con apodo.</small>'+
    '<button class="cta-btn" data-copy>Copiar el link</button><button class="cta-btn ghost" data-x>Cerrar</button>');
  box.querySelector('[data-copy]').onclick = e=>{
    const b = e.currentTarget;
    const ok = ()=>{ b.textContent = '¡Copiado!'; };
    if(navigator.clipboard) navigator.clipboard.writeText(url).then(ok, ()=>prompt('Copiá el link:', url));
    else prompt('Copiá el link:', url);
  };
  box.querySelector('[data-x]').onclick = ()=>cerrar(null);
}

const ACEPTAS = 'Al entrar aceptás los <a href="terminos.html" target="_blank">términos</a> y la <a href="privacidad.html" target="_blank">política de privacidad</a>.';
// ventana con los botones de Google y de X; conApodo: además ofrece seguir solo con apodo (devuelve 'apodo' si eligió eso)
function pedirEntrar(conApodo, aviso){
  if(inApp){ abrirEnNavegador(); return Promise.resolve(null); }
  return new Promise(res=>{
    abrirCon('<h3>Entrá al ranking</h3>'+
      '<p>Con tu cuenta aparecés con un ✓ en el ranking, y tu racha y tus números te siguen en todos tus dispositivos.</p>'+
      '<div class="cta-gbtn" id="ctaG"><small>Cargando Google…</small></div><button class="cta-btn cta-x" data-tw>'+X_ICON+'Continuar con X</button><div class="cta-err">'+esc(aviso || '')+'</div>'+
      '<small>Con Google elegís un apodo; con X aparecés con tu @. Tu nombre y tu mail no se muestran nunca. '+ACEPTAS+'</small>'+
      (conApodo ? '<div class="cta-o">o</div><button class="cta-btn ghost" data-ap>Seguir solo con apodo</button>' : '')+
      '<button class="cta-btn ghost" data-x>'+(conApodo ? 'Cancelar' : 'Ahora no')+'</button>', res);
    const g = box.querySelector('#ctaG');
    const plan = ()=>{ g.innerHTML = '<button class="cta-btn cta-g">'+G_ICON+'Entrar con Google</button>'; g.firstChild.onclick = ()=>entrarRedireccion('google'); };
    box.querySelector('[data-tw]').onclick = ()=>entrarRedireccion('x');
    cargarGoogle().then(()=>{
      if(!g.isConnected) return;
      g.innerHTML = '';
      google.accounts.id.renderButton(g, {type:'standard', theme:'outline', size:'large', text:'continue_with', shape:'pill', logo_alignment:'center', width: Math.min(320, g.clientWidth || 300), locale:'es-419'});
    }).catch(plan);
    setTimeout(()=>{ if(g.isConnected && !g.querySelector('iframe,button,div[role=button]')) plan(); }, 6000);
    if(conApodo) box.querySelector('[data-ap]').onclick = ()=>cerrar('apodo');
    box.querySelector('[data-x]').onclick = ()=>cerrar(null);
  });
}

// formulario de apodo; guardar(a) lo guarda y devuelve el apodo, o tira error
function formApodo(titulo, texto, sug, guardar){
  return new Promise(res=>{
    abrirCon('<h3>'+titulo+'</h3><p>'+texto+'</p>'+
      '<form><input maxlength="20" placeholder="Tu apodo" autocomplete="nickname" value="'+esc(sug || '')+'"><div class="cta-err"></div><button class="cta-btn" type="submit">Guardar</button></form>'+
      '<button class="cta-btn ghost" data-x>Cancelar</button>', res);
    const f = box.querySelector('form'), inp = f.querySelector('input'), err = f.querySelector('.cta-err'), b = f.querySelector('button');
    f.onsubmit = async e=>{
      e.preventDefault();
      const a = inp.value.trim().replace(/\s+/g,' ');
      if(a.length<2){ err.textContent = 'Tiene que tener al menos 2 letras.'; inp.focus(); return; }
      if(!/^[\p{L}\p{N} ._\-]+$/u.test(a)){ err.textContent = 'Usá solo letras, números y espacios.'; inp.focus(); return; }
      b.disabled = true; err.textContent = '';
      try{ cerrar(await guardar(a)); }
      catch(ex){
        b.disabled = false;
        err.textContent = /fijo/.test(ex.message) ? 'Tu apodo ya está elegido y no se puede cambiar.'
          : /apodo/.test(ex.message) ? 'Ese apodo no se puede usar. Probá con otro.' : 'No se pudo guardar. Revisá la conexión.';
      }
    };
    box.querySelector('[data-x]').onclick = ()=>cerrar(null);
    setTimeout(()=>inp.focus(), 50);
  });
}
function pedirApodo(titulo){
  return formApodo(titulo || 'Elegí tu apodo',
    'Es el nombre que se ve en los rankings. Elegilo bien: una vez guardado no se puede cambiar.',
    apodo || ls.get('apodo') || nombreGoogle(), guardarApodo);
}
function pedirApodoLocal(){
  return formApodo('Jugá con apodo',
    'Es el nombre que se ve en el ranking. Elegilo bien: una vez guardado no se puede cambiar. Sin cuenta, tu lugar queda guardado solo en este navegador. '+ACEPTAS,
    ls.get('apodo') || '', async a=>{ ls.set('apodo', a); emit(); return a; });
}

function abrir(){
  if(!user){ pedirEntrar(false); return; }
  const m = user.user_metadata || {};
  abrirCon('<h3>Tu cuenta</h3>'+
    '<div class="cta-me">'+(m.avatar_url ? '<img src="'+esc(m.avatar_url)+'" alt="" referrerpolicy="no-referrer">' : '')+
      '<div><b>'+(apodo ? esc(apodo)+' ✓' : 'Sin apodo todavía')+'</b><span>'+esc(user.email || '')+'</span></div></div>'+
    (apodo ? '' : '<button class="cta-btn" data-a>Elegir apodo</button>')+
    '<button class="cta-btn ghost" data-s>Cerrar sesión</button><button class="cta-btn ghost" data-x>Listo</button>');
  if(!apodo) box.querySelector('[data-a]').onclick = ()=>pedirApodo();
  box.querySelector('[data-s]').onclick = async ()=>{ await salir(); cerrar(null); };
  box.querySelector('[data-x]').onclick = ()=>cerrar(null);
}

// botón chico para la barra de cada juego: "Entrar" o el apodo
function chip(el){
  if(!el) return;
  const pintar = ()=>{
    const yo = window.ic ? ic('usuario') : '👤';  // las páginas sin iconos.js siguen con el emoji
    el.innerHTML = yo+' '+(user ? esc(apodo || 'Mi cuenta') : 'Entrar');
    el.title = user ? 'Tu cuenta' : 'Entrar';
  };
  el.onclick = abrir;
  pintar(); subs.push(pintar);
}

window.Cuenta = {
  ready, rpc, device, salir, guardarApodo, pedirApodo, pedirApodoLocal, pedirEntrar, abrir, chip, inApp,
  get user(){ return user; }, get apodo(){ return apodo; }, get disponible(){ return !!client; },
  get apodoLocal(){ return ls.get('apodo'); },
  olvidarApodoLocal(){ try{ localStorage.removeItem('lepra.apodo'); }catch(e){} },
  onChange(f){ subs.push(f); }
};
if(fallo) ready.then(()=>{ if(!user) pedirEntrar(false, 'No se completó el ingreso. Probá de nuevo.'); });
})();

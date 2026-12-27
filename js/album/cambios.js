// La ventana de cambios entre personas: se ofrece una repetida por una o varias que falten, y el servidor cruza los pedidos
// que se sirven (publicar_cambio, en supabase/album.sql).
import { $, cuantos, esc, llano } from './base.js';
import { BUSCADAS, PEDIDOS } from './motor.js';

const X = '<button type="button" class="cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3"/></svg></button>';
const VISIBLES = 60; // resultados de la búsqueda que se muestran

// album(): el estado de ahora. pedir(funcion, datos): el servidor. poner(album): guarda el que vuelve. ver(id): cierra y muestra su hoja.
export function montarCambios({ figus, clase, cuerpo, imagen, titulo, detalle, album, pedir, poner, refrescar, sinSesion, ver }) {
  const caja = $('cambios');
  let ofrece = null, cualquiera = true, hecho = null, indice = null;
  const busca = new Set();
  const largo = f => `${titulo(f)}, ${f.k[0] === 'x' ? 'especial' : f.a}`;
  const mini = f => `<span class="mini">${imagen(f)}</span>`;
  const falta = id => figus[id] && !album().tengo[id];
  const parte = s => caja.querySelector(s);

  // ---- Tus pedidos y los cambios hechos ----
  function listas() {
    const E = album();
    parte('#cPedidos').innerHTML = E.pedidos.length ? `<h3>Esperando</h3><ul class="pedidos">${E.pedidos.map(p => {
      const quedan = p.busca.filter(falta), f = figus[p.ofrece];
      const por = p.cualquiera ? 'cualquiera que te falte' : !quedan.length ? '' : quedan.slice(0, 3).map(k => largo(figus[k])).join('; ') + (quedan.length > 3 ? ` y ${quedan.length - 3} más` : '');
      return `<li>${mini(f)}<div><b>${esc(largo(f))}</b><span>${por ? `Por ${esc(por)}` : 'Ya conseguiste las que buscabas. Cancelalo para recuperarla.'}</span></div><button type="button" class="liso" data-cancelar="${p.id}">Cancelar</button></li>`;
    }).join('')}</ul>` : '';
    parte('#cHechos').innerHTML = E.cambios.length ? `<h3>Cambios hechos</h3><ul class="pedidos">${E.cambios.map(c => `<li class="${c.visto ? '' : 'nuevo'}">${mini(figus[c.recibi])}<div><b>${esc(largo(figus[c.recibi]))}</b><span>Le diste ${esc(largo(figus[c.di]))} a ${c.con ? esc(c.con) : 'alguien que ya no tiene cuenta'}, el ${new Date(c.cuando).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })}</span></div><button type="button" class="liso" data-ver="${c.recibi}">Verla</button></li>`).join('')}</ul>` : '';
  }

  // ---- El pedido nuevo ----
  function formulario() {
    const E = album(), rep = Object.keys(E.tengo).filter(k => E.tengo[k] > 1 && figus[k]).sort((a, b) => E.tengo[b] - E.tengo[a] || figus[a].o - figus[b].o);
    if (!rep.includes(ofrece)) ofrece = null;
    const c = parte('#cNuevo');
    if (E.pedidos.length >= PEDIDOS) { c.innerHTML = `<p>Tenés ${PEDIDOS} pedidos esperando, el máximo. Cancelá alguno para publicar otro.</p>`; return; }
    if (!rep.length) { c.innerHTML = `<p>${E.pedidos.length ? 'No te quedan más repetidas para ofrecer.' : 'Todavía no tenés repetidas para ofrecer. Cuando te salga una, la cambiás desde acá.'}</p>`; return; }
    c.innerHTML = `<form><fieldset><legend>La repetida que ofrecés</legend><ul class="elegir">${rep.map(k => `<li><label><input type="radio" name="ofrece" value="${k}"${k === ofrece ? ' checked' : ''}><span class="${clase(figus[k])}">${cuerpo(figus[k])}</span><span class="sobran">${figus[k].a}, ${E.tengo[k] === 2 ? 'te sobra 1' : `te sobran ${E.tengo[k] - 1}`}</span></label></li>`).join('')}</ul></fieldset>
      <fieldset><legend>A cambio de</legend>
        <label class="opcion"><input type="radio" name="modo" value="c"${cualquiera ? ' checked' : ''}><span><b>Cualquiera que me falte</b>Es la forma más rápida de cambiar</span></label>
        <label class="opcion"><input type="radio" name="modo" value="e"${cualquiera ? '' : ' checked'}><span><b>Las que elija</b>Una o varias: te llega una de ellas</span></label>
        <div id="cBuscar"${cualquiera ? ' hidden' : ''}><ul class="elegidas" aria-label="Las que buscás"></ul>
          <label for="cTexto">Buscá entre las que te faltan</label><input id="cTexto" type="search" autocomplete="off" placeholder="Jugador, año o «especial»"><div class="resultados"></div></div>
      </fieldset><button class="entrar">Publicar el cambio</button><p class="nota" role="status"></p></form>`;
    parte('form').onsubmit = publicar;
    parte('#cTexto').oninput = resultados;
    parte('#cTexto').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
    elegidas();
    resultados();
  }
  function elegidas() {
    parte('.elegidas').innerHTML = [...busca].map(k => `<li><button type="button" data-sacar="${k}" aria-label="Sacar ${esc(largo(figus[k]))}">${esc(largo(figus[k]))} ×</button></li>`).join('');
  }
  function encontradas() {
    const palabras = llano(parte('#cTexto').value).split(/\s+/).filter(Boolean);
    if (!palabras.length) return null;
    indice ??= Object.values(figus).map(f => ({ id: f.id, t: llano(`${titulo(f)} ${f.t ?? ''} ${f.r ?? ''} ${f.a}`) }));
    return indice.filter(x => falta(x.id) && palabras.every(p => x.t.includes(p))).map(x => x.id);
  }
  function resultados() {
    const l = encontradas(), c = parte('.resultados');
    if (!l) { c.innerHTML = ''; return; }
    if (!l.length) { c.innerHTML = '<p>No te falta ninguna con esas palabras.</p>'; return; }
    const suman = l.filter(k => !busca.has(k)).length;
    c.innerHTML = `${l.length > 1 && suman && busca.size + suman <= BUSCADAS ? `<button type="button" class="liso" data-todas>Marcar ${suman === l.length ? `las ${l.length}` : `las otras ${suman}`}</button>` : ''}
      <ul>${l.slice(0, VISIBLES).map(k => `<li><label><input type="checkbox" value="${k}"${busca.has(k) ? ' checked' : ''}>${mini(figus[k])}<span><b>${esc(largo(figus[k]))}</b>${esc(detalle(figus[k]))}</span></label></li>`).join('')}</ul>
      ${l.length > VISIBLES ? `<p>Hay ${l.length}. Escribí algo más para achicar la lista.</p>` : ''}`;
  }
  const nota = t => { const n = parte('.nota'); if (n) n.textContent = t; };

  async function publicar(e) {
    e.preventDefault();
    if (!ofrece) return nota('Elegí primero la repetida que ofrecés.');
    if (!cualquiera && !busca.size) return nota('Marcá al menos una de las que buscás, o elegí «Cualquiera que me falte».');
    const b = parte('form .entrar');
    b.disabled = true;
    nota('Buscando con quién cambiarla…');
    try {
      const r = await pedir('publicar_cambio', { p_ofrece: ofrece, p_busca: [...busca], p_cualquiera: cualquiera });
      poner(r.album);
      hecho = { ofrecida: ofrece, cambio: r.cambio };
      ofrece = null;
      busca.clear();
      pintar();
      caja.scrollTop = 0;
      parte('#cHecho h3').focus({ preventScroll: true });
    } catch (x) {
      if (/sin (sesion|apodo)/.test(x.message)) return sinSesion();
      console.warn(x);
      b.disabled = false;
      nota(/no es repetida/.test(x.message) ? 'Esa ya no la tenés repetida.' : /busca invalida/.test(x.message) ? 'Las que buscabas ya las tenés.' : /muchos/.test(x.message) ? `Podés tener hasta ${PEDIDOS} pedidos a la vez.` : 'No se pudo conectar. Fijate si quedó en «Esperando» antes de probar de nuevo.');
      refrescar();
    }
  }
  async function cancelar(b) {
    b.disabled = true;
    try { poner(await pedir('cancelar_cambio', { p_id: +b.dataset.cancelar })); hecho = null; pintar(); }
    catch (x) { if (/sin (sesion|apodo)/.test(x.message)) return sinSesion(); console.warn(x); b.disabled = false; b.textContent = 'Reintentar'; }
  }

  function pintar() {
    const c = hecho?.cambio;
    caja.innerHTML = `<div><header><h2>Cambios</h2>${X}</header>
      <section id="cHecho">${!hecho ? '<p>Ofrecé una repetida y decí por cuáles la cambiás. Cuando alguien ofrece una de esas y busca la tuya, se cambian solas.</p>'
        : c ? `<h3 tabindex="-1">¡Cambio hecho!</h3><div class="hecho"><span class="${clase(figus[c.recibi])}">${cuerpo(figus[c.recibi])}</span><div><p>${esc(c.con)} te dio ${esc(largo(figus[c.recibi]))}. Le diste ${esc(largo(figus[c.di]))}.</p><button type="button" class="entrar" data-ver="${c.recibi}">Pegarla en el álbum</button></div></div>`
        : `<h3 tabindex="-1">Pedido publicado</h3><p>Guardamos ${esc(largo(figus[hecho.ofrecida]))} hasta que aparezca con quién cambiarla. Se hace solo, aunque no estés.</p>`}</section>
      <section id="cPedidos"></section><section id="cNuevo"></section><section id="cHechos"></section></div>`;
    listas();
    formulario();
  }

  caja.addEventListener('click', e => {
    if (e.target === caja || e.target.closest('.cerrar')) return caja.close();
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cancelar) cancelar(b);
    else if (b.dataset.ver) ver(b.dataset.ver);
    else if (b.dataset.sacar) { busca.delete(b.dataset.sacar); elegidas(); resultados(); parte('#cTexto').focus(); }
    else if ('todas' in b.dataset) { for (const k of encontradas()) busca.add(k); elegidas(); resultados(); parte('#cTexto').focus(); }
  });
  caja.addEventListener('change', e => {
    const i = e.target;
    if (i.name === 'ofrece') ofrece = i.value;
    else if (i.name === 'modo') { cualquiera = i.value === 'c'; parte('#cBuscar').hidden = cualquiera; }
    else if (i.type === 'checkbox') {
      if (!i.checked) busca.delete(i.value);
      else if (busca.size >= BUSCADAS) { i.checked = false; return nota(`Podés buscar hasta ${cuantos(BUSCADAS, 'figurita', 'figuritas')} por pedido.`); }
      else busca.add(i.value);
      elegidas();
    } else return;
    nota('');
  });

  return {
    // con: { ofrece } o { busca }, si se llega desde una figurita
    abrir(con = {}) {
      hecho = null;
      if (con.ofrece) ofrece = con.ofrece;
      if (con.busca) { busca.add(con.busca); cualquiera = false; }
      for (const k of busca) if (!falta(k)) busca.delete(k);
      pintar();
      caja.showModal();
      if (album().cambios.some(c => !c.visto)) {
        pedir('ver_cambios').catch(() => {});
        for (const c of album().cambios) c.visto = true;
      }
      parte('.elegir :checked')?.scrollIntoView({ block: 'nearest' });
    },
    alDia: () => { if (caja.open) listas(); },
    cerrar: () => { if (caja.open) caja.close(); },
  };
}

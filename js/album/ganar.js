// Cómo se ganan más sobres. Los da el servidor (tabla premios, en supabase/album.sql); acá se ve cómo va cada motivo.
// Invitar premia a la cuenta nueva que entra con el enlace, nunca el hecho de publicar: X no deja recompensar publicaciones.
import { $, cuantos, esc, guardado } from './base.js';
import { claveDia } from './base.js';
import { JUEGOS } from './motor.js';

const POR = { juegos: 'jugar los seis juegos', racha: 'entrar siete días seguidos', cambio: 'tu primer cambio del día', amigo: 'invitar a alguien que se sumó', bienvenida: 'llegar con una invitación', meta: 'la cantidad de hinchas que invitaste' };
const METAS = [3, 10, 25]; // las mismas que en aceptar_invitacion()
export const avisoDe = premios => `¡Ganaste ${premios.length === 1 ? 'un sobre' : `${premios.length} sobres`}! Por ${[...new Set(premios.map(p => POR[p.motivo]))].join(', por ').replace(/, (por [^,]*)$/, ' y $1')}.`;

// ---- La invitación con la que se llegó ----
// Queda guardada hasta entrar, y también en la dirección, por si Google o X vuelven a otra pestaña
const pedida = new URLSearchParams(location.search).get('de');
if (/^[0-9a-f]{10}$/.test(pedida ?? '')) guardado.poner('invitacion', pedida);
export const invitacion = () => guardado.leer('invitacion');
export function olvidarInvitacion() {
  guardado.poner('invitacion', null);
  const u = new URL(location.href);
  u.searchParams.delete('de');
  history.replaceState(history.state, '', u);
}

export function montarGanar({ album, dentro, entrar, cambiar }) {
  const caja = $('ganar');
  const cabeza = t => `<header><h2>${t}</h2><button type="button" class="cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3"/></svg></button></header>`;
  // Sin cuenta: qué hay para ganar, y el camino para entrar
  function presentar() {
    const motivo = (t, d) => `<li><div><h3>${t}</h3><p>${d}</p></div></li>`;
    caja.innerHTML = `<div>${cabeza('Cómo ganar sobres')}<div class="presenta"><i class="envase"></i><p>Con tu cuenta tenés dos sobres gratis por día, con doce figuritas cada uno. Y podés ganar más:</p></div>
      <ul class="motivos">${motivo('Invitá a otro hincha', 'Cuando alguien crea su cuenta con tu enlace, ganan un sobre cada uno. Y hay uno más al llegar a 3, 10 y 25 invitados.')}${motivo('Jugá los seis juegos del día', 'Un sobre por día.')}${motivo('Entrá siete días seguidos', 'Un sobre cada siete días.')}${motivo('Hacé un cambio', 'Un sobre por el primero de cada día con otro hincha.')}</ul>
      <button type="button" class="entrar" id="ganarEntrar">Empezar a juntar</button></div>`;
    $('ganarEntrar').onclick = () => { caja.close(); entrar(); };
    caja.querySelector('.cerrar').onclick = () => caja.close();
  }
  function pintar() {
    if (!dentro()) return presentar();
    const E = album(), n = Object.keys(E.tengo).length, enlace = new URL(`album.html?de=${E.codigo}`, location.href).href, amigos = E.ganados.amigo ?? 0;
    const texto = `Estoy juntando el álbum de figuritas de la Lepra, con los jugadores de cada año desde 1913.${n ? ` Ya tengo ${cuantos(n, 'figurita', 'figuritas')}.` : ''} Sumate y cambiamos las repetidas:`;
    const meta = METAS.find(m => E.amigos < m);
    const dias = E.racha % 7 || 7;
    const motivo = (titulo, detalle, van, total, accion = '') => `<li${van >= total ? ' class="listo"' : ''}><div><h3>${titulo}</h3><p>${detalle}</p></div>${van >= total ? '<b>Ganado hoy</b>' : accion}${total > 1 ? `<i class="llena" style="--van:${van / total}"></i>` : ''}</li>`;
    caja.innerHTML = `<div>${cabeza('Ganar más sobres')}
      <section class="invitar"><h3>Invitá a otro hincha</h3><p>Cuando alguien crea su cuenta con tu enlace, ganan un sobre cada uno. Podés ganar hasta cinco por día.</p>
        <p class="enlace">${esc(enlace.replace(/^https?:\/\//, ''))}</p>
        <div class="acciones"><a class="entrar" target="_blank" rel="noopener" href="https://x.com/intent/post?${esc(new URLSearchParams({ text: texto, url: enlace }))}">Compartir en X</a><a class="entrar" target="_blank" rel="noopener" href="https://wa.me/?${esc(new URLSearchParams({ text: `${texto} ${enlace}` }))}">WhatsApp</a><button type="button" class="entrar" id="copiarEnlace">Copiar enlace</button></div>
        <div class="metas"><p>${meta ? `Con ${meta} invitados te llevás un sobre más. ${E.amigos ? `Ya ${E.amigos === 1 ? 'entró uno' : `entraron ${E.amigos}`}.` : ''}` : `Ya entraron ${E.amigos} hinchas con tu enlace: ganaste los tres sobres extra.`}</p>
          <ol aria-label="Sobres extra por invitados">${METAS.map((m, i) => { const d = METAS[i - 1] ?? 0; return `<li${E.amigos >= m ? ' class="ya"' : ''}><i class="llena" style="--van:${Math.min(1, Math.max(0, (E.amigos - d) / (m - d)))}"></i><b>${m}</b>${E.amigos >= m ? ' ganado' : ''}</li>`; }).join('')}</ol></div>
        <p class="nota" role="status">${amigos ? `Hoy ganaste ${cuantos(amigos, 'sobre', 'sobres')} por invitar.` : ''}</p></section>
      <ul class="motivos">
        ${motivo('Jugá los seis juegos del día', `Un sobre por día, entrando con tu cuenta. Hoy llevás ${E.juegos} de ${JUEGOS}.`, E.ganados.juegos ? JUEGOS : Math.min(E.juegos, JUEGOS - 1), JUEGOS, '<a href="juegos.html">Ir a los juegos</a>')}
        ${motivo('Entrá siete días seguidos', `Un sobre cada siete días que pasás por el álbum. Vas por el ${dias}.`, dias, 7)}
        ${motivo('Hacé un cambio', 'Un sobre por el primero de cada día con otro hincha.', E.ganados.cambio ? 1 : 0, 1, '<button type="button" class="liso" id="irACambiar">Ofrecer una repetida</button>')}
      </ul>
      <p>Los sobres ganados no vencen y no cuentan para el máximo de seis.</p></div>`;
    caja.querySelector('.cerrar').onclick = () => caja.close();
    if ($('irACambiar')) $('irACambiar').onclick = () => { caja.close(); cambiar(); };
    $('copiarEnlace').onclick = async () => {
      let nota = 'Enlace copiado. Pegalo donde quieras.';
      try { await navigator.clipboard.writeText(enlace); } catch { nota = 'No se pudo copiar. Mantené apretado el enlace para copiarlo.'; }
      caja.querySelector('.nota').textContent = nota;
    };
  }
  caja.addEventListener('click', e => { if (e.target === caja) caja.close(); });
  return { abrir() { guardado.poner('ganar', claveDia()); pintar(); caja.showModal(); }, alDia() { if (caja.open && !caja.contains(document.activeElement?.closest('.acciones, .motivos') ?? null)) pintar(); } };
}

// El álbum usa la cuenta de los juegos, de Google o de X (js/cuenta.js, window.Cuenta): mismo apodo, misma sesión.
import { esc } from './base.js';

const C = () => window.Cuenta;
export const conCuenta = () => !!C()?.user;
export const apodo = () => C()?.apodo;
export async function llamar(funcion, datos = {}) {
  if (!C()?.disponible) throw new Error('sin conexion');
  return C().rpc(funcion, datos);
}

// Si falta entrar o elegir el apodo, lo pide en `caja` y devuelve false. Con todo listo, true. seguir(): qué hacer cuando ya está.
export async function pedirCuenta(caja, { seguir, titulo }) {
  const c = C();
  if (!c) { caja.innerHTML = '<p>No se pudo cargar la cuenta. Recargá la página.</p>'; return false; }
  await c.ready;
  if (c.user && c.apodo) return true;
  if (c.user) {
    caja.innerHTML = `<div class="ingreso"><p><b>Elegí tu apodo para empezar</b></p><p class="chico">Es el que ven los demás en los cambios y en los rankings de los juegos.</p><button type="button" class="entrar">Elegir apodo</button></div>`;
    caja.querySelector('button').onclick = async () => { if (await c.pedirApodo()) seguir(); };
    return false;
  }
  caja.innerHTML = `<div class="ingreso"><p><b>${esc(titulo)}</b></p><button type="button" class="entrar">Entrar con Google o X</button>
    <p class="chico">Es la misma cuenta de los juegos. Los demás sólo ven tu apodo, o tu @ si entrás con X, nunca tu nombre ni tu mail. <a href="privacidad.html">Qué guardamos</a></p></div>`;
  caja.querySelector('button').onclick = () => c.pedirEntrar(false);
  return false;
}

// Al pie del álbum: con quién se entró, y cómo salir
export function pieDeCuenta(caja, seguir) {
  caja.innerHTML = `<p>Entraste como <b>${esc(apodo() ?? '')}</b>. <button type="button" class="liso">Cerrar sesión</button></p>`;
  caja.querySelector('button').onclick = async () => { await C().salir(); seguir(); };
}
// Avisa cuando se entra, se sale o se elige el apodo
export function alCambiar(f) {
  let antes = null;
  C()?.onChange(() => { const ahora = `${C().user?.id ?? ''}|${C().apodo ?? ''}`; if (antes !== null && ahora !== antes) f(); antes = ahora; });
  C()?.ready.then(() => { antes ??= `${C().user?.id ?? ''}|${C().apodo ?? ''}`; });
}

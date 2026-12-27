// Volver atrás. El botón o el gesto del celular cierra primero la ventana abierta, y el enlace de arriba vuelve
// a la página de la que se vino, en el mismo lugar donde se la dejó.

// ---- Las ventanas ----
// Mientras hay un <dialog> abierto hay un paso más en el historial, marcado con {capa}. Al cerrarlo de otra forma, ese paso se saca.
// Las que se abren con la página misma (data-directa) no lo suman: ahí, atrás es irse.
const abierta = () => [...document.querySelectorAll('dialog[open]:not([data-directa])')].at(-1);
const enCapa = () => !!history.state?.capa;
let volviendo = false, cola = [];
if (enCapa()) history.replaceState(null, ''); // se recargó con una ventana abierta

function cuadrar() {
  if (volviendo) return;
  if (abierta()) { if (!enCapa()) history.pushState({ capa: true }, ''); return; }
  if (enCapa()) { volviendo = true; history.back(); return; }
  const l = cola; cola = [];
  for (const f of l) f();
}
new MutationObserver(l => { if (l.some(m => m.target.tagName === 'DIALOG')) abierta() ? cuadrar() : setTimeout(cuadrar); })
  .observe(document.documentElement, { subtree: true, childList: true, attributeFilter: ['open'] });
addEventListener('popstate', () => {
  if (volviendo) { volviendo = false; cuadrar(); } else if (!enCapa()) abierta()?.close();
});
// Para lo que toca el historial justo después de cerrar una ventana: espera a que se saque su paso
export function alQuedar(f) { if (enCapa() || volviendo) { cola.push(f); setTimeout(cuadrar); } else f(); }

// ---- El enlace de arriba ----
// Si la página a la que lleva está más atrás en el historial, se vuelve a esa en vez de sumar otra.
// Con data-previa, a la anterior, sea cual sea.
const pagina = u => new URL(u).pathname.replace(/index\.html$/, '');
for (const a of document.querySelectorAll('a.atras')) a.addEventListener('click', e => {
  const n = window.navigation, i = n?.currentEntry?.index ?? -1;
  if (i < 1 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const aca = pagina(location.href), va = pagina(a.href);
  const antes = n.entries().slice(0, i).findLast(x => x.url && ('previa' in a.dataset ? pagina(x.url) !== aca : pagina(x.url) === va));
  if (!antes) return;
  e.preventDefault();
  const r = n.traverseTo(antes.key);
  r.committed.catch(() => { location.href = a.href; });
  r.finished.catch(() => {});
});

// Lo que usan las partes del álbum: buscar, escapar, guardar en el navegador y el día de Argentina.
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export const guardado = {
  leer(k) { try { return JSON.parse(localStorage.getItem(`lepra.${k}`)); } catch { return null; } },
  poner(k, v) { try { localStorage.setItem(`lepra.${k}`, JSON.stringify(v)); } catch { /* sin lugar o en modo privado */ } },
};
export async function bajar(archivo) {
  const r = await fetch(`datos/${archivo}`);
  if (!r.ok) throw new Error(`${archivo}: ${r.status}`);
  return r.json();
}
export const SILUETA = `<svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#5d6fb8" d="M50 23c12 0 19 9 19 21S61 68 50 68 31 56 31 44s7-21 19-21zM6 125c1-32 13-47 33-50h22c20 3 32 18 33 50z"/></svg>`;
export const suave = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
// El día cambia a las 0 h de Argentina
export const claveDia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const utc = k => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8));

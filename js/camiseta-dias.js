// Qué camiseta sale cada día en «¿De qué año es la camiseta?».
// Lo comparten el juego (camiseta.html) y el álbum (album.html): tienen que dar siempre la misma.

// ---------- azar con semilla (el mismo que el resto de los juegos) ----------
export function hashStr(s){ let h = 1779033703 ^ s.length; for(let i=0;i<s.length;i++){ h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h<<13 | h>>>19; } h = Math.imul(h ^ h>>>16, 2246822507); h = Math.imul(h ^ h>>>13, 3266489909); return (h ^ h>>>16)>>>0; }
export function seeded(s){ let a = hashStr(s); return ()=>{ a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1 | a); t = t + Math.imul(t ^ t>>>7, 61 | t) ^ t; return ((t ^ t>>>14)>>>0) / 4294967296; }; }
export function shuffle(arr, r){ const a = arr.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(r()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; }

// ---------- fechas (hora de Argentina) ----------
export const dayKey = d => new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).format(d || new Date());
export const keyUTC = k => Date.UTC(+k.slice(0,4), +k.slice(5,7)-1, +k.slice(8,10));
export const addDays = (k, n) => new Date(keyUTC(k) + n*864e5).toISOString().slice(0,10);
export const DAY0 = '2026-12-21'; // ¿De qué año es la camiseta? #1
export const dayNum = k => Math.round((keyUTC(k) - keyUTC(DAY0))/864e5) + 1;

// ---------- las camisetas y su orden ----------
// entran las que tienen foto y ficha 3D, y no están marcadas fuera
export const jugables = (DATA, DISENOS) => DATA.camisetas.filter(k=>k.img && !k.fuera && DISENOS[k.id]);
// todas mezcladas una vez, así no se repite ninguna hasta dar la vuelta
export const ordenDias = KITS => shuffle(KITS.map(k=>k.id).sort((a,b)=>a-b), seeded('CAMISETAS-1'));
export const idDelDia = (ORDEN, k) => ORDEN[((dayNum(k)-1) % ORDEN.length + ORDEN.length) % ORDEN.length];

// ---------- el álbum ----------
// cuántas ya se destaparon: las de los días que pasaron, y la de hoy si ya la jugaste.
// Después de la primera vuelta están todas.
export const destapadas = (ORDEN, hoy, jugadaHoy) => {
  const n = dayNum(hoy);
  if(n > ORDEN.length) return ORDEN.length;
  return Math.max(0, Math.min(ORDEN.length, n - 1 + (jugadaHoy ? 1 : 0)));
};
// lo que guarda el juego de cada camiseta jugada: {id: {ok, n, dia}}
export const ALBUM = 'camisetaalbum';

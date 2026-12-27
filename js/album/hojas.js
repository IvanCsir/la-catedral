// Cómo entran las figuritas en una hoja sin dejar huecos: algunas van más grandes. Sin pantalla.
// Tipos: a = foto apaisada (equipos y partidos), v = vertical (jugadores y camisetas), t = trofeo.
// Cada tamaño: [ancho, alto, costo]; se elige la combinación más barata, o sea la que menos deforma.
const TAMANOS = {
  a: [[2, 1, 0], [2, 2, 2.5], [3, 2, 3], [4, 2, 4], [3, 1, 6]],
  v: [[1, 1, 0], [2, 2, 1], [2, 1, 3], [3, 2, 7], [3, 3, 5]],
  t: [[1, 1, 0], [2, 2, 1], [1, 2, 1.2]],
};
const memoria = new Map();

// Devuelve { costo, cajas: [[tipo, x, y, ancho, alto]] } o null si no hay forma de llenarla
export function armar(C, F, cuantas) {
  const clave = `${C},${F},${cuantas.a ?? 0},${cuantas.v ?? 0},${cuantas.t ?? 0}`;
  if (memoria.has(clave)) return memoria.get(clave);
  const vistos = new Map(), total = C * F;
  const seguir = (llenas, a, v, t) => {
    const libres = total - llenas.toString(2).replaceAll('0', '').length;
    if (!libres) return a + v + t ? null : { costo: 0, cajas: [] };
    if (libres < 2 * a + v + t || !(a + v + t)) return null;
    const k = `${llenas},${a},${v},${t}`;
    if (vistos.has(k)) return vistos.get(k);
    let i = 0, mejor = null;
    while (llenas & 1 << i) i++;
    const x = i % C, y = Math.floor(i / C);
    for (const [tipo, quedan] of [['a', a], ['v', v], ['t', t]]) if (quedan)
      for (const [w, h, costo] of TAMANOS[tipo]) {
        if (x + w > C || y + h > F) continue;
        let m = 0;
        for (let f = 0; f < h; f++) for (let c = 0; c < w; c++) m |= 1 << (y + f) * C + x + c;
        if (llenas & m) continue;
        const r = seguir(llenas | m, a - (tipo === 'a'), v - (tipo === 'v'), t - (tipo === 't'));
        if (r && (!mejor || costo + r.costo < mejor.costo)) mejor = { costo: costo + r.costo, cajas: [[tipo, x, y, w, h], ...r.cajas] };
      }
    vistos.set(k, mejor);
    return mejor;
  };
  const r = seguir(0, cuantas.a ?? 0, cuantas.v ?? 0, cuantas.t ?? 0);
  memoria.set(clave, r);
  return r;
}

// Reparte apaisadas y verticales en hojas llenas: 1, 3, 5… si se ven de a dos (paso 2), o las que hagan falta si se ven de a una (paso 1). Las apaisadas van parejas, para que no queden todas juntas
export function repartirHojas(C, F, apaisadas, verticales, paso = 2) {
  const total = 2 * apaisadas + verticales;
  for (let n = 1; n <= 9; n += paso) {
    if (total > n * C * F) continue;
    const as = Array.from({ length: n }, (_, i) => Math.floor(apaisadas / n) + (i < apaisadas % n)), media = total / n, vistos = new Map();
    const desde = (i, quedan) => {
      if (i === n) return quedan ? null : { costo: 0, hojas: [] };
      const k = i * 1000 + quedan;
      if (vistos.has(k)) return vistos.get(k);
      let mejor = null;
      for (let v = 0; v <= Math.min(quedan, C * F - 2 * as[i]); v++) {
        const h = armar(C, F, { a: as[i], v }), resto = h && desde(i + 1, quedan - v);
        if (!resto) continue;
        const costo = h.costo + Math.abs(2 * as[i] + v - media) * .3 + resto.costo;
        if (!mejor || costo < mejor.costo) mejor = { costo, hojas: [h.cajas, ...resto.hojas] };
      }
      vistos.set(k, mejor);
      return mejor;
    };
    const r = desde(0, verticales);
    if (r) return r.hojas;
  }
  return null;
}

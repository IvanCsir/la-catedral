// Los números del álbum. Las reglas (sobres, canje y cambios) las aplica el servidor: ver supabase/album.sql, que usa los mismos.
export const TOPE = 6, EN_SOBRE = 12, CANJE = 3, PEDIDOS = 20, BUSCADAS = 100, JUEGOS = 6;
export const EPOCAS = [[1913, 1919], ...Array.from({ length: 10 }, (_, i) => [1920 + i * 10, 1929 + i * 10]), [2020, 2029]];
export const epocaDe = a => EPOCAS.findIndex(([d, h]) => a >= d && a <= h);

// Lo que devuelve mi_album(). sobres: todos, y extra, cuántos de ésos son ganados. ganados: { motivo: cuántos hoy }. premios: los que falta avisar.
// tengo: { «1938-j123»: cuántas }, sin contar las ofrecidas. nuevas: las que todavía no se pegaron.
export const VACIO = { dia: null, sobres: 0, extra: 0, racha: 0, codigo: '', juegos: 0, ganados: {}, amigos: 0, premios: [], tengo: {}, nuevas: [], pedidos: [], cambios: [] };
export const repetidas = E => Object.values(E.tengo).reduce((s, n) => s + n - 1, 0);

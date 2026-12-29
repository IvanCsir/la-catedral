// El nombre de cada hoja de temporadas.html. La hoja va por el año en que terminó la temporada (es el número del link, temporadas.html#2012),
// pero en las que empezaron el año anterior, como la B Nacional 2011/12, se nombran con los dos años: «2011-12». Son las que tienen partidos
// oficiales del año de antes (en 1982, 1986 y 1990, el Regional o el Interior, que empezaban a fin del año anterior).
// Lo usan js/temporadas.js, js/almanaque.js, js/rivales.js y scripts/tuit.mjs.
const PARTIDAS = new Set([1982, 1986, 1990, 1993, 1994, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2017, 2018, 2019, 2020]);
export const nombreTemporada = a => PARTIDAS.has(+a) ? `${a - 1}-${String(a).slice(2)}` : `${a}`;
// de «2011-12» (o de «2012») al año de la hoja
export const deNombre = s => { const m = String(s).match(/^(\d{4})-(\d{2})$/); return m ? +m[1] + 1 : +s; };

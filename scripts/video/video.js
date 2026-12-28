// El video de promoción, dibujado por segundo: pintar(t) deja el cuadro como va en el segundo t, siempre igual. scripts/video/grabar.js lo
// saca cuadro por cuadro y le pone el sonido. Para mirarlo en vivo: scripts/video/index.html?ver (con &t=20 arranca en el segundo 20).
// Todos los números salen de los datos del sitio, así que si cambian los datos cambia el video.
import { balance, rivales } from '../../js/rivales-datos.js';
import { catalogo } from '../../js/catalogo.js';

const Q = new URLSearchParams(location.search);
const DIRECCION = Q.get('url') || 'lacatedralazul.com.ar';
export const DURA = 89;

const lee = u => fetch(u).then(r => r.json());
const [libros, nuevas, escudos, album, ropa, plantel] = await Promise.all([lee('datos/temporadas-1913-1967.json'), lee('datos/temporadas-1968-2026.json'), lee('escudos/rivales.json'), lee('datos/album.json'), catalogo(), lee('fotos-album/jugadores.json')]);
const R = rivales(libros, nuevas).map(r => ({ ...r, p: r.p.filter(x => x.tipo === 'o') })).filter(r => r.p.length);
const partidos = R.flatMap(r => r.p).sort((a, b) => a.a - b.a || 'gep'.indexOf(a.r) - 'gep'.indexOf(b.r)), B = balance(partidos);
const figuritas = [...album.especiales, ...album.paginas].reduce((n, p) => n + p.figus.length, 0), jugadores = plantel.jugadores.length;

// ---- Cuentas ----
const acota = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mezcla = (a, b, k) => a + (b - a) * k;
const en = (t, a, b) => acota((t - a) / (b - a));
const sale = k => 1 - (1 - k) ** 4, entra = k => k ** 3, ida = k => k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2, rebote = k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
const azar = s => () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
const mil = n => Math.round(n).toLocaleString('es-AR', { useGrouping: 'always' });
const cuadro = document.getElementById('cuadro');
const foto = src => new Promise(ok => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => { console.error('Falta', src); ok(null); }; i.src = src; });
const renglones = (...l) => l.map(x => `<span class="r"><i>${x}</i></span>`).join('');
// los renglones suben uno atrás del otro desde el segundo d, y se van para arriba en h
const sube = (el, t, d, h = 1e9, paso = .09) => el.querySelectorAll('.r>i').forEach((i, k) => { i.style.transform = `translateY(${(1 - sale(en(t, d + k * paso, d + .6 + k * paso))) * 118 - entra(en(t, h, h + .3)) * 118}%)`; });
const aparece = (el, k, dy = 30) => { el.style.opacity = k; el.style.translate = `0 ${(1 - k) * dy}px`; };
const lienzo = (el, z) => { const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; if (z != null) c.style.zIndex = z; el.append(c); return c.getContext('2d'); };

// ---- Las escenas: [desde, hasta, clase, html, armar] y armar devuelve lo que se hace en cada cuadro, con el segundo contado desde que empieza ----
const ESCENAS = [];
const escena = (de, a, clase, html, armar) => ESCENAS.push({ de, a, clase, html, armar });
const TRIBUNA = `<div class="fondo lleno"><img class="lleno dia" src="portada-3d.webp"><img class="lleno noche" src="portada-3d-noche.webp"><div class="t marca">La Catedral</div><img class="lleno dia frente" src="portada-3d.webp"><img class="lleno noche frente" src="portada-3d-noche.webp"></div>`;
const luces = t => t < 0 ? .16 : t < .07 ? .7 : t < .2 ? .25 : t < .27 ? 1.05 : t < .42 ? .4 : 1 + .25 * Math.exp(-(t - .42) * 5);

// 1. La tribuna a oscuras, se prenden las torres, y se hace de día con el nombre atrás de las torres
escena(0, 7.5, 'tribuna', TRIBUNA + `<div class="velo"></div><div class="t uno" style="left:0;right:0;top:330px;text-align:center;font-size:150px">${renglones('Más de cien años', 'de la Lepra.')}</div>`, e => {
  const f = e.querySelector('.fondo'), noche = e.querySelectorAll('.noche'), marca = e.querySelector('.marca'), uno = e.querySelector('.uno'), velo = e.querySelector('.velo');
  return t => {
    f.style.transform = `scale(${1.16 - .13 * ida(en(t, 0, 7.5)) + entra(en(t, 7, 7.5)) * .5})`; f.style.transformOrigin = '50% 60%';
    const dia = ida(en(t, 3.8, 4.8)); for (const n of noche) { n.style.opacity = 1 - dia; n.style.filter = `brightness(${luces(t - 1)})`; }
    velo.style.background = `rgba(8,13,50,${.35 * en(t, 1.5, 2) * (1 - en(t, 3.6, 4.2))})`;
    sube(uno, t, 1.6, 3.6); marca.style.transform = `translateY(${(1 - sale(en(t, 4.3, 5.5))) * 330}px)`; marca.style.opacity = t > 4.2 ? 1 : 0;
  };
});
// 2. La portada en un navegador
escena(7.5, 12, 'nav', `<div class="t" style="left:120px;top:318px;font-size:96px">${renglones('Toda la historia', 'de Independiente', 'Rivadavia,')}</div><div class="t dos" style="left:120px;top:616px;font-size:96px;color:var(--claro)">${renglones('en un solo', 'lugar.')}</div>
<div class="ventana"><div class="tope"><i style="left:22px"></i><i style="left:46px"></i><i style="left:70px"></i><div class="dir">${DIRECCION}</div></div><img src="scripts/video/tomas/portada.jpg"></div>`, e => {
  const [uno, dos] = e.querySelectorAll('.t'), v = e.querySelector('.ventana'), i = v.querySelector('img');
  return t => {
    sube(uno, t, .35); sube(dos, t, .8);
    const k = sale(en(t, .1, 1.2)), s = entra(en(t, 4, 4.5));
    v.style.transform = `perspective(2200px) translate(${(1 - k) * 900 + s * 200}px,${-s * 1300}px) rotateY(${mezcla(-38, -17, k) + 5 * en(t, 1, 4.5)}deg) rotateX(5deg) rotateZ(1deg)`;
    i.style.transform = `translateY(${-ida(en(t, 1.1, 4.4)) * (i.offsetHeight - 900)}px)`;
  };
});
// 3. Los partidos: dos hojas de temporadas.html y, abajo del balance, la tabla de rivales.html
const HOJA = (n, x, y) => `<div class="hoja" style="left:${x}px;top:${y}px"><img src="scripts/video/tomas/${n}.jpg"></div>`;
escena(12, 19, 'anios', `${HOJA('anio-1967', 960, 110)}${HOJA('anio-2025', 960, 110)}${HOJA('rivales', 290, 560)}<div class="num n" style="left:112px;top:250px;font-size:250px">0</div><div class="t uno" style="left:120px;top:490px;font-size:92px">${renglones('partidos oficiales,', 'año por año.')}</div><div class="sub chico" style="left:124px;top:712px;font-size:40px;white-space:normal;width:760px">Resultados, goleadores, formaciones y tablas, de ${partidos[0].a} a ${partidos.at(-1).a}.</div>
${[['ganados', '#f2f3f5', B.g], ['empatados', '#a9b9ec', B.e], ['perdidos', '#7d93d8', B.p]].map(([n, c, v], i) => `<div class="cuenta" data-v="${v}" style="left:${190 + i * 560}px;top:140px;color:${c}"><div class="num" style="position:relative;font-size:164px">0</div><div style="position:relative;font-weight:700;font-size:54px;margin-top:14px">${n}</div></div>`).join('')}<div class="tira" style="left:190px;top:440px;width:1540px;height:26px;overflow:hidden">${[['#f2f3f5', 0, B.g], ['#a9b9ec', B.g, B.e], ['#7d93d8', B.g + B.e, B.p]].map(([c, a, v]) => `<div style="top:0;height:26px;left:${a / B.n * 100}%;width:calc(${v / B.n * 100}% - 4px);background:${c}"></div>`).join('')}</div>`, e => {
  const [h1, h2, h3] = e.querySelectorAll('.hoja'), n = e.querySelector('.n'), uno = e.querySelector('.uno'), sub = e.querySelector('.sub'), cs = [...e.querySelectorAll('.cuenta')], tira = e.querySelector('.tira');
  const corre = (h, k, tope) => { h.firstChild.style.transform = `translateY(${-k * tope}px)`; };
  return t => {
    const s = entra(en(t, 3.5, 3.95)); n.textContent = mil(B.n * sale(en(t, .2, 1.6))); n.style.opacity = en(t, .15, .4) * (1 - s); n.style.translate = `0 ${-s * 200}px`; sube(uno, t, .35, 3.5); aparece(sub, en(t, .8, 1.2) * (1 - en(t, 3.4, 3.7)));
    const a = sale(en(t, .1, .9)), b = sale(en(t, 1.75, 2.45));
    h1.style.transform = `perspective(2200px) translate(${(1 - a) * 1000 - b * 70}px,${-b * 30 - s * 1300}px) rotateY(-16deg) rotateX(4deg) scale(${1 - b * .06})`; h1.style.filter = `brightness(${1 - b * .35})`; corre(h1, ida(en(t, .5, 2)), 620);
    h2.style.transform = `perspective(2200px) translate(${(1 - b) * 1100 + 40}px,${30 - s * 1300}px) rotateY(-16deg) rotateX(4deg)`; corre(h2, ida(en(t, 2.3, 3.6)), 620);
    cs.forEach((c, i) => { aparece(c, en(t, 3.85 + i * .13, 4.25 + i * .13) * (1 - en(t, 6.6, 6.9))); c.firstChild.textContent = mil(c.dataset.v * sale(en(t, 3.85 + i * .13, 5.3 + i * .13))); });
    tira.style.clipPath = `inset(0 ${(1 - ida(en(t, 4.1, 5.3))) * 100}% 0 0)`; tira.style.opacity = 1 - en(t, 6.6, 6.9);
    const c = sale(en(t, 4, 4.9)), f = entra(en(t, 6.5, 7)); h3.style.transform = `perspective(2000px) translateY(${(1 - c) * 700 + f * 700}px) rotateX(16deg)`; corre(h3, ida(en(t, 4.8, 6.9)), 760);
  };
});
// 4. Los rivales, en ronda
escena(19, 23, 'ronda', `<div class="num n" style="left:0;right:0;top:285px;text-align:center;font-size:330px;z-index:2">0</div><div class="t de" style="left:0;right:0;top:560px;text-align:center;font-size:110px;z-index:2">${renglones('rivales')}</div>`, async e => {
  const z = azar(21), I = (await Promise.all(R.filter(r => escudos[r.id]).sort((a, b) => b.p.length - a.p.length).map(r => foto(escudos[r.id])))).filter(Boolean), g = lienzo(e, 1), n = e.querySelector('.n'), de = e.querySelector('.de');
  const O = I.map((i, k) => ({ i, a: k * 2.39996, r: 1 + (k % 3 - 1) * .2 + (z() - .5) * .16, y: (z() - .5) * 130, d: z() }));
  return t => {
    g.clearRect(0, 0, 1920, 1080); n.textContent = mil(R.length * sale(en(t, .2, 1.5))); sube(de, t, .4, 3.6); const s = entra(en(t, 3.45, 4)); n.style.opacity = en(t, .1, .4) * (1 - en(t, 3.6, 3.9)); n.style.scale = mezcla(.8, 1.06, sale(en(t, .1, 2.5)));
    const l = O.map(o => { const a = o.a + t * .5 + (1 - sale(en(t, 0, 1.6))) * -2.4, lejos = mezcla(3.2, 1, sale(en(t, o.d * .5, 1.1 + o.d * .5))) + s * 2.6, q = Math.sin(a); return { o, x: 960 + Math.cos(a) * 760 * o.r * lejos, y: 540 + q * 385 * o.r * lejos + o.y, q, e: 86 + q * 44 }; }).sort((a, b) => a.q - b.q);
    for (const { o, x, y, q, e: m } of l) { const w = o.i.width, h = o.i.height, f = m / Math.max(w, h) * (1 + s); g.globalAlpha = mezcla(.5, 1, (q + 1) / 2); g.drawImage(o.i, x - w * f / 2, y - h * f / 2, w * f, h * f); } g.globalAlpha = 1;
  };
});
// 5. Un día como hoy
const DIAS = [['5', 'de abril', 1925, 'Se inaugura el Stadium del parque', 'Con desfile, velódromo y un partido con Peñarol.', 'historia/desfile-1925.webp', '50% 70%'], ['10', 'de noviembre', 1967, 'Campeones con un gol de Arbolito', '1 a 0 a San Martín, en la revancha de la final.', 'historia/temporadas/1967.webp', '50% 40%'], ['15', 'de abril', 2026, 'Victoria en el Maracaná', '2 a 1 a Fluminense, por la Copa Libertadores.', 'historia/club/maracana-2026.webp', '50% 62%']];
escena(23, 29, 'hoy', `<div class="t uno" style="left:124px;top:140px;font-size:92px">${renglones('Un día como hoy')}</div>` + DIAS.map(d => `<div class="num dia">${d[0]}</div><div class="t mes">${d[1]}</div><div class="ficha"><img class="foto" src="${d[5]}" style="object-position:${d[6]}"><div class="num an">${d[2]}</div><div class="ti">${d[3]}</div><div class="tx">${d[4]}</div></div>`).join(''), e => {
  const uno = e.querySelector('.uno'), d = e.querySelectorAll('.dia'), m = e.querySelectorAll('.mes'), f = e.querySelectorAll('.ficha');
  return t => { sube(uno, t, .2); f.forEach((x, i) => {
    const q = t - i * 1.95, k = sale(en(q, .15, .8)), s = i < 2 ? entra(en(q, 1.75, 2.05)) : 0;
    x.style.transform = `perspective(1800px) translateX(${(1 - k) * 1150}px) rotateY(${(1 - k) * -50 - s * 90}deg) scale(${1 + .03 * en(q, .5, 2)})`; x.style.transformOrigin = '0 50%'; x.style.opacity = q > .1 && s < 1 ? 1 : 0;
    x.firstChild.style.scale = 1.12 - .06 * en(q, 0, 2.2);
    for (const [y, w] of [[d[i], 0], [m[i], .08]]) { const a = sale(en(q, .1 + w, .6 + w)); y.style.opacity = a * (1 - s); y.style.translate = `0 ${(1 - a) * 160 - s * 160}px`; }
  }); };
});
// 6. Las caras de los jugadores y el máximo goleador
escena(29, 32.5, 'caras', `<div class="velo" style="z-index:1;background:radial-gradient(ellipse 760px 440px at 50% 50%,rgba(13,20,64,.98) 55%,rgba(13,20,64,0))"></div><div class="num n" style="left:0;right:0;top:360px;text-align:center;font-size:300px;z-index:2">0</div><div class="t de" style="left:0;right:0;top:616px;text-align:center;font-size:110px;z-index:2">${renglones('jugadores')}</div>`, async e => {
  const z = azar(5), con = Object.values(album.jugadores).filter(j => j[4] >= 190).map(j => [z(), j[2]]).sort((a, b) => a[0] - b[0]).slice(0, 322), I = (await Promise.all(con.map(c => foto(c[1])))).filter(Boolean), g = lienzo(e, 0), n = e.querySelector('.n'), de = e.querySelector('.de');
  const C = 23, L = 108, celdas = I.map((i, k) => ({ i, x: (k % C - (C - 1) / 2) * L + (Math.floor(k / C) % 2 ? L / 2 : 0), y: (Math.floor(k / C) - 6.5) * L * .9, d: z() }));
  return t => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1920, 1080); const s = entra(en(t, 3, 3.5)), f = mezcla(2.1, .98, sale(en(t, 0, 2.2))) + s * 2; g.setTransform(f, 0, 0, f, 960, 540); g.rotate(mezcla(-.12, 0, sale(en(t, 0, 2.4))));
    for (const c of celdas) { const k = rebote(en(t, c.d * .8, c.d * .8 + .5)); if (k <= 0) continue; const r = 49 * k, w = c.i.width, h = c.i.height, q = Math.min(w, h); g.save(); g.beginPath(); g.arc(c.x, c.y, r, 0, 7); g.clip(); g.drawImage(c.i, (w - q) / 2, h > w ? 0 : (h - q) / 2, q, q, c.x - r, c.y - r, r * 2, r * 2); g.restore(); }
    n.textContent = mil(jugadores * sale(en(t, .2, 1.8))); n.style.opacity = en(t, .1, .4) * (1 - en(t, 3.1, 3.4)); sube(de, t, .4, 3.05);
  };
});
escena(32.5, 35.5, 'gol', `<div class="t uno" style="left:130px;top:270px;font-size:170px">${renglones('Arbolito', 'López,')}</div><div class="num n" style="left:128px;top:620px;font-size:164px;color:var(--claro)"></div><div class="de" style="left:136px;top:790px;font-size:46px">El que más goles hizo en la Lepra.</div><div class="carta" style="left:1130px;top:120px;width:620px;height:820px"><img src="album-img/esp/lopez.webp"></div>`, e => {
  const uno = e.querySelector('.uno'), n = e.querySelector('.n'), de = e.querySelector('.de'), c = e.querySelector('.carta');
  return t => { sube(uno, t, .15); n.textContent = `${mil(171 * sale(en(t, .4, 1.6)))} goles`; n.style.opacity = en(t, .35, .6); aparece(de, en(t, .8, 1.2)); const k = sale(en(t, 0, .9)); c.style.transform = `perspective(1800px) translateY(${(1 - k) * 900}px) rotateY(${(1 - k) * 140 + 10 - 16 * en(t, 0, 3)}deg) rotateZ(${3 - 1.5 * en(t, 0, 3)}deg)`; };
});
// 7. La Copa Argentina
escena(35.5, 40, 'copa', `<img class="lleno f" src="historia/club/copa-2025.webp"><div class="velo" style="background:radial-gradient(circle at 50% 45%,rgba(43,63,158,.55),rgba(8,13,50,.96) 70%)"></div><div class="num a" style="right:1180px;top:270px;font-size:480px">20</div><div class="num b" style="left:1180px;top:270px;font-size:480px">25</div><img class="c" src="copa-argentina.png" style="left:776px;top:110px;width:368px;height:669px;filter:drop-shadow(0 30px 50px rgba(0,0,0,.6))"><div class="t de" style="left:0;right:0;top:812px;text-align:center;font-size:104px">${renglones('Campeones de la Copa Argentina')}</div>`, e => {
  const f = e.querySelector('.f'), a = e.querySelector('.a'), b = e.querySelector('.b'), c = e.querySelector('.c'), de = e.querySelector('.de'), g = lienzo(e), z = azar(3), P = Array.from({ length: 190 }, () => ({ x: z() * 1920, v: 240 + z() * 330, d: z() * 1.4, r: z() * 6, w: 9 + z() * 12, c: ['#fff', '#8fa4e6', '#2b3f9e', '#efbb3a'][z() * 4 | 0], o: z() * 9 }));
  return t => {
    f.style.scale = 1.1 + t * .03; f.style.filter = 'blur(5px)'; const k = rebote(en(t, .1, .9)), q = sale(en(t, .45, 1.1)); c.style.transform = `translateY(${(1 - k) * 900}px) scale(${1 + .04 * en(t, 1, 4.5)})`;
    a.style.transform = `translateX(${(1 - q) * 460}px)`; b.style.transform = `translateX(${(q - 1) * 460}px)`; a.style.opacity = b.style.opacity = en(t, .45, .6); sube(de, t, 1);
    g.clearRect(0, 0, 1920, 1080); for (const p of P) { const s = t - .6 - p.d; if (s < 0) continue; g.save(); g.translate(p.x + Math.sin(s * 2.2 + p.o) * 50, -30 + s * p.v); g.rotate(p.r + s * 3); g.scale(1, Math.cos(s * 6 + p.o)); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.w * .3, p.w, p.w * .6); g.restore(); }
  };
});
// 8. Las camisetas
escena(40, 46.5, 'ropa', `<div class="lleno" style="background:linear-gradient(104deg,transparent 38%,#fff 38.1% 47%,transparent 47.1% 50%,#c4d2ee 50.1% 59%,transparent 59.1%)"></div><div class="fila"></div><div class="t uno" style="left:110px;top:842px;font-size:104px;z-index:200">${renglones(`${ropa.length} camisetas`)}</div><div class="de" style="left:116px;top:958px;font-size:44px;font-weight:600;z-index:200">De ${ropa[0].anio} a ${ropa.at(-1).anio}, en 3D.</div><div class="num anio" style="z-index:200">1913</div>`, e => {
  const fila = e.querySelector('.fila'), anio = e.querySelector('.anio'), uno = e.querySelector('.uno'), de = e.querySelector('.de'), M = 17, final = ropa.findLastIndex(k => k.grupo === 'titular'), de0 = ropa.slice(0, final + 1).filter(k => !['arquero', 'practica'].includes(k.grupo)), S = Array.from({ length: M }, (_, i) => de0[Math.round(i / (M - 1) * (de0.length - 1))]).filter((k, i, l) => l.indexOf(k) === i);
  fila.innerHTML = S.map(k => `<img src="${k.foto}">`).join('');
  return t => {
    const p = ida(en(t, .5, 5.2)) * (S.length - 1); let cerca = 0;
    [...fila.children].forEach((i, k) => { const d = k - p, a = Math.abs(d); if (a < Math.abs(cerca - p)) cerca = k; i.style.visibility = a > 3.2 ? 'hidden' : 'inherit'; i.style.zIndex = 100 - Math.round(a * 10); const s = mezcla(1, .5, acota(a)) - acota(a - 1, 0, 2) * .08; i.style.transform = `perspective(2000px) translateX(${Math.sign(d) * (acota(a) * 620 + Math.max(0, a - 1) * 400)}px) translateY(${(1 - sale(en(t, .1, .8))) * 900}px) rotateY(${acota(d, -1, 1) * -28}deg) scale(${s})`; });
    anio.textContent = S[cerca].anio; anio.style.opacity = en(t, .1, .5); sube(uno, t, .5); aparece(de, en(t, .9, 1.3));
    e.style.transform = `scale(${1 + entra(en(t, 6.1, 6.5)) * 1.6})`;
  };
});
// 8 bis. El recorrido de historia.html, grabado con scripts/video/recorrido.js
const RECORRIDO = [['obra', 2.5], ['pista', 1.5], ['luces', 1], ['gol', 1.5], ['river', 1], ['final', 1], ['maracana', 1.5]];
escena(46.5, 56.5, 'recorrido', `<img class="lleno v"><div class="velo" style="background:linear-gradient(transparent 66%,rgba(8,13,50,.88))"></div><div class="t uno" style="left:110px;top:850px;font-size:108px">${renglones('Recorré la historia')}</div><div class="de" style="left:116px;top:974px;font-size:42px;font-weight:600">De 1907 a hoy, época por época.</div>`, e => {
  const v = e.querySelector('.v'), uno = e.querySelector('.uno'), de = e.querySelector('.de'); let puesto = '';
  return async t => {
    let i = 0, q = Math.max(0, t); while (i < RECORRIDO.length - 1 && q >= RECORRIDO[i][1] - 1e-6) q -= RECORRIDO[i++][1];
    const [n, s] = RECORRIDO[i], u = `scripts/video/tomas/recorrido/${n}-${String(Math.min(Math.round(s * 30) - 1, Math.floor(q * 30 + 1e-6))).padStart(3, '0')}.jpg`;
    if (u !== puesto) { puesto = u; v.src = u; await v.decode().catch(() => {}); }
    v.style.transform = `scale(${1 + .03 * q / s + (i ? .09 * (1 - sale(en(q, 0, .35))) : 0)})`; v.style.transformOrigin = i === 6 ? '85% 10%' : i > 3 ? '20% 10%' : '50% 60%'; sube(uno, t, .5); aparece(de, en(t, 1, 1.5));
  };
});

// 9. El estadio: 1925, hoy y el vuelo
escena(56.5, 60, 'ayer', `<img class="lleno a" src="historia/aerea-1925.webp" style="object-position:50% 100%"><img class="lleno b" src="vistas/estadio-hoy.webp" style="object-position:50% 100%"><div class="linea" style="top:0;bottom:0;width:8px;margin-left:-4px;background:#fff"></div><div class="rotulo r1" style="left:0;bottom:90px">1925</div><div class="rotulo r2" style="right:0;bottom:90px;background:#f2f3f5;color:#0d1440">Hoy</div>`, e => {
  const a = e.querySelector('.a'), b = e.querySelector('.b'), l = e.querySelector('.linea'), r1 = e.querySelector('.r1'), r2 = e.querySelector('.r2');
  return t => { const x = 100 - ida(en(t, 1, 3)) * 100; b.style.clipPath = `inset(0 0 0 ${x}%)`; l.style.left = `${x}%`; l.style.opacity = x < 100 && x > 0 ? 1 : 0; a.style.scale = b.style.scale = 1.03 + .05 * en(t, 0, 3.7); r1.style.transform = `translateX(${(sale(en(t, .2, .7)) - 1) * 110 - entra(en(t, 2.6, 3)) * 110}%)`; r2.style.transform = `translateX(${(1 - sale(en(t, 1.5, 2))) * 110}%)`; };
});
const VUELO = 165;
escena(60, 65.5, 'vuelo', `<img class="lleno v"><div class="velo" style="background:linear-gradient(transparent 55%,rgba(8,13,50,.75))"></div><div class="t uno" style="left:110px;top:760px;font-size:176px">${renglones('El Gargantini, en 3D')}</div><div class="de" style="left:120px;top:944px;font-size:48px;font-weight:600">Entrá y recorrelo de día o de noche.</div>`, e => {
  const v = e.querySelector('.v'), uno = e.querySelector('.uno'), de = e.querySelector('.de'); let puesto = -1;
  return async t => { const n = Math.min(VUELO - 1, Math.floor(ida(en(t, -1.2, 6.2)) * VUELO * 1.0)); if (n !== puesto) { puesto = n; v.src = `scripts/video/tomas/vuelo/${String(n).padStart(4, '0')}.jpg`; await v.decode().catch(() => {}); } sube(uno, t, .9); aparece(de, en(t, 1.5, 2)); };
});
// 10. Los juegos
const JUEGOS = [
  ['¿Quién es?', 'Un jugador misterioso y seis intentos.', '#17226b', '<img class="lleno" src="entradas/quien.jpg"><img class="lleno tapa" src="entradas/quien-tapado.jpg">', (p, t) => { p.querySelector('.tapa').style.clipPath = `inset(0 0 ${ida(en(t, .5, 1)) * 100}% 0)`; }],
  ['Copa del Día', 'Armá tu once histórico y jugá la Copa.', '#2b3f9e', '<img class="lleno" src="entradas/copa.jpg"><img class="x" src="copa-argentina.png" style="left:176px;top:100px;width:328px;height:596px">', (p, t) => { p.querySelector('.x').style.transform = `translateY(${(1 - rebote(en(t, .2, .8))) * 800}px)`; }],
  ['La grilla leprosa', 'Nueve casilleros, un jugador para cada cruce.', '#0d1440', '', (p, t) => { [...p.children].forEach((c, i) => { const k = rebote(en(t, .2 + i * .075, .5 + i * .075)); c.firstChild.style.transform = `scale(${k})`; }); }],
  ['¿De qué año es?', 'Cuatro jugadores, una sola temporada.', '#17226b', '<img class="lleno" src="entradas/anio.jpg"><div class="num c" style="left:0;right:0;bottom:50px;text-align:center;font-size:230px;color:#fff;text-shadow:0 8px 40px #0d1440"></div>', (p, t) => { p.querySelector('.c').textContent = t < .85 ? 1913 + Math.floor(t * 30) * 37 % 113 : '19??'; }],
  ['¿De quién es el escudo?', 'Aparece pixelado y se va aclarando.', '#2b3f9e', '<canvas width="440" height="600" style="left:120px;top:100px"></canvas>', (p, t, I) => { const g = p.querySelector('canvas').getContext('2d'), n = [12, 12, 18, 30, 56, 440][acota(Math.floor(t / 1.05 * 6), 0, 5)], h = Math.round(n * 600 / 440); g.clearRect(0, 0, 440, 600); g.imageSmoothingEnabled = n === 440; const c = document.createElement('canvas'); c.width = n; c.height = h; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(I, 0, 0, n, h); g.drawImage(c, 0, 0, 440, 600); }],
  ['¿De qué año es la camiseta?', 'Girala en 3D y adiviná la temporada.', '#0d1440', '<img class="x" src="camisetas/3d/19501.webp" style="left:0;top:28px;width:680px;height:744px;object-fit:contain">', (p, t) => { p.querySelector('.x').style.transform = `perspective(1400px) rotateY(${mezcla(-75, 22, sale(en(t, 0, 1.3)))}deg)`; }],
];
const PASO = 1.5;
escena(65.5, 76, 'juegos', JUEGOS.map(([n, d, c, h], i) => { const [a, b] = n.length > 22 ? [n.slice(0, n.lastIndexOf(' ', 16)), n.slice(n.lastIndexOf(' ', 16) + 1)] : [n]; return `<div class="juego" style="background:${c};z-index:${i + 1}"><div class="n">${i + 1} de 6</div><div class="t" style="top:${b ? 370 : 430}px;font-size:${b ? 116 : 112}px">${b ? renglones(a, b) : renglones(n)}</div><div class="de" style="top:${b ? 650 : 590}px">${d}</div><div class="papel">${h}</div></div>`; }).join('') + `<div class="velo todos" style="z-index:9;background:var(--blanco);color:var(--noche)"><div class="t" style="left:0;right:0;top:390px;text-align:center;font-size:190px">${renglones('Seis juegos', 'por día.')}</div></div>`, async e => {
  const J = [...e.querySelectorAll('.juego')], todos = e.querySelector('.todos'), esc = await foto('escudo.png'), grilla = J[2].querySelector('.papel'), z = azar(11);
  const G = Object.values(album.jugadores).filter(j => j[3].startsWith('csir') && j[4] >= 380).map(j => [z(), j[2]]).sort((a, b) => a[0] - b[0]).slice(0, 9); grilla.innerHTML = G.map(([, s], i) => `<div style="left:${14 + i % 3 * 220}px;top:${14 + Math.floor(i / 3) * 260}px;width:212px;height:252px;background:#b9c9e4;border-radius:6px;overflow:hidden"><img src="${s}" style="width:100%;height:100%;object-fit:cover;object-position:50% 0"></div>`).join('');
  return t => {
    J.forEach((j, i) => { const q = t - i * PASO; j.style.visibility = q >= 0 && q < PASO + .5 ? 'inherit' : 'hidden'; if (q < 0) return; const k = i ? sale(en(q, 0, .4)) : 1; j.style.clipPath = `polygon(${(1 - k) * 125}% 0,100% 0,100% 100%,${(1 - k) * 125 - (1 - k) * 25}% 100%)`; sube(j.querySelector('.t'), q, .08); aparece(j.querySelector('.de'), en(q, .3, .55)); const p = j.querySelector('.papel'); p.style.transform = `translateY(${(1 - sale(en(q, 0, .6))) * 500}px) rotate(${mezcla(8, 2.5, sale(en(q, 0, .7)))}deg)`; JUEGOS[i][4](p, q, esc); });
    const q = t - 6 * PASO, k = sale(en(q, 0, .45)); todos.style.visibility = q >= 0 ? 'inherit' : 'hidden'; todos.style.clipPath = `polygon(${(1 - k) * 125}% 0,100% 0,100% 100%,${(1 - k) * 100}% 100%)`; sube(todos, q, .1, 1.25);
  };
});
// 11. El álbum: se rompe el sobre y salen las figuritas
const ESPECIALES = ['xarce', 'xlopez', 'xcarlovich', 'xmemoli', 'xaguero', 'xcopa', 'xmaracana', 'xtricolor', 'xtrofeo', 'xdelbosco'];
const todas = album.especiales.flatMap(p => p.figus), elegidas = [...ESPECIALES.map(k => todas.find(f => f.k === k)).filter(Boolean), ...todas.filter(f => !ESPECIALES.includes(f.k))].slice(0, 10);
escena(76, 82.5, 'album', `<div class="lleno rayos" style="background:repeating-conic-gradient(from 4deg at 50% 44%,rgba(159,182,234,.13) 0 9deg,transparent 9deg 18deg),radial-gradient(circle at 50% 44%,#2b3f9e,#17226b 34%,#0d1440 78%)"></div>${elegidas.map(f => `<div class="carta figu" style="left:825px;top:290px;width:270px;height:372px;border-width:9px"><img src="${f.foto}" style="height:300px"><p style="font-size:${f.t.length > 18 ? 20 : 26}px;line-height:54px;height:54px">${f.t}</p></div>`).join('')}<img class="sobre" src="album-img/sobre-1.webp" style="left:750px;top:120px;width:420px;height:677px"><div class="velo flash" style="background:#fff"></div><div class="t uno" style="left:0;right:0;top:826px;text-align:center;font-size:116px">${renglones('El álbum de la Lepra')}</div><div class="de" style="left:0;right:0;top:958px;text-align:center;font-size:48px;font-weight:600"></div>`, e => {
  const s = e.querySelector('.sobre'), F = [...e.querySelectorAll('.figu')], flash = e.querySelector('.flash'), uno = e.querySelector('.uno'), de = e.querySelector('.de'), rayos = e.querySelector('.rayos');
  return t => {
    rayos.style.transform = `scale(1.5) rotate(${t * 5}deg)`; rayos.style.transformOrigin = '50% 44%';
    const k = rebote(en(t, 0, .6)), tiembla = en(t, .7, 1.45) * (t < 1.5 ? 1 : 0), roto = en(t, 1.5, 1.8);
    s.style.transform = `translateY(${(1 - k) * 1000}px) rotate(${Math.sin(t * 46) * 5 * tiembla - 3}deg) scale(${1 + tiembla * .08 + roto * .7})`; s.style.opacity = 1 - roto; flash.style.opacity = t < 1.5 ? 0 : (1 - en(t, 1.5, 2)) * .85;
    F.forEach((f, i) => { const q = sale(en(t, 1.5 + i * .05, 2.4 + i * .05)), c = i % 5 - 2, r = Math.floor(i / 5); f.style.opacity = t > 1.5 ? 1 : 0; f.style.transform = `perspective(1500px) translate(${q * c * 330}px,${q * (r ? 128 : -252) + Math.sin(t * 1.6 + i) * 7 * q}px) rotateY(${(1 - q) * 300}deg) rotate(${q * (c * 2.2 + (i % 2 ? 2 : -2))}deg) scale(${mezcla(.4, .9, q)})`; });
    sube(uno, t, 2.1); de.textContent = `${mil(figuritas * sale(en(t, 2.4, 3.8)))} figuritas para juntar y cambiar.`; aparece(de, en(t, 2.4, 2.8));
  };
});
// 12. El cierre
escena(82.5, DURA, 'tribuna', TRIBUNA.replace('<div class="t marca">La Catedral</div>', '') + `<div class="velo" style="background:rgba(8,13,50,.42)"></div><img class="esc-" src="escudo.png" style="left:880px;top:110px;width:160px;height:218px;object-fit:contain"><div class="t uno" style="left:0;right:0;top:372px;text-align:center;font-size:230px;font-stretch:125%">${renglones('La Catedral')}</div><div class="url" style="top:640px;font-size:70px"><span style="background:#f2f3f5;color:#0d1440;padding:12px 40px 16px;border-radius:8px">${DIRECCION}</span></div><div class="url pie" style="top:984px;font-size:32px;font-weight:500;color:var(--gris)">Página de hinchas, no oficial.</div>`, e => {
  const f = e.querySelector('.fondo'), noche = e.querySelectorAll('.noche'), dia = e.querySelectorAll('.dia'), esc = e.querySelector('.esc-'), uno = e.querySelector('.uno'), [url, pie] = e.querySelectorAll('.url'), g = lienzo(e);
  return t => {
    f.style.transform = `scale(${1.04 + .06 * en(t, 0, 6.5)})`; f.style.transformOrigin = '50% 60%'; for (const n of noche) n.style.filter = `brightness(${luces(t - .3)})`; for (const n of dia) n.style.opacity = 0;
    const k = rebote(en(t, .6, 1.2)); esc.style.scale = k; esc.style.opacity = en(t, .6, .7); sube(uno, t, .9); aparece(url, en(t, 1.5, 2)); aparece(pie, en(t, 2.2, 2.7), 0);
    g.fillStyle = `rgba(0,0,0,${en(t, 6, 6.5)})`; g.clearRect(0, 0, 1920, 1080); g.fillRect(0, 0, 1920, 1080);
  };
});

// ---- Los cortes: tres franjas en diagonal, con los colores del club ----
export const CORTES = [12, 23, 32.5, 35.5, 40, 56.5, 60, 65.5, 76, 82.5];
const franjas = ['#17226b', '#f2f3f5', '#2b3f9e'].map((c, i) => { const d = document.createElement('div'); d.className = 'banda'; d.style.cssText = `position:absolute;left:0;width:2700px;background:${c};z-index:${500 + i};visibility:hidden`; return d; });
const cortar = t => { const c = CORTES.find(c => Math.abs(t - c) < .5); franjas.forEach((f, i) => { if (c == null) { f.style.visibility = 'hidden'; return; } const k = (t - c + .5 - i * .06) / .88; f.style.visibility = 'visible'; f.style.transform = `translateX(${mezcla(2500, -3300, ida(acota(k)))}px) skewX(-14deg)`; }); };

for (const e of ESCENAS) { e.el = document.createElement('div'); e.el.className = `esc ${e.clase}`; e.el.innerHTML = e.html; cuadro.append(e.el); }
cuadro.append(...franjas);
await Promise.all([400, 500, 600, 700, 800, 900].map(w => document.fonts.load(`${w} 40px Saira`, 'aáñ¿?19')));
for (const e of ESCENAS) e.f = await e.armar(e.el);
await Promise.all([...document.images].filter(i => i.getAttribute('src')).map(i => i.decode().catch(() => console.error('Falta', i.src))));

export async function pintar(t) {
  for (const e of ESCENAS) { const va = t >= e.de && t < e.a; e.el.style.visibility = va ? 'visible' : 'hidden'; if (va) await e.f(t - e.de); }
  cortar(t);
}
Object.assign(window, { pintar, DURA, CORTES, listo: true });
if (Q.has('ver')) { const z = Math.min(innerWidth / 1920, innerHeight / 1080); cuadro.style.cssText = `transform:scale(${z});transform-origin:0 0`; const t0 = performance.now() - (+Q.get('t') || 0) * 1000; const paso = async n => { await pintar((n - t0) / 1000 % DURA); requestAnimationFrame(paso); }; requestAnimationFrame(paso); }

// Fichas de diseño de cada camiseta para el visor 3D (js/camiseta3d.js), por id de Football Kit Archive.
// Armadas mirando las fotos de camisetas/<id>.webp: colores, dibujo, cuello, puños, escudo, marca y sponsors.
//
// base: color de la tela · mangas: color de las mangas (si cambia) · capas: dibujos encima (ver capa() en camiseta3d.js)
// cuello: {tipo: redondo | v | polo | cruzado, c, ribete, interior, w, abierto, molde: fuerza el escote (camisa, boton...), cordon: color} · punos / ribetePuno / anchoPuno
// escudo: {v: estrella | actual | blanco | color | monograma | no, c, x, y, h, fondo, aro}
// marca: {n: adidas | kappa | puma | topper | mitre | lyon | onefit | ilossso | reusch | dimen | culmen | dana | megal, c, ...}
// sponsor / sponsors: {n: macro | uno | sportsbet | ..., c, fondo, x, y, ancho, manga, hombro, lado} (o {txt} para un texto)
// numero: {n, c} o false (la espalda) · larga: true si en la foto la camiseta es de manga larga
// capa {t:'tira', c, w, q, desde, hasta}: una tira a lo largo de la manga, a q de la línea de arriba (+ adelante, - atrás)
// capa {t:'raglan', c, w}: la costura de la manga ranglan · {t:'borde', c, w, d}: una línea por el hombro y la manga, a d del filo
const COSTURAS = [[[0.405,0.92],[0.405,-0.05]], [[-0.405,0.92],[-0.405,-0.05]]]; // costuras de los costados
const PANEL_BAJO = s => [[s*0.45,0.42],[s*0.4,0.4],[s*0.3,0.26],[s*0.2,0.1],[s*0.13,-0.1],[s*0.45,-0.1]]; // paneles curvos de abajo
const BOLSILLO = [[0.1,0.99],[0.3,0.99],[0.3,0.84],[0.2,0.81],[0.1,0.84]]; // el bolsillo de las camisas
const INTER = 'Inter, sans-serif';
const D = {
  // ---- 2026 · OneFit · Sports.bet.ar (la estrella de la Copa Argentina 2025 en el escudo)
  537624: {base:'#1b2346', capas:[{t:'finas', c:'#222c55', paso:0.045, w:0.02}], cuello:{tipo:'v', c:'#fff', w:0.022}, punos:'#1b2346', ribetePuno:'#fff',
    escudo:{v:'estrella'}, marca:{n:'onefit', c:'#fff'}, sponsor:{n:'sportsbet', c:'#fff', ancho:0.36, y:0.8},
    sponsors:[{n:'uno', manga:true, ancho:0.21, c:'#fff'}, {txt:'SUPERCOPA', c:'#fff', x:0.0, y:1.03, ancho:0.07, alto:0.016, fuente:INTER, chico:true}]},
  479084: {base:'#f3a7c5', cuello:{tipo:'polo', c:'#1b2a5c', ribete:'#fff'}, punos:'#1b2a5c', ribetePuno:'#fff',
    escudo:{v:'estrella'}, marca:{n:'onefit', c:'#1b2a5c'}, sponsor:{n:'sportsbet', c:'#1b2a5c', ancho:0.36, y:0.8}, sponsors:[{n:'uno', manga:true, ancho:0.21, c:'#1b2a5c'}], numero:{c:'#1b2a5c'}},
  449387: {base:'#f57a2c', cuello:{tipo:'v', c:'#1b2a5c', ribete:'#fff'}, punos:'#1b2a5c', ribetePuno:'#fff', escudo:{v:'estrella'}, marca:{n:'onefit', c:'#fff'}},
  447717: {base:'#f6f6f4', cuello:{tipo:'v', c:'#1b2a5c', ribete:'#fff', w:0.045}, punos:'#1b2a5c', anchoPuno:0.06,
    escudo:{v:'estrella'}, marca:{n:'onefit', c:'#1b2a5c'}, sponsor:{n:'sportsbet', c:'#1b2a5c', ancho:0.36, y:0.8}, sponsors:[{n:'uno', manga:true, ancho:0.21, c:'#1b2a5c'}], numero:{c:'#1b2a5c'}},
  447581: {base:'#1d2c6e', capas:[{t:'finas', c:'#24357c', paso:0.05, w:0.018, ang:-30}], cuello:{tipo:'v', c:'#fff', w:0.025}, punos:'#fff', anchoPuno:0.02,
    escudo:{v:'estrella'}, marca:{n:'onefit', c:'#fff'}, sponsor:{n:'sportsbet', c:'#fff', ancho:0.36, y:0.8}, sponsors:[{n:'uno', manga:true, ancho:0.21, c:'#fff'}]},
  // ---- 2025 · Lyon (cabeza de león) · Macro
  428412: {base:'#1f2a4f', capas:[{t:'rombos', c:'#2c3a68', tam:0.07, alfa:0.35}], cuello:{tipo:'redondo', c:'#1f2a4f', ribete:'#33416e'},
    escudo:{v:'actual'}, marca:{n:'lyon', c:'#fff', cabeza:true}, sponsor:{n:'macro', c:'#fff', ancho:0.4},
    sponsors:[{n:'uno', manga:true, ancho:0.21, c:'#fff'}, {txt:'CA', c:'#fff', x:0.0, y:1.04, ancho:0.04, alto:0.022, fuente:INTER, chico:true}]},
  362794: {base:'#f2a5ba', capas:[{t:'costados', c:'#1b2a5c', w:0.02}], cuello:{tipo:'v', c:'#1b2a5c'}, punos:'#1b2a5c', anchoPuno:0.06,
    escudo:{v:'actual'}, marca:{n:'lyon', c:'#1b2a5c', cabeza:true}, sponsor:{n:'macro', c:'#1b2a5c', ancho:0.4}, sponsors:[{n:'uno', manga:true, ancho:0.21, c:'#1b2a5c'}], numero:{c:'#1b2a5c'}},
  362793: {base:'#f6f6f4', capas:[{t:'costados', c:'#1b2a5c', w:0.025}, {t:'costados', c:'#1b2a5c', w:0.07, y1:0.2, punta:true}], cuello:{tipo:'v', c:'#1b2a5c', w:0.05},
    escudo:{v:'actual'}, marca:{n:'lyon', c:'#1b2a5c', cabeza:true}, sponsor:{n:'macro', c:'#1b2a5c', ancho:0.4}, sponsors:[{n:'uno', manga:true, ancho:0.21, c:'#1b2a5c'}], numero:{c:'#1b2a5c'}},
  362792: {base:'#36446d', capas:[{t:'rombos', c:'#3f4e7a', tam:0.07, alfa:0.5}], cuello:{tipo:'v', c:'#2c385e', interior:'#eeeeee', w:0.02},
    escudo:{v:'actual'}, marca:{n:'lyon', c:'#fff', cabeza:true}, sponsor:{n:'macro', c:'#fff', ancho:0.4}, sponsors:[{n:'uno', manga:true, ancho:0.21, c:'#fff'}]},
  341454: {base:'#1a2349', capas:[{t:'degradado', c:'#2f6fd6', desde:'abajo', hasta:0.8}, {t:'marcaAgua', c:'#3b7fe0', x:-0.08, y:0.3, r:0.55, alfa:0.55, soloFrente:true}], cuello:{tipo:'redondo', c:'#1a2349'},
    escudo:{v:'actual'}, marca:{n:'lyon', c:'#fff', cabeza:true}, sponsor:{n:'macro', c:'#fff', ancho:0.4}, sponsors:[{n:'uno', manga:true, ancho:0.21, c:'#4a8ff0'}]},
  // ---- 2024 · Lyon (cabeza de león) · Macro
  329133: {base:'#203c8c', cuello:{tipo:'redondo', c:'#203c8c', ribete:'#18306f'},
    capas:[{t:'poligono', c:'#f4f4f4', p:[[-0.414,1.3],[-1,1.3],[-1,0.6],[-0.414,0.6]], zona:'mangas'}, {t:'puntos', c:'#203c8c', r:0.007, paso:0.035, zona:'mangas', alfa:0.9}],
    escudo:{v:'blanco', c:'#fff', x:0, y:0.95}, marca:{n:'lyon', c:'#fff', cabeza:true, x:0, y:1.12}, numero:false},
  298254: {base:'#f38db2', capas:[{t:'costados', c:'#1b2a5c', w:0.03}], cuello:{tipo:'v', c:'#1b2a5c'}, punos:'#1b2a5c', escudo:{v:'actual'}, marca:{n:'lyon', c:'#7a2a7a', cabeza:true},
    sponsor:{n:'macro', c:'#1b2a5c', ancho:0.4}, sponsors:[{n:'octubre', c:'#7a2a5a', x:0, y:1.02, ancho:0.08, chico:true}], numero:{c:'#1b2a5c'}},
  234327: {base:'#c6e82a', capas:[{t:'finas', c:'#dcf460', paso:0.05, w:0.018, ang:60}], cuello:{tipo:'redondo', c:'#c6e82a', ribete:'#a8c81c'}, escudo:{v:'actual'}, marca:{n:'lyon', c:'#1b2a5c', cabeza:true},
    sponsor:{n:'macro', c:'#1b2a5c', ancho:0.4}, sponsors:[{n:'uno', manga:true, ancho:0.21, c:'#1b2a5c'}], numero:{c:'#1b2a5c'}},
  232644: {base:'#f4f6f8', capas:[{t:'degradado', c:'#7fb2dc', desde:'abajo', hasta:0.75}, {t:'marcaAgua', c:'#5b93c8', x:-0.06, y:0.3, r:0.45, alfa:0.45, soloFrente:true},
      {t:'costados', c:'#1b2a5c', w:0.02}, {t:'hombros', c:'#1b2a5c', y:1.18, zona:'mangas'}],
    cuello:{tipo:'v', c:'#1b2a5c'}, punos:'#1b2a5c', escudo:{v:'actual'}, marca:{n:'lyon', c:'#1b2a5c', cabeza:true},
    sponsor:{n:'macro', c:'#1b2a5c', ancho:0.34, y:0.8}, sponsors:[{n:'uno', manga:true, ancho:0.21, c:'#4a8ff0'}], numero:{c:'#1b2a5c'}},
  227590: {base:'#181f3c', capas:[{t:'degradado', c:'#2a5fd0', desde:'abajo', hasta:0.85}, {t:'marcaAgua', c:'#3a78f0', x:-0.08, y:0.3, r:0.55, alfa:0.6, soloFrente:true}],
    cuello:{tipo:'redondo', c:'#181f3c', ribete:'#2c3a6a'}, escudo:{v:'actual'}, marca:{n:'lyon', c:'#fff', cabeza:true}, sponsor:{n:'macro', c:'#fff', ancho:0.42},
    sponsors:[{n:'uno', manga:true, ancho:0.21, c:'#2f8cff'}, {txt:'LPF', c:'#1b2346', fondo:'#f2c230', manga:true, lado:'izq', mx:0.56, my:1.07, mang:40, ancho:0.07, alto:0.035}]},
  // ---- 2023 · Il Ossso · Macro
  475458: {base:'#a9d2f0', cuello:{tipo:'redondo', c:'#1b2a5c'}, punos:'#1b2a5c', escudo:{v:'actual'}, marca:{n:'ilossso', c:'#1b2a5c'},
    sponsor:{n:'macro', c:'#1b2a5c', ancho:0.42, arcos:1}, numero:{c:'#1b2a5c'}},
  193170: {base:'#e0322c', capas:[{t:'finas', c:'#1b2a5c', paso:0.045, w:0.006, alfa:0.8}, {t:'finas', c:'#fff', paso:0.045, w:0.004, off:0.0225, alfa:0.7}], cuello:{tipo:'redondo', c:'#1b2a5c'}, punos:'#1b2a5c',
    escudo:{v:'actual'}, marca:{n:'ilossso', c:'#1b2a5c'}, sponsor:{n:'macro', c:'#fff', ancho:0.44, arcos:1}},
  167042: {base:'#20284a', cuello:{tipo:'redondo', c:'#f2f2f2'}, punos:'#f2f2f2', escudo:{v:'actual'}, marca:{n:'ilossso', c:'#fff'}, sponsor:{n:'macro', c:'#fff', ancho:0.44, arcos:1}},
  167041: {base:'#f4f4f4', cuello:{tipo:'redondo', c:'#1b2a5c'}, punos:'#1b2a5c', escudo:{v:'actual'}, marca:{n:'ilossso', c:'#1b2a5c'}, sponsor:{n:'macro', c:'#1b2a5c', ancho:0.44, arcos:1}, numero:{c:'#1b2a5c'}},
  // ---- 2022 · Il Ossso · UNO (la caja con la pestaña diariouno.com.ar)
  475459: {base:'#cdf25a', cuello:{tipo:'redondo', c:'#1b2a5c'}, punos:'#1b2a5c', escudo:{v:'actual'}, marca:{n:'ilossso', c:'#1b2a5c'},
    sponsor:{n:'uno', estilo:'pestaña', ancho:0.3, y:0.8}, sponsors:[{n:'gobierno', c:'#1b2a5c', y:0.54}, {n:'secco', c:'#1b2a5c', hombro:true}], numero:{c:'#1b2a5c'}},
  232640: {base:'#f4f4f6', capas:[{t:'franjas', c:'#1b2a5c', n:11, w:0.2}], cuello:{tipo:'redondo', c:'#1b2a5c', ribete:'#fff'}, punos:'#1b2a5c',
    escudo:{v:'actual'}, marca:{n:'ilossso', c:'#1b2a5c'}, sponsor:{n:'uno', estilo:'pestaña', ancho:0.3, y:0.78}, sponsors:[{n:'gobierno', c:'#1b2a5c', y:0.52}, {n:'secco', c:'#1b2a5c', borde:'#fff', hombro:true}], numero:{c:'#1b2a5c'}},
  232639: {base:'#1e2650', cuello:{tipo:'redondo', c:'#1e2650', ribete:'#fff'}, punos:'#1e2650', ribetePuno:'#fff', escudo:{v:'actual'}, marca:{n:'ilossso', c:'#fff'},
    sponsor:{n:'uno', estilo:'pestaña', ancho:0.3, y:0.78, tab:'#2f3c78'}, sponsors:[{n:'gobierno', c:'#fff', y:0.52}, {n:'secco', c:'#fff', hombro:true}]},
  167040: {base:'#dc3a34', capas:[{t:'franjas', c:'#f4f4f4', n:10, w:0.12}, {t:'franjas', c:'#1b2a5c', n:10, w:0.05, y0:-0.065, y1:1.235}], cuello:{tipo:'redondo', c:'#1b2a5c', ribete:'#fff'}, punos:'#1b2a5c',
    escudo:{v:'actual', x:-0.02, y:1.0}, marca:{n:'ilossso', c:'#1b2a5c'}, sponsor:{n:'uno', estilo:'pestaña', ancho:0.3, y:0.78},
    sponsors:[{n:'gobierno', c:'#1b2a5c', y:0.52}, {n:'secco', c:'#fff', borde:'#1b2a5c', hombro:true}, {n:'ovalo', txt:'1913', x:0.2, y:1.0, ancho:0.08, chico:true}]},
  167039: {base:'#f2452e', cuello:{tipo:'redondo', c:'#1b2a5c'}, punos:'#1b2a5c', escudo:{v:'actual'}, marca:{n:'ilossso', c:'#1b2a5c'},
    sponsor:{n:'uno', estilo:'pestaña', ancho:0.3, y:0.78}, sponsors:[{n:'gobierno', c:'#1b2a5c', y:0.52}, {n:'secco', c:'#1b2a5c', hombro:true}], numero:{c:'#1b2a5c'}},
  167038: {base:'#f5627e', cuello:{tipo:'redondo', c:'#1b2a5c'}, punos:'#1b2a5c', escudo:{v:'actual'}, marca:{n:'ilossso', c:'#1b2a5c'},
    sponsor:{n:'uno', estilo:'pestaña', ancho:0.3, y:0.78}, sponsors:[{n:'gobierno', c:'#1b2a5c', y:0.52}, {n:'secco', c:'#1b2a5c', hombro:true}], numero:{c:'#1b2a5c'}},
  // ---- 2021 · Mitre · Medimás (el monograma CSIR en el pecho)
  475462: {base:'#a9a9ad', mangas:'#111', capas:[{t:'hombros', c:'#111', y:0.97}, {t:'franjas', c:'#111', n:7, w:0.35, y0:0.62, y1:0.97, zona:'cuerpo'}],
    cuello:{tipo:'v', c:'#111', ribete:'#fff', interior:'#222'}, escudo:{v:'monograma', c:'#fff'}, marca:{n:'mitre', c:'#fff'}, sponsor:{n:'medimas', c:'#111', y:0.77, ancho:0.3},
    sponsors:[{n:'secco', c:'#fff', y:0.92, ancho:0.16}, {n:'gobierno', vertical:true, c:'#111', relleno:'#fff', y:0.5, ancho:0.3}, {n:'cannella', c:'#111', relleno:'#fff', y:0.3, ancho:0.3}]},
  475461: {base:'#5a4fd0', mangas:'#111', capas:[{t:'hombros', c:'#111', y:0.97}, {t:'franjas', c:'#111', n:7, w:0.35, y0:0.62, y1:0.97, zona:'cuerpo'}],
    cuello:{tipo:'v', c:'#111', ribete:'#fff', interior:'#222'}, escudo:{v:'monograma', c:'#fff'}, marca:{n:'mitre', c:'#fff'}, sponsor:{n:'medimas', c:'#fff', borde:'#111', y:0.77, ancho:0.3},
    sponsors:[{n:'secco', c:'#fff', y:0.92, ancho:0.16}, {n:'gobierno', vertical:true, c:'#111', relleno:'#fff', y:0.5, ancho:0.3}, {n:'cannella', c:'#fff', y:0.3, ancho:0.3}]},
  475460: {base:'#ec3f9c', mangas:'#111', capas:[{t:'hombros', c:'#111', y:0.97}, {t:'franjas', c:'#111', n:7, w:0.35, y0:0.62, y1:0.97, zona:'cuerpo'}],
    cuello:{tipo:'v', c:'#111', ribete:'#fff', interior:'#222'}, escudo:{v:'monograma', c:'#fff'}, marca:{n:'mitre', c:'#fff'}, sponsor:{n:'medimas', c:'#fff', borde:'#111', y:0.77, ancho:0.3},
    sponsors:[{n:'secco', c:'#fff', y:0.92, ancho:0.16}, {n:'gobierno', vertical:true, c:'#111', relleno:'#fff', y:0.5, ancho:0.3}, {n:'cannella', c:'#fff', y:0.3, ancho:0.3}]},
  232631: {base:'#e8553a', capas:[{t:'rayas', c:'#fff', n:1, w:0.06, off:0.12, unica:true, soloFrente:true}, {t:'rayas', c:'#2f8a3e', n:1, w:0.04, off:0.06, unica:true, soloFrente:true},
      {t:'trazo', c:'#fff', w:0.03, zona:'mangas', lineas:[[[0.47,1.17],[0.6,0.78]], [[-0.47,1.17],[-0.6,0.78]]]}],
    cuello:{tipo:'v', c:'#2f8a3e', ribete:'#fff'}, punos:'#2f8a3e', escudo:{v:'monograma', c:'#fff'}, marca:{n:'mitre', c:'#fff'},
    sponsor:{n:'medimas', c:'#fff', y:0.82, ancho:0.26}, sponsors:[{n:'gobierno', vertical:true, c:'#fff', y:0.52, ancho:0.24}]},
  132406: {base:'#f6f6f8', capas:[{t:'puntos', c:'#1d2d66', r:0.005, paso:0.032, y0:0.1, y1:1.2, crece:true, guion:2.4, zona:'cuerpo'}, {t:'degradado', c:'#1d2d66', desde:'abajo', hasta:0.4, zona:'cuerpo'}],
    cuello:{tipo:'v', c:'#f6f6f8', ribete:'#1d2d66'}, punos:'#f6f6f8', ribetePuno:'#1d2d66', anchoPuno:0.03, escudo:{v:'monograma', c:'#1d2d66'}, marca:{n:'mitre', c:'#1d2d66'},
    sponsor:{n:'medimas', c:'#1d2d66', y:0.7, ancho:0.3}, sponsors:[{n:'secco', c:'#1d2d66', y:0.86, ancho:0.2}, {n:'gobierno', c:'#1d2d66', y:0.54, ancho:0.28}], numero:{c:'#1d2d66'}},
  71701: {base:'#1d2d66', cuello:{tipo:'v', c:'#1d2d66', ribete:'#fff'}, punos:'#fff', anchoPuno:0.015, escudo:{v:'monograma', c:'#fff'}, marca:{n:'mitre', c:'#fff'},
    sponsor:{n:'uno', estilo:'letras', c:'#fff', ancho:0.3, y:0.8, sub:false}, sponsors:[{n:'gobierno', c:'#fff', y:0.6}], numero:{c:'#fff'}},
  // ---- 2019-20 · Mitre
  232633: {base:'#f4f4f6', capas:[{t:'ondas', c:'#9fb2d6', zona:'cuerpo', y1:0.75, paso:0.03, alto:0.03, largo:0.12, w:0.006, alfa:0.8, angular:true}, {t:'costados', c:'#1d2d66', w:0.05, punta:true, y0:0.5}],
    cuello:{tipo:'v', c:'#f4f4f6', ribete:'#1d2d66'}, punos:'#1d2d66', escudo:{v:'monograma', c:'#1d2d66'}, marca:{n:'mitre', c:'#1d2d66'},
    sponsor:{n:'medimas', c:'#1d2d66', y:0.58, ancho:0.26}, sponsors:[{n:'gobierno', c:'#1d2d66', y:0.76, ancho:0.26}, {n:'montemar', c:'#1d2d66', y:0.4}, {n:'secco', c:'#1d2d66', hombro:true}], numero:{c:'#1d2d66'}},
  232632: {base:'#1d2441', capas:[{t:'ondas', c:'#c9b7a7', zona:'cuerpo', y1:0.4, paso:0.03, alto:0.03, largo:0.12, w:0.006, angular:true}, {t:'costados', c:'#e8d2c4', w:0.06, punta:true, y0:0.5}, {t:'hombros', c:'#e8d2c4', y:1.14, zona:'mangas'}],
    cuello:{tipo:'v', c:'#e8d2c4', ribete:'#1d2441'}, punos:'#1d2441', escudo:{v:'monograma', c:'#fff'}, marca:{n:'mitre', c:'#fff'},
    sponsor:{n:'gobierno', c:'#fff', y:0.8, ancho:0.28}, sponsors:[{n:'medimas', c:'#fff', y:0.66, ancho:0.26}, {n:'secco', c:'#fff', hombro:true}]},
  232623: {base:'#e03a2c', capas:[{t:'rayas', c:'#2a8a3c', n:4, w:0.3}, {t:'rayas', c:'#fff', n:4, w:0.1, off:0.35}], cuello:{tipo:'v', c:'#2a8a3c', ribete:'#fff'}, punos:'#fff',
    escudo:{v:'monograma', c:'#1d2d66', fondo:'#fff'}, marca:{n:'mitre', c:'#fff'}, sponsor:{n:'gobierno', c:'#2a3a6a', y:0.78}, sponsors:[{n:'secco', c:'#fff', hombro:true}]},
  // ---- 2018-19 · Lyon · Montemar · CATA · Boreal (dos logos arriba)
  232638: {base:'#1d2a5e', capas:[{t:'costados', c:'#f2f2f2', w:0.015}], cuello:{tipo:'v', c:'#1d2a5e', ribete:'#fff'}, escudo:{v:'monograma', c:'#fff'}, marca:{n:'lyon', c:'#fff', x:0.0, y:1.03},
    sponsor:{n:'cata', c:'#fff', y:0.6, ancho:0.3}, sponsors:[{n:'montemar', c:'#fff', y:0.8, ancho:0.3}, {n:'gobierno', c:'#fff', y:0.4, ancho:0.28},
      {n:'boreal', c:'#fff', x:-0.19, y:1.1, ancho:0.09, chico:true}, {n:'boreal', c:'#fff', x:0.19, y:1.1, ancho:0.09, chico:true}]},
  232637: {base:'#f4e6d4', capas:[{t:'puntos', c:'#1d2a5e', r:0.007, paso:0.09}, {t:'costados', c:'#1d2a5e', w:0.015}], cuello:{tipo:'redondo', c:'#1d2a5e'},
    escudo:{v:'monograma', c:'#1d2a5e'}, marca:{n:'lyon', c:'#1d2a5e', x:0.0, y:1.03}, sponsor:{n:'cata', c:'#1d2a5e', y:0.6, ancho:0.3},
    sponsors:[{n:'montemar', c:'#1d2a5e', y:0.8, ancho:0.3}, {n:'gobierno', c:'#1d2a5e', y:0.4, ancho:0.28},
      {n:'boreal', c:'#1d2a5e', x:-0.19, y:1.1, ancho:0.09, chico:true}, {n:'boreal', c:'#1d2a5e', x:0.19, y:1.1, ancho:0.09, chico:true}], numero:{c:'#1d2a5e'}},
  232636: {base:'#f7c21e', mangas:'#f7d21e', capas:[{t:'triangulos', c:'#f08a1c', tam:0.08, zona:'cuerpo'}], cuello:{tipo:'redondo', c:'#e0661a'}, punos:'#f7d21e',
    escudo:{v:'monograma', c:'#222', fondo:'#fff'}, marca:{n:'lyon', c:'#222', x:-0.17, y:1.03}, sponsor:{n:'cata', c:'#222', y:0.45, ancho:0.3},
    sponsors:[{n:'montemar', c:'#222', y:0.86, ancho:0.3}, {n:'gobierno', c:'#222', y:0.66, ancho:0.28},
      {n:'boreal', c:'#222', x:-0.19, y:1.12, ancho:0.09, chico:true}, {n:'boreal', c:'#222', x:0.19, y:1.12, ancho:0.09, chico:true}], numero:{c:'#222'}},
  232635: {base:'#d8336f', mangas:'#4a1a30', capas:[{t:'triangulos', c:'#7a1f45', tam:0.08, zona:'cuerpo'}, {t:'degradado', c:'#4a1a30', desde:'arriba', hasta:0.85, zona:'cuerpo'}], cuello:{tipo:'v', c:'#4a1a30'}, punos:'#4a1a30',
    escudo:{v:'monograma', c:'#2a1a24', fondo:'#fff'}, marca:{n:'lyon', c:'#fff', x:-0.17, y:1.03}, sponsor:{n:'cata', c:'#fff', y:0.45, ancho:0.3},
    sponsors:[{n:'montemar', c:'#fff', y:0.86, ancho:0.3}, {n:'gobierno', c:'#fff', y:0.66, ancho:0.28},
      {n:'boreal', c:'#fff', x:-0.19, y:1.12, ancho:0.09, chico:true}, {n:'boreal', c:'#fff', x:0.19, y:1.12, ancho:0.09, chico:true}]},
  // ---- 2017-18 · Lyon · Supercanal · CATA (el monograma CSIR en el pecho)
  232634: {base:'#f1e7d8', mangas:'#1d2441', capas:[{t:'finas', c:'#1d2441', paso:0.11, w:0.006, ang:28, zona:'cuerpo'}], cuello:{tipo:'redondo', c:'#1d2441'},
    escudo:{v:'monograma', c:'#1d2441'}, marca:{n:'lyon', c:'#1d2441', x:-0.17, y:1.03}, sponsor:{n:'cata', c:'#1d2441', y:0.62, ancho:0.3},
    sponsors:[{n:'supercanal', c:'#1d2441', y:0.8, ancho:0.3}, {n:'gobierno', c:'#1d2441', y:0.44, ancho:0.28}, {n:'secco', c:'#1d2441', y:1.1, ancho:0.12, x:-0.18, chico:true}, {n:'secco', c:'#1d2441', y:1.1, ancho:0.12, x:0.18, chico:true}], numero:{c:'#1d2441'}},
  232630: {base:'#d93a30', capas:[{t:'rayas', c:'#2a8a3c', n:5, w:0.4, zona:'cuerpo'}, {t:'rayas', c:'#fff', n:5, w:0.06, off:0.23, zona:'cuerpo'}, {t:'rayas', c:'#fff', n:5, w:0.06, off:-0.23, zona:'cuerpo'}],
    cuello:{tipo:'redondo', c:'#1d2441'}, punos:'#1d2441',
    escudo:{v:'monograma', c:'#1d2441', fondo:'#fff'}, marca:{n:'lyon', c:'#fff', x:-0.17, y:1.03}, sponsor:{n:'cata', c:'#fff', y:0.62, ancho:0.3},
    sponsors:[{n:'supercanal', c:'#fff', y:0.8, ancho:0.3}, {n:'secco', c:'#fff', y:1.1, ancho:0.12, x:-0.18, chico:true}, {n:'secco', c:'#fff', y:1.1, ancho:0.12, x:0.18, chico:true}]},
  57359: {base:'#1d2b52', capas:[{t:'finas', c:'#62b7e0', paso:0.06, w:0.006, ang:28}, {t:'costados', c:'#62b7e0', w:0.03}], cuello:{tipo:'redondo', c:'#62b7e0'},
    escudo:{v:'monograma', c:'#fff'}, marca:{n:'lyon', c:'#fff', x:-0.17, y:1.03}, sponsor:{n:'cata', c:'#fff', y:0.6, ancho:0.3},
    sponsors:[{n:'supercanal', c:'#fff', y:0.8, ancho:0.3}, {n:'gobierno', c:'#fff', y:0.42, ancho:0.28}, {n:'secco', c:'#fff', y:1.1, ancho:0.12, x:-0.18, chico:true}, {n:'secco', c:'#fff', y:1.1, ancho:0.12, x:0.18, chico:true}]},
  // ---- 2015 · Kappa · Andesmar
  232643: {base:'#1d2a5e', cuello:{tipo:'cruzado', c:'#fff', fondo:1.12}, escudo:{v:'actual'}, marca:{n:'kappa', c:'#fff', ominiHombro:'#fff'},
    sponsor:{n:'andesmar', c:'#fff', y:0.84}, sponsors:[{n:'mendoza-espiritu', c:'#fff', y:0.62}]},
  232642: {base:'#f4f4f4', capas:[{t:'franjas', c:'#8e9cb6', n:5, w:0.42, y0:0.05, y1:0.98, zona:'cuerpo'}, {t:'franja', c:'#1d2441', y0:-0.1, y1:0.06}], cuello:{tipo:'cruzado', c:'#1d2441', fondo:1.12}, punos:'#1d2441', anchoPuno:0.05,
    escudo:{v:'actual'}, marca:{n:'kappa', c:'#1d2441', ominiHombro:'#111', banda:{c:'#1d2441', letra:'#fff'}}, sponsor:{n:'andesmar', c:'#1d2441', y:0.84},
    sponsors:[{n:'mendoza-espiritu', c:'#1d2441', y:0.62}, {txt:'Sinteplast', c:'#fff', fondo:'#d23a2a', manga:true}], numero:{c:'#1d2441'}},
  232641: {base:'#e23a22', capas:[{t:'franjas', c:'#1f4a34', n:6, w:0.4, y0:0.0, y1:0.98, zona:'cuerpo'}], cuello:{tipo:'cruzado', c:'#f2f2f2', fondo:1.12}, punos:'#2a6e3a',
    escudo:{v:'actual'}, marca:{n:'kappa', c:'#fff', ominiHombro:'#fff', banda:{c:'#f2f2f2', letra:'#e23a22'}}, sponsor:{n:'andesmar', c:'#f2f2f2', y:0.84},
    sponsors:[{n:'mendoza-espiritu', c:'#f2f2f2', y:0.62}, {txt:'Sinteplast', c:'#d23a2a', fondo:'#fff', manga:true}]},
  // ---- 2014 · Kappa · Andesmar (omini grande en los hombros)
  532731: {base:'#8ec4e4', cuello:{tipo:'redondo', c:'#2a3a6a', w:0.05}, escudo:{v:'actual'}, marca:{n:'kappa', c:'#2a3a6a', texto:true, ominiHombro:'#2a3a6a'},
    sponsor:{n:'andesmar', c:'#2a3a6a', y:0.84}, sponsors:[{n:'mendoza-espiritu', c:'#2a3a6a', y:0.62}, {txt:'Sinteplast', c:'#fff', fondo:'#d23a2a', manga:true}], numero:{c:'#2a3a6a'}},
  235129: {base:'#232d7a', cuello:{tipo:'redondo', c:'#f2f2f2', w:0.05}, escudo:{v:'actual'}, marca:{n:'kappa', c:'#fff', texto:true, ominiHombro:'#fff'},
    sponsor:{n:'andesmar', c:'#fff', y:0.84}, sponsors:[{n:'mendoza-espiritu', c:'#fff', y:0.62}, {txt:'Sinteplast', c:'#fff', fondo:'#d23a2a', manga:true}]},
  235128: {base:'#f4f4f4', cuello:{tipo:'redondo', c:'#222', w:0.05}, escudo:{v:'actual'}, marca:{n:'kappa', c:'#232d7a', texto:true, ominiHombro:'#222'},
    sponsor:{n:'andesmar', c:'#232d7a', y:0.84}, sponsors:[{n:'mendoza-espiritu', c:'#232d7a', y:0.62}, {txt:'Sinteplast', c:'#fff', fondo:'#d23a2a', manga:true}], numero:{c:'#232d7a'}},
  // ---- 2012-13 · Kappa · Cien (centenario) / UNO
  475465: {base:'#2a2fa8', capas:[{t:'raglan', c:'#fff', w:0.006}], cuello:{tipo:'redondo', c:'#2a2fa8', ribete:'#fff'}, escudo:{v:'actual', y:1.08, h:0.13}, marca:{n:'kappa', c:'#fff', texto:true, costado:'#fff', y:1.09},
    sponsor:{n:'uno', estilo:'diario2', ancho:0.34, y:0.7}, sponsors:[{n:'cien', c:'#fff', x:-0.03, y:0.94, ancho:0.27}], numero:{c:'#fff'}},
  475464: {base:'#f2f2f2', capas:[{t:'chevron', c:'#1d2a5e', y:0.93, w:0.08, sube:0.16, soloFrente:true}, {t:'chevron', c:'#fff', y:0.93, w:0.01, sube:0.16, soloFrente:true}], cuello:{tipo:'cruzado', c:'#1d2a5e', fondo:1.12},
    escudo:{v:'actual'}, marca:{n:'kappa', c:'#1d2a5e', costado:'#1d2a5e'}, sponsor:{n:'uno', estilo:'diario2', ancho:0.34, y:0.78},
    sponsors:[{n:'cien', c:'#1d2a5e', x:-0.04, y:1.04, ancho:0.18, sub:false}, {txt:'EDEMSA', c:'#fff', fondo:'#2f8fd6', manga:true, ancho:0.12, alto:0.03}], numero:{c:'#1d2a5e'}},
  475463: {base:'#e8262a', capas:[{t:'raglan', c:'#fff', w:0.006}], cuello:{tipo:'redondo', c:'#fff'}, escudo:{v:'actual', y:1.08, h:0.13}, marca:{n:'kappa', c:'#fff', texto:true, ominiHombro:'#fff', y:1.09},
    sponsor:{n:'uno', estilo:'diario2', ancho:0.34, y:0.7}, sponsors:[{n:'cien', c:'#fff', x:-0.03, y:0.94, ancho:0.27}]},
  // ---- 2010-11 · Kappa · UNO
  462907: {larga:true, base:'#4a5670', cuello:{tipo:'redondo', c:'#4a5670', ribete:'#6a7690'}, escudo:{v:'blanco', c:'#dfe3ea'}, marca:{n:'kappa', c:'#d8dce4', sinTexto:true, tam:1.2}, numero:false},
  458635: {base:'#8fd44c', capas:[{t:'degradado', c:'#6ab834', desde:'abajo', hasta:0.6}], cuello:{tipo:'redondo', c:'#1d2a5e', w:0.045}, escudo:{v:'actual'}, marca:{n:'kappa', c:'#1d2a5e'},
    sponsor:{n:'uno', estilo:'diario2', ancho:0.36, y:0.74}, sponsors:[{txt:'IMPSA', c:'#fff', fondo:'#4aa9dd', manga:true, lado:'izq'}], numero:{c:'#1d2a5e'}},
  232628: {base:'#1b2346', cuello:{tipo:'v', c:'#5ab0e6'}, escudo:{v:'actual'}, marca:{n:'kappa', c:'#fff', texto:true, ominiHombro:'#fff'},
    sponsor:{n:'uno', estilo:'diario2', ancho:0.36, y:0.74}},
  232627: {base:'#f6f6f6', cuello:{tipo:'redondo', c:'#f6f6f6', ribete:'#1b2346'}, escudo:{v:'actual'}, marca:{n:'kappa', c:'#1b2346', texto:true, ominiHombro:'#111'},
    sponsor:{n:'uno', estilo:'diario2', ancho:0.36, y:0.74}, sponsors:[{txt:'IMPSA', c:'#fff', fondo:'#7cc8ea', manga:true}], numero:{c:'#1b2346'}},
  // ---- 2008-09 · Kappa · UNO
  232629: {base:'#eeeeee', capas:[{t:'marcaAgua', c:'#c8c8c8', x:0.24, y:0.24, r:0.3, alfa:0.7, soloFrente:true}],
    cuello:{tipo:'redondo', c:'#111', w:0.045}, escudo:{v:'actual'}, marca:{n:'kappa', c:'#1b2346', texto:true, ominiHombro:'#111'},
    sponsor:{n:'uno', estilo:'diario2', ancho:0.36, y:0.74}, sponsors:[{txt:'EDEMSA', c:'#fff', fondo:'#2f8fd6', manga:true, ancho:0.12, alto:0.03}], numero:{c:'#1b2346'}},
  168079: {base:'#151a2e', cuello:{tipo:'redondo', c:'#151a2e', ribete:'#5ab0e6'}, escudo:{v:'actual'}, marca:{n:'kappa', c:'#fff'},
    sponsor:{n:'uno', estilo:'diario2', ancho:0.36, y:0.76}},
  // ---- 2007-08 · Puma · UNO
  500446: {larga:true, base:'#1a2552', capas:[{t:'tira', c:'#efe6cc', w:0.08, zona:'mangas'}],
    cuello:{tipo:'v', c:'#efe6cc', w:0.06}, escudo:{v:'actual'}, marca:{n:'puma', c:'#fff'},
    sponsor:{n:'uno', estilo:'diario', ancho:0.36, y:0.72}, sponsors:[{txt:'EDEMSA', c:'#fff', fondo:'#4aa9dd', manga:true, ancho:0.17, alto:0.06}]},
  // ---- 2003-04 · Reusch · UNO
  463494: {base:'#1d2a5a', cuello:{tipo:'polo', c:'#f2f2f2'}, escudo:{v:'actual'}, marca:{n:'reusch', c:'#fff'},
    sponsor:{n:'uno', estilo:'diario', ancho:0.36, y:0.72}},
  // ---- 1998-99 / 1997-98 · adidas · UNO (rombos en los hombros)
  310305: {base:'#f4f4f4', capas:[{t:'rombos', c:'#1d2a5a', tam:0.047, y0:0.97, y1:1.3, estirar:2.2}], cuello:{tipo:'v', c:'#1d2a5a'}, escudo:{v:'color', c:'#1d2a5a', y:0.9, h:0.16},
    marca:{n:'adidas', c:'#1d2a5a', tiras:false, soloTexto:true, x:-0.14, y:0.93}, sponsor:{n:'uno', estilo:'diario', ancho:0.38, y:0.66}, numero:{c:'#1d2a5a'}},
  537045: {larga:true, base:'#1a2244', capas:[{t:'rombos', c:'#f0f0f0', tam:0.047, y0:0.97, y1:1.3, estirar:2.2}], cuello:{tipo:'v', c:'#f0f0f0'}, escudo:{v:'blanco', c:'#fff', y:0.9, h:0.16},
    marca:{n:'adidas', c:'#fff', tiras:false, soloTexto:true, x:-0.14, y:0.93}, sponsor:{n:'uno', estilo:'diario', ancho:0.38, y:0.66}},
  537044: {base:'#f2f2f2', capas:[{t:'finas', c:'#e9e9e9', paso:0.03, w:0.008}], cuello:{tipo:'polo', c:'#1a2244', ribete:'#fff'}, escudo:{v:'color', c:'#1a2244', h:0.17},
    marca:{n:'adidas', c:'#1a2244', x:-0.2, y:1.0}, sponsor:{n:'uno', estilo:'diario', ancho:0.38, y:0.72}, numero:{c:'#1a2244'}},
  537046: {base:'#1a2142', capas:[{t:'rombos', c:'#f0f0f0', tam:0.05, y0:0.95, y1:1.3, estirar:2.2}], cuello:{tipo:'polo', c:'#a8acb8'}, escudo:{v:'blanco', y:0.9, h:0.16},
    marca:{n:'adidas', c:'#fff', tiras:false, soloTexto:true, x:-0.14, y:0.9}, sponsor:{txt:'CENTROMED', n:'centromed', c:'#fff', y:0.72, ancho:0.4}},
  // ---- 1995-96 · Dimen · Aconcagua Televisión / a.m.a.r.u.
  536598: {larga:true, base:'#1a2142', capas:[{t:'tira', c:'#f0f0f0', w:0.09, zona:'mangas'}], cuello:{tipo:'v', c:'#f0f0f0', w:0.05}, punos:'#f0f0f0', anchoPuno:0.06,
    escudo:{v:'blanco', x:-0.2, h:0.15}, marca:{n:'dimen', c:'#fff', x:0.2, y:1.0}, sponsor:{n:'aconcagua', c:'#fff', y:0.68, ancho:0.36}},
  536597: {base:'#1a2142', cuello:{tipo:'v', c:'#f0f0f0', w:0.05, ribete:'#1a2142'}, punos:'#f0f0f0', anchoPuno:0.03, escudo:{v:'blanco', h:0.15}, marca:{n:'dimen', c:'#fff'},
    sponsor:{n:'amaru', c:'#fff', y:0.74, ancho:0.42}},
  // ---- 1993-94 / 1992-93 · Topper (logos también en las mangas)
  536570: {base:'#f2f2f2', capas:[{t:'finas', c:'#e0e0e0', paso:0.03, w:0.01}], cuello:{tipo:'v', c:'#1d2a5e', w:0.05}, punos:'#1d2a5e', anchoPuno:0.05,
    escudo:{v:'monograma', c:'#1d2a5e', x:-0.2, h:0.15}, marca:{n:'topper', c:'#1d2a5e', x:0.2, manga:true}, sponsor:{n:'aconcagua', c:'#2a4aa8', y:0.68, ancho:0.36}, numero:{c:'#1d2a5e'}},
  536601: {base:'#f6f6f6', cuello:{tipo:'polo', c:'#2a3fbf', ribete:'#fff'}, escudo:{v:'monograma', c:'#2a3fbf', x:-0.16, y:0.98, h:0.16},
    marca:{n:'topper', c:'#2a3fbf', x:0.18, y:0.98, manga:true}, numero:{c:'#2a3fbf'}},
  // ---- 1992 / 1991 · Guerreiro Deportes · Yastá
  537480: {base:'#1a2148', cuello:{tipo:'polo', c:'#f0f0f0'}, punos:'#f0f0f0',
    escudo:{v:'blanco', x:0.2, y:0.98, h:0.15}, numero:{c:'#fff'}},
  537043: {base:'#ebe9e4', cuello:{tipo:'polo', c:'#2a5fd0'}, escudo:{v:'color', c:'#2a3f8f', h:0.15}, sponsor:{n:'yasta', c:'#e0262c', y:0.74, ancho:0.36}, numero:{c:'#2a3f8f'}},
  537042: {base:'#2f6fd0', capas:[{t:'rayas', c:'#3a7ce0', n:9, w:0.5}], cuello:{tipo:'polo', c:'#efe6cc'}, punos:'#efe6cc', escudo:{v:'blanco', h:0.15},
    sponsor:{n:'yasta', c:'#e0262c', fondo:'#fff', y:0.74, ancho:0.34}, numero:{c:'#fff'}},
  // ---- 1992 / 1990 / 1987 · Guerreiro Deportes y Frigorífico Mancuso, dibujadas con las fotos de Los Andes (van en camisetas/historicas.json):
  // 19921, del 1 a 0 a Maipú (19/4/1992) y el 2 a 2 con Guaymallén (12/4/1992); 19901, del 1 a 0 a Argentino (28/4/1990) y del 2 a 1 a Luján (29/7/1990);
  // 19871, del 1 a 0 a Godoy Cruz (20/9/1987)
  19921: {base:'#1c2350', cuello:{tipo:'polo', c:'#f2f2f2'}, punos:'#1c2350',
    escudo:{v:'blanco', x:0.18, y:1.0, h:0.12}, sponsor:{n:'guerreiro', txt:'FRIGORIFICO', txt2:'MANCUSO', c:'#f2f2f2', y:0.8, ancho:0.46}, numero:{c:'#f2f2f2'}},
  19901: {larga:true, base:'#1c2350', cuello:{tipo:'polo', c:'#f2f2f2'}, punos:'#1c2350', anchoPuno:0.06,
    escudo:{v:'blanco', x:-0.18, y:1.0, h:0.12}, sponsor:{n:'guerreiro', c:'#f2f2f2', y:0.8, ancho:0.46}, numero:{c:'#f2f2f2'}},
  // 19872, la de la franja, del 2 a 0 a San Martín (7/6/1987) y el 1 a 1 con Jorge Newbery (11/7/1987)
  19872: {larga:true, base:'#1a2148', cuello:{tipo:'redondo', c:'#f2f2f2', w:0.04}, punos:'#1a2148', anchoPuno:0.06, escudo:{v:'no'},
    sponsor:{n:'franja', c:'#f2f2f2', c2:'#1a2148', y:0.8, ancho:0.42}, numero:{c:'#f2f2f2'}},
  19871: {larga:true, base:'#1a2148', cuello:{tipo:'polo', c:'#f2f2f2'}, punos:'#1a2148', anchoPuno:0.06, escudo:{v:'no'},
    sponsor:{n:'guerreiro', c:'#f2f2f2', y:0.82, ancho:0.46}, numero:{c:'#f2f2f2'}},
  // ---- 1989 / 1988 / 1986
  // 19891 y 19881 no están en Football Kit Archive: van en camisetas/historicas.json, dibujadas con las fotos del 0 a 2 con Deportivo Maipú
  // (8/10/1989) y del equipo de 1988; 19882 es el buzo verde del arquero de 1988
  19891: {larga:true, base:'#232a66', cuello:{tipo:'polo', c:'#f2f2f2'}, punos:'#232a66', anchoPuno:0.06,
    escudo:{v:'blanco', x:0.18, y:1.0, h:0.12}, sponsor:{n:'aguila', c:'#f2f2f2', y:0.76, ancho:0.4}, numero:{c:'#f2f2f2'}},
  19882: {larga:true, base:'#2f8f52', cuello:{tipo:'v', c:'#151515', w:0.04}, punos:'#151515', anchoPuno:0.06,
    escudo:{v:'blanco', x:0.18, y:1.0, h:0.12}, sponsor:{n:'xerox', c:'#f2f2f2', y:0.76, ancho:0.4}, numero:false},
  19881: {larga:true, base:'#2a3b8c', capas:[{t:'tira', c:'#f2f2f2', w:0.1, zona:'mangas'}], cuello:{tipo:'polo', c:'#f2f2f2'}, punos:'#2a3b8c', anchoPuno:0.06,
    escudo:{v:'blanco', x:0.18, y:1.0, h:0.12}, sponsor:{n:'xerox', c:'#f2f2f2', y:0.76, ancho:0.4}, numero:{c:'#f2f2f2'}},
  232625: {larga:true, base:'#f2f2f2', capas:[{t:'tira', c:'#1a2148', w:0.1, zona:'mangas'}], cuello:{tipo:'polo', c:'#1a2148'}, punos:'#1a2148', anchoPuno:0.06,
    escudo:{v:'color', c:'#1a2148', x:-0.18, y:1.0, h:0.12}, sponsor:{n:'xerox', c:'#1d3c8f', y:0.76, ancho:0.4}, numero:{c:'#1a2148'}},
  232624: {base:'#1a2148', cuello:{tipo:'redondo', c:'#cfd2d8', w:0.05}, punos:'#cfd2d8', escudo:{v:'no'}, sponsor:{n:'guerreiro', c:'#cfd2d8', y:0.84, ancho:0.46}},
  // 19861 y 19862 (el arquero) no están en Football Kit Archive: van en camisetas/historicas.json, dibujadas con la foto del equipo de 1986
  19862: {larga:true, base:'#161616', capas:[{t:'franja', c:'#2a55c8', y0:0.5, y1:1.3, zona:'cuerpo'}], cuello:{tipo:'polo', c:'#161616'}, punos:'#2a55c8', anchoPuno:0.07,
    escudo:{v:'no'}, sponsor:{n:'nautilus', c:'#f2f2f2', y:0.8, ancho:0.44}, numero:false},
  19861: {larga:true, base:'#1a2148', cuello:{tipo:'redondo', c:'#e8e8e8', w:0.04}, punos:'#e8e8e8', anchoPuno:0.07, escudo:{v:'no'},
    sponsor:{n:'guerreiro', txt:'CERUTTI', c:'#e8e8e8', y:0.82, ancho:0.44}, numero:false},
  455642: {base:'#465170', cuello:{tipo:'redondo', c:'#f0f0f0'}, punos:'#f0f0f0', escudo:{v:'no'}, marca:{n:'adidas', c:'#fff', tiras:false, x:-0.2, y:1.0}, numero:false},
  // ---- 1982 / 1981 / 1979 / 1978 / 1977 · adidas, sin publicidad: no están en Football Kit Archive, van en camisetas/historicas.json, dibujadas
  // con las fotos del 4 a 2 a River en el Malvinas (1982, con el buzo naranja del arquero), del equipo de 1981 (El Gráfico), del 0 a 0 con Racing
  // (1979), del equipo de 1978 y del 2 a 1 a Banfield (1977, El Gráfico)
  19822: {larga:true, base:'#ec6a2c', cuello:{tipo:'v', c:'#ec6a2c', w:0.03}, punos:'#ec6a2c', escudo:{v:'no'}, numero:false},
  19821: {base:'#241f4c', cuello:{tipo:'redondo', c:'#f2f2f2', w:0.045}, punos:'#f2f2f2', anchoPuno:0.05,
    escudo:{v:'no'}, marca:{n:'adidas', c:'#fff', x:0.2, y:1.0}, numero:{c:'#f2f2f2'}},
  19811: {base:'#262f66', cuello:{tipo:'redondo', c:'#f2f2f2', w:0.03}, punos:'#262f66',
    escudo:{v:'no'}, marca:{n:'adidas', c:'#fff', x:0.2, y:1.0}, numero:{c:'#f2f2f2'}},
  19791: {larga:true, base:'#1c2148', cuello:{tipo:'redondo', c:'#1c2148', w:0.05}, punos:'#1c2148', anchoPuno:0.06,
    escudo:{v:'no'}, marca:{n:'adidas', c:'#fff', x:0.2, y:1.0}, numero:false},
  19781: {larga:true, base:'#1e2652', cuello:{tipo:'redondo', c:'#1e2652', w:0.04}, punos:'#1e2652', anchoPuno:0.06, escudo:{v:'no'}, numero:{c:'#f2f2f2'}},
  19771: {base:'#34457e', cuello:{tipo:'redondo', c:'#f2f2f2', w:0.03}, punos:'#34457e',
    escudo:{v:'no'}, marca:{n:'adidas', c:'#fff', x:0.2, y:1.0}, numero:{c:'#f2f2f2'}},
  // ---- 1980 / 1975 / 1913
  455660: {larga:true, base:'#3a4a80', cuello:{tipo:'redondo', c:'#1c2550', w:0.05}, punos:'#1c2550', anchoPuno:0.06,
    escudo:{v:'no'}, marca:{n:'adidas', c:'#fff', x:0.2, y:1.0}, numero:false},
  455659: {larga:true, base:'#1c2550', cuello:{tipo:'polo', c:'#f4f4f4', botones:'#f4f4f4', fondo:1.06, tapaHasta:0}, punos:'#f4f4f4', anchoPuno:0.06,
    escudo:{v:'monograma', c:'#1c2550', fondo:'#f4f4f4', x:0.18, y:0.9, h:0.2}, numero:false},
  236442: {larga:true, base:'#2a2d3a', cuello:{tipo:'polo', c:'#f0f0f0', botones:'#f0f0f0', fondo:1.06, tapaHasta:0}, punos:'#f0f0f0', anchoPuno:0.06, escudo:{v:'no'}, numero:{c:'#e8e8e8', n:'5'}},
  232626: {larga:true, base:'#e6d6ae', capas:[{t:'rayas', c:'#7a3428', n:7, w:0.32}, {t:'rayas', c:'#3e6a3a', n:7, w:0.18, off:0.5}], cuello:{tipo:'polo', c:'#e6d6ae'}, escudo:{v:'no'}, numero:false},

  // ---- 1909 a 1967 · las que no están en Football Kit Archive, redibujadas mirando las fotos de los libros de Cristian Minich
  // («El campeón del pueblo»). Los datos están en camisetas/historicas.json; el número es el año y un orden.
  19091: {larga:true, base:'#f1f0ea', capas:[{t:'rayas', c:'#86b4d8', n:7, w:0.5}], cuello:{tipo:'polo', molde:'camisa', c:'#f1f0ea', cordon:'#f4f1e6'}, escudo:{v:'no'}, numero:false},
  19191: {base:'#2b4684', cuello:{tipo:'polo', molde:'camisa', c:'#2b4684', botones:'#ece6d4', tapaHasta:0}, escudo:{v:'no'}, numero:false},
  19321: {larga:true, base:'#1f2f63', cuello:{tipo:'polo', molde:'camisa', c:'#1f2f63', cordon:'#f0ece0'}, escudo:{v:'no'}, numero:false},
  19322: {larga:true, tela:'punto', base:'#1c2130', cuello:{tipo:'polo', molde:'camisa', c:'#1c2130', botones:'#d9d4c4'}, punos:'#1c2130', escudo:{v:'monograma', c:'#ece8dc', sinAro:true, x:0.2, y:0.93, h:0.17}, numero:false},
  19351: {larga:true, base:'#2c4a88', cuello:{tipo:'polo', molde:'camisa', c:'#2c4a88', botones:'#ece6d4', tapaHasta:33}, escudo:{v:'no'}, numero:false},
  19371: {larga:true, base:'#f3f2ec', capas:[{t:'rayas', c:'#6aa3d3', n:1.9, w:0.47, off:0.45, zona:'cuerpo'}, {t:'rayas', c:'#6aa3d3', n:2.3, w:0.46, zona:'mangas'}], cuello:{tipo:'v', c:'#6aa3d3', w:0.02}, escudo:{v:'no'}, numero:false},
  19381: {base:'#2f4f8e', cuello:{tipo:'polo', molde:'camisa', c:'#2f4f8e', botones:'#ece6d4', tapaHasta:0}, escudo:{v:'no'}, numero:false},
  19421: {base:'#263f78', cuello:{tipo:'polo', molde:'camisa', c:'#263f78', botones:'#1a2c57', tapaHasta:0}, escudo:{v:'monograma', c:'#263f78', fondo:'#ece8dc', x:0.2, y:0.74, h:0.095}, numero:false},
  19441: {base:'#2b3c68', cuello:{tipo:'polo', molde:'camisa', c:'#2b3c68', botones:'#ece6d4', tapaHasta:0}, escudo:{v:'monograma', c:'#2b3c68', fondo:'#f0ede4', x:0.19, y:0.8, h:0.125}, numero:false},
  19442: {tela:'punto', base:'#262a50', cuello:{tipo:'redondo', c:'#20244a', w:0.03}, escudo:{v:'monograma', c:'#262a50', fondo:'#f0ede4', x:0.19, y:0.98, h:0.17}, numero:false},
  19501: {base:'#2c5a8c', cuello:{tipo:'polo', molde:'camisa', c:'#efece3', botones:'#efece3', tapaHasta:0}, escudo:{v:'monograma', c:'#2c5a8c', fondo:'#efece3', x:0.19, y:0.8, h:0.11}, numero:false},
  19531: {base:'#27385f', capas:[{t:'poligono', c:'#1d2b4c', p:BOLSILLO, soloFrente:true, zona:'cuerpo'}], cuello:{tipo:'polo', molde:'camisa', c:'#27385f', botones:'#141c33', tapaHasta:0},
    escudo:{v:'monograma', c:'#e8e4d8', sinAro:true, x:0.2, y:0.905, h:0.12}, numero:false},
  19541: {base:'#19233f', cuello:{tipo:'polo', molde:'camisa', c:'#19233f', botones:'#ece6d4', tapaHasta:0}, escudo:{v:'no'}, numero:{c:'#ece8dc'}},
  19571: {tela:'punto', base:'#191d40', cuello:{tipo:'polo', molde:'boton', c:'#f2f0ea', botones:false}, ribetePuno:'#f2f0ea', punos:'#191d40', escudo:{v:'monograma', c:'#191d40', fondo:'#f2f0ea', x:0.14, y:0.96, h:0.15}, numero:{c:'#f2f0ea'}},
  19601: {tela:'punto', base:'#17174a', cuello:{tipo:'polo', molde:'boton', c:'#f4f3ee', tapa:'#f4f3ee', botones:'#f4f3ee'}, punos:'#f4f3ee', anchoPuno:0.05, escudo:{v:'monograma', c:'#17174a', fondo:'#f4f3ee', x:0, y:0.905, h:0.17}, numero:{c:'#f4f3ee'}},
  19651: {larga:true, tela:'punto', base:'#2d4a7a', cuello:{tipo:'redondo', c:'#2a4572', w:0.036}, punos:'#2a4572', escudo:{v:'monograma', c:'#2d4a7a', fondo:'#f4f3ee', x:0.2, y:0.98, h:0.17}, numero:{c:'#f4f3ee'}},
  19671: {larga:true, tela:'punto', base:'#22254a', cuello:{tipo:'polo', c:'#1c1f40'}, punos:'#1c1f40', escudo:{v:'no'}, numero:{c:'#f4f3ee'}},
  // ---- 1976 · la de 1975 sin botones, redibujada con la foto del 5 a 2 a Gimnasia en el Gambarte (no está en el juego: va con las históricas)
  19761: {larga:true, base:'#1a2348', cuello:{tipo:'polo', c:'#f2f2ee', botones:false, tapaHasta:10}, punos:'#f2f2ee', anchoPuno:0.06, escudo:{v:'no'}, numero:{c:'#f2f2ee'}},
  // ---- agregadas con la segunda copia de la página (las fotos que faltaban)
  310304: {larga:true, base:'#4a3fb8', capas:[{t:'degradado', c:'#2a8fd8', desde:'arriba', hasta:0.7}, {t:'rombos', c:'#1a1a3a', tam:0.05, y0:1.0, y1:1.3, alfa:0.6}], cuello:{tipo:'redondo', c:'#1a1a3a'},
    escudo:{v:'blanco', h:0.14}, marca:{n:'adidas', c:'#fff', tiras:false, x:-0.2, y:0.93}, sponsor:{n:'uno', fondo:'#4a8fd6', borde:'#fff', ancho:0.38, y:0.68, sub:false}, numero:{c:'#fff', n:'1'}},
  310306: {base:'#1c2342', capas:[{t:'rombos', c:'#f0f0f0', tam:0.047, y0:0.97, y1:1.3, estirar:2.2}], cuello:{tipo:'v', c:'#f0f0f0'}, escudo:{v:'blanco', y:0.9, h:0.16},
    marca:{n:'adidas', c:'#fff', tiras:false, soloTexto:true, x:-0.14, y:0.93}, sponsor:{n:'uno', estilo:'diario', mono:true, c:'#e8e8e8', ancho:0.4, y:0.66}},
  // ---- 1999-00 · Kappa · UNO
  536572: {base:'#f2f2f2', cuello:{tipo:'polo', c:'#f2f2f2', ribete:'#1d2a5e'}, punos:'#f2f2f2', ribetePuno:'#1d2a5e', escudo:{v:'color', c:'#1d2a5e', h:0.15},
    marca:{n:'kappa', c:'#1d2a5e', tam:1.35, cinta:'#1d2a5e', cintaLetra:'#f2f2f2'}, sponsor:{n:'uno', estilo:'diario', ancho:0.38, y:0.7}, numero:{c:'#1d2a5e'}},
  536573: {larga:true, base:'#1b2350', capas:[{t:'raglan', c:'#fff', w:0.006}], cuello:{tipo:'polo', c:'#f2f2f2'}, punos:'#cfd3dc', escudo:{v:'blanco', h:0.15},
    marca:{n:'kappa', c:'#f07a8a', cinta:'#111', cintaLetra:'#f2f2f2'}, sponsor:{n:'uno', estilo:'diario', ancho:0.38, y:0.7}},
  // ---- 2000-01 · Olan · UNO (la azul de la foto tiene el logo de Megal)
  235130: {larga:true, base:'#1c2342', capas:[{t:'poligono', c:'#efe6cc', p:[[0.45,0.96],[0.38,0.92],[0.31,0.72],[0.31,0.5],[0.36,0.36],[0.45,0.28]]},
      {t:'poligono', c:'#efe6cc', p:[[-0.45,0.96],[-0.38,0.92],[-0.31,0.72],[-0.31,0.5],[-0.36,0.36],[-0.45,0.28]]}, {t:'raglan', c:'#efe6cc', w:0.006}],
    cuello:{tipo:'v', c:'#f4f4f4', fondo:1.06}, punos:'#efe6cc', anchoPuno:0.06, escudo:{v:'actual'},
    marca:{n:'megal', c:'#fff', x:-0.2, y:1.0}, sponsor:{n:'uno', estilo:'diario', ancho:0.42, y:0.72}},
  463496: {base:'#232c66', cuello:{tipo:'redondo', c:'#eaeaea'}, escudo:{v:'actual', aro:'estrellas', c:'#fff', h:0.13}, marca:{txt:'olan', c:'#fff', x:-0.2, y:1.0, italica:true},
    sponsor:{n:'uno', estilo:'diario', ancho:0.4, y:0.72}},
  467185: {base:'#f4f4f4', cuello:{tipo:'redondo', c:'#21318a', w:0.05}, escudo:{v:'color', c:'#21318a', aro:'estrellas', h:0.13}, marca:{txt:'olan', c:'#21318a', x:-0.2, y:1.0, italica:true},
    sponsor:{n:'uno', estilo:'diario', ancho:0.4, y:0.72}, numero:{c:'#21318a'}},
  // ---- 2001-02 · Dana · UNO (cuello polo abierto, costura ranglan y la bandera bajo el escudo)
  487812: {base:'#d8312c', capas:[{t:'hombros', c:'#c02a26', y:1.12, zona:'mangas'}, {t:'raglan', c:'#fff', w:0.007}], cuello:{tipo:'polo', c:'#1d2a5e', ribete:'#fff', abierto:true},
    punos:'#1d2a5e', ribetePuno:'#fff', escudo:{v:'blanco', c:'#fff'},
    marca:{n:'dana', c:'#d6302a', fondo:'#fff'}, sponsor:{n:'uno', estilo:'diario', ancho:0.42, y:0.66}, sponsors:[{n:'bandera', x:0.2, y:0.9, ancho:0.085, chico:true}]},
  487813: {base:'#f4f4f4', capas:[{t:'raglan', c:'#1d2a5e', w:0.007}], cuello:{tipo:'polo', c:'#1d2a5e', ribete:'#fff', abierto:true}, punos:'#1d2a5e', ribetePuno:'#fff', escudo:{v:'color', c:'#1d2a5e'},
    marca:{n:'dana', c:'#1d2a5e', fondo:'#fff'}, sponsor:{n:'uno', estilo:'diario', ancho:0.42, y:0.66}, sponsors:[{n:'bandera', x:0.2, y:0.9, ancho:0.085, chico:true}], numero:{c:'#1d2a5e'}},
  487814: {base:'#1d2a5e', capas:[{t:'raglan', c:'#fff', w:0.007}], cuello:{tipo:'polo', c:'#f4f4f4', ribete:'#1d2a5e', abierto:true}, punos:'#f4f4f4', ribetePuno:'#fff', escudo:{v:'blanco', c:'#fff'},
    marca:{n:'dana', c:'#d6302a', fondo:'#fff'}, sponsor:{n:'uno', estilo:'diario', ancho:0.42, y:0.66}, sponsors:[{n:'bandera', x:0.2, y:0.9, ancho:0.085, chico:true}]},
  // ---- 2002-03 · Acrom · Mitre (cadena de farmacias)
  463495: {base:'#1f2a55', cuello:{tipo:'redondo', c:'#efe6cc'}, punos:'#efe6cc', escudo:{v:'blanco', c:'#fff'}, marca:{txt:'ACROM', c:'#fff', x:-0.2, y:0.92},
    sponsor:{n:'farmacias', c:'#fff', y:0.72, ancho:0.38}, sponsors:[{txt:'ACROM', c:'#fff', manga:true, ancho:0.1, alto:0.03}]},
  535319: {base:'#f2efe6', capas:[{t:'trazo', c:'#d8d2c2', w:0.008, lineas:[[[-0.12,1.0],[-0.18,0.6],[-0.2,0.2]], [[0.12,1.0],[0.18,0.6],[0.2,0.2]]]}], cuello:{tipo:'v', c:'#1d2a5e', w:0.05}, escudo:{v:'actual'},
    marca:{txt:'ACROM', c:'#1d2a5e', x:-0.2, y:0.96}, sponsor:{n:'farmacias', c:'#22327a', y:0.74, ancho:0.38}, numero:{c:'#1d2a5e'}},
  535320: {base:'#f4f4f4', cuello:{tipo:'redondo', c:'#9ab0cc'}, punos:'#9ab0cc', escudo:{v:'actual'}, marca:{txt:'ACROM', c:'#111', x:-0.2, y:0.96},
    sponsor:{n:'farmacias', c:'#111', y:0.7, ancho:0.38}, numero:{c:'#1d2a5e'}},
  // ---- 2003-04 · Reusch · UNO
  535316: {larga:true, base:'#f2f0ea', cuello:{tipo:'redondo', c:'#1d2a5e', w:0.03}, punos:'#1d2a5e', anchoPuno:0.06, escudo:{v:'actual'},
    marca:{n:'reusch', c:'#1d2a5e', x:0, y:1.12}, sponsor:{n:'uno', estilo:'diario', ancho:0.38, y:0.72}, numero:{c:'#1d2a5e'}},
  // ---- 2004-05 / 2005-06 · Sport 2000
  235131: {larga:true, base:'#16181f', capas:[{t:'trazo', c:'#e8e8e8', w:0.006, lineas:[[[-0.37,0.92],[-0.33,0.6],[-0.31,0.08]], [[0.37,0.92],[0.33,0.6],[0.31,0.08]]]},
      {t:'borde', c:'#8a2030', w:0.03},
      {t:'borde', c:'#2f9a46', w:0.012, d:0.03}],
    cuello:{tipo:'v', c:'#f2f2f2', fondo:1.1, ribete:'#111'}, punos:'#f2f2f2', anchoPuno:0.05,
    escudo:{v:'blanco', c:'#fff', x:0.2, y:1.0}, marca:{txt:'SPORT 2000', c:'#fff', x:-0.17, y:0.98, ancho:0.2, alto:0.035, italica:true, rotar:-55},
    sponsor:{txt:'IBUTENK', n:'', c:'#fff', y:0.74, ancho:0.32, alto:0.07, fuente:'Georgia, serif'},
    sponsors:[{txt:'Analgésico', c:'#fff', y:0.66, ancho:0.1, alto:0.025, fuente:INTER, peso:500}, {n:'telekino', y:0.42}, {txt:'SPORT 2000', c:'#fff', manga:true, ancho:0.12, alto:0.025, italica:true}]},
  168078: {base:'#241a2c', capas:[{t:'poligono', c:'#160f1c', p:[[-0.45,0.3],[-0.2,0.18],[0,0.25],[0.2,0.18],[0.45,0.3],[0.45,-0.1],[-0.45,-0.1]]},
      {t:'trazo', c:'#d8d8d8', w:0.006, lineas:[[[-0.41,0.3],[-0.2,0.18],[0,0.25],[0.2,0.18],[0.41,0.3]]]}], cuello:{tipo:'v', c:'#f2f2f2', w:0.02, fondo:1.18}, punos:'#f2f2f2',
    escudo:{v:'blanco', c:'#dddddd', x:0, y:1.03}, marca:{txt:'SPORT 2000', c:'#fff', x:0, y:1.13, ancho:0.12, alto:0.025}, sponsor:{n:'uno', estilo:'diario2', ancho:0.36, y:0.74},
    sponsors:[{txt:'IBUTENK', c:'#fff', manga:true, lado:'izq', alto:0.04}, {n:'telekino', c:'#fff', manga:true, lado:'der'}]},
  544336: {base:'#e6eef4', capas:[{t:'raglan', c:'#1d2a5e', w:0.03}, {t:'poligono', c:'#1d2a5e', p:PANEL_BAJO(1)}, {t:'poligono', c:'#1d2a5e', p:PANEL_BAJO(-1)}],
    cuello:{tipo:'polo', c:'#1d2a5e', abierto:true, fondo:1.16}, punos:'#1d2a5e', escudo:{v:'actual', x:0, y:1.0}, marca:{txt:'SPORT 2000', c:'#1d2a5e', x:0, y:1.1, ancho:0.12, alto:0.025},
    sponsor:{n:'uno', estilo:'diario2', fondo:'#9aa2e4', ancho:0.36, y:0.72},
    sponsors:[{n:'telekino', manga:true, lado:'izq'}, {txt:'IBUTENK', c:'#1d2a5e', manga:true, lado:'der', alto:0.04}], numero:{c:'#1d2a5e'}},
  // ---- 2006-07 · Kappa · UNO (costuras en contraste)
  53164: {base:'#f0f0f0', capas:[{t:'raglan', c:'#8a8a8a', w:0.006}, {t:'trazo', c:'#8a8a8a', w:0.006, lineas:COSTURAS}], cuello:{tipo:'redondo', c:'#8a8a8a', w:0.02},
    escudo:{v:'actual'}, marca:{n:'kappa', c:'#1d2a5e', texto:true}, sponsor:{n:'uno', estilo:'diario2', ancho:0.36, y:0.72}, numero:{c:'#1d2a5e'}},
  53165: {base:'#141b33', capas:[{t:'raglan', c:'#4a5680', w:0.006}, {t:'trazo', c:'#4a5680', w:0.006, lineas:COSTURAS}], cuello:{tipo:'redondo', c:'#4a5680', w:0.02},
    escudo:{v:'actual'}, marca:{n:'kappa', c:'#fff', texto:true}, sponsor:{n:'uno', estilo:'diario2', ancho:0.36, y:0.72}, sponsors:[{n:'telekino', c:'#fff', manga:true, lado:'izq'}]},
  // ---- 2016 · Culmen · Andesmar
  168080: {base:'#f4f4f4', capas:[{t:'poligono', c:'#1d2441', p:PANEL_BAJO(1)}, {t:'poligono', c:'#1d2441', p:PANEL_BAJO(-1)}], cuello:{tipo:'polo', c:'#1d2441'}, punos:'#1d2441', anchoPuno:0.06, escudo:{v:'actual'},
    marca:{n:'culmen', c:'#1d2441'}, sponsor:{n:'andesmar', c:'#1d2441', y:0.78}, sponsors:[{n:'mendoza-espiritu', c:'#1d2441', y:0.56}, {n:'casino', c:'#1d2441', y:0.3}], numero:{c:'#1d2441'}},
  235132: {base:'#f5781f', cuello:{tipo:'polo', c:'#f5781f', ribete:'#e06810'}, escudo:{v:'actual'}, marca:{n:'culmen', c:'#1d2441'},
    sponsor:{n:'andesmar', c:'#1d2441', y:0.78}, sponsors:[{n:'mendoza-espiritu', c:'#1d2441', y:0.56}, {n:'casino', c:'#1d2441', y:0.3}], numero:{c:'#1d2441'}},
  235133: {base:'#3a4a6a', cuello:{tipo:'polo', c:'#3a4a6a', ribete:'#fff'}, escudo:{v:'actual'}, marca:{n:'culmen', c:'#fff'},
    sponsor:{n:'andesmar', c:'#fff', y:0.78}, sponsors:[{n:'mendoza-espiritu', c:'#fff', y:0.56}, {n:'casino', c:'#fff', y:0.3}]},
};

// ---- el corte y la tela, según la época (ver MOLDES en js/camiseta-moldes.js y TELAS en js/camiseta3d.js)
// Las que no están en ninguna lista son de 2007 en adelante: entalladas, de malla. Una ficha puede traer su propio corte o tela.
const EPOCAS = [
  [{corte:'ochentas', tela:'algodon', etiqueta:null}, [232626, 236442, 455659]], // 1913 y 1975, de camisa
  [{corte:'ochentas', tela:'algodon', etiqueta:null}, [19091, 19191, 19321, 19322, 19351, 19381, 19421, 19441, 19442, 19501, 19531, 19541, 19571, 19601, 19651, 19671, 19761]],
  [{corte:'ochentas', tela:'punto'}, [455660, 455642, 232624, 19861, 19862, 19771, 19781, 19791, 19811, 19821, 19822, 19871, 19872]],
  [{corte:'ancha', tela:'brillo'}, [19921, 19901, 19891, 19881, 19882, 232625, 537042, 537043, 537480, 536601, 536570, 536597, 536598, 537046, 537044, 537045, 310304, 310305, 310306, 536572, 536573]],
  [{corte:'ancha', tela:'malla'}, [235130, 463496, 467185, 487812, 487813, 487814, 463495, 535319, 535320, 463494, 535316, 235131, 168078, 544336, 53164, 53165]],
];
for(const [id, f] of Object.entries(D)){
  const e = EPOCAS.find(([, ids])=>ids.includes(+id));
  D[id] = {id:+id, ...(e ? e[0] : {corte:'entallada', tela:'malla', moderna:true}), ...f};
}
export default D;

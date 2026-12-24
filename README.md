# la-catedral

Estadio Bautista Gargantini en 3D (HTML + Three.js, sin build). Se sirve la carpeta con cualquier servidor estático.

## Estructura

- `index.html`: la portada "La Catedral" (`css/catedral.css`, `css/portada.css`): la foto de la tribuna, de día o de noche, con el título detrás de las torres (`js/portada.js`; la máscara `portada-frente*.webp` sale de `scripts/mascara-portada.js`), los juegos de hoy con su estado y el ranking (`js/hoy.js`), la percha con todas las camisetas (`js/percha.js`) y el plano del estadio (`js/plano.js`, con las capturas de `vistas/`).
- `camisetas.html`: todas las camisetas en grilla, con filtros y la ficha en 3D al lado de la foto de verdad (`js/camisetas.js`, `css/camisetas.css`); `camisetas.html#c<id>` abre una. El catálogo que comparte con la portada está en `js/catalogo.js`.
- `juegos.html`: los juegos, el ranking general de la semana, el campeón de la semana pasada, tu podio si estuviste (con un pop-up la primera vez y una imagen 1080x1920 para compartir) y la tabla de campeones (`supabase/campeones.sql`).
- `estadio.html`: la página del estadio en 3D; carga `css/estilo.css` y `js/main.js`.
- `js/main.js`: importa los módulos en orden; cada uno arma su parte de la escena al cargarse.
  - `nucleo.js` (renderer, escena, cámara, utilidades), `materiales.js`, `texturas.js` (desgaste y reflejos de los materiales del estadio), `escudo.js` (imagen embebida)
  - `cielo.js`, `entorno.js` (suelo, calles, ciudad, muro), `cancha.js`
  - `tribunas.js` (`buildStand` y texturas pintadas) y una por tribuna: `oeste.js`, `este.js`, `sur.js`, `norte.js`
  - `playon.js`, `canchas.js`, `tunel.js` (túnel, vestuarios y zonas caminables), `paisaje.js` (torres, árboles, cordillera)
  - `frente.js` (frente sobre Boulogne Sur Mer), `tipas.js` (fondo de la Platea Oeste sobre Av. de las Tipas) y `callecita.js` (la callecita del sur, su alambrado y el fondo de la Popular Sur), armados por tramos según Street View
  - `hora.js` (ciclo día/noche) e `interaccion.js` (cámara, interfaz, puntero, movimiento y bucle)
- `vendor/three/`: Three.js 0.170.0 (build minificado, `OrbitControls` y `BufferGeometryUtils`, con su licencia MIT), copiado del paquete de npm para no depender de un CDN.
- `grilla.html`: La grilla leprosa (3x3 con pistas cruzadas, 9 intentos). Usa los datos de `copa-datos.js`; la grilla del día sale de una semilla con la fecha en hora argentina (`grilla.html?practica` para una al azar). Puntos según cuántos jugadores cumplen cada casillero. Guarda en `localStorage` (`lepra.grilla`), tiene ranking en Supabase (`supabase/grilla.sql`) y suma al ranking general de la semana.
- `anio.html`: ¿De qué año es? (4 jugadores que coinciden en un único año, un solo intento: 10 puntos si acertás, 0 si no). Usa `copa-datos.js` (temporadas 2010 en adelante), semilla con la fecha argentina, `anio.html?practica` para uno al azar. Guarda en `localStorage` (`lepra.anio`, `lepra.anioarm`), tiene ranking en Supabase (`supabase/anio.sql`) y suma al ranking general de la semana.
- `quien.html`: ¿Quién es? (un jugador misterioso por día, 6 intentos con pistas progresivas). Mismo esquema de datos, rachas y ranking.
- `camiseta.html`: ¿De qué año es la camiseta? (una camiseta de la Lepra por día, en 3D, 5 intentos para adivinar la temporada, sin pistas de año (solo "no es") y, antes del último intento, la pista del torneo). Mismo esquema de semilla, rachas, ranking (`supabase/camiseta.sql`) y ranking general; `camiseta.html?practica` para una al azar. Guarda en `localStorage` (`lepra.camiseta`, `lepra.camisetaarm`).
  - `camisetas/camisetas.json` y las fotos `camisetas/<id>.webp` salen de `scripts/camisetas.py`, que lee la página del club en Football Kit Archive guardada desde el navegador (.mhtml). Las camisetas sin foto o cuya foto deja ver el año (`fuera`) no entran.
  - `camisetas/disenos.js`: la ficha de cada camiseta para el 3D (colores, dibujo, cuello, escudo, marca, sponsors), armada a mano mirando las fotos. Una camiseta nueva entra al juego cuando tiene ficha.
  - `js/camiseta3d.js`: el visor 3D (Three.js): la tela pintada en canvas (frente, espalda y mangas) a partir de la ficha. `larga: true` en la ficha la hace de manga larga y la lista `EPOCAS` de `disenos.js` dice el corte y la tela de cada una. Los logos de marcas y sponsors están redibujados; una ficha puede usar una imagen propia con `img`.
  - La prenda es tela simulada, como en la página de la Bombonera: `js/camiseta-moldes.js` tiene los moldes de costura en centímetros (corte y escote de cada época), `node scripts/camisetas/coser.mjs` los cose sobre un maniquí y guarda las mallas en `camisetas/moldes/` (un minuto por molde; hay que volver a correrlo si cambia una medida) y `js/camiseta-tela.js` la ilumina con luz de estudio, que se va afinando mientras está quieta.
  - `camisetas/3d/`: la foto de frente de cada camiseta 3D, para `camisetas.html`, la portada y los equipos sin WebGL. Al cambiar una ficha hay que rehacerla: `node scripts/camisetas/taller.mjs` y abrir `http://localhost:8147/scripts/camisetas/taller.html?solo=<id>` (sin `solo`, todas).
- `js/reloj.js`: el reloj de los juegos del día, para que no haya tiempo de googlear. Las pistas (`data-juego`) quedan tapadas hasta tocar Empezar y el vencimiento se guarda con la partida (`fin`), así que salir o recargar no lo frena. ¿De qué año es?: 45 s en total. ¿Quién es?: 30 s por intento. Escudo: 20 s por intento. Camiseta: 40 s el primero y 25 s los demás. Grilla: 2 minutos en total. La práctica y la Copa van sin reloj. Los tiempos están en la constante `SEG` de cada página.
- `copa.html` + `copa-datos.js`: el juego de la Copa; `scripts/generar-copa-datos.mjs` genera los datos.
  - Cada partida sale de una semilla (planteles en orden y Copa). Modos: libre, Copa del Día (`copa.html?dia`, semilla de la fecha en hora argentina, una por día y en Difícil) y desafío (`copa.html?d=CÓDIGO&r=ronda&m=media[&h=1]`, el link de "Desafiá a un amigo").
  - Estadísticas, rachas, mejor once y la Copa del Día en curso se guardan en `localStorage` (claves `lepra.*`).
  - Ranking de la Copa del Día (hoy y semana) y datos de la comunidad en Supabase: ver `supabase/`.

Los módulos respetan el orden original: cada uno solo importa de los anteriores.

# Rankings de los juegos (Supabase)

Proyecto `La Catedral` (región sa-east-1). Las tablas están cerradas (RLS sin políticas y sin permisos para `anon` ni `authenticated`): todo el acceso pasa por funciones que las páginas llaman por `/rest/v1/rpc/`. La clave que usan las páginas es la publicable (es pública por diseño).

## Con cuenta de Google, de X o solo con apodo (`cuentas.sql` + `apodo-sin-cuenta.sql` + `arroba-x.sql`)

Se entra a los rankings de dos formas (`js/cuenta.js`): con cuenta, de Google o de X (aparece con ✓, columna `cuenta`) o solo con apodo, atado al navegador (`p_device` + `p_apodo`). Cada cuenta tiene un apodo (tabla `perfiles`), que se usa en los dos juegos. Al iniciar sesión, `vincular_dispositivo(p_device)` pasa a la cuenta lo jugado con apodo en ese navegador (si la cuenta ya tenía resultado ese día, el del navegador se descarta). Las funciones de envío y de ranking de abajo aceptan además `p_device` (y `p_apodo` para enviar sin sesión).

El inicio de sesión usa el botón propio de Google (Google Identity Services, ID de cliente en `js/cuenta.js`) y `signInWithIdToken`: la ventana de Google muestra el nombre de la app y la dirección de la página, no la de Supabase. Si ese botón no carga, queda el inicio de sesión por redirección de Supabase.

- `mi_perfil()`, `guardar_apodo(p_apodo)`: el apodo de la cuenta (pasa por el mismo filtro que antes). Con `apodo-fijo.sql` el apodo se elige una sola vez: si la cuenta ya tiene uno, `guardar_apodo` tira `apodo fijo` y no cambia nada.
- Cuentas de X (`arroba-x.sql`, aplicar después de `apodo-fijo.sql`): el apodo es `@` y el usuario de X. Lo pone `mi_perfil()` con lo que guardó Supabase al entrar (`auth.identities`) y lo actualiza si cambia, así que sale en todos los rankings y en el álbum sin tocar las otras funciones. Nadie puede escribirse un `@` a mano, porque `limpiar_apodo` no lo acepta. Si el @ no pasa el filtro de palabras, la cuenta elige un apodo. Si alguien entra con Google y después con X con el mismo mail, Supabase lo toma como la misma cuenta y pasa a verse el @.
- Copa del Día: `copa_enviar(...)`, `copa_ranking_dia(p_dia)`, `copa_ranking_semana()`, `copa_resumen_dia(p_dia)`.
- ¿Quién es?: `quien_enviar(p_dia, p_intentos, p_ok, p_filas, p_ids)`, `quien_ranking_dia(p_dia)`, `quien_ranking_semana()`, `quien_resumen_dia(p_dia)`. Semana: 6 puntos si lo sacás al primer intento, 1 al sexto, 0 si no salió.
- General (`ranking-general.sql`): `general_ranking_semana(p_device)` suma los dos juegos de la semana, hasta 10 puntos por juego y por día (¿Quién es?: 10/8/6/4/3/2 según el intento; Copa: campeón 10, final 7, semi 5, cuartos 3, octavos 2, 16avos 1). Se ve en la pestaña General del ranking de cada juego.
- La grilla leprosa (`grilla.sql`, aplicar después de `ranking-general.sql`): tabla `grilla_dia` y `grilla_enviar(p_dia, p_celdas, p_errores, p_ids, p_device, p_apodo)`, `grilla_ranking_dia`, `grilla_ranking_semana`, `grilla_resumen_dia`. El servidor recibe los puntos de cada casillero (0, 6, 12, 20 o 30) y recalcula el total (+30 si están los 9). Además cambia `general_ranking_semana` (ahora devuelve la columna `grilla`: 1 punto por casillero lleno y 1 más si está completa, hasta 10 por día) y amplía `vincular_dispositivo` y `mis_resultados`. Hay que aplicarlo antes de publicar las páginas nuevas.
- ¿De qué año es? (`anio.sql`, aplicar después de `grilla.sql`): tabla `anio_dia` y `anio_enviar(p_dia, p_ok, p_anio, p_device, p_apodo)`, `anio_ranking_dia`, `anio_ranking_semana`, `anio_resumen_dia`. Un intento por día: 10 puntos si acertó, 0 si no (el servidor no conoce los planteles, confía en `p_ok` como el resto). Además cambia `general_ranking_semana` (nueva columna `anio`: 10 por día acertado) y amplía `vincular_dispositivo` y `mis_resultados`. Hay que aplicarlo antes de publicar `anio.html` con el ranking.
- ¿De qué año es? desde 1913 (`anio-historia.sql`, aplicar después de `anio.sql`): `anio_enviar` y la tabla aceptan años desde 1913 en vez de 2008. Hay que aplicarlo antes de la fecha `DESDE` de `js/jugadores.js`.
- Campeones (`campeones.sql`, aplicar después de `anio.sql`): tablas `campeones_cerradas` y `campeones_semana` con el podio (puesto 1 a 3, con empates entran todos) del ranking general de cada semana. `campeones(p_device)` guarda las semanas cerradas que falten y devuelve todos los podios (`yo` marca los tuyos, `jugador` es un id opaco para contar títulos, `jugadores` cuántos jugaron esa semana). La semana cierra el domingo a la medianoche, con 15 minutos de gracia: desde el lunes a las 00:15 se guarda el podio (antes se devuelve en vivo con `provisorio = true`). Un resultado del domingo que llegue más tarde cuenta para el ranking de ese día pero no cambia el podio. Los cálculos de puntos pasan a `general_puntos_semana(p_lunes)` (interna), que también usa `general_ranking_semana`, así el podio guardado sale igual que el ranking que se vio. `vincular_dispositivo` además ata a la cuenta los podios ganados con apodo en ese navegador.
- Rankings completos (`ranking-completo.sql`, aplicar después de `campeones.sql`): los `*_ranking_dia` y `*_ranking_semana` de cada juego dejan de cortar en los 20 primeros y devuelven a todos. Las páginas muestran los 10 primeros y tu puesto, y el resto en "Ver todo el ranking" (`js/ranking.js`).
- ¿De quién es el escudo? (`escudo.sql`, aplicar después de `ranking-completo.sql`): tabla `escudo_dia` y `escudo_enviar(p_dia, p_intentos, p_ok, p_ids, p_device, p_apodo)`, `escudo_ranking_dia`, `escudo_ranking_semana`, `escudo_resumen_dia`. Seis intentos: 10/8/6/4/3/2 puntos según el intento, 0 si no salió (rendirse cuenta como 6 intentos sin acertar). Además vuelve a crear `general_puntos_semana`, `general_ranking_semana` y `campeones` con la columna `escudo` (y se la agrega a `campeones_semana`), y amplía `vincular_dispositivo` y `mis_resultados`. Hay que aplicarlo antes de publicar `escudo.html`.
- ¿De qué año es la camiseta? (`camiseta.sql`, aplicar después de `escudo.sql`): tabla `camiseta_dia` y `camiseta_enviar(p_dia, p_intentos, p_ok, p_temps, p_device, p_apodo)`, `camiseta_ranking_dia`, `camiseta_ranking_semana`, `camiseta_resumen_dia`. Cinco intentos: 10/8/6/4/2 puntos según el intento, 0 si no salió (rendirse cuenta como 5 intentos sin acertar); `p_temps` son las temporadas probadas ('1995-96', '2024'). Además vuelve a crear `general_puntos_semana`, `general_ranking_semana` y `campeones` con la columna `camiseta` (y se la agrega a `campeones_semana`), y amplía `vincular_dispositivo` y `mis_resultados`. Hay que aplicarlo antes de publicar `camiseta.html`.
- Intentos perdidos por tiempo (`js/reloj.js`): se mandan con un valor reservado, sin cambios en la base. Id 0 en `quien_dia` y `escudo_dia`, temporada '0000' en `camiseta_dia` y año 2100 en `anio_dia`.
- `mis_resultados()`: los resultados de la cuenta, para tener la misma racha en todos los dispositivos.
- Partidas de prueba (`control-red.sql`, aplicar después de `camiseta.sql` y `album.sql`): para que no se pueda jugar el del día sin cuenta en otro navegador (o en incógnito) y después con la cuenta sabiendo la respuesta. Al tocar Empezar (`js/reloj.js`) cada juego llama a `partida_empezar(p_juego)`; el código del navegador va en el encabezado `x-lepra-device`, que `js/cuenta.js` pone en todas las llamadas. Se guarda en `partidas` (una semana) con un md5 de la IP (en IPv6, de los primeros 64 bits) con el día y la clave de `secreto`, y en `dispositivos` el primer día de cada navegador y la última cuenta que jugó con sesión desde ahí. Un disparador en `quien_dia`, `grilla_dia`, `anio_dia`, `escudo_dia` y `camiseta_dia` manda a `fuera_ranking` el resultado (con cuenta o con apodo) si ese día, en ese juego y desde la misma conexión, antes de que empezara este navegador (o la cuenta), empezó otro que apareció ese mismo día y no es de otra cuenta. El envío devuelve entonces `puesto` null y la página avisa que no suma; `mis_resultados` lo sigue devolviendo (racha) y `juegos_hoy` lo cuenta para el sobre del álbum. Rige desde que se aplicó: el primer día de los navegadores que ya habían jugado con apodo sale de sus resultados. La Copa no tiene Empezar y queda afuera.

- El álbum de figuritas (`album.sql` y después `figuritas.sql`): ver «El álbum de figuritas», más abajo.

Enviar, el perfil y `mis_resultados` solo los puede usar `authenticated`; los rankings y resúmenes, cualquiera. Un resultado por día y por cuenta (no se pisa).

### Configurar el inicio de sesión con Google

1. **Google Cloud Console** (console.cloud.google.com), en un proyecto nuevo o uno tuyo:
   - *APIs y servicios → Pantalla de consentimiento de OAuth* (o *Google Auth Platform → Branding*): tipo **Externo**, nombre "La Catedral en 3D", tu mail de soporte, logo opcional. Alcances: solo los básicos (`email`, `profile`, `openid`), que no necesitan verificación. Después, en *Público*, tocá **Publicar app** (si queda "en prueba", solo pueden entrar los usuarios de prueba que cargues).
   - *Credenciales → Crear credenciales → ID de cliente de OAuth*, tipo **Aplicación web**:
     - Orígenes de JavaScript autorizados: `https://lacatedralazul.com.ar` y `https://www.lacatedralazul.com.ar` (y `http://localhost:8138` para probar en la compu)
     - URI de redireccionamiento autorizados: `https://czlxunxehmzmhklqhyaf.supabase.co/auth/v1/callback`
   - Copiá el **ID de cliente** y el **Secreto del cliente**.
2. **Supabase → Authentication → Sign In / Providers → Google**: activalo y pegá el ID y el secreto. Guardá.
3. **Supabase → Authentication → URL Configuration**:
   - Site URL: `https://lacatedralazul.com.ar/juegos.html`
   - Redirect URLs: `https://lacatedralazul.com.ar/**` y, para probar en la compu, `http://localhost:8137/**` y `http://localhost:8138/**`.

En la pantalla de Google va a figurar la dirección `czlxunxehmzmhklqhyaf.supabase.co`; para que diga otra cosa hace falta un dominio propio en Supabase (es pago).

### Configurar el inicio de sesión con X

Hay que hacerlo antes de publicar las páginas con el botón de X; si no, el botón lleva a una página de error de Supabase.

1. **Consola de desarrolladores de X** (console.x.com), en un proyecto con su app:
   - En la app, *User authentication settings*: tipo **Web App**, permisos de lectura (**Read**) y **Request email from users** prendido. No hacen falta permisos para publicar.
   - Callback URL: `https://czlxunxehmzmhklqhyaf.supabase.co/auth/v1/callback`
   - Website URL: `https://lacatedralazul.com.ar`; términos: `https://lacatedralazul.com.ar/terminos.html`; privacidad: `https://lacatedralazul.com.ar/privacidad.html`
   - Copiá el **Client ID** y el **Client Secret** de OAuth 2.0 (no son la API Key ni su secreto).
   - La API de X se paga por uso, con crédito cargado de antemano: cada ingreso con X lee el perfil una vez. Conviene poner un tope de gasto. Sin crédito, el ingreso con X falla; el de Google sigue andando.
2. **Supabase → Authentication → Sign In / Providers → X / Twitter (OAuth 2.0)** (no la vieja, OAuth 1.0a): activalo, pegá el ID y el secreto, y dejá que entren cuentas sin mail (**Allow users without an email**), porque hay cuentas de X que sólo tienen teléfono.
3. Las direcciones de *URL Configuration* son las mismas que para Google.

## El álbum de figuritas (`album.sql` + `figuritas.sql`)

Se aplican en ese orden, después de `cuentas.sql` y de los seis juegos: `album.sql` usa `perfiles`, `hoy_ar()` y las tablas `*_dia`. `album.sql` crea las tablas y las funciones, y corre una sola vez: para cambiar una función que ya está en la base hay que usar `create or replace`. `figuritas.sql` carga el catálogo y se puede correr las veces que haga falta.

- Tablas: `figuritas` (el catálogo), `albumes` (sobres, días seguidos y código de invitación de cada cuenta), `tengo` (las figuritas de cada uno), `pedidos` (los cambios, esperando o hechos) y `premios` (los sobres ganados, uno por fila). Están cerradas, como las de los juegos.
- Todas las funciones que usa la página piden cuenta, de Google o de X, y apodo; con apodo solo no se puede juntar. Son `mi_album()`, `abrir_sobre()`, `pegar(p_figuritas)`, `canjear(p_figurita)`, `publicar_cambio(p_ofrece, p_busca, p_cualquiera)`, `cancelar_cambio(p_id)`, `ver_cambios()`, `ver_premios(p_ids)` y `aceptar_invitacion(p_codigo)`. Qué hace cada una está al principio de `album.sql`.
- Los sobres los sortea el servidor: dos por día, que se juntan hasta seis, y aparte los ganados (los seis juegos del día, siete días seguidos, el primer cambio del día y las invitaciones), que no vencen.
- `figuritas.sql` lo escribe `node scripts/generar-album.mjs` junto con `datos/album.json`: no se edita a mano, y hay que ejecutarlo cada vez que cambia el álbum. Las que ya no están quedan con `fuera = true`: no salen más, pero quien las tiene las conserva.
- Si cambia lo que se guarda o lo que ven los demás, hay que actualizar `privacidad.html`.

## Por dispositivo (`ranking.sql`, retirado)

El esquema original: el ranking de la Copa del Día por navegador, sin cuenta. De ahí siguen en uso la tabla `copa_dia`, `hoy_ar()` y `limpiar_apodo()`; sus funciones públicas (`enviar_resultado`, `ranking_dia`, `ranking_semana`, `resumen_dia`, `puesto_dia`) se borraron con `borrar-ranking-por-dispositivo.sql`. La columna `device` de `copa_dia` quedó (vacía en los resultados nuevos).

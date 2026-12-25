// Las imágenes que salen al compartir un link (1200×630): portada-og.jpg, la portada de noche, sin botones y con el título más grande,
// y og/*.jpg, las de los juegos y el estadio, dibujadas en scripts/og/tarjetas.html sobre fotos de archivo.
// De la misma página salen las fotos de las entradas, entradas/*.jpg (quien-foto, quien-tapado, copa-foto…).
// Uso: con el sitio servido en localhost:8123 y Playwright instalado, node scripts/toma-og.js [portada juegos copa…] (sin nombres, todas)
// Al rehacerla hay que subir el número de ?v= en las páginas que la usan: WhatsApp y las redes guardan la anterior.
const { chromium } = require('playwright');

const CSS = `
  body>:not(.hero),.cesped{display:none!important}
  .hero{--H:630px!important;--h:760px!important;--letra:170px!important;--pie:51.5%!important}
  .escena{bottom:-104px!important;transform:none!important}
  /* corrido 30 px para que la torre del medio caiga entre la «a» y la «t» */
  .escena h1{left:30px!important;right:-30px!important;translate:none!important;animation:none!important}`;

const pedidas = process.argv.slice(2), va = n => !pedidas.length || pedidas.includes(n), jpg = path => ({ path, type: 'jpeg', quality: 88 });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  if (va('portada')) {
    await p.goto('http://localhost:8123/index.html');
    await p.addStyleTag({ content: CSS });
    if (await p.$('.luz:not(.prendidas)')) await p.evaluate(() => document.querySelector('.luz').click());
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(2500);   // el parpadeo de las torres
    await p.screenshot(jpg('portada-og.jpg'));
  }
  await p.goto('http://localhost:8123/scripts/og/tarjetas.html');
  await p.evaluate(() => window.lista);
  for (const t of await p.locator('.t').all()) { const id = await t.getAttribute('id'); if (va(id)) await t.screenshot(jpg(`og/${id}.jpg`)); }
  for (const e of await p.locator('.e').all()) { const id = await e.getAttribute('id'); if (va(id)) await e.screenshot({ ...jpg(`entradas/${id.replace('-foto', '')}.jpg`), quality: 80 }); }
  await b.close();
})();

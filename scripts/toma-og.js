// La imagen que sale al compartir el link (portada-og.jpg, 1200×630): la portada de noche, sin botones y con el título más grande.
// Uso: con el sitio servido en localhost:8123 y Playwright instalado, node scripts/toma-og.js [salida.jpg]
// Al rehacerla hay que subir el número de ?v= en las páginas que la usan: WhatsApp y las redes guardan la anterior.
const { chromium } = require('playwright');

const CSS = `
  body>:not(.hero),.cesped{display:none!important}
  .hero{--H:630px!important;--h:760px!important;--letra:170px!important;--pie:51.5%!important}
  .escena{bottom:-104px!important;transform:none!important}
  /* corrido 30 px para que la torre del medio caiga entre la «a» y la «t» */
  .escena h1{left:30px!important;right:-30px!important;translate:none!important;animation:none!important}`;

(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto('http://localhost:8123/index.html');
  await p.addStyleTag({ content: CSS });
  if (await p.$('.luz:not(.prendidas)')) await p.evaluate(() => document.querySelector('.luz').click());
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(2500);   // el parpadeo de las torres
  await p.screenshot({ path: process.argv[2] || 'portada-og.jpg', type: 'jpeg', quality: 88 });
  await b.close();
})();

// Las imágenes que salen al compartir un link (1200×630), dibujadas en scripts/og/tarjetas.html: portada-og.jpg, la de la portada, y
// og/*.jpg, las de las demás páginas.
// De la misma página salen las fotos de las entradas, entradas/*.jpg (quien-foto, quien-tapado, copa-foto…).
// Uso: con el sitio servido en localhost:8123 y Playwright instalado, node scripts/toma-og.js [portada juegos copa…] (sin nombres, todas)
// Al rehacerla hay que subir el número de ?v= en las páginas que la usan: WhatsApp y las redes guardan la anterior.
const { chromium } = require('playwright');

const pedidas = process.argv.slice(2), va = n => !pedidas.length || pedidas.includes(n), jpg = path => ({ path, type: 'jpeg', quality: 88 });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto('http://localhost:8123/scripts/og/tarjetas.html');
  await p.evaluate(() => window.lista);
  for (const t of await p.locator('.t').all()) { const id = await t.getAttribute('id'); if (va(id)) await t.screenshot(jpg(id === 'portada' ? 'portada-og.jpg' : `og/${id}.jpg`)); }
  for (const e of await p.locator('.e').all()) { const id = await e.getAttribute('id'); if (va(id)) await e.screenshot({ ...jpg(`entradas/${id.replace('-foto', '')}.jpg`), quality: 80 }); }
  await b.close();
})();

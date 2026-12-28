// Las páginas que se ven adentro del video: node scripts/video/capturas.js <sitio servido>. Quedan en scripts/video/tomas/.
const { chromium } = require('playwright'), path = require('path');
const PAGINAS = { portada: 'index.html', 'anio-1967': 'temporadas.html#1967', 'anio-2025': 'temporadas.html#2025', rivales: 'rivales.html' };
(async () => {
  const b = await chromium.launch();
  await Promise.all(Object.entries(PAGINAS).map(async ([n, u]) => {
    const p = await b.newPage({ viewport: { width: 1340, height: 846 } }), baja = y => p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y);
    await p.goto(`${process.argv[2]}/${u}`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
    const alto = Math.min(5200, await p.evaluate(() => document.documentElement.scrollHeight)); for (let y = 0; y < alto; y += 700) { await baja(y); await p.waitForTimeout(120); } // para que bajen todas las fotos
    await baja(0); await p.addStyleTag({ content: '.cafecito,.saltar{display:none!important}.barra{position:absolute!important}' }); await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(__dirname, 'tomas', `${n}.jpg`), type: 'jpeg', quality: 88, fullPage: true, ...(n === 'portada' ? {} : { clip: { x: 0, y: 0, width: 1340, height: Math.min(alto, 2700) } }) });
  }));
  await b.close();
})();

// Hoja de contactos, para revisar sin grabar: node scripts/video/hoja.js <sitio servido> <salida.png> t1 t2 t3...
const { chromium } = require('playwright');
const [, , SITIO, SALIDA, ...T] = process.argv;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('console', m => m.type() === 'error' && console.log(m.text())); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`${SITIO}/scripts/video/index.html`); await p.waitForFunction(() => window.listo, null, { timeout: 45000 });
  const l = []; for (const t of T) { await p.evaluate(t => window.pintar(t), +t); l.push([t, (await p.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')]); }
  const h = await b.newPage({ viewport: { width: 1920, height: 400 } }); await h.setContent(`<body style="margin:0;background:#444;font:700 16px sans-serif;color:#fff">${l.map(([t, s]) => `<div style="display:inline-block;margin:2px;position:relative"><img style="width:474px;display:block" src="data:image/jpeg;base64,${s}"><b style="position:absolute;left:4px;top:2px;background:#000">${t}</b></div>`).join('')}`); await h.screenshot({ path: SALIDA, fullPage: true }); await b.close();
})();

// El encabezado de Twitter (redes/encabezado.jpg, 3000×1000): la portada de noche en 3:1, con el título detrás de las torres.
// Es la misma toma de scripts/toma-portada.js, más ancha para que entren las torres y la tribuna, y con la bandera quieta.
// Uso: con el sitio servido en localhost:8123 y Playwright instalado, node scripts/toma-encabezado.js
const { chromium } = require('playwright');
const TOMA = { w: 3000, h: 1000, fov: 39.6, sube: .3565, hor: .8565, blur: 14, focos: [[.2707, .125], [.5, .125], [.7293, .125]], halo: .09, pasto: .932 };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  p.on('pageerror', e => console.error(e.message));
  await p.goto('http://localhost:8123/estadio.html', { waitUntil: 'load', timeout: 120000 });
  await p.waitForTimeout(5000);   // las texturas
  const [foto, frente] = await p.evaluate(async o => {
    const { ESTE } = await import('/js/este.js'), { toma } = await import('/scripts/toma-portada.js'), { mascara } = await import('/scripts/mascara-portada.js');
    // las dos tomas esconden la bandera, que en la portada se dibuja aparte: acá se queda
    Object.defineProperty(ESTE.flag, 'visible', { get: () => true, set() {}, configurable: true });
    const url = blob => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
    return [await url(await toma(o, true)), await url(await mascara(o, o.w))];
  }, TOMA);
  await p.close();   // sigue dibujando el estadio y frena la captura
  const q = await b.newPage({ viewport: { width: TOMA.w, height: TOMA.h } });
  await q.setContent(`<link href="https://fonts.googleapis.com/css2?family=Saira:wdth,wght@125,900&display=block" rel="stylesheet">
    <style>body{margin:0;overflow:hidden}div{position:absolute;inset:0;background:url(${foto})}.frente{-webkit-mask:url(${frente});mask:url(${frente})}
    h1{position:absolute;left:55px;right:-55px;top:365px;margin:0;text-align:center;font:900 300px/1 Saira;font-stretch:125%;letter-spacing:-.025em;color:#fff}</style>
    <div></div><h1>La Catedral</h1><div class="frente"></div>`);
  if (!await q.evaluate(async () => (await document.fonts.load('900 300px Saira')).length)) throw new Error('No cargó la letra Saira');
  await q.waitForTimeout(500);
  await q.screenshot({ path: 'redes/encabezado.jpg', type: 'jpeg', quality: 92 });
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });

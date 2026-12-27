// Arma la tapa y los sobres del álbum: node scripts/album/objetos.mjs (con playwright; el sitio servido en localhost:8765)
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1500, height: 1300 } });
if (process.env.SAIRA) await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', headers: { 'access-control-allow-origin': '*' }, body: `@font-face{font-family:Saira;font-weight:100 900;font-stretch:50% 125%;src:url(data:font/woff2;base64,${fs.readFileSync(process.env.SAIRA, 'base64')})}` }));
await p.goto('http://localhost:8765/scripts/album/objetos.html'); await p.evaluate(() => document.fonts.ready);
fs.mkdirSync('album-img', { recursive: true });
for (const id of ['sobre-1', 'sobre-2', 'sobre-3']) {
  const png = (await p.locator('#' + id).screenshot({ omitBackground: true })).toString('base64');
  const webp = await p.evaluate(async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }); c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .86).split(',')[1]; }, png);
  fs.writeFileSync(`album-img/${id}.webp`, Buffer.from(webp, 'base64'));
}
await p.goto('http://localhost:8765/scripts/album/tapa.html'); await p.waitForSelector('body[data-listo]', { timeout: 60000 });
fs.writeFileSync('album-img/tapa.webp', Buffer.from((await p.getAttribute('#tapa', 'href')).split(',')[1], 'base64'));
await b.close();

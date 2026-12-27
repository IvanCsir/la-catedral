// Dibuja las figuritas especiales del álbum en album-img/esp/: node scripts/album/especiales.mjs (con playwright; el sitio servido en localhost:8765)
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1980, height: 1300 } });
await p.goto('http://localhost:8765/scripts/album/especiales.html', { waitUntil: 'networkidle' });
fs.mkdirSync('album-img/esp', { recursive: true });
for (const id of await p.$$eval('.e', l => l.map(e => e.id))) {
  const png = (await p.locator('#' + id).screenshot()).toString('base64');
  const webp = await p.evaluate(async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }); c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .84).split(',')[1]; }, png);
  fs.writeFileSync(`album-img/esp/${id}.webp`, Buffer.from(webp, 'base64'));
}
await b.close();

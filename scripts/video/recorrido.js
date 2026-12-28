// El recorrido de historia.html para el video: maneja la cámara y el reloj de la página y la saca cuadro por cuadro, sin los textos.
// node scripts/video/recorrido.js <sitio servido> <carpeta> [clips, todos] [saltos: 1 de cada tantos cuadros, para probar]
const { chromium } = require('playwright'), fs = require('fs');
const [, , SITIO, CARPETA, CUALES = '', SALTO = 1] = process.argv, CUANTOS = 4;
// de y a son los nombres de las tomas de js/historia.js; si son dos, la cámara viaja de una a la otra. antes: segundos que corren sin grabar
const CLIPS = [
  { n: 'obra', de: 'terreno', a: 'obra', s: 2.5, antes: 1 },
  { n: 'pista', de: 'parque', a: 'basquet', s: 1.5, antes: 1 },
  { n: 'luces', de: 'luces', s: 1, antes: 1, toca: ['luces', .1] },
  { n: 'gol', de: 'gol', s: 1.5, antes: 1, toca: ['patear', 0] },
  { n: 'river', de: 'river', s: 1, antes: 2.4 },
  { n: 'final', de: 'alargue', s: 1, antes: 2.9 },
  { n: 'maracana', de: 'maracana', s: 1.5, antes: 2.8 },
];   // si cambian los segundos, van también en RECORRIDO de video.js
const lista = CLIPS.filter(c => !CUALES || CUALES.split(',').includes(c.n));
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const hacer = async () => {
    for (let c; (c = lista.shift());) {
      const p = await b.newPage({ viewport: { width: +(process.env.ANCHO || 1600), height: (process.env.ANCHO || 1600) * 9 / 16 } }); p.setDefaultTimeout(120000); p.on('pageerror', e => console.log('ERR', c.n, e.message));
      await p.addInitScript(() => { let q = [], t = 0; window.requestAnimationFrame = f => q.push(f); performance.now = () => t; window.paso = d => { t += d * 1000; const l = q; q = []; for (const f of l) f(t); }; });
      await p.route('**/js/historia.js', async r => {
        let s = await (await r.fetch()).text(); const cambia = (a, b) => { if (!s.includes(a)) throw Error('cambió js/historia.js: ' + a); s = s.replace(a, () => b); };
        cambia('const q = donde();', 'const q = p = window.P ?? donde();'); cambia('lento / 50 > .03', 'false'); cambia('if (!visible && !modo || document.hidden || lupa.open) return;', ''); s += '\nwindow.cual = n => tomas.findIndex(t => t.nombre === n); window.grabado = 1;';
        r.fulfill({ body: s, contentType: 'text/javascript' });
      });
      await p.goto(`${SITIO}/historia.html`, { waitUntil: 'load' }); await p.addStyleTag({ content: '.barra,.regla,.tomas,.cafecito,.ventana,.saltar,.aviso{visibility:hidden!important}.escenario,.escenario>*{transition:none!important}' });
      await p.waitForFunction(() => window.grabado); await p.waitForTimeout(500);
      const [de, a] = await p.evaluate(([x, y]) => [cual(x), cual(y)], [c.de, c.a || c.de]), mover = k => de + (a - de) * k;
      await p.evaluate(v => { window.P = v; paso(.03); paso(.03); }, de); await p.waitForTimeout(2500);
      for (let i = 0; i < c.antes * 10; i++) await p.evaluate(() => paso(.1));
      const N = Math.round(c.s * 30); let tocado = false;
      for (let i = 0; i < N; i++) {
        const k = i / (N - 1); if (c.toca && !tocado && i / 30 >= c.toca[1]) { tocado = true; await p.evaluate(id => document.getElementById(id).click(), c.toca[0]); }
        await p.evaluate(v => { window.P = v; paso(1 / 30); }, c.a ? mover(.12 + .8 * k) : de);
        if (i % SALTO === 0) await p.screenshot({ path: `${CARPETA}/${c.n}-${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 92 });
      }
      console.log(c.n, N); await p.close();
    }
  };
  await Promise.all(Array.from({ length: CUANTOS }, hacer)); await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });

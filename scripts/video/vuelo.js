// El vuelo sobre el Gargantini para el video: saca estadio.html cuadro por cuadro, sin apuro, así sale fluido en cualquier máquina.
// node scripts/video/vuelo.js <sitio servido> <carpeta> [cuadros] [desde] [paso]
const { chromium } = require('playwright'), fs = require('fs');
const [, , SITIO, CARPETA, N = 165, DESDE = 0, PASO = 1] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(90000); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`${SITIO}/estadio.html`, { waitUntil: 'load' }); await p.waitForTimeout(3000);
  await p.evaluate(async () => {
    window.requestAnimationFrame = () => 0;
    const THREE = await import('three'), { renderer, scene } = await import('./js/nucleo.js'), { sky, skyU } = await import('./js/cielo.js'), { setTime } = await import('./js/hora.js'), { nubes } = await import('./js/nubes.js');
    nubes(); const cam = new THREE.PerspectiveCamera(46, 16 / 9, .05, 7000), a = new THREE.Vector3(), m = new THREE.Vector3();
    renderer.setPixelRatio(1); renderer.setSize(1600, 900, false); setTime(1185); skyU.dia.value = 1;
    const curva = new THREE.CatmullRomCurve3([[-150, 66, 96], [-112, 46, 70], [-66, 28, 40], [-20, 13, 14]].map(v => new THREE.Vector3(...v)));   // desde el parque hacia la tribuna del «CSIR 1913»
    const mira = new THREE.CatmullRomCurve3([[10, 0, -6], [20, 3, -4], [34, 7, -2], [46, 9, 0]].map(v => new THREE.Vector3(...v)));
    window.sacar = k => { curva.getPoint(k, a); mira.getPoint(k, m); cam.position.copy(a); cam.lookAt(m); sky.position.copy(a); renderer.render(scene, cam); return renderer.domElement.toDataURL('image/jpeg', .9); };
  });
  for (let i = +DESDE; i < N; i += +PASO) fs.writeFileSync(`${CARPETA}/${String(i).padStart(4, '0')}.jpg`, Buffer.from((await p.evaluate(k => window.sacar(k), i / (N - 1))).split(',')[1], 'base64'));
  await b.close();
})();

// Saca el video cuadro por cuadro y le pone el sonido.
// node scripts/video/grabar.js <sitio servido> <salida.mp4> [cuadros por segundo, 30] [dirección que se lee al final]
// Antes: node scripts/video/vuelo.js (el estadio, unos siete minutos) y una captura de la portada en scripts/video/tomas/portada.jpg.
const { chromium } = require('playwright'), { spawn, execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const [, , SITIO, SALIDA, FPS = 30, URL_ = ''] = process.argv, PARTES = 4, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'video-'));
(async () => {
  let total; const parte = async k => {
    const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', e => { throw e; });
    await p.goto(`${SITIO}/scripts/video/index.html${URL_ && `?url=${encodeURIComponent(URL_)}`}`); await p.waitForFunction(() => window.listo, null, { timeout: 60000 });
    total = Math.round(await p.evaluate(() => window.DURA) * FPS); const de = Math.round(total * k / PARTES), a = Math.round(total * (k + 1) / PARTES);
    const f = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-threads', '1', `${tmp}/${k}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = de; i < a; i++) { await p.evaluate(t => window.pintar(t), i / FPS); if (!f.stdin.write(await p.screenshot({ type: 'jpeg', quality: 94 }))) await new Promise(r => f.stdin.once('drain', r)); }
    f.stdin.end(); await new Promise(r => f.on('close', r)); await b.close(); console.log(`parte ${k + 1} de ${PARTES}: ${a - de} cuadros`);
  };
  await Promise.all(Array.from({ length: PARTES }, (_, k) => parte(k)));
  fs.writeFileSync(`${tmp}/lista.txt`, Array.from({ length: PARTES }, (_, k) => `file '${tmp}/${k}.mp4'`).join('\n'));
  execFileSync('python3', [path.join(__dirname, 'sonido.py'), `${tmp}/s.wav`]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${tmp}/lista.txt`, '-i', `${tmp}/s.wav`, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', SALIDA]);
  fs.rmSync(tmp, { recursive: true }); console.log(SALIDA, total, 'cuadros');
})().catch(e => { console.error(e); process.exit(1); });

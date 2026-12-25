// Lo que comparten las imágenes para historias (1080×1920) de la Copa y del podio semanal: el fondo con foto de archivo.
// La Copa lo carga como script común y js/juegos.js como módulo, por eso cuelga de window
(function(){
const FOTOS = { // recorte de la foto original: [archivo, x, y, ancho]
  festejo: ['historia/hinchas-1967.webp', 90, 0, 829],  // el festejo del título de 1967
  clasico: ['historia/clasico-1939.webp', 0, 0, 912]
};
const cargar = src => new Promise(ok=>{ const i = new Image(); i.onload = ()=>ok(i); i.onerror = ()=>ok(null); i.src = src; });
// una imagen en el azul de las fotos de archivo (el mismo de scripts/og/tarjetas.html). Píxel por píxel, porque Safari no tiene ctx.filter
function azulada(img, sx, sy, sw, sh, w, h){
  const l = document.createElement('canvas'); l.width = Math.round(w); l.height = Math.round(h);
  const q = l.getContext('2d', {willReadFrequently:true}); q.imageSmoothingQuality = 'high'; q.drawImage(img, sx, sy, sw, sh, 0, 0, l.width, l.height);
  const d = q.getImageData(0, 0, l.width, l.height), p = d.data, A = [8,13,54], B = [77,102,173], C = [242,245,247];
  for(let i=0;i<p.length;i+=4){
    const v = (p[i]*.2126 + p[i+1]*.7152 + p[i+2]*.0722)/127.5, [a,b,k] = v<1 ? [A,B,v] : [B,C,v-1];
    for(let j=0;j<3;j++) p[i+j] = a[j] + (b[j]-a[j])*k;
  }
  q.putImageData(d, 0, 0); return l;
}
// azul noche con una foto arriba, que se va perdiendo hasta y = alto. Si la foto no carga queda el azul
async function fondoFoto(c, foto, alto, oscuro){
  c.fillStyle = '#0d1440'; c.fillRect(0, 0, 1080, 1920);
  const [src, x, y, w] = FOTOS[foto], f = await cargar(src);
  if(f){ const h = Math.min(f.height - y, w*alto/1080), w2 = h*1080/alto; c.drawImage(azulada(f, x + (w-w2)/2, y, w2, h, 1080, alto), 0, 0); }
  const g = c.createLinearGradient(0, 0, 0, alto);
  g.addColorStop(0, 'rgba(13,20,64,'+(oscuro+.2)+')'); g.addColorStop(.3, 'rgba(13,20,64,'+oscuro+')'); g.addColorStop(.72, 'rgba(13,20,64,.86)'); g.addColorStop(1, '#0d1440');
  c.fillStyle = g; c.fillRect(0, 0, 1080, alto + 1);
}
window.Flyer = {azulada, fondoFoto};
})();

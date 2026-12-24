// Taller de fotos: sirve el sitio y guarda en camisetas/3d/ las fotos de las camisetas que arma taller.html
// (las figuritas del álbum y de la portada, y caja-camiseta.webp, la de 1913 que flota en la caja de Juegos).
//   node scripts/camisetas/taller.mjs      y abrir http://localhost:8147/scripts/camisetas/taller.html
//   …/taller.html?solo=232626,167042       rehace sólo ésas
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url)), FOTOS = join(RAIZ, 'camisetas', '3d'), PUERTO = +process.env.PORT || 8147, ORIGEN = `http://localhost:${PUERTO}`;
const TIPOS = {'.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.json':'application/json', '.webp':'image/webp', '.jpg':'image/jpeg', '.png':'image/png', '.svg':'image/svg+xml', '.gz':'application/gzip'};
await mkdir(FOTOS, {recursive:true});

http.createServer(async (pedido, res) => {
  const url = new URL(pedido.url, ORIGEN);
  try{
    if(pedido.method === 'POST'){
      const [, nombre] = url.pathname.match(/^\/guardar\/(\d+|caja-camiseta)$/) || [];
      if(!nombre || pedido.headers.origin !== ORIGEN) return res.writeHead(403).end();
      const partes = []; let n = 0;
      for await (const p of pedido){ n += p.length; if(n > 5e6) return res.writeHead(413).end(); partes.push(p); }
      const b = Buffer.concat(partes);
      if(b.toString('latin1', 8, 12) !== 'WEBP') return res.writeHead(415).end();
      await writeFile(join(nombre==='caja-camiseta' ? RAIZ : FOTOS, nombre+'.webp'), b);
      return res.writeHead(204).end();
    }
    const archivo = normalize(join(RAIZ, decodeURIComponent(url.pathname)));
    if(!archivo.startsWith(RAIZ.endsWith(sep) ? RAIZ : RAIZ+sep) || !(await stat(archivo)).isFile()) throw 0;
    res.writeHead(200, {'Content-Type':TIPOS[extname(archivo)] || 'application/octet-stream', 'Cache-Control':'no-store'});
    createReadStream(archivo).pipe(res);
  }catch(e){ res.writeHead(404).end('No está'); }
}).listen(PUERTO, 'localhost', () => console.log(`${ORIGEN}/scripts/camisetas/taller.html`));

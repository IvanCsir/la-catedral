# Las camisetas de «Un día como hoy» para los tuits: camisetas/3d/<id>.webp tiene el fondo transparente, y acá va sobre el azul del sitio.
#   python3 scripts/camisetas-tuit.py      hace en camisetas/tuit/ las que falten (las que usa datos/efemerides.json)
import json, pathlib
from PIL import Image

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SALIDA = RAIZ / 'camisetas' / 'tuit'
AZUL, ANCHO, ALTO, AIRE = '#2b3f9e', 1200, 900, 60

SALIDA.mkdir(exist_ok=True)
for k in sorted({e['ropa'] for e in json.loads((RAIZ / 'datos/efemerides.json').read_text()) if e.get('ropa') and not e.get('foto')}):
    destino = SALIDA / f'{k}.jpg'
    if destino.exists(): continue
    c = Image.open(RAIZ / f'camisetas/3d/{k}.webp').convert('RGBA')
    c = c.crop(c.getchannel('A').getbbox())
    z = min((ANCHO - 2 * AIRE) / c.width, (ALTO - 2 * AIRE) / c.height)
    c = c.resize((round(c.width * z), round(c.height * z)), Image.LANCZOS)
    f = Image.new('RGB', (ANCHO, ALTO), AZUL)
    f.paste(c, ((ANCHO - c.width) // 2, (ALTO - c.height) // 2), c)
    f.save(destino, quality=86, optimize=True, progressive=True)
    print(destino.relative_to(RAIZ))

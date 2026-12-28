# Las figuritas de la mesa de la portada (el álbum, en index.html) se ven de 290 px de ancho como mucho, recortadas a 3:2.
# Las fotos que son más grandes que eso van en album-img/mesa/ en 600 x 400, con el mismo recorte del centro que hace el CSS.
#   python3 scripts/mesa-portada.py      las vuelve a hacer todas
import pathlib
from PIL import Image, ImageOps

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SALIDA = RAIZ / 'album-img' / 'mesa'
ANCHO, ALTO = 600, 400
FOTOS = {   # año de la figurita: la foto original
    2023: 'historia/club/ascenso-2023.webp',
    2026: 'historia/club/libertadores-2026.webp',
    1976: 'fotos-album/equipos/1976-campeon-color.webp',
}

SALIDA.mkdir(exist_ok=True)
for anio, origen in FOTOS.items():
    foto = ImageOps.fit(Image.open(RAIZ / origen).convert('RGB'), (ANCHO, ALTO), Image.LANCZOS)
    destino = SALIDA / f'{anio}.webp'
    foto.save(destino, 'webp', quality=82, method=6)
    print(destino.relative_to(RAIZ), destino.stat().st_size // 1024, 'KB')

#!/usr/bin/env python3
"""Arma camisetas/camisetas.json y las imágenes de camisetas/ para ¿De qué año es la camiseta?

    python3 scripts/camisetas.py "Historia de Camisetas Independiente Rivadavia - Football Kit Archive.mhtml"

La fuente es la página del club en Football Kit Archive
(https://www.footballkitarchive.com/es/independiente-rivadavia-camisetas-t2976/) guardada desde el navegador
como «Página web, un solo archivo» (.mhtml): el sitio no deja bajarla de forma automática. Las imágenes salen
del mismo archivo, así que conviene bajar hasta el final de la página antes de guardarla para que carguen todas
(las que no cargaron quedan con "img": null y no entran al juego).

Necesita Pillow con soporte AVIF (pip install pillow). Convierte cada imagen a WebP de 500 px de ancho como mucho.
"""
import email, html, json, os, re, sys
from io import BytesIO
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(RAIZ, 'camisetas')

# camisetas que no salen en el juego (la imagen deja ver el año)
FUERA = {
    236441: 'la foto dice «Campeón 1976»',
    462888: 'la remera dice «2023 Campeones»',
}

# camisetas que el archivo tiene y no existieron: no entran en camisetas.json (en js/camiseta-dias.js, SACADAS las deja en la mezcla de los días)
QUITAR = {
    341454: 'la «Titular alternativa» de 2025 es la titular de 2024 (227590)',
}

# lo que viene después de la temporada en el nombre de la camiseta -> cómo lo decimos acá
TIPOS = {
    'Local': 'Titular', 'Local 2': 'Titular alternativa', 'Visitante': 'Suplente', 'Visitante 2': 'Suplente alternativa',
    'Tercera': 'Tercera', 'Portero': 'Arquero', 'Entrenamiento': 'Entrenamiento',
    'Rosa October': 'Especial · Octubre Rosa', 'Supercopa Argentina': 'Especial · Supercopa Argentina',
    'Copa Argentina Final': 'Especial · final de la Copa Argentina', 'Viaje Shirt Especial': 'Remera de viaje',
}
MARCAS = {'In-House': 'Sin marca (hecha por el club)'}

# temporadas que corregimos: el archivo la fecha por la foto, pero se usaba desde antes
TEMPORADA = {
    232626: '1913',   # la primera camiseta, a rayas: se usó desde la fundación (la foto es de 1919)
    232625: '1988',   # la blanca de Xerox: en 1989 la publicidad ya era Farmacia del Águila (foto del 8/10/1989) y la azul de Xerox es de 1988
}

# el archivo pone un solo torneo por temporada, y en estas no es (ver datos/temporadas-1968-2026.json)
TORNEO = {
    '1975': 'Liga Mendocina de Fútbol', '1976': 'Liga Mendocina de Fútbol', '1980': 'Liga Mendocina y Campeonato Nacional',
    '1986': 'Liga Mendocina y Torneo Regional', '1988': 'Liga Mendocina y Torneo del Interior',
}


def tipo(t):
    if t in TIPOS: return TIPOS[t]
    m = re.fullmatch(r'PT ?(\d*)', t)
    if m: return 'Precalentamiento' + (' ' + m.group(1) if m.group(1) and m.group(1) != '1' else '')
    return t


def main(src):
    msg = email.message_from_binary_file(open(src, 'rb'))
    pagina, imagenes = None, {}
    for p in msg.walk():
        if p.is_multipart(): continue
        loc = re.sub(r'^https://www\.footballkitarchive\.com', '', p.get('Content-Location', '')).split('?')[0]
        if p.get_content_type() == 'text/html' and pagina is None:
            pagina = p.get_payload(decode=True).decode('utf-8', 'replace')
        elif p.get_content_type().startswith('image/'):
            imagenes[loc] = p.get_payload(decode=True)
    if not pagina: sys.exit('No encontré la página en el archivo.')

    os.makedirs(DIR, exist_ok=True)
    kits, temporadas = [], []
    for sec in pagina.split('<div class="collection-container">')[1:]:
        m = re.search(r'<h2 class="section-heading"><a[^>]*>([^<]+)</a>', sec)
        if not m: continue
        temp = html.unescape(m.group(1).strip())
        det = re.search(r'<ul class="section-details">(.*?)</ul>', sec, re.S)
        lis = re.findall(r'<a href="([^"]+)">([^<]+)</a>', det.group(1)) if det else []
        marca = ', '.join(MARCAS.get(html.unescape(t), html.unescape(t)) for u, t in lis if re.search(r'-b\d+/$', u))
        torneo = ', '.join(html.unescape(t) for u, t in lis if re.search(r'-l\d+/$', u))
        if temp not in temporadas: temporadas.append(temp)
        for k in re.finditer(r'<a class="kit" href="([^"]+)" id="(\d+)">(.*?)</a>', sec, re.S):
            kid, cuerpo = int(k.group(2)), k.group(3)
            src_img = re.search(r'data-src="([^"]+)"', cuerpo).group(1).split('?')[0]
            nombre = html.unescape(re.search(r'<div class="kit-season"[^>]*>([^<]*)</div>', cuerpo).group(1).strip())
            resto = nombre[len(temp):].strip() if nombre.startswith(temp) else nombre
            img = None
            if src_img in imagenes:
                im = Image.open(BytesIO(imagenes[src_img])).convert('RGB')
                if im.width > 500: im = im.resize((500, round(im.height * 500 / im.width)), Image.LANCZOS)
                img = 'camisetas/%d.webp' % kid
                im.save(os.path.join(RAIZ, img), 'WEBP', quality=82, method=6)
            kit = {'id': kid, 't': temp, 'tipo': tipo(resto), 'marca': marca, 'torneo': torneo, 'img': img, 'url': k.group(1)}
            if kid in QUITAR: continue
            if kid in FUERA: kit['fuera'] = FUERA[kid]
            kits.append(kit)

    for k in kits:
        if k['id'] in TEMPORADA: k['t'] = TEMPORADA[k['id']]
        k['torneo'] = TORNEO.get(k['t'], k['torneo'])
    temporadas = list({k['t']: 1 for k in kits})
    # de la más vieja a la más nueva (la página viene al revés)
    orden = lambda t: int(t[:4]) + (0.5 if '-' in t else 0)
    temporadas.sort(key=orden)
    kits.sort(key=lambda k: (orden(k['t']), k['id']))
    datos = {'fuente': 'Football Kit Archive', 'temporadas': temporadas, 'camisetas': kits}
    with open(os.path.join(DIR, 'camisetas.json'), 'w', encoding='utf-8') as f:
        json.dump(datos, f, ensure_ascii=False, indent=1)
        f.write('\n')
    jugables = [k for k in kits if k['img'] and 'fuera' not in k]
    print('%d camisetas en %d temporadas; %d con imagen, %d entran al juego' % (
        len(kits), len(temporadas), sum(1 for k in kits if k['img']), len(jugables)))


if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])

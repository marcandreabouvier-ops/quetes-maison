"""Génère les icônes de l'app (coffre en pixel art) et l'image de partage.
Usage : python3 scripts/make-icons.py [rendu_de_la_piece.png]"""
import sys
from PIL import Image, ImageDraw

BG = (223, 242, 236)
OUT = 'public'

def chest():
    im = Image.new('RGBA', (32, 24), (0, 0, 0, 0))
    px = {}
    def R(x0, y0, w, h, c):
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                px[(x, y)] = c
    hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
    R(6, 12, 20, 9, hexc('#b0703a')); R(6, 12, 20, 2, hexc('#8a5228')); R(6, 18, 20, 1, hexc('#8a5228'))
    R(6, 6, 20, 6, hexc('#c98446')); R(6, 6, 20, 1, hexc('#e0a060')); R(6, 9, 20, 1, hexc('#8a5228'))
    R(14, 11, 4, 6, hexc('#ffc94a')); R(15, 13, 2, 2, hexc('#7a4a1a'))
    R(6, 6, 2, 15, hexc('#ffc94a')); R(24, 6, 2, 15, hexc('#ffc94a'))
    line = hexc('#2b2540')
    for (x, y) in list(px):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in px:
                im.putpixel((x + dx, y + dy), line)
    for (x, y), c in px.items():
        im.putpixel((x, y), c)
    for x, y in ((4, 3), (27, 4), (28, 9)):
        im.putpixel((x, y), hexc('#ffffff'))
    return im.crop((3, 2, 29, 24))

def icon(size, pad):
    c = chest()
    scale = int((size * (1 - 2 * pad)) // max(c.size))
    big = c.resize((c.width * scale, c.height * scale), Image.NEAREST)
    im = Image.new('RGB', (size, size), BG)
    im.paste(big, ((size - big.width) // 2, (size - big.height) // 2 + scale // 2), big)
    return im

icon(192, .12).save(f'{OUT}/icons/icon-192.png')
icon(512, .12).save(f'{OUT}/icons/icon-512.png')
icon(512, .22).save(f'{OUT}/icons/icon-maskable-512.png')
icon(180, .12).save(f'{OUT}/icons/apple-touch-icon.png')

if len(sys.argv) > 1:
    room = Image.open(sys.argv[1]).convert('RGBA')
    og = Image.new('RGB', (1200, 630), BG)
    h = 600
    room = room.resize((int(room.width * h / room.height), h), Image.NEAREST)
    og.paste(room, ((1200 - room.width) // 2, 15), room)
    og.save(f'{OUT}/og.png')

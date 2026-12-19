"""Generate launcher/installer icons for the Android + Windows apps from the web icon.
Run: python tools/make-icons.py
"""
from PIL import Image, ImageDraw
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'assets')
OUT = os.path.join(ROOT, 'tools', 'generated')
os.makedirs(OUT, exist_ok=True)

src = Image.open(os.path.join(ASSETS, 'icon-maskable-512.png')).convert('RGBA')
w, h = src.size

# White mark as an alpha mask (orange smile strokes become transparent holes)
alpha = Image.new('L', (w, h), 0)
px = src.load()
ap = alpha.load()
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        if r > 215 and g > 205 and b > 195 and a > 200:
            ap[x, y] = 255
bbox = alpha.getbbox()
mark = alpha.crop(bbox)
print('mark bbox', bbox, 'size', mark.size)


def white_mark(height):
    mw = max(1, round(mark.size[0] * height / mark.size[1]))
    m = mark.resize((mw, height), Image.LANCZOS)
    white = Image.new('RGBA', (mw, height), (255, 253, 251, 255))
    white.putalpha(m)
    return white


def rounded_orange(size, radius_ratio=0.22):
    big = size * 4
    img = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = round(big * radius_ratio)
    d.rounded_rectangle([0, 0, big - 1, big - 1], radius=r, fill=(239, 78, 11, 255))
    return img.resize((size, size), Image.LANCZOS)


# 512 rounded-square launcher icon (compact, centered mark)
launcher = rounded_orange(512)
m = white_mark(300)
launcher.alpha_composite(m, ((512 - m.size[0]) // 2, (512 - m.size[1]) // 2))
launcher.save(os.path.join(OUT, 'launcher-512.png'))
print('launcher-512.png written')

# ICO for Windows exe / installer / shortcuts
ico_sizes = [16, 24, 32, 48, 64, 128, 256]
launcher.save(os.path.join(OUT, 'messmate.ico'), format='ICO', sizes=[(s, s) for s in ico_sizes])

# Android legacy + round + adaptive foreground
dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
res = os.path.join(ROOT, 'android-app', 'res')
for name, f in dens.items():
    d = os.path.join(res, 'mipmap-' + name)
    os.makedirs(d, exist_ok=True)
    s = round(48 * f)
    launcher.resize((s, s), Image.LANCZOS).save(os.path.join(d, 'ic_launcher.png'))
    # round legacy icon: orange circle + compact mark
    big = s * 4
    circ = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    ImageDraw.Draw(circ).ellipse([0, 0, big - 1, big - 1], fill=(239, 78, 11, 255))
    circ = circ.resize((s, s), Image.LANCZOS)
    mm = white_mark(round(s * 0.60))
    circ.alpha_composite(mm, ((s - mm.size[0]) // 2, (s - mm.size[1]) // 2))
    circ.save(os.path.join(d, 'ic_launcher_round.png'))
    # adaptive foreground: 108dp canvas, mark inside the 66dp safe zone
    fs = round(108 * f)
    fg = Image.new('RGBA', (fs, fs), (0, 0, 0, 0))
    mm = white_mark(round(fs * 0.56))
    fg.alpha_composite(mm, ((fs - mm.size[0]) // 2, (fs - mm.size[1]) // 2))
    fg.save(os.path.join(d, 'ic_launcher_foreground.png'))

print('android mipmaps written')

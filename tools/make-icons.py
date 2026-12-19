"""Generate web / Android / Windows app icons from the real MessMate logo.

Source: assets/image.png  (orange squircle logo with the white egg + smile mark)
Run:    python tools/make-icons.py

Produces:
  assets/icon-192.png, icon-512.png       rounded-square PWA icons (transparent corners)
  assets/icon-maskable-512.png            full-bleed orange maskable icon (safe-zone content)
  assets/icon.svg                         SVG wrapper embedding the 512 icon
  tools/generated/launcher-512.png        source for rcedit/NSIS/readme previews
  tools/generated/messmate.ico            multi-size Windows icon
  android-app/res/mipmap-*/...            legacy, round and adaptive foreground icons
"""
import base64
import os

import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'assets')
OUT = os.path.join(ROOT, 'tools', 'generated')
os.makedirs(OUT, exist_ok=True)

SRC = os.path.join(ASSETS, 'logo-master.png')
if not os.path.isfile(SRC):
    SRC = os.path.join(ASSETS, 'image.png')   # fallback: the shared 1200x630 logo image
if not os.path.isfile(SRC):
    raise SystemExit('Missing real logo: assets/logo-master.png (or assets/image.png)')

src = Image.open(SRC).convert('RGB')
arr = np.array(src).astype(np.float32)
H, W = arr.shape[:2]

# ---- locate the orange squircle (bounding box of orange-ish pixels) ----------
r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
orange = (r > 190) & (g < 150) & (b < 110)
ys, xs = np.where(orange)
x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
side = max(x1 - x0, y1 - y0) + 8          # small margin so antialiased edge is kept
left = max(0, min(cx - side // 2, W - side))
top = max(0, min(cy - side // 2, H - side))
crop = arr[top:top + side, left:left + side].copy()
ch = cw = side
print('logo square: bbox', (x0, y0, x1, y1), 'crop', (left, top, side))

# sample the logo's own orange (median of clearly orange pixels)
cr, cg, cb = crop[..., 0], crop[..., 1], crop[..., 2]
om = (cr > 210) & (cg > 45) & (cg < 120) & (cb < 60)
ORANGE = (int(np.median(cr[om])), int(np.median(cg[om])), int(np.median(cb[om])))
print('logo orange:', ORANGE, '#%02x%02x%02x' % ORANGE)

# ---- transparent corners: flood-fill the light background from the border ---
# background-like = light & low saturation (the gray/white page around the logo)
mn = crop.min(axis=2)
mx = crop.max(axis=2)
bg_like = (mn > 222) & ((mx - mn) < 22)
# flood fill from border using iterative dilation (4-neighbour) on bg_like
outside = np.zeros((ch, cw), bool)
seed = np.zeros((ch, cw), bool)
seed[0, :] = seed[-1, :] = True
seed[:, 0] = seed[:, -1] = True
outside |= seed & bg_like
for _ in range(ch + cw):
    grow = outside.copy()
    grow[1:, :] |= outside[:-1, :]
    grow[:-1, :] |= outside[1:, :]
    grow[:, 1:] |= outside[:, :-1]
    grow[:, :-1] |= outside[:, 1:]
    new = grow & bg_like & ~outside
    if not new.any():
        break
    outside |= new

alpha = np.where(outside, 0.0, 1.0).astype(np.float32)

# recover antialiased edge pixels: bg-like pixels touching the logo that are not
# part of the flood-filled outside get partial alpha based on their blue channel
near = outside.copy()
for _ in range(2):
    g2 = near.copy()
    g2[1:, :] |= near[:-1, :]
    g2[:-1, :] |= near[1:, :]
    g2[:, 1:] |= near[:, :-1]
    g2[:, :-1] |= near[:, 1:]
    near = g2
edge = near & ~outside & bg_like
bg_b = 248.0
alpha[edge] = np.clip((bg_b - cb[edge]) / (bg_b - ORANGE[2]), 0.0, 1.0)

# also fade antialiased pixels on the very border that are light
border = np.zeros((ch, cw), bool)
border[0, :] = border[-1, :] = True
border[:, 0] = border[:, -1] = True
alpha[border & (mn > 200)] = 0.0

# shrink the alpha by 2px to drop the light fringe left by the page background
for _ in range(2):
    p = np.pad(alpha, 1, constant_values=0.0)
    alpha = np.minimum.reduce([p[1:-1, 1:-1], p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]])

logo = np.dstack([crop, alpha * 255.0]).clip(0, 255).astype(np.uint8)
logo_img = Image.fromarray(logo, 'RGBA')          # squircle logo, transparent corners

# ---- extract just the mark (white egg + smile) for maskable/adaptive icons ----
# background orange = pixels close to the sampled logo orange; flood-fill from the
# border so the orange smile enclosed by the white egg stays part of the mark.
dist = np.sqrt((cr - ORANGE[0]) ** 2 + (cg - ORANGE[1]) ** 2 + (cb - ORANGE[2]) ** 2)
bg_orange = (dist < 110) | ((cr > 180) & (cg < 150) & (cb < 110))
out_o = np.zeros((ch, cw), bool)
seed_o = np.zeros((ch, cw), bool)
b = 16
seed_o[:b, :] = seed_o[-b:, :] = True
seed_o[:, :b] = seed_o[:, -b:] = True
seed_o &= bg_orange
out_o |= seed_o
for _ in range(ch + cw):
    grow = out_o.copy()
    grow[1:, :] |= out_o[:-1, :]
    grow[:-1, :] |= out_o[1:, :]
    grow[:, 1:] |= out_o[:, :-1]
    grow[:, :-1] |= out_o[:, 1:]
    new = grow & bg_orange & ~out_o
    if not new.any():
        break
    out_o |= new
mark_mask = (~out_o) & (alpha > 0.5)
# keep only the largest connected region (drops stray specks)
from collections import deque
seen = np.zeros((ch, cw), bool)
best = []
for yy in range(ch):
    for xx in range(cw):
        if mark_mask[yy, xx] and not seen[yy, xx]:
            q = deque([(yy, xx)])
            seen[yy, xx] = True
            comp = []
            while q:
                py, px = q.popleft()
                comp.append((py, px))
                for ny, nx in ((py - 1, px), (py + 1, px), (py, px - 1), (py, px + 1)):
                    if 0 <= ny < ch and 0 <= nx < cw and mark_mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        q.append((ny, nx))
            if len(comp) > len(best):
                best = comp
mark_mask = np.zeros((ch, cw), bool)
for py, px in best:
    mark_mask[py, px] = True
# grow the mask by one pixel so antialiased egg edges stay opaque
grow = mark_mask.copy()
grow[1:, :] |= mark_mask[:-1, :]
grow[:-1, :] |= mark_mask[1:, :]
grow[:, 1:] |= mark_mask[:, :-1]
grow[:, :-1] |= mark_mask[:, 1:]
mark_mask = grow
mark_arr = np.dstack([crop, mark_mask.astype(np.float32) * 255.0]).clip(0, 255).astype(np.uint8)
mark_img = Image.fromarray(mark_arr, 'RGBA').crop(Image.fromarray(mark_mask).getbbox())
print('mark size:', mark_img.size)

# flat full-bleed version (corners filled with the logo orange) for round icons
flat_bg = Image.new('RGBA', (ch, cw), ORANGE + (255,))
flat_img = Image.alpha_composite(flat_bg, logo_img)


def icon_square(size):
    return logo_img.resize((size, size), Image.LANCZOS)


def maskable_icon(size, zoom=0.74):
    """Orange full-bleed canvas with the clean mark inside the safe zone."""
    canvas = Image.new('RGBA', (size, size), ORANGE + (255,))
    h = round(size * zoom)
    w = round(mark_img.size[0] * h / mark_img.size[1])
    m = mark_img.resize((w, h), Image.LANCZOS)
    canvas.alpha_composite(m, ((size - w) // 2, (size - h) // 2))
    return canvas


def round_icon(size):
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    f = flat_img.resize((size, size), Image.LANCZOS)
    mask = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size * 4 - 1, size * 4 - 1], fill=255)
    mask = mask.resize((size, size), Image.LANCZOS)
    canvas.paste(f, (0, 0), mask)
    return canvas


def adaptive_foreground(size, zoom=0.70):
    """108dp canvas: the clean mark centered inside the 66dp safe zone."""
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    h = round(size * zoom)
    w = round(mark_img.size[0] * h / mark_img.size[1])
    m = mark_img.resize((w, h), Image.LANCZOS)
    canvas.alpha_composite(m, ((size - w) // 2, (size - h) // 2))
    return canvas


# ---- web icons ---------------------------------------------------------------
icon_512 = icon_square(512)
icon_192 = icon_square(192)
mask_512 = maskable_icon(512)
icon_512.save(os.path.join(ASSETS, 'icon-512.png'))
icon_192.save(os.path.join(ASSETS, 'icon-192.png'))
mask_512.save(os.path.join(ASSETS, 'icon-maskable-512.png'))

b64 = base64.b64encode(open(os.path.join(ASSETS, 'icon-512.png'), 'rb').read()).decode('ascii')
with open(os.path.join(ASSETS, 'icon.svg'), 'w', encoding='utf-8') as f:
    f.write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="MessMate">'
            '<image width="512" height="512" href="data:image/png;base64,%s"/></svg>\n' % b64)
print('web icons written (icon.svg embeds the 512 png)')

# ---- Windows / launcher assets ----------------------------------------------
icon_512.save(os.path.join(OUT, 'launcher-512.png'))
icon_512.save(os.path.join(OUT, 'messmate.ico'), format='ICO',
              sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])
print('messmate.ico + launcher-512.png written')

# ---- Android mipmaps ---------------------------------------------------------
dens = {'mdpi': 1.0, 'hdpi': 1.5, 'xhdpi': 2.0, 'xxhdpi': 3.0, 'xxxhdpi': 4.0}
res = os.path.join(ROOT, 'android-app', 'res')
for name, mult in dens.items():
    d = os.path.join(res, 'mipmap-' + name)
    os.makedirs(d, exist_ok=True)
    icon_square(round(48 * mult)).save(os.path.join(d, 'ic_launcher.png'))
    round_icon(round(48 * mult)).save(os.path.join(d, 'ic_launcher_round.png'))
    adaptive_foreground(round(108 * mult)).save(os.path.join(d, 'ic_launcher_foreground.png'))
print('android mipmaps written')

# background colour for the adaptive icon
colors_xml = os.path.join(res, 'values', 'colors.xml')
with open(colors_xml, 'r', encoding='utf-8') as f:
    cx = f.read()
import re
cx = re.sub(r'<color name="ic_launcher_background">#[0-9A-Fa-f]{6}</color>',
            '<color name="ic_launcher_background">#%02X%02X%02X</color>' % ORANGE, cx)
with open(colors_xml, 'w', encoding='utf-8', newline='\n') as f:
    f.write(cx)
print('adaptive background set to #%02X%02X%02X' % ORANGE)

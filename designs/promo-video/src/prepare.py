"""Cuts out and sizes every picture the promo uses. Run from the repo root."""
import math
import os
import shutil

from PIL import Image

OUT = 'designs/promo-video/assets/'
os.makedirs(OUT, exist_ok=True)

# The icon's own functions (cut-out, artwork), without running its main().
icon = {}
source = open('designs/app-logo/07-final/build.py', encoding='utf-8').read().rsplit('\nmain()', 1)[0]
exec(compile(source, 'build.py', 'exec'), icon)


def key(path):
    """Magenta background to transparent, with the pink tint removed from the edges."""
    im = Image.open(path).convert('RGB')
    px = []
    for r, g, b in im.get_flattened_data():
        k = max(0, min(r, b) - g)
        a = max(0.0, min(1.0, (1 - k / 255 - 0.14) / 0.76))
        if k and a > 0:
            r, g, b = (max(0, min(255, int((c - s) / max(0.05, 1 - k / 255)))) for c, s in ((r, k), (g, 0), (b, k)))
            r, b = min(r, g + 6), min(b, g + 6)
        px.append((r, g, b, round(a * 255)))
    out = Image.new('RGBA', im.size)
    out.putdata(px)
    return out


# ---- Hand: turn the arm upright, then make it as long as needed by repeating its last clean row.
hand = key('designs/promo-video/src/hand.jpg')
ANGLE = -28.7  # the arm leans this much to the right in the drawing
turned = hand.rotate(ANGLE, expand=True, resample=Image.BICUBIC)
w, h = hand.size


def turn(x, y):
    a = math.radians(-ANGLE)
    dx, dy = x - w / 2, y - h / 2
    return turned.width / 2 + dx * math.cos(a) - dy * math.sin(a), turned.height / 2 + dx * math.sin(a) + dy * math.cos(a)


tip = turn(206, 283)
row = int(turn(855, 965)[1]) - 6
left = int(turn(497, 925)[0]) - 330
right = int(turn(745, 790)[0]) + 40
arm = Image.new('RGBA', (right - left, row + 1500))
arm.paste(turned.crop((left, 0, right, row)), (0, 0))
strip = turned.crop((left, row - 1, right, row)).resize((right - left, 1500))
arm.paste(strip, (0, row))
top = arm.getbbox()[1]
arm = arm.crop((0, top, arm.width, arm.height))
arm.save(OUT + 'hand.webp', quality=92, method=6)
print('hand size', arm.size, 'tip', round(tip[0] - left), round(tip[1] - top), 'angle', ANGLE)

# ---- Trees on a clear background, one scale for all so they grow in place.
for i in range(1, 8):
    im = Image.open(f'designs/zitouna-tree/03-stages/stage{i}.jpg').convert('RGB').resize((900, 900), Image.LANCZOS)
    corners = [im.getpixel(p) for p in ((8, 8), (891, 8), (8, 891), (891, 891))]
    bg = [sum(c[k] for c in corners) / 4 for k in range(3)]
    px = []
    for p in im.get_flattened_data():
        d = max(bg[c] - p[c] for c in range(3))
        k = max(0.0, min(1.0, (max(d, (max(p) - min(p) - 10) * 1.2) - 8) / 26))
        if 0 < k < 1:
            p = tuple(max(0, min(255, round((p[c] - (1 - k) * bg[c]) / k))) for c in range(3))
        px.append((*p, round(k * 255)))
    out = Image.new('RGBA', im.size)
    out.putdata(px)
    out.save(OUT + f'tree{i}.webp', quality=90, method=6)
    print('tree', i, out.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox())

# ---- Logo: photo + hand + trail on a clear background.
art = icon['cutout']()
icon['artwork'](1024, 0.43, art, icon['circle'](art.getchannel('A'))).save(OUT + 'logo-art.webp', quality=95, method=6)

# ---- Photos, the garden screen and the fonts.
for f in os.listdir('tools/web-preview/photos'):
    im = Image.open('tools/web-preview/photos/' + f).convert('RGB')
    im.save(OUT + f.replace('.jpg', '.webp'), quality=90, method=6)
Image.open('docs/site/img/garden.webp').save(OUT + 'garden.webp', quality=92, method=6)
shutil.copy('docs/site/fonts/gabarito.woff2', OUT)
for f in ('Inter_600SemiBold', 'Inter_700Bold', 'Inter_800ExtraBold'):
    shutil.copy(f'assets/fonts/{f}.ttf', OUT)

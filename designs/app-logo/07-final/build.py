"""Builds every app icon file from art-1.jpg (photo + hand on flat magenta).
Run from the repo root: python designs/app-logo/07-final/build.py"""
import math
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = 'designs/app-logo/07-final/'
OUT = 'assets/images/'
TOP, BOTTOM = (41, 198, 92), (3, 124, 92)  # gradient of the chosen concept (E2)


def cutout():
    im = Image.open(HERE + 'art-1.jpg').convert('RGB')
    px = []
    for r, g, b in im.get_flattened_data():
        a = 1 - max(0, min(r, b) - g) / 255
        a = max(0.0, min(1.0, (a - 0.12) / 0.80))
        if a <= 0:
            px.append((0, 0, 0, 0))
            continue
        if min(r, b) > g:  # remove the magenta tint left on edges
            k = min(r, b) - g
            r, g, b = (min(255, int((c - s) / max(0.05, 1 - k / 255))) for c, s in ((r, k), (g, 0), (b, k)))
        px.append((r, g, b, round(a * 255)))
    out = Image.new('RGBA', im.size)
    out.putdata(px)
    a = out.getchannel('A')
    # Round the sharp sleeve corners (bottom part only).
    soft = a.filter(ImageFilter.GaussianBlur(15)).point(lambda v: max(0, min(255, (v - 118) * 14)))
    top = 790
    a.paste(ImageChops.darker(a, soft).crop((0, top, im.width, im.height)), (0, top))
    # Pull the edge in by about one pixel and repaint edge pixels with the colour just inside them.
    a = a.filter(ImageFilter.MinFilter(3))
    solid = a.point(lambda v: 255 if v > 250 else 0).filter(ImageFilter.MinFilter(5))
    rgb = out.convert('RGB')
    spread = Image.composite(rgb, Image.new('RGB', im.size), solid).filter(ImageFilter.GaussianBlur(4))
    weight = solid.filter(ImageFilter.GaussianBlur(4))
    inner = Image.new('RGB', im.size)
    inner.putdata([tuple(min(255, round(v * 255 / w)) for v in c) if w > 8 else c
                   for c, w in zip(spread.get_flattened_data(), weight.get_flattened_data())])
    edge = solid.filter(ImageFilter.GaussianBlur(0.8))
    out = Image.composite(rgb, inner, edge)
    out.putalpha(a)
    return out


def circle(alpha):
    """Centre of the artwork and the radius of the circle around it that holds everything."""
    l, t, r, b = alpha.point(lambda v: 255 if v > 128 else 0).getbbox()
    cx, cy = (l + r) / 2, (t + b) / 2
    p = alpha.load()
    far = max(math.hypot(x - cx, y - cy) for y in range(t, b, 2) for x in range(l, r, 2) if p[x, y] > 128)
    return cx, cy, far


def silhouette(art):
    """One-colour version for Android themed icons and the status bar, in art-1.jpg coordinates."""
    size = art.size
    grow = lambda m, d: m.filter(ImageFilter.GaussianBlur(d / 2)).point(lambda v: 255 if v > 12 else 0)
    smooth = lambda m: m.filter(ImageFilter.GaussianBlur(4)).point(lambda v: max(0, min(255, (v - 96) * 4)))

    def shape(draw):
        m = Image.new('L', size, 0)
        draw(ImageDraw.Draw(m))
        return m

    alpha = art.getchannel('A')
    window = shape(lambda d: d.polygon([(348, 217), (729, 265), (678, 665), (297, 617)], fill=255))
    window = window.filter(ImageFilter.GaussianBlur(12)).point(lambda v: 255 if v > 127 else 0)
    area = shape(lambda d: d.polygon([(385, 520), (392, 455), (460, 455), (525, 565), (560, 540), (690, 540), (700, 562),
        (726, 598), (800, 810), (700, 850), (625, 915), (540, 900), (360, 800), (360, 680), (440, 680), (500, 735),
        (492, 680), (466, 640)], fill=255))
    light = Image.new('L', size)
    light.putdata([255 if A > 128 and min(R, G, B) > 112 and B > R - 12 and B - R < 75 else 0
                   for R, G, B, A in art.get_flattened_data()])
    hand = smooth(ImageChops.darker(light, area))
    sleeve = ImageChops.darker(alpha, shape(lambda d: d.polygon([(560, 900), (800, 780), (900, 780), (900, 1000), (560, 1000)], fill=255)))
    sleeve = smooth(ImageChops.subtract(sleeve, grow(hand, 16)))
    photo = ImageChops.subtract(ImageChops.darker(alpha, shape(lambda d: d.polygon([(200, 100), (820, 100), (720, 720), (200, 720)], fill=255))), window)
    photo = ImageChops.subtract(photo, shape(lambda d: d.polygon([(489, 678), (720, 678), (720, 800), (489, 800)], fill=255)))
    view = shape(lambda d: (d.polygon([(290, 503), (437, 385), (449, 377), (461, 385), (680, 720), (290, 720)], fill=255),
        d.polygon([(540, 512), (598, 466), (609, 459), (620, 466), (720, 600), (700, 720), (540, 720)], fill=255),
        d.ellipse([557, 306, 661, 410], fill=255)))
    photo = ImageChops.lighter(photo, ImageChops.darker(view, window))
    photo = ImageChops.subtract(photo, grow(ImageChops.lighter(hand, area), 30))
    return ImageChops.lighter(ImageChops.lighter(photo, hand), sleeve)


def white(n, radius, mask, c):
    cx, cy, r = c
    s = radius * n / r
    m = Image.new('L', (n, n), 0)
    m.paste(mask.resize((round(mask.width * s), round(mask.height * s)), Image.LANCZOS), (round(n / 2 - cx * s), round(n / 2 - cy * s)))
    im = Image.new('RGBA', (n, n), (255, 255, 255, 0))
    im.putalpha(m)
    return im


def gradient(n):
    s = Image.new('RGB', (64, 64))
    s.putdata([tuple(round(a + (b - a) * (x + y) / 126) for a, b in zip(TOP, BOTTOM)) for y in range(64) for x in range(64)])
    return s.resize((n, n), Image.BICUBIC)


def trail(n, pts, width, strength):
    """One tapered stroke, transparent at its tail, solid where it meets the photo."""
    k = 2
    layer = Image.new('L', (n * k, n * k), 0)
    d = ImageDraw.Draw(layer)
    (x0, y0), (x1, y1), (x2, y2) = pts
    steps = 500
    for i in range(steps + 1):
        t = i / steps
        x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t * t * x2
        y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * y2
        r = width * (0.12 + 0.88 * t) / 2
        d.ellipse([(x - r) * k, (y - r) * k, (x + r) * k, (y + r) * k], fill=round(255 * strength * t ** 0.9))
    a = layer.resize((n, n), Image.LANCZOS)
    im = Image.new('RGBA', (n, n), (255, 255, 255, 0))
    im.putalpha(a)
    return im


def artwork(n, radius, art, c):
    """Photo + hand + trail on a transparent n x n canvas; the group circle has the given radius (0..0.5)."""
    cx, cy, r = c
    s = radius * n / r
    at = lambda x, y: (n / 2 + (x - cx) * s, n / 2 + (y - cy) * s)
    big = art.resize((round(art.width * s), round(art.height * s)), Image.LANCZOS)
    group = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    group.paste(big, tuple(round(v) for v in at(0, 0)))
    out = Image.new('RGBA', (n, n), (255, 255, 255, 0))
    out = Image.alpha_composite(out, trail(n, [at(95, 490), at(160, 375), at(330, 345)], 62 * s, 0.85))
    out = Image.alpha_composite(out, trail(n, [at(150, 335), at(190, 285), at(272, 262)], 26 * s, 0.8))
    shade = Image.new('RGBA', (n, n), (0, 50, 35, 0))
    shade.putalpha(ImageChops.offset(group.getchannel('A'), 0, round(n * 0.012)).filter(ImageFilter.GaussianBlur(n * 0.016)).point(lambda v: round(v * 0.38)))
    return Image.alpha_composite(Image.alpha_composite(out, shade), group)


def rounded(im, r):
    n = im.width
    m = Image.new('L', (n * 4, n * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, n * 4 - 1, n * 4 - 1], r * n * 4, fill=255)
    im = im.convert('RGBA')
    im.putalpha(m.resize((n, n), Image.LANCZOS))
    return im


def main():
    art = cutout()
    c = circle(art.getchannel('A'))
    print('centre and radius', [round(v) for v in c])
    N = 1024
    icon = Image.alpha_composite(gradient(N).convert('RGBA'), artwork(N, 0.43, art, c)).convert('RGB')
    icon.save(OUT + 'icon.png', optimize=True)
    icon.resize((512, 512), Image.LANCZOS).save(HERE + 'play-store-512.png', optimize=True)
    fg = artwork(N, 0.3, art, c)  # Android always shows the middle circle of radius 0.305
    fg.save(OUT + 'android-icon-foreground.png', optimize=True)
    gradient(N).save(OUT + 'android-icon-background.png', optimize=True)
    tile = rounded(icon, 0.225)
    tile.resize((512, 512), Image.LANCZOS).save(OUT + 'splash-icon.png', optimize=True)
    tile.resize((48, 48), Image.LANCZOS).save(OUT + 'favicon.png', optimize=True)

    mono = silhouette(art)
    themed = white(N, 0.3, mono, c)
    themed.save(OUT + 'android-icon-monochrome.png', optimize=True)
    white(96, 0.53, mono, c).save(OUT + 'notification-icon.png', optimize=True)

    # Preview: full icon, then what Android launchers cut (circle, squircle), then small sizes.
    full = Image.alpha_composite(gradient(N).convert('RGBA'), fg)
    m = round(N / 6)
    vis = full.crop((m, m, N - m, N - m)).resize((400, 400), Image.LANCZOS)
    s = Image.new('RGB', (1380, 620), '#EEF1F4')
    for i, t in enumerate([tile.resize((400, 400), Image.LANCZOS), rounded(vis, 0.5), rounded(vis, 0.28)]):
        s.paste(t, (45 + i * 445, 40), t)
        for j, z in enumerate((110, 72, 48)):
            q = t.resize((z, z), Image.LANCZOS)
            s.paste(q, (90 + i * 445 + [0, 140, 240][j], 480 + (110 - z) // 2), q)
    s.save(HERE + 'preview.png')


main()

"""Contact sheet of chosen seconds: python snap.py out.png 0 1.5 3 ... (columns of 4)."""
import sys
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

page_url = (Path(__file__).resolve().parents[1] / 'index.html').as_uri() + '?clean=1'
out, times = sys.argv[1], [float(t) for t in sys.argv[2:]]
with sync_playwright() as p:
    b = p.chromium.launch(args=['--allow-file-access-from-files'])
    pg = b.new_page(viewport={'width': 1920, 'height': 1080})
    pg.on('pageerror', lambda e: print('PAGE ERROR', e))
    pg.on('requestfailed', lambda r: print('MISSING', r.url[-60:]))
    pg.goto(page_url)
    pg.wait_for_function('window.OPENER && OPENER.ready', timeout=60000)
    cols = 4
    cw, ch = 640, 360
    sheet = Image.new('RGB', (cols * (cw + 6), ((len(times) + cols - 1) // cols) * (ch + 6)), '#000')
    for i, t in enumerate(times):
        pg.evaluate('(t) => { OPENER.seek(t); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }', t)
        im = Image.open(BytesIO(pg.screenshot(type='jpeg', quality=90))).resize((cw, ch), Image.LANCZOS)
        ImageDraw.Draw(im).text((8, 6), f'{t:.2f}', fill='#000', stroke_width=3, stroke_fill='#fff', font_size=22)
        sheet.paste(im, ((i % cols) * (cw + 6), (i // cols) * (ch + 6)))
    sheet.save(out)
    b.close()

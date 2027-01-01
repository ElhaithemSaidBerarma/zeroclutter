"""Renders index.html frame by frame (60 fps, no dropped frames) and adds the sound.

    python render.py <frames folder> <out.mp4>
"""
import subprocess
import sys
import time
from multiprocessing import Process
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FPS, SECONDS, WORKERS = 60, 32, 5


def work(k, folder):
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1920, 'height': 1080})
        pg.goto((ROOT / 'index.html').as_uri() + '?clean=1')
        pg.wait_for_function('window.OPENER && OPENER.ready', timeout=60000)
        total = FPS * SECONDS
        for i in range(total * k // WORKERS, total * (k + 1) // WORKERS):
            pg.evaluate('(t) => { OPENER.seek(t); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }', i / FPS)
            pg.screenshot(path=f'{folder}/{i:05d}.jpg', type='jpeg', quality=96)
        b.close()


if __name__ == '__main__':
    folder, out = sys.argv[1:3]
    Path(folder).mkdir(parents=True, exist_ok=True)
    start = time.time()
    jobs = [Process(target=work, args=(k, folder)) for k in range(WORKERS)]
    [j.start() for j in jobs]
    [j.join() for j in jobs]
    missing = [i for i in range(FPS * SECONDS) if not Path(f'{folder}/{i:05d}.jpg').exists()]
    print('frames done in', round(time.time() - start), 's, missing', len(missing))
    if missing:
        sys.exit(1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', f'{folder}/%05d.jpg', '-i', str(ROOT / 'assets/sound.m4a'),
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv',
                    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'copy', '-movflags', '+faststart', out], check=True)

"""Drives the web preview like a phone: screenshots, touch gestures, and smooth recordings.

    python tools/web-preview/capture.py            takes the demo screenshots into tools/web-preview/out/

From another script:

    from capture import App, playwright
    with playwright() as p:
        app = App(p, locale='fr-FR')
        app.go('/decks'); app.shot('decks')
        app.drag(206, 420, -200, 8)                # swipe left
        app.hold(70, 220)                          # long press
        print(app.errors())                        # page errors since the last call

Recording: App(p, film=True) freezes the page's clock after go(); every frame() moves it by 1/30 s, so the
film is smooth however slow the computer is. Join the frames with ffmpeg -framerate 30.
"""
import datetime
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright as playwright

BASE = 'http://localhost:8091'
WIDTH, HEIGHT = 412, 892  # a common Android phone, in dp
OUT = Path(__file__).resolve().parent / 'out'

STATUS_BAR = '''(() => { const add = () => { if (!document.body) return requestAnimationFrame(add);
  const d = document.createElement('div');
  d.innerHTML = '<span>9:41</span><svg width="22" height="12"><rect x=".6" y=".6" width="18" height="10.8" rx="3" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="2.4" y="2.4" width="12" height="7.2" rx="1.6" fill="currentColor"/><rect x="19.8" y="4" width="1.8" height="4" rx=".9" fill="currentColor"/></svg>';
  d.style.cssText = 'position:fixed;inset:0 0 auto;height:32px;z-index:99999;display:flex;justify-content:space-between;align-items:center;padding:0 22px;font:600 14px system-ui;pointer-events:none;direction:ltr;color:COLOUR';
  document.body.append(d); }; add(); })()'''


class App:
    def __init__(self, p, locale='en-US', scale=2, dark_bar=False, film=False, now=datetime.datetime(2026, 12, 19, 9, 41)):
        self.browser = p.chromium.launch()
        context = self.browser.new_context(viewport={'width': WIDTH, 'height': HEIGHT}, device_scale_factor=scale, has_touch=True, locale=locale)
        context.add_init_script(STATUS_BAR.replace('COLOUR', '#F7F8FA' if dark_bar else '#0F1115'))
        self.page = context.new_page()
        self.touch_device = context.new_cdp_session(self.page)
        self.film, self.frames, self._errors = film, 0, []
        self.page.on('pageerror', lambda e: self._errors.append(str(e)[:400]))
        self.page.clock.install(time=now)  # the same date every time, so screenshots can be repeated
        OUT.mkdir(exist_ok=True)

    def go(self, path, wait=3500):
        """Opens a route and waits for the opening screen to leave."""
        self.page.goto(BASE + path, wait_until='commit')
        self.page.wait_for_function("(document.getElementById('root')?.innerText || '').length > 5", timeout=120_000)
        self.page.wait_for_timeout(wait)
        if self.film:
            self.page.clock.pause_at(self.page.evaluate('Date.now() + 50') / 1000)

    def shot(self, name):
        self.page.screenshot(path=str(OUT / f'{name}.png'))

    def frame(self, count=1):
        for _ in range(count):
            self.page.clock.run_for(33)
            self.page.screenshot(path=str(OUT / f'frame{self.frames:05d}.jpg'), type='jpeg', quality=92)
            self.frames += 1

    def _pause(self, ms):
        self.frame(max(1, round(ms / 33))) if self.film else self.page.wait_for_timeout(ms)

    def _touch(self, kind, x=0, y=0):
        """Real touch events: mouse events do not reach react-native-gesture-handler in a touch context."""
        self.touch_device.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y}]})

    def drag(self, x, y, dx, dy, steps=14, hold_shot=None):
        """Drags and lets go. hold_shot takes a picture just before letting go."""
        self._touch('touchStart', x, y)
        for i in range(1, steps + 1):
            self._touch('touchMove', x + dx * i / steps, y + dy * i / steps)
            self._pause(16)
        if hold_shot:
            self._pause(250)
            self.shot(hold_shot)
        self._touch('touchEnd')
        self._pause(700)

    def hold(self, x, y, ms=800):
        self._touch('touchStart', x, y)
        self._pause(ms)
        self._touch('touchEnd')
        self._pause(700)

    def tap(self, x, y):
        self._touch('touchStart', x, y)
        self._pause(60)
        self._touch('touchEnd')
        self._pause(500)

    def tap_text(self, text):
        found = self.page.get_by_text(text, exact=True).first
        found.scroll_into_view_if_needed()
        found.tap()
        self._pause(800)

    def errors(self):
        found, self._errors = self._errors, []
        return found

    def close(self):
        self.browser.close()


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    with playwright() as p:
        app = App(p)
        for route, name in (('/', 'home'), ('/decks', 'decks'), ('/map', 'map'), ('/garden', 'garden'), ('/settings', 'settings')):
            app.go(route)
            app.shot(name)
            print(name, app.errors() or 'ok')
        app.go('/swipe/month:2026-12')
        app.drag(206, 420, -110, 18, hold_shot='swipe')
        print('swipe', app.errors() or 'ok')
        app.close()

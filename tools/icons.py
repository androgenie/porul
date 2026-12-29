"""Draws the app icon (the aksharam പൊ on a tile, with one drop), favicon.ico and the icons of the two shortcuts. Needs playwright and pillow.
The picture for shared links and the screenshots for the install window: tools/pictures.py"""
import http.server, io, threading, functools
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
APP = Path(__file__).resolve().parent.parent / 'app'
PAGE = '''<style>@font-face{font-family:M;src:url(/fonts/manjari-malayalam-700-normal.woff2)}
*{box-sizing:border-box}body{margin:0;background:transparent}
.i{position:relative;width:512px;height:512px;background:%(ground)s;display:grid;place-items:center;overflow:hidden}
.t{position:relative;width:%(s)dpx;height:%(s)dpx;border-radius:%(r)dpx %(r)dpx %(r)dpx %(q)dpx;background:#2F7A5B;box-shadow:inset 0 %(e)dpx 0 #7CC3A0;display:grid;place-items:center}
.t span{font:700 %(f)dpx/1 M;color:#F6FCF5;transform:translateY(%(y)dpx)}
.d{position:absolute;right:13%%;top:12%%;width:%(w)dpx;height:%(w)dpx;border-radius:50%%;background:radial-gradient(circle at 34%% 28%%,#fff 0 12%%,#FFE48A 26%%,#F4C63D 62%%,#FFE9A3 97%%);box-shadow:0 5px 8px rgba(4,30,21,.45)}</style>
<div class="i"><div class="t"><span lang="ml">പൊ</span><b class="d"></b></div></div>'''


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def size(s, ground): return PAGE % dict(ground=ground, s=s, r=s * .24, q=s * .075, e=s * .012, f=s * .4, y=s * .06, w=s * .115)


sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(APP)))
threading.Thread(target=sv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, px, s, ground in (('icon-512', 512, 472, 'transparent'), ('icon-192', 192, 472, 'transparent'), ('maskable-512', 512, 344, '#14493A'), ('apple-180', 180, 400, '#14493A')):
        g = b.new_page(viewport={'width': 512, 'height': 512}, device_scale_factor=px / 512)
        g.goto(f'http://127.0.0.1:{sv.server_port}/manifest.webmanifest'); g.set_content(size(s, ground)); g.evaluate('document.fonts.load("700 100px M","പ").then(() => document.fonts.ready)')
        g.locator('.i').screenshot(path=str(APP / f'icons/{name}.png'), omit_background=True)
        i = Image.open(APP / f'icons/{name}.png').convert('RGBA').quantize(256, method=Image.Quantize.FASTOCTREE); i.save(APP / f'icons/{name}.png')
    # Very small, the whole aksharam blurs: there the tile fills the square and holds only പ
    small = []
    for px in (16, 32, 48):
        g = b.new_page(viewport={'width': 512, 'height': 512}, device_scale_factor=px / 512)
        g.goto(f'http://127.0.0.1:{sv.server_port}/manifest.webmanifest')
        g.set_content(size(500, 'transparent') if px == 48 else size(508, 'transparent').replace('<span lang="ml">പൊ</span><b class="d"></b>', '<span lang="ml" style="font-size:430px;transform:translateY(44px)">പ</span>'))
        g.evaluate('document.fonts.load("700 100px M","പ").then(() => document.fonts.ready)')
        small.append(Image.open(io.BytesIO(g.locator('.i').screenshot(omit_background=True))).convert('RGBA').resize((px, px)))
    small[-1].save(APP / 'favicon.ico', sizes=[(i.width, i.width) for i in small], append_images=small[:-1])
    for name, path in (('find', '<path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v4H4z"/><circle cx="16.5" cy="16.5" r="2.6"/><path d="M18.6 18.6 21 21"/>'), ('write', '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z"/><path d="M13.5 7l3.5 3.5"/>')):
        g = b.new_page(viewport={'width': 96, 'height': 96})
        g.set_content(f'<body style="margin:0"><svg width="96" height="96" viewBox="-6 -6 36 36" style="display:block;background:#14493A" fill="none" stroke="#F4C63D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{path}</svg>')
        g.screenshot(path=str(APP / f'icons/{name}-96.png'))
    b.close()

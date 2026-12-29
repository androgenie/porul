"""Takes the pictures in app/share/: preview.jpg for links shared in WhatsApp, Facebook, X and others, and the screenshots for the install window.
Run after a visible change of design. Needs playwright and pillow."""
import functools, io, json, sys, threading
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(ROOT / 'tests'))
from test_screens import Server, Quiet, APP
OUT = APP / 'share'; OUT.mkdir(exist_ok=True)
# Kumaran Asan, Veena Poovu (1907)
POEM = ['ഹാ പുഷ്പമേ അധികതുംഗപദത്തിലെത്ര', 'ശോഭിച്ചിരുന്നിതൊരു രാജ്ഞികണക്കയേ നീ', 'ശ്രീ ഭൂവിലസ്ഥിര അസംശയമിന്നു നിന്റെ', 'യാഭൂതിയെങ്ങു പുനരെങ്ങു കിടപ്പിതോർത്താൽ']
CARD = """async () => {
  const { drawScene } = await import('/js/scene.js');
  document.body.innerHTML = `<style>*,*::before{animation-play-state:paused!important}body{background:#14493A}
    #c{position:relative;width:600px;height:315px;overflow:hidden;background:linear-gradient(#174f3f,#103d2f);color:#EAF4EC;text-align:center}
    #c .sky{--gap:84px;height:262px}#c .lanes{height:84px}#c .hills{bottom:52px}
    #c .tiles{position:absolute;left:158px;top:84px;width:284px;display:grid;grid-template-columns:1fr 1fr;gap:12px}#c .tile{height:122px;font:700 55px/1 Manjari}
    #c p{position:absolute;inset:228px 0 auto;font:700 27px/1.3 Manjari}#c small{position:absolute;inset:267px 0 auto;font:400 17px/1.3 Manjari;color:#CFE6DA}</style>
    <div id="c"><div id="s"></div><span class="tiles"><span class="tile"><span>പൊ</span></span><span class="tile"><span>രുൾ</span></span></span><p>മലയാളം നിഘണ്ടു</p><small>Malayalam dictionary and word finder</small></div>`;
  drawScene(document.querySelector('#s'), 'rain', 'പൊരുൾ', 'LG', [...document.querySelectorAll('.tile')]);
  await document.fonts.load('700 60px Manjari', 'പൊ'); await document.fonts.load('400 20px Manjari', 'a'); await document.fonts.ready;
}"""
server = Server(('127.0.0.1', 0), functools.partial(Quiet, directory=str(APP))); threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
    b = p.chromium.launch()
    def page(w, h, k, **settings):
        g = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=k, service_workers='block', timezone_id='Asia/Kolkata').new_page()
        g.clock.install(time='2026-07-01T10:00:00'); g.clock.resume()                 # the same word of the day each time
        g.add_init_script('localStorage["porul.settings"] ||= ' + json.dumps(json.dumps({'language': 'ml', 'look': 'dark', **settings})))
        g.goto(url); g.wait_for_function("!document.querySelector('.opening')", timeout=90000); return g
    def keep(g, name, **how): Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(OUT / name, **how); print(name, (OUT / name).stat().st_size // 1024, 'KB')
    g = page(600, 315, 2); g.evaluate(CARD); g.wait_for_timeout(300); keep(g, 'preview.jpg', quality=90, optimize=True)
    g = page(390, 780, 2, scene='rain'); g.wait_for_timeout(1500); keep(g, 'home.webp', quality=86)
    g.goto(url + 'w/മഴ'); g.wait_for_selector('.book'); g.wait_for_timeout(2600); keep(g, 'word.webp', quality=86)
    g.goto(url + 'find'); g.wait_for_function("!document.querySelector('.opening')", timeout=90000); g.click('.tries button >> nth=2'); g.wait_for_selector('.found li'); g.wait_for_timeout(1200); keep(g, 'find.webp', quality=86)
    g.goto(url + 'write'); g.click('.pada >> nth=0')
    for line in POEM: g.keyboard.type(line); g.keyboard.press('Enter')
    g.wait_for_timeout(2500); keep(g, 'write.webp', quality=86)
    g = page(1280, 800, 1, scene='mist'); g.wait_for_timeout(1500); keep(g, 'wide.webp', quality=86)
    b.close()

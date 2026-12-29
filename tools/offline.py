"""Lists the files of app/ for offline use: app/offline.json, and the version inside app/sw.js.
Run after any change in app/:  python3 tools/offline.py      (--check only says whether it is up to date)"""
import hashlib, json, re, sys
from pathlib import Path
APP = Path(__file__).resolve().parent.parent / 'app'
# for browsers, search engines and previews, not needed without internet
SKIP = {'sw.js', 'offline.json', '_headers', '_redirects', 'robots.txt', 'sitemap.xml', '404.html', 'favicon.ico'}
FIRST_FONT = 'fonts/manjari-'


def listed():
    core, rest = [], []
    for p in sorted(APP.rglob('*')):
        name = p.relative_to(APP).as_posix()
        if not p.is_file() or name in SKIP or name.startswith('share/') or 'LICENSE' in p.name or p.name == 'CREDITS.md': continue
        body = p.read_bytes()
        row = ['' if name == 'index.html' else name, hashlib.sha256(body).hexdigest()[:16], len(body)]
        first = not name.startswith(('data/', 'fonts/')) or name.startswith(FIRST_FONT) or name == 'data/manifest.json' or name.endswith(('/words.txt', '/usage.txt'))
        (core if first else rest).append(row)
    sw = re.sub(r"const VERSION = '\w+'", "const VERSION = ''", (APP / 'sw.js').read_text())
    version = hashlib.sha256((json.dumps([core, rest]) + sw).encode()).hexdigest()[:12]
    row = lambda r: '  ' + json.dumps(r, ensure_ascii=False)
    text = '{"version": "%s",\n"core": [\n%s\n],\n"rest": [\n%s\n]}\n' % (version, ',\n'.join(map(row, core)), ',\n'.join(map(row, rest)))
    return version, text


def lost():
    """404.html is the app itself, told apart only by its title; the app then shows its own page for a wrong address."""
    text = (APP / 'index.html').read_text()
    return re.sub(r'<title>.*?</title>', '<title>404 · പൊരുൾ</title>\n<meta name="robots" content="noindex">', text, count=1)


def current():
    version, text = listed()
    return (APP / '404.html').exists() and (APP / '404.html').read_text() == lost() and (APP / 'offline.json').exists() and (APP / 'offline.json').read_text() == text and f"const VERSION = '{version}'" in (APP / 'sw.js').read_text()


if __name__ == '__main__':
    if '--check' in sys.argv: sys.exit(0 if current() else 'app/offline.json is out of date. Run: python3 tools/offline.py')
    version, text = listed()
    (APP / '404.html').write_text(lost())
    (APP / 'offline.json').write_text(text)
    sw = APP / 'sw.js'; sw.write_text(re.sub(r"const VERSION = '\w+'", f"const VERSION = '{version}'", sw.read_text()))
    print('version', version)

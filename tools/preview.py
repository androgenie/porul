"""Writes index.html for the private claude.ai preview: relative files and #/ addresses, since the page runs in a frame there.
Usage: python3 tools/preview.py OUT.html      Every other file of app/ is published as it is."""
import re, sys
from pathlib import Path
text = (Path(__file__).resolve().parent.parent / 'app/index.html').read_text()
text = re.sub(r'(href|src)="/(?=\w)', r'\1="', text.replace(' data-paths', '', 1))
text = re.sub(r'<link rel="manifest"[^>]*>\n|<link rel="icon"[^>]*favicon.ico">\n|<!-- Previews.*?-->\n|<meta (?:property="og|name="twitter):[^>]*>\n|<script type="application/ld.*?</script>\n', '', text)
Path(sys.argv[1]).write_text(text)

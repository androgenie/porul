"""Read the raw files in sources/ into plain Python lists. No cleaning here."""
import gzip
import tarfile
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'sources'
Loader = getattr(yaml, 'CSafeLoader', yaml.SafeLoader)


def stv():
    """[(file name, <ar> element)] in file order."""
    out = []
    with zipfile.ZipFile(SRC / 'sabdatharavali' / 'stv-xml-files-1.0.zip') as z:
        for name in sorted(n for n in z.namelist() if n.endswith('.xml')):
            for ar in ET.fromstring(z.read(name)).iter('ar'):
                out.append((name.rsplit('/', 1)[-1], ar))
    return out


def datuk():
    with gzip.open(SRC / 'datuk' / 'datuk.yaml.gz', 'rt', encoding='utf8') as f:
        return yaml.load(f, Loader)


def kurup():
    with tarfile.open(SRC / 'ekkurup' / 'ekkurup.tar.gz') as t:
        return yaml.load(t.extractfile('ekkurup.yml'), Loader)

#!/usr/bin/env python3
"""Draw a random review sample from the built data.  python3 tools/sample.py [seed]"""
import json
import random
import sys
from pathlib import Path

R = Path(__file__).resolve().parent.parent
D, P = R / 'app/data', R / 'docs/reports'
random.seed(int(sys.argv[1]) if len(sys.argv) > 1 else 50)


def rows(f):
    return [x.split('\t') for x in (P / f).read_text(encoding='utf8').split('\n')[1:-1]]


def words(s):
    out = {}
    for i, l in enumerate((D / s / 'words.txt').read_text(encoding='utf8').split('\n')[:-1]):
        w, k, r, f = (l.split('\t') + ['', '', ''])[:4]
        out.setdefault(k or w, []).append((w, r.split(), i))
    return out


def load(s, sub):
    return [x for f in sorted((D / s / sub).glob('*.json')) for x in json.loads(f.read_text(encoding='utf8'))]


cut = lambda t, n=60: t.split('\n')[0] if len(t) <= n else t[:n].rsplit(' ', 1)[0] + ' …'
S, T, K = words('sabdatharavali'), words('datuk'), words('ekkurup')
se, de, g = load('sabdatharavali', 'entries'), load('datuk', 'entries'), load('ekkurup', 'groups')
klist = [x for v in K.values() for x in v]
kname = {i: w for w, _, i in klist}
links = [l.split() for f in sorted((D / 'ekkurup/links').glob('*.txt')) for l in f.read_text(encoding='utf8').split('\n')[:-1]]

n = 0


def out(title, lines):
    global n
    print(f'\n## {title}\n')
    for x in lines:
        n += 1
        print(f'{n}. {x}')


print('# Review sample\n\nDrawn at random by `tools/sample.py`.')
v = rows('datuk-restored-vowels.tsv')
out('Datuk: lost vowel restored', (f'{r[1]} → {r[2]}' for r in random.sample([r for r in v if r[3] in ('both', 'spelling', 'order')], 12)))
out('Datuk: same repair, least certain', (f'{r[1]} → {r[2]}' for r in random.sample([r for r in v if r[3] in ('doubt', '')], 6)))
out('Datuk: other lost letters', (f'{r[1]} → {r[2]}' for r in random.sample(rows('datuk-repaired-letters.tsv'), 6)))
sp = [r for r in rows('headwords-split.tsv') if '(' in r[1] or '-' in r[1]]
for s, t in (('S', 'Sabdatharavali'), ('D', 'Datuk')):
    out(f'{t}: one printed line, several words', (f"{r[1]} → {r[2].replace(' | ', ', ')}" for r in random.sample([r for r in sp if r[0][0] == s], 6)))
lines = []
for k in random.sample([k for k in sorted(set(S) & set(T) & set(K)) if len(k) > 3], 12):
    a, b = se[int(S[k][0][1][0], 36)], de[int(T[k][0][1][0], 36)]
    gi = int(links[K[k][0][2]][0], 36)
    lines.append(f"**{T[k][0][0]}**. Sabdatharavali: {cut(next((d[1] for d in a['d'] if d[0] == 'd'), '-'), 50)}. Datuk: {cut(b['d'][0][1], 50)}. Kurup: "
                 f"{g[gi]['x'][0][0]} = " + ', '.join(kname[int(m, 36)] for m in g[gi]['m'].split()[:3]))
out('Same word joined from three dictionaries', lines)
out('Kurup: missing space added', (f'{r[1]} → {r[2]}' for r in random.sample(rows('kurup-spaces-added.tsv'), 2)))

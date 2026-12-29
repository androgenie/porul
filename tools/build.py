#!/usr/bin/env python3
"""Build app/data from sources/.   Run:  python3 tools/build.py

Every raw entry ends as kept, split, merged or rejected (with a reason), and
that fate is written to docs/reports/. See docs/DATA-FORMAT.md for the output.
"""
import collections
import gzip
import io
import json
import random
import re
import shutil
from pathlib import Path

import load
import report
from common import ML, aksharas, b36, clean, has_u_virama, key, loose_key, malformed, sort_key
from headwords import Expander
from repair import MLW, RVowel, SLOT, datuk_fixed, kurup_fixed, order_repair, stv_fixed

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'app' / 'data'
REP = ROOT / 'docs' / 'reports'
SHARD = 1024            # entries or groups in one file
LINK_SHARD = 4096       # words in one Kurup link file
Counter = collections.Counter


def overrides():
    heads = {'datuk': {}, 'stv': {}}
    for line in open(ROOT / 'tools/overrides/headwords.tsv', encoding='utf8'):
        if line.strip() and not line.startswith('#'):
            src, k, forms, why = line.rstrip('\n').split('\t')
            heads[src][k] = (forms.split('|'), why)
    words = {}
    for line in open(ROOT / 'tools/overrides/datuk_words.tsv', encoding='utf8'):
        if line.strip() and not line.startswith('#'):
            a, b = line.rstrip('\n').split('\t')
            words[a] = b
    return heads, words


# ------------------------------------------------------------ Sabdatharavali
NUM = re.compile(r'(?<=\.)\s+(?:[൨-൯]|[൧-൯][൦-൯])\.\s*')


def lines_of(e):
    """Text of an element, <br/> as newline."""
    s = (e.text or '').replace('\n', ' ')
    for c in e:
        if c.tag == 'br':
            s += '\n'
        else:
            s += lines_of(c)
        s += (c.tail or '').replace('\n', ' ')
    return s


def stv_senses(ar):
    """[kind, text, (poem source)]  kind: d meaning, x explanation, p poem"""
    out = []
    for d in ar.find('def').findall('def'):
        for c in d:
            if c.tag == 'ex':
                for q in c.findall('ex_orig'):
                    ls = [stv_fixed(x) for x in lines_of(q).split('\n')]
                    ls = [x for x in ls if x]
                    src = ''
                    if len(ls) > 1 and re.match(r'^[(].*[)]\.?$', ls[-1]):
                        src = ls.pop().strip('.').strip('()').strip()
                    if ls:
                        out.append(['p', '\n'.join(ls)] + ([src] if src else []))
                continue
            t = '\n'.join(x for x in (stv_fixed(x) for x in lines_of(c).split('\n')) if x)
            if not t:
                continue
            kind = 'd' if c.tag == 'deftext' else 'x'
            if '൧.' in t.replace('൧൧.', ''):
                out.append([kind, t])
                continue
            for i, p in enumerate(NUM.split(t)):
                p = p.strip()
                if p:
                    out.append([kind if i == 0 else 'd', p])
    return out


def build_stv(raw, ex, ov, log):
    entries, led = [], []
    seen = {}
    for n, (f, ar) in enumerate(raw, 1):
        printed = stv_fixed(ar.findtext('k') or '')
        senses = stv_senses(ar)
        syn = []
        for k in ar.iter('kref'):
            for s in stv_fixed(''.join(k.itertext())).split(','):
                s = s.strip(' .')
                if s and s not in syn:
                    syn.append(s)
        gr = (ar.findtext('def/gr') or '').strip()
        if not printed:
            prev = entries[-1]
            prev['d'] += senses
            prev.setdefault('s', []).extend(s for s in syn if s not in prev.get('s', []))
            led.append((n, f, '', 'merged', 'blank headword: text continues the entry before', len(entries) - 1))
            continue
        if printed in ov:
            words, bad, why = list(ov[printed][0]), [], 'manual: ' + ov[printed][1]
            log['stv_manual'].append((printed, '|'.join(words), ov[printed][1]))
        else:
            words, bad = ex.expand(printed)
            why = ''
        words = list(dict.fromkeys(re.sub(r"[?;]$", '', w).strip() for w in words))
        for b in bad:
            log['unresolved'].append(('Sabdatharavali', printed, b, '|'.join(words)))
        if any(malformed(w) for w in words):
            log['odd'].append(('Sabdatharavali', printed, '|'.join(words)))
        e = {'h': printed, 'w': words, 'd': senses}
        if gr:
            e['g'] = gr
        if syn:
            e['s'] = syn
        sig = (printed, json.dumps(senses, ensure_ascii=False))
        if sig in seen:
            led.append((n, f, printed, 'merged', 'exact repeat of another entry', seen[sig]))
            continue
        seen[sig] = len(entries)
        fate = 'split' if len(words) > 1 else 'kept'
        if not senses:
            why = (why + '; ' if why else '') + 'no meaning in the source'
        led.append((n, f, printed, fate, why, len(entries)))
        entries.append(e)
    return entries, led


# ------------------------------------------------------------ Datuk
POS = {'നാ': 'n', 'വി': 'a', 'ക്രി': 'v', 'അവ്യ': 'i', 'സ.നാ': 'p'}


def datuk_pos(t):
    t = t.replace(' ', '')
    if not t or t.startswith('"'):
        return ''
    if t.startswith('സ.നാ') or 'സ.നാ.' in t:
        return 'p'
    for k in ('മു.വി', 'വ്യാ', 'പു', 'ഭൂ', 'പ.മ'):
        if t.startswith(k):
            if k == 'ഭൂ' and re.search('പേ', t):
                return 'a'
            if k == 'ഭൂ' and 'ക്രി' in t:
                return 'v'
            return ''
    for k, v in POS.items():
        if t.startswith(k + '.'):
            return v
    return ''


def build_datuk(raw, ex, rv, ov, wov, log):
    fixed = [datuk_fixed(d['entry']) for d in raw]
    first = [re.split(r'[,(]', h)[0] for h in fixed]
    rep = order_repair(first, rv)
    good = {b for b, how in rep if how != 'doubt'}
    for w, how in zip((b for b, _ in rep), (h for _, h in rep)):
        if how in ('order', 'both'):
            rv.extra.add(w)
    rv.refresh()

    def fix_text(s):
        s = datuk_fixed(s)
        s = re.sub(r'(?<=\s)ക്ഷ് (?=\S)', 'x ', s)           # antonym mark x typed in the old font
        s = MLW.sub(lambda m: wov.get(m.group()) or m.group(), s)
        return rv.text(s)

    entries, led, seen = [], [], {}
    for d, h, f, (r, how) in zip(raw, fixed, first, rep):
        did = str(d['id'])
        k = key(f)
        notes = []
        if key(clean(d['entry'])) != key(h):
            notes.append('letters repaired')
        if did in ov:
            words, bad = list(ov[did][0]), []
            printed = ', '.join(words)
            notes.append('manual: ' + ov[did][1])
            log['datuk_manual'].append((did, clean(d['entry']), printed, ov[did][1]))
        else:
            if k in wov:
                r, how = wov[k], 'manual'
            if r != k and r:
                # put the repaired spelling back into the printed line
                j = next((i for i, (a, b) in enumerate(zip(k, r)) if a != b), min(len(k), len(r)))
                m = SLOT.search(k, max(0, j - 2))
                stem, v = k[:j], r[j] if j < len(r) else ''

                def fixw(p):
                    q = p.lstrip()
                    if q.startswith(k):
                        return p.replace(k, r, 1)
                    if q.startswith(stem) and m and v in 'േോൈ' and SLOT.search(q, max(0, j - 2)):
                        q2 = stem + v + q[j + (1 if q[j:j + 1] == 'ാ' else 0):]
                        return p.replace(q, q2, 1)
                    return p
                printed = ','.join(fixw(p) for p in h.split(','))
                notes.append('lost vowel restored by ' + {'order': 'alphabetical place', 'spelling': 'spelling in other sources',
                             'both': 'alphabetical place and spelling', 'doubt': 'alphabetical place, unsure', 'manual': 'hand'}[how])
            else:
                printed = h
            printed = ','.join(rv.text(p) if i else p for i, p in enumerate(printed.split(',')))
            if how == 'doubt':
                log['doubt'].append((did, h, printed))
            words, bad = ex.expand(printed)
            if ',' in h and len({key(p) for p in h.split(',')}) < len(h.split(',')) and len(words) == 1 and SLOT.search(words[0]):
                alt = SLOT.sub(lambda m_: '്ര' + ('ോ' if m_.group(1) else 'േ'), words[0], 1)
                if rv.seen(alt):                              # ക്രാപ്പ്, ക്രാപ്പ് was ക്രാപ്പ്, ക്രോപ്പ്
                    words.append(alt)
                    printed = ', '.join(words)
                    notes.append('second form restored')
            if printed != h:
                log['datuk_vowel'].append((did, h, printed, how))
            elif key(clean(d['entry'])) != key(h):
                log['datuk_letters'].append((did, clean(d['entry'].replace('\xad', '□')), h))
        num = re.search(r'\d+', h)
        words = list(dict.fromkeys(re.sub(r'\d+', '', w).strip() for w in words))
        shown = re.sub(r'(?<=\S)\d+', '', printed).strip()
        for b in bad:
            log['unresolved'].append(('Datuk', printed, b, '|'.join(words)))
        if any(malformed(w) for w in words):
            log['odd'].append(('Datuk', printed, '|'.join(words)))
        defs, pos = [], ''
        for x in d['defs']:
            t, ty = fix_text(str(x['entry'])), clean(x['type'] or '')
            ant = re.search(r'\s+x\s+([^()=]{2,60})$', t)
            row = [ty, t]
            if ant:
                row = [ty, t[:ant.start()].rstrip(' ,'), [a.strip(' .') for a in ant.group(1).split(',') if a.strip(' .')]]
                log['ant'].append((did, words[0], '|'.join(row[2])))
            if row not in defs:
                defs.append(row)
            p = datuk_pos(ty)
            if p and p not in pos:
                pos += p
        e = {'h': shown, 'w': words, 'd': defs, 'pos': pos}
        if num and did != '10957':
            e['n'] = int(num.group())
        o, i = fix_text(d['origin']), fix_text(d['info']).strip('"')
        if o:
            e['o'] = o
        if i:
            e['i'] = i
        sig = (tuple(words), json.dumps(defs, ensure_ascii=False))
        if sig in seen:
            led.append((did, '', h, 'merged', 'exact repeat of another entry', seen[sig]))
            continue
        seen[sig] = len(entries)
        led.append((did, '', clean(d['entry']), 'split' if len(words) > 1 else 'kept', '; '.join(notes), len(entries)))
        entries.append(e)
    return entries, led


# ------------------------------------------------------------ Kurup
LABEL = re.compile(r'^(?:ഘടകം|വ്യാക്ഷേപകം|ചലനം|വിക്ഷേപണി|ഗതി)\s*:\s*')
POS_TAIL = re.compile(r'\s*\.\s*(?:നാ|ന|വി|ക്രി|അവ്യ)\s*\.?$')
NO_START = re.compile('^(?:ല്ല|റ്റ|ന്ന|ള്ള|ട്ട|ക്ക|ച്ച|ത്ത|പ്പ|മ്മ|യ്യ|ണ്ണ|ങ്ങ|[ൺ-ൿംഃ])')
VOWEL_MID = re.compile('(?<=[ക-ഹാ-്ംൺ-ൿ])(?=[അ-ഔ])')


def rejoin(group):
    """The source was split at commas even inside brackets. Undo that."""
    out, i = [], 0
    while i < len(group):
        t = group[i]
        if t.count('(') > t.count(')'):
            for j in range(i + 1, min(i + 26, len(group))):
                if group[j].count('(') > group[j].count(')'):
                    break
                if group[j].count(')') > group[j].count('('):
                    out.append((', '.join(group[i:j + 1]), j - i + 1))
                    i = j + 1
                    break
            else:
                out.append((t, 1))
                i += 1
                continue
            if i <= j:
                out.append((t, 1))
                i += 1
            continue
        out.append((t, 1))
        i += 1
    return out


def kurup_term(t, known):
    """-> (list of cleaned terms, note) ; empty list means rejected, note says why"""
    s = kurup_fixed(t)
    s = s.replace('6ഫാ', 'ഫോ')
    s = LABEL.sub('', s)
    s = re.sub(r"[∙îð{}\"]", '', s)
    s = re.sub(r"^[\s.'‘’]+|[\s.'‘’]+$", '', s) if not re.match(r"^'[^']+' ", s) else s
    s = re.sub(r'^നാ\.\s*', '', s)
    s = POS_TAIL.sub('', s)
    if s.count('(') != s.count(')'):
        s = re.sub('[()]', '', s)
    parts = [s]
    if re.search(r'[.:]', re.sub(r'\([^)]*\)', '', s)):
        parts, cur = [], ''
        for p in re.split(r'\s*[.:]\s*', s) if '(' not in s else [s]:
            if not parts:
                parts.append(p)
            elif NO_START.match(p):
                parts[-1] += p                                # stray full stop inside a word
            elif len(aksharas(p)) < 2 or len(aksharas(parts[-1])) < 2 or re.search('[0-9]$', parts[-1]):
                parts[-1] += '.' + p                          # abbreviation such as എം.പി
            else:
                parts.append(p)
    out, notes = [], []
    if len(parts) > 1:
        notes.append('split at full stop')
    for p in parts:
        p = p.strip(" '")
        if not ML.search(p):
            continue

        def gap(m, p=p):
            i = m.start()
            l = re.split(r'[\s(]', p[:i])[-1]
            r = re.split(r'[\s)]', p[i:])[0]
            return ' ' if len(aksharas(l)) >= 2 and len(aksharas(r)) >= 2 and (key(l) in known or key(r) in known) else ''
        q = VOWEL_MID.sub(gap, p)
        if q != p:
            notes.append('missing space added')
        if malformed(re.sub(r'\([^)]*\)', '', q)) or re.search('[ക-ഹ][0-9]', q):
            if re.match('^[ൺ-ൿ] ', q):
                q = '-' + q                                   # -ൽ നിന്ന് ഉണ്ടാകുക
            else:
                notes.append('broken spelling: ' + q)
                continue
        out.append(q)
    return out, '; '.join(notes)


KP = {'noun': 'n', 'adjective': 'a', 'verb': 'v', 'phrasal verb': 'v', 'adverb': 'i', 'pronoun': 'p',
      'preposition': 'i', 'conjunction': 'i', 'exclamation': 'i'}


def build_kurup(raw, known, stv_defs, log):
    groups, led, by_set = [], [], {}
    st = Counter()
    for hi, d in enumerate(raw):
        for si, s in enumerate(d['senses']):
            for gi, (ml, en) in enumerate(zip(s['ml'], s['en'])):
                terms, seen, refs = [], set(), []
                st['raw terms'] += len(ml)
                for t, used in rejoin([str(x) for x in ml]):
                    if used > 1:
                        st['terms rejoined into a bracket list'] += used - 1
                    m = re.fullmatch(r'\{(.+)\}', t.strip())
                    if m:
                        refs.append(m.group(1).replace(':', '-'))
                        st['cross references'] += 1
                        continue
                    got, note = kurup_term(t, known)
                    if note:
                        for x in note.split('; '):
                            log['kurup_' + x.split(':')[0]].append((d['head'], clean(t), ' | '.join(got)))
                    if not got:
                        st['terms rejected'] += 1
                        log['kurup_rejected'].append((d['head'], clean(t), note or 'no Malayalam letters'))
                        continue
                    st['terms added by splitting'] += len(got) - 1
                    for g in got:
                        k = key(g)
                        if k in seen:
                            st['repeats inside a group'] += 1
                            continue
                        seen.add(k)
                        terms.append(g)
                rid = f'{hi}.{si}.{gi}'
                en = [clean(re.sub(r'[{}]', '', e)) for e in en]
                if not terms and not refs:
                    led.append((rid, d['head'], s['pos'], 'rejected', 'no Malayalam word left', ''))
                    continue
                sig = frozenset(terms)
                if sig and sig in by_set:
                    g = by_set[sig]
                    groups[g]['x'].append([d['head'], s['pos'], en])
                    st['words of identical groups, stored once'] += len(terms)
                    led.append((rid, d['head'], s['pos'], 'merged', 'same Malayalam words as another group', g))
                    continue
                by_set[sig] = len(groups)
                led.append((rid, d['head'], s['pos'], 'kept', '', len(groups)))
                groups.append({'x': [[d['head'], s['pos'], en]], 't': terms, 'r': refs})
    rank_big(groups, stv_defs, log)
    return groups, led, st


def rank_big(groups, stv_defs, log):
    """Groups above 100 words mix true synonyms with kinds (every plant under
    'plant'). Put likely synonyms first and mark lists of kinds.
    Evidence: Sabdatharavali glosses, and the company a word keeps in small groups."""
    where = collections.defaultdict(list)
    keys = [{key(t) for t in g['t']} for g in groups]
    for i, ks in enumerate(keys):
        if len(ks) <= 150:
            for k in ks:
                where[k].append(i)
    kind = re.compile('^(?:ഒരു|ഒരുവക|ഒരുതരം|ഒരിനം)')
    for gi, g in enumerate(groups):
        n = len(g['t'])
        if n <= 100:
            continue
        G, anchor = keys[gi], {key(t) for t in g['t'][:8]}
        syn = kinds = 0
        scored = []
        for r, t in enumerate(g['t']):
            k = key(t)
            ds = stv_defs.get(k, [])
            is_syn = any(key(x) in anchor for x in ds)
            is_kind = not is_syn and any(kind.match(x) for x in ds[:2])
            syn += is_syn
            kinds += is_kind
            co = sum(1 for j in where[k] if j != gi and len(keys[j] & G) >= 0.5 * len(keys[j]) and len(keys[j]) >= 4)
            sc = 3 * is_syn - 1.5 * is_kind + min(co, 4) * 0.6 + (4 if r < 8 else 2.5 if r < 20 else 0) + 2 / (1 + r / 25)
            scored.append((-sc, r, t))
        scored.sort()
        g['t'] = [t for _, _, t in scored]
        assert len(g['t']) == n
        g['core'] = max(12, min(80, sum(1 for s, _, _ in scored if -s >= 2.2)))
        g['list'] = g['x'][0][1] == 'noun' and kinds > 2 * syn and kinds >= max(10, 0.04 * n)
        log['big'].append((g['x'][0][0], n, 'list of kinds' if g['list'] else 'synonyms', g['core'], syn, kinds, ', '.join(g['t'][:12])))


# ------------------------------------------------------------ writing
def write_shards(folder, items, size):
    folder.mkdir(parents=True, exist_ok=True)
    for i in range(0, len(items), size):
        body = ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in items[i:i + size])
        (folder / f'{i // size:03d}.json').write_text(f'[{body}]\n', encoding='utf8')
    return (len(items) + size - 1) // size


def write_words(path, rows):
    """rows: {display: (refs, flags)} -> sorted display list"""
    order = sorted(rows, key=lambda w: (sort_key(key(w)), w))
    with open(path, 'w', encoding='utf8', newline='\n') as f:
        for w in order:
            k = key(w)
            f.write('\t'.join([w, '' if k == w else k, rows[w][0], rows[w][1]]).rstrip('\t') + '\n')
    return order


def write_dictionary(name, entries):
    folder = OUT / name
    rows = {}
    for i, e in enumerate(entries):
        printed = {p.strip() for p in e['h'].split(',')}
        for w in e['w']:
            refs, fl = rows.setdefault(w, ([], set()))
            refs.append(b36(i))
            fl |= set(e.get('pos', '')) or ({'a'} if e.get('g') == 'adj.' else set())
            if w not in printed and len(e['w']) > 1:
                fl.add('+')
    rows = {w: (' '.join(r), ''.join(sorted(f))) for w, (r, f) in rows.items()}
    folder.mkdir(parents=True, exist_ok=True)
    order = write_words(folder / 'words.txt', rows)
    slim = []
    for e in entries:
        x = {k: v for k, v in e.items() if k != 'pos'}
        if x['w'] == [x['h']]:
            del x['w']
        slim.append(x)
    return order, write_shards(folder / 'entries', slim, SHARD)


def write_kurup(groups):
    folder = OUT / 'ekkurup'
    member, flags = collections.defaultdict(list), collections.defaultdict(set)
    for gi, g in enumerate(groups):
        for r, t in enumerate(g['t']):
            member[t].append((r / (len(g['t']) + 8), gi))
            for _, pos, _ in g['x']:
                for p in pos.split(', '):
                    if p in KP:
                        flags[t].add(KP[p])
    folder.mkdir(parents=True, exist_ok=True)
    order = write_words(folder / 'words.txt', {t: ('', ''.join(sorted(flags[t]))) for t in member})
    idx = {w: i for i, w in enumerate(order)}
    sets = [set(g['t']) for g in groups]
    pair = {}

    def overlap(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in pair:
            pair[k] = len(sets[a] & sets[b]) / (min(len(sets[a]), len(sets[b])) + 5)
        return pair[k]

    def best_first(w):
        """A word's main sense is the group most like its other groups, and where it stands early."""
        ms = sorted(member[w])
        if len(ms) < 3:
            return [g for _, g in ms]
        near = [g for _, g in ms[:40]]
        def score(m):
            r, g = m
            return -(sum(overlap(g, h) for h in near if h != g) / len(near) - 0.35 * r), g
        return [g for _, g in sorted(ms, key=score)]
    (folder / 'links').mkdir(exist_ok=True)
    for i in range(0, len(order), LINK_SHARD):
        with open(folder / 'links' / f'{i // LINK_SHARD:03d}.txt', 'w', encoding='utf8', newline='\n') as f:
            for w in order[i:i + LINK_SHARD]:
                f.write(' '.join(b36(g) for g in best_first(w)) + '\n')
    out = []
    for g in groups:
        x = {'x': g['x'], 'm': ' '.join(b36(idx[t]) for t in g['t'])}
        if g['r']:
            x['r'] = g['r']
        if 'core' in g:
            x['c'] = g['core']
            if g['list']:
                x['l'] = 1
        out.append(x)
    n = write_shards(folder / 'groups', out, SHARD)
    en = collections.defaultdict(lambda: ([], []))
    for gi, g in enumerate(groups):
        for head, _, es in g['x']:
            h = re.sub(r'-\d+$', '', head).lower()
            if gi not in en[h][0]:
                en[h][0].append(gi)
            for e in es:
                e = re.sub(r'\s*\([^)]*\)\s*', ' ', e).strip().lower()
                if e and gi not in en[e][0] and gi not in en[e][1]:
                    en[e][1].append(gi)
    with open(folder / 'english.txt', 'w', encoding='utf8', newline='\n') as f:
        for w in sorted(en):
            a, b = en[w]
            b = [x for x in b if x not in a]
            f.write('\t'.join([w, ' '.join(map(b36, a)), ' '.join(map(b36, b))]).rstrip('\t') + '\n')
    return order, n, len(en)


def write_usage(se, de, kg, sw, dw, kw):
    """How common a word is, used only for ordering results. Sabdatharavali and Datuk:
    in how many entries the meanings use it, as key <TAB> count. Kurup: in how many
    groups it stands, one number for each line of words.txt."""
    known = {key(w) for w in (*sw, *dw, *kw)}
    for name, entries in (('sabdatharavali', se), ('datuk', de)):
        n = Counter()
        for e in entries:
            here = set()
            for d in e['d']:
                if d[0] != 'p':
                    for m in MLW.finditer(d[1]):
                        # പഴ. പ്ര. ഉദാ. are abbreviations, not words
                        if not (d[1][m.end():m.end() + 1] == '.' and len(aksharas(m.group())) < 3):
                            here.add(key(m.group()))
            n.update(here & known)
        with open(OUT / name / 'usage.txt', 'w', encoding='utf8', newline='\n') as f:
            for k in sorted(n, key=lambda k: (-n[k], k)):
                f.write(f'{k}\t{n[k]}\n')
    n = Counter(t for g in kg for t in g['t'])
    (OUT / 'ekkurup' / 'usage.txt').write_text('\n'.join(str(n[w]) for w in kw) + '\n', encoding='utf8')


def write_ledger(name, head, rows):
    buf = io.StringIO()
    buf.write('\t'.join(head) + '\n')
    for r in rows:
        buf.write('\t'.join(str(x).replace('\t', ' ').replace('\n', ' ') for x in r) + '\n')
    with open(REP / f'ledger-{name}.tsv.gz', 'wb') as f:
        with gzip.GzipFile(filename='', fileobj=f, mode='wb', mtime=0) as z:
            z.write(buf.getvalue().encode('utf8'))


def main():
    random.seed(7)
    log = collections.defaultdict(list)
    heads, wov = overrides()
    print('reading sources')
    rs, rd, rk = load.stv(), load.datuk(), load.kurup()

    # words that need no expansion are the evidence for those that do
    lex, ref = set(), set()
    for _, ar in rs:
        ref.update(MLW.findall(stv_fixed(' '.join(ar.itertext()))))
        for x in stv_fixed(ar.findtext('k') or '').split(','):
            if not re.search('[-()]', x):
                lex.add(key(x))
    for d in rk:
        for s in d['senses']:
            for g in s['ml']:
                for x in g:
                    x = kurup_fixed(str(x))
                    ref.update(MLW.findall(x))
                    if '(' not in x:
                        lex.add(key(x))
    rv = RVowel(ref)
    for d in rd:
        for x in datuk_fixed(d['entry']).split(','):
            if not re.search('[-()]', x):
                lex.add(key(rv.text(x)))
    lex.discard('')

    print('Sabdatharavali')
    se, sl = build_stv(rs, Expander(lex), heads['stv'], log)
    print('Datuk')
    de, dl = build_datuk(rd, Expander(lex, adds=True), rv, heads['datuk'], wov, log)
    print('Kurup')
    stv_defs = collections.defaultdict(list)
    for e in se:
        for w in e['w']:
            stv_defs[key(w)] += [x[1] for x in e['d'] if x[0] == 'd'] + e.get('s', [])
    kg, kl, kst = build_kurup(rk, lex, stv_defs, log)

    print('writing')
    for n in ('sabdatharavali', 'datuk', 'ekkurup'):
        shutil.rmtree(OUT / n, ignore_errors=True)
    REP.mkdir(parents=True, exist_ok=True)
    sw, ns = write_dictionary('sabdatharavali', se)
    dw, nd = write_dictionary('datuk', de)
    kw, nk, nen = write_kurup(kg)
    write_usage(se, de, kg, sw, dw, kw)
    for n in ('sabdatharavali', 'datuk', 'ekkurup'):
        shutil.copy(ROOT / 'sources' / n / 'LICENSE', OUT / n / 'LICENSE')
        shutil.copy(ROOT / 'sources' / n / 'CREDITS.md', OUT / n / 'CREDITS.md')
    manifest = {
        'format': 1,
        'sources': {
            'sabdatharavali': {'name': 'ശബ്ദതാരാവലി', 'type': 'ml-ml', 'licence': 'CC BY-SA 4.0', 'words': len(sw),
                               'entries': len(se), 'shard': SHARD, 'files': ns},
            'datuk': {'name': 'Datuk', 'type': 'ml-ml', 'licence': 'ODbL 1.0', 'words': len(dw),
                      'entries': len(de), 'shard': SHARD, 'files': nd},
            'ekkurup': {'name': 'E.K. Kurup', 'type': 'en-ml', 'licence': 'CC BY-SA 4.0', 'words': len(kw), 'groups': len(kg),
                        'shard': SHARD, 'files': nk, 'linkShard': LINK_SHARD, 'english': nen},
        },
    }
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n', encoding='utf8')
    write_ledger('sabdatharavali', ['raw number', 'file', 'headword', 'fate', 'note', 'app entry'], sl)
    write_ledger('datuk', ['raw id', '', 'headword', 'fate', 'note', 'app entry'], dl)
    write_ledger('ekkurup', ['raw head.sense.group', 'english', 'part of speech', 'fate', 'note', 'app group'], kl)
    report.write(REP, locals())


if __name__ == '__main__':
    main()

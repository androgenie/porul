"""Quality report and review lists, written to docs/reports/."""
import collections
import random
import re

from common import ML, aksharas, has_u_virama, key, loose_key, second

Counter = collections.Counter


def tsv(path, head, rows):
    with open(path, 'w', encoding='utf8', newline='\n') as f:
        f.write('\t'.join(head) + '\n')
        for r in rows:
            f.write('\t'.join(str(x).replace('\t', ' ').replace('\n', ' ') for x in r) + '\n')


def guru(w):
    """Simple rule for the comparison figures only. The app uses app/js/metre.js."""
    a = aksharas(w)
    out = ''
    for i, x in enumerate(a):
        heavy = (re.search('[ാീൂേോൈൗആഈഊഏഓഐഔംഃൺ-ൿ]', x)
                 or i + 1 < len(a) and re.match('[ക-ഹ]്[ക-ഹ]', a[i + 1]))
        out += '-' if heavy else 'u'
    return out


def write(rep, v):
    log, se, de, kg = v['log'], v['se'], v['de'], v['kg']
    n = lambda x: f'{x:,}'
    # review lists
    tsv(rep / 'datuk-restored-vowels.tsv', ['id', 'before', 'after', 'evidence'], log['datuk_vowel'])
    tsv(rep / 'datuk-repaired-letters.tsv', ['id', 'before (□ = lost letter)', 'after'], log['datuk_letters'])
    tsv(rep / 'manual-decisions.tsv', ['source', 'printed', 'words', 'reason'],
        [('Sabdatharavali',) + x for x in log['stv_manual']] + [('Datuk ' + x[0],) + x[1:] for x in log['datuk_manual']])
    tsv(rep / 'headwords-unresolved.tsv', ['source', 'printed headword', 'part left out', 'words kept'], log['unresolved'])
    tsv(rep / 'headwords-odd-spelling.tsv', ['source', 'printed headword', 'words'], log['odd'])
    tsv(rep / 'kurup-rejected.tsv', ['english head', 'as typed', 'reason'], log['kurup_rejected'])
    tsv(rep / 'kurup-spaces-added.tsv', ['english head', 'as typed', 'after'], log['kurup_missing space added'])
    tsv(rep / 'kurup-big-groups.tsv', ['english head', 'words', 'judged as', 'shown first', 'synonym evidence', 'kind evidence', 'first words'],
        sorted(log['big'], key=lambda r: -r[1]))
    split = [(('Sabdatharavali' if i == 0 else 'Datuk'), e['h'], ' | '.join(e['w']))
             for i, es in enumerate((se, de)) for e in es if len(e['w']) > 1]
    tsv(rep / 'headwords-split.tsv', ['source', 'printed headword', 'words'], split)

    # words
    K = {'S': {key(w) for w in v['sw']}, 'D': {key(w) for w in v['dw']}, 'K': {key(w) for w in v['kw']}}
    one = {s: {k for k in ks if ' ' not in k} for s, ks in K.items()}
    L = {s: collections.defaultdict(set) for s in K}
    for s in K:
        for k in one[s]:
            L[s][loose_key(k)].add(k)
    loose_sd = [k for k in L['S'] if k in L['D'] and not (L['S'][k] & L['D'][k])]
    a, b, c = one['S'], one['D'], one['K']
    allw = a | b | c
    fates = {}
    for name, led in (('Sabdatharavali', v['sl']), ('Datuk', v['dl']), ('E.K. Kurup groups', v['kl'])):
        fates[name] = Counter(r[3] for r in led)
    raw = {'Sabdatharavali': len(v['rs']), 'Datuk': len(v['rd']),
           'E.K. Kurup groups': sum(len(s['ml']) for d in v['rk'] for s in d['senses'])}
    kst = v['kst']

    # trial numbers, Datuk only
    dk = one['D']
    T = [
        ('Words', 76375, len(dk)),
        ('Second akshara ത്ത', 1139, sum(second(k) == 'ത്ത' for k in dk)),
        ('Second akshara ക്ഷ', 801, sum(second(k) == 'ക്ഷ' for k in dk)),
        ('Second akshara ല്ല', 568, sum(second(k) == 'ല്ല' for k in dk)),
        ('Second akshara exactly ക്ഷി', 163, sum(len(x := aksharas(k)) > 1 and re.sub('[ംഃൺ-ൿ]+$', '', x[1]) == 'ക്ഷി' for k in dk)),
        ('ക്ഷ with – ∪ –', 81, sum(second(k) == 'ക്ഷ' and guru(k) == '-u-' for k in dk)),
        ('Ending ന്ദനം', 49, sum(k.endswith('ന്ദനം') for k in dk)),
        ('Ending മാല', 49, sum(k.endswith('മാല') for k in dk)),
        ('ക്ഷ second and നം ending', 20, sum(second(k) == 'ക്ഷ' and k.endswith('നം') for k in dk)),
        ('ക്ഷ second, Sabdatharavali and Datuk', 1098, sum(second(k) == 'ക്ഷ' for k in a | b)),
        ('ക്ഷ second, all three', 2201, sum(second(k) == 'ക്ഷ' for k in allw)),
    ]
    ev = Counter(r[3] for r in log['datuk_vowel'])
    o = []
    w = o.append
    w('# Data quality report\n\nWritten by `tools/build.py`. Do not edit by hand.\n')
    w('## Every raw entry accounted for\n')
    w('| | Raw | Kept | Split | Merged | Rejected | Total |\n|---|---|---|---|---|---|---|')
    for s, f in fates.items():
        tot = sum(f.values())
        w(f"| {s} | {n(raw[s])} | {n(f['kept'])} | {n(f['split'])} | {n(f['merged'])} | {n(f['rejected'])} | {n(tot)} {'✓' if tot == raw[s] else '✗ MISMATCH'} |")
    w('\n- **Kept:** one entry, one word. **Split:** one entry that can be found under several words. '
      '**Merged:** joined to another entry of the same source, nothing lost')
    w('- The fate of each entry is in `ledger-*.tsv.gz`')
    for s, led in (('Sabdatharavali', v['sl']), ('Datuk', v['dl'])):
        r = Counter(x[4] for x in led if x[3] == 'merged')
        w(f"- {s} merges: " + '; '.join(f'{k}: {n(c_)}' for k, c_ in r.items()))
    w('\n### Kurup words\n\n| | Count |\n|---|---|')
    for k_, x in kst.items():
        w(f'| {k_[0].upper() + k_[1:]} | {n(x)} |')
    placed = sum(len(g['t']) for g in kg)
    calc = (kst['raw terms'] + kst['terms added by splitting'] - kst['repeats inside a group'] - kst['terms rejected']
            - kst['terms rejoined into a bracket list'] - kst['cross references'] - kst['words of identical groups, stored once'])
    w(f"| Word places in the app data | {n(placed)} {'✓ adds up' if calc == placed else '✗ expected ' + n(calc)} |")
    w('\n## Words in the app\n')
    w('| | Searchable forms | Different words | of them single words |\n|---|---|---|---|')
    for s, nm, ws in (('S', 'Sabdatharavali', v['sw']), ('D', 'Datuk', v['dw']), ('K', 'E.K. Kurup', v['kw'])):
        w(f'| {nm} | {n(len(ws))} | {n(len(K[s]))} | {n(len(one[s]))} |')
    w(f"| **All three together** | | **{n(len(K['S'] | K['D'] | K['K']))}** | **{n(len(allw))}** |")
    w('\n### The same word across sources (single words)\n\n| | Words |\n|---|---|')
    for nm, x in (('In all three', a & b & c), ('Sabdatharavali and Datuk only', (a & b) - c), ('Sabdatharavali and Kurup only', (a & c) - b),
                  ('Datuk and Kurup only', (b & c) - a), ('Only Sabdatharavali', a - b - c), ('Only Datuk', b - a - c), ('Only Kurup', c - a - b)):
        w(f'| {nm} | {n(len(x))} |')
    w(f"\nAnother **{n(len(loose_sd))}** words are in both Sabdatharavali and Datuk but spelled differently, such as "
      + ', '.join(f"{sorted(L['S'][k])[0]} / {sorted(L['D'][k])[0]}" for k in random.sample(sorted(loose_sd), 6))
      + '. They stay separate entries. The app shows them on one page (`looseKey()` in `app/js/text.js`).')
    w('\n## Repairs\n')
    w(f"- **Datuk, lost ്രേ ്രോ ്രൈ:** {n(len(log['datuk_vowel']))} headwords restored. Evidence: "
      + ', '.join(f'{k_ or "other forms"} {n(x)}' for k_, x in ev.most_common()) + '. List: `datuk-restored-vowels.tsv`')
    w(f"- **Datuk, other letters** (ഹ്ന, misplaced signs, ്ര്യ, visarga, stray spaces): {n(len(log['datuk_letters']))} headwords. List: `datuk-repaired-letters.tsv`")
    w(f"- **Datuk opposites** marked with x stored separately: {n(len(log['ant']))}")
    w(f"- **Decided by hand:** {n(len(log['stv_manual']) + len(log['datuk_manual']))} headwords. List: `manual-decisions.tsv`")
    w(f"- **Kurup:** {n(len(log['kurup_split at full stop']))} items split at a full stop, {n(len(log['kurup_missing space added']))} missing spaces added")
    w('\n## Left for review\n')
    w(f"- {n(len(log['unresolved']))} headword parts whose reading is unclear. The printed headword still shows them; only the extra search form is missing. `headwords-unresolved.tsv`")
    w(f"- {n(len(log['odd']))} headwords with letters that do not combine properly. `headwords-odd-spelling.tsv`")
    w(f"- {n(len(log['kurup_rejected']))} Kurup items rejected. `kurup-rejected.tsv`")
    w('\n## Oversized Kurup groups\n')
    big = log['big']
    w(f"{len(big)} groups have more than 100 words after identical groups were joined. No word was removed. Likely synonyms are placed first and "
      f"{sum(r[2] != 'synonyms' for r in big)} groups are marked as a list of kinds (such as every plant under \"plant\").\n")
    w('| English head | Words | Judged as | Shown first | First words |\n|---|---|---|---|---|')
    for r in sorted(big, key=lambda r: -r[1])[:14]:
        w(f'| {r[0]} | {n(r[1])} | {r[2]} | {r[3]} | {", ".join(r[6].split(", ")[:7])} |')
    w('\n## Compared with the planning trial (Datuk only unless noted)\n\n| | Trial | Now |\n|---|---|---|')
    for t, x, y in T:
        w(f'| {t} | {n(x)} | {n(y)} |')
    w('\nThe repairs and split headwords explain the rises. Before, a line such as അസമത, -ത്വം counted as one word.')
    (rep / 'QUALITY-REPORT.md').write_text('\n'.join(o) + '\n', encoding='utf8')
    print('\n'.join(o))

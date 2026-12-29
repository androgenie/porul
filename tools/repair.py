"""Repairs for systematic typing and conversion errors.

Datuk was converted from an old ASCII font and lost some joined letters:
  * every ്രേ ്രോ ്രൈ lost part of its vowel (ക്രോധം became ക്രാധം)
  * ഹ്ന became an invisible soft hyphen
  * സ്തോ, ക്തേ ... have the vowel sign in the wrong place
  * ്ര്യ is stored as ്യ്ര
Kurup has doubled vowel signs and stray virama.
"""
import bisect
import re
from collections import Counter, defaultdict

from common import C, SIGN, clean, key, sort_key

MLW = re.compile('[\u0d02-\u0d57\u0d7a-\u0d7f]+')


def reorder(s):
    """Vowel sign typed before the virama: സേ്താത്രം -> സ്തോത്രം."""
    s = re.sub(f'({C})([െേൈ])((?:്{C})+)', r'\1\3\2', s)
    return s.replace('ോ', 'ോ').replace('ൊ', 'ൊ')


def datuk_fixed(s):
    """Datuk repairs that need no context."""
    s = clean(s.replace('\xad', 'ഹ്ന'))
    s = reorder(s)
    s = s.replace('്യ്ര', '്ര്യ')
    s = s.replace('ൻറ', 'ന്റ')
    s = re.sub('(?<=[ക-ഹാ-്]):(?=[ക-ഹ])', 'ഃ', s)
    s = re.sub(r'(?<!\S)സം (?=[യരലവശസഹ])', 'സം', s)
    s = s.replace('ങ് ക്ത', 'ങ്ക്ത')
    s = s.replace('സമ്യോ', 'സംയോ').replace('ഷ്റ്റ്ര', 'ഷ്ട്ര')
    return s


def stv_fixed(s):
    """Sabdatharavali text is clean; only ൂ് typed for ു് and colon for visarga."""
    s = re.sub('ൂ്(?![ക-ഹ])', 'ു്', clean(s))
    return re.sub('(?<=[ക-ഹാ-്]):(?=[ക-ഹ]|$)', 'ഃ', s)


def kurup_fixed(s):
    s = clean(s).replace('െെ', 'ൈ')
    s = re.sub('െൈ|ൈെ', 'ൈ', s)
    s = s.replace('കെൊര്യം', 'കൈകാര്യം').replace('പ്രേൗഢാ', 'പ്രൗഢോ').replace('വൈിവ', 'വൈവ').replace('വൈിച', 'വൈച')
    s = re.sub('െ([ുൂൊ])', r'\1', s)                 # two vowel signs typed: ചെുവപ്പ് is ചുവപ്പ്
    s = re.sub('([ൺ-ൿ])്', r'\1', s)                  # chillu needs no virama
    s = s.replace('ഷി്ട', 'ഷ്ട').replace('നി്ഷ്', 'നിഷ്')
    s = re.sub('്{2,}', '്', s)
    s = re.sub(f'({SIGN})\\1+', r'\1', s)
    s = s.replace('ന്റെ്', 'ന്റ്').replace('ന്റെേ', 'ന്റേ')
    s = re.sub('ീ്യ', 'ീയ', s)
    s = reorder(s)
    return re.sub('(?<=[ക-ഹാ-്]):(?=[ക-ഹ])', 'ഃ', s)


# ---------------------------------------------------------------- lost ്ര vowels
SLOT = re.compile('്ര(ാ)?(?![ി-്ൗാ])')
LEFT, RIGHT = 7, 9


class RVowel:
    """Puts back the vowel after ്ര using how the clean sources spell it.

    For each doubtful place we look for the longest stretch of letters around
    it that also occurs in the reference words, and see which vowel they use.
    """
    ALT = {'ാ': ['ാ', 'ോ'], '': ['', 'േ', 'ൈ']}

    def __init__(self, ref_words):
        self.ref, self.extra = set(ref_words), set()
        self.refresh()

    def seen(self, w):
        return w in self.ref

    def refresh(self):
        self.n = defaultdict(Counter)       # (left, right) context -> vowel counts
        for w in sorted(self.ref | self.extra):       # sorted: same result every run
            for m in re.finditer('്ര([ാോേൈ]?)(?![ി-്ൗാ])', w):
                v = m.group(1)
                cls = 'ാ' if v in 'ാോ' and v else ''
                l, r = w[max(0, m.start() - LEFT):m.start()], w[m.end():m.end() + RIGHT]
                if m.start() <= LEFT:
                    l = '^' + l
                if len(w) - m.end() <= RIGHT:
                    r += '$'
                for i in range(len(l)):
                    for j in range(len(r) + 1):
                        self.n[cls, l[i:], r[:j]][v] += 1
        self.memo = {}

    def decide(self, w, m):
        """-> (vowel, strength). strength: letters of context that agree."""
        cls = m.group(1) or ''
        l, r = w[max(0, m.start() - LEFT):m.start()], w[m.end():m.end() + RIGHT]
        if m.start() <= LEFT:
            l = '^' + l
        if len(w) - m.end() <= RIGHT:
            r += '$'
        for size in range(len(l) + len(r), 0, -1):
            tot = Counter()
            for i in range(1, len(l) + 1):
                j = size - i
                if 0 <= j <= len(r):
                    c = self.n.get((cls, l[-i:], r[:j]))
                    if c:
                        tot.update(c)
            if tot:
                (v, a), = tot.most_common(1)
                return v, size, a / sum(tot.values()), a
        return cls, 0, 0.0, 0

    def word(self, w):
        """-> (repaired word, True if some place stayed doubtful)"""
        if w in self.memo:
            return self.memo[w]
        out, pos, low = '', 0, False
        for m in SLOT.finditer(w):
            old = m.group(1) or ''
            v, size, share, n = self.decide(w, m)
            if v != old and not (share >= 0.7 and (size >= 6 or (size >= 4 and n >= 3))):
                v = old
                low = True
            out += w[pos:m.start()] + '്ര' + v
            pos = m.end()
        self.memo[w] = (out + w[pos:], low)
        return self.memo[w]

    def text(self, s):
        return MLW.sub(lambda m: self.word(m.group())[0], s) if '്ര' in s else s


def options(w):
    """Every spelling a damaged word could stand for (first two places only)."""
    ms = list(SLOT.finditer(w))[:2]
    out = [w]
    for m in reversed(ms):
        out = [o[:m.start()] + '്ര' + v + o[m.end():] for o in out
               for v in RVowel.ALT[m.group(1) or '']]
    return out


def order_repair(heads, rv):
    """Repair Datuk headwords with two witnesses: alphabetical position and the
    reference spellings. heads: cleaned first forms in file order.
    -> list of (repaired, how) with how in '', 'order', 'spelling', 'both', 'doubt'."""
    keys = [key(h) for h in heads]
    sure = [i for i, k in enumerate(keys) if not SLOT.search(k)]
    sk = [sort_key(k) for k in keys]
    res = []
    for i, k in enumerate(keys):
        if not SLOT.search(k):
            res.append((k, ''))
            continue
        spell, low = rv.word(k) if ' ' not in k else (rv.text(k), False)
        p = bisect.bisect_left(sure, i)
        before, after = sure[max(0, p - 7):p], sure[p:p + 7]
        opts = options(k)
        if spell not in opts:
            opts.append(spell)

        def fit(o):
            s = sort_key(o)
            return sum(sk[j] <= s for j in before) + sum(sk[j] >= s for j in after)
        fits = {o: fit(o) for o in opts}
        best = max(fits.values())
        top = [o for o in opts if fits[o] == best]
        if fits[k] <= best - 4:                       # clearly out of place as typed
            pick = spell if spell in top else top[0]
            how = 'both' if spell == pick else 'order'
            if len(top) > 1 and spell not in top:
                how = 'doubt'
        elif spell != k and fits[spell] <= fits[k] - 4:
            pick, how = k, ''                         # position says it was right
        else:
            pick, how = spell, 'spelling' if spell != k else ('doubt' if low else '')
        res.append((pick, how))
    return res

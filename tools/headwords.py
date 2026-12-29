"""Turn a printed headword line into the separate words it stands for.

  അഭിഭരം, അതിഭാരം        two words
  അസമത, -ത്വം            അസമത, അസമത്വം        (ending replaces the tail)
  അംഗുലിമാലൻ, അംഗുലീ-    അംഗുലിമാലൻ, അംഗുലീമാലൻ (beginning replaces the front)
  കസ്തീര(ക)ം             കസ്തീരം, കസ്തീരകം     (letters may be added)
  അംസല(ള)ൻ               അംസലൻ, അംസളൻ         (letter may be replaced)

Print does not say which reading is meant, so each possible word gets a score:
the letters must line up, and words found elsewhere in the sources win.
A form that scores low is left out and listed for review; the printed
headword is always kept for display.
"""
import re

from common import aksharas, key, malformed

CONS = re.compile('[ക-ഹ]')
CLASSES = ['കഖഗഘഹ', 'ചഛജഝ', 'ടഠഡഢ', 'തഥദധ', 'പഫബഭവ', 'ശഷസ', 'നണഞങമ', 'രറ', 'ലളഴ', 'യജ', 'ചശഷ', 'ഡളലഴ', 'യഴ', 'രല', 'ഥഠ', 'യവ']
CH = {'ൻ': 'ന', 'ർ': 'ര', 'ൽ': 'ല', 'ൾ': 'ള', 'ൺ': 'ണ', 'ൿ': 'ക', 'ം': 'മ'}
# letters that are normally ADDED when a bracket holds them
KA = {'ക', 'ക്ക', 'ന', 'ണ', 'കം', 'ണം', 'നം', 'ം', 'മം', 'വ്', 'വു്', 'വു', 'ൻ', 'ൾ', 'ൽ', 'ർ', 'യ്', 'യു്',
      'ക്ക്', 'വാൻ', 'കൻ', 'കാ', 'ണി', 'ണീ', 'പ്പ്', 'ക്കൾ'}
VOWEL = dict(zip('ആഇഈഉഊഎഏഐഒഓ', 'ാിീുൂെേൈൊോ'))


def similar(a, b):
    a, b = CH.get(a, a), CH.get(b, b)
    if a == b:
        return 3.0
    return 1.6 if any(a in c and b in c for c in CLASSES) else 0.0


def common_tail(a, b):
    n = 0
    while n < min(len(a), len(b)) and a[-1 - n] == b[-1 - n]:
        n += 1
    return n


def common_head(a, b):
    n = 0
    while n < min(len(a), len(b)) and a[n] == b[n]:
        n += 1
    return n


def naks(s):
    return len(aksharas(s))


class Expander:
    def __init__(self, lexicon, adds=False):
        self.lex = lexicon          # set of keys known from plain headwords
        self.adds = adds            # True for Datuk: a bracket always means added letters

    def known(self, w):
        return key(w) in self.lex

    def word_like(self, w):
        """known as a word by itself, in any common ending"""
        k = key(w)
        return len(k) >= 2 and any(v in self.lex for v in (k, k[:-1] + 'ം', k[:-1] + 'ൻ', k[:-1], k + 'ം'))

    # -- ending replaces the tail of base
    def tail(self, base, s, need=2.4):
        best = (-9, None)
        if s[0] == 'അ' and len(s) > 2 and CONS.match(s[1]):    # -അമുക്കി joins as -മുക്കി
            s = s[1:]
        m = re.search('((?:[ക-ഹ]്)*[ക-ഹ]്|[ൺ-ൿ])$', base)
        if re.match('([ൺ-ൿ]|[ക-ഹ]്)$', s):                      # സാക്ഷാത്, -ൽ ; ഭിഷക്ക്, -ജ്
            return base[:m.start()] + s if m and m.start() else None
        if s in ('ക', 'കം', 'കൻ', 'ക്കാരൻ'):                    # ഘനസാരം, -കം
            c = re.sub('[ംൻ]$', '', base) + s
            best = (3.0 + (3 if self.known(c) else 0), c)
        v = VOWEL.get(s[0])
        if v:                                                    # കയ്യേറ്റം, -ഏറൽ
            for i in range(2, len(base)):
                if base[i] == v:
                    sc = 2.2 + 0.4 * common_head(base[i + 1:], s[1:]) - 0.15 * abs(len(base) - i - len(s))
                    best = max(best, (sc, base[:i] + v + s[1:]))
            return best[1] if best[0] >= need else None
        for i in range(1, len(base)):
            if not (CONS.match(base[i]) or base[i] in CH):
                continue
            if base[i - 1] == '്' and not CONS.match(s[0]):
                continue
            t = base[i:]
            cand = base[:i] + s
            if malformed(cand) or cand == base:
                continue
            sc = (similar(base[i], s[0]) + 0.6 * common_tail(t, s) + 0.5 * common_head(t, s)
                  - 0.35 * abs(len(t) - len(s)))
            if base[i - 1] == '്':
                sc -= 0.8
            if self.known(cand):
                sc += 3 if naks(cand) > 2 else 1.5
            if naks(t) == naks(s) == 1 and base[i - 1] != '്' and similar(base[i], s[0]):
                sc += 1.2
            if naks(t) > 1 and naks(s) > 1 and self.word_like(t) and self.word_like(s):
                sc = max(sc, 3.0 + 0.5 * similar(base[i], s[0]) + (0.6 if self.word_like(base[:i]) else 0)
                         + (1 if self.known(cand) else 0))
            sc += 0.01 * i
            best = max(best, (sc, cand))
        return best[1] if best[0] >= need else None

    # -- beginning replaces the front of base
    def front(self, base, p, need=1.9):
        best = (-9, None)
        for i in range(1, len(base)):
            if base[i] in '്ംഃ' or re.match('[ാ-ൗ]', base[i]) or base[i] in CH and base[i] != 'ം':
                continue
            shut = p[-1] in 'ംൺൻർൽൾൿ്'                   # p ends in a closed letter
            if base[i - 1] == '്' and not shut:
                continue
            h, cand = base[:i], p + base[i:]
            if malformed(cand) or cand == base:
                continue
            n = 0
            while n < min(len(h), len(p)) and h[n] == p[n]:
                n += 1
            sc = 1.0 + 0.4 * n - 0.5 * abs(len(h) - len(p))
            lh = re.findall('[ക-ഹ]', h)
            lp = re.findall('[ക-ഹ]', p)
            if lh and lp:
                sc += similar(lh[-1], lp[-1]) * 0.7
            elif not lh and not lp:
                sc += 1.5
            if base[i - 1] == '്':
                sc += 2
            elif shut and re.match('[ക-ഹ]്', base[i:]):
                sc -= 2
            if self.known(cand):
                sc += 3
            best = max(best, (sc, cand))
        return best[1] if best[0] >= need else None

    # -- one bracket: A(x)B -> list of words, unresolved flag
    def bracket(self, a, x, b, gloss):
        x = x.strip()
        if a[-1:] == 'ം' and b[:1] == 'ം':                      # ഭദ്രം(ക)ം is a slip for ഭദ്ര(ക)ം
            a = a[:-1]
        plain = a + b
        if not x:
            return [plain], False
        if x.startswith('-'):
            t = self.tail(plain, x.strip('-').strip())
            return ([plain, t], False) if t else ([plain], True)
        opts = []
        ins = a + x + b
        n = naks(x)
        if a[-1] in 'ംൻ' and x[-1] == a[-1] and not b:          # പ്രദീപം(കം): the new ending takes over
            last = re.findall('[ക-ഹ]', a)
            opts.append((2.0 if last and similar(last[-1], x[0]) else 3.0, a[:-1] + x))
        elif not malformed(ins):
            sc = 2.6 if x in KA else 0
            if x in ('ക', 'ന', 'ണ'):
                sc = 4.2
            if x in ('യ്', 'യു്', 'വ്', 'വു്') and a[-1] in 'ാൂുി':
                sc = 6
            if self.adds and not (len(x) > 2 and aksharas(x)[0][:1] in aksharas(a)[-1]):
                sc = 6
            if len(b) > 1 and b[0] in CH and b[0] != 'ം':       # പ(ക)ർണ്ണി: the chillu belongs to the bracket letter
                sc = 0
            if self.known(ins):
                sc += 3 if naks(ins) > 2 else 1.5
            opts.append((sc, ins))
        if re.match('[ൺ-ൿംഃ]$', x) and b in ('ം', 'ൻ', 'ൾ', ''):
            opts.append((3.5 if b else 2.0, a + x))
        if not b and re.match('[ൺ-ൿ]$', x) and a[-1] == '്':     # ചേല്(ൽ)
            opts.append((4.0, re.sub('(?:[ക-ഹ]്)+$', '', a) + x))
        if a[-1] in CH and not b:                               # സംസൽ(ത്തു്), അകൽ(ല്)
            if x[0] == CH[a[-1]] and x[1:2] == '്' or (a[-1], x[0]) in {('ൽ', 'ത'), ('ൽ', 'ദ'), ('ൾ', 'ട'), ('ൽ', 'സ')}:
                opts.append((4.0, a[:-1] + x))
        for i in range(len(a) - 1, 0, -1):                      # x replaces the end of a
            if not (CONS.match(a[i]) or a[i] in CH):
                continue
            c, t = a[:i] + x + b, a[i:]
            if malformed(c) or c == plain:
                continue
            part = len(x) >= 4 and self.word_like(t) and self.word_like(x) and self.word_like(a[:i])
            if naks(t) > n and not part:
                continue
            sim, tail_ = similar(a[i], x[0]), common_tail(t, x)
            if not sim and not tail_ and not part:
                continue
            sc = sim + 0.6 * tail_ + 0.4 * common_head(t, x) - 0.35 * abs(len(t) - len(x))
            if naks(t) == n == 1 and (sim or t[-1] == x[-1]):
                sc += 1.2
            if a[i - 1] == '്':
                sc -= 0.8
            if not CONS.match(x[0]) and x[0] not in CH:
                sc -= 2
            if self.known(c):
                sc += 3 if naks(c) > 2 else 1.5
            if part:
                sc += 2.8
            opts.append((sc, c))
        if b and CONS.match(b[0]) and CONS.match(x[0]) and n == 1:   # നിം(ബു)ബൂകം: x replaces the start of b
            f = aksharas(b)[0]
            c = a + x + b[len(f):]
            if not malformed(c) and c != plain:
                sc = similar(b[0], x[0]) + (0.5 if self.known(c) else 0)
                if sc:
                    opts.append((sc + 0.8, c))
        if len(x) >= 3 and x[0] == a[0]:                 # the whole word again
            c = x + b
            if not malformed(c):
                opts.append((1 + (3 if self.known(c) else 0) + 0.3 * len(x) - 0.5 * abs(len(x) - len(a)), c))
        if x[0] in 'അആഇഈഉഊഋഎഏഐഒഓഔ' and len(x) >= 3 and not b:
            opts.append((1 + (3 if self.known(x + b) else 0) + (1 if x[0] == a[0] else 0), x + b))
        if not opts:
            return [plain], True
        sc, w = max(opts)
        if sc < (3.0 if gloss else 2.2) or w == plain:
            return [plain], True
        return [plain, w], False

    def brackets(self, s):
        """Expand every bracket in one word. -> (words, unresolved)"""
        m = re.search(r'(\s*)\(([^()]*)\)(\s*)', s)
        if not m:
            return [re.sub('[()]', '', s).strip()], False
        a, x, b = s[:m.start()].strip(), m.group(2), s[m.end():].strip()
        if not a:                                          # (x)B: x is optional
            out, bad = self.brackets(b)
            return out + [x + out[0]] if x and not malformed(x + out[0]) else out, bad
        words, bad = [], False
        for i, alt in enumerate(re.split(r'\s*,\s*', x)):
            bplain = re.sub(r'\([^()]*\)', '', b)
            w, u = self.bracket(re.sub('[()]', '', a), alt, bplain, bool(m.group(1)) and not b)
            bad = bad or u
            words += [v for v in w if v not in words]
        if '(' in b:                                       # second bracket: expand on the plain form
            more, u = self.brackets(re.sub('[()]', '', a) + b)
            bad = bad or u
            words += [v for v in more if v not in words]
        return words, bad

    def expand(self, head):
        """-> (words, list of parts that could not be resolved)"""
        s = re.sub(r'\.?\s+-(?=\S)', ', -', head)
        s = re.sub(r'\.-', ', -', s)
        parts, depth, cur = [], 0, ''
        for ch in s:
            depth += (ch == '(') - (ch == ')')
            if ch in ',;' and depth <= 0:
                parts.append(cur)
                cur = ''
            else:
                cur += ch
        parts.append(cur)
        parts = [p.strip(' .') for p in parts if p.strip(' .')]
        words, bad, base = [], [], None
        parts = [q for p in parts for q in
                 ([t + '-' for t in p.strip('-').split('-')] if re.match('[^-]+-[^-]+-$', p) else [p])]
        for p in parts:
            if base is None:
                w, u = self.brackets(p)
                base = w[0]
            elif p.startswith('-') or p.endswith('-'):
                core = p.strip('- ')
                forms, u = [], False
                inner, _ = self.brackets(core)
                for c in inner:
                    if p.startswith('-') and p.endswith('-'):
                        f = None
                    elif p.startswith('-'):
                        f = self.tail(base, c)
                    else:
                        f = self.front(base, c)
                    if f:
                        forms.append(f)
                    else:
                        u = True
                w = forms
            else:
                w, u = self.brackets(p)
            if u:
                bad.append(p)
            for v in w:
                v = v.strip()
                if v and key(v) and v not in words:
                    words.append(v)
        return words, bad

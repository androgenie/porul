"""Shared Malayalam text helpers: encoding clean-up, match keys, akshara splitting.

Three levels, never mixed up:
  clean()     fixes encoding only. Safe for display.
  key()       the match key. Two forms with the same key are the same word.
  loose_key() a wider key for "same word, other spelling" (ധർമ്മം / ധർമം).
              Used for suggestions and counts, never to merge entries.
"""
import re
import unicodedata

ZW = re.compile('[\u200b\u200c\u200d\u2060\ufeff]')
CHILLU = {'ണ്\u200d': 'ൺ', 'ന്\u200d': 'ൻ', 'ര്\u200d': 'ർ', 'ല്\u200d': 'ൽ',
          'ള്\u200d': 'ൾ', 'ക്\u200d': 'ൿ'}
CHILLU_RE = re.compile('[ണനരലളക]്\u200d')

C = '[ക-ഺ]'
AKSHARA = re.compile(f'(?:[അ-ഔൠൡ]|{C}(?:്{C})*(?:[ാ-ൌൗ]|്)?)[ംഃൺ-ൿ]*')
ML = re.compile('[\u0d05-\u0d39\u0d60\u0d61\u0d7a-\u0d7f]')
SIGN = '[ാ-ൌൗ]'


def clean(s):
    """Encoding fixes that do not change the spelling a reader sees."""
    s = unicodedata.normalize('NFC', s)
    s = CHILLU_RE.sub(lambda m: CHILLU[m.group()], s)
    s = ZW.sub('', s).replace('\xa0', ' ')
    s = s.replace('ൌ', 'ൗ')                      # old and new au sign, same sound
    s = s.replace('ൻ്റ', 'ന്റ')                   # two encodings of ന്റ
    s = re.sub(r'(?<=[ക-ഹ]) +(?=[ാ-്ൗ])', '', s)   # space typed inside a letter
    return re.sub(r'\s+', ' ', s).strip()


KEY_DROP = re.compile(r"[0-9൦-൯.,;!?'\"‘’“”„()\[\]{}\-–—+*/=₀-₉∙<>]")


def key(s):
    """Match key. Same key = same word."""
    s = clean(s)
    s = re.sub(r'(?<=[\u0d05-\u0d57]):', 'ഃ', s)  # colon typed for visarga
    s = s.replace('ൎ', 'ർ').replace('ൻറ', 'ന്റ')
    s = re.sub('ു്(?![ക-ഹ])', '്', s)              # samvruthokaram: ു് = ്
    s = KEY_DROP.sub('', s).replace(':', '')
    return re.sub(r'\s+', ' ', s).strip()


def has_u_virama(s):
    return bool(re.search('ു്(?![ക-ഹ])', s))


HARD = {'ഖ': 'ക', 'ഘ': 'ഗ', 'ഛ': 'ച', 'ഝ': 'ജ', 'ഠ': 'ട', 'ഢ': 'ഡ', 'ഥ': 'ത', 'ധ': 'ദ',
        'ഫ': 'പ', 'ഭ': 'ബ'}
NASAL = {'ങ': 'കഖഗഘ', 'ഞ': 'ചഛജഝ', 'ണ': 'ടഠഡഢ', 'ന': 'തഥദധ', 'മ': 'പഫബഭ'}


def loose_key(s):
    """Same word in another accepted spelling. Agreed in Round 2: such words share a page.
    app/js/text.js has the same rules; tests/test_rules_match.py compares them on every word."""
    k = key(s)
    k = re.sub('ർ([ക-ഹ])്\\1', r'ർ\1', k)                                    # ധർമ്മം = ധർമം
    k = re.sub('ർ([കഗചജടഡതദപബ])്([ഖഘഛഝഠഢഥധഫഭ])',
               lambda m: 'ർ' + m[2] if HARD[m[2]] == m[1] else m[0], k)      # അർത്ഥം = അർഥം
    k = re.sub('([കഗചജടഡതദപബ])്([ഖഘഛഝഠഢഥധഫഭ])(?=്)',
               lambda m: m[2] if HARD[m[2]] == m[1] else m[0], k)            # മദ്ധ്യം = മധ്യം
    for a, b in (('ൽ', 'ല്'), ('ൻ', 'ന്'), ('ൺ', 'ണ്'), ('ൾ', 'ള്'), ('ൿ', 'ക്')):
        k = re.sub(a + '(?=[ക-ഹ])', b, k)                                    # കൽപം = കല്പം
    k = re.sub('ത്(?=[കപസഭമ])', 'ല്', k)                                      # ഉത്കണ്ഠ = ഉൽകണ്ഠ
    for n, stops in NASAL.items():
        k = re.sub(f'{n}്(?=[{stops}])', 'ം', k)                              # സങ്ഗീതം = സംഗീതം
    return k.replace(' ', '')


def aksharas(s):
    return AKSHARA.findall(s)


def second(s):
    """Prasam key: second akshara without vowel sign, ം, ഃ, chillu or final ്."""
    a = aksharas(s)
    return re.sub('[ാ-ൌൗംഃൺ-ൿ]+$|്$', '', re.sub('[ംഃൺ-ൿ]+$', '', a[1])) if len(a) > 1 else ''


_ORD = {'ം': 'മ', 'ൻ': 'ന', 'ർ': 'ര', 'ൽ': 'ല', 'ൾ': 'ള', 'ൺ': 'ണ', 'ൿ': 'ക'}


def sort_key(k):
    """Dictionary order: chillu and ം sort with their consonant, ് sorts last."""
    return ''.join(_ORD.get(c, '\u0d5f' if c == '്' else c) for c in k)


MALFORMED = re.compile(f'{SIGN}{SIGN}|{SIGN}്|്[ാ-്ൗംഃ]|[ംഃൺ-ൿ]{SIGN}|[ംഃൺ-ൿ]്|(?:^|\\s)[ാ-്ൗംഃ]')


def malformed(s):
    """True if the letters cannot form valid Malayalam (after allowing ു്)."""
    s = re.sub('ു്(?![ക-ഹ])', '്', s).replace('യ്ം', 'യം')      # ഫ്രെയ്ം is a valid loan spelling
    return bool(MALFORMED.search(s))


def b36(n):
    d = '0123456789abcdefghijklmnopqrstuvwxyz'
    r = ''
    while True:
        n, m = divmod(n, 36)
        r = d[m] + r
        if not n:
            return r

// Malayalam text rules. Same rules as tools/common.py; tests compare the two on every word.
//   clean()     encoding fixes only, safe for display
//   key()       match key. Same key = same word
//   looseKey()  same word in another accepted spelling (കർമ്മം / കർമം). Links words, never merges them
const CHILLU = { 'ണ്\u200d': 'ൺ', 'ന്\u200d': 'ൻ', 'ര്\u200d': 'ർ', 'ല്\u200d': 'ൽ', 'ള്\u200d': 'ൾ', 'ക്\u200d': 'ൿ' };

export function clean(s) {
  return s.normalize('NFC')
    .replace(/[ണനരലളക]്\u200d/g, m => CHILLU[m])
    .replace(/[\u200b\u200c\u200d\u2060\ufeff]/g, '').replace(/\xa0/g, ' ')
    .replace(/ൌ/g, 'ൗ').replace(/ൻ്റ/g, 'ന്റ')
    .replace(/(?<=[ക-ഹ]) +(?=[ാ-്ൗ])/g, '')
    .replace(/\s+/g, ' ').trim();
}

/** Three habits of web texts and old fonts, put right for verse: ദു:ഖം with a colon for ഃ, ഉളളിൽ for ഉള്ളിൽ (but not മിഴികളളവേ, where കൾ meets അ), വിഷേ്ണാ for വിഷ്ണോ. Nothing else is touched. */
export const mendSigns = t => t.replace(/([\u0d05-\u0d57]):(?=[ക-ഹ])/g, '$1ഃ')
  .replace(/(^|[^കങ്]|(?:^|[^\u0d00-\u0d7f])ക)ള(?=ള)/g, '$1ള്')
  .replace(/([െേൈ])്([ക-ഹ](?:്[ക-ഹ])*)(ാ?)/g, (_, v, c, a) => '്' + c + (a && v !== 'ൈ' ? v === 'െ' ? 'ൊ' : 'ോ' : v + a));

const DROP = /[0-9൦-൯.,;!?'"‘’“”„()[\]{}\-–—+*/=₀-₉∙<>]/g;
export function key(s) {
  return clean(s)
    .replace(/(?<=[\u0d05-\u0d57]):/g, 'ഃ')
    .replace(/ൎ/g, 'ർ').replace(/ൻറ/g, 'ന്റ')
    .replace(/ു്(?![ക-ഹ])/g, '്')
    .replace(DROP, '').replace(/:/g, '')
    .replace(/\s+/g, ' ').trim();
}

const HARD = { ഖ: 'ക', ഘ: 'ഗ', ഛ: 'ച', ഝ: 'ജ', ഠ: 'ട', ഢ: 'ഡ', ഥ: 'ത', ധ: 'ദ', ഫ: 'പ', ഭ: 'ബ' };
const CHILLU_BASE = { ൽ: 'ല', ൻ: 'ന', ൺ: 'ണ', ൾ: 'ള', ൿ: 'ക' };
const NASALS = [[/ങ്(?=[കഖഗഘ])/g], [/ഞ്(?=[ചഛജഝ])/g], [/ണ്(?=[ടഠഡഢ])/g], [/ന്(?=[തഥദധ])/g], [/മ്(?=[പഫബഭ])/g]];
export function looseKey(s) {
  let k = key(s)
    .replace(/ർ([ക-ഹ])്\1/g, 'ർ$1')
    .replace(/ർ([കഗചജടഡതദപബ])്([ഖഘഛഝഠഢഥധഫഭ])/g, (m, a, b) => HARD[b] === a ? 'ർ' + b : m)
    .replace(/([കഗചജടഡതദപബ])്([ഖഘഛഝഠഢഥധഫഭ])(?=്)/g, (m, a, b) => HARD[b] === a ? b : m)
    .replace(/[ൽൻൺൾൿ](?=[ക-ഹ])/g, m => CHILLU_BASE[m] + '്')
    .replace(/ത്(?=[കപസഭമ])/g, 'ല്');
  for (const [re] of NASALS) k = k.replace(re, 'ം');
  return k.replace(/ /g, '');
}

// ---------------------------------------------------------------- aksharas
const AK = /(?:[അ-ഔൠൡ]|[ക-ഺ](?:്[ക-ഺ])*(?:[ാ-ൌൗ]|്)?)[ംഃൺ-ൿ]*/g;
export const aksharas = s => s.match(AK) || [];

const PARTS = /^([അ-ഔൠൡ]|[ക-ഺ](?:്[ക-ഺ])*)([ാ-ൌൗ]|്)?([ംഃൺ-ൿ]*)$/;
/** One akshara -> { base: consonants or vowel letter, sign, tail: ം ഃ or chillu } */
export function parts(a) {
  const m = PARTS.exec(a);
  return m ? { base: m[1], sign: m[2] || '', tail: m[3] || '' } : { base: a, sign: '', tail: '' };
}
export const isVowelLetter = b => /^[അ-ഔൠൡ]$/.test(b);
export const isKoottaksharam = b => b.includes('്');

// ---------------------------------------------------------------- prasam
const VARGA = { ക: 'ങ', ഖ: 'ങ', ഗ: 'ങ', ഘ: 'ങ', ച: 'ഞ', ഛ: 'ഞ', ജ: 'ഞ', ഝ: 'ഞ', ട: 'ണ', ഠ: 'ണ', ഡ: 'ണ', ഢ: 'ണ', ത: 'ന', ഥ: 'ന', ദ: 'ന', ധ: 'ന', പ: 'മ', ഫ: 'മ', ബ: 'മ', ഭ: 'മ' };
/** After ർ a doubled consonant and a single one are the same: മ്മ = മ, ത്ഥ = ഥ */
export const undouble = c => c.replace(/^([ക-ഹ])്\1/, '$1').replace(/^([കഗചജടഡതദപബ])്([ഖഘഛഝഠഢഥധഫഭ])/, (m, a, b) => HARD[b] === a ? b : m);

/** The consonants of an akshara together with the ർ, ം or chillu before them, in one agreed spelling. */
export function joined(before, base) {
  if (before === 'ർ') return 'ർ' + undouble(base);
  if (before === 'ം') return VARGA[base[0]] ? VARGA[base[0]] + '്' + base : 'ം' + base;
  if (CHILLU_BASE[before]) return CHILLU_BASE[before] + '്' + base;
  return base;
}
/** Second akshara of a word: { before, base, sign, tail, joined } or null */
export function second(a) {
  if (a.length < 2) return null;
  const t = parts(a[0]).tail, p = parts(aksharas(a[1])[0]);              // ക്ഷാത് in സാക്ഷാത് is ക്ഷാ + ത്
  const before = t.slice(-1);
  return { before, ...p, joined: joined(before, p.base) };
}

// ---------------------------------------------------------------- dictionary order
const ORD = { 'ം': 'മ', ൻ: 'ന', ർ: 'ര', ൽ: 'ല', ൾ: 'ള', ൺ: 'ണ', ൿ: 'ക', '്': '\u0d5f' };
export const sortKey = k => k.replace(/[ംൺ-ൿ്]/g, c => ORD[c]);
export const byOrder = (a, b) => { const x = sortKey(a), y = sortKey(b); return x < y ? -1 : x > y ? 1 : a < b ? -1 : a > b ? 1 : 0; };

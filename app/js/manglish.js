// Finds Malayalam words typed in English letters, the way people really type them.
//   roman(k)   one usual spelling of a word:  വീട് -> veedu
//   fold(s)    a wide key where usual variants meet:  veedu, veed, vidu; ambalam, ampalam
// A search takes every word whose fold matches, then puts the closest spelling first.
import { aksharas, parts } from './text.js';

const CONS = {
  ക: 'k', ഖ: 'kh', ഗ: 'g', ഘ: 'gh', ങ: 'ng', ച: 'ch', ഛ: 'chh', ജ: 'j', ഝ: 'jh', ഞ: 'nj', ട: 't', ഠ: 'th', ഡ: 'd', ഢ: 'dh', ണ: 'n',
  ത: 'th', ഥ: 'th', ദ: 'd', ധ: 'dh', ന: 'n', ഩ: 'n', പ: 'p', ഫ: 'ph', ബ: 'b', ഭ: 'bh', മ: 'm', യ: 'y', ര: 'r', റ: 'r', ല: 'l', ള: 'l', ഴ: 'zh',
  വ: 'v', ശ: 'sh', ഷ: 'sh', സ: 's', ഹ: 'h', ഺ: 't',
};
const VOWEL = {
  '': 'a', 'ാ': 'aa', 'ി': 'i', 'ീ': 'ee', 'ു': 'u', 'ൂ': 'oo', 'ൃ': 'ri', 'ൄ': 'ri', 'െ': 'e', 'േ': 'e', 'ൈ': 'ai', 'ൊ': 'o', 'ോ': 'o', 'ൗ': 'au', '്': 'u',
  അ: 'a', ആ: 'aa', ഇ: 'i', ഈ: 'ee', ഉ: 'u', ഊ: 'oo', ഋ: 'ri', ൠ: 'ri', ഌ: 'li', ൡ: 'li', എ: 'e', ഏ: 'e', ഐ: 'ai', ഒ: 'o', ഓ: 'o', ഔ: 'au',
};
const TAIL = { 'ം': 'm', 'ഃ': 'h', ൻ: 'n', ൺ: 'n', ർ: 'r', ൽ: 'l', ൾ: 'l', ൿ: 'k' };
const PAIR = {
  'റ്റ': 'tt', 'ന്റ': 'nt', 'ങ്ങ': 'ng', 'ഞ്ഞ': 'nj', 'ജ്ഞ': 'jn', 'ച്ച': 'ch', 'ത്ത': 'th', 'ട്ട': 'tt', 'ക്ഷ': 'ksh', 'ണ്ട': 'nd', 'മ്പ': 'mb', 'ങ്ക': 'nk',
  'ഞ്ച': 'nch', 'ത്ഥ': 'th', 'ദ്ധ': 'dh', 'ച്ഛ': 'ch', 'ശ്ശ': 'sh', 'ഷ്ഷ': 'sh',
};

function romanOne(a, soft) {
  const { base, sign, tail } = parts(a);
  let out = '';
  if (VOWEL[base]) out = VOWEL[base];
  else {
    if (base === 'ട' && soft) out = 'd';                                 // വീട് veedu, കൊടി kodi
    else {
      const c = base.split('്');
      for (let i = 0; i < c.length; i++) {
        const p = PAIR[c[i] + '്' + c[i + 1]];
        if (p) { out += p; i++; } else out += CONS[c[i]] || '';
      }
    }
    out += VOWEL[sign];
  }
  for (const t of tail) out += TAIL[t];
  return out;
}
const HARD = new Map(), SOFT = new Map();
export function roman(k) {
  let out = '';
  for (const a of aksharas(k)) {
    const soft = a[0] === 'ട' && out !== '' && !/[nrl]$/.test(out), m = soft ? SOFT : HARD;
    let r = m.get(a);
    if (r === undefined) m.set(a, r = romanOne(a, soft));
    out += r;
  }
  return out;
}

export function fold(s) {
  return s.toLowerCase().replace(/[^a-z]/g, '')
    .replace(/x/g, 'ks').replace(/q/g, 'k').replace(/w/g, 'v').replace(/f/g, 'p').replace(/ck/g, 'k')
    .replace(/aa+/g, 'a').replace(/ee+|ii+/g, 'i').replace(/oo+|uu+/g, 'u').replace(/ou/g, 'au').replace(/ei/g, 'ai').replace(/ay(?![aeiou])/g, 'ai')
    .replace(/zh/g, 'z').replace(/sh/g, 's').replace(/t?ch+/g, 'C').replace(/c/g, 'k')
    .replace(/([kgjtdpbC])h+/g, '$1')
    .replace(/ny(?=[aeiou])|gn|jnj|jn/g, 'nC')
    .replace(/g/g, 'k').replace(/j/g, 'C').replace(/d/g, 't').replace(/b/g, 'p')
    .replace(/m(?=[ktC])/g, 'n').replace(/n(?=p)/g, 'm')
    .replace(/(.)\1+/g, '$1')
    .replace(/([kptCszhmnv])r[iu]/g, '$1ri').replace(/([kptCszhmnv])r(?=[kptCszhmnlv])/g, '$1ri')
    .replace(/i?y(?=[aeiou])/g, (m, i, t) => m[0] === 'i' ? 'i' : /[ie]/.test(t[i - 1] || '') ? '' : m)
    .replace(/uv(?=[aeiou])/g, 'u')
    .replace(/(.)\1+/g, '$1');
}
/** Fold of a Malayalam word. A samvruthokaram at the end is dropped: people type both veedu and veed. */
export const foldWord = k => fold(roman(/്$/.test(k) ? k.slice(0, -1) + 'ു' : k)).replace(/u$/, u => /്$/.test(k) ? '' : u);
/** The folds to try for what was typed. */
export function foldsOf(typed) {
  const f = fold(typed);
  return /[^aeiou]u$/.test(f) ? [f, f.slice(0, -1)] : [f];
}

/** Edit distance, vowel slips cheaper than consonant slips. Stops caring above max. */
export function distance(a, b, max = 9) {
  if (Math.abs(a.length - b.length) > max) return max;
  let prev = new Float32Array(b.length + 1), cur = new Float32Array(b.length + 1);
  const cost = c => 'aeiouh'.includes(c) ? 0.6 : 1;
  for (let j = 1; j <= b.length; j++) prev[j] = prev[j - 1] + cost(b[j - 1]);
  for (let i = 1; i <= a.length; i++) {
    cur[0] = prev[0] + cost(a[i - 1]);
    for (let j = 1; j <= b.length; j++) {
      cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1]
        : Math.min(prev[j] + cost(a[i - 1]), cur[j - 1] + cost(b[j - 1]), prev[j - 1] + Math.max(cost(a[i - 1]), cost(b[j - 1])));
    }
    [prev, cur] = [cur, prev];
  }
  return Math.min(max, prev[b.length]);
}

// Which words fit a place in a shloka. Used by the worker over every word.
import { aksharas, parts, isKoottaksharam, isVowelLetter } from './text.js';
import { sameLetter } from './letters.js';

/** Does a word fit the place? slot: { pattern, any: patterns to choose from, where a metre allows several, prasam: { base, at } | null, after: first consonant that follows, end: last place of the line, light: the aksharam before must stay laghu, inside: it continues a written word, keep: aksharams that must stay, by place ({ 0: 'ത' }), loose: of these only the consonants must stay, not: the word that stands there now, most: matras that are left, in a metre counted by them } */
export function fitsSlot(a, weights, slot) {
  if (slot.any?.length > 1) return slot.any.some(pattern => fitsSlot(a, weights, { ...slot, pattern, any: null }));
  const p = slot.pattern, n = p.length;
  if (slot.most && [...weights].reduce((t, w) => t + (w === 'G' ? 2 : 1), 0) > slot.most) return false;
  if (slot.inside && isVowelLetter(parts(a[0]).base)) return false;
  if (a.length !== n) return false;
  if (slot.keep && Object.entries(slot.keep).some(([k, x]) => slot.loose ? parts(a[k]).base !== parts(x).base : a[k] !== x) || slot.not && a.join('') === slot.not) return false;
  if ( slot.light && isKoottaksharam(parts(a[0]).base)) return false;
  for (let i = 0; i < n; i++) {
    const w = weights[i], last = i === n - 1;
    if (p[i] === '?' || w === p[i] || w === 'E') continue;
    if (last && slot.end && w === 'L') continue;
    if (last && w === 'L' && slot.after && isKoottaksharam(slot.after)) continue;
    if (last && w === 'G' && slot.after && !isKoottaksharam(slot.after) && n > 1 && /[ർൽൾ]$/.test(a[i]) && !/[ാീൂേൈോൗ]/.test(a[i])) continue;
    return false;
  }
  if (!slot.prasam) return true;
  const { base, at } = slot.prasam;
  return at === 0 ? sameLetter('', parts(a[0]).base, base) : n > 1 && sameLetter(parts(a[0]).tail.slice(-1), parts(aksharas(a[1])[0]).base, base);
}

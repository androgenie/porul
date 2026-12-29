// Laghu and guru, after A.R. Rajaraja Varma. Sources and reasons: docs/LANGUAGE-RULES.md
//   L  laghu
//   G  guru
//   E  light chillu where two words join (മലർമാല): read as laghu, also found by the guru filter
import { aksharas, parts, isKoottaksharam } from './text.js';
import { SANSKRIT_FINALS } from './sanskrit-finals.js';

const LONG_SIGN = /[ാീൂേൈോൌൗൄ]/, LONG_LETTER = /[ആഈഊഏഐഓഔൠ]/;
const MIDDLE = /[ർൽൾ]$/;                    // ൻ ൺ ൿ are never light

/** Aksharas for metre and boxes: a true final consonant joins the akshara before it. */
export function split(k, sanskrit = SANSKRIT_FINALS.has(k)) {
  const a = aksharas(k);
  if (sanskrit && a.length > 1 && /്$/.test(a[a.length - 1])) { const z = a.pop(); a[a.length - 1] += z; }
  return a;
}

// First parts of one akshara that are Malayalam words. Others (ഉൽ, സൽ, നിർ, ദുർ) are Sanskrit, where ർ and ൽ make a conjunct.
const SHORT_FIRST = new Set('ഉൾ മുൾ കൽ വിൽ പുൽ നെൽ പൽ ചൊൽ എൽ വെൾ'.split(' '));
// Sanskrit first parts: the chillu stands for സ്, ര് or ത് and is pronounced firmly.
const SANSKRIT_FIRST = /(?:^|.)(?:പുനർ|ചതുർ|അന്തർ|ബഹിർ|പ്രാദുർ|ആവിർ|പ്രാതർ|മഹർ|ധനുർ|ആയുർ|യജുർ|ചക്ഷുർ|ജ്യോതിർ|ആശിർ|അഹർ|തഡിൽ|ആപൽ|ശരൽ|മരുൽ|സംവൽ)$/;

/** Is there a join of two words right after character i, where k[i] is ർ ൽ or ൾ? */
export function isJoin(k, i, isWord) {
  const a = k.slice(0, i + 1), b = k.slice(i + 1), na = aksharas(a).length;
  if (SANSKRIT_FIRST.test(a) || (k[i] === 'ൽ' && ['ത്', 'ദ്'].some(c => SANSKRIT_FINALS.has(a.slice(0, -1) + c)))) return false;    // ബൃഹൽ, സമ്പൽ
  if (na === 1) return SHORT_FIRST.has(a) && b !== 'കുക' && aksharas(b).length > 1;                             // പുൽകുക is one word
  return aksharas(b).length > 1 && isWord(a) && isWord(b);
}

/**
 * Weights of a word standing alone, one letter per akshara.
 * isWord(k) says whether k is a dictionary word; it is used only to find joins.
 */
export function weights(k, a = split(k), isWord = () => false) {
  let out = '', pos = 0;
  for (let i = 0; i < a.length; i++) {
    pos = k.indexOf(a[i], pos) + a[i].length;
    const closed = i === a.length - 1 && /[^്]്$/.test(a[i]) && aksharas(a[i]).length > 1;
    if (closed) { out += 'G'; continue; }
    const p = parts(a[i]);
    if (p.sign === '്') { out += 'L'; continue; }                         // samvruthokaram is never guru
    if (LONG_SIGN.test(p.sign) || LONG_LETTER.test(p.base) || /[ംഃ]/.test(p.tail)) { out += 'G'; continue; }
    const next = i + 1 < a.length ? parts(aksharas(a[i + 1])[0]).base : '';
    if (next && isKoottaksharam(next)) { out += 'G'; continue; }
    if (!p.tail) { out += 'L'; continue; }
    out += next && MIDDLE.test(p.tail) && k[pos] !== ' ' && isJoin(k, pos - 1, isWord) ? 'E' : 'G';
  }
  return out;
}

export const fits = (w, want) => want === '?' || w === want || w === 'E';
/** Pattern in L G and ? (any one). Also takes ∪ and –. */
export function readPattern(s) {
  return [...s.replace(/\s/g, '')].map(c => 'Ll∪uU˘'.includes(c) ? 'L' : 'Gg–-—_'.includes(c) ? 'G' : '?').join('');
}
export const matchPattern = (w, p) => w.length === p.length && [...w].every((c, i) => fits(c, p[i]));
export const show = w => [...w].map(c => c === 'G' ? '–' : '∪').join(' ');

// Which prasam letters are the same and which are close: one set of rules for the writing pad, Find words and Home search.
// A letter is the consonants of an aksharam with the ർ, ം, ഃ or chillu before them: ൾക്ക, ർമ്മ, ക്ഷ. `own` is that sign before it, or ''.
//   exactOf(own, base)   one answer for every spelling of one sound. Same answer = same letter
//   closeOf(own, base)   a list. Two letters that share something in it are close
//   spell(word)          the whole word in one agreed spelling, for starts with, ends with, contains and Home search
// The list with its sources and measurements: docs/LANGUAGE-RULES.md, "Same and close letters".
import { parts, aksharas, isVowelLetter, isKoottaksharam, HARD, CHILLU_BASE } from './text.js';

const NASAL = {}, FIRST = {};                                                  // ഗ: ങ് and ക
for (const [nasal, row] of Object.entries({ ങ: 'കഖഗഘ', ഞ: 'ചഛജഝ', ണ: 'ടഠഡഢ', ന: 'തഥദധ', മ: 'പഫബഭ' })) for (const c of row) { NASAL[c] = nasal; FIRST[c] = row[0]; }

/** After ർ a doubled consonant and a single one are the same: മ്മ = മ, ത്ഥ = ഥ */
export const undouble = c => c.replace(/^([ക-ഹ])്\1/, '$1').replace(/^([കഗചജടഡതദപബ])്([ഖഘഛഝഠഢഥധഫഭ])/, (m, a, b) => HARD[b] === a ? b : m);
/** One spelling where a doubled letter is heard either way: a koottaksharam with its first letter doubled or not (ത്ത്യ, ദ്ധ്യ, സ്സ്ഥ; not റ്റ, which is a sound of its own), the letter after സ് ഷ് യ് ഴ് ഗ് ബ് (സ്ക്ക, യ്പ്പ, ഗ്ദ്ധ), and ച്ഛ as ഛ. */
function once(c) {
  const u = undouble(c);
  if (u !== c && u[1] === '്' && c[0] !== 'റ') c = u;
  const m = /^([സഷയഴഗബ])്(.+)$/.exec(c);
  if (m && m[2][0] !== m[1] && HARD[m[2][0]] !== m[1]) c = m[1] + '്' + undouble(m[2]);
  if (/^[ങഞണനമ]്[കഗചജടഡതദപബ]്[ഖഘഛഝഠഢഥധഫഭ]/.test(c)) c = c.slice(0, 2) + undouble(c.slice(2));      // വാഞ്ച്ഛ, വാഞ്ഛ
  return c === 'ച്ഛ' ? 'ഛ' : c;
}

/** ര്, ല് or ള് written at the head of a koottaksharam where others write the chillu (തല്ക്കാലം, തൽക്കാലം; വര്ണം, വർണം): [chillu, the rest], or null. ര്യ, ല്യ, ല്വ, ല്ല and ള്ള are letters of their own. */
const CHILLU = { ര: 'ർ', ല: 'ൽ', ള: 'ൾ' };
const headOf = s => { const m = /^([രലള])്([ക-ഹ].*)$/.exec(s); return m && !(m[1] === 'ര' ? /^[യര]/ : /^[യരലളവ]/).test(m[2]) ? [CHILLU[m[1]], m[2]] : null; };
/** ത് and ട് before ക, പ and their vargas' other stops are spoken ൽ and ൾ (തത്കാലം, ഉത്ഭവം, ഷട്പദം; Keralapanineeyam on the chillus). */
const spokenHead = s => { const m = /^([തട])്([കഖഗഘപഫബഭ].*)$/.exec(s); return m && [m[1] === 'ത' ? 'ൽ' : 'ൾ', m[2]]; };
/** A prasam letter as people write it: ൽക്ക, not ല്ക്ക. */
export const written = s => headOf(s)?.join('') || s;

/** A letter on a screen. One that begins with ം or ഃ (ംസ) stands after a space that does not break: a browser would else draw a dotted circle under the sign. */
export const bare = s => /^[ംഃ]/.test(s) ? '\u00a0' + s : s;

/** The consonants together with what is before them, in one agreed spelling: ംഗ is ങ്ഗ, ൻമ is ന്മ. */
export function joined(own, base) {
  if (own === 'ർ') return 'ർ' + undouble(base);
  if (own === 'ഃ') return 'ഃ' + base;
  if (own === 'ം') return NASAL[base[0]] ? NASAL[base[0]] + '്' + base : 'ം' + base;
  return CHILLU_BASE[own] ? CHILLU_BASE[own] + '്' + base : base;
}
/** After ൽ and ൾ: പ്പ as പ (കൽപ്പന, കൽപന), and a letter such as ഭ as after ർ (ബ്ഭ). The others stay apart, for നൽകുക and നിൽക്കുക do not sound alike. */
const afterL = b => b === 'പ്പ' || /^[കഗചജടഡതദപബ]്[ഖഘഛഝഠഢഥധഫഭ]/.test(b) ? undouble(b) : b;
/** [what is sounded before the letter, the letter], with one answer for every spelling of one sound. ംമ is മ്മ, ംന is ന്ന, ഃസ is സ്സ. */
function spoken(own, base) {
  const b = once(base);
  if (!own) { const head = headOf(b) || spokenHead(b); return head ? [head[0], /[ൽൾ]/.test(head[0]) ? afterL(once(head[1])) : once(head[1])] : ['', b]; }
  if (own === 'ം' && /^[മന]/.test(b) || own === 'ഃ' && /^[സശഷ]/.test(b)) return ['', /^(.)്\1/.test(b) ? b : once(b[0] + '്' + b)];
  return [own === 'ഃ' && !NASAL[b[0]] ? '' : own, /[ൽൾ]/.test(own) ? afterL(b) : b];
}
/** The chillu or ർ that is heard at the head of a koottaksharam: ൽ in ല്പ and ത്പ, '' in ല്ല */
export const soundedBefore = base => spoken('', base)[0];
const kept = make => { const all = new Map(); return (own, base) => { const k = own + '|' + base; let x = all.get(k); if (x === undefined) all.set(k, x = make(own, base)); return x; }; };
export const exactOf = kept((own, base) => isVowelLetter(base) ? joined(own, base) : once(joined(...spoken(own, base))));      // again, for ൻന്മ
/**
 * ർ ൽ ൾ ഃ before the letter do not count, and after them it may be written once or twice (ധർമ, ധർമ്മ); nor does ം before യ ര ല വ ശ ഷ സ ഹ (മാംസം, മാസം).
 * യ ര ല വ after it do not count, but a single letter before them is heard doubled: ത്യ goes with ത്ത, not with ത. ര, ഴ, റ, ഷ and ഹ have no doubled form.
 * A varga is one letter; ൻ and ൺ are the nasal of the stop after them; ന്മ and ണ്മ are മ്മ.
 */
export const closeOf = kept((own, base) => {
  if (isVowelLetter(base)) return [exactOf(own, base)];
  const [before, b] = spoken(own, base), light = /[ർൽൾഃ]/.test(before), soft = !before && /^ദ്[കഖപഫബഭ]/.test(b);      // അദ്ഭുതം, beside അത്ഭുതം
  let c = light ? undouble(b) : soft ? b.slice(2) : before === 'ം' && /^[യരലവശഷസഹ]/.test(b) ? b : joined(before, b).replace(/^യ്ക$/, 'ക്ക'), twice = c === 'ഛ';
  const m = /^(.+)്([യരലവ])$/.exec(c);
  if (m && !m[1].endsWith(m[2])) { c = m[1]; twice = c.length === 1 && !/[രഴറഷഹ]/.test(c); }      // not ല്ല, യ്യ, വ്വ
  c = [...c].map(x => FIRST[x] || x).join('')
    .replace(/^[ങഞണനമ]്([കചടതപ])/, (_, x) => NASAL[x] + '്' + x).replace(/^[നണ]്മ$/, 'മ്മ')
    .replace(/^(?:ശ്(ച)|ഷ്(ട)|സ്(ത))$/, (_, x, y, z) => { const s = x || y || z; return s + '്' + s; });
  const two = c + '്' + c;
  return (light || soft) && c.length === 1 ? [c, two] : [twice ? two : c];
});
/** Is this letter the same as a prasam letter, written as in the poem (ർ, ം or ഃ may stand first)? */
export const idOf = letter => /^[ംഃൺ-ൿ]./.test(letter) ? exactOf(letter[0], letter.slice(1)) : exactOf('', letter);
export const sameLetter = (own, base, letter) => exactOf(own, base) === idOf(letter);

/** A letter in three: the sign heard before it, its last യ ര ല വ, and the rest. */
const look = (own, base) => { const [before, b] = spoken(own, base), m = /^(.+)്([യരലവ])$/.exec(b), tail = m && !m[1].endsWith(m[2]) ? m[2] : ''; return [before, tail, tail ? m[1] : b]; };
/** How far apart two close letters are, for the order in which they are offered: first another sign before the letter (ൾക്ക: ൽക്ക, ർക്ക), then one more or less (ക്ക), then once or twice, or യ ര ല വ after it (ത്യ: ത്ത, then ത്ര), last another letter of the varga. */
export function apart([ownA, baseA], [ownB, baseB]) {
  const [p, x, a] = look(ownA, baseA), [q, y, b] = look(ownB, baseB), side = s => 'ൽൾ'.includes(s);
  return (p === q ? 0 : p && q ? side(p) && side(q) ? 0.9 : 1 : 1.2) + (x === y ? 0 : x && y ? 1.3 : 1.25) + (a === b ? 0 : undouble(a) !== undouble(b) ? 1.5 : x === y ? 1.25 : 0);
}
/** In which group of the list a close letter stands beside the one asked for: 'before' (another sign before it, or once and twice), 'after' (യ ര ല വ), 'nasal' (ം), 'other' (another letter of the varga, and single cases such as ഷ്ട, ട്ട). */
export function kindOf([ownA, baseA], [ownB, baseB]) {
  const [p, x, a] = look(ownA, baseA), [q, y, b] = look(ownB, baseB);
  return undouble(a) !== undouble(b) ? 'other' : x !== y ? 'after' : p !== q && (p === 'ം' || q === 'ം') ? 'nasal' : 'before';
}
/** The id of the letter with ം before it (ഭ: മ്ഭ), or without it (മ്ഭ: ഭ), or ''. It is another letter, not a close one, and the pad does not count it; Find words only offers it (Libin, 2 Jan 2027). */
export function withNasal(own, base) {
  const [before, b] = spoken(own, base); if (before || isVowelLetter(base)) return '';
  return NASAL[b[0]] ? exactOf('ം', b) : /^[ങഞണനമ]്/.test(b) && NASAL[b[2]] === b[0] ? exactOf('', b.slice(2)) : '';
}

/** A koottaksharam, also where half of it is a chillu or ം: കർമം, താൽപര്യം, സംഗീതം as much as കർമ്മം, കല്പന. Not മാംസം, where ം stays ം. */
export const isJoined = (own, base) => isKoottaksharam(base) || !isVowelLetter(base) && (CHILLU_BASE[own] || own === 'ർ' || isKoottaksharam(exactOf(own, base)));

/** A word, or the beginning, end or middle of one, in one agreed spelling: തത്കാലം and തല്കാലം as തൽകാലം, സംഗീതം as സങ്ഗീതം, കർമ്മം as കർമം. */
const respelt = new Map();
// Two words in three have nothing of the kind. Asked first, this halves the time for the whole dictionary.
export const MAY_CHANGE = /[ംഃൻൺൽൾൿ][ക-ഹ]|ർ([ക-ഹ])്\1|ർ[കഗചജടഡതദപബ]്[ഖഘഛഝഠഢഥധഫഭ]|[രലള]്[ക-ഹ]|[തട]്[കഖഗഘപഫബഭ]|([ക-ഹ])്\2്|[കഗചജടഡതദപബ]്[ഖഘഛഝഠഢഥധഫഭ]്|[സഷയഴഗബ]്([ക-ഹ])്\3|[സഷയഴഗബങഞണനമ]്[കഗചജടഡതദപബ]്[ഖഘഛഝഠഢഥധഫഭ]|ച്ഛ/;
export const spell = k => !MAY_CHANGE.test(k) ? k : respell(k);
export const respell = k => k.replace(/[ംഃൺ-ൿ][ക-ഺ](?:്[ക-ഺ])*|[ക-ഺ](?:്[ക-ഺ])+/g, m => {
  let x = respelt.get(m); if (x === undefined) respelt.set(m, x = written(idOf(m)));
  return x;
});

/** The letter of the second aksharam of a word: { own, base, sign, id }, or null */
export function second(a) {
  if (a.length < 2) return null;
  const p = parts(aksharas(a[1])[0]), own = parts(a[0]).tail.slice(-1);              // ക്ഷാത് in സാക്ഷാത് is ക്ഷാ + ത്
  return { own, base: p.base, sign: p.sign, id: exactOf(own, p.base) };
}

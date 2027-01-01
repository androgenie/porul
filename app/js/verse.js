// Reads a shloka: aksharams across the words of a line, their weight, the metre, where a line breaks, and the prasam.
// Rules: docs/LANGUAGE-RULES.md. Weights: L laghu, G guru, E either (then "by" is what the book says first).
import { clean, mendSigns, aksharas, parts, isKoottaksharam } from './text.js';
import { SANSKRIT_FINALS } from './sanskrit-finals.js';
import { isJoin } from './metre.js';
import { SANSKRIT, GANA, SHORT_ANYWHERE, metre } from './metres.js';
import { againstCouplet, recogniseCouplets, mixed } from './couplet.js';
import { prasams } from './prasam.js';

const LONG_SIGN = /[ാീൂേൈോൌൗൄ]/, LONG_LETTER = /[ആഈഊഏഐഓഔൠ]/;
const WORD = /[\u0d00-\u0d7f]+/g;

/** The aksharams of one word as written. A true final consonant, and final യ് or ഴ് (chillus in Keralapanineeyam), close the one before. */
function split(word) {
  const w = word.replace(/ു്$/, '്'), a = aksharas(w), last = a[a.length - 1] || '';
  if (a.length > 1 && (/^[യഴ]്$/.test(last) || /്$/.test(last) && SANSKRIT_FINALS.has(w))) { a.pop(); a[a.length - 1] += last; }
  return a;
}

/** At a hyphen a consonant without a vowel belongs to the aksharam before it: ഹൃദ്-യം is ഹൃ-ദ്യം, and ഹൃ is guru. */
const closeAtHyphen = (a, carried) => { if (carried && a.length > 1 && /^[ക-ഹ]്$/.test(a[a.length - 1])) { const z = a.pop(); a[a.length - 1] += z; } return a; };
const ONSET = { '': 'അ', 'ാ': 'ആ', 'ി': 'ഇ', 'ീ': 'ഈ', 'ു': 'ഉ', 'ൂ': 'ഊ', 'െ': 'എ', 'േ': 'ഏ', 'ൊ': 'ഒ', 'ോ': 'ഓ' };
/** Does a word end with this aksharam, inside a written one? Its ending shows it (മുകളിൽ-നിന്നു, കൈകൾ-തൻ), or it is in the dictionary (മലർ-മെത്ത), also with the sound of the word before on it (മട്ടരുൾ-ചെയ്തു). Then its chillu may be light. */
const endsWord = (a, isWord) => a.length > 1 && (/(?:ിൽ|കൾ|ങ്ങൾ|മാർ)$/.test(a.join('')) || a.slice(0, -1).some((_, k) => { const p = parts(a[k]), v = ONSET[p.sign]; return isWord(a.slice(k).join('')) || v && isWord(v + p.tail + a.slice(k + 1).join('')); }));
/** One line -> its aksharams: { text, word, first, last, base, w, by, why }. "next" is the first consonant of the line after a hyphen. */
export function readLine(text, next = '', isWord = () => false) {
  const units = [], words = mendSigns(clean(text).replace(/ൎ/g, 'ർ')).match(WORD) || [];
  words.forEach((word, n) => { let at = 0; const whole = word.replace(/ു്$/, '്'); closeAtHyphen(split(word), n === words.length - 1 && next).forEach((t, i, a) => {
    at += t.length;
    const p = parts(aksharas(t)[0]);
    units.push({ text: t, word: n, first: i === 0, last: i === a.length - 1, only: a.length === 1, ...p, closed: aksharas(t).length > 1, join: i < a.length - 1 && /[ർൽൾ]$/.test(t) && (isJoin(whole, at - 1, isWord) || endsWord(a.slice(0, i + 1), isWord)) });
  }); });
  units.forEach((u, i) => {
    const after = units[i + 1], base = after ? after.base : next, joinsLine = !after && next;
    const set = (w, why, by = w) => Object.assign(u, { w, why, by });
    if (u.sign === '്') return set('L', 'samvrutham');
    if (LONG_SIGN.test(u.sign) || LONG_LETTER.test(u.base)) return set('G', 'long');
    if (u.tail === 'ം' && u.last && after && /^[അ-ഔൠൡ]$/.test(base)) return set('E', 'chilluVowel', 'G');
    if (/[ംഃ]/.test(u.tail)) return set('G', u.tail.includes('ഃ') ? 'visargam' : 'anusvaram');
    if (u.closed) return set('G', 'chillu');
    if (u.tail) {
      if (base && isKoottaksharam(base) && (after?.word === u.word || !/[ൻൺൿ]/.test(u.tail))) return set('G', 'chillu');
      if (u.last && after && /^[അ-ഔൠൡ]$/.test(base)) return set('E', 'chilluVowel', 'G');             // ശിവൻ അതിൽ may be said ശിവനതിൽ
      if (/[ർൽൾ]/.test(u.tail) && u.last && after) return set('E', 'lightChillu', u.only ? 'G' : 'L');  // അതിൽ നിന്ന്
      if (u.join) return set('E', 'joinChillu', i === 0 || units[i - 1].word !== u.word ? 'G' : 'L');      // മുൾമരം, മലർമാല: both are accepted (Libin)
      return set('G', 'chillu');
    }
    if (base && isKoottaksharam(base)) return u.last && !joinsLine ? set('E', 'nextWord', 'G') : set('G', 'koottaksharam');
    set('L', 'short');
  });
  return units;
}

const HYPHEN = /[-‐‑–—]\s*$/;
/** All lines. A hyphen at the end of a line carries its word into the next. */
export function readLines(lines, marks = {}, isWord) {
  return lines.map((t, i) => {
    const carried = HYPHEN.test(t) && lines[i + 1], first = carried && aksharas(clean(lines[i + 1]))[0];
    const units = readLine(t, first ? parts(first).base : '', isWord);
    units.forEach((u, k) => { const own = marks[`${i}:${k}`]; if (own && own.text === u.text) Object.assign(u, { w: own.w, by: own.w, own: true }); });
    return { text: t, units, carried: !!carried };
  });
}

/** The pattern of line i. */
export const patternOf = (m, i) => i % 2 && m.even || m.pattern;
const cut = (list, a, b) => [...new Set(list.map(p => p.slice(a, b)))];
/** What may stand from aksharam a up to b of a line, given the rest of it: { any: every possibility, pattern: ? where they differ }. */
export function possible(line, m, i, a, b) {
  if (m.family === 'ml') { const p = (line.fit || againstCouplet(line, m, i)).pattern.slice(a, b).padEnd(b - a, '?'); return { any: [p], pattern: p }; }
  const all = m.choices?.[i % 2] || [patternOf(m, i)], left = all.filter(p => line.units.every((u, k) => k >= a && k < b || k >= p.length || fits(u, p[k])));
  const any = cut(left.length ? left : all, a, b);
  return { any, pattern: [...any[0]].map((w, k) => any.every(p => p[k] === w) ? w : '?').join('') };
}
/** Among the lines a metre allows, the one nearest to what is written; where a weight is open, what the book says first. */
function nearest(list, u) {
  let best = list[0], least = Infinity;
  for (const p of list) { const c = u.reduce((t, x, k) => t + (k >= p.length || p[k] === '?' ? 0 : fits(x, p[k]) ? x.w === 'E' && x.by !== p[k] ? .01 : 0 : 1), 0); if (c < least) { least = c; best = p; } }
  return best;
}
const fits = (u, want) => want === '?' || u.w === 'E' || u.w === want;
/** How one line stands against a metre: ok, the first place that breaks, and a remark on a short last aksharam. */
export function against(line, m, i = 0) {
  if (m.family === 'ml') return againstCouplet(line, m, i);
  const u = line.units, p = m.choices ? nearest(m.choices[i % 2], u) : patternOf(m, i), short = u.length < p.length, out = { yati: m.yati, sung: [], pattern: p, ok: false, at: -1, want: '', missing: p.length - u.length, wrong: 0, remark: '' };
  u.forEach((x, k) => {
    if (k >= p.length) { if (out.at < 0) { out.at = k; out.want = ''; } return; }
    const end = k === p.length - 1 && u.length === p.length;
    if (end && x.w === 'L' && p[k] === 'G' && !x.own) { if (i % 2 === 0 && !SHORT_ANYWHERE.has(m.id)) out.remark = 'shortEnd'; return; }
    if (!fits(x, p[k])) { out.wrong++; if (out.at < 0) { out.at = k; out.want = p[k]; } }
  });
  out.ok = !out.wrong && u.length === p.length;
  out.soFar = !out.wrong && short;
  if (m.id === 'anushtup' && i % 2 && out.ok && p.slice(1, 4) === 'GLG') out.remark = 'repha';      // രേഫവും പതിവില്ല: not usual, but no mistake
  out.inWord = m.yati.filter(y => u[y] && u[y - 1].word === u[y].word);              // the pause falls inside a written word
  return out;
}
/**
 * A whole line with too few or too many aksharams. One that is left out moves all the others, so guru and laghu then look wrong where nothing is: only the count is told, and where one aksharam more, or less, would put the line right.
 * Changes fit: count, as missing; gap or drop { from, to, w }: every place where one of that weight may come in, or go out. The metre is already decided here. "writing": the line is still being written, so it is short by nature; then only where one change puts at least two wrong places right.
 */
function miscount(line, m, i, fit, writing) {
  const u = line.units, n = fit.missing, p = fit.pattern;
  if (!n || fit.soFar || fit.fault || m.matras) return;
  let found = null;
  if (Math.abs(n) === 1 && m.family !== 'ml' && !m.choices) {
    const end = p.length - 1, ok = (x, k) => fits(x, p[k]) || k === end && x.w === 'L' && !x.own, at = [];
    for (let g = 0; g < Math.max(u.length, p.length); g++) if (n > 0 ? u.every((x, k) => ok(x, k < g ? k : k + 1)) : p.split('').every((_, k) => ok(u[k < g ? k : k + 1], k))) at.push(g);
    const w = g => n > 0 ? p[g] : u[g].w === 'E' ? u[g].by : u[g].w;
    if (at.length && at.at(-1) - at[0] + 1 === at.length && at.every(g => w(g) === w(at[0]))) found = { from: at[0], to: at.at(-1), w: w(at[0]) };
  }
  if (writing && !(found && fit.wrong > 1)) return;
  fit.count = n; fit.at = -1; fit.want = '';
  if (!found) return;
  fit[n > 0 ? 'gap' : 'drop'] = found; if (n < 0 && found.from === found.to) fit.at = found.from;
  fit.yati = fit.yati.map(y => y > found.from ? y - n : y); fit.inWord = fit.yati.filter(y => u[y] && u[y - 1].word === u[y].word);      // the pauses move with the others
}
const cost = r => r.ok ? 0 : r.soFar ? 0.5 : r.missing ? 3 + Math.min(4, Math.abs(r.missing)) + r.wrong / 4 : r.wrong;

/** The Sanskrit metres, closest first: { m, fit: lines that fit, sum, r: each line against it }. */
function rank(lines) {
  return SANSKRIT.filter(m => !m.mixed).concat(SANSKRIT.filter(m => m.mixed)).map(m => {
    const r = lines.map(([l, i]) => against(l, m, i));
    return { m, r, fit: r.filter(x => x.ok).length, sum: r.reduce((t, x) => t + cost(x), m.loose ? .6 : 0) };      // eight aksharams may be the start of a longer line
  }).sort((a, b) => a.sum - b.sum || b.fit - a.fit);
}
/** Sixteen matras that fall into fours, as in തരംഗിണി. */
const byFours = m => { let t = 0; const at = [...m.pattern].map(w => t += w === 'G' ? 2 : 1); return t === 16 && [4, 8, 12].every(k => at.includes(k)); };
/** Is a Sanskrit metre close enough to be worth naming beside a Malayalam one? Sragvini is always near a kakali, so it has to be very near. */
const CLOSE = (m, wrong, n) => !m.loose && wrong / n <= (m.id === 'sragvini' ? .5 : m.pattern.length >= 14 ? 2.5 : m.pattern.length > 10 ? 1.5 : 0);
/**
 * The metre of these lines: { m, near: { m, wrong } | null, own, unsure }. unsure: no more than half the lines fit it. near is another that is close, with the aksharams that would then be wrong.
 * Sanskrit first where every line fits as written, or nearly; Malayalam metres fit so many lines that they come after. open: the line being written.
 */
export const recognise = (lines, open = -1) => doubt(lines, open, firstName(lines, open));
function firstName(lines, open) {
  const some = lines.map((l, i) => [l, i]).filter(([l]) => l.units.length);
  if (!some.length) return { m: null, near: null, own: {} };
  const ranked = some.some(([l]) => l.units.length >= 8) ? rank(some) : [], x = ranked[0], n = some.length;
  const sa = x && (x.fit >= Math.max(1, n / 2) || x.sum / n <= 1) ? x : null, ml = recogniseCouplets(lines, open);
  const none = { near: null, own: {} };
  if (!ml) return { m: sa?.m || null, ...none };
  const wrong = y => y.r.reduce((t, z) => t + z.wrong, 0), whole = y => y.r.every((z, k) => !z.missing || z.soFar && some[k][1] === open);
  const clean = sa && !sa.m.loose && sa.r.every((z, k) => z.ok || z.soFar && (some[k][1] === open || !ml.all)) && (sa.fit || some.some(([l]) => l.units.length >= 10));
  if (sa?.m.loose && sa.r.every(z => z.ok) && !ml.all) return { m: sa.m, ...none };
  if (clean) return { m: sa.m, near: ml.all && (sa.m.id === 'sragvini' || ml.m.id === 'tarangini') ? { m: ml.m, wrong: 0 } : null, own: {} };
  // One couplet that a Malayalam metre fits without a mistake is in that metre, not in a Sanskrit one with slips (രണ്ടു നാലു ദിനംകൊണ്ടൊരുത്തനെ is പാന, though near രഥോദ്ധത). From the third line on a shloka shows itself.
  const couplet = n === 2 && some[0][1] >> 1 === some[1][1] >> 1 && ml.fit + (some[1][1] === open && ml.fit < 2 ? .5 : 0) === 2;
  // A line with an aksharam too many or too few does not take the name away from a shloka in which more than half the lines fit exactly. ദോധകം and തോടകം are themselves a kind of തരംഗിണി, so all lines have to fit there.
  const most = n > 2 && ranked.filter(y => y.fit > n / 2 && !y.m.loose && y.m.id !== 'sragvini').sort((a, b) => b.fit - a.fit || !!a.m.mixed - !!b.m.mixed || a.sum - b.sum)[0];
  if (most && !(ml.all && ml.m.id === 'tarangini' && byFours(most.m))) return { m: most.m, ...none };
  if (!couplet && sa && !sa.m.loose && sa.m.id !== 'sragvini' && whole(sa) && wrong(sa) / n <= 1) return { m: sa.m, near: ml.all ? { m: ml.m, wrong: 0 } : null, own: {} };
  const by = ranked.filter(y => whole(y) && CLOSE(y.m, wrong(y), n)).sort((a, b) => wrong(a) - wrong(b))[0];
  return { m: ml.m, near: by ? { m: by.m, wrong: wrong(by) } : ml.second ? { m: ml.second, wrong: 0 } : null, own: ml.own, unsure: ml.unsure };
}


// ---------------------------------------------------------------- A metre that is not in the list
// Malayalam metres ask for little more than the count, so nearly any shloka of 11, 12 or 14 aksharams fits one. But the four lines of a shloka have one rhythm, and lines of a Malayalam poem hardly ever do.
// So a metre may not claim lines that are alike when it is not their own; at most it is offered as "perhaps", when it is very close (Libin, 29 and 31 Dec 2026).
const alike = (a, b) => a.length === b.length && a.every((u, k) => k === a.length - 1 || u.w === 'E' || b[k].w === 'E' || u.w === b[k].w);
/** Finished lines of one rhythm: { four: three lines or more (of four, one may slip); otherwise the only two, how: 'all', 'most' or 'turn' (1, 3 and 2, 4), lines }, or null. */
function sameRhythm(done) {
  const n = done.length; if (n < 2) return null;
  const best = done.map(([l]) => done.filter(([x]) => alike(l.units, x.units))).sort((a, b) => b.length - a.length)[0];
  if (best.length >= (n > 3 ? n * .75 : n)) return { four: n > 2, how: best.length === n ? 'all' : 'most', lines: best };
  const turn = o => { const s = done.filter(([, i]) => i % 2 === o); return s.length > 1 && s.every(([x]) => alike(x.units, s[0][0].units)); };
  return n > 3 && turn(0) && turn(1) ? { four: true, how: 'turn', lines: done } : null;
}
/** The rhythm of these lines, and its ganas by name. Where one line leaves a weight open, another may settle it. */
function rhythm(lines) {
  const pattern = lines[0].units.map((u, k) => k === lines[0].units.length - 1 ? lines.some(l => l.units[k].w !== 'L') ? 'G' : 'L' : lines.map(l => l.units[k]).find(x => x.w !== 'E')?.w || u.by).join('');
  return { pattern, ganas: pattern.match(/...|./g).flatMap(g => Object.keys(GANA).find(k => GANA[k] === g) || [...g].map(w => w === 'G' ? 'ഗ' : 'ല')) };
}
/** മത്തേഭം is often printed in half lines, 14 and 8 aksharams, and the first half is a line of സ്തിമിത. */
const halfLines = (lines, m) => { const u = [0, 1].map(k => lines.filter((_, i) => i % 2 === k)), pairs = u[1].map((l, k) => [u[0][k], l]).filter(([a, b]) => a?.units.length === 14 && b.units.length === 8); return pairs.length > 0 && u[1].every(l => !l.units.length || l.units.length === 8) && pairs.every(([a, b]) => against({ units: [...a.units, ...b.units] }, m).wrong <= 1); };
function doubt(lines, open, x) {
  if (x.m?.id === 'stimita' && halfLines(lines, metre('mattebham'))) return { m: metre('mattebham'), near: null, own: {} };
  const same = sameRhythm(lines.map((l, i) => [l, i]).filter(([l, i]) => l.units.length && i !== open)), m = x.m; if (!same) return x;
  const { four, how } = same, none = () => {
    const [a, b] = how === 'turn' ? [0, 1].map(o => rhythm(same.lines.filter(([, i]) => i % 2 === o).map(([l]) => l))) : [rhythm(same.lines.map(([l]) => l))];
    return { m: null, near: null, own: {}, unlisted: { how, yati: [], pattern: a.pattern, ganas: a.ganas, ...(b && { even: b.pattern, evenGanas: b.ganas }) } };
  };
  if (!m) return four && same.lines.every(([l]) => l.units.length > 5) ? none() : x;
  const r = same.lines.map(([l, i]) => against(l, m, i));
  if (m.family === 'ml') {
    const usual = i => [...(m.tune[i % 2] || m.tune[0]).replace(/[ |]/g, '')].map(w => ({ w }));
    if (same.lines.every(([l, i]) => alike(l.units, usual(i)))) return x;                                            // its own usual rhythm
    if (!four) return { ...x, unsure: true };
    const close = m.id !== 'mishrakakali' && r.every(z => z.ok && (m.matras ? z.fours : z.sung.length <= 1));          // very close: hardly anything has to be sung long, or the matras fall into fours
    return close ? { ...x, unsure: true } : none();
  }
  if (r.some(z => z.ok)) return x;
  return four && (m.loose || r.some(z => z.missing || z.wrong > 1)) ? none() : { ...x, unsure: true };                  // every line breaks it
}

/** Everything the pad shows. "chosen" is a metre picked by hand, "open" the line being written. A line's own metre is in l.metre: in a കാകളി some couplets may be in another. */
export function readShloka(lines, { marks = {}, chosen = '', isWord, open = -1 } = {}) {
  const read = readLines(lines, marks, isWord), by = chosen && metre(chosen), x = by ? { m: by, near: null, own: by.also ? mixed(read, by, open) : {} } : recognise(read, open), m = x.m, couplets = m?.family === 'ml';
  read.forEach((l, i) => {
    l.metre = couplets && x.own[i >> 1] || m;
    l.fit = m && l.units.length ? against(l, l.metre, i) : null;
    if (l.fit) miscount(l, l.metre, i, l.fit, i === open);
    const moved = l.fit?.gap || l.fit?.drop;
    l.units.forEach((u, k) => { const p = l.fit?.pattern[moved && k >= moved.from ? k + l.fit.count : k]; u.shown = u.w !== 'E' ? u.w : p && p !== '?' ? p : u.by; u.sung = u.clipped = false; });
    for (const k of l.fit?.sung || []) { const u = l.units[k]; if (u.w === 'E') u.shown = 'G'; else u.sung = true; }
    for (const a of l.fit?.clip || []) {                                                                                  // three gurus in a gana: one that may be laghu is read so; otherwise the middle one is sung short
      const own = [1, 2, 0].map(k => l.units[a + k]).find(u => u.w === 'E'); if (own) own.shown = 'L'; else l.units[a + 1].clipped = true;
    }
    if (l.fit?.remark === 'threeLong' && !l.units.some(u => u.clipped)) l.fit.remark = '';
    if (couplets && i % 2 && l.metre.id === 'keka' && l.fit?.ok && read[i - 1].units.length && read[i - 1].units[0].shown !== l.units[0].shown) l.fit.remark = 'beginAlike';
  });
  const p = prasams(read, { metre: m, couplets, open });
  return { lines: read, metre: m, near: x.near, unsure: !!x.unsure, unlisted: x.unlisted || null, couplets, prasam: p.second, prasams: p.list, brokenHalf: read[1]?.carried || false };
}

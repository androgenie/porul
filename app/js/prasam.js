// The prasams of a verse. Sources and measurements: docs/LANGUAGE-RULES.md, "Prasam in a verse". A line is what readLine() in verse.js gives.
import { joined, undouble, isVowelLetter } from './text.js';

const VARGA = {}; for (const row of ['കഖഗഘ', 'ചഛജഝ', 'ടഠഡഢ', 'തഥദധ', 'പഫബഭ']) for (const c of row) VARGA[c] = row[0];
const OWN = { ക: 'ങ', ച: 'ഞ', ട: 'ണ', ത: 'ന', പ: 'മ' };
/** ര്, ല് or ള് written at the head of a koottaksharam where others write the chillu (തല്ക്കാലം, തൽക്കാലം; വര്ണം, വർണം): [chillu, the rest], or null. ര്യ, ല്യ, ല്വ, ല്ല and ള്ള are letters of their own. */
const CHILLU = { ര: 'ർ', ല: 'ൽ', ള: 'ൾ' };
const headOf = s => { const m = /^([രലള])്([ക-ഹ].*)$/.exec(s); return m && !(m[1] === 'ര' ? /^[യര]/ : /^[യരലളവ]/).test(m[2]) ? [CHILLU[m[1]], m[2]] : null; };
/** ത് and ട് before ക, പ and their vargas' other stops are spoken ൽ and ൾ (തത്കാലം, ഉത്ഭവം, ഷട്പദം; Keralapanineeyam on the chillus). */
const spokenHead = s => { const m = /^([തട])്([കഖഗഘപഫബഭ].*)$/.exec(s); return m && [m[1] === 'ത' ? 'ൽ' : 'ൾ', m[2]]; };
/** A prasam letter as people write it: ൽക്ക, not ല്ക്ക. */
export const written = s => headOf(s)?.join('') || s;
/** [what is sounded before the letter, the letter], with one answer for every spelling of one sound. ംമ is മ്മ, ംന is ന്ന, ഃസ is സ്സ. */
function spoken(own, base) {
  if (!own) return headOf(base) || spokenHead(base) || ['', base];
  const twin = own === 'ം' && /^[മന]/.test(base) || own === 'ഃ' && /^[സശഷ]/.test(base);
  if (twin) return ['', /^(.)്\1/.test(base) ? base : base[0] + '്' + base];
  return [own === 'ഃ' && !VARGA[base[0]] ? '' : own, base];
}
const join = (before, base) => before === 'ഃ' ? 'ഃ' + base : joined(before, base);
/** Is this letter, with the ർ, ം, ഃ or chillu before it, the same as a prasam letter that sound() gave? */
const exactOf = (own, base) => join(...spoken(own, base));
export const sameLetter = (own, base, letter) => exactOf(own, base) === (/^[ർംഃ]/.test(letter) ? exactOf(letter[0], letter.slice(1)) : exactOf('', letter));
/** How aksharam k of a line sounds for a prasam. exact: its consonants with what is before them, one answer for every spelling; as: the same as written. close: a list, since after ർ, ൽ, ൾ and ഃ a letter may be written once or twice (ധർമ, ധർമ്മ). There ർ ൽ ൾ ഃ before it and യ ര ല വ after it do not count, a varga is one letter, ൻ and ൺ are the nasal of the stop after them, and ന്മ and ണ്മ are മ്മ. docs/LANGUAGE-RULES.md has the whole list. */
export function sound(line, k) {
  const u = line.units[k]; if (!u || !k || u.sign === '്') return null;
  const own = line.units[k - 1].tail.slice(-1), [before, base] = spoken(own, u.base), exact = join(before, base);
  const as = own === 'ഃ' && exact !== u.base ? 'ഃ' + u.base : !own && headOf(u.base) ? exact : joined(own, u.base);
  if (isVowelLetter(u.base)) return { exact, as, close: [exact] };
  const light = /[ർൽൾഃ]/.test(before), soft = !before && /^ദ്[കഖപഫബഭ]/.test(base);      // അദ്ഭുതം, beside അത്ഭുതം
  let c = light ? undouble(base) : soft ? base.slice(2) : joined(before, base).replace(/^യ്(?=ക്ക)/, '');
  const m = /^(.+)്([യരലവ])$/.exec(c);
  if (m && !m[1].endsWith(m[2])) c = m[1];                                      // not ല്ല, യ്യ, വ്വ
  c = [...c].map(x => VARGA[x] || x).join('')
    .replace(/^[ങഞണനമ]്([കചടതപ])/, (_, x) => OWN[x] + '്' + x).replace(/^[നണ]്മ$/, 'മ്മ')
    .replace(/^(?:ശ്(ച)|ഷ്(ട)|സ്(ത))$/, (_, a, b, d) => { const x = a || b || d; return x + '്' + x; });
  return { exact, as, close: (light || soft) && c.length === 1 ? [c, c + '്' + c] : [c] };
}
/** The letter that most of these share: { base, as most of them write it, n, level: 2 exact, 1 close, 0 not }, or null. */
function share(list) {
  const count = of => Object.entries(of.reduce((t, x) => { t[x] = (t[x] || 0) + 1; return t; }, {})).sort((a, b) => b[1] - a[1])[0];
  const top = count(list.flatMap(x => x ? x.close : [])); if (!top) return null;
  const same = x => !!x && x.close.includes(top[0]), exact = count(list.filter(same).map(x => x.exact))[0];
  return { base: count(list.filter(x => same(x) && x.exact === exact).map(x => x.as || exact))[0], n: top[1], level: list.map(x => !same(x) ? 0 : x.exact === exact ? 2 : 1) };
}

/** The letters of a prasam for its name, as the poet wrote them: { main: the prasam letter, one for each couplet that has its own; near: the close letters beside it, in the order of the lines }. */
export function lettersOf(p, lines) {
  if (p.id === 'end') return { main: p.letters, near: [] };
  const at = ([i, k]) => { const u = lines[i].units; return [/[ർൽൾൻൺംഃ]?$/.exec(u[k - 1].text)[0], u[k].base]; }, show = ([own, base]) => own === 'ഃ' ? base : own === 'ം' ? joined(own, base) : written(own + base), cells = v => p.cells.filter(c => c[2] === v).map(at);
  const main = p.letters.map(l => { const n = {}; for (const x of cells(2)) if (sameLetter(...x, l)) n[show(x)] = (n[show(x)] || 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || written(l); });
  return { main: [...new Set(main)], near: [...new Set(cells(1).map(show))].filter(x => !main.includes(x)) };
}

/** Lines that agree in one place. In couplets two by two; in a shloka three lines or more (or the only two), or else each half by itself. -> { bases, level: one for each line, lines, all, half } or null */
function agree(list, couplets) {
  const n = list.length, written = list.filter(Boolean).length, bases = Array(n).fill(''), level = Array(n).fill(0);
  const pair = p => { const g = share([list[p], list[p + 1]]); if (g?.n !== 2) return false; for (const k of [0, 1]) { bases[p + k] = g.base; level[p + k] = g.level[k]; } return true; };
  let half = false;
  if (couplets) for (let p = 0; p < n; p += 2) pair(p);
  else {
    const g = share(list); if (!g) return null;
    const exact = x => x.filter(v => v === 2).length;
    // Close letters alone are not enough where a line is left out, or where the halves differ: that is often chance.
    if (g.n >= Math.min(3, Math.max(2, written)) && (g.n === written || exact(g.level) > 1)) { bases.fill(g.base); level.splice(0, n, ...g.level); }
    else { half = pair(0) && (written < 4 || pair(2)) && [0, 2].some(p => level[p] + level[p + 1] === 4); if (!half) return null; }
  }
  return level.some(Boolean) ? { bases, level, lines: level.map(Boolean), all: level.filter(Boolean).length === written, half } : null;
}

/** Line ends that agree: as in agree(), and where that finds nothing for two couplets or a shloka, lines 2 and 4, or 1, 3 and 2, 4. One half of a shloka is enough. where: 'first' or 'last' two lines, 'alternate', 'lines' (say which), or '' */
function endsAgree(list, couplets) {
  const n = list.length, bases = Array(n).fill(''), level = Array(n).fill(0), at = (a, b) => !!list[a] && list[a].exact === list[b]?.exact, mark = (...x) => x.forEach(k => { bases[k] = list[k].exact; level[k] = 2; });
  const out = (where, half = false) => ({ bases, level, lines: level.map(Boolean), all: level.filter(Boolean).length === list.filter(Boolean).length, half, where });
  if (!couplets) {
    const whole = agree(list, false); if (whole && !whole.half) return { ...whole, where: '' };
    const first = at(0, 1), last = at(2, 3);
    if (first) mark(0, 1); if (last) mark(2, 3);
    if (first || last) return out(first && last ? '' : first ? 'first' : 'last', first && last);
  } else for (let p = 0; p + 1 < n; p += 2) if (at(p, p + 1)) mark(p, p + 1);
  let odd = false, even = false;
  for (let p = 0; p + 3 < n; p += 2) if (!at(p, p + 1) && !at(p + 2, p + 3) && at(p + 1, p + 3)) { even = true; mark(p + 1, p + 3); if (at(p, p + 2)) { odd = true; mark(p, p + 2); } }
  return level.some(Boolean) ? out(!even ? '' : odd && n === 4 ? 'alternate' : 'lines') : null;
}

/** Where the letter of അഷ്ടപ്രാസം, ദ്വാദശപ്രാസം or ഷോഡശപ്രാസം may stand: the second aksharam of each yati part (Bhashabhushanam); in a metre without a yati, equal distances from the second. */
function placesOf(metre, len) {
  if (metre?.yati.length) return metre.yati.length < 4 ? [[1, ...metre.yati.map(y => y + 1)]].filter(p => p.at(-1) < len) : [];
  const out = [];
  for (let n = 4; n > 1; n--) for (let step = 4; step < 13; step++) if (1 + (n - 1) * step < len) out.push(Array.from({ length: n }, (_, x) => 1 + x * step));
  return out;
}
/** One letter two, three or four times in each of these lines: { n, base, cells: [line, place, level] } or null. One place in four may miss it; before the fourth line only one place, and none where there are only two in a line. sure: four lines, and of eight places at least seven. */
function manyIn(lines, metre) {
  const full = lines.length > 3, len = Math.min(...lines.map(([l]) => l.units.length)); let best = null;
  for (const at of placesOf(metre, len)) {
    const n = at.length, g = share(lines.flatMap(([l]) => at.map(k => sound(l, k)))); if (!g) continue;
    const hit = (r, c) => g.level[r * n + c] > 0, most = lines.length * n, rows = lines.map((_, r) => at.filter((_, c) => hit(r, c)).length), cols = at.map((_, c) => lines.filter((_, r) => hit(r, c)).length);
    if (g.n < (full ? most * .75 : most - (n > 2 ? 1 : 0)) || rows.some(x => x < n - 1) || cols.some(x => x < Math.ceil(lines.length * .66))) continue;
    if (!best || n > best.n || n === best.n && g.n > best.found) best = { n, found: g.n, sure: full && (n > 2 || g.n > 6), base: g.base, cells: lines.flatMap(([, i], r) => at.flatMap((k, c) => hit(r, c) ? [[i, k, g.level[r * n + c]]] : [])) };
  }
  return best;
}

/**
 * All prasams of a verse, for the pad: { second: as in agree(), or null, list: [{ id: 'many2' to 'many4', 'second' or 'end', letters, cells: [line, place, level], perhaps, ... }] }.
 * open: the line being written; its end is not looked at until the line is whole.
 */
export function prasams(lines, { metre = null, couplets = false, open = -1 } = {}) {
  const list = [], letters = a => [...new Set(a.filter(Boolean))];
  const some = lines.map((l, i) => [l, i]).filter(([l, i]) => l.units.length && (i !== open || l.fit?.ok));
  const found = {}, add = (x, perhaps) => { if (!x) return; const f = found['many' + x.n] ||= { id: 'many' + x.n, n: x.n, letters: [], cells: [], perhaps }; f.letters = letters([...f.letters, x.base]); f.cells.push(...x.cells); };
  if (couplets) for (let p = 0; p + 3 < lines.length; p += 2) { const four = some.filter(([, i]) => i >= p && i < p + 4); const x = four.length === 4 && manyIn(four, metre); if (x?.sure) add(x); }
  else if (some.length > 1) { const x = manyIn(some, metre); add(x, !x?.sure); }
  list.push(...Object.values(found).sort((a, b) => b.n - a.n));
  const second = agree(lines.map(l => sound(l, 1)), couplets);
  const ends = endsAgree(lines.map((l, i) => { const t = l.units.length > 1 && (i !== open || l.fit?.ok) && l.units.at(-1).text; return t ? { exact: t, close: [t] } : null; }), couplets);
  for (const [id, x, k] of [['second', second, () => 1], ['end', ends, l => l.units.length - 1]]) if (x) list.push({ id, ...x, letters: letters(x.bases), cells: x.level.flatMap((v, i) => v ? [[i, k(lines[i]), v]] : []) });
  return { second, list };
}

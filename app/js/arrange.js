// Puts pasted verse into its lines: a shloka into four, couplets (ഈരടി) into as many as there are. Line breaks are used where they are there; otherwise the metre says where a line ends, also inside a word.
import { clean, mendSigns } from './text.js';
import { readLine, readShloka, patternOf } from './verse.js';
import { SANSKRIT, COUPLETS } from './metres.js';

const MAL = /[\u0d05-\u0d7f]/, WORD = /[\u0d00-\u0d7f]+/g;
/** The written lines: blank lines and lines without Malayalam (verse numbers) go; / | । ॥ end a line too. */
export const written = text => mendSigns(text).split(/[\r\n/|।॥]+/).map(x => x.trim()).filter(x => MAL.test(x));

const fits = (u, want, end) => want === '?' || u.w === 'E' || u.w === want || end;       // a short last aksharam may count as guru
function plainCost(u, p, most) { let n = 0; for (let k = 0; k < p.length && n < most; k++) if (!fits(u[k], p[k], k === p.length - 1)) n++; return n; }
/** How far a stretch of aksharams is from a pattern. One aksharam too few or too many costs 2. */
function cost(u, p, most) {
  const d = u.length - p.length;
  if (!d) return plainCost(u, p, most);
  let best = most;
  const long = d > 0 ? u : p;
  for (let k = 0; k < long.length; k++) best = Math.min(best, 2 + (d > 0 ? plainCost(u.filter((_, x) => x !== k), p, best) : plainCost(u, p.slice(0, k) + p.slice(k + 1), best)));
  return best;
}

/** Where the four lines begin in one run of aksharams. "breaks" are places where a line certainly ends. Null when no metre fits well enough. */
function cuts(units, breaks) {
  let best = null;
  for (const m of SANSKRIT) {
    const most = m.loose ? 1.5 : 4, sets = [0, 1, 2, 3].map(i => m.choices?.[i % 2] || [patternOf(m, i)]);
    const sum = sets.reduce((t, s) => t + s[0].length, 0);
    if (Math.abs(units.length - sum) > 2) continue;
    let ways = [{ at: 0, sum: m.mixed ? .01 : 0, cuts: [] }];
    for (let i = 0; i < 4; i++) {
      const next = new Map();
      for (const w of ways) for (const d of [0, -1, 1]) {
        const at = w.at + sets[i][0].length + d;
        if (at > units.length || i === 3 && at !== units.length || breaks.some(b => b > w.at && b < at)) continue;
        const u = units.slice(w.at, at), c = w.sum + Math.min(...sets[i].map(p => cost(u, p, most + 1))) + (units[at] && !units[at].first ? .1 : 0);
        if (c < most + .5 && !(next.get(at)?.sum <= c)) next.set(at, { at, sum: c, cuts: [...w.cuts, at] });
      }
      ways = [...next.values()];
    }
    for (const w of ways) if (breaks.every(b => w.cuts.includes(b)) && (!best || w.sum < best.sum)) best = { ...w, m };
  }
  return best;
}

/** Where each aksharam of a text stands in it. */
function placed(text, isWord) {
  const units = readLine(text, '', isWord), words = [...text.matchAll(WORD)], place = [];
  let from = 0;
  units.forEach((u, k) => { if (u.first) from = 0; place[k] = words[u.word].index + from; from += u.text.length; });
  return { units, place };
}
/** The text cut before these aksharams; a word cut in two gets a hyphen. */
function pieces(text, { units, place }, cuts) {
  const starts = [0, ...cuts.map(k => { const p = place[k]; return units[k].first ? p - (text.slice(0, p).match(OPENING)?.[0].trimStart().length || 0) : p; }), text.length];
  return [...cuts, -1].map((k, i) => text.slice(starts[i], starts[i + 1]).trim() + (units[k] && !units[k].first ? '-' : ''));
}
const OPENING = /[\s“‘"'([{]+$/;
/** Lines that hold a whole shloka in fewer, or more, pieces -> its four lines, or null. */
export function byMetre(lines, { isWord, keep = true } = {}) {
  let text = '';
  const ends = [];
  for (const l of lines) {
    const x = clean(l).trim(), join = /[^\s][-‐‑–—]$/.test(text);
    if (text) { text = join ? text.slice(0, -1) : text + ' '; if (!join) ends.push(text.length); }
    text += x;
  }
  text = text.replace(/([\u0d00-\u0d7f])[-‐‑–—]\s+(?=[\u0d00-\u0d7f])/g, (all, a, at) => { const less = all.length - 1; ends.forEach((e, n) => { if (e > at) ends[n] -= less; }); return a; });
  const p = placed(text, isWord), { units, place } = p;
  const found = cuts(units, keep ? ends.map(e => place.findIndex(p => p >= e)).filter(b => b > 0) : []);
  if (!found) return null;
  return pieces(text, p, found.cuts.slice(0, 3));
}

/** Long lines that each hold a couplet, or several -> the lines, or null. The count has to come out right, and in one single run every line has to end with a word, since a count alone proves little. */
function byCount(lines, isWord) {
  let best = null;
  const read = lines.map(l => { const t = clean(l).trim(); return [t, placed(t, isWord)]; });
  for (const m of COUPLETS) {
    if (m.id === 'ardhakeka') continue;                                                    // two of its lines are one line of കേക
    let broken = 0;
    const out = [];
    for (const [t, p] of read) {
      let way = null;
      if (m.matras) for (let k = 5; k < p.units.length - 4 && !way; k++) if (p.units[k].first && readShloka(pieces(t, p, [k]), { isWord, chosen: m.id }).lines.every(l => l.fit?.ok)) way = { at: [k], bad: 0 };
      for (const f of m.forms?.[0] || []) {
        const a = f.reduce((x, y) => x + y), whole = a + m.forms[1][0].reduce((x, y) => x + y), n = p.units.length / whole;
        if (!n || n % 1) continue;
        const at = Array.from({ length: n * 2 - 1 }, (_, k) => (k + 1 >> 1) * whole + (k % 2 ? 0 : a)), bad = at.filter(k => !p.units[k].first).length;
        if (!way || bad < way.bad) way = { at, bad };
      }
      if (!way) break;
      broken += way.bad; out.push(...pieces(t, p, way.at));
    }
    if (out.length < lines.length * 2 || broken > [0, 0, 1][lines.length]) continue;
    const r = readShloka(out, { isWord, chosen: m.id });
    if (out.length === 2 && !(m.yati.length && r.lines.every(l => l.fit?.yati.length && !l.fit.inWord.length))) continue;      // one couplet in one line: only where the pauses agree too
    if (r.lines.every(l => l.fit?.ok) && (!best || broken < best.broken)) best = { lines: out, broken };
  }
  return best?.lines || null;
}
/** All the lines as couplets, or null when too few of them fit. A first line that is a heading is left out. */
function couplets(all, isWord) {
  const fit = ls => { const r = readShloka(ls, { isWord }); return r.couplets ? r.lines.filter(l => l.fit?.ok).length / ls.length : 0; };
  const whole = fit(all), rest = all.length % 2 && all.length > 4 ? fit(all.slice(1)) : 0;
  return rest > whole && rest >= .75 ? all.slice(1) : whole >= .75 ? all : null;
}

const OLD = /([നരലളണ])്(?![\u0d00-\u0d7f])/g, CHILLU = { ന: 'ൻ', ര: 'ർ', ല: 'ൽ', ള: 'ൾ', ണ: 'ൺ' };
/** Text from old web pages has lost its chillus: വീടുവാന് for വീടുവാൻ. There a final ന് is nearly always ൻ; where the metre needs one more aksharam it stays (അവന്, to him). */
function mend(text) {
  const t = clean(text.replace(/[\r\n]+/g, '|')).replace(/ര്(?=[ക-ഹ])(?!ര്[യര])/g, 'ർ').replace(/ണ്(?=[കഗചജതദപബ])/g, 'ൺ').replace(/ല്(?=ക)/g, 'ൽ');
  if (/[ൺ-ൿ]/.test(clean(text)) || t.search(OLD) < 0) return null;
  return t.replace(/\|/g, '\n');
}
function mended(text, o) {
  const t = mend(text); if (!t) return null;
  const all = x => x.replace(OLD, (_, c) => CHILLU[c]), a = place(all(t), o);
  if (!a.lines) return a.ask || a.which ? null : a;
  if (a.split) return a;
  const n = a.lines.length, r = written(t), raw = r.length > n && all(r[0]) !== a.lines[0] ? r.slice(1, n + 1) : r.slice(0, n);      // a heading may have gone
  const metre = readShloka(a.lines, o).metre?.id;
  a.lines = metre ? a.lines.map((l, i) => {
    const ok = x => { const ls = [...a.lines]; ls[i] = x; return readShloka(ls, { ...o, chosen: metre }).lines[i].fit?.ok; };
    if (ok(l)) return l;
    let n = 0; const spots = raw[i].match(OLD)?.length || 0;
    for (let k = 0; k < spots; k++) { n = 0; const x = raw[i].replace(OLD, (w, c) => n++ === k ? w : CHILLU[c]); if (ok(x)) return x; }
    return ok(raw[i]) ? raw[i] : l;
  }) : a.lines;
  return a;
}

/**
 * What to do with a pasted text: { lines, split: the metre divided it, more: something was left out }, { which: true } when the person has to say whether it is a shloka or couplets,
 * or { ask: true } when the person has to divide it. again: the person has divided it, so two lines, or any even number from four on, are taken as they are. as: 'shloka' or 'couplets', what the person said.
 */
export function arrange(text, { isWord, again = false, as = '' } = {}) {
  const o = { isWord, again, as }, m = mended(text, o), a = place(text, o);
  if (!m) return a;
  const right = x => x.lines ? readShloka(x.lines, { isWord }).lines.filter(l => l.fit?.ok).length / x.lines.length : -1;
  return right(m) >= right(a) ? m : a;
}
function place(text, { isWord, again = false, as = '' } = {}) {
  const all = written(text), n = all.length, o = { isWord };
  if (!n) return { ask: true, empty: true };
  if (as === 'couplets') return { lines: all };
  if (as === 'shloka') return { lines: all.slice(0, 4), more: n > 4 };
  const good = (ls, sanskrit) => { const r = readShloka(ls, o); return !!r.metre && (!sanskrit || !r.couplets) && r.lines.every(l => l.fit?.ok); };
  const split = (ls, keep) => { const lines = byMetre(ls, { isWord, keep }); return lines && { lines, split: true, more: ls.length < n }; };
  const long = () => { const lines = byCount(all, isWord); return lines && { lines, split: true }; };
  if (again && (n === 2 || n > 3 && n % 2 === 0)) return n > 4 && !couplets(all, isWord) ? { which: true } : { lines: all };
  if (n === 2) { const s = split(all); if (s && good(s.lines)) return s; }              // two lines of pramanika are also two of panchachamaram: a whole shloka is likelier
  if ((n === 4 || n === 2) && good(all)) return { lines: all };
  if (n < 4) { const s = split(all), l = !(s && good(s.lines)) && long(); return l || s || { ask: true }; }
  const four = all.slice(0, 4);
  if (n > 4) {
    if (good(four, true)) return { lines: four, more: true };
    const c = couplets(all, isWord); if (c) return { lines: c, more: c.length < n };
  }
  // two shlokas of two long lines each; or lines broken by a narrow page
  return split(all.slice(0, 2)) || n > 4 && split(all, false) || readShloka(four, o).unlisted && { lines: four, more: n > 4 } || long() || (n > 4 ? { which: true } : { lines: four });
}

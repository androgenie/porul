// Malayalam metres go in couplets (ഈരടി). A line is counted by its aksharams, not by where laghu and guru stand: a laghu may be sung long (Vrittamanjari, ഭാഷാവൃത്തപ്രകരണം, rules 1 to 8).
// So the only mistakes are the number of aksharams, a guru among five laghus, and, in the metres counted by matras, their number.
import { COUPLETS, metre } from './metres.js';

const said = u => u.w === 'E' ? u.by : u.w;
const sum = a => a.reduce((t, x) => t + x, 0);
const starts = ganas => ganas.reduce((a, g) => [...a, a[a.length - 1] + g], [0]);

/** Aksharams of one gana that are sung long although written short. "u" is the gana, "kind" what it needs. */
function lengthen(u, kind) {
  if (kind === 'all') return u.flatMap((x, k) => said(x) === 'L' ? [k] : []);
  return ({
    five: { LLL: [0, 2], GLL: [2], LLG: [0], LGL: [2] },              // five matras in three aksharams, – ∪ – where nothing else is asked
    last: { LLL: [2], LL: [1] },                                      // കേക: each gana has a guru, and it is the last (book, example 1)
    first: { LL: [0] },                                               // സർപ്പിണി: ganas begin with a guru
  }[kind] || {})[u.map(said).join('')] || [];
}
const kindOf = (m, g, x) => m.id === 'samasamam' ? x % 2 || g === 1 ? 'all' : 'last' : m.id === 'keka' || m.id === 'ardhakeka' || m.id === 'annanada' ? 'last' : m.id === 'natonnata' || g === 1 ? 'all' : g === 3 ? 'five' : g === 2 ? x ? 'last' : 'first' : '';
/** മിശ്രകാകളി: four ganas of five matras, of three to five aksharams, as written. -> the ganas, and how far a line that does not fit can be followed. */
function ganasOfFive(u) {
  let far = 0, best = null;
  const go = (k, ganas) => {
    far = Math.max(far, k);
    if (k === u.length) { if (!best || ganas.length > best.length) best = ganas; return; }
    if (ganas.length === 4) return;
    for (const n of [3, 4, 5]) {
      const g = u.slice(k, k + n); if (g.length < n) break;
      const least = sum(g.map(x => x.w === 'G' ? 2 : 1)), most = sum(g.map(x => x.w === 'L' ? 1 : 2)) + (k + n === u.length && g[n - 1].w === 'L' ? 1 : 0);
      if (n === 3 ? least <= 5 : least <= 5 && most >= 5 && (n < 5 || least === 5)) go(k + n, [...ganas, n]);
    }
  };
  go(0, []);
  return { ganas: best, far };
}

function byMatras(u, m, i, out) {
  const need = m.matras[i % 2];
  if (m.ganaMatras) {
    if (u.length === 12) return byCount(u, metre('kakali'), i, out);                      // a line of plain kakali
    const { ganas, far } = ganasOfFive(u), left = 4 - (ganas?.length || 0);
    out.ganas = ganas || []; out.ok = ganas?.length === 4;
    if (!ganas) { out.short = u.length - far < 3 || u.length - far < 5 && u.slice(far).every(x => x.w !== 'G'); out.soFar = out.short && u.length < 20; if (!out.soFar) { out.at = far; out.wrong = 1; out.fault = 'gana'; } }
    else out.soFar = left > 0;
    if (out.soFar) out.moreMatras = Math.max(1, need - sum(u.map(x => said(x) === 'G' ? 2 : 1)));
    out.pattern = '?'.repeat(u.length + (out.soFar ? left * 3 : 0));
    return out;
  }
  const least = u.map(x => x.w === 'G' ? 2 : 1), most = u.map(x => x.w === 'L' ? 1 : 2), a = sum(least), b = sum(most), last = u[u.length - 1];
  const longEnd = last?.w === 'L' && b === need - 1;                                       // a short end may be sung long
  const over = last?.w === 'L' && a === need + 1 && said(u[u.length - 2]) === 'G';            // ദോഷഗ്രാഹികളില്ലാതുള്ളോരു: the book ends a line so, with the guru sung short
  out.ok = a <= need && b >= need || longEnd || over; out.soFar = !out.ok && b < need;
  if (longEnd) out.sung = [u.length - 1];
  if (out.soFar) out.moreMatras = need - b;
  if (a > need && !out.ok) { let t = 0; out.at = least.findIndex(x => (t += x) > need); out.wrong = 1; out.fault = 'matras'; out.extra = a - need; }
  out.pattern = '?'.repeat(u.length + (out.soFar ? need - b : 0));
  const y = starts(u.map(x => said(x) === 'G' ? 2 : 1)).indexOf(8);                          // the pause after eight matras, where an aksharam ends there
  out.yati = y > 0 && y < u.length ? [y] : [];
  const cut = starts(u.map(x => said(x) === 'G' ? 2 : 1)); out.fours = [4, 8, 12].every(k => cut.includes(k));      // the matras fall into fours, as nearly always in തുള്ളൽ and hardly ever in a metre of aksharams
  return out;
}

function byCount(u, m, i, out) {
  let best = null;
  for (const ganas of m.forms[i % 2]) {
    const n = sum(ganas), at = starts(ganas), pattern = ganas.map(g => (g === 5 ? 'L' : '?').repeat(g)).join('');
    const wrong = u.flatMap((x, k) => pattern[k] === 'L' && x.w === 'G' ? [k] : []), sung = [];
    ganas.forEach((g, x) => { if (at[x + 1] <= u.length) for (const k of lengthen(u.slice(at[x], at[x + 1]), kindOf(m, g, x))) sung.push(at[x] + k); });
    const cost = Math.abs(n - u.length) + wrong.length + (u.length > n ? 1 : 0) + sung.length / 100;
    if (!best || cost < best.cost) best = { cost, n, ganas, pattern, wrong, sung };
  }
  const { n, wrong } = best;
  Object.assign(out, { pattern: best.pattern, ganas: best.ganas, missing: n - u.length, wrong: wrong.length, sung: u.length <= n ? best.sung : [] });
  if (wrong.length) { out.at = wrong[0]; out.want = 'L'; } else if (u.length > n) out.at = n;
  out.ok = !wrong.length && u.length === n; out.soFar = !wrong.length && u.length < n;
  return out;
}

/** How one line stands against a Malayalam metre. The same answer as against() in verse.js, and: sung, aksharams sung long though written short; ganas, their lengths; clip, where ganas of three gurus begin; fault and moreMatras, for metres counted by matras. */
export function againstCouplet(line, m, i) {
  const u = line.units, out = { pattern: '', ok: false, soFar: false, at: -1, want: '', missing: 0, wrong: 0, remark: '', sung: [], ganas: [], yati: m.yati };
  (m.matras ? byMatras : byCount)(u, m, i, out);
  out.inWord = out.yati.filter(y => u[y] && u[y - 1].word === u[y].word);
  if (out.ok && ['kakali', 'kalakanchi', 'manikanchi', 'unakakali'].includes(m.id)) {       // not മഞ്ജരി, where such a gana is allowed (verse 338)
    const at = starts(out.ganas); out.clip = out.ganas.flatMap((g, x) => g === 3 && u.slice(at[x], at[x + 1]).every(z => said(z) === 'G') ? [at[x]] : []);
    if (out.clip.length) out.remark = 'threeLong';
  }
  return out;
}

/** What makes a metre less, or more, likely when the count alone allows several. Per line. */
function taste(u, m, i, fit) {
  const L = k => u[k]?.w !== 'G';
  switch (m.id) {
    case 'keka': case 'natonnata': return .3 * fit.inWord.length;
    case 'kakali': return fit.remark ? .1 : 0;
    case 'annanada': return L(0) && L(6) ? -.35 : .5;                                     // both halves begin with a laghu (verse 329): 2,068 of 2,076 printed lines of ഭാരതം, and no line of കാകളി
    case 'samasamam': return L(0) && L(1) ? -.2 : .15;                                          // സ, two laghus first: 49 of 60 lines of സമാസമം, 3 of 2,214 lines of മഞ്ജരി
    case 'manikanchi': case 'kalakanchi': return i % 2 && m.id === 'kalakanchi' ? -.1 : -.2;
    case 'mishrakakali': return .35; case 'ardhakeka': return .1;
    case 'tarangini': return fit.fours ? -.4 : fit.yati.length ? .4 : .5; case 'unatarangini': return .35;
    default: return 0;
  }
}
/** Lines two by two: how well each couplet goes with a metre, or with one that poets mix into it (കളകാഞ്ചി in a കാകളി). open: the line still being written. */
function measure(lines, m, open) {
  const some = lines.map((l, i) => [l, i]).filter(([l]) => l.units.length);
  let cost = 0, fit = 0; const own = {};
  // What speaks for a metre counts only where both lines fit it
  const couplet = (pair, x) => { const r = weigh(pair, x), good = pair.reduce((t, [l, i]) => { const z = againstCouplet(l, x, i); return t + (z.ok ? Math.min(0, taste(l.units, x, i, z)) : 0); }, 0); return r.fit < pair.length && pair.every(([, i]) => i !== open) && good < 0 ? { ...r, sum: r.sum - good + .05 } : r; };
  const weigh = (pair, x) => pair.reduce((t, [l, i]) => {
    const r = againstCouplet(l, x, i);
    if (r.ok) return { sum: t.sum + taste(l.units, x, i, r), fit: t.fit + 1 };
    const matras = !x.ganaMatras && (r.extra || r.moreMatras);                                                 // a matra too many or too few is not as bad as an aksharam
    return { sum: t.sum + (r.soFar && i === open ? 0 : matras ? Math.min(3, matras * .6) : r.wrong + Math.min(3, Math.abs(r.missing) || r.moreMatras || (r.wrong ? 0 : 1))), fit: t.fit + (r.soFar && i === open ? .5 : 0) };
  }, { sum: 0, fit: 0 });
  for (let p = 0; p * 2 < lines.length; p++) {
    const pair = some.filter(([, i]) => i >> 1 === p); if (!pair.length) continue;
    let r = couplet(pair, m);
    if (r.fit < pair.length && pair.every(([, i]) => i !== open)) for (const id of m.also || []) { const y = couplet(pair, metre(id)); if (y.fit === pair.length && y.sum + .6 < r.sum) { r = { sum: y.sum + .6, fit: y.fit }; own[p] = metre(id); } }
    cost += r.sum; fit += r.fit;
  }
  return { m, cost, fit, own, some: some.length };
}
/** The Malayalam metre of these lines: { m, all: every line fits, unsure: only half of them do, own: couplets in another metre, second: one that is as likely }, or null. A first line is not named before it is finished. */
export function recogniseCouplets(lines, open = -1) {
  if (!lines.some((l, i) => l.units.length && i !== open)) return null;
  const list = COUPLETS.map(m => measure(lines, m, open)).filter(x => x.fit >= x.some / 2 && (x.cost / x.some <= .75 || x.some > 2 && x.fit >= x.some * .75)).sort((a, b) => a.cost - b.cost), x = list[0];
  if (!x) return null;
  const y = x.fit === x.some && list.slice(1).find(y => y.fit === y.some && y.some > 1 && y.cost - x.cost <= (x.m.id === 'tarangini' && x.some === 2 ? .85 : .45) && !x.m.also?.includes(y.m.id));
  return { ...x, all: x.fit === x.some, unsure: x.some > 1 && x.fit <= x.some / 2, second: y?.m || null };
}
/** For a metre picked by hand: which couplets are in one that belongs with it. */
export const mixed = (lines, m, open = -1) => measure(lines, m, open).own;

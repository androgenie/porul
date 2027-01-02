// The search engine. No page or network code here, so it runs in a worker, in a test, or in Node.
//   const e = new Engine();
//   e.add('datuk', wordsTsv, usageTsv); ...; e.finish();
//   e.suggest('വീട്') / e.suggest('veedu')    search as you type
//   e.find({ second: 'ൾക്ക', pattern: '–∪–' })  find words by letters, sound and rhythm
//   e.page('കർമ്മം')                          which words share a page, and which are only linked
import { key, looseKey, parts, aksharas, isVowelLetter, isKoottaksharam, sortKey } from './text.js';
import { second, exactOf, closeOf, spell, written, joined, apart, kindOf, withNasal, isJoined, soundedBefore } from './letters.js';
import { split, weights, fits, readPattern, matchPattern } from './metre.js';
import { fitsSlot } from './slot.js';
import { roman, foldWord, foldsOf, distance } from './manglish.js';

export const SOURCES = ['sabdatharavali', 'datuk', 'ekkurup'];
const FLAG = { n: 1, a: 2, v: 4, i: 8, p: 16 };
const TO_CHILLU = { ന: 'ൻ', ണ: 'ൺ', ര: 'ർ', ല: 'ൽ', ള: 'ൾ', മ: 'ം' };
const NONE = [];
const MAY_VARY = / |ർ[ക-ഹ]്|[ൽൻൺൾൿ][ക-ഹ]|[കഗചജടഡതദപബ]്[ഖഘഛഝഠഢഥധഫഭ]|ത്[കപസഭമ]|ങ്[കഖഗഘ]|ഞ്[ചഛജഝ]|ണ്[ടഠഡഢ]|ന്[തഥദധ]|മ്[പഫബഭ]/;

const add = (map, k, i) => { const l = map.get(k); l === undefined ? map.set(k, i) : Array.isArray(l) ? l.push(i) : map.set(k, [l, i]); };
const numberOf = t => { let h = 0; for (let i = 0; i < t.length; i++) h = Math.imul(h, 31) + t.charCodeAt(i) | 0; return h >> 1; };

export class Engine {
  constructor() { this.raw = {}; this.usage = {}; }

  add(name, words, usage = '') { this.raw[name] = words; this.usage[name] = usage; }

  finish() {
    const seen = this.id = new Map(), keys = [], srcs = [], flags = [];
    this.form = {}; this.refs = {}; this.lines = {};
    SOURCES.forEach((s, si) => {
      const form = this.form[s] = [], refs = this.refs[s] = [], lines = this.lines[s] = new Map();
      for (const line of (this.raw[s] || '').split('\n')) {
        if (!line) continue;
        const [w, k0, r, fl] = line.split('\t'), k = k0 || w;
        const n = form.push(w) - 1;
        refs.push(r || '');
        let i = seen.get(k);
        if (i === undefined) { i = keys.push(k) - 1; seen.set(k, i); srcs.push(0); flags.push(0); }
        srcs[i] |= 1 << si;
        for (const c of fl || '') flags[i] |= FLAG[c] || 0;
        const l = lines.get(i);
        l === undefined ? lines.set(i, n) : Array.isArray(l) ? l.push(n) : lines.set(i, [l, n]);
      }
    });
    this.raw = {};
    this.keys = keys; this.src = Uint8Array.from(srcs); this.flags = Uint8Array.from(flags);
    const N = keys.length, defs = new Float32Array(N), groups = new Float32Array(N);
    for (const s of SOURCES) {
      const lines = (this.usage[s] || '').split('\n');
      if (s === 'ekkurup') {                                 // one number for each line of words.txt
        for (const [i, l] of this.lines[s]) for (const n of [].concat(l)) groups[i] += +lines[n] || 0;
      } else for (const line of lines) {
        const t = line.indexOf('\t'), i = t > 0 ? seen.get(line.slice(0, t)) : undefined;
        if (i !== undefined) defs[i] += +line.slice(t + 1);
      }
    }
    this.usage = {};
    // How common a word is: how often the dictionaries use it in their own meanings, then how many Kurup groups it is in.
    this.rank = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const b = this.src[i], n = (b & 1) + (b >> 1 & 1) + (b >> 2 & 1);
      this.rank[i] = Math.log2(1 + defs[i]) + 0.35 * Math.log2(1 + groups[i]) + 0.3 * n;
    }
    // Dictionary order. Every words.txt is already in it, so the lists are merged, not sorted.
    const S = this.sort = keys.map(sortKey);
    const before = (a, b) => S[a] < S[b] || (S[a] === S[b] && keys[a] < keys[b]);
    let order = NONE;
    for (const s of SOURCES) {
      const own = [...this.lines[s].keys()], next = [];
      let x = 0, y = 0;
      while (x < order.length || y < own.length) {
        if (y === own.length) next.push(order[x++]);
        else if (x === order.length) next.push(own[y++]);
        else if (order[x] === own[y]) { next.push(own[y]); x++; y++; } else next.push(before(order[x], own[y]) ? order[x++] : own[y++]);
      }
      order = next;
    }
    this.order = Uint32Array.from(order); this.place = new Uint32Array(N);
    this.order.forEach((i, p) => { this.place[i] = p; });
    this.ak = new Array(N); this.wt = new Array(N); this.same = new Map();
    this.isWord = k => seen.has(k);
    return this;
  }

  // -------------------------------------------------------------- one word
  // The same few thousand aksharams and rhythms make up every word, so each is kept once.
  once(t) { const x = this.same.get(t); if (x !== undefined) return x; this.same.set(t, t); return t; }
  aksharas(i) { return this.ak[i] || (this.ak[i] = split(this.keys[i]).map(a => this.once(a))); }
  weights(i) { return this.wt[i] || (this.wt[i] = this.once(weights(this.keys[i], this.aksharas(i), this.isWord))); }

  // -------------------------------------------------------------- slow lists, made in slices
  // jobs: manglish, spellings, find, rhythm. A search that needs a list finishes it at once; otherwise the worker
  // takes a slice at a time (work()), so a word that is tapped meanwhile opens without waiting.
  job(name) { return (this.jobs ||= {})[name] ||= this['_' + name](); }
  finishJob(name) { const j = this.job(name); while (!j.next().done); }
  /** Works on a job for about ms milliseconds. True when it is finished. */
  work(name, ms = 20) { const j = this.job(name), end = performance.now() + ms; do if (j.next().done) return true; while (performance.now() < end); return false; }

  /** Everything the app needs to show a word in a list. */
  word(i) {
    const forms = {};
    SOURCES.forEach((s, si) => {
      if (this.src[i] >> si & 1) forms[s] = [].concat(this.lines[s].get(i)).map(n => ({ line: n, w: this.form[s][n], refs: this.refs[s][n] }));
    });
    return { id: i, key: this.keys[i], forms, flags: Object.keys(FLAG).filter(f => this.flags[i] & FLAG[f]).join(''), rank: this.rank[i] };
  }

  // -------------------------------------------------------------- other spellings, verb pairs, long and short vowels
  prepareSpellings() { this.finishJob('spellings'); }
  // Kept by a number made from the loose spelling, not by its letters, which would take 20 MB. spellings() checks the letters.
  // spelt: the words that spell() writes otherwise, for Home search and for starts with, ends with and contains.
  *_spellings() {
    this.loose = new Map(); this.spelt = new Map();
    for (let i = 0; i < this.keys.length; i++) {
      if (i % 500 === 499) yield;
      const k = this.keys[i], s = spell(k);
      if (s !== k) this.spelt.set(i, s);
      if (!MAY_VARY.test(k)) continue;
      const l = looseKey(k);
      if (l !== k) add(this.loose, numberOf(l), i);
    }
  }
  spellings(k) {
    this.prepareSpellings();
    const l = looseKey(k), own = this.id.get(l), out = [].concat(this.loose.get(numberOf(l)) ?? NONE).filter(i => looseKey(this.keys[i]) === l);
    if (own !== undefined) out.push(own);
    return out.filter(i => this.keys[i] !== k).sort((a, b) => this.rank[b] - this.rank[a]);
  }
  /** A word as it was typed, or else the commonest one that is the same word in another spelling (കൽപന: കല്പന). */
  known(k) {
    const i = this.id.get(k); if (i !== undefined) return i;
    return this.spellings(k)[0] ?? this.speltLike(k, (w, s) => w === s).sort((a, b) => this.rank[b] - this.rank[a])[0];
  }
  /** Words for which test(word, k) holds when both are in the agreed spelling. Those where it already holds as they are written need not be here. */
  speltLike(k, test) {
    this.prepareSpellings();
    const s = spell(k), out = [], own = this.id.get(s);
    for (const [i, w] of this.spelt) if (test(w, s)) out.push(i);
    if (own !== undefined && s !== k && test(s, s)) out.push(own);
    return out;
  }
  /** ഹിംസിക്കുന്നു <-> ഹിംസിക്കുക, തരുന്നു <-> തരിക */
  verbPair(k) {
    const t = [];
    if (/ഇരുന്നു$/.test(k)) return NONE;                                  // past of ഇരിക്കുക
    if (/[ക-ഹ]ുന്നു$/.test(k)) { const b = k.slice(0, -5); t.push(b + 'ുക'); if (/ര$/.test(b)) t.push(b + 'ിക'); }
    else if (/[ക-ഹ]ുക$/.test(k)) t.push(k.slice(0, -2) + 'ുന്നു');
    else if (/രിക$/.test(k)) t.push(k.slice(0, -2) + 'ുന്നു');
    return t.map(x => this.id.get(x)).filter(i => i !== undefined && this.flags[this.id.get(k) ?? i] !== FLAG.n);
  }
  /** കാമനാ <-> കാമന. Linked only: കാരാ is prison, കാര is also a plant. */
  longShort(k) {
    const m = { 'ാ': '', 'ീ': 'ി', 'ൂ': 'ു' }, last = k.slice(-1), t = [];
    if (last in m) t.push(k.slice(0, -1) + m[last]);
    else if (last === 'ി') t.push(k.slice(0, -1) + 'ീ');
    else if (last === 'ു') t.push(k.slice(0, -1) + 'ൂ');
    else if (/[ക-ഹ]$/.test(k)) t.push(k + 'ാ');
    return t.map(x => this.id.get(x)).filter(i => i !== undefined);
  }
  /** { same: words that share the page, with the reason; see: words that are only linked } */
  page(q) {
    const k = key(q), same = [], see = [], had = new Set(), i0 = this.id.get(k);
    const add = (list, i, why) => { if (!had.has(i)) { had.add(i); list.push({ id: i, key: this.keys[i], why }); } };
    if (i0 !== undefined) add(same, i0, 'word');
    for (const i of this.spellings(k)) add(same, i, 'spelling');
    for (const x of [k, ...same.map(s => s.key)]) for (const i of this.verbPair(x)) {
      add(same, i, 'verb');
      for (const j of this.spellings(this.keys[i])) add(same, j, 'verb');
    }
    for (const x of same.map(s => s.key)) for (const i of this.longShort(x)) add(see, i, 'vowel');
    return { same, see };
  }

  // -------------------------------------------------------------- search as you type
  startingWith(k) {
    const s = sortKey(k), S = this.sort, O = this.order;
    let lo = 0, hi = O.length;
    while (lo < hi) { const m = lo + hi >> 1; S[O[m]] < s ? lo = m + 1 : hi = m; }
    const out = [];
    for (; lo < O.length && S[O[lo]].startsWith(s); lo++) if (this.keys[O[lo]].startsWith(k)) out.push(O[lo]);
    return out;
  }
  suggest(text, limit = 30) {
    return /[\u0d05-\u0d7f]/.test(text) ? this.suggestMalayalam(text, limit) : /[a-z]/i.test(text) ? this.suggestManglish(text, limit) : [];
  }
  suggestMalayalam(text, limit) {
    const k = key(text), out = [], had = new Set();
    const add = (i, how) => { if (!had.has(i) && out.length < limit) { had.add(i); out.push({ id: i, key: this.keys[i], how }); } };
    const i0 = this.id.get(k);
    if (i0 !== undefined) add(i0, 'exact');
    for (const i of this.spellings(k)) add(i, 'spelling');
    for (const i of this.speltLike(k, (w, s) => w === s)) add(i, 'spelling');
    for (const i of this.verbPair(k)) add(i, 'verb');
    // while typing, വീട് may still become വീട്ടിൽ, and അവന may become അവൻ
    const by = (a, b) => this.rank[b] - this.rank[a] || this.place[a] - this.place[b];
    // and a beginning may be spelled otherwise than the word is: തൽകാ, സങ്ഗീ
    const s = spell(k), starts = [...this.startingWith(k), ...(s !== k ? this.startingWith(s) : NONE), ...this.speltLike(k, (w, s) => w.startsWith(s))];
    for (const i of starts.sort(by)) add(i, 'starts');
    const bare = k.replace(/്$/, ''), chillu = TO_CHILLU[bare.slice(-1)];
    if (chillu && out.length < limit) for (const i of this.startingWith(bare.slice(0, -1) + chillu).sort(by).slice(0, limit)) add(i, 'starts');
    if (out.length < limit && k.length > 2) {
      const more = [];
      for (let i = 0; i < this.keys.length; i++) if (this.keys[i].includes(k, 1) || s !== k && this.keys[i].includes(s, 1)) more.push(i);
      more.push(...this.speltLike(k, (w, s) => w.includes(s, 1)));
      for (const i of more.sort(by).slice(0, limit)) add(i, 'inside');
    }
    return out;
  }
  prepareManglish() { this.finishJob('manglish'); }
  *_manglish() {
    this.folds = new Map();
    for (let i = 0; i < this.keys.length; i++) {
      if (i % 500 === 499) yield;
      if (!this.keys[i].includes(' ')) add(this.folds, foldWord(this.keys[i]), i);
    }
    yield;
    this.foldList = [...this.folds.keys()].sort();
  }
  suggestManglish(text, limit) {
    this.prepareManglish();
    const typed = text.toLowerCase().replace(/[^a-z]/g, ''), F = this.foldList, best = new Map();
    const score = (i, extra, prefix) => {
      let r = roman(this.keys[i]);
      if (prefix) r = r.slice(0, typed.length + 1);
      const d = Math.min(distance(typed, r), /u$/.test(r) && /്$/.test(this.keys[i]) ? distance(typed, r.slice(0, -1)) : 9);
      const s = d * 1.3 + extra - 0.42 * this.rank[i];
      if (!(best.get(i)?.s <= s)) best.set(i, { s, how: prefix ? 'starts' : 'exact' });
    };
    const folds = foldsOf(typed);
    for (const f of folds) for (const i of [].concat(this.folds.get(f) ?? NONE)) score(i, 0, false);
    if (folds[0].length > 1) {
      const f = folds[0], pool = [];
      let lo = 0, hi = F.length;
      while (lo < hi) { const m = lo + hi >> 1; F[m] < f ? lo = m + 1 : hi = m; }
      for (; lo < F.length && F[lo].startsWith(f); lo++) if (F[lo] !== f) for (const i of [].concat(this.folds.get(F[lo]))) pool.push(i);
      pool.sort((a, b) => this.rank[b] - this.rank[a]);
      for (const i of pool.slice(0, 300)) if (!best.has(i)) score(i, 3, true);
    }
    return [...best].sort((a, b) => a[1].s - b[1].s || this.place[a[0]] - this.place[b[0]]).slice(0, limit)
      .map(([i, b]) => ({ id: i, key: this.keys[i], how: b.how }));
  }

  // -------------------------------------------------------------- find words
  prepareFind() { this.finishJob('find'); }
  *_rhythm() { this.prepareFind(); let n = 0; for (const i of this.singles) { this.weights(i); if (++n % 500 === 0) yield; } }
  // letters: every letter that stands second in some word, by its id: { id, ids: the words, letter: as most of them write it, from: [what is before it, its consonants], close }
  *_find() {
    this.letters = new Map(); this.byClose = new Map(); this.singles = [];
    let n = 0;
    for (const i of this.order) {
      if (++n % 500 === 0) yield;
      if (this.keys[i].includes(' ')) continue;
      this.singles.push(i);
      const s = second(this.aksharas(i));
      if (!s) continue;
      let l = this.letters.get(s.id);
      if (!l) this.letters.set(s.id, l = { id: s.id, ids: [], forms: new Map() });
      l.ids.push(i);
      const form = s.own + '|' + s.base; l.forms.set(form, (l.forms.get(form) || 0) + 1);
    }
    for (const l of this.letters.values()) {
      l.from = [...l.forms].sort((a, b) => b[1] - a[1])[0][0].split('|'); l.letter = shown(...l.from); l.close = closeOf(...l.from); delete l.forms;
      for (const c of l.close) add(this.byClose, c, l);
    }
  }
  /** The letter asked for and the close ones, nearest first, each with its group (kindOf); those with fewer than ten words later, so that ത്ല with its one word does not stand before ത്ത. [{ id, letter, ids }] */
  closeLetters({ own, base, id }) {
    const from = [own, base], all = new Set(closeOf(own, base).flatMap(c => this.byClose.get(c) ?? NONE)), me = this.letters.get(id), nasal = this.letters.get(withNasal(own, base)); all.delete(me); all.delete(nasal);
    return [{ id, letter: shown(own, base), ids: me?.ids || NONE, kind: '' }, ...[...all].map(l => [apart(from, l.from) + (l.ids.length < 10 ? 1 : 0), l]).sort((a, b) => a[0] - b[0] || b[1].ids.length - a[1].ids.length).map(([, l]) => ({ ...l, kind: kindOf(from, l.from) })), ...nasal ? [{ ...nasal, kind: 'nasal', also: /^[ങഞണനമ]്./.test(nasal.letter) ? 'ം' + nasal.letter.slice(2) : '' }] : []];      // also: how else it is written, ംഭ for മ്ഭ
  }

  /**
   * f: { second, near, exactVowel, boxes, typed (wildcards), starts, ends, contains, count | min | max, last: 'L'|'G', pattern, open (the word may go on after the pattern),
   *      chillu, anusvaram, pos, only: Set or Map of keys, score: Map of key to number (highest first, unless sort is 'order'), source, phrases, sort: 'common'|'order', limit }
   * Returns { total, words }. With second also letters: [{ id, letter, total, kind, on }], the letter asked for and then the close ones that have words, nearest first. near: the ids of the letters whose words are wanted, all in one list; without it only the one asked for. on: its words are in the list.
   */
  find(f) {
    this.prepareFind();
    const src = f.source ? 1 << SOURCES.indexOf(f.source) : 0, tests = this.tests(f), out = {};
    const pass = i => (!src || this.src[i] & src) && tests.every(t => t(i));
    let found;
    if (f.second) {
      const sec = readSecond(f.second, tailOf(f.boxes?.[0])), list = this.closeLetters(sec).map(l => ({ ...l, ids: l.ids.filter(i => (!f.exactVowel || second(this.aksharas(i)).sign === sec.sign) && pass(i)) }));
      const on = list.filter(l => f.near?.includes(l.id)); if (!on.length) on.push(list[0]);
      found = on.flatMap(l => l.ids);                                  // no word has two of the letters
      out.letters = list.filter((l, n) => !n || on.includes(l) || l.ids.length).map(l => ({ id: l.id, kind: l.kind, on: on.includes(l), letter: l.letter + (f.exactVowel ? sec.sign : ''), ...l.also && { also: l.also + (f.exactVowel ? sec.sign : '') }, total: l.ids.length }));
    } else found = (f.phrases ? Array.from(this.order) : this.singles).filter(pass);
    const near = i => f.score.get(this.keys[i]) || 0;
    const cmp = f.sort === 'order' ? (a, b) => this.place[a] - this.place[b] : f.score ? (a, b) => near(b) - near(a) || this.rank[b] - this.rank[a] : (a, b) => this.rank[b] - this.rank[a] || this.place[a] - this.place[b];
    return { ...out, total: found.length, words: found.sort(cmp).slice(0, f.limit || 200).map(i => ({ id: i, key: this.keys[i] })) };
  }

  /** Words for a place in a shloka (slot.js), common ones first. */
  /** Also with letter: { at, base: a prasam letter, with the sign before it }, for the close letters that fit there too, and near: the ids of those wanted. Then the answer has letters, as in find(). */
  fitting(slot, only = null, limit = 40) {
    this.prepareFind();
    const n = slot.pattern.length, letters = slot.letter && this.fittingLetters(slot, only), out = letters ? letters.filter(l => l.on).flatMap(l => l.ids) : this.singles.filter(i => (!only || only.has(this.keys[i])) && this.aksharas(i).length === n && fitsSlot(this.aksharas(i), this.weights(i), slot));
    const near = i => only?.get(this.keys[i]) || 0;
    out.sort((a, b) => near(b) - near(a) || this.rank[b] - this.rank[a] || this.place[a] - this.place[b]);
    return { total: out.length, words: out.slice(0, limit).map(i => this.keys[i]), ...letters && { letters: letters.map(({ ids, ...l }) => ({ ...l, total: ids.length })) } };
  }
  /** The words that fit but for that one letter, by letter: the one asked for, then the close ones, nearest first. Of an aksharam that is kept, the rest must stay. */
  fittingLetters(slot, only) {
    const { at, base } = slot.letter, { [at]: whole, ...keep } = slot.keep || {}, rest = whole && !slot.loose ? whole.slice(parts(whole).base.length) : null, free = { ...slot, prasam: null, keep };
    const asked = /^[ംഃൺ-ൿ]./.test(base) ? [base[0], base.slice(1)] : ['', base], id = exactOf(...asked), close = closeOf(...asked), all = new Map([[id, { id, from: asked, letter: shown(...asked), kind: '', ids: [] }]]);
    for (const i of this.singles) {
      const a = this.aksharas(i); if (a.length !== slot.pattern.length || only && !only.has(this.keys[i])) continue;
      const p = parts(aksharas(a[at])[0]), own = at ? parts(a[at - 1]).tail.slice(-1) : '', x = exactOf(own, p.base);
      if (x !== id && !closeOf(own, p.base).some(c => close.includes(c)) || rest !== null && a[at].slice(p.base.length) !== rest || !fitsSlot(a, this.weights(i), free)) continue;
      if (!all.has(x)) all.set(x, { id: x, from: [own, p.base], letter: shown(own, p.base), kind: kindOf(asked, [own, p.base]), ids: [] });
      all.get(x).ids.push(i);
    }
    const [first, ...others] = all.values(), list = [first, ...others.sort((a, b) => apart(asked, a.from) - apart(asked, b.from) || b.ids.length - a.ids.length)], on = slot.near?.length && list.some(l => slot.near.includes(l.id)) ? slot.near : [id];
    return list.map(({ from, ...l }) => ({ ...l, on: on.includes(l.id) }));
  }

  tests(f) {
    const t = [], K = this.keys;
    if (f.pos) t.push(i => this.flags[i] & FLAG[f.pos]);
    if (f.only) t.push(i => f.only.has(K[i]));
    // Starts with, contains, ends with: as written, or when both are in the agreed spelling (തൽകാ finds തത്കാലം)
    if (f.starts || f.contains || f.ends) this.prepareSpellings();
    const spelt = i => this.spelt.get(i) ?? K[i], either = (q, test) => { const k = key(q), s = spell(k); t.push(i => test(K[i], k) || (s !== k || this.spelt.has(i)) && test(spelt(i), s, true)); };
    if (f.starts) either(f.starts, (w, s) => w.startsWith(s));
    if (f.contains) either(f.contains, (w, s) => w.includes(s));
    if (f.ends) {
      // whole aksharams only: നം does not find അന്നം. But പൊന്മാല is also written പൊൻമാല, so മാല finds it
      const open = key(f.ends)[0] === 'മ' && split(key(f.ends)).length > 1;
      either(f.ends, (w, s, respelt) => {
        const n = w.length - s.length, before = w[n - 1];
        return w.endsWith(s) && (respelt ? before !== '്' : before !== '്' || open && /[നണലള]/.test(w[n - 2]));
      });
    }
    if (f.chillu) t.push(i => /[ൺ-ൿ]$/.test(K[i]));
    if (f.anusvaram) t.push(i => K[i].endsWith('ം'));
    if (f.count) t.push(i => this.aksharas(i).length === f.count);
    if (f.min) t.push(i => this.aksharas(i).length >= f.min);
    if (f.max) t.push(i => this.aksharas(i).length <= f.max);
    if (f.typed) { const m = readBoxes(f.typed); t.push(i => m.some(b => matchBoxes(this.aksharas(i), b))); }
    if (f.boxes) { const m = readBoxes(f.boxes); t.push(i => m.some(b => matchBoxes(this.aksharas(i), b))); }
    if (f.pattern) { const p = readPattern(f.pattern); t.push(f.open ? i => matchPattern(this.weights(i).slice(0, p.length), p) : i => this.aksharas(i).length === p.length && matchPattern(this.weights(i), p)); }
    if (f.last) t.push(i => fits(this.weights(i).slice(-1), f.last));
    return t;
  }
}

/** A letter as people write it, for a button: ൽക്ക, ങ്ഗ */
const shown = (own, base) => own === 'ം' ? joined(own, base) : written(own + base);
/** 'മ്മ', 'ക്ഷി', 'ർമ്മ', 'ംഗ' -> the second aksharam asked for. first: a chillu or ം that the first box ends in (കൽ + പ is ൽപ) */
export function readSecond(s, first = '') {
  const b = readBox({ exact: key(s) }, first);
  return { own: b.own, base: b.base, sign: b.sign || '', id: b.id };
}

// ---------------------------------------------------------------- aksharam boxes and wildcards
// A letter may begin with the chillu, ർ, ം or ഃ before it: ൾക്ക, ?ൾക്ക@*
// Typed:  ? any akshara   * any number   ക്ഷ@ this consonant, any vowel   #ി any consonant with this vowel   & any koottaksharam
export function readBoxes(b) {
  if (Array.isArray(b)) return [link(b)];
  const s = key(b.replace(/[*?]/g, c => c === '*' ? '\ue001' : '\ue000'));
  const re = /\ue000|\ue001|&|[ംഃൺ-ൿ]?[ക-ഺ](?:്[ക-ഺ])*@|#(?:[ാ-ൌൗ]|്)?[ംഃൺ-ൿ]*|(?:[അ-ഔൠൡ]|[ംഃൺ-ൿ]?[ക-ഺ](?:്[ക-ഺ])*(?:[ാ-ൌൗ]|്)?)[ംഃൺ-ൿ]*/g;
  const out = (s.match(re) || []).map(t => t === '\ue000' ? { any: 1 } : t === '\ue001' ? { rest: 1 } : t === '&' ? { koottu: 1 }
    : t.endsWith('@') ? { base: t.slice(0, -1) } : t[0] === '#' ? { vowel: t.slice(1) } : { exact: t });
  const n = out.length, z = out[n - 1], y = out[n - 2];
  if (n > 1 && z.exact && /്$/.test(z.exact) && (y.exact || y.vowel !== undefined || y.base)) {         // ?ഹത് : three boxes or two
    const tail = z.exact;
    return [link(out), link([...out.slice(0, -2), y.exact ? { exact: y.exact + tail } : y.base ? { base: y.base, end: tail } : { vowel: y.vowel + tail }])];
  }
  return [link(out)];
}
// What a box asks for, ready to compare: base and id (the letter with what is before it), after: all that follows the consonants, split into sign and tail where it is no more than that.
const AFTER = /^([ാ-ൌൗ്]?)([ംഃൺ-ൿ]*)$/, known = new Map();
const look = t => { const m = /^([ംഃൺ-ൿ]?)([അ-ഔൠൡ]|[ക-ഺ](?:്[ക-ഺ])*)(.*)$/.exec(t), r = m && AFTER.exec(m[3]); return m && { own: m[1], base: m[2], after: m[3], sign: r ? r[1] : null, tail: r ? r[2].slice(-1) : '' }; };
const seen = a => { let x = known.get(a); if (x === undefined) known.set(a, x = look(a)); return x; };
const tailOf = b => /[ംഃൺ-ൿ]$/.exec(b?.exact || b?.vowel || '')?.[0] || '';
function readBox(b, before) {
  if (b.vowel !== undefined) { const r = AFTER.exec(b.vowel); return { ...b, after: b.vowel, sign: r ? r[1] : null, tail: r ? r[2].slice(-1) : '' }; }
  const x = (b.exact || b.base) && look(b.exact || b.base); if (!x) return b;
  const own = x.own || before;
  return { ...x, ...b, base: x.base, own, id: isVowelLetter(x.base) ? '' : exactOf(own, x.base) };
}
const link = list => list.reduce((out, b) => [...out, readBox(b, tailOf(out.at(-1)))], []);
/** Does aksharam i of a word fit box j? A chillu, ർ, ം or ഃ at the end of an aksharam may be written with either one (കൽ-പന, ക-ല്പന), so where the next box asks for a letter it is compared there. */
function fitsBox(a, i, b, j) {
  const x = b[j], w = seen(a[i]), own = i ? seen(a[i - 1])?.tail || '' : '';
  if (x.any) return true;
  if (!w || x.after === undefined && x.exact) return a[i] === x.exact;
  if (x.koottu) return !!isJoined(own, w.base);
  if (x.base ? x.id ? isVowelLetter(w.base) || exactOf(own, w.base) !== x.id : w.base !== x.base : isVowelLetter(w.base)) return false;
  if (x.exact === undefined && x.vowel === undefined) return !x.end || w.after.endsWith(x.end);
  if (w.after === x.after) return true;
  const next = b[j + 1], asks = next && (next.id || next.koottu || next.prasam), y = i + 1 < a.length && seen(a[i + 1]);
  if (!y || x.sign === null || w.sign !== x.sign || w.tail && x.tail) return false;
  if (w.tail) return !!asks;
  return isKoottaksharam(y.base) && (asks ? exactOf(x.tail, y.base.slice(2)) === exactOf('', y.base) : soundedBefore(y.base) === x.tail);
}
export function matchBoxes(a, b, i = 0, j = 0) {
  for (; j < b.length; i++, j++) {
    if (b[j].rest) {
      for (let k = i; k <= a.length; k++) if (matchBoxes(a, b, k, j + 1)) return true;
      return false;
    }
    if (i >= a.length || !fitsBox(a, i, b, j)) return false;
  }
  return i === a.length;
}

// Opens the dictionaries and puts together what a screen needs. Used by the worker, and by the tests in Node.
//   const d = new Dictionary(path => text, progress);  await d.open();
//   await d.search('veedu')       { malayalam: [...], english: [...], first }
//   await d.page('അക്ഷരം')        every meaning, dictionary by dictionary
//   await d.english('sun')        English word with its groups of Malayalam words
import { Engine, SOURCES } from './engine.js';
import { key, aksharas } from './text.js';
import { roman } from './manglish.js';

const pad = n => String(n).padStart(3, '0');
const POS = { n: 'noun', a: 'adjective', v: 'verb', i: 'indeclinable', p: 'pronoun' };
const GROUPS_AT_ONCE = 5;

export class Dictionary {
  constructor(read, progress = () => {}) { this.read = read; this.progress = progress; this.files = new Map(); }

  /**
   * Kurup's word list is more than half of the download. When it is late, search starts with the two
   * Malayalam dictionaries: early() is called, and only search() and gloss() may be used until open() ends.
   */
  async open(early) {
    const names = SOURCES.flatMap(s => [s + '/words.txt', s + '/usage.txt']), text = [], last = names.length - 2;
    let done = 0;
    const get = n => this.read(names[n]).then(t => { this.progress(++done / (names.length + 1)); text[n] = t; });
    const build = list => { const e = new Engine(); list.forEach(s => { const i = SOURCES.indexOf(s) * 2; e.add(s, text[i], text[i + 1]); }); return e.finish(); };
    const man = this.read('manifest.json');                                // the small lists get the whole connection first
    await Promise.all(names.map((_, n) => n).filter(n => n < last).map(get));
    const big = Promise.all([last, last + 1].map(get));
    big.catch(() => {});
    this.man = JSON.parse(await man).sources;
    if (early && await Promise.race([big.then(() => false), new Promise(r => setTimeout(r, 200, true))])) {
      this.engine = build(SOURCES.slice(0, 2));
      early();
    }
    await big;
    this.engine = build(SOURCES);
    this.progress(1);
    return this;
  }

  // ---------------------------------------------------------------- small files, loaded when needed and kept for a while
  file(path, parse) {
    let p = this.files.get(path);
    if (p) this.files.delete(path);
    else p = this.read(path).then(parse).catch(err => { this.files.delete(path); throw err; });
    this.files.set(path, p);
    if (this.files.size > 24) this.files.delete(this.files.keys().next().value);
    return p;
  }
  async entry(source, n) {
    const size = this.man[source].shard;
    return (await this.file(`${source}/entries/${pad(Math.floor(n / size))}.json`, JSON.parse))[n % size];
  }
  async group(n) {
    const size = this.man.ekkurup.shard;
    return (await this.file(`ekkurup/groups/${pad(Math.floor(n / size))}.json`, JSON.parse))[n % size];
  }
  async groupsOf(line) {
    const size = this.man.ekkurup.linkShard;
    const l = (await this.file(`ekkurup/links/${pad(Math.floor(line / size))}.txt`, t => t.split('\n')))[line % size];
    return l ? l.split(' ').map(r => parseInt(r, 36)) : [];
  }

  // ---------------------------------------------------------------- English words
  openEnglish() {
    return this.english_ ||= this.read('ekkurup/english.txt').then(t => {
      const at = new Map(), list = [];
      for (const line of t.split('\n')) {
        if (!line) continue;
        const [w, heads, inside] = line.split('\t'), k = plain(w);
        if (!k) continue;
        const old = at.get(k);
        if (old) { if (heads) old.heads = old.heads ? old.heads + ' ' + heads : heads; if (inside) old.inside = old.inside ? old.inside + ' ' + inside : inside; continue; }
        const x = { k, w: w.replace(/^[^\p{L}\p{N}]+/u, ''), heads: heads || '', inside: inside || '' };
        at.set(k, x); list.push(x);
      }
      list.sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : 0);
      return { at, list };
    }).catch(err => { this.english_ = null; throw err; });
  }
  async suggestEnglish(text, limit = 12) {
    const { list } = await this.openEnglish(), k = plain(text), out = [];
    if (!k) return out;
    let lo = 0, hi = list.length;
    while (lo < hi) { const m = lo + hi >> 1; list[m].k < k ? lo = m + 1 : hi = m; }
    for (; lo < list.length && list[lo].k.startsWith(k); lo++) out.push(list[lo]);
    const score = x => (x.k === k ? 1000 : 0) + (x.k.startsWith(k + ' ') ? -3 : 0) + (x.heads ? 4 : 0) + Math.log2(1 + count(x.heads) * 2 + count(x.inside)) - 0.35 * (x.k.length - k.length);
    return out.map(x => [score(x), x]).sort((a, b) => b[0] - a[0]).slice(0, limit).map(([, x]) => ({ en: x.w, exact: x.k === k, head: !!x.heads }));
  }

  // ---------------------------------------------------------------- search as you type
  async search(text) {
    const typed = text.trim(), latin = !/[\u0d05-\u0d7f]/.test(typed) && /[a-z]/i.test(typed);
    const malayalam = /[\u0d05-\u0d7fa-z]/i.test(typed) ? this.engine.suggest(typed, 24).map(x => ({ word: x.key, how: x.how })) : [];
    const english = latin ? await this.suggestEnglish(typed) : [];
    // "sun" is an English word and could be Manglish; "veedu" is only Manglish
    const top = malayalam[0], sure = top && top.how === 'exact' && roman(top.word) === typed.toLowerCase();
    const first = !english.length ? 'malayalam' : english[0].exact ? (sure ? 'malayalam' : 'english') : top?.how === 'exact' ? 'malayalam' : 'english';
    return { typed, malayalam, english, first };
  }
  /** One short line for a list. */
  async gloss(word) {
    const i = this.engine.id.get(key(word));
    if (i === undefined) return '';
    const f = this.engine.word(i).forms;
    for (const s of ['datuk', 'sabdatharavali']) {
      const out = [];                                                      // two entries at most: വാർത്ത is both "cast" and "news"
      for (const r of (f[s] || []).flatMap(x => x.refs.split(' ')).filter(Boolean)) {
        const e = await this.entry(s, parseInt(r, 36)), d = e.d.find(d => s === 'datuk' || d[0] === 'd');
        if (d && out.length < 2 && !out.includes(short(d[1]))) out.push(short(d[1]));
      }
      if (out.length) return out.join('; ');
    }
    if (f.ekkurup) {
      const g = await this.groupsOf(f.ekkurup[0].line), heads = [];
      for (const n of g.slice(0, 2)) heads.push((await this.group(n)).x[0][0].replace(/-\d$/, ''));
      return [...new Set(heads)].join(', ');
    }
    return '';
  }
  async englishGloss(en) {
    const x = (await this.openEnglish()).at.get(plain(en));
    if (!x) return '';
    const g = await this.group(parseInt((x.heads || x.inside).split(' ')[0], 36));
    return g.m.split(' ').slice(0, 4).map(m => this.member(m)).join(', ');
  }
  member(m) { return this.engine.form.ekkurup[parseInt(m, 36)]; }

  // ---------------------------------------------------------------- find words
  /**
   * Words with the meaning of `word` (Malayalam, Manglish or English): Kurup's groups, the synonyms Sabdatharavali
   * lists, and one-word meanings, each with a score: how many small groups it shares with the word. Lists of kinds are left out, and a very large group gives only its likely part.
   */
  async synonyms(word) {
    const out = new Map(), latin = !/[\u0d05-\u0d7f]/.test(word), add = (k, n) => out.set(k, (out.get(k) || 0) + n);
    let ids = [], own = new Set();
    const x = latin && (await this.openEnglish()).at.get(plain(word));
    if (x?.heads) ids = x.heads.split(' ').map(r => parseInt(r, 36));
    else {
      const e = this.engine, typed = latin ? e.suggest(word, 1).find(s => s.how === 'exact')?.key : key(word), i = typed && e.known(typed);      // കൽപന, where the dictionaries have കല്പന
      if (i === undefined || i === '') return null;
      const k = e.keys[i], { same } = e.page(k);
      own = new Set(same.map(s => s.key));
      for (const s of same) {
        const { forms } = this.engine.word(s.id);
        for (const source of ['sabdatharavali', 'datuk']) for (const f of forms[source] || []) for (const r of f.refs.split(' ')) if (r) {
          const e = this.shape(source, await this.entry(source, parseInt(r, 36)), k, own);
          for (const p of [...e.items.flatMap(i => i.parts || []), ...(e.synonyms || [])]) if (p[1]) add(p[1], 0.5);
        }
        for (const f of forms.ekkurup || []) for (const g of await this.groupsOf(f.line)) if (!ids.includes(g)) ids.push(g);
      }
    }
    for (const g of await Promise.all(ids.map(id => this.group(id)))) if (!g.l) {
      const near = [...new Set(g.m.split(' ').slice(0, g.c || Infinity).map(m => key(this.member(m))))];
      for (const k of near) add(k, 1 / Math.sqrt(near.length));
    }
    for (const k of own) out.delete(k);
    return out;
  }
  /** Words for a place in a shloka; slot.synonym also asks for a meaning. */
  async fitting({ synonym, limit, ...slot }) {
    if (!synonym) return this.engine.fitting(slot, null, limit);
    const only = await this.synonyms(synonym);
    return only ? this.engine.fitting(slot, only, limit) : { total: 0, words: [], unknown: true };
  }
  async find(f) {
    if (!f.synonym) return this.engine.find(f);
    const only = await this.synonyms(f.synonym);
    if (!only?.size) return { total: 0, words: [], [only ? 'noSynonyms' : 'unknown']: true };
    return this.engine.find({ ...f, only, score: only });
  }

  // ---------------------------------------------------------------- the word page
  /** Splits a meaning at its commas. A piece that is itself a dictionary word becomes a link. */
  linked(text, own) {
    return text.split(/([,;]\s*|\n)/).map((t, i) => {
      if (i % 2 || t.length > 60) return [t];
      const k = key(t);
      return k && !own.has(k) && !/[0-9൦-൯=()]/.test(t) && this.engine.id.has(k) ? [t, k] : [t];
    }).filter(p => p[0]);
  }
  /** Where a long word may be broken over two lines: at a join of two words, as near the middle as possible. */
  breakAt(k) {
    if (k.includes(' ')) return 0;
    const a = aksharas(k);
    let at = 0, best = 0, pos = 0;
    for (let i = 0; i < a.length - 1; i++) {
      pos += a[i].length;
      const n = Math.min(i + 1, a.length - 1 - i), left = k.slice(0, pos), right = k.slice(pos);
      if (n < 2 || n <= best) continue;
      const word = w => this.engine.isWord(w);
      if ((word(left) || word(left + 'ം')) && (word(right) || word(right.replace(/^([ക-ഹ])്\1/, '$1')))) { best = n; at = pos; }
    }
    return at;
  }
  async page(word) {
    const e = this.engine, k = key(word), i = e.id.get(k);
    if (i === undefined) return null;
    const { same, see } = e.page(k), own = new Set(same.map(s => s.key)), sections = [];
    let flags = '', origin = '';
    for (const s of same) {                                                // ask for every file at once; the steps below find them on their way
      const { forms, flags: fl } = e.word(s.id);
      for (const f of fl) if (!flags.includes(f)) flags += f;
      for (const source of ['sabdatharavali', 'datuk']) for (const f of forms[source] || []) for (const r of f.refs.split(' ')) if (r) this.entry(source, parseInt(r, 36)).catch(() => {});
      for (const f of forms.ekkurup || []) this.groupsOf(f.line).then(g => Promise.all(g.slice(0, GROUPS_AT_ONCE).map(n => this.group(n)))).catch(() => {});
    }
    for (const source of ['sabdatharavali', 'datuk']) {
      const refs = [];
      for (const s of same) for (const f of e.word(s.id).forms[source] || []) for (const r of f.refs.split(' ')) if (r && !refs.includes(r)) refs.push(r);
      const entries = [];
      for (const x of await Promise.all(refs.map(r => this.entry(source, parseInt(r, 36))))) entries.push(this.shape(source, x, k, own));
      if (!entries.length) continue;
      if (source === 'datuk') origin = entries.find(x => x.origin)?.origin || '';
      sections.push({ source, entries });
    }
    const lines = same.flatMap(s => (e.word(s.id).forms.ekkurup || []).map(f => f.line)), groups = [];
    for (const l of lines) for (const g of await this.groupsOf(l)) if (!groups.includes(g)) groups.push(g);
    if (groups.length) sections.push({ source: 'ekkurup', total: groups.length, rest: groups.slice(GROUPS_AT_ONCE), groups: await this.groups(groups.slice(0, GROUPS_AT_ONCE), own) });
    return {
      word: k, breakAt: this.breakAt(k), pos: [...flags].map(f => POS[f]).filter(Boolean), sanskrit: /^<?സം/.test(origin), sections,
      other: same.slice(1).map(s => ({ word: s.key, why: s.why })), see: see.map(s => s.key),
    };
  }
  shape(source, x, k, own) {
    const items = [];
    let n = 0, label = null;
    for (const [a, text, b] of x.d) {
      if (source === 'sabdatharavali') items.push(a === 'd' ? { kind: 'd', n: ++n, parts: this.linked(text, own) } : a === 'p' ? { kind: 'p', text, from: b || '' } : { kind: 'x', text });
      else {
        const item = { kind: 'd', n: ++n, parts: this.linked(text, own) };
        if (label !== null && a !== label || label === null && a && !/^(നാ|വി|ക്രി|അവ്യ|സ\.നാ)\.$/.test(a)) item.label = a;
        if (b?.length) item.opposite = b.flatMap(o => this.linked(o, own));
        label = a; items.push(item);
      }
    }
    const out = { items, meanings: n };
    if (x.h !== k) out.printed = x.h;
    if (x.s?.length) out.synonyms = x.s.filter(s => !own.has(key(s))).flatMap(s => this.linked(s, own));
    if (x.o) out.origin = x.o;
    if (x.i) out.note = x.i;
    return out;
  }
  async groups(ids, own = new Set()) {
    const out = [];
    const all = await Promise.all(ids.map(id => this.group(id)));
    for (const [i, id] of ids.entries()) {
      const g = all[i], words = g.m.split(' ').map(m => this.member(m)).filter(w => !own.has(key(w)));
      out.push({ id, heads: g.x.map(([en, pos, syn]) => ({ en, pos, syn: syn || [] })), words: words.slice(0, 200), total: words.length, show: Math.min(g.c || 12, 12), kinds: !!g.l });
    }
    return out;
  }

  /** An English word: the groups it heads, or if it heads none, the groups it appears in. */
  async english(en) {
    const x = (await this.openEnglish()).at.get(plain(en));
    if (!x) return null;
    const ids = (x.heads || x.inside).split(' ').map(r => parseInt(r, 36));
    return { word: x.w, heads: !!x.heads, groups: await this.groups(ids.slice(0, 12)) };
  }
}

const plain = s => s.toLowerCase().normalize('NFC').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.)]+$/gu, '').replace(/\s+/g, ' ');
const count = s => s ? s.split(' ').length : 0;
const short = t => { const s = t.split(/[.;(\n]/)[0].trim() || t; return s.length > 64 ? s.slice(0, 62).replace(/\s\S*$/, '') + '…' : s.replace(/[,\s]+$/, ''); };

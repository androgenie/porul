// Find words: the aksharam boxes, the rhythm under them, and the other filters. The search itself is engine.find().
import { leave, pullable } from './sheet.js';
import { land, slide } from './motion.js';
import { aksharas, parts, key, isVowelLetter } from './text.js';
import { joined, bare } from './letters.js';

const ANY = () => ({ kind: 'any' });
const fresh = () => ({ boxes: [ANY(), ANY()], open: true, starts: '', ends: '', contains: '', synonym: '', typed: '', last: '', close: '', pos: '', sort: 'common', near: null });
export let state = fresh();
const SHOWN = 3;                                               // close letters offered at once; the rest in a sheet
let limit = 60, latest = null, turn = 0;
const COMMON_SECOND = 'ത്ത ല്ല ന്ന ക്ഷ ണ്ട ക്ക ട്ട ര ന്ത സ്ത'.split(' ');

const LETTER = { '': 'അ', 'ാ': 'ആ', 'ി': 'ഇ', 'ീ': 'ഈ', 'ു': 'ഉ', 'ൂ': 'ഊ', 'ൃ': 'ഋ', 'െ': 'എ', 'േ': 'ഏ', 'ൈ': 'ഐ', 'ൊ': 'ഒ', 'ോ': 'ഓ', 'ൗ': 'ഔ', 'ൌ': 'ഔ', '്': '്' };
/** The text of a box: an aksharam, in any box but the first also with the chillu, ർ, ം or ഃ before it. { own, a, base, sign, tail } */
const read = t => { const own = /^[ംഃൺ-ൿ]?/.exec(t)[0], a = t.slice(own.length); return { own, a, ...parts(a) }; };
const signed = t => /^\u00a0?[ംഃ]/.test(t) && 'sign';
const letterOf = p => bare(p.own === 'ം' ? joined(p.own, p.base) : p.own + p.base);
const vowelOf = t => LETTER[read(t).sign] + read(t).tail;

/** What the boxes and filters ask of the engine. The second box is the prasam: it also brings the close letters. near: the letters that are switched on, as long as the box asks for the same. */
export function query(s = state) {
  const f = { sort: s.sort, limit }, boxes = s.boxes.map(b => b.kind === 'exact' ? { exact: b.text } : b.kind === 'base' ? { base: read(b.text).own + read(b.text).base } : b.kind === 'vowel' ? { vowel: read(b.text).sign + read(b.text).tail } : b.kind === 'koottu' ? { koottu: 1 } : { any: 1 });
  const b = s.boxes[1], p = b?.text && read(b.text);
  if (p && !isVowelLetter(p.base) && (b.kind === 'base' || b.kind === 'exact' && !p.tail && p.sign !== '്')) { f.second = p.own + p.base + p.sign; f.exactVowel = b.kind === 'exact'; boxes[1] = { any: 1, prasam: 1 }; if (s.near?.of === f.second + b.kind) f.near = s.near.ids; }
  if (boxes.some(x => !x.any)) f.boxes = s.open ? [...boxes, { rest: 1 }] : boxes;
  if (!s.open) f.count = boxes.length;
  if (s.boxes.some(x => x.weight)) { f.pattern = s.boxes.map(x => x.weight || '?').join(''); f.open = s.open; }
  for (const n of ['starts', 'ends', 'contains', 'synonym', 'typed', 'last', 'pos']) if (s[n]) f[n] = s[n];
  if (s.close) f[s.close] = true;
  return f;
}
const isSet = s => Object.keys(query(s)).some(k => !['sort', 'limit'].includes(k));

export function findPage({ hold = () => () => {}, h, icon, link, T, ask, ready, gloss, screen }, put) {
  const s = state, L = T.find, mark = w => w === 'G' ? '–' : w === 'L' ? '∪' : '·';
  const whole = t => { const p = read(t); return letterOf(p) + p.sign + p.tail; };
  const face = b => b.kind === 'koottu' ? '?+?' : b.kind === 'vowel' ? '?+' + vowelOf(b.text) : b.kind === 'base' ? letterOf(read(b.text)) : b.kind === 'exact' ? whole(b.text) : '';
  const only = (t, i) => i === 1 && !read(t).tail && !isVowelLetter(read(t).base) ? L.same(whole(t)) : L.exact(whole(t));
  const say = (b, i) => b.kind === 'any' ? L.any : b.kind === 'koottu' ? L.koottu : b.kind === 'vowel' ? L.vowel(vowelOf(b.text)) : b.kind === 'base' ? L.base(face(b)) : only(b.text, i);

  // ---------------------------------------------------------------- the boxes
  const row = h('div', { class: 'boxes' }), lengths = h('div', { class: 'lengths', role: 'group', 'aria-label': L.count });
  const chips = h('div', { class: 'chips' }), out = h('div', { class: 'found' }), clear = h('button', { type: 'button', class: 'link', onclick: () => { state = fresh(); limit = 60; findPage({ hold, h, icon, link, T, ask, ready, gloss, screen }, put); } }, L.clear);
  let faces = null;                                        // what the tiles showed last, to move only those that changed
  const drawBoxes = (move = true) => {
    const n = s.boxes.length, was = [...row.querySelectorAll('.tile')].map(t => t.getBoundingClientRect());
    row.style.gridTemplateColumns = s.open ? `repeat(${n},minmax(0,1fr)) 44px` : `repeat(${n > 6 ? 4 : n},minmax(0,1fr))`;
    row.className = 'boxes' + (n > 4 ? ' many' : '');
    row.replaceChildren(...s.boxes.map((b, i) => h('div', {},
      h('button', { type: 'button', class: 'tile' + (b.kind === 'any' ? ' blank' : ''), 'aria-label': `${b.kind === 'any' ? i + 1 + '. ' : ''}${L.nth(i + 1)}: ${say(b, i)}`, onclick: () => boxSheet(i) }, b.kind === 'any' ? h('small', {}, L.nthShort(i + 1)) : h('span', { lang: 'ml', class: signed(face(b)) }, face(b))),
      h('button', { type: 'button', class: 'beat' + (b.weight ? ' on' : ''), 'aria-label': `${L.nth(i + 1)}: ${b.weight === 'G' ? L.guru : b.weight === 'L' ? L.laghu : L.anyWeight}`, onclick: () => { b.weight = b.weight === 'L' ? 'G' : b.weight === 'G' ? '' : 'L'; update(); row.children[i].lastChild.focus(); } }, h('i', { class: b.weight || 'none' })))),
      s.open ? h('div', { class: 'rest', 'aria-hidden': 'true' }, '…') : '');
    lengths.replaceChildren(...[0, 2, 3, 4, 5, 6, 7, 8].map(k => h('button', { type: 'button', 'aria-pressed': k ? !s.open && n === k : s.open, onclick: () => {
      s.open = !k; const want = k || Math.max(2, s.boxes.findLastIndex(b => b.kind !== 'any' || b.weight) + 1);
      while (s.boxes.length < want) s.boxes.push(ANY()); s.boxes.length = want; update();
    } }, k || L.anyCount)));
    for (const t of row.querySelectorAll('.tile span')) { let z = n > 4 ? 30 : 44; do t.style.fontSize = z + 'px'; while (t.getBoundingClientRect().width > t.parentNode.clientWidth - 10 && (z -= 3) > 15); }
    const now = s.boxes.map(face), old = faces, tiles = row.querySelectorAll('.tile');
    if (move && document.querySelector('dialog')) return;      // under a sheet nothing is seen; the tile lands when the sheet closes
    faces = now;
    if (!move || !old) return;
    if (was.length !== tiles.length) slide(tiles, was);
    now.forEach((t, i) => { if (t && t !== old[i]) land(tiles[i]); });
  };

  // ---------------------------------------------------------------- what is asked, in words
  const drawChips = () => {
    const chip = (text, off) => h('button', { type: 'button', class: 'chip', 'aria-label': L.remove(text), onclick: () => { off(); update(); } }, text, icon('cross'));
    chips.replaceChildren(
      ...s.boxes.map((b, i) => b.kind !== 'any' && chip(`${L.nthShort(i + 1)}: ${say(b, i)}`, () => { b.kind = 'any'; b.text = ''; })).filter(Boolean),
      ...['starts', 'ends', 'contains', 'synonym', 'typed'].filter(n => s[n]).map(n => chip(`${L[n]}: ${s[n]}`, () => { s[n] = ''; })),
      ...[s.last && chip(`${L.last}: ${s.last === 'G' ? L.guru : L.laghu}`, () => { s.last = ''; }), s.close && chip(L[s.close], () => { s.close = ''; }), s.pos && chip(T[{ n: 'noun', a: 'adjective', v: 'verb', i: 'indeclinable' }[s.pos]], () => { s.pos = ''; })].filter(Boolean),
      h('button', { type: 'button', class: 'chip more', onclick: moreSheet }, L.more));
    clear.hidden = !isSet(s);
  };

  // ---------------------------------------------------------------- results
  const watchers = new Set();
  const update = async (keep = false) => {
    drawBoxes(); drawChips();
    if (!keep) limit = 60;
    const mine = ++turn;
    if (!isSet(s)) { latest = null; watchers.forEach(f => f(null)); return drawStart(); }
    if (!ready()) return;
    const slow = setTimeout(() => { if (mine === turn && !latest) out.replaceChildren(h('p', { class: 'quiet', role: 'status' }, L.finding)); }, 120);
    let r = null, failed = false;
    try { r = await ask('find', query(s)); } catch { failed = true; }
    clearTimeout(slow);
    if (mine !== turn) return;
    if (failed) return out.replaceChildren(h('div', { class: 'empty' }, h('p', {}, T.openFailed), h('button', { type: 'button', class: 'button', onclick: () => update() }, T.again)));
    latest = r; watchers.forEach(f => f(r)); drawFound();
  };
  const num = n => n.toLocaleString('en-IN');
  // The close letters: each is a switch, in the row on the page and in the sheet. The words of all that are on stand in one list; with none on, the letter asked for comes back.
  const ofNow = () => query(s).second + s.boxes[1].kind, asked = () => latest.letters[0].id, chosen = () => s.near?.of === ofNow() ? s.near.ids : [asked()];
  const choose = async ids => { s.near = ids.length && (ids.length > 1 || ids[0] !== asked()) ? { of: ofNow(), ids } : null; await update(); };
  const toggle = id => { const now = chosen(); return choose(now.includes(id) ? now.filter(x => x !== id) : [...now, id]); };
  const letterButton = (l, on, tap) => h('button', { type: 'button', 'data-id': l.id, 'aria-pressed': String(on), 'aria-label': `${l.letter}: ${L.words(num(l.total), l.total)}`, onclick: tap }, h('b', { lang: 'ml', class: signed(l.letter) }, bare(l.letter)), h('span', {}, num(l.total)));
  /** The row on the page: the letter asked for, the nearest ones, and a few others that are on. The rest are in the sheet, so that the words stay near. */
  const drawNear = r => {
    if (!(r.letters?.length > 1)) return '';
    const more = r.letters.filter((l, n) => n > SHOWN && l.on).slice(0, SHOWN), few = r.letters.filter((l, n) => n <= SHOWN || more.includes(l)), rest = r.letters.filter(l => !few.includes(l)), on = rest.filter(l => l.on).length;
    return h('div', { class: 'alike', role: 'group', 'aria-label': L.near }, few.map(l => letterButton(l, l.on, async () => { await toggle(l.id); (out.querySelector(`.alike [data-id="${l.id}"]`) || out.querySelector('.alike button'))?.focus({ preventScroll: true }); })),
      rest.length > 0 && h('button', { type: 'button', class: 'more' + (on ? ' some' : ''), 'aria-label': L.moreLetters(rest.length, on), onclick: nearSheet }, L.moreNear(rest.length), on > 0 && h('span', {}, `✓ ${on}`)));
  };
  /** All close letters, in groups. A tap on the name of a group takes all of it, or leaves all of it. */
  function nearSheet() {
    const all = latest.letters, list = h('div', { class: 'kinds-of' });
    const paint = () => { const on = chosen(); for (const b of list.querySelectorAll('[data-id]')) b.setAttribute('aria-pressed', String(on.includes(b.dataset.id))); for (const b of list.querySelectorAll('.all-of')) { const ids = b.dataset.ids.split(' '), n = ids.filter(x => on.includes(x)).length; b.setAttribute('aria-pressed', n === ids.length ? 'true' : n ? 'mixed' : 'false'); } };
    list.append(h('div', { class: 'alike' }, letterButton(all[0], false, () => { toggle(all[0].id); paint(); })), ...['before', 'nasal', 'after', 'other'].map(k => [k, all.filter((l, n) => n && l.kind === k)]).filter(([, x]) => x.length).map(([k, x]) => {
      const ids = x.map(l => l.id), name = h('button', { type: 'button', class: 'all-of', 'data-ids': ids.join(' '), onclick: () => { const now = chosen(); choose(ids.every(i => now.includes(i)) ? now.filter(i => !ids.includes(i)) : [...new Set([...now, ...ids])]); paint(); } }, h('i', {}), h('span', {}, L.kinds[k]));
      return h('section', {}, name, h('div', { class: 'alike', role: 'group', 'aria-label': L.kinds[k] }, x.map(l => letterButton(l, false, () => { toggle(l.id); paint(); }))));
    }));
    paint();
    const d = sheet(L.near, h('p', { class: 'hint' }, L.nearTip), list);
    d.addEventListener('close', () => out.querySelector('.alike .more')?.focus({ preventScroll: true }));
  }
  const drawFound = () => {
    const r = latest, rows = [];
    if (!r) return;
    const near = drawNear(r);
    if (!r.total) return out.replaceChildren(near, h('div', { class: 'empty' }, h('p', {}, r.unknown ? L.unknown(s.synonym) : r.noSynonyms ? L.noSynonyms(s.synonym) : L.none), !r.unknown && !r.noSynonyms && !near && h('p', {}, L.noneTip)));
    out.replaceChildren(near,
      h('div', { class: 'tally' }, h('strong', { role: 'status' }, L.words(num(r.total), r.total)), h('button', { type: 'button', class: 'link', onclick: () => { s.sort = s.sort === 'common' ? 'order' : 'common'; update(); } }, s.sort === 'order' ? L.order : s.synonym ? L.closest : L.common)),
      h('ul', {}, r.words.map(w => { const e = h('span', {}); rows.push([w.key, e]); return h('li', {}, link(w.key, h('b', {}, w.key), e)); })),
      r.total > r.words.length ? h('button', { type: 'button', class: 'link', onclick: () => { limit += 200; update(true); } }, L.next(num(r.total - r.words.length))) : '');
    fill(rows);
  };
  const fill = rows => {
    const seen = new IntersectionObserver(list => { for (const x of list) if (x.isIntersecting) { seen.unobserve(x.target); gloss(x.target.dataset.w).then(t => { x.target.textContent = t; }, () => {}); } }, { root: screen, rootMargin: '300px' });
    for (const [w, e] of rows) { e.dataset.w = w; seen.observe(e); }
  };
  const drawStart = () => {
    const tries = [
      [L.try1, () => { s.boxes[1] = { kind: 'base', text: 'ക്ഷ' }; }],
      [L.try2, () => { s.ends = 'മാല'; }],
      [L.try3, () => { s.open = false; s.boxes = [{ kind: 'any', weight: 'G' }, { kind: 'base', text: 'ല്ല', weight: 'L' }, { kind: 'any', weight: 'G' }]; }],
    ];
    out.replaceChildren(h('p', { class: 'hint' }, L.hint), h('h2', {}, L.tries), h('ul', { class: 'tries' }, tries.map(([t, go]) => h('li', {}, h('button', { type: 'button', onclick: () => { go(); update(); screen.scrollTop = 0; } }, t)))));
  };

  // ---------------------------------------------------------------- sheets
  const sheet = (title, ...kids) => {
    const done = h('button', { type: 'submit', class: 'button go' }, L.done), before = JSON.stringify(s);
    const tell = r => { done.textContent = r ? L.show(num(r.total), r.total) : L.done; };
    const d = h('dialog', { class: 'sheet', 'aria-label': title, onclick: e => { if (e.target === d) leave(d); }, onclose: () => { watchers.delete(tell); d.remove(); free(); if (out.isConnected && JSON.stringify(s) !== before) screen.scrollTop = 0; } },      // a new answer shows from its beginning
      h('form', { class: 'in', onsubmit: e => { e.preventDefault(); document.activeElement?.blur(); leave(d); } },      // Enter on the keyboard is ശരി
        h('span', { class: 'grip', 'aria-hidden': 'true' }), h('div', { class: 'head' }, h('h2', {}, title), h('button', { type: 'button', class: 'icon', 'aria-label': L.close, onclick: () => leave(d) }, icon('cross'))), ...kids, done));
    watchers.add(tell); tell(latest);
    document.body.append(pullable(d)); d.showModal();
    const free = hold(() => leave(d));
    return d;
  };
  const pick = (name, now, options, on) => h('div', { class: 'choices', role: 'radiogroup' }, options.map(([v, label]) => h('label', {}, h('input', { type: 'radio', name, value: v, checked: v === now, onchange: () => on(v) }), h('span', {}, label))));

  function boxSheet(i) {
    const b = s.boxes[i], list = h('div', { class: 'ways' });
    const input = h('input', { type: 'text', lang: 'ml', enterkeyhint: 'search', autocomplete: 'off', autocapitalize: 'none', spellcheck: false, placeholder: 'ക്ഷ, മ്മ, നി', 'aria-label': L.nth(i + 1), value: b.text || '' });
    const set = (kind, text = b.text) => { b.kind = kind; b.text = text; draw(); update(); };
    const take = text => {
      const k = key(text), a = aksharas(k)[0];
      if (!a) return set('any', '');
      const letter = isVowelLetter(parts(a).base), own = i && !letter && /^[ംഃൺ-ൿ]$/.test(k[k.indexOf(a) - 1] || '') ? k[k.indexOf(a) - 1] : '';      // ൾക്ക: what is before the letter belongs to it
      set(letter ? 'exact' : ['exact', 'base', 'vowel'].includes(b.kind) ? b.kind : i === 1 ? 'base' : 'exact', own + a);
    };
    const draw = () => {
      const p = b.text ? read(b.text) : null, c = p && letterOf(p), con = p && !isVowelLetter(p.base);
      const ways = [con && ['base', L.base(c), L.like(['', 'ാ', 'ി', 'ു', 'േ'].map(v => c + v).join(' '))], p && ['exact', only(b.text, i)], con && ['vowel', L.vowel(vowelOf(b.text)), L.like(['ക', 'ദ', 'മ്മ', 'സ്ഥ'].map(x => x + p.sign + p.tail).join(' '))], ['koottu', L.koottu, L.like('ക്ഷ ത്ത ന്ദ്ര')], ['any', L.any]].filter(Boolean);
      list.replaceChildren(...ways.map(([k, t, eg]) => h('label', {}, h('input', { type: 'radio', name: 'way', checked: b.kind === k, onchange: () => { if (k === 'any' || k === 'koottu') input.value = ''; set(k, k === 'any' || k === 'koottu' ? '' : b.text); } }), h('span', {}, t, eg && h('small', {}, eg)))));
    };
    input.addEventListener('input', () => take(input.value));
    draw();
    const d = sheet(L.nth(i + 1), h('div', { class: 'type' }, input), i === 1 && h('div', { class: 'quick' }, COMMON_SECOND.map(c => h('button', { type: 'button', lang: 'ml', onclick: () => { input.value = c; take(c); } }, c))) || '', list);
    d.addEventListener('close', () => { if (!row.isConnected) return; drawBoxes(); if (matchMedia('(hover:hover)').matches) row.children[i]?.firstChild.focus(); });
  }

  function moreSheet() {
    const field = n => h('label', { class: 'field' }, h('span', {}, L[n]), h('input', { type: 'text', lang: 'ml', enterkeyhint: 'search', autocomplete: 'off', spellcheck: false, value: s[n], placeholder: { starts: 'മഴ', ends: 'മാല', contains: 'ചന്ദ്ര', synonym: 'സൂര്യൻ, sun', typed: '?ക്ഷ@*' }[n], oninput: e => { s[n] = e.target.value.trim(); clearTimeout(field.t); field.t = setTimeout(update, 180); } }));
    const part = (t, x) => h('fieldset', {}, h('legend', {}, t), x), set = n => v => { s[n] = v; update(); };
    const typed = field('typed'); typed.classList.add('wide'); typed.append(h('small', {}, L.typedTip));
    sheet(L.more, h('div', { class: 'fields' }, field('starts'), field('ends'), field('contains'), field('synonym'), typed),
      part(L.last, pick('last', s.last, [['', L.either], ['L', '∪ ' + L.laghu], ['G', '– ' + L.guru]], set('last'))),
      part(L.closing, pick('close', s.close, [['', L.either], ['chillu', L.chillu], ['anusvaram', L.anusvaram]], set('close'))),
      part(L.kind, pick('pos', s.pos, [['', L.either], ['n', T.noun], ['a', T.adjective], ['v', T.verb], ['i', T.indeclinable]], set('pos'))));
  }

  put(h('div', { class: 'finder' }, h('div', { class: 'band' }, h('div', { class: 'page' }, h('div', { class: 'head' }, h('h1', {}, L.title), clear), row, h('p', { class: 'label' }, L.count), lengths)), h('div', { class: 'page' }, chips, out)));
  drawBoxes(false); document.fonts?.ready.then(() => row.isConnected && drawBoxes(false));
  drawChips();
  latest && isSet(s) ? drawFound() : update();
}

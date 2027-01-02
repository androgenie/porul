// Shloka pad: the four lines of a shloka, or couplets (ഈരടി), as many as wanted, read as they are written. The reading itself is verse.js; words come from the worker (slot.js).
import { clean, mendSigns } from './text.js';
import { leave, pullable, aboveKeyboard } from './sheet.js';
import { lettersOf } from './prasam.js';
import { bare, written } from './letters.js';
import { alike } from './alike.js';
import { readShloka, patternOf, possible } from './verse.js';
import { METRES, lengths } from './metres.js';
import { metreList } from './metre-list.js';
import { arrange } from './arrange.js';
import { recite } from './motion.js';
import { sample } from './sound.js';

/** The rhythm of a metre, drawn. Two rows where lines 2 and 4 differ. */
const strips = (h, L, m) => m.tune ? m.tune.map(t => { let gap = ''; return h('div', { class: 'strip', 'aria-hidden': 'true' }, [...t].flatMap(c => { if (c === ' ' || c === '|') { gap = c === '|' ? ' rest-before' : ' gana-before'; return []; } const i = h('i', { class: c + gap }); gap = ''; return [i]; })); }) : [m.pattern, m.even].filter(Boolean).map((p, n) => h('div', { class: 'strip', 'aria-hidden': 'true' }, m.even && h('small', {}, L.pair(n)), [...p].map((w, k) => h('i', { class: (w === '?' ? 'none' : w) + (m.yati.includes(k) ? ' rest-before' : '') }))));
export const blank = () => ({ lines: ['', '', '', ''], marks: {}, chosen: '' });

export function padPage({ h, icon, T, screen, words, fillGlosses, store, ask, hold = () => () => {} }, put, state = store.lastDraft() || blank()) {
  const L = T.pad, W = w => w === 'G' ? T.find.guru : T.find.laghu;
  let active = -1, r, release = null, say = '', wiped = null, picked = '';
  const pad = () => poem.closest('.pad');
  // Whether a part of a joined word is a word: asked of the worker once, then remembered.
  const known = new Map(), unknown = new Set();
  const isWord = k => { if (known.has(k)) return known.get(k); unknown.add(k); return false; };
  const learn = async () => {
    const list = [...unknown]; unknown.clear();
    if (!list.length) return;
    try { (await ask('known', list)).forEach((yes, n) => known.set(list[n], yes)); } catch { return; }
    if (poem.isConnected && list.some(k => known.get(k))) refresh(false);
  };
  const band = h('div', { class: 'page' }), poem = h('div', { class: 'poem' }), foot = h('div', { class: 'choices foot' }), rhyme = h('div', { class: 'rhyme' }), note = h('p', { class: 'aside', role: 'status' });
  const lost = h('p', { class: 'lost', role: 'alert', hidden: true }, L.notKept);
  const key = h('p', { class: 'key' }, h('span', {}, h('i', { class: 'pause' }), L.yati), h('span', {}, h('i', { class: 'pause in' }), L.yatiInside), h('span', {}, h('span', { class: 'ak' }, h('i', { class: 'S' })), L.sungLong), h('span', {}, h('span', { class: 'ak' }, h('i', { class: 'C' })), L.sungShort), h('span', {}, h('i', { class: 'tone' }), L.paler));
  const beat = w => h('i', { class: w });
  const read = () => { r = readShloka(state.lines, { ...state, isWord, open: active }); learn(); };

  // ---------------------------------------------------------------- the metre, on the band
  // The rhythm, shown in time: the light goes along the metre and along what is written, aksharam by aksharam.
  let halt = null;
  const quiet = () => { halt?.(); halt = null; for (const e of pad()?.querySelectorAll('.lit') || []) e.classList.remove('lit'); };
  const stop = () => { if (halt) { quiet(); drawPlay(); } };
  const playButton = h('button', { type: 'button', class: 'play', onclick: () => halt ? stop() : play() });
  const drawPlay = () => { playButton.replaceChildren(icon(halt ? 'stop' : 'play', true), halt ? L.stop : L.play); };
  // Off until the person asks for it; then remembered. Which sound it is, is chosen in Settings.
  const soundButton = h('button', { type: 'button', class: 'icon sound', onclick: () => {
    const on = !store.settings.sound, playing = !!halt;
    store.change('sound', on); drawSound();
    if (playing) { stop(); play(); } else if (on) sample(store.settings.beat);
  } });
  const drawSound = () => { const on = store.settings.sound; soundButton.replaceChildren(icon(on ? 'sound' : 'mute')); soundButton.setAttribute('aria-pressed', String(on)); soundButton.setAttribute('aria-label', L.sound); };
  const playRow = h('div', { class: 'play-row' }, playButton, soundButton); drawSound();
  const play = () => {
    finish();
    const m = r.metre, strips = [...band.querySelectorAll('.strip')].map(x => [...x.querySelectorAll('i')]), beats = [], rows = r.lines.map((l, i) => [l, i]).filter(([l]) => l.units.length);
    let lit = [];
    screen.scrollTop = 0;
    const light = (...els) => { lit.forEach(e => e.classList.remove('lit')); lit = els.filter(Boolean); lit.forEach(e => e.classList.add('lit')); };
    const beat = (w, k, n, more, yati = m?.yati) => ({ w, rest: (yati?.includes(k + 1) || k === n - 1 ? 1 : 0), on: more });
    for (const [l, i] of rows) {
      const marks = strips[i % 2] || strips[0] || [], cells = [...poem.children[i].querySelectorAll('.ak')], n = l.units.length;
      l.units.forEach((u, k) => beats.push(beat(u.sung ? 'G' : u.clipped ? 'L' : l.fit?.ok && l.fit.pattern[k] !== '?' ? l.fit.pattern[k] : u.shown, k, n, () => {
        if (!poem.isConnected) return stop();
        if (!k) inView(poem.children[i]);
        light(cells[k], l.metre === m ? marks[k] : null);
      }, l.fit?.yati)));
    }
    if (!rows.length) strips.forEach((s, i) => [...patternOf(m, i)].forEach((w, k) => beats.push(beat(w, k, s.length, () => poem.isConnected ? light(s[k]) : stop()))));
    halt = () => {}; drawPlay();                               // recite() lights the first aksharam at once
    const cancel = recite(beats, stop, store.settings.sound ? store.settings.beat : '');
    if (halt) halt = cancel;
  };
  const inView = box => { const s = screen.getBoundingClientRect(), b = box.getBoundingClientRect(); if (b.top < s.top || b.bottom > s.bottom) screen.scrollTo({ top: screen.scrollTop + b.top - s.top - s.height * .3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };

  /** Every couplet that was begun has both its lines. */
  const paired = x => x.lines.every((l, i) => !!l.units.length === !!x.lines[i ^ 1]?.units.length);
  /** Its name, or, when only half the lines fit, that it may be this one. */
  const named = x => { const w = L.english ? x.metre.en : x.metre.ml; return x.unsure ? L.perhaps(w) : w; };
  /** After the second name was tapped: the way back to the name found by itself. Not for a metre picked from the list. */
  const goBack = () => {
    if (!state.chosen || !state.back) return null;
    const x = readShloka(state.lines, { ...state, chosen: '', isWord, open: active });
    if (!x.metre || x.metre === r.metre) return null;
    return h('button', { type: 'button', class: 'near', onclick: () => { state.chosen = ''; state.back = false; refresh(); } }, x.unsure ? named(x) : L.maybe(L.english ? x.metre.en : x.metre.ml, 0));
  };
  const drawBand = () => {
    const m = r.metre, done = r.lines.filter(l => l.units.length), bad = r.lines.findIndex(l => l.fit && !l.fit.ok && !l.fit.soFar);
    band.replaceChildren(...[
      h('div', { class: 'head' }, h('h1', {}, L.title), h('div', { class: 'tools' }, state.lines.some(x => x.trim()) && h('button', { type: 'button', class: 'link fresh', onclick: () => { openDraft(blank()); edit(0); } }, L.fresh), h('button', { type: 'button', class: 'link', onclick: draftSheet }, L.drafts))),
      h('button', { type: 'button', class: 'metre', onclick: metreSheet }, h('strong', {}, m ? named(r) : r.unlisted ? L.unlisted : L.none), icon('open')),
      m ? h('p', {}, [m.len ? L.inCouplet(m.len, !!m.matras) : L.count(lengths(m)), m.yati.length && L.pause(m.yati)].filter(Boolean).join(', ')) : r.unlisted ? h('p', { class: 'unlisted' }, h('span', {}, L.notHere(r.unlisted.how)), h('br'), [L.count(lengths(r.unlisted)), [r.unlisted.ganas, r.unlisted.evenGanas].filter(Boolean).map(L.ganas).join(' / ')].join(', ')) : h('p', {}, L.noneTip),
      r.near && h('button', { type: 'button', class: 'near', onclick: () => { state.chosen = r.near.m.id; state.back = true; refresh(); } }, L.maybe(L.english ? r.near.m.en : r.near.m.ml, r.near.wrong)),
      goBack(),
      ...(m || r.unlisted ? strips(h, L, m || r.unlisted) : []),
      m && h('p', { class: 'verdict' + (bad >= 0 ? ' bad' : ''), role: 'status' }, bad >= 0 ? r.lines[bad].fit.count ? L.countAt(bad, r.lines[bad].fit.count) : L.breakAt(bad, r.lines[bad].fit.at < 0 ? r.lines[bad].units.length - 1 : r.lines[bad].fit.at) : r.couplets ? done.every(l => l.fit.ok) && paired(r) ? L.allLines : '' : done.length === 4 && done.every(l => l.fit.ok) ? L.allFit : ''),
      (m || done.length > 0) && playRow,
    ].filter(x => x && (x.textContent || x.className !== 'verdict')));
  };

  // ---------------------------------------------------------------- one line, read
  /** Is this aksharam part of a prasam, of the one picked if there is one? 2 exact, 1 close. */
  const goldAt = (i, k, ends = true) => Math.max(0, ...r.prasams.filter(p => (!picked || p.id === picked) && (ends || p.id !== 'end')).flatMap(p => p.cells.filter(c => c[0] === i && c[1] === k).map(c => c[2])));
  /** The text of an aksharam. A ർ or chillu at its end is counted with the prasam letter after it, and has its gold. ം and ഃ are counted too, but not coloured: cut from their aksharam they are drawn with a dotted circle. */
  const letters = (i, k) => {
    const t = r.lines[i].units[k].text, v = /[ർൽൾൻൺ]$/.test(t) ? goldAt(i, k + 1, false) : 0;
    return v ? [t.slice(0, -1), h('span', { class: v > 1 ? 'lead' : 'lead soft' }, t.slice(-1))] : t;
  };
  const whereOf = p => p.where === 'lines' ? L.endsIn(p.lines.flatMap((x, i) => x ? [i] : [])) : p.where ? L.endsAt[p.where] : p.n ? L.inLineTimes(p.n) : r.couplets ? p.all && paired(r) && !p.level.includes(0) ? L.everyCouplet : L.someCouplets(p.level.filter(Boolean).length / 2) : p.half ? L.halves : p.all ? r.lines.every(l => l.units.length) ? L.every : '' : L.but(p.lines.flatMap((x, i) => !x && r.lines[i].units.length > 1 ? [i] : []));
  /** The prasams by name. One is a line of text; of several each is a button that leaves only its own letters in gold. */
  const drawPrasams = () => {
    const pale = key.lastChild; pale.hidden = !r.prasams.some(p => (!picked || p.id === picked) && p.cells.some(c => c[2] === 1)); key.hidden = [...key.children].every(x => x.hidden);
    const list = r.prasams, name = p => p.perhaps ? L.perhaps(L.prasams[p.id]) : L.prasams[p.id], few = a => a.slice(0, 3).map(bare).join(', ') + (a.length > 3 ? ' …' : ''), some = p => h('b', { lang: 'ml' }, few(lettersOf(p, r.lines).main));
    const near = p => { const a = lettersOf(p, r.lines).near; return a.length ? ['(', h('b', { lang: 'ml', class: 'soft' }, few(a)), ') '] : []; };      // ന്മ (ണ്മ, ർമ്മ): the close letters, in their own gold (Libin)
    rhyme.hidden = !list.length; if (rhyme.hidden) return;
    if (list.length === 1) { const p = list[0]; rhyme.replaceChildren(h('p', {}, name(p) + ': ', some(p), ' ', near(p), h('span', {}, whereOf(p)))); return; }
    const one = list.find(p => p.id === picked);
    rhyme.replaceChildren(h('div', { class: 'prasams' }, list.map(p => h('button', { type: 'button', 'aria-pressed': String(p === one), onclick: e => { e.stopPropagation(); picked = p === one ? '' : p.id; state.lines.forEach((_, i) => drawLine(i)); drawPrasams(); rhyme.querySelectorAll('button')[list.indexOf(p)].focus({ preventScroll: true }); } }, name(p) + ' ', some(p)))), h('p', { role: 'status' }, one ? [near(one).length ? [some(one), ' ', near(one)] : [], whereOf(one)] : L.tapPrasam));
  };
  const reading = i => {
    const { units, fit, metre: m } = r.lines[i], yati = fit?.yati || [], cuts = [0, ...yati.filter(y => y < units.length), units.length], live = i === active;
    const ganas = new Set(); if (fit?.ganas) fit.ganas.reduce((t, g) => { ganas.add(t + g); return t + g; }, 0);
    const cell = k => {
      const u = units[k], bad = fit && k === fit.at, gold = goldAt(i, k), says = u.sung ? L.sing : u.clipped ? L.clip : W(u.shown);
      const kids = [h('b', { lang: 'ml' }, letters(i, k)), beat(u.sung ? 'S' : u.clipped ? 'C' : u.shown)], cls = 'ak' + (ganas.has(k) && !cuts.includes(k) ? ' gana' : '') + (u.first && k ? ' gap' : '') + (bad ? ' bad' : '') + (gold ? gold > 1 ? ' gold' : ' gold soft' : '') + (u.own ? ' own' : '');
      return live || bad ? h('button', { type: 'button', class: cls, 'aria-label': `${u.text}: ${says}`, onclick: e => { e.stopPropagation(); placeSheet(i, k); } }, kids) : h('span', { class: cls }, kids);
    };
    const rows = cuts.slice(1).map((to, n) => h('div', { class: 'seg' }, units.slice(cuts[n], to).map((_, x) => cell(cuts[n] + x)), yati.includes(to) && h('span', { class: 'pause' + (fit?.inWord.includes(to) ? ' in' : ''), 'aria-hidden': 'true' })));
    if (live && fit?.soFar) rows.push(h('div', { class: 'to-come', 'aria-hidden': 'true' }, [...possible(r.lines[i], m, i, units.length, fit.pattern.length).pattern].map((w, x) => h('i', { class: (w === '?' ? 'none' : w) + (x && yati.includes(units.length + x) ? ' rest-before' : '') }))));
    return rows;
  };
  /** How many aksharams are missing or too many, and where one would put it right. */
  const countSaid = i => {
    const { units, fit: { count, gap, drop } } = r.lines[i];
    return [count > 0 ? L.tooFew(count) : L.tooMany(-count), gap && L.putIn(gap.from, gap.to, W(gap.w)), drop && L.takeOut(drop.from, drop.to, W(drop.w), units[drop.from].text)].filter(Boolean).join(' ');
  };
  const remarks = i => {
    const { units, fit, metre: m } = r.lines[i], out = [];
    if (!fit) return out;
    if (fit.count) out.push(h('div', { class: 'fault' }, h('p', {}, countSaid(i))));
    else if (fit.at >= 0 && fit.want) out.push(h('div', { class: 'fault' }, h('p', {}, m.loose ? L.anushtup(fit.at, i) : L.wrong(fit.at, units[fit.at].text, W(units[fit.at].shown), W(fit.want))), h('button', { type: 'button', class: 'button', onclick: e => { e.stopPropagation(); placeSheet(i, fit.at); } }, L.words)));
    else if (fit.fault) out.push(h('div', { class: 'fault' }, h('p', {}, fit.fault === 'gana' ? L.notGana : L.extraMatras(fit.extra))));
    else if (fit.missing < 0) out.push(h('div', { class: 'fault' }, h('p', {}, L.extra(-fit.missing))));
    if (fit.soFar) out.push(h('div', { class: 'fault calm' }, h('p', {}, fit.moreMatras ? L.lessMatras(fit.moreMatras) : L.less(fit.missing)), h('button', { type: 'button', class: 'button', onclick: e => { e.stopPropagation(); nextSheet(i); } }, L.next)));
    if (fit.ok && fit.remark) out.push(h('p', { class: 'aside' }, L[fit.remark]));
    return out;
  };
  const drawLine = i => {
    const box = poem.children[i], view = box.querySelector('.view');
    view.replaceChildren(...reading(i), ...remarks(i));
    box.classList.toggle('empty-line', !r.lines[i].units.length); box.classList.toggle('upper', !!r.couplets && i % 2 === 0);
    const own = box.querySelector('.own-metre'), other = i % 2 === 0 && r.couplets && r.lines[i].units.length && r.lines[i].metre !== r.metre ? r.lines[i].metre : null;
    own.hidden = !other; own.textContent = other ? L.english ? other.en : other.ml : '';
  };
  const boxes = () => poem.replaceChildren(...state.lines.map((t, i) => {
    const live = i === active, field = live && h('textarea', { class: 'write', rows: 1, lang: 'ml', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': L.line(i) });
    // × empties this line only, and it can be taken back for some seconds. The keyboard stays open.
    const wipe = live && h('button', { type: 'button', class: 'icon wipe', hidden: !t, 'aria-label': L.clearLine, onpointerdown: e => e.preventDefault(), onclick: e => {
      e.stopPropagation();
      const own = Object.entries(state.marks).filter(([k]) => k.startsWith(i + ':'));
      wiped = { i, text: state.lines[i], own }; own.forEach(([k]) => { delete state.marks[k]; }); state.lines[i] = ''; edit(i);
      const mine = wiped; setTimeout(() => { if (wiped === mine) { wiped = null; poem.querySelector('.wiped')?.remove(); } }, 8000);
    } }, icon('cross'));
    const back = wiped?.i === i && !t && h('p', { class: 'wiped', role: 'status' }, L.lineCleared, ' ', h('button', { type: 'button', class: 'link', onpointerdown: e => e.preventDefault(), onclick: e => {
      e.stopPropagation(); state.lines[i] = wiped.text; Object.assign(state.marks, Object.fromEntries(wiped.own)); wiped = null; active === i ? edit(i) : refresh();
    } }, L.undo));
    if (field) {
      field.value = t;
      const tall = () => { field.style.height = 'auto'; field.style.height = field.scrollHeight + 4 + 'px'; };
      field.addEventListener('input', () => {
        const v = field.value, ls = v.split('\n').filter(x => x.trim());
        if (v.includes('\n')) {
          if (ls.length > 1 && v.replace(/\n/g, '') !== state.lines[i]) return take(ls, i);     // a paste that came as typing
          state.lines[i] = v.replace(/\n/g, ''); return edit(i + 1);                            // Enter goes to the next line
        }
        state.lines[i] = v; wiped = null; box.querySelector('.wiped')?.remove(); wipe.hidden = !v; tall(); refresh(false); reveal();
      });
      field.addEventListener('paste', e => {
        const ls = (e.clipboardData?.getData('text') || '').split(/\r?\n/).filter(x => x.trim());
        if (ls.length > 1) { e.preventDefault(); take(ls, i); }
        else if (ls.length && !state.lines.some(x => x.trim())) { const a = arrange(ls[0], { isWord }); if (a.split) { e.preventDefault(); place(a); } }
      });
      field.addEventListener('keydown', e => { if (e.key === 'Escape') finish(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); edit(i + 1); } });
      requestAnimationFrame(tall);
    }
    const box = h('section', { class: 'pada' + (live ? ' live' : ''), 'aria-label': L.line(i), onclick: live ? undefined : () => edit(i) }, live && h('div', { class: 'live-head' }, h('span', {}, L.line(i)), h('button', { type: 'button', class: 'finish', onclick: e => { e.stopPropagation(); finish(); } }, icon('tick'), L.done)), field && h('div', { class: 'writing-in' }, field, wipe), back, !t && !live && h('button', { type: 'button', class: 'start' }, L.line(i)), h('small', { class: 'own-metre', hidden: true }), h('div', { class: 'view' }));
    return box;
  }));
  /** At least four lines, and always an even number. */
  const pairs = ls => { const x = [...ls]; while (x.length < 4 || x.length % 2) x.push(''); return x; };
  /** A pasted shloka, already in its lines. What is on the pad stays as a draft, and the metre is recognised afresh. */
  const place = a => {
    finish(); wiped = null; state = blank(); state.lines = pairs(a.lines);
    say = [a.split && L.divided(a.lines.length), a.more && (readShloka(a.lines, { isWord }).couplets && a.lines.length > 4 ? L.noHeading : L.firstOnly)].filter(Boolean).join(' '); refresh(); screen.scrollTo(0, 0);
  };
  const pasteSheet = () => {
    let again = false;
    const box = h('textarea', { class: 'whole', rows: 4, lang: 'ml', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': L.paste }), told = h('p', { class: 'told', role: 'alert', hidden: true });
    const which = h('div', { class: 'choices which', hidden: true }, ['shloka', 'couplets'].map(as => h('button', { type: 'button', class: 'button', onclick: () => go(as) }, L.kinds[as])));
    const done = h('button', { type: 'button', class: 'button go', onclick: () => go() }, L.done);
    box.addEventListener('input', () => { which.hidden = true; done.hidden = false; });
    const go = (as = '') => {
      const a = arrange(box.value, { isWord, again, as }); which.hidden = !a.which; done.hidden = a.which || false;
      if (a.which) { told.textContent = L.which; told.hidden = false; return which.scrollIntoView({ block: 'nearest' }); }
      if (!a.ask) { d.close(); return place(a); }
      again = !a.empty; told.textContent = a.empty ? L.nothing : L.divide; told.hidden = false; box.focus();
    };
    finish();
    const d = sheet(L.paste, h('p', { class: 'quiet' }, L.pasteTip), box, told, which, done);
    d.classList.add('high'); aboveKeyboard(d); box.focus({ preventScroll: true });
  };
  /** Several lines pasted at once. They fill the lines from here on; if those hold anything, a new draft is made and this one stays as it is. */
  const take = (ls, i) => {
    if (!state.lines.some(x => x.trim())) { const a = arrange(ls.join('\n'), { isWord }); if (a.split || a.lines?.length > 4) return place(a); }
    const room = r.couplets ? Infinity : state.lines.length - i;
    wiped = null; if (state.lines.slice(i).some(x => x.trim())) { state = blank(); i = 0; }
    const free = Math.max(room, 4 - i); say = ls.length > free ? L.fourOnly : '';
    ls.slice(0, free).forEach((x, n) => { state.lines[i + n] = x.trim(); }); state.lines = pairs(state.lines);
    finish(); refresh();
  };
  /**
   * Keeps the line being written in sight. The keyboard may cover the lower half of the screen without the page being told,
   * as inside a frame, so the line goes to the top, and only the upper part counts as visible until the screen has shrunk.
   */
  let tallest = 0;
  const reveal = force => {
    const box = poem.querySelector('.live'), field = box?.querySelector('.write');
    if (!field) return;
    const s = screen.getBoundingClientRect(), b = box.getBoundingClientRect(), f = field.getBoundingClientRect(), now = window.visualViewport?.height || innerHeight;
    tallest = Math.max(tallest, now);
    const room = now < tallest - 120 ? Math.min(s.height, now - s.top) : s.height * .45;
    if (force || b.top < s.top - 1 || f.bottom > s.top + room) screen.scrollTop += b.top - s.top - 8;
  };
  /** One size of letters for the whole shloka: the largest at which every row fits. */
  const fit = () => {
    const rows = [...poem.querySelectorAll('.seg')], room = poem.clientWidth;
    if (!room) return;
    poem.classList.remove('wrap');
    for (let z = (r.metre?.yati.length || 0) > 1 ? 21 : 23; z >= 13; z--) { poem.style.setProperty('--ak', z + 'px'); if (rows.every(x => x.scrollWidth <= room)) return; }
    poem.style.setProperty('--ak', '20px'); poem.classList.add('wrap');       // longer than any metre: it goes on in a second row
  };
  const refresh = (all = true) => {
    quiet(); drawPlay();
    read(); store.keepDraft(state); lost.hidden = !store.refused; drawBand(); if (all) boxes();
    if (!r.prasams.some(p => p.id === picked)) picked = '';
    state.lines.forEach((_, i) => drawLine(i));
    note.hidden = !say; note.textContent = say; const bare = !state.lines.some(x => x.trim()); whole.hidden = !bare; again.hidden = bare; more.hidden = !r.couplets;
    { const [a, b, c, e] = key.children, some = f => r.lines.some(l => l.fit && f(l)); a.hidden = !r.metre?.yati.length && !some(l => l.fit.yati.length); b.hidden = !some(l => l.fit.inWord.length); c.hidden = !some(l => l.units.some(u => u.sung)); e.hidden = !some(l => l.units.some(u => u.clipped)); }
    drawPrasams();
    fit();
  };
  /** Closes the line being written. Also: a tap outside it, Esc, or Enter in the last line. */
  const finish = () => { if (active < 0) return; active = -1; release?.(); release = null; while (state.lines.length > 4 && !state.lines.slice(-2).some(x => x.trim())) state.lines.splice(-2); pad()?.classList.remove('writing'); refresh(); };
  const edit = i => {
    if (i >= state.lines.length) return finish();
    release ||= hold(finish);
    active = i; say = ''; pad().classList.add('writing'); refresh();
    const f = poem.querySelector('.write');
    f.focus({ preventScroll: true }); f.setSelectionRange(f.value.length, f.value.length);
    requestAnimationFrame(() => reveal(true));
    for (const ms of [250, 500]) setTimeout(() => { if (f.isConnected) reveal(true); }, ms);     // after the keyboard has come up
  };

  // ---------------------------------------------------------------- sheets
  const sheet = (title, ...kids) => {
    const d = h('dialog', { class: 'sheet', 'aria-label': title, onclick: e => { if (e.target === d) leave(d); }, onclose: () => { d.remove(); free(); } },
      h('div', { class: 'in' }, h('span', { class: 'grip', 'aria-hidden': 'true' }), h('div', { class: 'head' }, h('h2', {}, title), h('button', { type: 'button', class: 'icon', 'aria-label': L.close, onclick: () => leave(d) }, icon('cross'))), ...kids));
    document.body.append(pullable(d)); d.showModal(); const free = hold(() => leave(d)); return d;
  };
  const metreSheet = () => {
    const count = {};
    for (const x of store.drafts().slice(0, 60)) { const y = readShloka(x.lines, { ...x, isWord }), m = !y.unsure && y.metre; if (m) count[m.id] = (count[m.id] || 0) + 1; }
    const used = METRES.filter(m => count[m.id]).sort((a, b) => count[b.id] - count[a.id]).slice(0, 4);
    const d = sheet(L.pick, metreList({ h, L, strips, used, chosen: state.chosen, choose: id => { state.chosen = id; state.back = false; d.close(); refresh(); } }));
  };
  /** Metre, and what is still to do: unfinished, or the line that breaks. */
  const about = x => {
    const y = readShloka(x.lines, { ...x, isWord }), bad = y.lines.findIndex(l => l.fit && !l.fit.ok && !l.fit.soFar), open = y.lines.some(l => l.fit?.soFar) || (y.couplets ? !paired(y) : y.lines.some(l => !l.units.length));
    return [y.metre ? named(y) : y.unlisted && L.unlisted, bad >= 0 ? L.faultIn(bad) : open ? L.unfinished : ''].filter(Boolean).join(', ');
  };
  const openDraft = x => { finish(); wiped = null; state = { ...blank(), ...structuredClone(x) }; refresh(); screen.scrollTo(0, 0); };
  const draftSheet = () => {
    const list = store.drafts(), row = x => {
      const li = h('li'), say = () => li.replaceChildren(h('button', { type: 'button', class: 'draft', onclick: () => { d.close(); openDraft(x); } }, h('b', { lang: 'ml' }, x.lines.find(t => t.trim())), h('small', {}, about(x))),
        h('button', { type: 'button', class: 'icon', 'aria-label': `${L.remove}: ${x.lines[0]}`, onclick: gone }, icon('bin')));
      const gone = () => {
        const now = state.id === x.id;
        if (now) openDraft(blank());
        store.removeDraft(x.id);
        li.replaceChildren(h('span', { class: 'gone' }, T.cleared), h('button', { type: 'button', class: 'link', onclick: () => { store.putDraft(x); if (now) openDraft(x); say(); } }, L.undo));
        li.lastChild.focus();
      };
      say(); return li;
    };
    const all = h('button', { type: 'button', class: 'button', onclick: async () => {
      const text = store.drafts().map(x => x.lines.filter(t => t.trim()).join('\n')).join('\n\n');
      try { await navigator.clipboard.writeText(text); all.textContent = T.copied; setTimeout(() => { all.textContent = L.copyAll; }, 1600); }
      catch { const box = h('textarea', { 'aria-label': L.copyAll, lang: 'ml' }); box.value = text; all.replaceWith(box); box.select(); }      // copying was blocked: it can be taken from here
    } }, L.copyAll);
    const d = sheet(L.drafts, list.length ? h('ul', { class: 'saved' }, list.map(row)) : '', h('p', { class: 'hint' }, L.draftTip), list.length > 1 && h('div', { class: 'choices' }, all));
  };

  /** The words for a place in a line: from and to are aksharams, "to" not included. */
  const slotAt = (i, from, to, keep = null) => {
    const l = r.lines[i], u = l.units, p = l.fit?.pattern || patternOf(l.metre, i), base = r.prasam?.bases[i], before = u[from - 1];
    const need = l.metre.matras && !l.metre.ganaMatras && l.metre.matras[i % 2], most = need ? need - u.reduce((t, x, k) => t + (k >= from && k < to ? 0 : x.shown === 'G' ? 2 : 1), 0) : 0;
    return { ...possible(l, l.metre, i, from, to), most, after: u[to]?.base || '', end: to === p.length, light: !!before && before.shown === 'L' && before.why === 'short', inside: !!before && before.word === u[from]?.word,
      keep, prasam: base && from < 2 && to > 1 && !(keep?.[1 - from] && r.prasam.level[i] < 2) ? { base, at: 1 - from } : null };      // a kept letter that is not the prasam may stay
  };
  let meaning = '', near = null;                              // near: the close letters chosen, { of: the letter asked for, ids }
  /** again: what to offer after the list, and where nothing fits: { free: letters to let go, one by one, part: to look for a part of the word only } */
  const wordList = (slot, use, again = {}) => {
    const out = h('div', { class: 'found' }), sign = h('div', { class: 'strip big', 'aria-hidden': 'true' }, [...slot.pattern].map(w => h('i', { class: w === '?' ? 'none' : w })));
    let turn = 0, limit = 40, wait, letters = null;
    const letter = slot.prasam || slot.letter, of = letter?.base, wanted = () => near && near.of === of ? near.ids : null;
    const row = alike({ h, L: T.find, box: out, letters: () => letters, chosen: () => wanted(), choose: ids => { near = ids && { of, ids }; limit = 40; return draw(); },
      open: (title, ...kids) => { const d = sheet(title, ...kids, h('button', { type: 'button', class: 'button go', onclick: () => leave(d) }, T.find.done)); told = n => { const b = d.querySelector('.go'); if (b) b.textContent = T.find.show(n.toLocaleString('en-IN'), n); }; told(total); d.addEventListener('close', () => { told = null; }); return d; } });
    let told = null, total = 0;
    const draw = async () => {
      const mine = ++turn, slow = setTimeout(() => { if (mine === turn) out.replaceChildren(h('p', { class: 'quiet', role: 'status' }, T.find.finding)); }, 150);
      let x = null;
      try { x = await words({ ...slot, letter, near: wanted(), synonym: meaning, limit }); } catch { /* said below */ }
      clearTimeout(slow);
      if (mine !== turn) return;
      if (!x) return out.replaceChildren(h('p', { class: 'hint' }, T.openFailed));
      letters = x.letters; total = x.total; told?.(total);
      const part = again.part && h('button', { type: 'button', class: 'link', onclick: again.part }, L.partOnly);
      if (!x.total) {
        out.replaceChildren(row(), h('p', { class: 'hint', role: 'status' }, x.unknown ? T.find.unknown(meaning) : L.noWords), part || '');
        if (x.unknown || !again.free?.length) return;
        // one letter more that could change, the one with most words first
        const more = (await Promise.all(again.free.map(async f => ({ ...f, n: (await words({ ...slot, letter, near: wanted(), ...f.slot, synonym: meaning, limit: 1 }).catch(() => null))?.total || 0 })))).filter(f => f.n).sort((p, q) => !q.text - !p.text || q.n - p.n);
        if (mine === turn && more.length) out.querySelector('.hint').after(h('div', { class: 'free' }, more.slice(0, 3).map(f => h('button', { type: 'button', onclick: f.go }, (f.text ? L.free.bind(null, f.text) : L.vowelFree)(f.n.toLocaleString('en-IN'))))));
        return;
      }
      const rows = [];
      out.replaceChildren(row(), h('p', { class: 'quiet', role: 'status' }, T.find.words(x.total.toLocaleString('en-IN'), x.total)), h('ul', {}, x.words.map(w => { const g = h('span', { lang: 'ml' }); rows.push([w, g]); return h('li', {}, h('button', { type: 'button', class: 'word', onclick: () => use(w) }, h('b', { lang: 'ml' }, w), g)); })),
        x.total > x.words.length && h('button', { type: 'button', class: 'link', onclick: () => { limit += 100; draw(); } }, T.find.next((x.total - x.words.length).toLocaleString('en-IN'))) || '', part || '');
      fillGlosses(rows);
    };
    const field = h('label', { class: 'field' }, h('span', {}, L.meaning), h('input', { type: 'text', lang: 'ml', autocomplete: 'off', spellcheck: 'false', value: meaning, placeholder: 'സൂര്യൻ, sun', oninput: e => { meaning = e.target.value.trim(); limit = 40; clearTimeout(wait); wait = setTimeout(draw, 200); } }));
    draw();
    return [h('div', { class: 'need' }, /[LG]/.test(slot.pattern) && sign, slot.prasam && h('span', { class: 'chip' }, L.keepPrasam(bare(written(slot.prasam.base))))), field, out];
  };
  const placeSheet = (i, k) => {
    const units = r.lines[i].units, u = units[k], id = `${i}:${k}`, from = units.findIndex(x => x.word === u.word), to = units.findLastIndex(x => x.word === u.word) + 1, auto = readShloka(state.lines, { chosen: state.chosen, isWord }).lines[i].units[k];
    const set = w => { if (w) state.marks[id] = { w, text: u.text }; else delete state.marks[id]; d.close(); refresh(); };
    const now = state.marks[id]?.w || '';
    // Which aksharams change; the others stay, and are the ones marked (Libin, 1 Jan 2027). A short word is looked for whole. In a long one, often several words joined, only the part from the first to the last that changes
    const size = to - from, long = size > 5, change = new Set(Array.from({ length: size }, (_, n) => from + n).filter(n => !long || n >= k - 1 && n < k + 3));
    let a = from, b = to, part = long, loose = false;
    const whole = units.slice(from, to).map(x => x.text).join('');
    const use = w => {
      const text = units.slice(from, a).map(x => x.text).join('') + w + units.slice(b, to).map(x => x.text).join('');
      let n = -1; state.lines[i] = mendSigns(clean(state.lines[i])).replace(/[\u0d00-\u0d7f]+/g, x => ++n === u.word ? text : x);
      for (const m of Object.keys(state.marks)) if (m.startsWith(i + ':')) delete state.marks[m];
      d.close(); refresh();
    };
    const row = h('div', { class: 'stretch' }), box = h('div'), vowel = h('button', { type: 'button', class: 'any-vowel', hidden: true, onclick: () => { loose = !loose; show(); } }, L.anyVowel);
    // Where the prasam letter is not in the word, a single letter that is kept may be a close one too. With several kept there would be too many buttons
    const letterAt = (kept, a) => { const n = kept.length === 1 && kept[0][0], u = n !== false && units[a + n]; return u && /^[ക-ഹ]/.test(u.base) && u.text === u.base + u.sign + u.tail ? { letter: { at: n, base: (n ? units[a + n - 1].tail.slice(-1) : '') + u.base } } : {}; };
    const show = () => {
      const on = [...change].sort((x, y) => x - y), one = on.at(-1) - on[0] + 1 === on.length;
      row.replaceChildren(...units.slice(from, to).map((x, n) => h('button', { type: 'button', lang: 'ml', 'aria-pressed': String(!change.has(from + n)), onclick: () => {
        if (!change.delete(from + n)) change.add(from + n);
        part = long; show(); row.children[n].focus({ preventScroll: true });
      } }, x.text === x.base + x.sign + x.tail && loose && !change.has(from + n) && /^[ക-ഹ]/.test(x.base) ? x.base + '◌' : x.text)));
      vowel.hidden = true; vowel.setAttribute('aria-pressed', String(loose));
      if (!on.length) return box.replaceChildren(h('p', { class: 'hint', role: 'status' }, L.changeOne));
      [a, b] = part ? [on[0], on.at(-1) + 1] : [from, to];
      const kept = units.slice(a, b).map((x, n) => [n, x.text]).filter(([n]) => !change.has(a + n)), slot = { ...letterAt(kept, a),  ...slotAt(i, a, b, kept.length ? Object.fromEntries(kept) : null), loose, not: units.slice(a, b).map(x => x.text).join('') };
      const vowels = kept.some(([n]) => /^[ക-ഹ]/.test(units[a + n].base)); vowel.hidden = !vowels;
      box.replaceChildren(...wordList(slot, use, {
        free: [...vowels && !loose ? [{ slot: { loose: true }, go: () => { loose = true; show(); } }] : [], ...kept.map(([n, text]) => ({ text, slot: { letter: null, near: null, ...slotAt(i, a, b, Object.fromEntries(kept.filter(x => x[0] !== n))) }, go: () => { change.add(a + n); show(); } }))],
        part: !part && one && on.length > 1 && on.length < size && (() => { part = true; show(); }),
      }));
    };
    // Where an aksharam is missing or too many, the places after it are not known for certain: words are offered only before it
    const f = r.lines[i].fit, off = f?.count ? (f.gap || f.drop)?.from ?? 0 : Infinity, fits = r.metre && to <= Math.min(f.pattern.length, off);
    const d = sheet(whole,
      h('details', { class: 'weigh', open: !fits }, h('summary', {}, L.counted(u.text, W(u.shown))), h('fieldset', {}, h('p', { class: 'quiet' }, L.why[auto.why] + (u.sung ? ' ' + L.sing + '.' : u.clipped ? ' ' + L.clip + '.' : '')), h('div', { class: 'choices' }, [['', L.byRule(W(auto.shown))], ['L', '∪ ' + W('L')], ['G', '– ' + W('G')]].map(([w, t]) => h('label', {}, h('input', { type: 'radio', name: 'w', checked: now === w, onchange: () => set(w) }), h('span', {}, t)))))),
      off < to && h('p', { class: 'hint' }, countSaid(i)),
      fits && [h('h3', {}, L.words), size > 1 && h('p', { class: 'quiet' }, L.stretch), size > 1 && row, vowel, box]);
    if (fits) show();
  };
  const nextSheet = i => {
    const { fit } = r.lines[i], n = r.lines[i].units.length, left = fit.pattern.length - n, stop = fit.yati.find(y => y > n), most = Math.min(6, left, stop ? stop - n : 9), box = h('div'), row = h('div', { class: 'lengths' });
    const use = w => { state.lines[i] = (clean(state.lines[i]) + ' ' + w).trim(); d.close(); refresh(); };
    const show = c => { row.replaceChildren(...Array.from({ length: most }, (_, x) => x + 1).filter(x => x > 1 || most === 1).map(x => h('button', { type: 'button', 'aria-pressed': x === c, onclick: () => show(x) }, String(x)))); box.replaceChildren(...wordList(slotAt(i, n, n + c), use)); };
    const d = sheet(L.next, h('p', { class: 'quiet' }, L.howMany), row, box);
    show(Math.min(3, most));
  };

  // ---------------------------------------------------------------- page
  const whole = h('button', { type: 'button', class: 'button whole-paste', onclick: () => pasteSheet() }, L.paste), again = h('button', { type: 'button', class: 'button', onclick: () => pasteSheet() }, L.paste);
  const more = h('button', { type: 'button', class: 'button more-couplet', hidden: true, onclick: () => { let at = state.lines.findIndex((x, i) => i % 2 === 0 && !state.lines.slice(i).some(y => y.trim())); if (at < 0) { at = state.lines.length; state.lines.push('', ''); } edit(at); } }, L.moreCouplet);
  foot.append(h('button', { type: 'button', class: 'button', onclick: async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(state.lines.join('\n').trim()); b.textContent = T.copied; setTimeout(() => { b.textContent = L.copy; }, 1600); } catch { /* the lines can still be selected */ } } }, L.copy), again);
  put(h('div', { class: 'pad', onclick: e => { if (e.target.isConnected && !e.target.closest('.pada, button')) finish(); } }, h('div', { class: 'band' }, band), h('div', { class: 'page' }, lost, whole, note, rhyme, poem, more, key, foot, h('p', { class: 'hint' }, L.hint))));
  refresh(); document.fonts?.ready.then(fit);
  new ResizeObserver(() => { fit(); }).observe(poem);
  const moved = () => poem.isConnected ? reveal() : window.visualViewport?.removeEventListener('resize', moved);
  window.visualViewport?.addEventListener('resize', moved);
  new ResizeObserver((_, o) => poem.isConnected ? reveal() : o.disconnect()).observe(screen);
}

// The screens. Data comes from the worker through ask(); everything shown is set as text, never as HTML.
import { connect } from './client.js';
import { STRINGS } from './strings.js';
import { DAILY } from './daily.js';
import { drawLeaf, rollAgain } from './leaf.js';
import { drawScene, seasonOf, dew } from './scene.js';
import * as store from './store.js';
import { findPage } from './find.js';
import { padPage } from './pad.js';
import { sample } from './sound.js';
import { device, onDevice, takeAll, openNewer, installApp, way, mayOffer, start } from './device.js';
import { pullable, leave } from './sheet.js';

const $ = id => document.getElementById(id), screen = $('screen'), q = $('q'), root = document.documentElement;
const settings = store.settings;
let T = STRINGS.ml;

// ---------------------------------------------------------------- small helpers
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k.startsWith('aria-') && typeof v === 'boolean') { e.setAttribute(k, v); continue; }
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false && x !== ''));
  return e;
}
const ICONS = {
  pen: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z"/><path d="M13.5 7l3.5 3.5"/>', bin: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7"/>',
  tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', play: '<path d="M8 5.5v13l10.5-6.5z"/>', stop: '<path d="M7 7h10v10H7z"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/>', mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  back: '<path d="M14 5l-7 7 7 7"/>', mark: '<path d="M6 4h12v16l-6-4.5L6 20z"/>', open: '<path d="M6 9l6 6 6-6"/>', cross: '<path d="M6 6l12 12M18 6 6 18"/>',
  find: '<path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v4H4z"/><circle cx="16.5" cy="16.5" r="2.6"/><path d="M18.6 18.6 21 21"/>',
  camera: '<path d="M4 8h4l1.5-2.5h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.2"/>', person: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>',
  mail: '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6.5 8-6.5"/>', code: '<path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5"/>', copyleft: '<circle cx="12" cy="12" r="9"/><path d="M9 9.2a4 4 0 110 5.6"/>',
  home: '<path d="M4 11 12 4l8 7v9H4z"/>', settings: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
};
function icon(name, fill) {
  const t = document.createElement('template');
  t.innerHTML = `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
  return t.content.firstChild;
}
const latin = w => !/[\u0d00-\u0d7f]/.test(w);
const link = (w, ...kids) => h('a', { href: hrefOf(routeOf(w)), lang: latin(w) ? 'en' : 'ml' }, kids.length ? kids : w);
const parts = list => list.map(([t, to]) => to ? link(to, t) : t);
const season = () => settings.scene === 'auto' ? seasonOf() : settings.scene;

// ---------------------------------------------------------------- the dictionaries
let state = 'opening', done = 0, ask;
function open() {
  state = 'opening'; done = 0;
  ask = connect({
    progress: p => { done = p; document.querySelectorAll('.bar').forEach(b => b.style.setProperty('--done', p)); },
    early: () => { state = 'early'; if (route.name === 'search') show(); },                // search works; the rest is on its way
    ready: () => { results = null; glosses.forEach((g, w) => { if (!g) glosses.delete(w); }); state = 'ready'; document.querySelectorAll('.opening').forEach(e => e.remove()); if (route.name === 'search') search(); if (route.name === 'find') show(screen.scrollTop); start(); offerSoon(); },
    failed: () => { state = 'failed'; if (route.name === 'search' || route.name === 'home') show(); },
  });
}
function opening() {
  if (state === 'ready') return null;
  if (state === 'failed') return h('div', { class: 'empty' }, h('p', {}, T.openFailed), h('button', { class: 'button', onclick: () => { open(); show(); } }, T.again));
  const bar = h('div', { class: 'bar' }, h('b'));
  bar.style.setProperty('--done', done);
  return h('div', { class: 'opening', role: 'status' }, T.opening, bar);
}
const pages = new Map(), glosses = new Map();
function page(kind, w) {
  const id = kind + ':' + w;
  if (!pages.has(id)) {
    pages.set(id, ask(kind, w).catch(e => { pages.delete(id); throw e; }));
    if (pages.size > 40) pages.delete(pages.keys().next().value);
  }
  return pages.get(id);
}
async function gloss(w) {
  if (!glosses.has(w)) glosses.set(w, await ask(latin(w) ? 'englishGloss' : 'gloss', w));
  return glosses.get(w);
}
/** Fills the short meanings under a list, from the top, a few at a time, while the list is still on screen. */
function fillGlosses(rows) {
  const left = [...rows], run = async () => {
    for (let r; (r = left.shift());) {
      if (!r[1].isConnected) return;
      try { r[1].textContent = await gloss(r[0]); } catch { return; }
    }
  };
  for (let i = 0; i < 5; i++) run();
}

// ---------------------------------------------------------------- moving between screens
const routeOf = w => ({ name: latin(w) ? 'en' : 'w', word: w });
// Plain addresses on the website (/find, /w/അക്ഷരം). The claude.ai preview runs in a frame that only allows #/find; tools/preview.py takes data-paths away there.
const PATHS = 'paths' in root.dataset, START = PATHS ? '/' : '#/';
const hrefOf = r => r.name === 'lost' ? r.path : START + (r.name === 'home' ? '' : r.name) + (r.word !== undefined ? '/' + encodeURIComponent(r.word) : '');
/** An address that leads nowhere is a page of its own on the website; in the preview it opens Home. */
function readRoute(address = PATHS && !location.hash.startsWith('#/') ? location.pathname : location.hash) {
  const m = /^#?\/(w|en|search|find|write|saved|settings|about)(?:\/(.*))?$/.exec(address);
  if (!m) return PATHS && address.startsWith('/') && !/^\/(index\.html)?$/.test(address) ? { name: 'lost', path: address } : { name: 'home' };
  let word = '';
  try { word = decodeURIComponent(m[2] || ''); } catch { /* a broken link opens as empty */ }
  return m[1] === 'w' || m[1] === 'en' ? word ? { name: m[1], word } : { name: 'home' } : m[1] === 'search' ? { name: 'search', word } : { name: m[1] };
}
let route = { name: 'home' }, at = 0;
const scrolls = [];
// The phone's Back button first closes what lies open over the page: a sheet, or the line being written. hold(close) returns a release().
let holds = [], turning = false, later = [];
const when = f => { turning ? later.push(f) : f(); };
function settle() { turning = false; while (later.length && !turning) later.shift()(); }
let step = 0;
function stepBack(n) { turning = true; history.go(-n); const mine = ++step; setTimeout(() => { if (turning && mine === step) settle(); }, 600); }
function hold(close) {
  const x = { close };
  when(() => { if (x.off) return; try { history.pushState({ at, held: true }, ''); holds.push(x); } catch { /* no history here */ } });
  return () => { x.off = true; when(() => { const i = holds.indexOf(x); if (i >= 0) { holds.splice(i, 1); stepBack(1); } }); };
}
function go(r, replace = false) {
  if (turning) return when(() => go(r, replace));
  if (holds.length) { const all = holds; holds = []; all.forEach(x => { x.off = true; x.close(); }); stepBack(all.length); return when(() => go(r, replace)); }
  scrolls[at] = screen.scrollTop;
  if (!replace) at++;
  scrolls.length = at; scrolls[at] = 0;
  try { history[replace ? 'replaceState' : 'pushState']({ at }, '', hrefOf(r)); } catch { /* no history here: Back goes Home */ }
  route = r; show();
}
addEventListener('popstate', e => {
  if (turning) return settle();
  if (holds.length) return holds.pop().close();
  document.querySelectorAll('dialog').forEach(d => d.close());
  scrolls[at] = screen.scrollTop; at = e.state?.at ?? 0; route = readRoute(); tidy(); show(scrolls[at] || 0); });
/** Old #/ links and unknown addresses get their proper address. */
function tidy() { try { history.replaceState({ at }, '', hrefOf(route)); } catch { /* fine without */ } }
function back() { if (at > 0) history.back(); else go({ name: 'home' }, true); }
document.addEventListener('click', e => {
  const a = e.target.closest?.(`a[href^="${START}"]`);
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  go(readRoute(a.getAttribute('href')));
});

addEventListener('hashchange', () => document.querySelectorAll('dialog').forEach(d => d.close()));
let shown = 0;
function show(top = 0) {
  const mine = ++shown, name = route.name;
  document.title = name === 'lost' ? `404 · ${T.name}` : route.word && name !== 'search' ? `${route.word} · ${T.name}` : `${T.name}: ${settings.language === 'ml' ? 'മലയാളം നിഘണ്ടു' : 'Malayalam Dictionary'}`;
  screen.setAttribute('aria-label', document.title);
  forSearchEngines(name);
  $('find').hidden = !['home', 'search', 'w', 'en', 'lost'].includes(name);
  $('tabs').hidden = ['search', 'w', 'en'].includes(name);
  tabs();
  if (name !== 'search') { q.value = ''; if (document.activeElement === q) q.blur(); } else if (q.value.trim() !== route.word) q.value = route.word;
  $('wipe').hidden = !q.value; $('back').hidden = name !== 'search'; $('lens').toggleAttribute('hidden', name === 'search');
  const put = (...e) => { if (mine !== shown) return; screen.replaceChildren(...e.filter(Boolean)); screen.scrollTop = top; if (document.activeElement === document.body) screen.focus({ preventScroll: true }); };   // what had the focus is gone: the new screen takes it
  ({ home, search: searching, w: wordPage, en: englishPage, find: finding, write: writing, saved: savedPage, settings: settingsPage, about: aboutPage, lost: lostPage })[name](put, top);
}
/** Each word is its own page for a search engine; personal screens and wrong addresses are none. */
function forSearchEngines(name) {
  if (!PATHS) return;
  const put = (tag, key, value, field, text) => { let e = document.head.querySelector(`${tag}[${key}=${value}]`); if (text === null) return e?.remove(); if (!e) document.head.append(e = h(tag, { [key]: value })); e.setAttribute(field, text); };
  const open = ['home', 'find', 'write', 'about', 'w', 'en'].includes(name);
  put('link', 'rel', 'canonical', 'href', open ? location.origin + hrefOf(route) : null);
  put('meta', 'name', 'robots', 'content', open ? null : 'noindex');
}
function tabs() {
  $('tabs').replaceChildren(...[['home', 'home'], ['find', 'find'], ['write', 'pen'], ['saved', 'mark'], ['settings', 'settings']].map(([n, i]) => h('button', {
    type: 'button', 'aria-current': route.name === n || n === 'settings' && route.name === 'about' ? 'page' : null, onclick: () => { if (route.name !== n) go({ name: n }); },
  }, icon(i), n === 'find' ? T.find.tab : n === 'write' ? T.pad.tab : T[n])));
}

// ---------------------------------------------------------------- home
const today = () => { const d = new Date(); return DAILY[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) * 73 % DAILY.length]; };
function home(put) {
  const [word, meaning, , aksharams, weights] = today(), n = aksharams.length, sky = h('div', { 'aria-hidden': 'true' });
  const tiles = h('span', { class: 'tiles', 'aria-hidden': 'true', style: `grid-template-columns:repeat(${n},minmax(0,1fr))` }, aksharams.map(a => h('span', { class: 'tile' }, h('span', {}, a))));
  const old = store.recent().slice(0, 8);
  put(
    h('div', { class: 'sky-box' }, sky, h('div', { class: 'page' }, h('h1', {}, T.name),
      h('a', { class: 'today', href: hrefOf(routeOf(word)), 'aria-label': `${T.today}: ${word}. ${meaning}` }, tiles, h('small', {}, T.today), h('strong', { lang: 'ml' }, meaning)))),
    h('div', { class: 'page' }, opening(), old.length ? h('section', { class: 'recent' }, h('h2', {}, T.recent), h('ul', {}, old.map(w => h('li', {}, link(w))))) : h('p', { class: 'recent quiet' }, T.tip)),
  );
  if (!sky.isConnected) return;
  offerSoon();
  drawScene(sky, season(), word, weights, [...tiles.children]);
  const fit = () => {
    if (!tiles.isConnected) return;
    const room = tiles.firstChild.clientWidth - 14;
    let size = n === 2 ? 60 : n === 3 ? 54 : 42;
    for (const t of tiles.children) t.style.fontSize = size + 'px';
    const wide = Math.max(...[...tiles.children].map(t => t.firstChild.getBoundingClientRect().width));
    if (wide > room) for (const t of tiles.children) t.style.fontSize = Math.floor(size * room / wide) + 'px';
  };
  fit(); document.fonts?.ready.then(fit);
  if (season() === 'mist') [...tiles.children].forEach((t, i) => t.insertAdjacentHTML('beforeend', dew(word, i, t.clientWidth, 118)));
}

// ---------------------------------------------------------------- search as you type
let busy = false, wanted = null, results = null;
function searching(put) {
  if (!route.word) {
    results = null;
    const old = store.recent().slice(0, 12);
    return put(h('div', { class: 'page' }, opening(), h('p', { class: 'recent quiet' }, T.tip), old.length > 0 && h('section', { class: 'recent' }, h('h2', {}, T.recent), h('ul', {}, old.map(w => h('li', {}, link(w)))))));
  }
  if (state !== 'ready' && state !== 'early') { results = null; return put(h('div', { class: 'page' }, opening())); }
  if (results?.typed === route.word) put(drawResults(results));
  search();
}
async function search() {
  if (route.name !== 'search' || !route.word || state !== 'ready' && state !== 'early') return;
  wanted = route.word;
  if (busy) return;                       // the newest text is picked up when the last answer arrives
  busy = true;
  try {
    while (wanted) {
      const text = wanted; wanted = null;
      const r = await ask('search', text);
      if (route.name === 'search' && !wanted && route.word === text && results?.typed !== text) { results = { ...r, typed: text }; screen.replaceChildren(drawResults(results)); screen.scrollTop = 0; }
    }
  } catch { screen.replaceChildren(h('div', { class: 'page empty' }, h('p', {}, T.searchFailed), h('button', { type: 'button', class: 'button', onclick: () => { results = null; search(); } }, T.again))); } finally { busy = false; }
}
function drawResults(r) {
  const rows = [], row = w => { const g = h('span', { lang: latin(w) ? 'ml' : null }, glosses.get(w) || ''); if (!glosses.has(w)) rows.push([w, g]); return h('li', {}, link(w, h('b', {}, w), g)); };
  const lists = { malayalam: r.malayalam.map(x => x.word), english: r.english.map(x => x.en) }, order = r.first === 'english' ? ['english', 'malayalam'] : ['malayalam', 'english'];
  const both = lists.malayalam.length && lists.english.length;
  const out = h('div', { class: 'page results' });
  if (!lists.malayalam.length && !lists.english.length) out.append(h('div', { class: 'empty' }, h('p', {}, T.none(r.typed)), h('p', {}, T.noneTip)));
  order.forEach((k, i) => { if (lists[k].length) out.append(both ? h('h2', {}, T[k]) : '', h('ul', {}, lists[k].slice(0, both ? i ? 8 : 5 : 24).map(row))); });
  clearTimeout(drawResults.wait);
  drawResults.wait = setTimeout(() => fillGlosses(rows.slice(0, 14)), 140);
  return out;
}
q.addEventListener('input', () => { $('wipe').hidden = !q.value; go({ name: 'search', word: q.value.trim() }, route.name === 'search'); });
q.addEventListener('focus', () => { if (route.name !== 'search') { go({ name: 'search', word: '' }); q.focus(); } });
$('wipe').addEventListener('click', () => { q.value = ''; go({ name: 'search', word: '' }, route.name === 'search'); q.focus(); });
$('back').addEventListener('click', back);
q.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.isComposing) back(); });
$('find').addEventListener('submit', e => { e.preventDefault(); const a = screen.querySelector('.results a'); if (a && results?.typed === q.value.trim()) a.click(); });
screen.addEventListener('touchmove', () => { if (route.name === 'search' && document.activeElement === q) q.blur(); }, { passive: true });

// ---------------------------------------------------------------- the leaf
const artOf = new WeakMap();
function leaf(word, kind, breakAt) {
  const line = h('span', {}, word), h1 = h('h1', { lang: latin(word) ? 'en' : 'ml', 'aria-label': word }, line), art = h('div', { class: 'art', 'aria-hidden': 'true' });
  const mark = h('button', { type: 'button', class: 'icon mark' });
  const paint = () => { const on = store.isSaved(word); mark.replaceChildren(icon('mark', on)); mark.setAttribute('aria-label', on ? T.unsave : T.save); mark.setAttribute('aria-pressed', on); };
  mark.addEventListener('click', e => { e.stopPropagation(); store.toggleSaved(word); paint(); });
  paint();
  const el = h('header', { class: 'leaf', onclick: () => { if (!String(getSelection())) rollAgain(art); } }, art, h('div', { class: 'page' },
    h('div', { class: 'top' }, h('button', { type: 'button', class: 'icon', 'aria-label': T.back, onclick: e => { e.stopPropagation(); back(); } }, icon('back')), mark), h1, h('p', { class: 'kind' }, kind || '\u00a0')));
  artOf.set(el, { word, h1, line, art, breakAt, kind: el.querySelector('.kind') });
  return el;
}
/** Sets the word as large as it fits: one line, then two lines broken where two words join. */
function fitLeaf(el) {
  const { word, h1, line, art, breakAt } = artOf.get(el), room = h1.clientWidth;
  if (!room) return;
  const fits = size => { h1.style.fontSize = size + 'px'; return line.getBoundingClientRect().width <= room; };
  h1.className = ''; line.textContent = word;
  if (!(settings.font === 'ezhuthu' ? [64, 56, 48, 42, 38] : [54, 48, 42, 38, 34]).some(fits)) {
    const marks = [breakAt, ...middles(word)].filter(Boolean);
    const two = [44, 40, 36, 32, 28].some(size => marks.some(m => { line.replaceChildren(word.slice(0, m).trim(), h('br'), word.slice(m).trim()); return fits(size); }));
    if (!two) { h1.className = 'wrap'; line.textContent = word; h1.style.fontSize = '30px'; }
  }
  const box = el.getBoundingClientRect(), under = h1.getBoundingClientRect().bottom - box.top;
  drawLeaf(art, word, box.width, box.height, under + 4, season(), line.getBoundingClientRect().right - box.left);
}
/** Places near the middle where a word may be cut without splitting an aksharam. */
function middles(word) {
  if (word.includes(' ')) return [...word.matchAll(/ /g)].map(m => m.index).sort((a, b) => Math.abs(a - word.length / 2) - Math.abs(b - word.length / 2));
  if (latin(word)) return [];
  const cuts = [];
  let pos = 0;
  for (const a of word.match(/(?:[അ-ഔൠൡ]|[ക-ഺ](?:്[ക-ഺ])*(?:[ാ-ൌൗ]|്)?)[ംഃൺ-ൿ]*/g) || []) { pos += a.length; cuts.push(pos); }
  return cuts.slice(1, -1).sort((a, b) => Math.abs(a - word.length / 2) - Math.abs(b - word.length / 2)).slice(0, 3);
}
const refit = () => { for (const el of screen.querySelectorAll('.leaf:not(.fallen)')) fitLeaf(el); };
let lastWidth = 0;
new ResizeObserver(() => { if (screen.clientWidth !== lastWidth) { lastWidth = screen.clientWidth; refit(); } }).observe(screen);
document.fonts?.addEventListener?.('loadingdone', refit);

// ---------------------------------------------------------------- word page
async function wordPage(put, top) {
  const mine = shown;
  const word = route.word, known = pages.has('page:' + word), first = leaf(word, '');
  const load = page('page', word);
  let p, slow = setTimeout(() => { put(first, h('div', { class: 'page' }, opening() || waiting())); if (first.isConnected) fitLeaf(first); }, known ? 60 : 90);
  try { p = await load; } catch { clearTimeout(slow); return put(failedPage()); }
  clearTimeout(slow);
  if (!p) return put(notFound(word));
  const kind = [...p.pos.map(x => T[x]), ...(p.sanskrit ? [T.sanskrit] : [])].join(', ').replace(/^./, c => c.toUpperCase());
  const el = first.isConnected && p.word === word ? first : leaf(p.word, kind, p.breakAt), body = h('div', { class: 'page' });
  if (el === first) { const a = artOf.get(el); a.breakAt = p.breakAt; a.kind.textContent = kind || '\u00a0'; }   // the same leaf stays, so its drop rolls on
  if (p.other.length) body.append(h('p', { class: 'forms' }, T.other + ': ', p.other.slice(0, 6).map(o => h('span', { lang: 'ml' }, o.word)).flatMap((x, i) => i ? [', ', x] : [x])));
  const prefer = store.opened();
  p.sections.forEach((s, i) => {
    const n = s.entries ? s.entries.reduce((t, e) => t + e.meanings, 0) : 0, small = !!s.entries && n <= 2 && JSON.stringify(s.entries).length < 700;
    body.append(book(s, p, p.sections.length === 1 || (prefer[s.source] ?? (i === 0 || small)), n));
  });
  if (p.see.length) body.append(h('p', { class: 'forms' }, T.see + ': ', p.see.map(w => link(w))));
  if (el === first && mine === shown) { while (el.nextSibling) el.nextSibling.remove(); el.after(body); } else put(el, body);
  if (!el.isConnected || mine !== shown) return;
  fitLeaf(el); screen.scrollTop = top;
  store.addRecent(p.word);
}
const leafless = (...kids) => h('div', { class: 'page' }, h('div', { class: 'leafless' }, h('button', { type: 'button', class: 'icon', 'aria-label': T.back, onclick: back }, icon('back')), h('div', { class: 'empty' }, kids)));
const failedPage = () => leafless(h('p', { role: 'status' }, T.pageFailed), h('p', {}, T.pageFailedTip), h('button', { type: 'button', class: 'button', onclick: () => show() }, T.again));
const notFound = w => leafless(h('h1', { class: 'missing', lang: latin(w) ? 'en' : 'ml' }, w), h('p', { role: 'status' }, T.noPage), h('button', { type: 'button', class: 'button', onclick: () => go({ name: 'search', word: w }, true) }, T.nearWords));
/** Lines that stand for the meanings while they are fetched. They appear only after half a second. */
const waiting = () => h('div', { class: 'waiting', role: 'status', 'aria-label': T.fetching }, [92, 74, 84, 40].map(w => h('i', { style: `width:${w}%` })));

function book(s, p, open, n) {
  const id = 'b-' + s.source, body = h('div', { id, hidden: !open, lang: 'ml' });
  const preview = s.entries
    ? `${T.meanings(n)}: ${s.entries.flatMap(e => e.items.filter(x => x.kind === 'd')).slice(0, 6).map(x => x.parts.map(t => t[0]).join('')).filter(t => t.length < 40).slice(0, 3).join(', ')}`.replace(/: $/, '')
    : [...new Set(s.groups.map(g => g.heads[0].en))].slice(0, 5).join(', ');
  const small = h('small', { hidden: open }, preview);
  let filled = false;
  const fill = () => { if (!filled) { filled = true; s.entries ? entries(body, s, n) : groups(body, s, p); } };
  const button = h('button', { type: 'button', 'aria-expanded': open, 'aria-controls': id, onclick: () => {
    const now = body.hidden;
    fill(); body.hidden = !now; small.hidden = now; button.setAttribute('aria-expanded', now); store.setOpened(s.source, now);
  } }, h('span', {}, T[s.source], small), icon('open'));
  if (open) fill();
  return h('section', { class: 'book' }, h('h2', {}, button), body);
}

const AT_FIRST = 8;
function entries(body, s, total) {
  const draw = all => {
    let left = all || total <= AT_FIRST + 3 ? Infinity : AT_FIRST;
    body.replaceChildren();
    for (const e of s.entries) {
      if (left <= 0) break;
      const box = h('div', { class: 'entry' });
      if (e.printed) box.append(h('p', { class: 'printed' }, e.printed));
      let run = [];                                         // short meanings one after another stand in two columns
      const flush = () => { if (run.length > 3) box.append(h('div', { class: 'pair' }, run.map(r => r.el))); else box.append(...run.map(r => r.el)); run = []; };
      for (const x of e.items) {
        if (x.kind === 'd') {
          if (left-- <= 0) break;
          const text = x.parts.map(t => t[0]).join(''), el = h('div', { class: 'sense' }, h('b', {}, e.meanings > 1 ? x.n : ''), h('span', {}, x.label && h('em', {}, x.label), parts(x.parts), x.opposite && h('span', { class: 'extra' }, ` (${T.opposite}: `, parts(x.opposite), ')')));
          if (e.meanings === 1) el.style.display = 'block';
          if (text.length <= 13 && !x.label && !x.opposite && e.meanings > 3) run.push({ el }); else { flush(); box.append(el); }
        } else {
          flush();
          if (x.kind === 'p') box.append(h('blockquote', {}, x.text, x.from && h('cite', {}, x.from)));
          else box.append(...note(x.text));
        }
      }
      flush();
      if (left > 0 || left === Infinity) {
        if (e.synonyms?.length) box.append(h('p', { class: 'extra' }, h('span', { class: 'tag' }, T.synonyms), e.synonyms.filter(x => x[0].trim() !== ',').map(parts1).flatMap((x, i) => i ? [', ', x] : [x])));
        if (e.note) box.append(...note(e.note));
        if (e.origin) box.append(h('p', { class: 'extra' }, h('span', { class: 'tag' }, T.origin), e.origin));
      }
      body.append(box);
    }
    if (left <= 0) body.append(h('button', { type: 'button', class: 'link', onclick: () => draw(true) }, T.all(total)));
  };
  draw(false);
}
const parts1 = ([t, to]) => to ? link(to, t) : t.trim();
function note(text) {
  const p = h('p', { class: 'note' }, text);
  if (text.length < 210 && text.split('\n').length < 5) return [p];
  p.classList.add('clamp');
  const b = h('button', { type: 'button', class: 'link', style: 'margin-inline-start:2rem', onclick: () => { const c = p.classList.toggle('clamp'); b.textContent = c ? T.more : T.less; } }, T.more);
  return [p, b];
}

function groupBox(g, onEnglish, level = 'h3') {
  const list = h('span', { lang: 'ml' }), draw = n => {
    list.replaceChildren(...g.words.slice(0, n).flatMap((w, i) => i ? [', ', link(w)] : [link(w)]));
    if (g.words.length > n) list.append(' ', h('button', { type: 'button', class: 'link', onclick: () => draw(200) }, T.moreWords(g.words.length - n)));
  };
  draw(onEnglish ? 30 : g.show);
  const x = g.heads[0], pos = T[x.pos] || x.pos;
  return h('div', { class: 'group' }, h(level, { lang: 'en' }, onEnglish && x.en === onEnglish ? x.syn.slice(0, 4).join(', ') || x.en : link(x.en), h('em', { lang: settings.language }, [pos, g.kinds && T.kinds].filter(Boolean).join(', '))), list);
}
function groups(body, s, p) {
  body.append(...s.groups.map(g => groupBox(g)));
  if (!s.rest.length) return;
  let rest = s.rest;
  const b = h('button', { type: 'button', class: 'link', onclick: async () => {
    b.disabled = true;
    try { b.before(...(await ask('groups', rest.slice(0, 10), [p.word, ...p.other.map(o => o.word)])).map(g => groupBox(g))); rest = rest.slice(10); } finally { b.disabled = false; }
    rest.length ? b.textContent = T.moreGroups(rest.length) : b.remove();
  } }, T.moreGroups(rest.length));
  body.append(b);
}

async function englishPage(put, top) {
  const word = route.word;
  let p, slow = setTimeout(() => put(h('div', { class: 'page' }, opening() || waiting())), 90);
  try { p = await page('english', word); } catch { clearTimeout(slow); return put(failedPage()); }
  clearTimeout(slow);
  if (!p) return put(notFound(word));
  const el = leaf(p.word, T.englishWord);
  put(el, h('div', { class: 'page', style: 'padding-top:14px' }, !p.heads && h('p', { class: 'forms' }, T.alsoIn), p.groups.map(g => groupBox(g, p.heads && ownHead(g, p.word), 'h2')), h('p', { class: 'forms quiet' }, T.ekkurup)));
  if (!el.isConnected) return;
  fitLeaf(el); screen.scrollTop = top;
  store.addRecent(p.word);
}
/** Puts the English word asked for first among a group's heads, so the heading shows what this group means by it. */
function ownHead(g, word) {
  const i = g.heads.findIndex(x => x.en.toLowerCase() === word.toLowerCase());
  if (i > 0) g.heads.unshift(g.heads.splice(i, 1)[0]);
  return g.heads[0].en;
}

// ---------------------------------------------------------------- find words
function finding(put) { findPage({ hold, h, icon, link, T, ask, ready: () => state === 'ready', gloss, screen }, put); if (state !== 'ready') screen.querySelector('.found')?.before(opening()); }

// ---------------------------------------------------------------- shloka pad
function writing(put) { padPage({ h, icon, T, screen, store, hold, fillGlosses, ask: (...a) => ask(...a), words: slot => ask('fitting', slot) }, put); }

// ---------------------------------------------------------------- saved words
function savedPage(put) {
  const list = store.saved(), rows = [];
  const ul = h('ul', { class: 'saved' }, list.map(w => {
    const g = h('span', {}, glosses.get(w) || ''), li = h('li'), row = [link(w, w, g), h('button', { type: 'button', class: 'icon', 'aria-label': `${T.unsave}: ${w}`, onclick: () => {
      const before = store.saved();
      store.toggleSaved(w);
      li.replaceChildren(h('span', { class: 'gone', role: 'status' }, T.removed(w)), h('button', { type: 'button', class: 'link', onclick: () => { store.restoreSaved(w, before); li.replaceChildren(...row); row[1].focus(); } }, T.undo));
      li.lastChild.focus();
    } }, icon('mark', true))];
    li.append(...row);
    if (!glosses.has(w)) rows.push([w, g]);
    return li;
  }));
  put(h('div', { class: 'page' }, h('h1', { class: 'title' }, T.saved), list.length ? ul : h('div', { class: 'empty', style: 'padding-top:6px' }, h('p', {}, T.savedNone), h('p', {}, T.savedTip))));
  fillGlosses(rows.slice(0, 60));
}

// ---------------------------------------------------------------- settings
const FONTS = [['manjari', 'Manjari', 'round', '700 1em Manjari'], ['tnjoy', 'RIT TNJoy', 'compact', '700 1em "RIT TNJoy"'], ['anek', 'Anek Malayalam', 'modern', '700 1em Anek'], ['rachana', 'RIT Rachana', 'traditional', '700 1em "RIT Rachana"'], ['ezhuthu', 'Ezhuthu', 'handwriting', '400 1.15em Ezhuthu']];
function choices(name, title, options) {
  return h('fieldset', {}, h('legend', {}, title), h('div', { class: 'choices' }, options.map(([v, label, lang]) => h('label', { lang }, h('input', { type: 'radio', name, value: v, checked: String(settings[name]) === String(v), onchange: () => set(name, v) }), h('span', {}, label)))));
}
function set(name, value) {
  store.change(name, value); apply();
  if (name === 'language') { show(screen.scrollTop); screen.querySelector(`input[name=language][value=${value}]`)?.focus(); }
}
// ---------------------------------------------------------------- installing
const sheet = (title, onclose, ...kids) => {
  const d = h('dialog', { class: 'sheet', 'aria-label': title, onclick: e => { if (e.target === d) leave(d); }, onclose: () => { d.remove(); free(); onclose?.(); } },
    h('div', { class: 'in', tabindex: -1, autofocus: true }, h('span', { class: 'grip', 'aria-hidden': 'true' }), h('div', { class: 'head' }, h('h2', {}, title), h('button', { type: 'button', class: 'icon', 'aria-label': T.find.close, onclick: () => leave(d) }, icon('cross'))), ...kids));
  document.body.append(pullable(d)); d.showModal(); const free = hold(() => leave(d)); return d;
};
/** offered: it came up by itself, so closing it means "not now". From Settings it only shows how. */
function installSheet(offered) {
  const how = way(), steps = T.installSteps[how];
  let answered = !offered;
  const d = sheet(T.installTitle, () => { if (!answered) store.notNow(); },
    h('div', { class: 'offer' }, h('img', { src: new URL('../icons/icon-192.png', import.meta.url).href, width: 72, height: 72, alt: '' }), h('p', {}, T.installWhy)),
    steps && h('ol', { class: 'steps' }, steps.map(t => h('li', {}, t))),
    how === 'none' && h('p', {}, T.installCannot),
    how === 'ask' && h('button', { type: 'button', class: 'button go', onclick: async () => { answered = true; const yes = installApp(); leave(d); if (await yes) store.installed(); else if (offered) store.notNow(); } }, T.installNow),
    steps && h('button', { type: 'button', class: 'button go', onclick: () => { answered = true; if (offered) store.installed(); leave(d); } }, offered ? T.installDone : T.find.done),
    offered && h('button', { type: 'button', class: 'link later', onclick: () => leave(d) }, T.notNow));
}
let offering = 0, offeredNow = false;
/** On Home, after a moment, when nothing else is open. At most once each time the app is opened. */
function offerSoon() {
  clearTimeout(offering);
  if (offeredNow || route.name !== 'home') return;
  offering = setTimeout(() => {
    if (offeredNow || route.name !== 'home' || state !== 'ready' || document.hidden || document.querySelector('dialog') || !mayOffer() || !store.timeToOffer()) return;
    offeredNow = true; installSheet(true);
  }, 1500);
}
onDevice(offerSoon);
function installBox() {
  const box = h('fieldset', { class: 'install' }), draw = () => {
    if (box.isConnected || !draw.done) draw.done = box.isConnected; else return stop();
    const how = way(); box.hidden = !how;
    box.replaceChildren(h('legend', {}, T.app), h('p', {}, store.isInstalled() && how !== 'ask' ? T.installedHere : T.installWhy),
      h('div', { class: 'choices' }, h('button', { type: 'button', class: 'button', onclick: async () => { if (way() !== 'ask') installSheet(false); else if (await installApp()) { store.installed(); draw(); } } }, how === 'ask' ? T.install : T.installHow)));
  }, stop = onDevice(draw);
  draw();
  return box;
}

// ---------------------------------------------------------------- an address that leads nowhere
function lostPage(put) {
  let word = '';
  try { word = decodeURIComponent(route.path.split('/').filter(Boolean).pop() || '').replace(/[-_+]/g, ' ').trim(); } catch { /* not readable */ }
  if (/[.<>{}]|^\d+$/.test(word) || word.length > 40) word = '';
  const el = leaf('404', T.lost), any = DAILY[Math.floor(Math.random() * DAILY.length)][0];
  el.classList.add('lost-leaf'); el.querySelector('.mark').remove();
  put(el, h('div', { class: 'page lost-page' }, h('p', {}, T.lostWhy),
    h('div', { class: 'choices' }, word && h('button', { type: 'button', class: 'button', onclick: () => go({ name: 'search', word }) }, T.lostSearch(word)),
      h('button', { type: 'button', class: 'button', onclick: () => go(routeOf(any)) }, T.lostAny), h('button', { type: 'button', class: 'button', onclick: () => go({ name: 'home' }) }, T.lostHome))));
  if (!el.isConnected) return;
  fitLeaf(el);                                             // measured at rest, then it falls into place
  el.addEventListener('animationend', e => { if (e.target === el) { el.classList.remove('fallen'); fitLeaf(el); } });
  el.classList.add('fallen');
}

/** Offline words and new versions. Empty where the page cannot keep files, as in the claude.ai preview. */
function deviceBox() {
  const box = h('fieldset', { class: 'offline' }), draw = () => {
    if (box.isConnected || !draw.done) draw.done = box.isConnected; else return stop();
    const p = Math.floor((device.offline || 0) * 100), b = (text, on) => h('button', { type: 'button', class: 'button', onclick: on }, text);
    const bar = h('div', { class: 'bar' }, h('b')); bar.style.setProperty('--done', device.offline || 0);
    box.replaceChildren(...[h('legend', {}, T.offline),
      device.offline === 1 ? h('p', {}, T.offlineReady) : device.going ? [h('p', {}, T.offlineGoing(p)), bar] : device.failed ? h('p', {}, T.offlineStopped(p)) : h('p', {}, T.offlineAsk),
      h('div', { class: 'choices' }, device.offline !== 1 && !device.going && b(T.offlineGet, takeAll)),
      device.newer && [h('p', {}, T.newer), b(T.newerOpen, openNewer)]].flat().filter(Boolean));
    box.hidden = device.offline === null && !device.newer;
  }, stop = onDevice(draw);
  draw();
  return box;
}
function settingsPage(put) {
  const said = h('p', { class: 'said', role: 'status' }), box = h('textarea', { id: 'list', 'aria-label': T.paste, placeholder: T.paste });
  put(h('div', { class: 'page' }, h('h1', { class: 'title' }, T.settings),
    deviceBox(), installBox(),
    choices('language', T.language, [['ml', 'മലയാളം', 'ml'], ['en', 'English', 'en']]),
    choices('look', T.look, [['auto', T.lookAuto], ['light', T.light], ['dark', T.dark]]),
    h('fieldset', {}, h('legend', {}, T.font), h('div', { class: 'fonts' }, FONTS.map(([v, name, about, css]) => h('label', {}, h('input', { type: 'radio', name: 'font', value: v, checked: settings.font === v, onchange: () => set('font', v) }),
      h('span', {}, h('b', { lang: 'en' }, name), h('small', {}, T[about])), h('span', { lang: 'ml', 'aria-hidden': 'true' }, h('span', { style: `font:${css}` }, 'പൊരുൾ')))))),
    choices('size', T.size, [[0.9, 'അ'], [1, 'അ'], [1.15, 'അ'], [1.3, 'അ']]),
    choices('scene', T.scene, [['auto', T.sceneAuto], ['rain', T.rain], ['mist', T.mist], ['sun', T.sun]]),
    choices('beat', T.beat, [['wood', T.beatWood], ['tap', T.beatTap]]),
    h('fieldset', {}, h('legend', {}, T.list), box, h('div', { class: 'choices' },
      h('button', { type: 'button', class: 'button', onclick: async () => { const t = store.saved().join('\n'); try { await navigator.clipboard.writeText(t); said.textContent = T.copied; } catch { box.value = t; box.select(); said.textContent = T.copyFailed; } } }, T.copy),
      h('button', { type: 'button', class: 'button', onclick: () => { said.textContent = T.added(store.addSaved(box.value.split('\n').map(w => w.trim()).filter(w => w && w.length < 80))); box.value = ''; } }, T.add)), said),
    h('div', { style: 'padding-top:18px;display:grid;gap:12px;justify-items:start' },
      h('button', { type: 'button', class: 'button', onclick: e => { store.clearRecent(); e.currentTarget.textContent = T.cleared; } }, T.clearRecent),
      h('a', { href: hrefOf({ name: 'about' }), class: 'button', style: 'display:grid;align-content:center;text-decoration:none' }, T.about))));
  screen.querySelectorAll('input[name=beat]').forEach(i => i.addEventListener('change', () => sample(i.value)));
  screen.querySelectorAll('input[name=size]').forEach(i => { i.setAttribute('aria-label', Math.round(i.value * 100) + '%'); i.nextSibling.style.cssText = `font-size:${Math.round(18 * i.value * (i.value > 1 ? 1.15 : 1))}px;line-height:1.5`; });
}

// ---------------------------------------------------------------- about
function aboutPage(put) {
  const out = (href, text) => h('a', { href, target: '_blank', rel: 'noopener', lang: 'en' }, text);
  const cc = () => out('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0'), ofl = () => out('https://openfontlicense.org', 'SIL Open Font License 1.1');
  const reach = (href, name, text) => h('li', {}, h('a', { href, target: href.startsWith('http') ? '_blank' : null, rel: 'noopener' }, icon(name), text));
  put(h('div', { class: 'page prose' }, h('div', { style: 'margin:8px -12px 0' }, h('button', { type: 'button', class: 'icon', 'aria-label': T.back, onclick: back }, icon('back'))),
    h('h1', { class: 'title', style: 'padding-top:0' }, T.about), h('p', {}, T.aboutText),
    h('h2', {}, T.features), h('ul', {}, T.featureList.map(([name, title, text]) => h('li', {}, h('b', {}, name ? h('a', { href: hrefOf({ name }) }, title) : title), ': ' + text))),
    h('h2', {}, T.aboutWords), h('p', {}, T.changes), h('p', {}, T.gap),
    h('h2', {}, T.dictionaries), h('ul', { lang: 'en' },
      h('li', {}, h('b', { lang: 'ml' }, 'ശബ്ദതാരാവലി'), ', Sreekanteswaram Padmanabha Pillai. Digital edition by ', out('https://dict.sayahna.org/stv', 'Sayahna Foundation'), '. ', cc()),
      h('li', {}, h('b', {}, 'Datuk corpus'), ', Datuk K.J. Joseph. Digital edition by Kailash Nadh, ', out('https://olam.in/open/datuk/', 'Olam'), '. ', out('https://opendatacommons.org/licenses/odbl/1-0/', 'Open Database License 1.0')),
      h('li', {}, h('b', {}, 'E.K. Kurup corpus'), ', E.K. Kurup. Published by ', out('https://olam.in/p/open/ekkurup', 'Olam'), '. ', cc())),
    h('h2', {}, T.fonts), h('ul', { lang: 'en' },
      h('li', {}, 'Manjari, Santhosh Thottingal and Swathanthra Malayalam Computing. ', ofl()), h('li', {}, 'RIT TNJoy and RIT Rachana, ', out('https://rachana.org.in', 'Rachana Institute of Typography'), '. ', ofl()),
      h('li', {}, 'Ezhuthu, Narayana Bhattathiri with Rachana Institute of Typography. ', ofl()), h('li', {}, 'Anek Malayalam, Ek Type. ', ofl())),
    h('h2', {}, T.behind), h('p', {}, T.madeBy), h('p', {}, T.engine),
    h('ul', { class: 'reach' }, reach('https://www.instagram.com/androgenie__/', 'camera', 'Instagram'), reach('https://www.facebook.com/libinthathappilly', 'person', 'Facebook'), reach('mailto:kklibin@proton.me', 'mail', T.email), reach('https://github.com/androgenie/porul', 'code', T.source)),
    h('p', {}, T.free), h('p', { class: 'left' }, icon('copyleft'), h('span', { lang: 'en' }, 'Copyleft · ', out('https://www.gnu.org/licenses/gpl-3.0.html', 'GPL 3.0 or later'))), h('p', {}, T.apart), h('p', { class: 'quiet' }, T.holder),
    h('p', { id: 'times', class: 'quiet', lang: 'en', style: 'margin-top:26px;font-size:.9375rem' })));
  if (state === 'ready') ask('times').then(t => { const el = $('times'); if (el) el.textContent = 'Speed on this device: ' + Object.entries(t).map(([k, ms]) => `${k} ${(ms / 1000).toFixed(1)} s`).join(', '); }).catch(() => {});
}

// ---------------------------------------------------------------- settings at work
const night = matchMedia('(prefers-color-scheme: dark)');
function apply() {
  T = STRINGS[settings.language] || STRINGS.ml;
  const light = settings.look === 'light' || settings.look === 'auto' && !night.matches;
  root.lang = settings.language; root.dataset.look = light ? 'light' : 'dark'; root.dataset.font = settings.font;
  root.style.setProperty('--size', settings.size);
  document.querySelector('meta[name=theme-color]').content = light ? '#1D5E47' : '#14493A';
  q.setAttribute('aria-label', T.search); $('wipe').setAttribute('aria-label', T.clear); $('back').setAttribute('aria-label', T.back);
  tabs();
}
night.addEventListener('change', apply);
// Keeps the search bar above the keyboard on phones that lay the keyboard over the page.
const view = window.visualViewport;
if (view) { const fit = () => { root.style.setProperty('--vh', view.height + 'px'); root.style.setProperty('--up', (view.scale < 1.05 ? Math.max(0, view.offsetTop) : 0) + 'px'); }; view.addEventListener('resize', fit); view.addEventListener('scroll', fit); fit(); }      // --up: some browsers also push the page up, and its beginning out of sight

route = readRoute();
if (route.name === 'search' && !route.word) route = { name: 'home' };
at = history.state?.at || 0;                               // after a refresh, Back still knows the way
tidy();
store.visit();
apply(); open(); show();
window.porul = { times: () => ask('times') };

// The close letters, to choose from: a short row above the words, and a sheet with all of them. Used by Find words and by the words that fit in the writing pad.
import { bare } from './letters.js';

const SHOWN = 3;                                               // close letters offered at once; the rest in a sheet
export const signed = t => /^\u00a0?[ംഃ]/.test(t) && 'sign';
const num = n => n.toLocaleString('en-IN');

/**
 * Each letter is a switch. The words of all that are on stand in one list; with none on, the letter asked for comes back.
 * letters(): what the worker answered, [{ id, letter, also, total, kind, on }], the letter asked for first. chosen(): the ids that are on, or null. choose(ids or null): sets them and draws again.
 * open(title, ...contents): opens a sheet and gives its dialog. box: where the row stands, to find a button again after drawing. L: the labels of Find words.
 */
export function alike({ h, L, open, box, letters, chosen, choose }) {
  const now = () => chosen() || [letters()[0].id];
  const set = ids => choose(ids.length && (ids.length > 1 || ids[0] !== letters()[0].id) ? ids : null);
  const toggle = id => { const on = now(); return set(on.includes(id) ? on.filter(x => x !== id) : [...on, id]); };
  const names = l => [l.also, l.letter].filter(Boolean);
  const button = (l, on, tap) => h('button', { type: 'button', 'data-id': l.id, 'aria-pressed': String(on), 'aria-label': `${names(l).join(', ')}: ${L.words(num(l.total), l.total)}`, onclick: tap }, h('b', { lang: 'ml', class: signed(names(l)[0]) }, names(l).map(bare).join(', ')), h('span', {}, num(l.total)));

  /** The letter asked for, the nearest ones, and a few others that are on. The rest are in the sheet, so that the words stay near. */
  function row() {
    const all = letters(); if (!(all?.length > 1)) return '';
    const more = all.filter((l, n) => n > SHOWN && l.on).slice(0, SHOWN), few = all.filter((l, n) => n <= SHOWN || more.includes(l)), rest = all.filter(l => !few.includes(l)), on = rest.filter(l => l.on).length;
    return h('div', { class: 'alike', role: 'group', 'aria-label': L.near }, few.map(l => button(l, l.on, async () => { await toggle(l.id); (box.querySelector(`.alike [data-id="${l.id}"]`) || box.querySelector('.alike button'))?.focus({ preventScroll: true }); })),
      rest.length > 0 && h('button', { type: 'button', class: 'more' + (on ? ' some' : ''), 'aria-label': L.moreLetters(rest.length, on), onclick: sheet }, L.moreNear(rest.length), on > 0 && h('span', {}, `✓ ${on}`)));
  }
  /** All of them, in groups. A tap on the name of a group takes all of it, or leaves all of it. */
  function sheet() {
    const all = letters(), list = h('div', { class: 'kinds-of' });
    const paint = () => { const on = now(); for (const b of list.querySelectorAll('[data-id]')) b.setAttribute('aria-pressed', String(on.includes(b.dataset.id))); for (const b of list.querySelectorAll('.all-of')) { const ids = b.dataset.ids.split(' '), n = ids.filter(x => on.includes(x)).length; b.setAttribute('aria-pressed', n === ids.length ? 'true' : n ? 'mixed' : 'false'); } };
    const one = l => button(l, false, () => { toggle(l.id); paint(); });
    list.append(h('div', { class: 'alike' }, one(all[0])), ...['before', 'nasal', 'after', 'other'].map(k => [k, all.filter((l, n) => n && l.kind === k)]).filter(([, x]) => x.length).map(([k, x]) => {
      const ids = x.map(l => l.id), name = h('button', { type: 'button', class: 'all-of', 'data-ids': ids.join(' '), onclick: () => { const on = now(); set(ids.every(i => on.includes(i)) ? on.filter(i => !ids.includes(i)) : [...new Set([...on, ...ids])]); paint(); } }, h('i', {}), h('span', {}, L.kinds[k]));
      return h('section', {}, name, h('div', { class: 'alike', role: 'group', 'aria-label': L.kinds[k] }, x.map(one)));
    }));
    paint();
    open(L.near, h('p', { class: 'hint' }, L.nearTip), list).addEventListener('close', () => box.querySelector('.alike .more')?.focus({ preventScroll: true }));
  }
  return row;
}

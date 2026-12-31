// The list of metres in the shloka pad: names grouped by the aksharams in a line, with a search box. A tap on a name opens its rhythm and definition.
import { METRES, lengths } from './metres.js';
import { fold, roman } from './manglish.js';

const plain = s => fold(/[\u0d00-\u0d7f]/.test(s) ? roman(s) : s);
/** Finds a metre by a part of its name, in Malayalam, English or Manglish. */
export const named = (m, typed) => { const t = typed.trim().toLowerCase(), f = plain(t); return !t || m.ml.includes(t) || m.en.toLowerCase().includes(t) || (m.other || '').includes(t) || !!f && (plain(m.ml).includes(f) || plain(m.en).includes(f)); };

/** used: metres already written in, first. chosen: id of the one picked by hand, or ''. choose(id): '' lets the pad recognise it. */
export function metreList({ h, L, strips, used, chosen, choose }) {
  const families = [...new Set(METRES.map(m => m.family))];
  let family = METRES.find(m => m.id === chosen)?.family || families[0], length = '', open = '', typed = '';
  const list = h('div'), nums = h('div', { class: 'nums' }), tabs = h('div', { class: 'tabs' }), title = m => L.english ? m.en : m.ml;
  const press = (on, act, ...kids) => h('button', { type: 'button', 'aria-pressed': String(on), onclick: act }, ...kids);
  const names = (metres, place) => {
    const row = h('div', { class: 'names' });
    row.append(...metres.map(m => {
      const id = place + m.id, b = h('button', { type: 'button', class: m.id === chosen ? 'now' : '', 'aria-expanded': String(open === id), onclick: () => {
        const was = open === id;
        list.querySelector('.about-metre')?.remove(); list.querySelector('[aria-expanded=true]')?.setAttribute('aria-expanded', 'false');
        open = was ? '' : id;
        if (!was) { b.setAttribute('aria-expanded', 'true'); const card = about(m); b.after(card); card.scrollIntoView({ block: 'nearest' }); }
      } }, title(m));
      return b;
    }));
    return row;
  };
  const about = m => h('div', { class: 'about-metre' }, strips(h, L, m), m.tune && h('small', {}, L.usual), m.example && h('p', { class: 'example', lang: 'ml' }, m.example.join('\n')), h('p', { lang: 'ml' }, m.rule), m.from && h('small', { lang: 'ml' }, m.from), h('button', { type: 'button', class: 'button', onclick: () => choose(m.id) }, L.choose));
  const draw = () => {
    open = '';
    const all = METRES.filter(m => typed.trim() ? named(m, typed) : m.family === family), groups = [...new Set(all.map(lengths))].sort((a, b) => /മാ/.test(a) - /മാ/.test(b) || parseInt(a) - parseInt(b) || a.length - b.length || (a < b ? -1 : 1)), label = n => n.replace('മാ', L.matras);
    if (typed.trim()) return list.replaceChildren(...all.length ? groups.map(n => group(n, all)) : [h('p', { class: 'hint', role: 'status' }, L.noMetre)]);
    if (!groups.includes(length)) length = '';
    tabs.hidden = families.length < 2; tabs.replaceChildren(...families.map(f => press(f === family, () => { family = f; draw(); }, L.families[f])));
    nums.replaceChildren(...['', ...groups].map(n => press(n === length, () => { const x = nums.scrollLeft; length = n; draw(); nums.scrollLeft = x; }, n ? label(n) : L.allLengths)));
    list.replaceChildren(...[
      !length && Object.assign(press(!chosen, () => choose(''), h('span', {}, L.auto)), { className: 'auto' }),
      !length && used.length > 0 && h('h3', {}, L.used), !length && used.length > 0 && names(used, 'used:'),
      h('h3', {}, !typed.trim() && family === 'ml' ? L.inLines : L.inLine), ...groups.filter(n => !length || n === length).map(n => group(n, all, label(n))),
    ].filter(Boolean));
  };
  const group = (n, all, label) => h('section', { class: 'by-length' + (/\//.test(n) ? ' wide' : '') }, h('h3', {}, label), names(all.filter(m => lengths(m) === n), 'all:'));
  const box = h('input', { type: 'text', class: 'by-name', placeholder: L.byName, 'aria-label': L.byName, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'search', oninput: e => { typed = e.target.value; tabs.hidden = !!typed.trim() || families.length < 2; nums.hidden = !!typed.trim(); draw(); }, onkeydown: e => { if (e.key === 'Enter') e.target.blur(); } });
  draw();
  return h('div', { class: 'metres' }, box, tabs, nums, list);
}

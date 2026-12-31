// What is kept on this device: settings, saved words, recent words. Words are kept as words, never as entry numbers.
const PREFIX = 'porul.';
const memory = {};
const get = (k, or) => { try { const v = localStorage.getItem(PREFIX + k); return v === null ? memory[k] ?? or : JSON.parse(v); } catch { return memory[k] ?? or; } };
/** True when the device refused to keep something: storage full or switched off. It then lives only until the app closes. */
export let refused = false;
const set = (k, v) => { memory[k] = v; try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); refused = false; } catch { refused = true; } };

const DEFAULTS = { language: 'ml', look: 'auto', font: 'manjari', size: 1, scene: 'auto', sound: false, beat: 'wood' };
export const settings = { ...DEFAULTS, ...get('settings', {}) };
export const change = (name, value) => { settings[name] = value; set('settings', settings); };

export const saved = () => get('saved', []);
export const isSaved = w => saved().includes(w);
export const toggleSaved = w => { const l = saved(); set('saved', l.includes(w) ? l.filter(x => x !== w) : [w, ...l]); return !l.includes(w); };
/** Puts a removed word back in its old place. */
export const restoreSaved = (w, before) => { const l = saved().filter(x => x !== w), next = before.slice(before.indexOf(w) + 1).find(x => l.includes(x)), at = next ? l.indexOf(next) : l.length; set('saved', [...l.slice(0, at), w, ...l.slice(at)]); };
export const addSaved = words => { const l = saved(), more = words.filter((w, i) => !l.includes(w) && words.indexOf(w) === i); set('saved', [...more, ...l]); return more.length; };

export const recent = () => get('recent', []);
export const addRecent = w => set('recent', [w, ...recent().filter(x => x !== w)].slice(0, 30));
export const clearRecent = () => set('recent', []);

export const opened = () => get('opened', {});
export const setOpened = (source, yes) => set('opened', { ...opened(), [source]: yes });

// Shloka drafts, newest first: { id, lines, marks, chosen }. A draft is kept from its first letter and goes when it is emptied.
const written = d => d.lines.some(x => x.trim());
export const drafts = () => get('drafts', []);
export const putDraft = d => set('drafts', [d, ...drafts().filter(x => x.id !== d.id)]);
export const removeDraft = id => set('drafts', drafts().filter(x => x.id !== id));
export function keepDraft(d) {
  if (!written(d)) { if (d.id) removeDraft(d.id); set('draft', ''); return; }
  d.id ||= Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  set('draft', d.id);
  const { id, lines, marks, chosen } = d, now = { id, lines, marks, chosen, ...(chosen && d.back && { back: true }) };
  if (JSON.stringify(drafts().find(x => x.id === id)) !== JSON.stringify(now)) putDraft(now);
}
export const lastDraft = () => drafts().find(x => x.id === get('draft', '')) || null;

// Offering to install: not before the app has been of use, then seldom, and never again once it is installed. { done, no: times refused, next: time }
const DAY = 864e5, WAITS = [7, 30, 90];
export const isInstalled = () => !!get('install', {}).done;
export const installed = () => { if (!isInstalled()) set('install', { ...get('install', {}), done: true }); };
export const notNow = (now = Date.now()) => { const x = get('install', {}), no = x.no || 0; set('install', { ...x, no: no + 1, next: now + WAITS[Math.min(no, WAITS.length - 1)] * DAY }); };
/** Counts the days on which the app was opened. */
export const visit = (now = Date.now()) => { const d = Math.floor(now / DAY), v = get('visits', { n: 0 }); if (v.last !== d) set('visits', { n: v.n + 1, last: d }); };
export const timeToOffer = (now = Date.now()) => { const x = get('install', {}); return !x.done && now >= (x.next || 0) && (recent().length >= 3 || get('visits', { n: 0 }).n >= 2); };

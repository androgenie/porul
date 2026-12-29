import { ready, sequence } from './sound.js';
// Small movements. Each one ends where the thing already is, so nothing ever waits for it.
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const move = (el, frames, duration, easing, delay = 0) => { if (!still()) el.animate(frames, { duration, easing, delay, fill: 'backwards' }); };

/** An aksharam is set on its tile: the tile comes down from above and settles. */
export function land(tile) {
  move(tile, [{ transform: 'translateY(-22px) rotate(-4deg) scale(1.07)' }, { transform: 'translateY(3px) rotate(.6deg) scale(.985)', offset: .55 }, { transform: 'none' }], 380, 'cubic-bezier(.3,.7,.3,1)');
}
/** The number of tiles changed: those that stay move to their new places, new ones come up one after another. was: their old places. */
export function slide(tiles, was) {
  let fresh = 0;
  tiles.forEach((t, i) => {
    const a = was[i], b = t.getBoundingClientRect();
    if (a?.width && b.width) move(t, [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], 280, 'cubic-bezier(.25,1.2,.45,1)');
    else move(t, [{ transform: 'translateY(16px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], 280, 'cubic-bezier(.25,1.3,.45,1)', 45 * fresh++);
  });
}

/**
 * Walks through a rhythm in time: a laghu is one matra, a guru two (Vrittamanjari), a yati rests for one.
 * beats: [{ w: 'L' | 'G' | other, rest, on() }]. on() is called when its turn comes, end() after the last. Returns stop(). sound: 'wood' or 'tap', or '' for silence.
 */
export const MATRA = 210;
const length = b => ((b.w === 'G' ? 2 : 1) + (b.rest || 0)) * MATRA;
export function recite(beats, end, sound = '') {
  if (!sound) return silent(beats, end);
  let cancel, over = false;
  ready().then(yes => { if (!over) cancel = (yes ? aloud : silent)(beats, end, sound); });
  return () => { over = true; cancel?.(); };
}
function silent(beats, end) {
  let k = 0, timer, due = performance.now();
  const next = () => {
    if (k === beats.length) return end();
    const b = beats[k++];
    b.on();
    due += length(b);
    timer = setTimeout(next, Math.max(0, due - performance.now()));
  };
  next();
  return () => clearTimeout(timer);
}
/** With sound the notes keep the time, and the lights follow them. */
function aloud(beats, end, sound) {
  let t = 0, k = -1, frame;
  const notes = beats.map(b => { const n = { w: b.w, at: t / 1000, len: (b.w === 'G' ? 2 : 1) * MATRA / 1000 }; t += length(b); return n; });
  const heard = sequence(sound, notes);
  const cancel = () => { cancelAnimationFrame(frame); heard.stop(); document.removeEventListener('visibilitychange', hidden); };
  const hidden = () => { if (document.hidden) { cancel(); end(); } };
  document.addEventListener('visibilitychange', hidden);
  const step = () => {
    const now = heard.now(); let n = k;
    if (now * 1000 >= t) { cancel(); return end(); }
    while (n + 1 < notes.length && notes[n + 1].at <= now) n++;
    frame = requestAnimationFrame(step);                       // before on(), which may stop everything
    if (n !== k) { k = n; beats[k].on(); }
  };
  step();
  return cancel;
}

// Sheets that slide up from the bottom: pull down to close, with a small bounce. Used by Find words and the shloka pad.
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const slide = (d, from, to, ms, easing) => d.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { duration: still() ? 0 : ms, easing, fill: 'forwards' });

/** Keeps a sheet above the keyboard on phones that lay the keyboard over the page. Where the page itself gets shorter, nothing is left to do. */
export function aboveKeyboard(d) {
  const v = window.visualViewport; if (!v) return d;
  const fit = () => { const up = Math.max(0, innerHeight - v.height - v.offsetTop), on = up > 60 && v.scale < 1.05; d.style.bottom = on ? up + 'px' : ''; d.style.maxHeight = on ? v.height - 12 + 'px' : ''; };
  v.addEventListener('resize', fit); v.addEventListener('scroll', fit); fit();
  d.addEventListener('close', () => { v.removeEventListener('resize', fit); v.removeEventListener('scroll', fit); });
  return d;
}
/** Slides the sheet away, then closes it. */
export function leave(d, from = 0) {
  if (d.leaving) return;
  d.leaving = true; d.classList.add('leaving');
  slide(d, from, d.offsetHeight + 40, 200, 'cubic-bezier(.4,0,1,1)').finished.then(() => d.close(), () => d.close());
}
/** Lets a finger pull the sheet down. It moves only when its content is at the top, so long lists still scroll. */
export function pullable(d) {
  let y0 = 0, x0 = 0, y = 0, on = false, off = true, last = [];
  d.addEventListener('touchstart', e => { off = e.touches.length > 1 || d.leaving || d.scrollTop > 0; on = false; y = 0; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; last = [[e.timeStamp, y0]]; }, { passive: true });
  d.addEventListener('touchmove', e => {
    if (off) return;
    const t = e.touches[0], dy = t.clientY - y0;
    if (!on) {
      if (Math.abs(dy) < 6) return;
      if (dy < 0 || Math.abs(t.clientX - x0) > dy) { off = true; return; }
      on = true; y0 = t.clientY; d.getAnimations().forEach(a => a.cancel()); d.style.animation = 'none';
    }
    e.preventDefault();
    y = t.clientY - y0; if (y < 0) y /= 6;                      // upwards it only gives a little
    last.push([e.timeStamp, t.clientY]); last = last.filter(p => e.timeStamp - p[0] < 90);
    d.style.transform = `translateY(${y}px)`;
  }, { passive: false });
  const end = () => {
    if (!on) return;
    on = false; off = true; d.style.transform = '';
    const [t0, a] = last[0], [t1, b] = last[last.length - 1], speed = t1 > t0 ? (b - a) / (t1 - t0) : 0;
    if (y > Math.min(150, d.offsetHeight * .3) || speed > .4 && y > 24) leave(d, y);
    else slide(d, y, 0, 380, 'cubic-bezier(.3,1.55,.5,1)').finished.then(x => x.cancel(), () => {});
  };
  d.addEventListener('touchend', end); d.addEventListener('touchcancel', end);
  // A box low in the sheet goes to its top, so the keyboard does not cover it.
  d.addEventListener('focusin', e => {
    if (!e.target.matches('input[type=text]')) return;
    const up = () => { if (!e.target.isConnected || document.activeElement !== e.target || e.target.getBoundingClientRect().bottom < innerHeight * .45) return; d.classList.add('typing'); d.scrollTop += (e.target.closest('label') || e.target).getBoundingClientRect().top - d.getBoundingClientRect().top - 12; };
    up(); setTimeout(up, 350);
  });
  return d;
}

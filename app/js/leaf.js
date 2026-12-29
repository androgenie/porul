// The wet leaf behind the word. It is drawn from the word itself, so a word always gets the same leaf.
const f = n => n.toFixed(1);
export function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return () => { h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0; h = h + 0x6D2B79F5 >>> 0; return (h >>> 8) / 16777216; };
}
export const beadAt = (x, y, r) => `<span class="bead" style="left:${f(x)}px;top:${f(y)}px;width:${f(r)}px;height:${f(r)}px"></span>`;

/** Fills el. W, H: size of the leaf. Y: where the vein passes under the word. right: where the word ends. */
export function drawLeaf(el, word, W, H, Y, season, right = 0) {
  const R = seeded(word), s = W / 390, bend = 4 + R() * 12, lift = Math.min(44 + R() * 26, Y * 0.45);
  const p0 = [-12, Y + 2], p1 = [210 * s, Y + bend], p2 = [W + 14, Y - lift];
  const at = t => [0, 1].map(k => (1 - t) ** 2 * p0[k] + 2 * t * (1 - t) * p1[k] + t * t * p2[k]);
  const rib = `M${p0.map(f)} Q${p1.map(f)} ${p2.map(f)}`, n = Math.round((7 + Math.floor(R() * 3)) * Math.max(1, s * 0.8));
  let veins = '';
  for (let i = 0; i < n; i++) {
    const [x, y] = at((i + 0.25 + R() * 0.4) / n), up = 70 + R() * 34, down = 60 + R() * 30;
    veins += `M${f(x)} ${f(y)}Q${f(x + up * 0.42)} ${f(y * 0.62)} ${f(x + up)} -6M${f(x)} ${f(y)}Q${f(x + down * 0.62)} ${f(y + 22)} ${f(x + down)} ${f(H + 8)}`;
  }
  // drops keep clear of the word and of the line under it
  const spots = [[W * 0.2 + R() * 70, 16 + R() * 14, 6 + R() * 3], [W * 0.46 + R() * 60, 12 + R() * 20, 9 + R() * 5], [W * 0.67 + R() * 40, 18 + R() * 12, 5 + R() * 3],
    [W - 118 + R() * 24, Y + 26 + R() * 12, 7 + R() * 4], [W - 78 + R() * 28, Y + 10 + R() * 14, 11 + R() * 5]];
  if (season === 'mist') for (let i = 0; i < 16; i++) spots.push([W * 0.16 + R() * W * 0.66, 6 + R() * 40, 2.5 + R() * 2], [W * 0.62 + R() * W * 0.32, Y + 14 + R() * (H - Y - 50), 2.5 + R() * 2]);
  const drops = season === 'sun' ? spots.slice(4) : spots;
  const edge = `M0 0H${f(W)}V${f(H - 92)}C${f(W - 1)} ${f(H - 34)} ${f(W - 52 * s)} ${f(H - 4)} ${f(246 * s)} ${f(H - 8)}C${f(160 * s)} ${f(H - 12)} ${f(74 * s)} ${f(H - 30)} 0 ${f(H - 10)}Z`;
  const before = el.querySelector('.roll'), now = before?.getAnimations()[0]?.currentTime;
  el.innerHTML = `<div class="blade" style="clip-path:path('${edge}')"><svg width="${f(W)}" height="${f(H)}" fill="none" stroke-linecap="round"><path class="veins" d="${veins}"/><path class="rib" d="${rib}"/></svg></div>`
    + drops.map(d => beadAt(...d)).join('') + `<span class="bead roll" style="offset-path:path('${rib}');offset-distance:${right > at(0.88)[0] - 16 ? 95.5 : 88}%"></span>`;
  if (!before) return;
  // drawn again (a new size, or a font that has just arrived): the drop goes on from where it was, or stays at rest
  const drop = el.querySelector('.roll');
  if (now === undefined || now === null) drop.style.animation = 'none';
  else { const a = drop.getAnimations()[0]; if (a) a.currentTime = now; }
}
export function rollAgain(el) {
  const d = el.querySelector('.roll');
  if (!d) return;
  d.style.animation = 'none'; void d.offsetWidth; d.style.animation = '';
}

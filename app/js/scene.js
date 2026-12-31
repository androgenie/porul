// The season on Home. Long under a guru, short under a laghu, like the word itself.
import { seeded, beadAt } from './leaf.js';
const f = n => n.toFixed(1);

/** Kerala's year: June to November rain, December to February mist, March to May sun. */
export const seasonOf = (d = new Date()) => { const m = d.getMonth(); return m >= 5 && m <= 10 ? 'rain' : m >= 2 && m <= 4 ? 'sun' : 'mist'; };

/**
 * The Western Ghats behind the word: a long ridge over a guru, a small hill over a laghu. The nearer range is lower.
 * Shapes only, drawn once; nothing here moves.
 */
function hills(R, weights) {
  const n = weights.length, w = 400 / n;
  return [0, 1].map(near => {
    let d = `M-20 200V${f(150 - R() * 10)}`;
    [...weights].forEach((x, c) => {
      const top = (x === 'G' ? 52 : 92) + near * 44 + R() * 14, a = c * w, long = x === 'G', valley = 142 + near * 18 + R() * 8, k = near ? w * .22 : 0;
      d += long ? `C${f(a + w * .1 + k)} ${f(valley - 16)} ${f(a + w * .2 + k)} ${f(top + 6)} ${f(a + w * .38 + k)} ${f(top)}S${f(a + w * .72 + k)} ${f(top + 26)} ${f(a + w + k)} ${f(valley)}`
        : `C${f(a + w * .3 + k)} ${f(valley)} ${f(a + w * .36 + k)} ${f(top)} ${f(a + w * .5 + k)} ${f(top)}S${f(a + w * .76 + k)} ${f(valley)} ${f(a + w + k)} ${f(valley)}`;
    });
    return `<svg class="hills ${near ? 'front' : 'back'}" viewBox="0 0 400 200" preserveAspectRatio="none"><path d="${d}L440 200Z"/></svg>`;
  });
}

/**
 * A strip of fog as a picture: cloudy noise drawn out sideways, whose right edge meets its left, so it can drift for ever.
 * It is painted once and then only moved, which costs the phone nothing. thin: how much clear air there is between the wisps.
 */
const FOG_W = 160, FOG_H = 48, fogs = new Map();
function fog(seed, thin) {
  if (fogs.has(seed)) return fogs.get(seed);
  const R = seeded('fog' + seed), T = Float32Array.from({ length: 4096 }, R), soft = t => t * t * (3 - 2 * t);
  const noise = (x, y, across, k) => {                      // across: how many cells before it repeats
    const xi = Math.floor(x), yi = Math.floor(y), u = soft(x - xi), v = soft(y - yi), a = (xi % across + across) % across, b = (a + 1) % across;
    const at = (i, j) => T[(i * 73 + (j + 40) * 179 + k * 977) & 4095];
    return (at(a, yi) * (1 - u) + at(b, yi) * u) * (1 - v) + (at(a, yi + 1) * (1 - u) + at(b, yi + 1) * u) * v;
  };
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = FOG_W; c.height = FOG_H;
  const im = g.createImageData(FOG_W, FOG_H);
  const tops = Array.from({ length: FOG_W }, (_, x) => (noise(x / FOG_W * 5, 1.5, 5, 9) * .7 + noise(x / FOG_W * 13, 2.5, 13, 11) * .3) * .5);      // an uneven upper edge
  for (let y = 0, p = 0; y < FOG_H; y++) {
    for (let x = 0; x < FOG_W; x++, p += 4) {
      const X = x / FOG_W, Y = y / FOG_H, bend = noise(X * 3, Y * 1.4, 3, 7) * 1.1;            // the noise bends itself, which makes it curl
      const edge = soft(Math.max(0, Math.min(1, (Y - tops[x]) / .4))) * soft(Math.min(1, (1 - Y) / .3));
      if (!edge) continue;
      let n = 0, w = .54;
      for (let o = 0, q = 4; o < 4; o++, q *= 2, w *= .4) n += w * noise(X * q + bend, Y * q * .42 + bend * .7, q, o);
      im.data[p] = 229; im.data[p + 1] = 245; im.data[p + 2] = 238;
      im.data[p + 3] = 255 * edge * soft(Math.max(0, Math.min(1, (n - thin) / .5)));
    }
  }
  g.putImageData(im, 0, 0);
  const url = c.toDataURL();
  fogs.set(seed, url); return url;
}

/** el: the sky behind the word. tiles: one element for each aksharam; the rain that belongs to a tile falls on that tile. */
export function drawScene(el, season, word, weights, tiles) {
  const R = seeded(word + season), W = 100 / weights.length, wait = s => `animation-delay:${(-R() * s).toFixed(2)}s`;
  const [far, near] = hills(seeded(word), weights), drift = (name, seed, thin) => `<i class="fog ${name}"><b style="background-image:url(${fog(seed, thin)})"></b></i>`;
  // mist lies in layers: behind the hills, between them, and in the valley in front; the nearer, the faster
  let out = season === 'mist' ? drift('high', 1, .3) + far + drift('mid', 2, .2) + near + drift('low', 3, .16) : (season === 'sun' ? '<i class="sun-glow"></i>' : '') + far + near;
  if (season === 'rain') for (let i = 0; i < 16; i++) out += `<i class="far-drop" style="left:${f((i + R()) * 6.25)}%;height:${f(16 + R() * 20)}px;opacity:${(0.16 + R() * 0.2).toFixed(2)};${wait(3)}"></i>`;
  [...weights].forEach((w, c) => {
    const long = w === 'G';
    if (season === 'rain') {
      const n = 5, lanes = Array.from({ length: n }, (_, i) => {
        const time = `animation-duration:${(1.9 + R() * 0.9).toFixed(2)}s;${wait(2.8)}`, left = f((i + 0.25 + R() * 0.5) * 92 / n + 4);
        return `<span class="lane" style="left:${left}%"><i class="drop" style="height:${long ? 58 : 14}px;opacity:${(0.55 + R() * 0.4).toFixed(2)};${time}"></i><i class="splash${long ? ' wide' : ''}" style="${time}"></i></span>`;
      }).join('');
      tiles[c].insertAdjacentHTML('beforeend', `<span class="lanes">${lanes}</span>`);
    }
    if (season === 'sun') {
      for (let i = 0; i < 3; i++) out += `<i class="shaft" style="left:${f(c * W + (i + 0.1 + R() * 0.6) * W / 3)}%;width:${f(26 + R() * R() * 70)}px;height:${f(long ? 86 + R() * 14 : 36 + R() * 12)}%;animation-duration:${f(6 + R() * 6)}s;${wait(8)}"></i>`;
      for (let i = 0; i < 4; i++) out += `<i class="mote" style="left:${f(c * W + R() * W)}%;top:${f(60 + R() * 130)}px;animation-duration:${f(9 + R() * 8)}s;${wait(16)}"></i>`;
      tiles[c].insertAdjacentHTML('beforeend', `<span class="dapple" style="left:${f(8 + R() * 50)}%;top:${f(R() * 40)}%;animation-duration:${f(7 + R() * 5)}s;${wait(8)}"></span>`);
    }
  });
  el.className = 'sky ' + season;
  el.innerHTML = out;
}
/** Dew on a tile, in the misty months. */
export function dew(word, i, w, h) {
  const R = seeded(word + i);
  return Array.from({ length: 5 }, () => beadAt(8 + R() * (w - 20), R() < 0.6 ? 5 + R() * 12 : h - 18 + R() * 8, 3 + R() * 3.5)).join('')
    + `<span class="bead slide" style="left:${f(w * (R() < 0.5 ? 0.1 + R() * 0.08 : 0.82 + R() * 0.06))}px;top:10px;width:6px;height:6px;animation-delay:${f(1.5 + i * 2.6 + R())}s"></span>`;
}

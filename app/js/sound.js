// The sound of the rhythm in the shloka pad, made by the device itself: no files, so it works offline.
// Laghu is the lower note and short; guru is one step of the scale higher (Libin). Wood rings through a guru, a tap leaves its length silent.
const STEP = 9 / 8;
let ctx, noise;
const hiss = c => { if (noise) return noise; noise = c.createBuffer(1, c.sampleRate * .1, c.sampleRate); const d = noise.getChannelData(0); let x = 7; for (let i = 0; i < d.length; i++) d[i] = (x = x * 16807 % 2147483647) / 1073741823.5 - 1; return noise; };

function ring(c, out, at, f, vol, rise, len) {
  const o = c.createOscillator(), g = c.createGain(), end = at + rise + len * 1.6;
  o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + rise); g.gain.setTargetAtTime(0, at + rise, len / 3.2); g.gain.linearRampToValueAtTime(0, end);
  o.connect(g).connect(out); o.start(at); o.stop(end);
}
function thud(c, out, at) {
  const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
  s.buffer = hiss(c); b.type = 'lowpass'; b.frequency.value = 1000;
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.45, at + .004); g.gain.exponentialRampToValueAtTime(.0004, at + .04);
  s.connect(b).connect(g).connect(out); s.start(at); s.stop(at + .05);
}
const taps = {};
/** One clean knock that only dies away: no noise in it, so it cannot waver. */
function tap(c, out, at, f, fade) {
  if (!taps[f]) {
    const sr = c.sampleRate, N = Math.floor(sr * fade * 8), b = c.createBuffer(1, N, sr), d = b.getChannelData(0); let top = 0;
    for (let i = 0; i < N; i++) { const t = i / sr, w = 2 * Math.PI * f * t; d[i] = (1 - Math.exp(-t / .0055)) * (Math.sin(w) * Math.exp(-t / fade) + .26 * Math.sin(2 * w) * Math.exp(-t / (fade * .5))) * Math.min(1, (N - i) / (sr * .01)); top = Math.max(top, Math.abs(d[i])); }
    for (let i = 0; i < N; i++) d[i] *= .82 / top;
    taps[f] = b;
  }
  const s = c.createBufferSource(); s.buffer = taps[f]; s.connect(out); s.start(at);
}
/** note(context, output, time, seconds the aksharam lasts) */
const NOTES = {
  wood: { L: (c, o, t) => { ring(c, o, t, 370, .48, .006, .09); ring(c, o, t, 740, .06, .006, .045); thud(c, o, t); },
    G: (c, o, t, s) => { ring(c, o, t, 370 * STEP, .52, .006, s * .55); ring(c, o, t, 740 * STEP, .08, .006, s * .275); thud(c, o, t); } },
  tap: { L: (c, o, t) => tap(c, o, t, 208, .038), G: (c, o, t) => tap(c, o, t, 208 * STEP, .055) },
};

/** Call from a tap. Gives true once sound can be heard, false when the device does not allow it. */
export async function ready() {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 500))]);
    return ctx.state === 'running';
  } catch { return false; }
}
/** Sets every note at once on the sound clock. notes: [{ w, at, len }] in seconds. Returns { now(), stop() }; the lights follow now(). */
export function sequence(kind, notes) {
  const out = ctx.createGain(), start = ctx.currentTime + .1, lag = ctx.outputLatency || 0; out.connect(ctx.destination);
  for (const n of notes) (NOTES[kind] || NOTES.wood)[n.w === 'G' ? 'G' : 'L'](ctx, out, start + n.at, n.len);
  return { now: () => ctx.currentTime - lag - start, stop: () => { out.gain.value = 0; out.disconnect(); } };
}
/** Laghu, then guru: to hear what a sound is like. */
export const sample = async kind => { if (await ready()) sequence(kind, [{ w: 'L', at: 0, len: .21 }, { w: 'G', at: .21, len: .42 }]); };

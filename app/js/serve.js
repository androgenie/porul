import { Dictionary } from './dictionary.js';

/** Answers calls on a port: the worker's own scope, or a MessageChannel when no worker can start. */
export function serve(port) {
  const base = new URL('../data/', import.meta.url);
  const read = async path => {
    const r = await fetch(new URL(path, base));
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return r.text();
  };
  const dict = new Dictionary(read, p => port.postMessage({ progress: p }));
  const t0 = performance.now(), times = {};
  const mark = (name, from) => { times[name] = Math.round(performance.now() - from); };
  let early;
  const first = new Promise(r => { early = r; });
  const opened = dict.open(() => { mark('first', t0); early(); port.postMessage({ early: true }); });
  opened.then(early, early);
  opened.then(async () => {
    mark('open', t0);
    port.postMessage({ ready: true });
    // The slower lists, a slice at a time, so a search or a word page asked for meanwhile is answered in between.
    const pause = ms => new Promise(r => setTimeout(r, ms));
    for (const name of ['manglish', 'english', 'spellings', 'find', 'rhythm']) {
      await pause(30);
      let t = performance.now(), spent = 0;
      try {
        if (name === 'english') await dict.openEnglish();
        else while (!dict.engine.work(name)) { spent += performance.now() - t; await pause(0); t = performance.now(); }
      } catch { /* tried again when it is needed */ }
      times[name] = Math.round(spent + performance.now() - t);
    }
  }, error => port.postMessage({ failed: String(error?.message || error) }));
  const calls = {
    search: t => dict.search(t), gloss: w => dict.gloss(w), englishGloss: w => dict.englishGloss(w),
    find: f => dict.find(f), fitting: s => dict.fitting(s), known: list => list.map(k => dict.engine.isWord(k)), page: w => dict.page(w), english: w => dict.english(w), groups: (ids, own) => dict.groups(ids, new Set(own)), times: () => times,
  };
  port.onmessage = async ({ data: { id, call, args } }) => {
    try { await (call === 'search' || call === 'gloss' ? first : opened); if (!dict.engine) await opened; port.postMessage({ id, ok: await calls[call](...args) }); } catch (error) { port.postMessage({ id, error: String(error?.message || error) }); }
  };
}

// Writes app/js/daily.js: the words of the day with a short meaning, so Home can show one before the dictionaries open.
// The words are chosen by hand in tools/daily-words.txt.  Run after a data change: node tools/daily.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { Dictionary } from '../app/js/dictionary.js';
const here = p => new URL(p, import.meta.url);
const d = await new Dictionary(p => readFile(here('../app/data/' + p), 'utf8')).open();
// whole comma pieces, as many as fit on two lines
const brief = t => t.split(/[.;(]/)[0].trim().split(/,\s*/).filter(Boolean).reduce((a, b) => !a ? b : (a + ', ' + b).length <= 52 ? a + ', ' + b : a, '');
const rows = [], bad = [];
for (const line of readFileSync(here('./daily-words.txt'), 'utf8').split('\n')) {
  const [word, meaning] = line.split('#')[0].split('=').map(s => s.trim());
  if (!word) continue;
  const i = d.engine.id.get(word), a = i === undefined ? [] : d.engine.aksharas(i);
  if (!a.length || a.length < 2 || a.length > 4) { bad.push(word + ' ' + a.length); continue; }
  const p = await d.page(word), all = p.sections.flatMap(s => (s.entries || []).flatMap(e => e.items.filter(x => x.kind === 'd').map(x => ({ s: s.source, t: x.parts.map(q => q[0]).join('') }))));
  const m = meaning ? all.find(x => x.t.includes(meaning)) : all.find(x => x.s === 'datuk') || all[0];
  if (!m) { bad.push(word + ' (meaning)'); continue; }
  rows.push([word, meaning || brief(m.t), m.s, a, d.engine.weights(i).replace(/E/g, 'L')]);
}
if (bad.length) console.error('Left out:', bad.join(', '));
if (process.argv[2] === '-n') for (const r of rows) console.log(r[0], '|', r[1], '|', r[2][0]);
else writeFileSync(here('../app/js/daily.js'), '// Written by tools/daily.mjs. Do not edit; change tools/daily-words.txt\n// word, meaning, dictionary, aksharams, laghu and guru\nexport const DAILY = [\n' + rows.map(r => '  ' + JSON.stringify(r)).join(',\n') + ',\n];\n');
console.log(rows.length, 'words');

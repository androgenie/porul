# Data format (version 1)

Written by `tools/build.py` into `app/data/`. `manifest.json` holds the counts and shard sizes; read it first.

## Word lists: `<source>/words.txt`
One searchable form per line, in dictionary order, tab separated. Empty columns at the end are left off.

| Column | Meaning |
|---|---|
| 1 | The form, in the source's own spelling |
| 2 | Match key, only when it differs from column 1 |
| 3 | Entry numbers in base 36, separated by spaces. Empty for ekkurup |
| 4 | Flags: `n` noun, `a` adjective, `v` verb, `i` indeclinable or adverb, `p` pronoun, `+` form worked out from a bracket or an ending such as -ത്വം |

**The same word in two sources has the same key.** The app joins sources on the key. The rules are in `key()` in `tools/common.py`.

## How common a word is: `<source>/usage.txt`
Used only to order results.
- **Sabdatharavali and Datuk:** match key, tab, number of entries whose meanings use the word. The word may come from any of the three lists
- **ekkurup:** one number for each line of `words.txt`: how many groups the word is in

## Entries: `sabdatharavali/entries/NNN.json`, `datuk/entries/NNN.json`
Entry number n is in file `floor(n / shard)`, position `n % shard`.

| Field | Meaning |
|---|---|
| `h` | Headword as printed, for display |
| `w` | Searchable words, when they differ from `h` |
| `d` | Meanings in order. **Sabdatharavali:** `[kind, text, poem source]`, kind `d` meaning, `x` explanation, `p` poem with line breaks. **Datuk:** `[label, text, [opposites]]` |
| `s` | Synonyms (Sabdatharavali) |
| `g` | `adj.` (Sabdatharavali) |
| `n` | Homograph number (Datuk) |
| `o`, `i` | Origin and note (Datuk) |

## Kurup groups: `ekkurup/groups/NNN.json`

| Field | Meaning |
|---|---|
| `x` | `[[English head, part of speech, [English synonyms]], ...]`. More than one when identical groups were joined |
| `m` | Members: line numbers in `ekkurup/words.txt`, base 36, from 0 |
| `c` | Groups above 100 words only: show this many first |
| `l` | 1 = a list of kinds (every plant), not synonyms |
| `r` | See also, another English head |

- `ekkurup/links/NNN.txt`: line `i % linkShard` of file `floor(i / linkShard)` lists the groups of word i, best first
- `ekkurup/english.txt`: English word, groups it heads, groups it only appears in

Groups of 100 words or fewer keep the source's order. Larger ones are re-ordered.

## Rules for the app
- Entry numbers change when a source changes. **Save favourites by word, never by number**
- `ു്` stays visible in Sabdatharavali forms. A plain ് there does not prove a true final consonant: 607 headwords have it, spread over every file, and many are ordinary words such as അകിട്

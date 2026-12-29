# Data quality report

Written by `tools/build.py`. Do not edit by hand.

## Every raw entry accounted for

| | Raw | Kept | Split | Merged | Rejected | Total |
|---|---|---|---|---|---|---|
| Sabdatharavali | 55,653 | 52,825 | 2,807 | 21 | 0 | 55,653 ✓ |
| Datuk | 83,610 | 80,607 | 2,972 | 31 | 0 | 83,610 ✓ |
| E.K. Kurup groups | 35,245 | 34,624 | 0 | 620 | 1 | 35,245 ✓ |

- **Kept:** one entry, one word. **Split:** one entry that can be found under several words. **Merged:** joined to another entry of the same source, nothing lost
- The fate of each entry is in `ledger-*.tsv.gz`
- Sabdatharavali merges: exact repeat of another entry: 11; blank headword: text continues the entry before: 10
- Datuk merges: exact repeat of another entry: 31

### Kurup words

| | Count |
|---|---|
| Raw terms | 1,018,055 |
| Terms added by splitting | 2,090 |
| Repeats inside a group | 418 |
| Terms rejected | 346 |
| Terms rejoined into a bracket list | 333 |
| Words of identical groups, stored once | 43,771 |
| Cross references | 17 |
| Word places in the app data | 975,260 ✓ adds up |

## Words in the app

| | Searchable forms | Different words | of them single words |
|---|---|---|---|
| Sabdatharavali | 56,987 | 56,975 | 56,840 |
| Datuk | 82,167 | 82,162 | 82,106 |
| E.K. Kurup | 261,190 | 261,086 | 182,115 |
| **All three together** | | **312,605** | **233,455** |

### The same word across sources (single words)

| | Words |
|---|---|
| In all three | 21,753 |
| Sabdatharavali and Datuk only | 8,491 |
| Sabdatharavali and Kurup only | 8,899 |
| Datuk and Kurup only | 26,710 |
| Only Sabdatharavali | 17,697 |
| Only Datuk | 25,152 |
| Only Kurup | 124,753 |

Another **1,599** words are in both Sabdatharavali and Datuk but spelled differently, such as ചതുർദ്ദശരത്നങ്ങൾ / ചതുർദശരത്നങ്ങൾ, ഉൽകൃഷ്ട / ഉത്കൃഷ്ട, ത്വൿപത്രം / ത്വക്പത്രം, വർഗ്ഗശഃ / വർഗശഃ, അനദ്ധ്യയന / അനധ്യയന, അലംകരണം / അലങ്കരണം. They stay separate entries. The app shows them on one page (`looseKey()` in `app/js/text.js`).

## Repairs

- **Datuk, lost ്രേ ്രോ ്രൈ:** 388 headwords restored. Evidence: both 173, spelling 140, order 53, doubt 16, manual 5, other forms 1. List: `datuk-restored-vowels.tsv`
- **Datuk, other letters** (ഹ്ന, misplaced signs, ്ര്യ, visarga, stray spaces): 186 headwords. List: `datuk-repaired-letters.tsv`
- **Datuk opposites** marked with x stored separately: 51
- **Decided by hand:** 268 headwords. List: `manual-decisions.tsv`
- **Kurup:** 2,065 items split at a full stop, 1,307 missing spaces added

## Left for review

- 78 headword parts whose reading is unclear. The printed headword still shows them; only the extra search form is missing. `headwords-unresolved.tsv`
- 0 headwords with letters that do not combine properly. `headwords-odd-spelling.tsv`
- 346 Kurup items rejected. `kurup-rejected.tsv`

## Oversized Kurup groups

508 groups have more than 100 words after identical groups were joined. No word was removed. Likely synonyms are placed first and 12 groups are marked as a list of kinds (such as every plant under "plant").

| English head | Words | Judged as | Shown first | First words |
|---|---|---|---|---|
| plant | 4,554 | list of kinds | 20 | ശസ്യം, സസ്യം, കായ്കറി, ചെടി, മൂലി, നാകു, ഇളംചെടി |
| tree | 2,751 | list of kinds | 53 | വനി, ദാരു, ഭൂരുഹം, വൃക്ഷം, അംഘ്രിപം, അംഹ്രിപം, വാന്യം |
| bird | 1,953 | list of kinds | 60 | കിളി, പക്ഷി, വി, ഖഗം, പതത്രി, ദ്വിജം, ഫുകം |
| creeper | 734 | list of kinds | 20 | വല്ലി, ലത, വല്ലരി, പടരുന്ന ചെടി, വള്ളിച്ചെടി, വള്ളി, പടരുന്ന വള്ളിച്ചെടി |
| bug | 694 | list of kinds | 21 | കൃമി, ക്രിമി, ക്ഷുദ്രജീവി, ജീവാണു, പുഴു, മലജം, കൃകണം |
| sun | 640 | synonyms | 80 | മയൂഖം, സൂര്യൻ, ദ്യോതം, സൂര്യപ്രകാശം, സൂര്യരശ്മി, പ്രകാശരശ്മി, വെയിൽ |
| grass | 607 | list of kinds | 24 | ഉടം, തൃണം, തൃണ്യ, പുല്ല്, പുൽത്തകിടി, പുല്ക്കൊടി, പുൽ |
| fire | 543 | synonyms | 80 | അഗ്നി, ഉഷപൻ, തീ, തിയ്യ്, എരി, വഹ്നി, ദ്യു |
| beauty | 528 | synonyms | 68 | അതിസുന്ദരി, രൂപവതി, സുന്ദരി, അഴക്, സൗന്ദര്യധാമം, മായാമോഹിനി, ഏഴഴകുള്ളവൾ |
| snake | 518 | synonyms | 80 | ഉരഗം, സർപ്പം, ഉരംഗം, ഉരംഗമം, നാഗം, പന്നഗം, അഗം |
| moon | 487 | synonyms | 80 | നിലാമതി, ഇന്ദു, അമ്പിളി, ഉഡുപതി, ഉഡുപൻ, ഗോ, ഉഷ്ണേതരാംശു |
| creator | 447 | synonyms | 76 | ദൈവം, ഈശ്വരൻ, സ്രഷ്ടാവ്, പരൻ, ഭഗവാൻ, കർത്താവ്, സൃഷ്ടികർത്താവ് |
| king | 400 | synonyms | 80 | രാജാവ്, ഭരണാധിപതി, അധിപൻ, കൊറ്റവൻ, ഭരണാധിപൻ, അധീശൻ, രാജൻ |
| retainer | 331 | synonyms | 80 | ഭൃത്യൻ, വിഭു, പരിചാരകൻ, കർമ്മഭൃത്ത്, ചേവകൻ, വേലക്കാരൻ, സേവകൻ |

## Compared with the planning trial (Datuk only unless noted)

| | Trial | Now |
|---|---|---|
| Words | 76,375 | 82,106 |
| Second akshara ത്ത | 1,139 | 1,228 |
| Second akshara ക്ഷ | 801 | 857 |
| Second akshara ല്ല | 568 | 631 |
| Second akshara exactly ക്ഷി | 163 | 177 |
| ക്ഷ with – ∪ – | 81 | 87 |
| Ending ന്ദനം | 49 | 49 |
| Ending മാല | 49 | 56 |
| ക്ഷ second and നം ending | 20 | 24 |
| ക്ഷ second, Sabdatharavali and Datuk | 1,098 | 1,148 |
| ക്ഷ second, all three | 2,201 | 2,217 |

The repairs and split headwords explain the rises. Before, a line such as അസമത, -ത്വം counted as one word.

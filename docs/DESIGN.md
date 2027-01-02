# Design

Chosen by Libin on 24 December 2026 (Round 3). Name: **പൊരുൾ (Porul)**, for stores "Porul: Malayalam Dictionary".

## Principles
- A regular dictionary first. The word page shows meanings, not prasam or rhythm. Those belong in Find words
- The word is ordinary text, so any length works. No tiles on the word page
- Write "aksharam" and "aksharams" in English text, not "akshara"

## The parts
| Part | What it does | Code |
|---|---|---|
| Leaf | The word rests on the main vein of a wet leaf. The leaf is drawn from the word, so a word always has the same one. One drop rolls along the vein when the page opens, or when the leaf is tapped | `leaf.js` |
| Word size | One line from 54 to 34 px, then two lines broken where two words join (`breakAt`), then at an aksharam | `fitLeaf` in `app.js` |
| Dictionaries | Folding sections. The first is open, short ones open too, and the person's choice is remembered for each dictionary. A dictionary without the word is not shown | `book` in `app.js` |
| Home | Word of the day on tiles, 2 to 4 aksharams, from `tools/daily-words.txt` | `daily.js`, `tools/daily.mjs` |
| Season | June to November rain, December to February mist, March to May sun. Everything is long over a guru and short over a laghu: the hills, the rain, the light. Rain falls on the tile it belongs to and splashes there. Mist is three strips of fog, painted once from noise (`fog`), drifting at different speeds behind, between and in front of the hills, whose tops rise out of it. Only the hills follow the word in mist | `scene.js` |
| Tiles move | An aksharam lands on its tile; when the number of tiles changes they slide to their new places. Nothing waits for it | `motion.js`, `find.js` |
| Rhythm | താളം കാണുക in the pad: the light goes through the shloka in time, laghu one matra, guru two, one matra of rest at a yati and at the end of a line. `MATRA` in `motion.js` is the speed | `recite` in `motion.js`, `pad.js` |
| Sound of the rhythm | Off until the speaker beside താളം കാണുക is tapped, then remembered. Two sounds, chosen in Settings: wood (default) and a finger tap. Made by the device, no files. Laghu is the lower note, guru one step higher and longer. The notes are set on the sound clock at once and the lights follow; if the device allows no sound, the lights go alone | `sound.js`, `recite` in `motion.js` |
| Find words | Aksharam boxes on tiles, with laghu ∪ or guru – under each. The second box is the prasam search; close letters are buttons with counts above the words, several can be on at once; the row shows the nearest three and up to three others that are on, and the rest are in a sheet, so that the words stay in sight (Libin). What is asked is repeated in words, each removable. Everything else is in the sheet "കൂടുതൽ വഴികൾ" | `find.js` |
| Sheets | Slide up from the bottom with a small bounce; pull down, ×, the dark area or Back closes them (`sheet.js`, `hold` in `app.js`). The gold button always shows how many words match. Gold in both themes | `find.js` |
| Shloka pad | Four lines read as they are written: metre on the band, laghu ∪ and guru – under each aksharam, prasam in gold (close letters in lighter gold; when there are several prasams each name is a button that leaves only its own letters in gold, Libin's choice C), the breaking aksharam boxed. A yellow bar is a yati, a dotted one a yati inside a written word. One row for each part between pauses, all four lines in one letter size | `pad.js`, `verse.js`, `metres.js`, `slot.js` |
| List of metres | Tap the metre's name. Names grouped by the aksharams in a line, with a search box (Malayalam, English or Manglish) and a row of lengths; metres already used come first. A tap on a name opens its rhythm and definition, and ഇതിൽ എഴുതുക chooses it. Tabs for Sanskrit and Malayalam. A Malayalam metre shows a usual rhythm and an example couplet, since its definition is not in the metre itself | `metre-list.js`, `metres.js` |
| Paste box | ശ്ലോകം ഒട്ടിക്കുക, above the lines on an empty pad and below them otherwise. Four lines go in as they are. Fewer, or more, are divided by the metre, also inside a word (a hyphen is added); breaks that were pasted are kept as line ends. No metre: the person divides it in the box, and two or four lines are then taken as they are. A paste into an empty first line works the same way | `arrange.js`, `pasteSheet` in `pad.js` |
| Couplets | The same page, titled ശ്ലോകം/ഈരടി, takes both (Libin). An empty pad has four lines; once the metre is Malayalam, + ഈരടി കൂടി adds two more, without limit. The lines of a couplet stand together, a thin tick ends each gana, and a gold curve with a bar under it is a laghu sung long. The rhythm plays it long. Prasam is looked for in each couplet. A couplet in another metre of the കാകളി family has its name above it | `couplet.js`, `pad.js` |
| A second metre | A button under the name, such as വസന്തതിലകവുമാകാം, 5 അക്ഷരം തെറ്റുന്നു. A tap chooses it for this draft | `recognise` in `verse.js`, `drawBand` in `pad.js` |
| New, and clearing a line | പുതിയത് stands at the top beside കരടുകൾ, and only when something is written. There is no button that clears the page: പുതിയത് keeps the old draft. × in the line being written empties that line; it can be taken back for eight seconds, with weights set by hand (Libin) | `pad.js` |
| Pasting couplets | One box for both. Any number of couplets is taken; a line that holds a whole couplet is divided; a heading is left out. It asks ശ്ലോകം or ഈരടി only when there are more than four lines and no metre fits | `arrange.js` |
| Line editor | One line at a time. It goes to the top of the screen, because the keyboard may cover the lower half without telling the page. Closed by ശരി, a tap outside, Back, Esc or Enter in line 4 | `pad.js` |
| App icon | The aksharam പൊ on a tile, with one golden drop | `tools/icons.py` |
| Search bar | At the bottom, near the thumb | `index.html` |

## Fonts
Manjari is the default. RIT TNJoy (compact), Anek Malayalam (modern script), RIT Rachana (traditional script), Ezhuthu (handwriting: only the word and the poems; meanings stay in Manjari). All OFL, licences in `app/fonts/`.
- Tried and left out: Noto Sans and Noto Serif Malayalam split ഷ്ട; Baloo Chettan 2 breaks every joined letter when the page is marked `lang="ml"`
- Anek splits ഷ്ണ and partly സ്ത്ര. Accepted as modern script
- Test any new font with `lang="ml"` on: അക്ഷരം വർണ്ണം ചന്ദ്രന്റെ ചതുഷ്ടയം കൃഷ്ണൻ സ്ത്രീ

## How the app runs
- `app.js` draws the screens. `client.js` talks to `worker.js`, which holds the dictionaries (`dictionary.js`, `engine.js`). Where no worker can start, the same code runs on the page
- Addresses: `/`, `/w/<word>`, `/en/<word>`, `/search/<text>`, `/find`, `/write`, `/saved`, `/settings`, `/about`. Cloudflare and `sw.js` answer all of them with `index.html`. Old `#/` links still work. The claude.ai preview uses the `#/` form: publish `index.html` as `tools/preview.py` writes it
- In search the magnifier becomes a back arrow, which returns to the screen before. × only clears the text. Esc also goes back
- Kept on the device by `store.js`: settings, saved words, shloka drafts, recent words, which dictionaries are open. Always by word, never by entry number
- Every label is in `strings.js`, in Malayalam and English

## Opening and offline use
- The two Malayalam word lists are fetched first, and search starts with them. Kurup's list follows; word pages, English and Find words wait for it (`Dictionary.open(early)`)
- `sw.js` keeps the app and word lists when it is installed, then takes the rest in the background. With the phone's data saver on, it waits for the button in Settings
- `offline.json` lists every file with its hash. **Run `python3 tools/offline.py` after any change in `app/`**; a test fails otherwise
- Files are stored by hash, so an update downloads only what changed. The old version stays whole until the new one is ready and the person opens it, or closes the app
- `device.js` is the screen's side: offline state, install button, new version. It does nothing in the claude.ai preview or without a service worker

## Website
Cloudflare Workers, files only (`wrangler.jsonc`, `app/_headers`). A push to `main` publishes. The address is porul.libinthathappilly.com, set in `routes`. The workers.dev address and preview addresses are off.

## Private preview on claude.ai
- Artifact pages do not serve `.tsv` files (error 415), so the word lists are `.txt`
- Publish the files of `app/` except the LICENSE and CREDITS files: 271 files. After that, send only what changed

## Measured (test machine, Chrome)
Simulated 8 Mbps connection, Round 4: first search 3.1 s (was 5.6), everything open 5.2 s, later openings 1.4 s (was 5.6), everything kept for offline use after 24 s.

Round 6: the search engine takes 166 MB (was 218), the whole browser page process about 374 MB (was 407). Aksharams are kept once and shared; loose spellings are kept by number.
The slow lists (Manglish, spellings, Find words, rhythm) are made in slices of 20 ms (`work()` in `engine.js`), so a word tapped right after opening does not wait for all of them.
A search 10 to 30 ms, a word page 30 to 80 ms. The About screen shows the opening times on the device in use.

## Messages and accessibility
- A page that did not open has a Try again button; a word that is not there leads to a search; lines stand in for meanings that take more than half a second
- A removed saved word can be put back. If the device refuses to keep a draft, the pad says so
- After a change of screen the focus goes to the new screen. axe-core finds nothing on any screen, in both themes
- Every screen fits at 360 px with the largest text, in all five fonts (a test checks this)

## Installing, sharing and wrong addresses
- **Offer to install** (`installSheet`, `offerSoon` in `app.js`; `way` in `device.js`; `timeToOffer` in `store.js`): on Home, 1.5 s after it opens, once the person has opened three words or come back on another day. "Not now", x, Back or pulling it down waits 7 days, then 30, then 90. Never again after installing. Settings has it at any time. iPhone and Firefox have no question of their own, so the sheet shows the steps
- A browser tab on an iPhone cannot know that the app is installed; the button ചെയ്തു (I have done it) tells it
- **404:** `404.html` is a copy of `index.html` made by `tools/offline.py`; the app shows a leaf with no meaning on it. `_redirects` lists the app's own addresses, everything else has status 404
- **Shared links** show `share/preview.jpg`. All links show the same picture and text, words too, because the site is only files. There is no `og:url` on purpose
- Not made, because nothing current needs them: Windows tile file, Safari pinned-tab icon, separate X image

## Words that fit, in the writing pad (1 Jan 2027, asked for by Libin)
Each aksharam of the word is a switch: tapped, it stays and is filled with a gold edge; the others have a dashed edge and change (Libin), and only real words with the letters that stay are listed. A word of up to five aksharams is looked for whole; in a longer one, often several words joined, only the part from the first to the last changing aksharam. ഏത് സ്വരവുമാകാം, off at first, keeps only the consonants of the kept letters (ക്ക◌: ക്ക, ക്കി, ക്കു); the vrittam still decides guru and laghu. Where nothing fits, the page says which one more letter would give words, and how many. "Only this part of the word" keeps the old way for a short joined word. Guru or laghu is not chosen here, since the vrittam decides it; how the present aksharam is read is folded away above the words, because it looked like a filter and below a long list nobody would find it. The list leaves out the word that already stands there.

The paste box is a sheet like the others, but on a touch screen it hangs from the top (`.sheet.high`), for the same reason as the line editor: on Libin's phone the keyboard covered it, in the preview and on the website (1 Jan 2027).
- **Close letters in the words that fit (Libin, 2 Jan 2027):** above the words, the same row and sheet as in Find words (`alike.js`), several at once, with the number of words that fit this place. They belong to the prasam letter; where the word does not hold it, to a single letter that is kept. With several letters kept and no prasam there is no row. The vowel and ം of a kept aksharam stay, unless any vowel is allowed. The letter with ം is not offered here, since it is no prasam

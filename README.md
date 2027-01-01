# പൊരുൾ (Porul)

A Malayalam dictionary for phone and web that works offline and can find words by their letters, sound and rhythm.

It also has a writing pad for shlokas and eeradis. It names the vrittam, shows where a line breaks it, suggests words that fit there, and finds the prasams: ദ്വിതീയാക്ഷരപ്രാസം, അഷ്ടപ്രാസം, ദ്വാദശപ്രാസം, ഷോഡശപ്രാസം and അന്ത്യപ്രാസം.

**Open it:** https://porul.libinthathappilly.com

| Home | A word | Find words | Writing |
|---|---|---|---|
| ![Home, with the word of the day](app/share/home.webp) | ![The page of a word](app/share/word.webp) | ![Words found by their letters and rhythm](app/share/find.webp) | ![A verse with its vrittam](app/share/write.webp) |

- **Three dictionaries at once:** Sabdatharavali, Datuk and E.K. Kurup, each kept separate and credited. Search in Malayalam, Manglish or English
- **Word finder:** by aksharam, prasam, laghu and guru, ending or synonym
- **Writing pad:** the vrittam and prasam appear as you write, and the aksharam that breaks the vrittam is marked, with words that fit in its place. Keep the letters you want and change the rest. A missing or extra aksharam is told as such, with the place where it can be put right, if there is one
- **Works without internet,** and saved words and drafts stay on the device

Made by Libin Thathappilly with Claude. The vrittam engine is our own work; its definitions follow A. R. Rajaraja Varma's Vrittamanjari.

## What is where

| Folder | What it holds |
|---|---|
| `app/` | The web app. `app/data/` is generated, do not edit it by hand |
| `app/js/` | Screens, worker and search engine, plain JavaScript modules. Rules: `docs/LANGUAGE-RULES.md`. Look and structure: `docs/DESIGN.md` |
| `app/fonts/` | Bundled fonts with their licences |
| `sources/` | Raw dictionary files, compressed, each with its licence and credits |
| `tools/` | Python scripts that turn `sources/` into `app/data/` |
| `tools/overrides/` | Corrections made by hand. Add new ones here |
| `docs/` | Data format, quality report, review lists |

## Build

```
pip install pyyaml
python3 tools/build.py                    # about 2 minutes
python3 tools/offline.py                  # after any change in app/: updates the offline file list
python3 -m http.server 8000 -d app        # then open http://localhost:8000
```

This repository holds the releases. The tests are run before each release and are not part of it; `tools/pictures.py` needs them, so it does not run from here.

The build gives identical files every time it runs on the same sources.

## Common jobs

- **Publish:** run `tools/offline.py`, then push to `main`. Cloudflare publishes the folder `app`
- **App icons and favicon:** `tools/icons.py`, then `tools/offline.py`
- **A new screen with its own address:** add it to `readRoute()` in `app/js/app.js`, to `app/_redirects`, and to `app/sitemap.xml` if it is for everyone
- **Correct a headword:** add a line to `tools/overrides/headwords.tsv`, build
- **Change the words of the day:** edit `tools/daily-words.txt`, run `node tools/daily.mjs`
- **Correct a Sanskrit word ending in a bare consonant:** edit `app/js/sanskrit-finals.js`
- **Replace the പ file from Sayahna:** put it into the zip in `sources/sabdatharavali/` under the same name, build

## Licences

**The app's own code:** Copyright (C) 2026 Libin Thathappilly. Porul is free software: you can redistribute it and change it under the terms of the GNU General Public License, version 3 or, at your option, any later version. It comes without any warranty. The full text is in [`LICENSE`](LICENSE). This covers `app/` without `app/data/` and `app/fonts/`, and `tools/` and `docs/`, except where a file quotes a dictionary or a poem.

**The GPL does not cover the dictionaries and the fonts.** Each keeps its own licence, and the files are kept apart for this reason.

| Source | Licence |
|---|---|
| ശബ്ദതാരാവലി, Sayahna Foundation | CC BY-SA 4.0 |
| Datuk corpus, Olam | ODbL 1.0 |
| E.K. Kurup corpus, Olam | CC BY-SA 4.0 |
| Manjari, Anek Malayalam, RIT TNJoy, RIT Rachana, Ezhuthu | SIL Open Font License 1.1 |

The dictionaries' full texts and credits are in `sources/*/` and are copied to `app/data/*/`. The fonts' licences are in `app/fonts/`.

# Language rules

Settled with Libin on 23 and 24 December 2026 (Round 2). **Principle: where A.R. Rajaraja Varma's books cover a case, they decide.** Code: `app/js/`.

## Laghu and guru (`metre.js`)

An aksharam is guru if it has a long vowel, ഐ or ഔ, or ം or ഃ, or if a koottaksharam follows. Otherwise it is laghu, apart from these cases:

| Case | Example | Weight | Basis |
|---|---|---|---|
| Final chillu | ശിവൻ ∪ –, കടൽ ∪ – | Guru | Vrittamanjari: ഷ്ണ in കൃഷ്ണൻ is guru because of ൻ |
| ൻ, ൺ, ൿ inside a word | പെൺകുട്ടി, പൂവൻകോഴി | Guru | Keralapanineeyam: only the middle chillus are absorbed |
| ർ, ൽ, ൾ before a doubled consonant or koottaksharam | മലർപ്പൊടി, കവിൾത്തടം | Guru | Both books |
| ർ, ൽ, ൾ within one word | ദർശനം, നൽകുക | Guru | Our reading: ർശ and ൽക are real conjuncts |
| ർ, ൽ, ൾ where two words join, single consonant next | മലർമാല, കവിൾവാർപ്പ്, കടൽനാക്ക് | **Light:** shown laghu, found by both filters | Vrittamanjari, Keralapanineeyam. Both filters because the join is found automatically |
| Samvruthokaram | അ-കി-ട് ∪ ∪ ∪ | An aksharam of its own, always laghu | Keralapanineeyam: samvrutham never becomes guru |
| Sanskrit word ending in a bare consonant | ബൃ-ഹത് ∪ –, ക-ദാ-ചിത് ∪ – – | The consonant closes the aksharam before it: guru | Keralapanineeyam: a Sanskrit final consonant takes no vowel. Vrittamanjari: a consonant alone is not an aksharam |
| Doubled spelling of the same words | മ-ന-സ്സ് ∪ – ∪, ജ-ഗ-ത്ത് ∪ – ∪ | Malayalam form with samvruthokaram | Vyakaranamitram lists വാക്കു, ജഗത്തു under samvrutham |

- The Sanskrit words are listed in `sanskrit-finals.js`, chosen by hand. Add or remove words there
- In a shloka a join is found in more places: see below. In Find words joins are found when both parts are dictionary words. Sanskrit first parts (പുനർ, ചതുർ, ഭഗവൽ, ബൃഹൽ) and prefixes (നിർ, ദുർ, ഉൽ, സൽ) are not joins

### In a shloka (`verse.js`, Round 5)
| Case | Reading | Basis |
|---|---|---|
| Short last aksharam of a line | May count as guru in lines 2 and 4. In lines 1 and 3 only in indravajra, upendravajra (so upajati) and vasantatilaka; elsewhere it fits, with a remark | Vrittamanjari, പരിഭാഷാപ്രകരണം |
| Final ർ ൽ ൾ of a word, single consonant next (വീട്ടിൽ പോയി) | Either. The book says light (ലീനം, laghu); poets, Libin among them, also use it firm. The metre decides | Keralapanineeyam p. 90, and Libin's shlokas |
| Short aksharam before a word that begins with a koottaksharam | Either | Vrittamanjari: firm in കല്പനപ്രകാരം, light in കല്പിച്ചപ്രകാരം |
| Final chillu or ം before a word that begins with a vowel | Either | Our reading: ശിവൻ അതിൽ may be said ശിവനതിൽ, കൊല്ലം അങ്ങൊരു കൊല്ലമങ്ങൊരു |
| ർ, ൽ, ൾ inside a joined word, single consonant next (മുകളിൽനിന്നു, കൈകൾതൻ, മട്ടരുൾചെയ്തു, മലർമെത്ത) | Either. The join is seen from the ending (-ിൽ, -കൾ, -ങ്ങൾ, -മാർ), or when what stands before it is a dictionary word, also with the last sound of an earlier word on it | Vrittamanjari's മലർമാല, and Libin's decision above. Asan needs it laghu in 23 places that were read as guru before (Session 2B) |
| Final യ്, ഴ് (കണ്ണായ്) | Closes the aksharam before it | Keralapanineeyam p. 89 counts യ and ഴ among the chillus |
| Hyphen at the end of a line | The word runs into the next line. A consonant without a vowel before it (ഹൃദ്-) closes the aksharam before it. Lines 1 and 2, 3 and 4 may join; 2 and 3 may not | Vrittamanjari |
| Pause (yati) inside a written word | Shown dotted, not as a mistake: a joined word cannot be told from a broken one | Vrittamanjari calls a broken word യതിഭംഗം |

**One-aksharam first words** (മുൾമരം, ഉൾഭാഗം): Keralapanineeyam p. 91 makes the chillu firm, and many now read it as guru; Round 2 had it light. Libin, 24 Dec 2026: accept both. Find words finds them with either filter, and the pad takes whichever the metre needs. The same for other joins such as മലർമാല.

### Metres without one pattern (Session 1, 24 Dec 2026)
- **Viyogini, pushpitagra:** lines 1 and 3 have one pattern, lines 2 and 4 another (`even` in `metres.js`)
- **ഇന്ദുവദന** (verse 140, ഭ ജ സ ന ഗ ഗ) and **കല്യാണി** (verse 342, ത ത ത ഗ ഗ) are metres of ഇരുപത്തിനാലുവൃത്തം with fixed ganas, so they are checked as Sanskrit ones (Session 2B)
- **Anushtup:** Vrittamanjari, verse 37. Aksharams 1 and 8 are free. Aksharams 2 to 4 may not be ന or സ in any line. Aksharams 5 to 7 are ജ in lines 2 and 4, and may not be ജ or സ in lines 1 and 3. ര after the first aksharam in lines 2 and 4 is "പതിവില്ല": shown as a remark, not a mistake
- **Mattebhavikreeditam:** Verse 233 puts one guru before shardulavikreeditam, so a line begins – –. The Sanskrit books (സഭരനമയലഗ) begin ∪ ∪; both are accepted, the book's first
- Eight aksharams alone may be the start of a longer line, so a longer metre that fits is named first

- **സ്തിമിത** (verse 345, ത ഭ യ ജ ല ല) and **അതിസ്തിമിത** (346): the metres of ഹരിനാമകീർത്തനം, says footnote 29. They stand among the Malayalam metres, but have fixed ganas and four lines, so they are checked as Sanskrit ones, as is **സമ്പുടിതം** (343). The last aksharam may be either, as in the book's own example
- **ഉപജാതി** also for lines of വംശസ്ഥം and ഇന്ദ്രവംശ together (verse 54)
- **സുമംഗല** (verse 101): the line of the definition goes ജ ത ജ ര, but the ganas it names, those given on page 80 and both lines quoted there are ജ ഭ ജ ര, so that is used (Libin, 31 Dec 2026)
- **മൃഗേന്ദ്രമുഖം** (ന ജ ജ ര ഗ), the metre of ആത്മോപദേശശതകം, is not in Vrittamanjari. The definition is Gangadasa's, from Chandomanjari, seen as a quotation on a website, not in print (Libin agreed, 31 Dec 2026)
- **അതിസമ്മത** (verse 344) is the same as മണികാഞ്ചി in its usual rhythm (footnote 28), and is called മണികാഞ്ചി
- Left out: സമാനിക, നാരാചിക, കബരി and വിതാനം, which also fit the rule of anushtup; വൃത്തം (230), whose name would be read as the word; the rest of the book's 264, hardly used

### Lines of one rhythm (Session 3A, 31 Dec 2026)
A Malayalam metre asks for little more than the count, so it fits nearly any shloka of 11, 12 or 14 aksharams. Rule (Libin): a metre may not claim a verse in a metre that Porul does not have; at most "ആകാം", when it is very close.
- **Three lines or more with the same laghus and gurus** (of four, one may slip), or lines 1, 3 and 2, 4: a Sanskrit metre. A Malayalam metre is then offered only as "ആകാം", and only when very close: at most one laghu a line is sung long, or, in തരംഗിണി, the matras fall into fours. മിശ്രകാകളി is never close, since it takes almost anything. Otherwise no name: സംസ്കൃതവൃത്തമാകാം, with the ganas
- **Only two lines, and alike:** "ആകാം" until more lines come. About 3 of 100 real couplets are so, among them രണ്ടു നാലു ദിനംകൊണ്ടൊരുത്തനെ
- **A Sanskrit metre that every line breaks** is treated in the same way: one aksharam wrong in each line gives "ആകാം", more gives no name
- **Not doubted:** a Malayalam metre in its own usual rhythm (`tune`), and a metre picked by hand
- മത്തേഭം printed in half lines (14 and 8 aksharams) is not called സ്തിമിത

Measured with the book's 212 patterns of eight aksharams or more that Porul did not have: 100 were given another name with no doubt, now 5. Four of these fit the rule of anushtup, one (രമണം, 133) is the usual rhythm of തരംഗിണി. In about 740 Malayalam couplets from a copy of Malayalam Wikisource, no right name was lost; 21 get "ആകാം" when read alone.

### Malayalam metres (`couplet.js`, Session 2, 25 Dec 2026)
Source: Vrittamanjari, ഭാഷാവൃത്തപ്രകരണം, verses 322 to 349. They go in couplets (ഈരടി); a poem has as many as the poet likes (rule 2).
- **Aksharams are counted, not matras.** A laghu may be sung long (rule 5), so a line with few matras is not wrong. It gets a gold mark, the curve with a bar under it. Only the number of aksharams can be wrong, and a guru among the five laghus of കളകാഞ്ചി and മണികാഞ്ചി
- **By matras:** തരംഗിണി, ഊനതരംഗിണി (verse 330) and മിശ്രകാകളി (ganas of five). A last laghu may be sung long
- **Where the long one falls:** കേക, അർദ്ധകേക, അന്നനട: the last aksharam of a gana with no guru (as printed over the book's first example of കേക). Ganas of three in the കാകളി family: – ∪ –, the commonest; the book itself prints ∪ – – in one place. നതോന്നത: every laghu
- **പാന (സർപ്പിണി):** one entry, with ദ്രുതകാകളി, as footnotes 11, 12 and 25 say (Libin, 25 Dec 2026). Divided 2 3 3 3 or 3 3 3 2, whichever needs fewer long ones; 2 3 3 3 when equal
- **Hints, not mistakes:** three gurus in a gana of കാകളി (footnote 4); the two lines of a കേക beginning unlike each other (പാദാദിപ്പൊരുത്തം; kept in more than 97 of 100 couplets of ബാലകാണ്ഡം, സംഭവപർവം and പഞ്ചതന്ത്രം)
- **അന്നനട:** both halves of a line begin with a laghu, aksharams 1 and 7 (verse 329, ആരംഭേ നിയമം). True in 2,068 of 2,076 lines of an old print of കർണപർവം and മൗസലപർവം, and in none of 4,310 lines of കാകളി. The other places are free
- **തരംഗിണി:** when the sixteen matras of both lines can be cut after 4, 8 and 12, it comes before a metre whose count of aksharams also fits, and that one is the second name. True in 892 of 987 couplets of സ്യമന്തകം that have sixteen matras, and in none of 2,992 of പാന, കാകളി and മഞ്ജരി. The book's one example of ഊനകാകളി is so too; footnote 8 says that it really goes by four matras, so it is called തരംഗിണി, with ഊനകാകളി second (Libin, 25 Dec 2026)
- **സമാസമം** (verse 341): counted as മഞ്ജരി, 12 / 10, but its lines begin with two laghus
- **മിശ്രകാകളി:** a gana of three aksharams may have a laghu sung long, as in കാകളി (rule 5). A line of one laghu gana and three of കാകളി, with a line of കാകളി (14 / 12), has no name of its own in the book and comes under this (verse 325)
- **കളകാഞ്ചി, മണികാഞ്ചി, ഊനകാകളി, മിശ്രകാകളി inside a കാകളി:** the poem keeps the name കാകളി, and only the couplets that differ are named (Libin). A കളകാഞ്ചി keeps its name in the same way

**Which name comes first** (`recognise` in `verse.js`)
1. A Sanskrit metre, when every line fits as written, or with one slip a line at most. സ്രഗ്വിണി only when every line fits exactly, because a കാകളി is always near it. Of three lines or more, when more than half fit a Sanskrit metre exactly, it keeps its name even if another line has an aksharam too many or too few
2. **Two lines only:** a Malayalam metre that both lines fit comes before a Sanskrit one with slips, which is then the second name (രണ്ടു നാലു ദിനംകൊണ്ടൊരുത്തനെ is പാന, one aksharam a line from രഥോദ്ധത). From the third line on, rule 1 holds
3. Otherwise the Malayalam metre whose count fits. The first line is named only when it is finished
4. When only one line of a couplet fits, the closest metre is named as not sure (തരംഗിണിയാകാം). One matra off counts a little less than one aksharam off
5. A second name is offered under the first when it is close: കാകളി beside an exact സ്രഗ്വിണി; a Malayalam metre beside a Sanskrit one that has slips; a Sanskrit one with up to 2.5 wrong aksharams a line (14 aksharams and more) or 1.5 (11 to 13)

**Old web pages** write ന് ര് ല് ള് ണ് for the chillus. The paste box makes them chillus, but only in a text with no chillu at all, and keeps one where the count needs it (അവന്, to him). Other wrong signs are read rightly everywhere in the pad, and put right in what is pasted (`mendSigns` in `text.js`): ദു:ഖം with a colon, ഉളളിൽ for ഉള്ളിൽ, വിഷേ്ണാ for വിഷ്ണോ.

### Where this was read
- Vrittamanjari, പരിഭാഷാപ്രകരണം and സമവൃത്തപ്രകരണം: ml.wikisource.org, read through a reader that gives summaries and short quotations. Verses 231 to 252 are missing there; they were checked in the PDF
- The printed text itself, since 24 Dec 2026: Sayahna's PDF of Vrittamanjari, 116 pages, from Libin. All metres in `metres.js` now carry their verse number. Its text layer loses letters, so read the pages as pictures. Page 19 has a chart for anushtup, the same as our rule
- Keralapanineeyam, വർണ്ണവികാരങ്ങൾ (pp. 81 to 91, the full chillu section): books.sayahna.org, kerala-panineeyam-1.4.pdf, read in the same way
- Vyakaranamitram: ml.wikisource.org

## ു് and ്
Sabdatharavali writes samvruthokaram as ു് (അകിടു്), newer spelling as ് (അകിട്). `key()` treats them as the same word. ു് was Rajaraja Varma's and the southern practice; the plain ് was already the northern practice before the script reform of the 1970s made it general. So a plain ് does not show whether a word is old, new or Sanskrit.

## Same and close letters (`letters.js`)
One set of rules for the writing pad, Find words and Home search (agreed by Libin on 31 Dec 2026 and 1 Jan 2027). A *letter* here is the consonants of an aksharam with the ർ, ം, ഃ or chillu before them: ക്ഷ, ൾക്ക, ർമ്മ. The vowel does not count. `exactOf` gives one answer for every spelling of one letter, `closeOf` what close letters share, `spell` a whole word in one agreed spelling.

**The same**
| Letters | Basis |
|---|---|
| The chillu or its consonant: ല്ക്ക ൽക്ക, ര്ണ ർണ, ള്ക്ക ൾക്ക (not ര്യ, ല്യ, ല്വ, ല്ല, ള്ള) | Spelling |
| After ർ once or twice: ർമ ർമ്മ, ർഥ ർത്ഥ | Keralapanineeyam; spelling |
| ം and the fifth letter of the varga after it: ംഗ ങ്ഗ, ംപ മ്പ, ംക ങ്ക; also ംമ മ്മ, ംന ന്ന, ൻമ ന്മ, ൺമ ണ്മ | Keralapanineeyam, സന്ധിപ്രകരണം 25 (1); നെന്മണി, ഉണ്മ |
| ത് as ൽ and ട് as ൾ before ക, പ and the other stops of their vargas: തത്കാലം തൽകാലം, ഉത്ഭവം ഉൽഭവം, ഷട്പദം ഷൾപദം. Not ആത്മ, വത്സ | Keralapanineeyam on the chillus: ത് without a vowel is spoken ൽ, സമ്രാട് is spoken സമ്രാള് |
| ഃസ സ്സ, ഃശ ശ്ശ | Spelling |
| **A koottaksharam with its first letter doubled or not:** ത്യ ത്ത്യ, ധ്യ ദ്ധ്യ, ത്വ ത്ത്വ, ന്യ ന്ന്യ, ശ്ര ശ്ശ്ര, സ്ഥ സ്സ്ഥ, ധ്ന ദ്ധ്ന. Not റ്റ, a sound of its own | Keralapanineeyam, സന്ധി 16: inside a word the first letter of a koottaksharam doubles; one writes ഭസ്മം but must speak it doubled. 608 places in the dictionaries have both spellings |
| **The letter after സ് ഷ് യ് ഴ് ഗ് ബ് doubled or not:** സ്ക സ്ക്ക, യ്പ യ്പ്പ, ഴ്പ ഴ്പ്പ, ഗ്ധ ഗ്ദ്ധ. **ഛ and ച്ഛ** (അനുഛേദം അനുച്ഛേദം) | Agreed by Libin. No source looked up; 66 words have ഛ both ways |
| After ൽ and ൾ: **പ and പ്പ** (കൽപന കൽപ്പന, ഉൾപുളകം ഉൾപ്പുളകം) | Libin, 2 Jan 2027. 84 words both ways. ക, ച and ത stay only close there: നൽകുക and നിൽക്കുക do not sound alike |
| **The pattern behind it:** ഖ ഘ ഛ ഝ ഠ ഢ ഥ ധ ഫ ഭ double with the soft letter of their pair (ധ, ദ്ധ), and count once wherever another consonant touches them: after ർ, ൽ, ൾ or a nasal, or before യ ര ല വ (അർഥം അർത്ഥം, വാഞ്ഛ വാഞ്ച്ഛ). Alone they are different: ബുധ, ബുദ്ധ. Only ഛ and ച്ഛ are the same everywhere | Libin, 1 and 2 Jan 2027. 161 words have ർഥ both ways, 139 ർധ, 323 ധ്യ and the like |

**Close**
| Letters | Basis |
|---|---|
| ർ, ൽ, ൾ or ഃ before it more or less: ക്ക, ൾക്ക, ർക്ക; ദുഃഖ, ക്ക. After them once or twice: ൽക, ൽക്ക | Poets |
| **ം before ശ ഷ സ ഹ and യ ര ല വ:** ംസ and സ, ംശ and ശ (മാംസം, മാസം) | Libin's ear; 8 pairs of lines, 1.0 by chance |
| After two consonants a last യ ര ല വ more or less: ന്ത, ന്ത്ര; ക്ഷ, ക്ഷ്യ | Poets |
| **A single letter with യ ര ല വ goes with its doubled letter:** ത്യ with ത്ത, ന്യ with ന്ന, ക്ര with ക്ക, and ത്യ with ത്ര. **Not with the single one:** ത്യ and ത are different. ര, ഴ, റ, ഷ and ഹ have no doubled form, so ര്യ stays with ര, ഹ്യ with ഹ | Rule 16 again: ത്യ is spoken ത്ത്യ. Beside the doubled letter 307 times, 52 by chance; beside the single one 52 and 65. This replaces the rule of 31 Dec 2026 (ക, ക്യ close) |
| The four stops of one varga: ത, ദ; മ്ഭ, മ്പ | Poets |
| ൻ or ൺ before a stop with that stop's own nasal: ൻപ, ൺപ, മ്പ; ൺക, ങ്ക; ൻച, ഞ്ച | കരിമ്പുലി, പുളിങ്കുരു; 9 pairs, 0.2 by chance |
| ന്മ, ണ്മ, മ്മ (so ർമ്മ too); ദ്ഭ with ത്ഭ; യ്ക്ക with ക്ക; ഷ്ട ട്ട, സ്ത ത്ത, ശ്ച ച്ച | Vrittamanjari 140 and 170 mix ണ്മ, ർമ്മ, ന്മ; the last three 15 pairs, 0.9 by chance |

**Different:** ക and ക്ക; **ം, ൻ, ൺ before a stop (ക to ഭ) make another letter** (കുംഭം is under മ്ഭ, not ഭ; പെൺകുട്ടി is close to ങ്ക, not to ക; of such pairs 99 seen, 183 by chance); ന്ന and ണ്ണ, ല്ല and ള്ള (Libin); nasals of two vargas; മ്പ and പ്പ or പ; ന്മ and മ or ന്ന; ത്സ and ൽസ; ക്ഷ and ക്ക (16, 6.4 by chance); ഴ്ച, ഹ്മ and ക്ത stay whole, too rare to judge.

*Effect of the rules of 1 Jan 2027*, on 24,121 neighbouring lines from eleven works in a copy of Malayalam Wikisource (stanza ends are not known there): close pairs 1,627 before and 1,906 after, exact ones 9,850 and 9,859; 327 pairs gained, 39 lost (ന, ന്യ and the like). By chance close pairs 372 and 366, exact ones 896 and 896.

Bhashabhushanam only reports related letters as the way of others and doubts its worth (example 190: ക്ലീ ഖ്യാ ഗ്വാ ഘ്രാ), so the close letters rest on what poets do.

## Find words (`engine.js`, `find.js`)
- **The second box is the prasam search.** The list holds only words with the same letter. Close letters stand above it as buttons with their number of words, nearest first, three of them and the rest in a sheet. Each letter is a switch: a tap adds its words, a second tap leaves them out. The words of all chosen letters stand in one list, and the number at the top is theirs together; with none chosen the letter asked for comes back (Libin, 1 Jan 2027). In the sheet they stand in groups (`kindOf`): another sign before the letter, ം, യ ര ല വ, and the others; a tap on the name of a group takes or leaves all of it. Every other filter counts for all of them. They replace the headings "with ർ before it", "with ം before it". The order: another sign before the letter, one more or less, once or twice, യ ര ല വ after it, another letter of the varga (`apart` in `letters.js`); equal ones by number of words, and a letter with fewer than ten words later
- **The letter with ം before it** (ഭ: മ്ഭ; and മ്ഭ: ഭ) is offered in the group of ം, last of all, though it is not a close letter and the pad does not count it (`withNasal`; Libin, 2 Jan 2027). The button has both spellings, ംഭ, മ്ഭ, since a reader may not know that they are one
- The vowel, ം, ഃ and final chillu of the second aksharam do not count, unless "this vowel only" is chosen
- **A chillu, ർ, ം or ഃ typed before the letter belongs to it,** in boxes 2 to 8 and in typed patterns: ൾക്ക, `?ൾക്ക@*`. In two boxes it may be written with either one: കൽ + പ and ക + ല്പ give the same words, സം + ഗ finds സംഗീതം
- **Any koottaksharam** also takes one whose half is a chillu or ം: കർമം, താൽപര്യം, സംഗീതം. Not മാംസം
- **Starts with, ends with, contains** go by spelling: തൽകാ finds തത്കാലം, the ending ൽപം finds അല്പം. What is found as written is still found. An ending finds a word in both of its spellings: പം finds സങ്കൽപം and സങ്കല്പം, മം finds കർമം and കർമ്മം (Libin, 2 Jan 2027)
- **Synonym of** and **Home search** take a word, or its beginning, in another spelling: കൽപന, തൽകാ, സങ്ഗീ. Which words share a page is not touched by this (`looseKey`)
- On a screen ംസ stands after a space that does not break (`bare`), since a browser else draws a dotted circle under ം

## Too few or too many aksharams (`miscount` in `verse.js`, 1 Jan 2027, found by Libin)
In a whole line the count comes first. One aksharam left out moves all the others, so guru and laghu look wrong where nothing is. Then only the count is told, and, where one aksharam more or less puts the whole line right, where: every place that would do, if they lie together and ask for the same weight. The line being written is short by nature, so there it is told only where one change puts two wrong places right. Words are offered only before the place. Naming the metre is not touched.
Measured with one aksharam taken out of, or put into, lines 1 and 3 of correct shlokas: a guru or laghu is blamed in none of about 4,600 cases where the metre is still named (before: 209 of 235). The place told holds the aksharam that was taken out, or is next to it. In the metres counted by matras the message stays one about matras.

## Prasam in a verse (`prasam.js`, prasam session, 31 Dec 2026)
Source: Bhashabhushanam, ശബ്ദാലങ്കാരം, read through a reader that gives short quotations, not whole verses.
- **What matches:** the same and close letters of `letters.js`, see above. The same ones in gold, close ones in lighter gold. The name shows the letter as the poet wrote it
- **Name:** the letter most lines have, then the close ones in brackets in lighter gold, as the poet wrote them, at most three: ന്മ (ണ്മ, ർമ്മ) നാലു വരിയിലും (Libin, 1 Jan 2027). With several prasams the buttons show the main letter only, and the brackets come after a tap
- **Gold:** the ർ or chillu counted with the letter has the same gold as the letter: ർണ, ൽക്ക (Libin, 1 Jan 2027). ം and ഃ are counted but keep the colour of the line, since a browser draws a dotted circle when they are coloured apart from their aksharam. Line ends compare the last aksharam only
- **ദ്വിതീയാക്ഷരപ്രാസം:** three lines or more, or the only two; or lines 1, 2 with one letter and 3, 4 with another (രണ്ടു വരി വീതം). Close letters alone are not enough where a line is left out, or in both halves. In couplets two by two
- **അഷ്ടപ്രാസം, ദ്വാദശപ്രാസം, ഷോഡശപ്രാസം:** the book ties them to lines of two, three and four yatis. In the first lines of examples 198 to 201 the letter is the second aksharam of each yati part: 2, 14; 2, 9, 16; 2, 8, 14, 20. In a metre without a yati in our list: equal distances from the second. Three places in four must match (of eight: seven, with six it is only "ആകാം"). Before the fourth line "ആകാം", from two lines on. In couplets, four lines together, and only when sure
- **അന്ത്യപ്രാസം:** the whole last aksharam, vowel and all. The book's examples have it in all four lines or two by two. We take three lines, both halves, one half alone, lines 2 and 4, or 1, 3 and 2, 4 together; not 1 and 3 alone (Libin, 1 Jan 2027). By chance each of one half, and lines 2 and 4, comes in about 0.5% of four lines from different works. The line being written is not looked at before it is whole
- **Measured** (a copy of Malayalam Wikisource, 88 shlokas and 626 couplets): second aksharam in 48 and 291; line ends in 3 and 47; അഷ്ടപ്രാസം in one shloka and perhaps one more. By chance, four random lines of one metre: അഷ്ടപ്രാസം and the like about 0.04%

**A guru sung short:** in കാകളി, കളകാഞ്ചി, മണികാഞ്ചി and ഊനകാകളി, the middle one of a gana of three gurus (Vrittamanjari, page 77, ഇരാവാനും sung ഇരാവനും). If one of the three may be laghu, that one is read as laghu and nothing is marked. Not in മഞ്ജരി, which may have such ganas (verse 338). താളം കാണുക plays it short.

## Which words share a page (`engine.page`)
| Pair | Result |
|---|---|
| Spellings of one word: കർമ്മം / കർമം, അർത്ഥം / അർഥം, ഉൽകൃഷ്ട / ഉത്കൃഷ്ട | One page, each spelling and dictionary labelled |
| Verb forms: ഹിംസിക്കുന്നു / ഹിംസിക്കുക | One page |
| Long and short ending: കാമനാ / കാമന | Link only. കാരാ is prison; കാര is also a plant |

## Order of results
Common words first; dictionary order is a switch. "Common" means how many entries of Sabdatharavali and Datuk use the word in their meanings, then how many Kurup groups it is in (`usage.txt`). It is an estimate from the dictionaries, not a count of real Malayalam text.

## Typed wildcards
`?` any aksharam · `*` any number · `ക്ഷ@` this consonant with any vowel · `#ി` any consonant with this vowel · `&` any koottaksharam (added in Round 2). A letter may begin with the chillu, ർ, ം or ഃ before it: `?ൾക്ക@*`

Endings match whole aksharams: നം finds ചന്ദനം, not അന്നം.

## Synonym of (`dictionary.synonyms`)
Kurup's groups, the synonyms Sabdatharavali lists, and one-word meanings. Lists of kinds are left out and very large groups give only their likely part. Closest first: a word that shares more and smaller groups comes higher. Takes Malayalam, Manglish or English.

## Manglish (`manglish.js`)
Common variants meet in one wide key (veedu, veed; hrudayam, hridayam; ambalam, ampalam), then the closest and commonest word comes first.

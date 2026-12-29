// The metres. First Sanskrit ones, after A.R. Rajaraja Varma's Vrittamanjari (സമവൃത്തപ്രകരണം, and അർദ്ധസമവൃത്തം for HALF). "verse" is the number of the definition in the book (Sayahna's edition).
const GANA = { മ: 'GGG', യ: 'LGG', ര: 'GLG', സ: 'LLG', ത: 'GGL', ജ: 'LGL', ഭ: 'GLL', ന: 'LLL', ഗ: 'G', ല: 'L' };
// name, English name, ganas, yati after these aksharams, verse, definition
const LIST = [
  ['സ്രഗ്ദ്ധര', 'Sragdhara', 'മരഭനയയയ', [7, 14], 241, 'ഏഴേഴായ് മൂന്നു ഖണ്ഡം മരഭനയയയം സ്രഗ്ദ്ധരാവൃത്തമാകും'],
  ['ശാർദ്ദൂലവിക്രീഡിതം', 'Shardulavikreeditam', 'മസജസതതഗ', [12], 217, 'പന്ത്രണ്ടാൽ മസജം സതം തഗുരുവും ശാർദ്ദൂലവിക്രീഡിതം'],
  ['മത്തേഭവിക്രീഡിതം', 'Mattebhavikreeditam', 'മഭരനമയലഗ', [13], 233, 'ശാർദ്ദൂലാദൗ ഗുരുവൊന്നു ചേർത്തിടുകിലോ മത്തേഭവിക്രീഡിതം'],
  ['വസന്തതിലകം', 'Vasantatilaka', 'തഭജജഗഗ', [], 139, 'ചൊല്ലാം വസന്തതിലകം തഭജം ജഗം ഗം'],
  ['ഇന്ദ്രവജ്ര', 'Indravajra', 'തതജഗഗ', [], 51, 'കേളിന്ദ്രവജ്രയ്ക്കു തതം ജഗം ഗം'],
  ['ഉപേന്ദ്രവജ്ര', 'Upendravajra', 'ജതജഗഗ', [], 52, 'ഉപേന്ദ്രവജ്രയ്ക്കു ജതം ജഗം ഗം'],
  ['രഥോദ്ധത', 'Rathoddhata', 'രനരലഗ', [], 55, 'രം നരം ലഗുരുവും രഥോദ്ധതാ'],
  ['സ്വാഗത', 'Svagata', 'രനഭഗഗ', [], 56, 'സ്വാഗതയ്ക്കു രനഭം ഗുരു രണ്ടും'],
  ['ശാലിനി', 'Shalini', 'മതതഗഗ', [4], 57, 'നാലേഴായ് മം ശാലിനീ തം ത ഗം ഗം'],
  ['ദോധകം', 'Dodhakam', 'ഭഭഭഗഗ', [], 59, 'മൂന്നു ഭ രണ്ടു ഗ ദോധകവൃത്തം'],
  ['കല്യാണി', 'Kalyani', 'തതതഗഗ', [], 342, 'കല്യാണി തഗണം മൂന്നു ഗുരു രണ്ടോടുചേരുകിൽ'],
  ['വംശസ്ഥം', 'Vamshastham', 'ജതജര', [], 82, 'ജതങ്ങൾ വംശസ്ഥമതാം ജരങ്ങളും'],
  ['ഇന്ദ്രവംശ', 'Indravamsha', 'തതജര', [], 83, 'കേളിന്ദ്രവംശാ തതജങ്ങൾ രേഫവും'],
  ['ദ്രുതവിളംബിതം', 'Drutavilambitam', 'നഭഭര', [], 84, 'ദ്രുതവിളംബിതമാം നഭവും ഭരം'],
  ['തോടകം', 'Totakam', 'സസസസ', [], 86, 'സഗണം കില നാലിഹ തോടകമാം'],
  ['ഭുജംഗപ്രയാതം', 'Bhujangaprayatam', 'യയയയ', [], 87, 'യകാരങ്ങൾ നാലോ ഭുജംഗപ്രയാതം'],
  ['സ്രഗ്വിണി', 'Sragvini', 'രരരര', [], 89, 'നാലുരേഫങ്ങളാൽ സ്രഗ്വിണീവൃത്തമാം'],
  ['പ്രമാണിക', 'Pramanika', 'ജരലഗ', [], 21, 'പ്രമാണികാ ജരം ലഗം'],
  ['മഞ്ജുഭാഷിണി', 'Manjubhashini', 'സജസജഗ', [], 118, 'സജസം കഴിഞ്ഞു ജഗ മഞ്ജുഭാഷിണി'],
  ['പ്രഹർഷിണി', 'Praharshini', 'മനജരഗ', [3], 117, 'ത്രിച്ഛിന്നം മനജരഗം പ്രഹർഷിണിക്ക്'],
  ['ഇന്ദുവദന', 'Induvadana', 'ഭജസനഗഗ', [], 140, 'ഇന്ദുവദനയ്ക്കു ഭജസം ന ഗുരു രണ്ടും'],
  ['മാലിനി', 'Malini', 'നനമയയ', [8], 156, 'നനമയയുഗമെട്ടിൽ തട്ടണം മാലിനിക്ക്'],
  ['പഞ്ചചാമരം', 'Panchachamaram', 'ജരജരജഗ', [], 169, 'ജരം ജരം ജഗം നിരന്നു പഞ്ചചാമരം വരും'],
  ['ശിഖരിണി', 'Shikharini', 'യമനസഭലഗ', [6], 184, 'യതിക്കാറിൽത്തട്ടും യമനസഭലംഗം ശിഖരിണീ'],
  ['പൃഥ്വി', 'Prithvi', 'ജസജസയലഗ', [8], 185, 'ജസം ജസയലങ്ങളും ഗുരുവുമെട്ടിനാൽ പൃത്ഥിയാം'],
  ['മന്ദാക്രാന്ത', 'Mandakranta', 'മഭനതതഗഗ', [4, 10], 186, 'മന്ദാക്രാന്താ മഭനതതഗം നാലുമാറേഴുമായ് ഗം'],
  ['ഹരിണി', 'Harini', 'നസമരസലഗ', [6, 10], 187, 'നസമ ഹരിണിക്കാറും പത്തും മുറിഞ്ഞു രസം ലഗം'],
  ['മല്ലിക', 'Mallika', 'രസജജഭര', [], 203, 'രം സജം ജഭരേഫമിഗ്ഗണയോഗമത്രഹി മല്ലികാ'],
  ['കുസുമമഞ്ജരി', 'Kusumamanjari', 'രനരനരനര', [], 242, 'രം നരം നരനരം നിരന്നു വരുമെങ്കിലോ കുസുമമഞ്ജരീ'],
  ['മത്തേഭം', 'Mattebham', 'തഭയജസരനഗ', [], 252, 'മത്തേഭസംജ്ഞമിഹ വൃത്തം ധരിക്ക തഭയത്തോടു ജം സരനഗം'],
];
const spell = ganas => [...ganas].map(g => GANA[g]).join('');
// "family" is the tab in the list of metres: sa, Sanskrit. Tabs appear once there is a second family.
export const METRES = LIST.map(([ml, en, ganas, yati, verse, rule]) => ({ id: en.toLowerCase(), family: 'sa', ml, en, yati, verse, rule, pattern: spell(ganas) }));
const by = id => METRES.find(m => m.id === id);
// കല്യാണി stands among the Malayalam metres in the book (ഇരുപത്തിനാലുവൃത്തം), but it goes by fixed ganas and four lines, as the Sanskrit ones do. Footnote 27 gives its Sanskrit name.
by('kalyani').other = 'വിധ്വങ്കമാല vidhvankamala';
// ഉപജാതി (verse 53): lines of Indravajra and Upendravajra in one shloka. The first aksharam may be either.
export const UPAJATI = { id: 'upajati', family: 'sa', ml: 'ഉപജാതി', en: 'Upajati', yati: [], verse: 53, rule: 'അത്രേന്ദ്രവജ്രാംഘ്രിയുപേന്ദ്രവജ്ര കലർന്നുവന്നാലുപജാതിയാകും', pattern: '?' + by('indravajra').pattern.slice(1) };
METRES.splice(5, 0, UPAJATI);
// Mattebhavikreeditam: Vrittamanjari puts one guru before shardulavikreeditam. The Sanskrit books (സഭരനമയലഗ) begin with two laghus instead of two gurus; that is accepted too.
{ const m = by('mattebhavikreeditam'), both = [m.pattern, 'LL' + m.pattern.slice(2)]; m.choices = [both, both]; m.pattern = '??' + m.pattern.slice(2); }
// അർദ്ധസമവൃത്തം: lines 2 and 4 differ from lines 1 and 3; "even" is their pattern.
METRES.push(...[
  ['വിയോഗിനി', 'Viyogini', 'സസജഗ', 'സഭരലഗ', 278, 'വിഷമേ സസജം ഗവും സമേ\nസഭരം ലം ഗുരുവും വിയോഗിനീ'],
  ['പുഷ്പിതാഗ്ര', 'Pushpitagra', 'നനരയ', 'നജജരഗ', 280, 'നനരയ വിഷമത്തിലും സമത്തിൽ\nപുനരിഹ നം ജജരംഗ പുഷ്പിതാഗ്രാ'],
  ['അപരവക്ത്രം', 'Aparavaktram', 'നനരലഗ', 'നജജര', 284, 'നനരലഗമതൊറ്റയിൽ സമേ\nനമപരവക്ത്രമതാം ജജംരവം'],
].map(([ml, en, odd, even, verse, rule]) => ({ id: en.toLowerCase(), family: 'sa', ml, en, yati: [], verse, rule, pattern: spell(odd), even: spell(even) })));
// അനുഷ്ടുപ്പ് (verse 37) has no single pattern. Aksharams 1 and 8 are free. 2 to 4 may not be ന or സ. 5 to 7 are ജ in lines 2 and 4, and may not be ജ or സ in lines 1 and 3.
// "choices" holds every line this allows, the commonest first; "pattern" and "even" show only what is fixed.
const but = (first, ...not) => [first, ...Object.keys(GANA).filter(g => GANA[g].length === 3 && g !== first && !not.includes(g))].map(g => GANA[g]);
const lines = after => but('മ', 'ന', 'സ').flatMap(a => after.map(b => `?${a}${b}?`));
METRES.push({ id: 'anushtup', loose: true, family: 'sa', ml: 'അനുഷ്ടുപ്പ്', en: 'Anushtup', yati: [], verse: 37, pattern: '????????', even: '????LGL?', choices: [lines(but('യ', 'ജ', 'സ')), lines(['LGL'])],
  rule: 'ഏതുമാവാമാദ്യവർണ്ണം; നസങ്ങളതിനപ്പുറം\nഎല്ലാപ്പാദത്തിലും വർജ്യം; പിന്നെ നാലിന്റെ ശേഷമായ്\nസമത്തിൽ ജഗണം വേണം; ജസമോജത്തിൽ വർജ്യമാം\nഇതാണനുഷ്ടുഭത്തിന്റെ ലക്ഷണം കവിസമ്മതം' });
/** Aksharams in a line: '11', or '10, 11' where lines 2 and 4 are longer. */
export const lengths = m => m.len ? m.len + (m.matras ? ' മാ' : '') : [...new Set([m.pattern.length, (m.even || m.pattern).length])].join(', ');
/** Metres where a short last aksharam counts as guru in lines 1 and 3 too (പരിഭാഷാപ്രകരണം). Elsewhere only in lines 2 and 4. */
export const SHORT_ANYWHERE = new Set(['indravajra', 'upendravajra', 'upajati', 'vasantatilaka']);
export const metre = by;

// ---------------------------------------------------------------- Malayalam metres (ഭാഷാവൃത്തപ്രകരണം). They go in couplets (ഈരടി), and mostly by the number of aksharams; how a line is checked is in couplet.js.
// forms: what line 1 and line 2 of a couplet may be, as aksharams in each gana. A gana of 5 is five laghus. matras: counted by matras instead.
// tune: a usual way it is sung, from the book's examples; a space ends a gana, a bar is the yati. len: what the list and the pad show.
const K = [3, 3, 3, 3], five = 'LLLLL';
METRES.push(...[
  { id: 'keka', ml: 'കേക', en: 'Keka', verse: 328, yati: [7], forms: [[[3, 2, 2, 3, 2, 2]], [[3, 2, 2, 3, 2, 2]]], len: '14 / 14', tune: ['GLG LG LG|GLG LG LG'],
    rule: 'മൂന്നും രണ്ടും രണ്ടും മൂന്നും രണ്ടും രണ്ടെന്നെഴുത്തുകൾ\nപതിന്നാലിന്നാറു ഗണം പാദം രണ്ടിലുമൊന്നുപോൽ,\nഗുരുവൊന്നെങ്കിലും വേണം മാറാതോരോ ഗണത്തിലും,\nനടുക്കു യതി പാദാദിപ്പൊരുത്തമിതു കേകയാം.', example: ['ശക്രനോ കൃതാന്തനോ പാശിയോ കുബേരനോ', 'ദുഷ്കൃതം ചെയ്തതവൻ തന്നെ ഞാനൊടുക്കുവെൻ'] },
  { id: 'kakali', ml: 'കാകളി', en: 'Kakali', verse: 322, forms: [[K], [K]], len: '12 / 12', tune: ['GLG GLG GLG GLG'], also: ['kalakanchi', 'manikanchi', 'unakakali', 'mishrakakali'],
    rule: 'മാത്രയഞ്ചക്ഷരം മൂന്നിൽ വരുന്നോരു ഗണങ്ങളെ\nഎട്ടുചേർത്തുള്ളീരടിക്കു ചൊല്ലാം കാകളിയെന്നു പേർ.', example: ['ശാരികപ്പൈതലേ ചാരുശീലേ വരി', 'കാരോമലേ കഥാശേഷവും ചൊല്ലുനീ'] },
  { id: 'manjari', ml: 'മഞ്ജരി', en: 'Manjari', verse: 338, forms: [[K], [[3, 3, 3, 1]]], len: '12 / 10', tune: ['GLG GLG GLG GLG', 'GLG GLG GLG G'],
    rule: 'ശ്ലഥകാകളിവൃത്തത്തിൽ രണ്ടാം പാദത്തിലന്ത്യമാം\nരണ്ടക്ഷരം കുറച്ചീടിലതു മഞ്ജരിയായിടും.', example: ['മേനകമുൻപായ മാനിനിമാരുടെ', 'മേനിയെ നിർമ്മിപ്പാൻ മാതൃകയായ്'] },
  { id: 'samasamam', ml: 'സമാസമം', en: 'Samasamam', verse: 341, forms: [[K], [[3, 3, 3, 1]]], len: '12 / 10', tune: ['LLG GGG LLG GGG', 'LLG GGG LLG G'],
    rule: 'വിഷമത്തിൽ സമസമം സമത്തിൽ സമസം ഗുരു\nഎന്നുള്ളർദ്ധസമം വൃത്തം സമാസമസമാഹ്വയം.', example: ['സുരപുരിയൊടു സമമാകും നിജ-', 'പുരിയിൽ പുക്കുടൻ രഘുനാഥൻ'] },
  { id: 'pana', ml: 'പാന (സർപ്പിണി)', en: 'Pana (Sarppini)', other: 'ദ്രുതകാകളി drutakakali', verse: 340, forms: [[[2, 3, 3, 3], [3, 3, 3, 2]], [[2, 3, 3, 3], [3, 3, 3, 2]]], len: '11 / 11', tune: ['GL GLG GLG GLG'],
    rule: 'ദ്വ്യക്ഷരം ഗണമൊന്നാദ്യം ത്ര്യക്ഷരം മൂന്നതിൽപരം,\nഗണങ്ങൾക്കാദിഗുരുവാം വേറൊന്നും ത്ര്യക്ഷരങ്ങളിൽ\nമറ്റേതും സർവ്വഗുരുവായ്‌വരാം കേളിതു സർപ്പിണി.', example: ['മാളികമുകളേറിയ മന്നന്റെ', 'തോളിൽ മാറാപ്പുകേറ്റുന്നതും ഭവാൻ'] },
  { id: 'natonnata', ml: 'നതോന്നത', en: 'Natonnata', verse: 349, yati: [8], forms: [[[2, 2, 2, 2, 2, 2, 2, 2]], [[2, 2, 2, 2, 2, 2, 1]]], len: '16 / 13', tune: ['GG GG GG GG|GG GG GG GG', 'GG GG GG GG|GG GG G'],
    rule: 'ഗണം ദ്വ്യക്ഷരമെട്ടെണ്ണമൊന്നാംപാദത്തിൽ, മറ്റതിൽ\nഗണമാറര; നില്ക്കേണം രണ്ടുമെട്ടാമതക്ഷരേ,\nഗുരുതന്നെയെഴുത്തെല്ലാമിശ്ശീലിൻപേർ നതോന്നതാ.', example: ['കെല്പോടെല്ലാ ജനങ്ങൾക്കും കേടുതീരത്തക്കവണ്ണം', 'എപ്പോഴുമന്നദാനവും ചെയ്തു ചെഞ്ചെമ്മേ'] },
  { id: 'annanada', ml: 'അന്നനട', en: 'Annanada', verse: 329, yati: [6], forms: [[[2, 2, 2, 2, 2, 2]], [[2, 2, 2, 2, 2, 2]]], len: '12 / 12', tune: ['LG LG LG|LG LG LG'],
    rule: 'ലഘുപൂർവം ഗുരു പരമീമട്ടിൽ ദ്വ്യക്ഷരം ഗണം,\nആറെണ്ണം മദ്ധ്യയതിയാലർദ്ധിതം, മുറി രണ്ടിലും,\nആരംഭേ നിയമം നിത്യമിതന്നനടയെന്ന ശീൽ.', example: ['ഹരാ ഹരാ ഹരാ ശിവാ ശിവാ ശിവാ', 'പുരഹരാ മുരഹരാ നതപദാ'] },
  { id: 'kalakanchi', ml: 'കളകാഞ്ചി', en: 'Kalakanchi', verse: 323, forms: [[[5, 5, 3, 3], [5, 5, 5, 3]], [K]], len: '16, 18 / 12', tune: [`${five} ${five} GLG GLG`, 'GLG GLG GLG GLG'], also: ['mishrakakali', 'manikanchi', 'kakali'],
    rule: 'കാകളിക്കാദ്യപാദാദൗ രണ്ടോ മൂന്നോ ഗണങ്ങളെ\nഐയഞ്ചു ലഘുവാക്കീടിലുളവാം കളകാഞ്ചികേൾ.', example: ['സകലശുകകുലവിമലതിലകിതകളേബരേ', 'സാരസ്യപീയൂഷസാരസർവ്വസ്വമേ'] },
  { id: 'manikanchi', ml: 'മണികാഞ്ചി', en: 'Manikanchi', verse: 324, forms: [[[5, 3, 3, 3]], [[5, 3, 3, 3]]], len: '14 / 14', tune: [`${five} GLG GLG GLG`],
    rule: 'കാകളിക്കുള്ള പാദങ്ങൾ രണ്ടിലും പിന്നെയാദിമം\nഗണം മാത്രം ലഘുമയമായാലോ മണികാഞ്ചിയാം.', example: ['പരമപുരുഷൻ മഹാമായ തൻവൈഭവം', 'പറകയുമനാരതം കേൾക്കയും ചെയ്കിലോ'] },
  { id: 'unakakali', ml: 'ഊനകാകളി', en: 'Unakakali', verse: 326, forms: [[K], [[3, 3, 3, 2]]], len: '12 / 11', tune: ['GLG GLG GLG GLG', 'GLG GLG GLG GG'],
    rule: 'രണ്ടാം പാദാവസാനത്തിൽ വരുന്നോരു ഗണത്തിനു\nവർണ്ണമൊന്നു കുറഞ്ഞീടിലൂനകാകളിയാമത്.', example: ['തത്തേ വരികരികത്തങ്ങിരി മമ', 'ചിത്തം മുഹുരപി തെളിഞ്ഞിതയ്യാ'] },
  { id: 'mishrakakali', ml: 'മിശ്രകാകളി', en: 'Mishrakakali', verse: 325, matras: [20, 20], ganaMatras: 5, len: '20 / 20', tune: [`${five} GLG ${five} GLG`],
    rule: 'ഇച്ഛപോലെ ചിലേടത്തു ലഘുപ്രായഗണങ്ങളെ\nചേർത്തും കാകളി ചെയ്തിടാമതിൻപേർ മിശ്രകാകളി.', example: ['ജനിമൃതിനിവാരണം ജഗദുദയകാരണം', 'ചരണനതചാരണം ചരിതമധുപൂരണം'] },
  { id: 'ardhakeka', ml: 'അർദ്ധകേക', en: 'Ardhakeka', verse: 332, forms: [[[3, 2, 2]], [[3, 2, 2]]], len: '7 / 7', tune: ['GLG LG LG'],
    rule: 'കേകാപാദത്തെയർദ്ധിച്ചാലർദ്ധകേകയതായിടും.', example: ['കളിച്ചൂ പടജ്ജനം', 'വിളിച്ചു പുറപ്പെട്ടു'] },
  { id: 'tarangini', ml: 'തരംഗിണി', en: 'Tarangini', verse: 330, matras: [16, 16], len: '16 / 16', tune: ['LL LL LL G|LL G LL G'],
    rule: 'ദ്വിമാത്രം ഗണമെട്ടെണ്ണം യതിമദ്ധ്യം തരംഗിണി.', example: ['അണിമതികലയും സുരവാഹിനിയും', 'ഫണിപതിഗണഫണമണികളുമണിയും'] },
  { id: 'unatarangini', ml: 'ഊനതരംഗിണി', en: 'Unatarangini', verse: 331, matras: [16, 12], len: '16 / 12', tune: ['LL LL G LL|LL LL G G', 'LL LL G LL|G G'],
    rule: 'രണ്ടാംപാദേ ഗണം രണ്ടു കുറഞ്ഞൂനതരംഗിണി.', example: ['സുരവധുമാരുടെ നടുവിലിദാനീം', 'നരവധു ചേരുകയില്ലേ'] },
].map(m => ({ yati: [], ...m, family: 'ml', pattern: m.tune[0].replace(/[ |]/g, ''), ...(m.tune[1] ? { even: m.tune[1].replace(/[ |]/g, '') } : {}) })));
export const SANSKRIT = METRES.filter(m => m.family === 'sa'), COUPLETS = METRES.filter(m => m.family === 'ml');

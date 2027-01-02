/**
 * What changed for a reader, round by round, written from the round records in docs/REVIEW-ROUND-*.md (round
 * eighty-seven; plan D6's changelog). The records are the log (rule 6): each says what was found, by whom, and what was
 * done, in the detail a reviewer needs. These are a few plain lines of each, for someone who uses the site, and each
 * entry links its full record on GitHub, so a line here is never the only word on a change.
 *
 * A round's date is the day its record was finished: the last commit to docs/REVIEW-ROUND-<n>.md, which for round
 * eighty-six is the day it went live (8 November). Round eighty-three kept no record of its own (its work is in the git
 * log and in round eighty-four's record), so it has no entry here: a line without a record behind it would have nothing
 * to link.
 *
 * Round eighty-seven goes live in three stages (its record, section 5), so its lines carry the stage that makes each true
 * and only the live stages' lines are listed (`R87_LIVE_STAGE`, `liveLines`): /changes and the front page's "Changed
 * lately" read `ROUNDS` and know nothing of stages, so a line of a stage not yet live is left out of `ROUNDS` itself.
 *
 * Newest first: by the day the record was finished, then by number within a day (round 269, as round 272 proposed). A test
 * (tests/unit/r87p-changes.test.ts) holds every entry to its record: the file exists, the date is
 * the record's, and no line uses a word the site's style rules out; tests/unit/r87rec-changes.test.ts holds round
 * eighty-seven's stages.
 */

export interface Round {
  /** The round's number, as its record is named. */
  n: number;
  /** YYYY-MM-DD: the day the round's record was finished. */
  date: string;
  /** What changed for a reader, a few plain lines. */
  lines: readonly string[];
  /**
   * The round in one plain sentence, for someone who has never seen the site (round 102; the launch review): what a reader
   * now sees differently. The front page's "Changed lately" shows the newest three; /changes draws each under its round's
   * heading, before the lines (round 342: until then only the front page and the Atom entry's title read it).
   */
  reader: string;
  /** Round 405: where the round asks a reader to look at their own records, what to do; first on /changes. */
  check?: string;
  /** Round 412: where a page of the site does that check, the way to it and what it shows. */
  checkAt?: { href: string; label: string; text: string };
  /** Round 405: where the round moved, gave or took printed figures of species, one line of which and how many. */
  figures?: string;
}

/** The public repository, as the footer and the about pages link it. */
export const REPO = 'https://github.com/zomethingje-eng/cultifolio';

/** A round's full record on GitHub. */
export const recordHref = (n: number) => `${REPO}/blob/main/docs/REVIEW-ROUND-${n}.md`;
/** A round's place on /changes. */
export const roundHref = (n: number) => `/changes#round-${n}`;

/** A line of a round that goes live in stages (round eighty-seven): the text, and the stage that makes it true. */
export interface StagedLine {
  /**
   * 1: the look, the about pages and the browse pages (stage 1's code and index). 2: the species pages' new figures
   * (stage 2's code, then the walk's corpus, uploaded by scripts/corpus-plan-r87s2.txt). 3: the tracker (stage 3's code).
   */
  stage: 1 | 2 | 3;
  text: string;
}

/**
 * The last of round eighty-seven's stages that is live, and so listed. Stage 1 is: its code and its index are what the
 * owner deploys first. Raised by hand in the code of the deploy that makes it true, never before: to 3 in stage 3's
 * code, which by the owner's steps deploys after stage 2's corpus has been uploaded and checked live (stage 2's own code
 * deploys before its walk, when its sections still say "Not worked out for this page yet", so it keeps 1). A stage
 * listed late says too little for a while; one listed early would say what a reader cannot see.
 */
// Raised to 3 on 14 November 2026 (round ninety): stage 3's code is live, and stage 2's corpus was uploaded and checked
// live on 13 November (scripts/corpus-plan-r87s2.txt, every step done); the flowering line says "page by page", since
// the daily fill reads about 4,000 pages a day and its pages go up once it has finished.
export const R87_LIVE_STAGE: 1 | 2 | 3 = 3;

/**
 * Round eighty-seven's lines, every stage's, in the order /changes lists them: the stages in turn, so that "Changed
 * lately" (the first lines of the newest round) reads stage 1's first. At most eight, so that with every stage live the
 * round keeps the list's limit (r87p changes 2).
 */
export const R87_LINES: readonly StagedLine[] = [
  {
    stage: 1,
    text: 'A new look: thin rules and tables, not cards, with Source Sans 3 for text and Source Serif 4 italic for scientific names alone.'
  },
  {
    stage: 1,
    text: 'Browse the reference by native region, family or genus, alone or combined, as a list or a CSV file; the search box suggests them beside species.'
  },
  {
    stage: 1,
    text: 'The about pages say who made the site and how AI was used, and which licence each part of the data carries.'
  },
  {
    stage: 2,
    text: 'Species pages add the habitat\'s USDA zone and RHS band, a Köppen–Geiger climate class and targets to aim for at home, each worked from the page\'s figures, and, page by page, flowering months in the wild from iNaturalist.'
  },
  {
    stage: 2,
    text: 'Species pages also give, each with its source and the day read: Kew\'s predicted extinction risk, ChromoDB\'s chromosome counts, WFO\'s reading of the name, links to other registers, where the name was published and a hybrid\'s parents.'
  },
  {
    stage: 3,
    text: 'My plants keeps more of a plant\'s record: items of one accession (2026-0012/A), plants no longer held with the reason, ITF2 provenance, field numbers with a BCSS link you press, crosses, grafts and the plant an offset came from.'
  },
  {
    stage: 3,
    text: 'A plant\'s growing season, once you confirm or set it, has Today list the plant as resting in its rest months, with no Water button; Today also says what flowered this week in past years.'
  },
  {
    stage: 3,
    text: 'A plant can keep its papers, such as a permit; labels print on 12, 18 or 24\u00a0mm tape with the plant\'s number in the code; and an app lock, a screen and not encryption, covers a shared device.'
  }
];

/** The text of the lines whose stage is live, `live` the last live stage, in their order. */
export function liveLines(lines: readonly StagedLine[], live: number): string[] {
  return lines.filter((l) => l.stage <= live).map((l) => l.text);
}

export const ROUNDS: readonly Round[] = [
  {
    n: 469,
    date: '2027-01-02',
    reader: 'Another 1,557 published guides, from 23 new sources, and a line where a guide to a related plant warns of poison.',
    lines: [
      "The new guides are 259 from Clemson University, 255 from Australia's national botanic gardens, 213 from the University of Wisconsin, 117 from the Pacific Bulb Society, 115 from Ontario's rock gardeners, and 598 from 20 others.",
      'Where no guide on a page warns of poison, and one to its genus or to another plant of it does, the page says so and links to it.',
      'Some pages now list growing guides on other sites under "More growing guides elsewhere". They are links only.',
      'A guide written for plants on land says "Soil" where others say "Mix and pot".',
      'Every box that asks for a town takes a postal code. "Native where you live" takes a town or a postal code too, and a space of yours can be placed by one.',
      '"Native plants in flower" is no longer in the menu; a region\'s page leads to it. The Houseplants page is taken down: it listed only the plants whose Wikipedia summary uses the word.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 468,
    date: '2027-01-02',
    reader: 'Another 1,735 published guides, from sources the site already uses, and a guide that warns of poison comes first.',
    lines: [
      'The new guides are 833 from San Marcos Growers, 244 from PROSEA, 227 from the University of Florida, 164 from PROTA, 120 from Iowa State University, and 147 from three other sources.',
      'A guide that warns of poison now comes first on a page, and shows its warning before it is opened.',
      'Every guide has at least three rows. Where a page had no more to give, its guide is out.',
      'A guide from the PROSEA or PROTA handbook names the licence of its text.',
      'Two guides, to Daubenya and Massonia, are taken out. Their site asks that nothing on it be used without permission.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 467,
    date: '2027-01-02',
    reader: 'Another 76 published guides, many on garden plants of dry climates and on crops and trees of the tropics.',
    lines: [
      'The new guides are 30 from San Marcos Growers, 23 from PROSEA, the handbook of South-East Asia, and 23 from PROTA, the handbook of tropical Africa.',
      'Guides from the two handbooks no longer say "Northern hemisphere". Both cover lands on both sides of the equator.',
      'The guide to thyme has its source\'s warning about thyme oil, which it had lost.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 466,
    date: '2027-01-02',
    reader: 'Another 83 published guides, many on trees, crops and garden plants of warm climates, and another on Welwitschia.',
    lines: [
      'The first 27 from PROTA, the handbook on useful plants of tropical Africa, taken from its edited articles only.',
      'Another 30 from San Marcos Growers and 25 from PROSEA, the handbook of South-East Asia.',
      "A paper in the Edinburgh garden's journal on raising Welwitschia from seed. It warms the soil from below, and the guide from UC Davis says no heat mats. Both are shown, each as its garden's own."
    ],
    figures: 'No figure changed.'
  },
  {
    n: 465,
    date: '2027-01-01',
    reader: 'Another 152 published guides, from five more sources, many on vegetables, garden perennials and plants of the tropics.',
    lines: [
      'They come from the RHS, Iowa State University, San Marcos Growers, the Chicago Botanic Garden and the PROSEA handbook on useful plants of South-East Asia.',
      "The Chicago guides come from the garden's own trials. They say what care the plants had and which were lost in winter.",
      'A plant grown as several crops has a guide for each: cabbage, broccoli and kohlrabi are all Brassica oleracea.',
      'Where a source calls a plant invasive in a named country or state, its card says so near the top.',
      'Each guide to a genus was read again. Advice that fits only some of its species now says which.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 464,
    date: '2027-01-01',
    reader: 'Eighty-one more published guides, and a link from a species with none to the guides to its genus.',
    lines: [
      'The new guides come from the Henry Shaw Cactus and Succulent Society, the University of Florida and the Alpine Log of RHS Wisley.',
      'Where a species has no published guide and its genus has one, its page says so and links to it.',
      'A guide to a genus now stands on every species it names. A source that warns against growing or buying a plant has that said at the top of its card.',
      'On the map for picking regions, two fingers zoom and move it. Zoomed in, one finger moves it, or the mouse.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 463,
    date: '2027-01-01',
    reader: 'Thirty more published guides, from a Missouri society and the University of Florida, and plain words on what Claude does with them.',
    lines: [
      'Claude, an AI, finds and shortens the rows of a published guide, and a second pass, also by Claude, checks them against the page. The front page, About and How it works now say so.',
      'Where a guide warns that a plant is poisonous, its card says so first. No warning does not mean a plant is safe.',
      'A card says where its advice was written for, or where its source is. Cards are shorter: seven rows at most, unless the page is openly licensed.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 462,
    date: '2027-01-01',
    reader: 'Species pages begin to carry published guides: short growing facts from gardens, societies and growers, each named and linked.',
    lines: [
      'They stand under the growers\' own guides. The first are on six species and five genera, a trial before more are added.',
      'Each row is cut short from the source\'s own words, and the card gives the day its page was read.',
      'In the growers\' section one guide stands open and the others are closed, each with its mix and its water. Your own notes come after both kinds.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 461,
    date: '2027-01-01',
    reader: 'Once a month, species pages without a photograph are looked for again on iNaturalist.',
    lines: [
      'The first look found openly licensed photographs for 146 species. Their pages show them from the next daily update.',
      'Some were added to iNaturalist after this site had last asked. Every one of these photographs was looked at: one, of a sign, is not shown, and on 17 pages a clearer one comes first.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 460,
    date: '2027-01-01',
    reader: 'A new fixed copy of the whole reference can be downloaded from Zenodo and cited: 79,236 species.',
    lines: [
      'It replaces the copy of 24 December, whose files are now restricted. "About the data" gives its DOI, and the one that names every version.',
      '"How it is made" gives one more reason a plant\'s points stay rounded: CITES lists its genus for other populations.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 458,
    date: '2027-01-01',
    reader: 'Growers\' reports and guides are one thing now: a guide, one grower\'s experience of growing a plant, with their tips.',
    lines: [
      'A guide says how it has gone, its light, water and winter, what went wrong, and tips. Words in any one of these are enough.',
      'Written from a plant in your collection, nothing goes in from its log until you press "Use this".',
      'A guide to a plant that died says so in its heading, and says what its grower would do differently.',
      'All guides are at /guides. Links to the old addresses still work.',
      'The frost line under the top bar no longer appears for a moment and goes again when none of your plants is outdoors.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 457,
    date: '2026-12-31',
    reader: 'Species pages say how far off their humidity, cloud and snow can be, and Back finds more pages as you left them.',
    lines: [
      'CHELSA, the climate source, gives air too dry, too little cloud and too many days of snow, set beside weather stations. Pages now say by how much. The figures are not changed.',
      'On 1,149 pages, most of small islands, days and nights read like the air over open sea. The page says so.',
      '121 plants read "CITES Appendix II" by a listing of other populations of their genus. The label comes off with the update of 1 January 2027.',
      'Flowering months open on the side of the equator the plant is native to. Plants of Lord Howe Island are no longer said to be of Norfolk Is. alone.',
      'An import knows a plant by its older name or the name it came under, and remembers the lines you left out.',
      'Back returns to "A climate like yours", My plants and a genus\'s list where you left them.',
      'Searches for slipper orchids, orange and other everyday words lead to the right plants, and older names from Kew are listed on 14,000 more pages.',
      'Several plants repotted together take their pot and mix once, and an empty note is no longer saved.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 455,
    date: '2026-12-31',
    reader: 'Opening and closing a sheet, a filter or the search box no longer moves the page.',
    lines: [
      'The page behind an open sheet stays where it is, and Back closes the sheet and leaves the page there. Filters already ticked are kept.',
      'On a phone, "From growers" and "Cultivation" in the row of sections lead somewhere on every species page.',
      'Compare keeps each row\'s name in sight when three plants are swiped sideways.',
      'Beside the filters, on a wide screen, the number of species stays in view as you scroll and tick.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 454,
    date: '2026-12-31',
    reader: 'Some plants no one had an open photograph of now have a picture from the paper that describes them.',
    lines: [
      'Where no source gives an openly licensed photograph, a page may show one picture cut from a figure in an open-access paper.',
      'There are 136 so far. The credit names the photographer and the paper, or says the paper names no photographer. Press the picture for the paper\'s title and a link to it.'
    ],
    figures: 'No figure changed, only photographs.'
  },
  {
    n: 453,
    date: '2026-12-31',
    reader: 'More plants have a photograph, and pressed plants no longer stand as photographs of living ones.',
    lines: [
      'Plants with no photograph are asked for again where a rule had passed them over, and the Smithsonian\'s own photographs of living plants are read.',
      'A pressed, dried plant from Wikimedia Commons is no longer shown as a photograph of the plant.'
    ],
    figures: 'No figure changed, only photographs.'
  },
  {
    n: 452,
    date: '2026-12-31',
    reader: 'The empty search box now lists the last plants you looked at.',
    lines: [
      'Press the search box before typing and the last eight species pages you opened are there, the latest first.',
      'The list is kept on your device alone and is never sent. "Clear plants looked at" empties it.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 451,
    date: '2026-12-31',
    reader: 'Two new ways to find a plant: by a climate like your town\'s, and native plants recorded in flower near you, month by month.',
    lines: [
      '"A climate like yours" lists species whose wild habitat has winter nights, summer days and yearly rain close to your town\'s. It compares climates and does not say what will grow there.',
      'Its rows say which plants are native to your region by Kew, and which GloNAF reports there as naturalised or invasive.',
      '"Native plants in flower" lists, by region and month, the native plants seen in flower on iNaturalist, all years together. A region with too few records says so.',
      'With a location set, a species page says whether Kew gives the plant as native to your region.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 450,
    date: '2026-12-31',
    reader: 'On a phone a plant\'s own information now comes sooner, and the More menu is five rows.',
    lines: [
      'Under a plant\'s six figures, adding it to your plants and "Set it beside where you grow" are now small buttons. The second opens in place.',
      'The lines on what the site is, and "Sow seed", are in Cultivation on a phone.',
      'Three of the menu\'s rows open to show the rest. Nothing that was in it has gone.',
      'The front page has "More ways to find a plant", and one of them opens the map of regions at once.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 449,
    date: '2026-12-31',
    reader: "The front page's first paragraph now says what a plant's page can hold.",
    lines: [
      'It names the native range and, when known, the habitat climate, flowering, conservation status, uses and papers. A separate line said so before, and phones did not show it.',
      'That line is gone, and the paragraph is the same on every screen.',
      'The site calls itself a reference to plants and their native habitats, to inform cultivation.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 448,
    date: '2026-12-30',
    reader: 'The front page no longer reads as if every species page had every part.',
    lines: [
      'Its new line said each page gathers what all the sources hold. It now says that pages give those parts where the sources hold them.',
      'Some pages have no papers or no recorded uses, and some sources cover one country or continent.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 447,
    date: '2026-12-30',
    reader: 'The front page says more of what a species page holds, and the Welwitschia page opens with the photograph the front page shows.',
    lines: [
      'On a tablet or a computer, a line under the first names what a page gathers and from how many sources.',
      'The Welwitschia page led with a close view of a planted one. It now leads with a whole wild plant on open desert.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 446,
    date: '2026-12-30',
    reader: 'The line under the map now gives the same reason as the top of the page for the wild spots a climate leaves out.',
    lines: [
      'It said "placed to within 10 km" on every page. On 13,478 it now names cells with no land, or the equator, and on 344 that too few spots are placed closer.',
      'Two food plants that GRIN records under an older name show that use, with the name it is recorded under.',
      'A page whose scripts were lost twice could stop at "This page did not open" too early. It now opens itself again as often as it was meant to.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 445,
    date: '2026-12-30',
    reader: 'Over the six figures, a page now says why its climate rests on only some of the wild spots in range.',
    lines: [
      '"62 of the 188 wild spots" read as if the rest were out of range. It now says 188 are in range, and the climate rests on the 62 placed to within 10 km.',
      'Where spots are left out for another reason, such as a cell with no land, the line names it.',
      "The few records still read through GBIF's search, 63 of them, are cited by a new GBIF dataset. The rest came in downloads, each cited on its page.",
      '1,864 pages new since 28 December said GRIN and the other lists were "not asked". They have been read, and 32 of them gain the note that some records may be of planted food plants.',
      'A new page is now read in those lists on the day it is built, before it goes up.'
    ],
    figures: 'No figure changed.'
  },
  {
    n: 444,
    date: '2026-12-30',
    reader: 'A page says when its spot stands at an unusual height, or many records may be of planted ones, and houseplants have a list.',
    lines: [
      'On 299 pages the spot whose cold is read stands well above or below where the plant mostly grows. The page says so, with both heights.',
      'On 341 pages planted ones may be among the spots: iNaturalist counts far more of the plant in cultivation than it has wild records.',
      'A plant of water says its rock is that of the land around the water, and shows no soil temperature.',
      '28 more pages say the spot shown, or many records, lie outside Kew\'s words for the range.',
      'Houseplants, typed in the search box, leads to the 136 species Wikipedia\'s summaries call so.'
    ],
    figures: 'Plants of water lost their soil temperature, on 183 pages. No other figure and no zone changed.'
  },
  {
    n: 443,
    date: '2026-12-30',
    reader: 'The list of species starts on its second rule: wild relatives of plants people grow, from the most grown genera first.',
    lines: [
      'Every species with a record of cultivated plants now has a page. The list goes on with others of their genera, seen in the wild and not yet recorded as grown.',
      'The rule and its order are on How it is made, under "Which species are here".',
      'A search for houseplants or indoor plants gives the list of them alone, with no similar spellings under it.'
    ]
  },
  {
    n: 442,
    date: '2026-12-30',
    reader: 'An import asks about plants you typed in by hand, a light reading keeps its amount, and Today looks at hot days too.',
    lines: [
      'A space\'s light keeps its amount when you change its unit. Lux retyped with the same digits had stayed in the old unit: check a space where you did so.',
      'An import asks before it takes two plants for one, keeps "Same plant", and holds an unfinished review on this device to resume. A new source or date reaches each plant\'s log.',
      'Today sets the forecast\'s highest day beside the hottest day in 100 where your outside plants grow wild, as it does the lowest night.',
      'Where a page says its cold is read outside Kew\'s words for the range, Compare and the year chart say it too.',
      '"How we know" says "16 of the 41 wild spots in Kew\'s native range": all 41 are in range, and 16 gave the climate.',
      'One plant\'s reports lead to its page. A report\'s draft says what your record has gained since, and you can leave any of it out.',
      'A search for corn gives maize first, and one for geranium offers Pelargonium too.',
      'A page that lost part of itself during an update tries up to three times to open.'
    ],
    check: 'If you changed a space\'s light from µmol to lux before 30 December 2026 and typed the same digits, check its light. 185 µmol retyped as 185 lux stayed 185 µmol, some 54 times too much.'
  },
  {
    n: 441,
    date: '2026-12-29',
    reader: 'Rain on the high plain of the Andes, in Bolivia and Argentina, now says it reads high, because the rain gauges there catch less.',
    lines: [
      'At all 35 rain gauges read on the high plain of Chile, Bolivia and Argentina, CHELSA gives more rain than the gauge caught, 1.4 to 5 times as much.',
      'Species with half or more of their cells there say "reads high" after the rain, and why on its sheet: 17 more at first.',
      'No figure is changed: how much less rain falls at those spots is not known.'
    ]
  },
  {
    n: 440,
    date: '2026-12-29',
    reader: 'A photograph that shows the wrong plant can be reported from under the photograph itself.',
    lines: [
      'Under an opened photograph, "Is this the wrong plant? Tell us" opens the page\'s form with that photograph picked.',
      'The list has 864 more species, and 554 pages say a rainy season where they said wet winters, wet summers or frozen winters.'
    ]
  },
  {
    n: 439,
    date: '2026-12-29',
    reader: 'A species page now says when the spot its climate is read at, or many of its records, lie outside the range Kew gives.',
    lines: [
      'The snapdragon\'s hardiness is read in Normandy, and Kew gives it as northern Spain to southern France. The climate now says so on pages like it, by a rule, and says the plants there may be planted or escaped.',
      'An older genus typed in the search, such as Notocactus, is answered with the genus Kew has its plants in now.',
      'Six species lead with a wild photograph instead of a planted one that looked like another plant or did not show it well.',
      'How it is made says what five rain gauges above 3,400 m in the Andes caught beside the rain the site gives there.',
      'A page that does not open says so in the site\'s own words, with a way to try again.'
    ],
    figures: 'No figure moves. The words on range are on 264 pages.'
  },
  {
    n: 437,
    date: '2026-12-28',
    reader: 'Four pages lose photographs of another plant that once had the same name, and a grower\'s own words come first on a species page.',
    lines: [
      'Genista involucrata of Türkiye showed a shrub of South Africa that had the name before. So did Lampranthus arenarius, Geonoma calyptrogynoidea and Passiflora × lawsoniana, each with its own namesake or relative.',
      'An iNaturalist entry is taken for a page only where Kew leads its name to that page\'s plant, or does not hold the name.',
      'Wet summers now need 55% of the year\'s rain in the summer half, as wet winters do. Under that the page says "Rainy season", with the reason.',
      'A word typed in a search box while the page is still loading is searched.',
      'A report\'s line near the top of a species page begins with what the grower wrote, and says under it who, where and for how long.'
    ],
    figures: 'Four pages lose 100 photographs of other plants. 217 pages go from wet summers to a rainy season at the next build of the list.'
  },
  {
    n: 436,
    date: '2026-12-28',
    reader: 'An import asks about a plant that has only its name in common with yours, and does not leave it out by itself.',
    lines: [
      'Such a line stands beside the plant you have, with "Another plant" and "Same plant". The import is not finished until you answer.',
      'A measurement half typed is still there after a visit to Settings, and Back shows your new units.',
      'Growers lists the plants that have reports, and a report on a species page says which hemisphere it is from.',
      'A page that meets an update as it goes live opens itself again, where it had said "500 Internal Error".',
      '"Wet winters" needs 55% of the year\'s rain in the winter half of the year. Under that it is a rainy season.',
      'Seagrasses have no habitat climate, since the climates here are read from maps of the land. Conifers, cycads and their kin have no flowering section.',
      'A search for roses opens the genus, and one for palms offers the family.'
    ],
    figures: 'The season word changes on 337 pages, Aloe vera among them, and 17 seagrasses lose a climate that was the land\'s.'
  },
  {
    n: 435,
    date: '2026-12-28',
    reader: 'The olive, the grape and maize now say that some of their records may be of planted ones.',
    lines: [
      'GRIN Taxonomy records the food of some plants under a subspecies or variety alone. 74 pages with a climate now have the note for that.',
      'A page whose recorded uses GRIN holds only below the species says so, where it had said "no entry".'
    ]
  },
  {
    n: 434,
    date: '2026-12-28',
    reader: "A species page's similar plants say how cold their nights are on average, beside the record low.",
    lines: [
      "A similar species' tile gives the average of its coldest month's nights and its record low, as the lists do.",
      'No figure of any species changed.'
    ]
  },
  {
    n: 433,
    date: '2026-12-28',
    reader: 'Lists on a phone are shorter, "Yours" shows every plant of a list that you grow, and a search for roses gives roses.',
    lines: [
      'A tile gives its two cold figures in one line, and the list says once what the first is.',
      '"Yours" on a list no longer leads to an empty page.',
      'One everyday word is followed by the genus it names.',
      'Plants known to be taken illegally from the wild are shown rounded to 0.1°.',
      'This page begins with the newest rounds.'
    ]
  },
  {
    n: 432,
    date: '2026-12-28',
    reader: 'Ferns can be sown from spores, and their pages no longer speak of flowers.',
    lines: [
      'A fern, horsetail or clubmoss has no flowering section, and Sow spores in place of Sow seed: 2,133 pages.',
      'A light set beside the habitat\'s says that the habitat\'s is open sky.',
      'Back to a species page keeps the year\'s table and what was open.',
      'Lows that read warm and rain that reads high say so beside each figure.'
    ]
  },
  {
    n: 431,
    date: '2026-12-28',
    reader: 'A grower\'s report says only what is recorded: no "bought" without a price, and no zero for a month with no log.',
    lines: [
      'The report form keeps the hemisphere, zone and climate class you gave before.',
      'A report must say one thing: how you grow it, how long it has stood there, or what went wrong.',
      'On a species page, the growers\' lines near the top lead to their reports.',
      'Where several plants share an everyday name, the search says where each grows wild.'
    ]
  },
  {
    n: 430,
    date: '2026-12-28',
    reader: 'Back works after the More menu, and Undo of an import takes back everything it wrote.',
    lines: [
      'Back from a page opened out of the menu, a photograph or the Record form had left that page standing under the first one\'s address.',
      'Undo also blanks what an import filled on plants you had, unless you changed it since. The review names those plants, and you can leave them as they are.',
      'A later watering or repotting in a sheet you import again is offered.'
    ]
  },
  {
    n: 429,
    date: '2026-12-28',
    reader: 'More plants people grow say that some of their records may be of planted ones, the fig among them.',
    lines: [
      'Where GRIN Taxonomy gives a plant a use as food but the page does not list its uses, the page now says so of its records too, in words that name no food.',
      'The record card, and the line a search engine shows for a page with no climate, count wild spots and not records.'
    ]
  },
  {
    n: 428,
    date: '2026-12-27',
    reader: 'What a habitat climate is read from is now called wild spots, not records, and no figure changed.',
    lines: [
      'A page keeps one record for each spot, however many stand there, and counted those as records. It says "from 3 wild spots" now, wherever the count is shown.',
      'The last row of the search box says when the plants it opens have photographs.'
    ]
  },
  {
    n: 427,
    date: '2026-12-27',
    reader: 'A page says less about freezing, food plants and garden escapes than its sources can carry, and says why.',
    figures: 'The times a year the temperature crosses freezing are gone from 15,191 pages, where half the range or more has no count. "Wet winters" reads "Rainy season" on 260 tropical pages.',
    lines: [
      'A plant IUCN gives as Extinct in the Wild has no habitat climate: its records are not of wild plants. Ten pages lose one.',
      'Where GRIN Taxonomy lists a plant as human food, its page says that some records may be of planted or escaped plants.',
      "On a page whose map points are rounded, Kew's words for the range leave out places narrower than a province, marked (…).",
      'In the tropics, wet months that are the cooler ones are a rainy season, not wet winters, unless the coldest nights fall in them.'
    ]
  },
  {
    n: 426,
    date: '2026-12-27',
    reader: 'My plants no longer opens blank after an update of the site.',
    lines: [
      'My plants or Today could open blank after an update, and stay so. The page now asks again for a part that did not arrive. Your plants were in your browser all along.',
      'A quotation no longer stops at an abbreviation such as "syn.", and an empty pronunciation is no longer left in one.',
      "A count of records and a count of spots were both called records. They are told apart now, on the page and on its map.",
      'Regions where a plant has died out, by Kew, stand beside those where it is native and introduced.',
      'The Corrections page no longer gives numbers only this project knows.'
    ]
  },
  {
    n: 425,
    date: '2026-12-27',
    reader: 'Every tile gives the same cold figure first, with the record low under it.',
    lines: [
      "A species' tile gives the average of the coldest month's nights, then the record low, or says that the page has none. Both still order and filter a list. A search row gives the record low and the rain.",
      'Where a flora says in words where a South African plant grows, its words now stand near the top of the page, under "Habitat in brief".',
      'The light figure says that it is the light over open ground, with no shade from other plants or rocks counted.',
      '"Care groups" are now "Plant groups": the groups growers sort plants into. None says what a plant needs.'
    ]
  },
  {
    n: 424,
    date: '2026-12-27',
    reader: "Growers' reports are easier to write and to read, each grower heard once before anyone twice.",
    lines: [
      'A report from memory starts from any name you know the plant by, and asks how you grow it and what happened. Its writer is told on My plants and Growers when it is up or needs a line more.',
      "Growers' reports are read one grower at a time, each by name, and a count is shown only where two growers or more give it."
    ]
  },
  {
    n: 423,
    date: '2026-12-27',
    reader: 'An import that was cut off is finished by opening its sheet again.',
    check: 'If an import was cut off and you ran its sheet again before 27 December 2026, the plants added the first time may lack the watering, repotting or mother plant the sheet gives. Check them against it.',
    lines: [
      'An import whose page was closed is finished by opening its sheet again. The plants already in get the waterings, repottings and mother plants they lacked, once, and the lines you had left out stay out.',
      "In a corrected sheet's review, a box over several plants shows when only some are ticked, and ticking one no longer moves the list."
    ]
  },
  {
    n: 422,
    date: '2026-12-27',
    reader: 'Small mends from two more outside reviews: links, Back and Compare do what a reader expects of them.',
    lines: [
      "On a phone, the link to growers' reports lands on them, and Back returns to where you were in the lower half of a species page.",
      'Compare still marks two plants whose cold differs when a third reads warm, and names the one left out. In your months, its tables say the habitat\'s own month too.',
      'Where two species share an older name, the search says where each grows wild. "Congo" gives both countries, and "Yours" on a genus shows your plants at the first press.'
    ]
  },
  {
    n: 419,
    date: '2026-12-26',
    reader: 'Plants with few wild places are shown rounded to 0.1°.',
    lines: ['Plants with few wild places are shown rounded to 0.1°.', 'On Today, the first day\'s short list says how many of its four things are left, in words.']
  },
  {
    n: 418,
    date: '2026-12-26',
    reader: 'More South African plants say where they grow and when they flower, in the words of published floras.',
    lines: [
      'On 6,215 pages of South African plants, "Where it grows wild" says the habitat in one published work\'s own words, with the work named.',
      'Where fewer than ten flowering observations are counted, the page gives the flowering time a flora states for its region, in southern hemisphere months.',
      'A text that names a farm, a town or a mountain is left out, on every page: some said where the last plants of a rare species stand.',
      'On the Regions page and its own, Krym now says that it is Kew\'s name for Crimea.'
    ]
  },
  {
    n: 417,
    date: '2026-12-26',
    reader: 'A white page, and labels in ordinary letters where they were in capitals.',
    lines: [
      'In the light theme the page is white, where it was cream. The dark theme keeps its colours.',
      'A label of three words or more, and every question on a form, is in ordinary letters. The six figures\' cards have a plain edge.',
      'On the Regions page, "Scotland" or "Hong Kong" says which of Kew\'s regions takes it in before it opens. "United Kingdom" gives Ireland too, for Northern Ireland, and "Italy" gives Sicily.',
      'Crimea, Western Sahara and the South China Sea\'s islands, whose country is disputed, are in no other country\'s total. Each keeps its own row and page.',
      "A region's page says that Kew's number is of the species still native there."
    ]
  },
  {
    n: 416,
    date: '2026-12-26',
    reader: "More plants are in a care group, each by Kew's own words for it.",
    lines: [
      'Some plants had the wrong care group: Peperomia jalcaensis, which grows from a tuber, was called a tropical foliage plant. It is now in "bulb, tuber or caudex".',
      'About 2,400 plants that had no care group now have one, such as Pachypodium and many small orchids. Their pages say the group is by Kew\'s description.',
      'On a phone, a region, genus or family shows its first plants sooner. Pin this view, Share link and Download CSV stand under them.',
      'A misspelt state or country on the Regions page is answered with the nearest names, for you to press.'
    ]
  },
  {
    n: 415,
    date: '2026-12-26',
    reader: 'Native where you live: name your state, province or country and see its plants.',
    lines: [
      'The front page leads to a box on the Regions page. Type "Ohio", and one press opens the plants native there.',
      "A region's page says how many species Kew lists as native there, and how many this reference has so far.",
      'Compare\'s first pair is now Rhipsalis baccifera and Opuntia basilaris.'
    ]
  },
  {
    n: 414,
    date: '2026-12-26',
    reader: 'Rain in the north of Chile now says it reads high, because the rain gauges there catch less.',
    lines: [
      "At all 78 rain gauges we have read from Chile's border with Peru to Caldera, CHELSA gives more than the gauges average, and more than twice as much at 69.",
      '51 species with half or more of their places there say "reads high" after the rain, and why on its sheet.',
      'No figure is changed: how much less rain falls at those places is not known.'
    ]
  },
  {
    n: 413,
    date: '2026-12-26',
    reader: 'My plants finds sizes an error of ours changed, and puts them back if you say so.',
    check: 'If you saved a line of a plant\'s log again in inches between 4 and 26 December 2026, a size on it may have changed: 4 mm became 5.1 mm.',
    checkAt: { href: '/plants', label: 'Open My plants', text: 'and it lists each one your log shows, with what it was. Nothing is changed unless you press.' },
    lines: [
      'A size, a height or a pot our rounding changed is known from the log, which keeps the value before. Each is listed on My plants, with one button to put them back and one Undo.',
      "The counts across growers' reports need two growers for every figure, and each says how many it has. One grower's two plants are no longer a range.",
      'An import whose page was closed names the plants whose watering, repotting or mother plant was not written.',
      'Updating from a corrected sheet says, right over its button, whether values you changed here stay or are replaced.',
      "On a phone, a genus's opening paragraph is three lines with \"more\", so its plants come sooner."
    ]
  },
  {
    n: 412,
    date: '2026-12-26',
    reader: 'A list of one region names it on every tile, and an everyday name two plants share now shows both.',
    lines: [
      'Search "curry plant" and both plants stand together, with how often each is recorded in cultivation. "Air plant" shows the tillandsias too. Enter opens the list, not one plant.',
      'On Compare, a figure read from fewer than 12 records says so under it, and a month moved to your calendar has the habitat\'s own beside it.',
      'The average coldest night says "reads warm" in the first sentence about a habitat, where the weather cell it is read in is part sea.',
      'Your light beside a habitat\'s gives both figures first, then how far apart they are, and says what the comparison cannot know.',
      'A family\'s page starts with its plants, and a list that is only one genus, family or region shares that page\'s own address.'
    ]
  },
  {
    n: 411,
    date: '2026-12-26',
    reader: "A grower's report can say how a plant is watered, where its light comes from, and that it goes outside for the summer.",
    lines: [
      'The report form has two short boxes more, on water and on light, each optional. From a plant with a record, everything the record holds is said in one line and stays folded until you open it.',
      "\"From their record\" now needs a log with lines on two days or more, the day you got the plant not counted. With less, the report says from memory.",
      'The preview shows the name, the date and the licence as everyone will see them, with a way to change the name.',
      "A species page lists reports from a record first, then the longest held, then the newest, until your own conditions are read. The card near the top of the page says what the first three do.",
      'The counts across reports start at the third grower and stand after the reports. None gives a middle, and each coldest night is listed with its setting and what covered the plant.',
      'The posting terms give two reasons more why a report may be taken down: it could hurt a person or an animal, or it says too little to use.',
      "The three lines of the front page's headline are links to where each is done."
    ]
  },
  {
    n: 410,
    date: '2026-12-26',
    reader: 'A measurement saved unchanged stays exactly as it was, and an import cut off by closing its page has its own Undo.',
    lines: [
      'In inches, saving a measurement with only a note added changed its size a little: 4 mm became 5.1 mm. A size, pot or cold low you do not touch now stays.',
      'Sizes in inches are shown to two decimals.',
      'If you close the page while an import is running, My plants counts what is really in, and its Undo removes that import and no other.',
      'Updating plants from a corrected sheet shows what changes first. The same change on many plants is one line with one tick.',
      'Labels says when plants you picked are outside the filter, since they print too.',
      'A sheet that says "sold" or "given away" keeps which, in the plant\'s note.',
      'The morning after a frost, Today sets your plants beside the nights to come, not the one just gone.'
    ]
  },
  {
    n: 409,
    date: '2026-12-26',
    reader: 'The months you last chose, yours or the habitat\'s own, are the ones the next species page opens in.',
    lines: [
      'Choose "Its months" on one species page, or each habitat\'s own on Compare, and the next species page opens so too. It says whose months it shows, and "My months" gives you yours back.',
      'On Compare, each row\'s warnings stand on a line of their own under its heading.',
      'On a phone, a genus or region page says its count once less, so its plants start higher.'
    ]
  },
  {
    n: 407,
    date: '2026-12-25',
    reader: "A genus's and a region's page show their plants first, and Compare can draw the year in your months.",
    lines: [
      "The plants come right after the opening lines, then the regions, then your own collection. A line above the plants takes you to the regions.",
      "Compare draws its charts, tables and seasons in your months or in each habitat's own, and opens in the months you last chose.",
      "On a phone the bar at the foot of the screen stays in sight.",
      "\"Keep, and stop offering\" under an updated sheet holds even if you leave the page at once.",
      "Corrected: where a rainy winter has freezing nights, the page named each freezing month as the month after it (2,537 species). The charts and figures were right."
    ]
  },
  {
    n: 406,
    date: '2026-12-25',
    reader: "A grower's report takes two questions to write, what you do and what went wrong, and the figures are optional.",
    lines: [
      "The form asks where the plant grew, how long it has stood there, and the two questions. Either answer is enough to post.",
      "Every other field is in one fold, open already where your plant's record fills it.",
      "A report's title joins years and a setting only where the grower says how long the plant stood there. If that is longer than it was held, the form asks which is right."
    ]
  },
  {
    n: 405,
    date: '2026-12-25',
    reader: "A plant's range is given in Kew's own words where it is wide, and Changes opens with what may need your attention.",
    lines: [
      "Under a species' name, a range of more than three regions is given in Kew's words, quoted. It used to name two regions and count the rest.",
      "The Changes page opens with what you may need to check and which figures changed. The rounds are folded by month.",
      "The entry on round 392 is corrected: an import could also copy a date collected and a note.",
      "Search puts the plant far more often grown first where several share a name, such as rose of Sharon and umbrella plant.",
      "The rain sheet says first that it is rain where the plant grows wild, not a measure for a pot.",
      "\"No longer held\" names a sale beside a gift, and a label prints nothing where a climate has not been asked for.",
      "In the example collection the top bar fits a laptop's screen, and the table's headings go while you select several."
    ]
  },
  {
    n: 404,
    date: '2026-12-25',
    reader: "In a list by the coldest record low, the lows that read warm or rest on few records now come after the others.",
    figures: "Species read from fewer than 12 wild records, 8,543 of them, lost their rank among other species for all six figures. The figures stay.",
    lines: [
      "A species read from three records could head a region's list by cold. Such lows, and those read partly over the sea, now follow the others, and a line says where a low is read.",
      "A species read from fewer than 12 records is not ranked among others for any of its six figures. Until now that held for cold alone.",
      "“Reads warm” stands beside the record low everywhere a species page prints it, and Compare says why it leaves a cold row unmarked.",
      "“59% of the year's rain” now says what it is a share of: the twelve typical months."
    ]
  },
  {
    n: 403,
    date: '2026-12-25',
    reader: "A corrected spreadsheet no longer writes over what you changed on the site since the import.",
    lines: [
      "What you changed here is listed apart and kept, unless you tick the sheet's value. A field you emptied is not filled again.",
      "A value an import filled where your sheet's cell is blank is listed too, and cleared only if you tick it.",
      "A plant in the sheet that you removed here is named, and can be brought back.",
      "An import cut short by closing the page says how far it got. The same sheet finishes it, or it can be undone.",
      "With nothing new to add, the import no longer offers to add 0 plants, and it no longer says a plant you have was skipped.",
      "A frost warning goes once its night is over.",
      "Backup counts your papers apart from your photographs.",
      "The growers' form says what it shows of where you grow: the hemisphere, and a zone or class if you choose one. Your town stays on your device."
    ]
  },
  {
    n: 401,
    date: '2026-12-25',
    reader: "A corrected spreadsheet's update can be undone for a day, and a cold figure that reads warm is no longer ranked.",
    figures: "A low read partly over the sea, or from fewer than 12 records, lost its rank among other species.",
    lines: [
      "My plants offers to undo a sheet's update for a day, as it does an import. A plant edited since is left as it is.",
      "The import says nothing changes until you press Update, and that new plants are added separately.",
      "A low read partly over the sea, or from fewer than 12 records, is no longer ranked among other species.",
      "\"About the genus\" no longer stops in the middle of a sentence, or on the heading of a list, for about 100 genera.",
      "The page on how it works gives the threshold of Kew's risk model: 0.433, not one half."
    ]
  },
  {
    n: 399,
    date: '2026-12-25',
    reader: "A corrected spreadsheet can now update the plants you already have, and a full review put right what it found.",
    lines: [
      "Import a sheet you have corrected and it shows what differs, old and new, before it changes any plant. Undo puts it back.",
      "The import suggests a name when the genus is a letter or two out, such as Astrophitum for Astrophytum.",
      "A pot you correct is always the pot shown, and a backup's spreadsheet gives the same one.",
      "Undo of an import covers all of it, also when it took two presses.",
      "\"About the genus\" quoted something else of the same name for about 170 genera: the novel for Dracula.",
      "Two pages showed another species' photographs, and 22 quoted a text that was not about them. All are mended.",
      "Settings, Privacy and the pages about the data say what the site does today. Seventeen statements were out of date."
    ]
  },
  {
    n: 398,
    date: '2026-12-25',
    reader: "A cold figure read partly over the sea now says “reads warm” in every list, not only on its own page.",
    figures: "About 700 species gained cold figures, 655 of them a zone.",
    lines: [
      "A record low from a weather cell under 80% land says “reads warm” in browse, search, the front page, Today and the shared card.",
      "Compare says it under each cold figure, where it marked one of three.",
      "The spreadsheet of a list has a column that says the same.",
      "About 700 species gained cold figures, 655 of them a zone: their weather was read again at the corrected share of land."
    ]
  },
  {
    n: 396,
    date: '2026-12-25',
    reader: "Search finds plants by everyday names typed as one word or misspelt, and Compare draws the rain by month.",
    lines: [
      "Search finds a plant by its everyday name typed as one word, or as two: snakeplant, stringofpearls, fox glove.",
      "A misspelt or one-word everyday name now leads to the plant that has that name. Where several do, one called “Common” comes first, then the most often grown.",
      "An older name two species share says so, and Enter opens the list.",
      "Search rows and front page tiles name the sources of their figures.",
      "Settings takes a town first, and says which hemisphere it gives.",
      "Compare shows rain by month, the height where each plant grows, and how many records its climate is read from.",
      "The import offers a species for an everyday name, and still files nothing by itself.",
      "The privacy page says where Cloudflare's check may appear."
    ]
  },
  {
    n: 395,
    date: '2026-12-25',
    reader: "A species known from fewer than 12 wild records no longer shows a hardiness zone; its temperatures stay.",
    figures: "Species read from fewer than 12 wild records lost their hardiness zone. Their temperatures stay.",
    lines: [
      "Species read from fewer than 12 wild records no longer show a hardiness zone. The page says “3 records: too few for a zone”, and keeps every temperature.",
      "A low from so few records says so in browse, in search and beside your own spaces.",
      "A link inside one of the six figures' sheets now closes the sheet and takes you to what it names.",
      "On a phone the month table keeps its heading row in sight as you scroll down it. The one chart opens in your months.",
      "“Set it beside where you grow” now takes your own coldest night outdoors.",
      "The zone's measured error is on the Questions page: at ten mountain stations it was 1.7 half zones off on average."
    ]
  },
  {
    n: 391,
    date: '2026-12-25',
    reader: "The cold on coasts and islands is read again: we had counted too much of a weather cell as land.",
    figures: "On coasts and islands about 420 species lost their cold figures and about 500 gained them; about 380 lost their zone and about 810 gained one.",
    lines: [
      "The share of a weather cell that is land came out too high on every coast, so some pages read their cold over the sea. It is counted on a finer map now. The error was ours.",
      "About 420 species lose their cold figures, because their weather cell is mostly sea or another terrain's. About 500 gain them.",
      "About 380 more keep their temperatures and lose the zone, and about 810 gain one.",
      "The Questions page gives the measured error on coasts: 1.8 °C at the median of 18 stations.",
      "Records GBIF files under a plant's own repeated name, as Sanguisorba minor subsp. minor, now count as the plant's."
    ]
  },
  {
    n: 394,
    date: '2026-12-24',
    reader: "A line removed from a plant's log takes back what it set, and changing many plants at once asks first.",
    lines: [
      "Removing a Repotted or a Died line puts the plant back as it was before the line. Lines written before today have nothing to put back, and the page says what stays.",
      "“Medium and pot” shows the newest pot recorded, with its day, whether from a repot or the plant's own page.",
      "Set… on several plants writes nothing while its box is empty. Clear is its own button, asks first, and can be undone.",
      "“No longer held…” asks why before it records anything, and Record has a line that leads to it.",
      "A list with no match says where it looked and what is elsewhere, and offers a search of the reference.",
      "Labels: the habitat line is off until you tick it, no longer prints a record low, and one label is shown enlarged.",
      "A plant's page says whose months it gives, and the months' real share of the year's rain.",
      "The cold-night bar says when a plant with no space is why it shows. Settings has a switch for botanical names first."
    ]
  },
  {
    n: 393,
    date: '2026-12-24',
    reader: "An import shows what it read and what it left out, and a backup holds more of what a new device needs.",
    lines: [
      "An import reads Excel's plain CSV with its accents and currency signs, and says how it read the file.",
      "A list pasted with columns is read as a sheet, so dates and field numbers go where they belong.",
      "The import's review counts each column's filled and blank cells, and names rows that repeat and rows with no name.",
      "Parents, and how a plant was taken, are kept in the notes when no field takes them.",
      "A corrected sheet run again leaves its changed lines out until you add them.",
      "Undoing an import counts the plants worked on since, and offers to keep them.",
      "A backup holds your papers as their own files, a list of whose photographs are whose, and more of this device's settings.",
      "A restore names plants in the file that were removed here, and can bring them back."
    ]
  },
  {
    n: 392,
    date: '2026-12-24',
    reader: 'A spreadsheet import now leaves an empty cell empty; it could give a plant the first plant\'s pot, collector or clone.',
    check: "If you imported a spreadsheet before 24 December 2026, check those plants against it: an empty cell could take the first plant's pot, collector, clone or another field.",
    checkAt: { href: '/plants/import', label: 'Open the same sheet in Import', text: "and it does this check for the plants your sheet numbers: it lists each value filled here where the sheet's cell is blank, and clears only those you tick." },
    lines: [
      'It happened to plants added together, up to 50 at a time, where the first had a value and a later one had none.',
      'What could be copied: the pot, collector, clone, locality and date collected, ITF2 codes, earlier names, who identified the plant and when, your own fields, and the day, reason and note of a plant no longer held.',
      'Not affected: the name, the day acquired, the source, the space, the notes and the price.',
      'Corrected on 25 December 2026: this entry said that no date and no note was affected. The date collected, and the note of a plant no longer held, could be.',
      'If you imported a sheet with such a column before today, check those plants against it. Your records are not changed for you.',
      'A sheet with earlier holders (an "ex" column) stopped part way and could add a plant twice. It now comes in whole.',
      'A pot\'s size keeps the unit its column names, and can be corrected without saying what the medium is.'
    ]
  },
  {
    n: 390,
    date: '2026-12-24',
    reader: 'A page now shows its text sooner on a slow connection, because its scripts are asked for after it.',
    lines: [
      'Some eighty script files used to share the line with the text and the letters. They are asked for once the text is in.',
      'In our tests on a slow phone\'s connection a species page first appeared after about 1.1 seconds, where it took 2.3. Its buttons were ready up to a third of a second later.'
    ]
  },
  {
    n: 389,
    date: '2026-12-24',
    reader: 'With three plants compared on a phone or a zoomed screen, the page no longer slides sideways.',
    lines: [
      'Words meant only for a screen reader stood outside the comparison and made the page wider than the screen.',
      'The three columns still scroll, in their own box.'
    ]
  },
  {
    n: 388,
    date: '2026-12-24',
    reader: 'A species page\'s top bar arrives whole, so the search box no longer moves as the page starts.',
    lines: [
      'The family, the genus, the plant\'s name and the back arrow in the top bar used to appear a moment after the page, and pushed the search box aside.',
      'They now come with the page itself.'
    ]
  },
  {
    n: 387,
    date: '2026-12-24',
    reader: 'The first page you open stays still while the site\'s letters arrive, and they are asked for sooner.',
    lines: [
      'A page used to be drawn in your device\'s own letters and then changed to the site\'s, which could move a line under your eye. Now it keeps the letters it was first drawn in.',
      'The front page, a species page and the rest ask for the site\'s letters before anything else, so on an ordinary connection the first page has them from the start.',
      'On a slow connection the first page may stay in your device\'s letters. The next page you open has the site\'s.'
    ]
  },
  {
    n: 386,
    date: '2026-12-24',
    reader: 'A new fixed copy of the whole reference can be downloaded from Zenodo and cited: 73,372 species.',
    lines: [
      'It replaces the copy of 7 December, whose files are now restricted: some positions in them were given more finely than the site\'s own rule.',
      'Its licence file names every source its files carry. "About the data" gives the DOI of this version, and the one that names every version.'
    ]
  },
  {
    n: 385,
    date: '2026-12-24',
    reader: 'The line on a plant\'s type specimen, missing from the species pages for about a day and a half, is back.',
    lines: [
      'Rebuilding every page on 22 and 23 December dropped the line. It is back from the same GBIF file, and 71,355 of the 71,367 pages that had been read for it say what they said before.',
      '2,000 newer pages have been read for a type specimen for the first time. 15,752 pages now name one.',
      'Each index of the site now counts the pages that hold each part, so a part that goes missing is seen before it is published.'
    ]
  },
  {
    n: 383,
    date: '2026-12-24',
    reader: 'A phone shows the plant first, a growing space stands beside its plants\' habitats, and no month is called yours unasked.',
    lines: [
      'A growing space\'s page sets its coldest night, or its light, beside the habitat of each plant in it, with the difference in words and the reason where a plant cannot be compared.',
      'My plants and Today lead with a plant\'s everyday name, the botanical name under it and the number at the row\'s end. "Lead with the number" puts the number first again.',
      'On a phone the front page shows its plant straight after the search. A species page opens with the first quoted sentence, and what you can do with the plant stands under the six figures.',
      '"Set it beside where you grow" shows your figure and the habitat\'s as two marks on one line, with no red or green.',
      'Until you say where you grow, months are the habitat\'s own and its hemisphere is named. Compare shows every species in its habitat\'s own months.',
      'A species page says which subspecies and varieties a plant includes, by Kew\'s World Checklist, and no longer lists them as other names for it.',
      'A photograph on a species page opens larger on the page, with its credit, its licence and its source. On a phone a dotted word opens its meaning in a sheet.',
      'The site says plainly where your plants are saved, what erases them, and when a backup is needed. A new plant\'s day acquired starts empty.'
    ]
  },
  {
    n: 382,
    date: '2026-12-24',
    reader: 'The pages of 888 very widely recorded plants were read again from even samples, and most of their coldest nights moved.',
    figures: "The average coldest night moved by over 2 °C on 713 very widely recorded species.",
    lines: [
      'They used to be read through GBIF\'s search, which gave some regions far more than their share. 763 now read one in forty of GBIF\'s records, by its own record number. The page says so.',
      '121 read GBIF\'s records from their native countries, cut to the native range. 105 of them now rest on 1,168 records or more in that range. The last four read all of GBIF\'s records, cut in the same way.',
      'The average coldest night moved by over 2 °C on 713 of them, and by over 5 °C on 548. No page lost its climate or that figure.',
      'They are back in the front page\'s list and among the closest climates. Their records were not checked for notes that say the plant was planted, and each page says that.'
    ]
  },
  {
    n: 377,
    date: '2026-12-24',
    reader: 'Plants in CITES Appendix III, and those whose listing is not decided, now have their points rounded too.',
    lines: [
      'That is 1,149 more species pages. Each says which case it is, beside its map.',
      '16 species whose genus is drawn differently by CITES and by Kew now say "Listed in Appendix II at least", where they said it was not decided.'
    ]
  },
  {
    n: 375,
    date: '2026-12-24',
    reader: 'For plants CITES lists, the marker and the spot the climate is read at were not rounded as the site said; they are now.',
    lines: [
      'Only the record points were. The marker, the spot the climate is read at and the same positions in the page\'s file and the export are rounded to 0.1° now. No climate figure changes.',
      'No page or file gives the words iNaturalist holds for where a photograph was taken: some name a street.'
    ]
  },
  {
    n: 384,
    date: '2026-12-23',
    reader: 'Some 11,000 species pages now read their coldest nights at a better spot, so that figure, and often the zone, has moved.',
    figures: "The average coldest night moved by over 2 °C on 7,566 species.",
    lines: [
      '6,456 pages now read them at the spot nearest the middle of where their plant typically grows. 4,740 on a coast now use a weather cell that is mostly land.',
      'The average coldest night moved by over 2 °C on 7,566 of them, and by over 5 °C on 989.',
      'The range that other typical places read now stands beside that figure on some 38,000 more pages.'
    ]
  },
  {
    n: 376,
    date: '2026-12-23',
    reader: 'The pages of 866 very widely recorded plants now say their climate rests on an uneven reading, and is being read again.',
    lines: [
      'Those pages said the spot their cold is read at was close to the middle of where the plant grows. For the common oak and ivy, among others, that was not so.',
      'Until they are read again they are not named as the closest climate of another plant, nor chosen for the front page.',
      'On a coast, a cold figure from a weather cell under 80% land now says that it reads warm. It gives no hardiness zone, and "no frost" is "no frost read in this weather cell".',
      'Comparisons with such a figure are still made, with the same warning after them.'
    ]
  },
  {
    n: 374,
    date: '2026-12-23',
    reader: 'Beside a plant\'s average coldest night, its page now shows what the other equally typical places read.',
    lines: [
      'The coldest-night figure is read at one typical place, and others are as typical. The card gives the range they read, or says why there is none.',
      'How cold it gets gives the run of hardiness zones across those places. The zone under the name stays the shown place\'s.',
      'Set it beside where you grow says neither warmer nor cooler where your figure is within that range.',
      'Compare marks the coldest nights as different only where the two plants\' ranges do not meet.',
      'A figure\'s sheet no longer shows its text over its title as it is scrolled.'
    ]
  },
  {
    n: 373,
    date: '2026-12-23',
    reader: 'Under the coldest night, a species page now says how many other places are as typical as the one it reads.',
    lines: [
      'Those places can have coldest nights several degrees apart: on at least 59% of 1,923 pages drawn at random, by more than 3 °C. "How we know" now says how many there are.',
      'A page whose place was chosen before the rule of round 372 says since when it has read it "or earlier", as the day itself is not known.',
      'How it is made names the rows of photographs as the pages do.'
    ]
  },
  {
    n: 372,
    date: '2026-12-23',
    reader: 'A species page now keeps the place its cold figures are read at, while that place still fits.',
    lines: [
      'On about 1,300 pages the coldest night moved on 22 December though the records had hardly changed. A page now keeps its place while it still fits.',
      'Under the coldest night, "How we know" says why that place, since when, and how many records there were then.',
      'How it is made gives the rule in full, and what it was measured to do. It makes the figure steadier, not truer.',
      'The 2,764 pages that GBIF had not answered for now read its records of 22 December too, all but one.',
      'A photograph\'s licence on the front page is a link to the licence.',
      'On a wide screen the front page\'s line on the season stands beside the photograph.'
    ]
  },
  {
    n: 371,
    date: '2026-12-22',
    reader: 'The front page opens with Welwitschia, a desert plant of Angola and Namibia.',
    lines: [
      'It stands under the search every day, where a different plant stood each day. Its figures are its own page\'s.',
      'Its photograph was taken in Namibia, where the plant is native, and iNaturalist does not mark the plant cultivated. It is larger than the plant\'s picture was.',
      'How it is made says that this is a choice and not a rule, and which plant stands in if its page cannot be read.',
      'On a phone, Compare with three plants no longer cuts off a long name.',
      'Compare gives a year\'s rain once, and says how the average coldest night was worked out.',
      'A species page\'s "How we know" says when GBIF\'s total is not on the page.'
    ]
  },
  {
    n: 370,
    date: '2026-12-22',
    reader: 'Compare gives each figure once, with its source, and on a phone all five for two plants are on one screen.',
    lines: [
      'It gave the warmest month, the rain and the light twice, under two names. How each is read opens from its row.',
      'A search result found by an older name says so on the results page, as the search box does.',
      'A name typed in My plants no longer lists plants of another genus with nothing to say why.'
    ]
  },
  {
    n: 369,
    date: '2026-12-22',
    reader: 'On a phone, Filters opens over the list and leaves it where it was, and Compare leads with five figures.',
    lines: [
      'The foot of the filters says how many species have no figure for a filter in use, and are left out.',
      'Compare names its first five figures as the species pages do.'
    ]
  },
  {
    n: 368,
    date: '2026-12-22',
    reader: 'Add a plant by the everyday name you know, and that name leads on its page, in My plants and on Today.',
    lines: [
      'The botanical name stays beside it. Labels, exports and reports keep the botanical name, where the plant has one.',
      '"Just call it" keeps any name you type. "Name you use", in a plant\'s Edit, sets or changes it later.',
      'The day a plant came is under More on the add form.'
    ]
  },
  {
    n: 367,
    date: '2026-12-22',
    reader: 'With no report published yet, Growers says so first, and what a report holds, before the way to write one.',
    lines: [
      'Growers opens with what there is to read. The form to write a report follows it.',
      'Guides said a grower\'s own report needs no editor. A first report is read by the editor, and both pages now say so.'
    ]
  },
  {
    n: 366,
    date: '2026-12-22',
    reader: 'A search such as "plants native to Mexico" opens the country and each of its regions, never one unrelated plant.',
    lines: [
      'A sentence that names a place lists places, each with its count of species.',
      'A genus not spelt as typed is headed "The nearest name". Where nothing matches, the page offers to add the name to your plants, or to browse by place.'
    ]
  },
  {
    n: 365,
    date: '2026-12-22',
    reader: 'Where you have set no watering rhythm, Today now says that, and no longer says "All caught up".',
    lines: [
      'With no rhythm set, Today offers to set one, or to keep a log without watering reminders.',
      'The backup line says what is on this device only: your plants, their log and photographs. It counted changes before.',
      '"This month where they grow wild" shows five species first, those added last before the others.'
    ]
  },
  {
    n: 364,
    date: '2026-12-22',
    reader: 'A coldest night you set is no longer compared with a habitat\'s average nights, only with its average coldest night of the year.',
    lines: [
      'In "See it month by month" a coldest night, or the temperature a greenhouse is held at, is set beside the habitat\'s average coldest night of the year alone. A room at night is still set beside average nights.',
      'The line under the six figures says how many species have a height on record, and a height\'s sheet says where a cell has none.'
    ]
  },
  {
    n: 362,
    date: '2026-12-22',
    reader: "Most species pages now read GBIF's records of 22 December 2026, so some habitat figures and photographs have changed.",
    figures: "Over 70,000 species pages were built again from GBIF's records of 22 December 2026.",
    lines: [
      "Over 70,000 species pages were built again from GBIF's records of 22 December 2026. The rest still read older ones; every page says which.",
      'More species have a habitat climate and a height on record.',
      'Most figures hold still. Where many more records were found, a typical spot can move, and its coldest night with it.',
      'More threatened plants now have their locations given only roughly by iNaturalist, so a few pages lost their climate.'
    ]
  },
  {
    n: 361,
    date: '2026-12-22',
    reader: 'Each of the six figures on a species page has a bar that shows where the habitat sits among the species with that figure.',
    lines: [
      'Under each of the six figures a bar shows where the habitat sits among the species with a habitat climate here.',
      'The figure\'s sheet says it in words, and gives how many species were counted.'
    ]
  },
  {
    n: 360,
    date: '2026-12-22',
    reader: 'The front page now shows a real plant from the reference each day, and what you can do here.',
    lines: [
      "Under the search is today's plant: its year where it grows wild, three of its figures with their sources, and how they were worked out.",
      'The plant is chosen by a stated rule from the fifty species most recorded in cultivation, one a day.',
      'Nine doors show what the site does, for someone with a plant, someone choosing one and someone keeping a collection.',
      "A new section shows the three kinds of line on a plant's page, with links to check one of them yourself.",
      'The lists and the day of the last change are at the foot of the page. Today\'s plant and the search\'s examples stand in for the species to start with.',
      "The footer now says which cookies the site sets, and that a page's fonts, photographs and scripts come from the site's own addresses."
    ]
  },
  {
    n: 359,
    date: '2026-12-22',
    reader: 'Set your windowsill, greenhouse, lamp or garden beside a plant\'s habitat, on its page.',
    lines: [
      'A species page sets your own figure beside its habitat\'s: outdoors, a greenhouse, a windowsill or under lights.',
      'The coldest you enter is compared with the average coldest night of the year: there, in the year\'s "Compare with" and on your plant\'s page.'
    ]
  },
  {
    n: 358,
    date: '2026-12-22',
    reader: 'Tap any of the six figures on a species page to see where it comes from, step by step.',
    lines: [
      'Each of the six figures on a species page opens a sheet: the records it began with, those kept, the places read and the source.',
      'The top of the page has a new order, and a first visit says what the site is and is not.',
      'Brief and Full, beside the plant\'s family, fold or open every section, and your choice is kept on this device.',
      'On a phone the sections\' names stay under the top bar as you scroll.',
      'How cold it gets gives the lowest night on record, the average coldest night of the year and the cold floor, in that order.'
    ]
  },
  {
    n: 355,
    date: '2026-12-22',
    reader: 'Search for a plant by its everyday name, such as pothos or snake plant, and a species growers record under that name comes first.',
    lines: [
      'An everyday name typed whole puts one species first, chosen mainly by its observations marked cultivated on iNaturalist; the genus of that name follows.',
      'Each row shows the name that matched, and the full rule is in How it is made.',
      "A species' mean yearly lowest night is the same figure wherever it is shown, in °C and °F. The USDA zone of 491 species' habitats moves by half a zone."
    ]
  },
  {
    n: 351,
    date: '2026-12-21',
    reader: 'A species at random now always opens one with a photograph and a habitat climate.',
    lines: [
      'A species at random now always opens one with a photograph and a habitat climate.',
      'Search for a genus and the start of a second word, and the most grown species come first.'
    ]
  },
  {
    n: 349,
    date: '2026-12-21',
    reader: 'A record whose own notes say the plant was planted or tended no longer counts as wild, and the page says how many.',
    lines: [
      'A record whose own habitat notes, remarks or field notes say the plant was planted or tended is left out of the map, the habitat climate and the counts; the words are read by a fixed list.',
      'The line under the records map says how many records in range were left out for this; where records were not checked for such notes, it says so.',
      "The records read through GBIF's search are cited by a new GBIF derived dataset, registered on 21 December 2026: 4,871 datasets, 4,316,640 records."
    ]
  },
  {
    n: 345,
    date: '2026-12-20',
    reader: 'In Safari on a computer, the front page now appears at once instead of waiting for its photographs to arrive.',
    lines: [
      'Safari drew nothing of the front page at desktop widths until the photographs had come in; on a slow connection that left a blank window for seconds.',
      'The page looks exactly as before: the year chart in the lead card is now sized so that Safari counts it as something to draw.',
      'A test now holds the photographs back for 10 seconds and checks that the page appears within 2.'
    ]
  },
  {
    n: 344,
    date: '2026-12-19',
    reader: "A species page whose GBIF download holds more of its records than it reads now says it read at most 2,000 of them.",
    lines: [
      'Its record names the download and how many of the plant\'s records it holds, and says the 2,000 were chosen the same way for every page.',
      'Until now nothing on such a page said that its map and its figures rest on part of its records.'
    ]
  },
  {
    n: 343,
    date: '2026-12-19',
    reader: 'A species page\'s rock line now also counts the places it could not read.',
    lines: [
      'On the US and European rock maps, the line in "What it grows on" now ends by counting the places whose records are rounded or withheld, which the line cannot read.',
      'It follows the places on no mapped unit and those outside the map, so you can tell a place the map leaves out from one the line never read.',
      'No line names fewer rock types to make room for it.'
    ]
  },
  {
    n: 342,
    date: '2026-12-19',
    reader: 'The Changes page now gives each round its one plain sentence under its heading, as the front page and the feed already did.',
    lines: [
      'Until now the sentence was on the front page and in the feed\'s titles alone, so a round\'s lines on Changes could leave unsaid what they were about.',
      'The sentence is the same one the feed titles each round with.'
    ]
  },
  {
    n: 340,
    date: '2026-12-19',
    reader: 'Search boxes now say "Search plants", which fits whole in the top bar at every width; they still find genera, families and regions.',
    lines: [
      'Beside a long page name, or on a narrower screen, the top bar\'s search box cut its words short, as in "Search a plant, a ge".',
      'Every search box but Compare\'s now says "Search plants", which fits whole at every width; what it finds is unchanged.',
      'The labels page\'s filter now says "Filter by name or number", which a phone no longer cuts short.'
    ]
  },
  {
    n: 339,
    date: '2026-12-19',
    reader: "Before the page's scripts start, or with scripts off, a letter followed in the front page's list stays at its heading when fonts arrive.",
    lines: [
      'Until this fix, a slow font could move the letter up by about 22 pixels once the page had loaded, on a wide screen.',
      'With scripts on, the list fills in and keeps its scroll as before.'
    ]
  },
  {
    n: 337,
    date: '2026-12-19',
    reader: 'On a phone, opening search from the top bar keeps the page where you were reading.',
    lines: [
      'In Safari\'s engine, as tested on a phone-sized screen, the page under the search sheet could jump about 50 pixels as the sheet opened.',
      'The page stays put while the sheet is open, until you scroll it yourself.'
    ]
  },
  {
    n: 336,
    date: '2026-12-19',
    reader: "On a phone, the photographs pill over a species page's lead photograph takes you to its photographs again, not to the photograph's own page.",
    lines: [
      'With the lead photograph loaded, a tap on the pill opened the photograph\'s own page instead: the credit line\'s tap area, made for a finger, covered the whole photograph.',
      'It covers the credit line alone now, and the pill takes its own taps.'
    ]
  },
  {
    n: 332,
    date: '2026-12-19',
    reader: 'On a phone, a list of species folds its order into one line, so the plants start higher on the screen.',
    lines: [
      'The fold says the order now ("Order: A–Z") and opens to the others; on a wider screen the order line is as it was.',
      'A species page\'s "Published in" line says the day the Biodiversity Heritage Library was asked for its page.',
      'On a phone, a species page no longer moves up as it starts; on a plant\'s page, "+ Add" no longer moves as your collection opens.',
      'The /labels page no longer drops when a species sheet\'s read line arrives.'
    ]
  },
  {
    n: 331,
    date: '2026-12-19',
    reader: "The top bar shows the page's own name beside Back as the page appears, and no longer shifts when the page starts.",
    lines: [
      'The name in the top bar used to arrive a moment after the page, and pushed the search box and the links aside; it is now drawn with the page.',
      'On a plant, batch or space, the bar keeps the name\'s room until the device has read it, so its arrival moves nothing.',
      'Wider than a phone, the bar now shows the page\'s own name alone, as it did on a phone; Back leads up, and screen readers still read the whole trail.',
      'At 1280 px, the name in the bar (Compare, or a species\' name) is no longer cut short beside the search box.'
    ]
  },
  {
    n: 326,
    date: '2026-12-19',
    reader: 'A species page says how cold its soil gets near the surface in the coldest month, from a model fitted to soil loggers.',
    lines: [
      '"How cold it gets" gains a row: the soil\'s coldest-month minimum, 0 to 5 cm deep, as the median across its places with the 10th to 90th percentile.',
      'The row says it is a model fitted to soil loggers, not a measurement at those places, and the glossary explains the figure.',
      'The data page says how many pages the maps were not asked for, because their GBIF records are not in the download that was read.'
    ]
  },
  {
    n: 325,
    date: '2026-12-19',
    reader: 'A species page with wild places in the lower 48 states says which rock lies under them, from the USGS map.',
    lines: [
      '"What it grows on" gains a row, "Mapped rock under its places · USGS map": how many of its places lie inside the map, and the classes of rock under the most of them, with their leading rock types.',
      'Where none, or fewer than three, of its places lie on a mapped unit, "Lists asked for this page" says which.',
      'The data page, the sources page and the page on how the reference is built name the map.'
    ]
  },
  {
    n: 324,
    date: '2026-12-19',
    reader: 'A species page with wild places in Europe says which rock lies under them, from a geological map of Europe.',
    lines: [
      '"What it grows on" gains a row, "Mapped rock under its places · EGDI map": how many of its places lie inside the map, and the rock types under the most of them.',
      'Where fewer than three of its places lie on a mapped unit, "Lists asked for this page" says so in place of a row.',
      'The data page, the sources page and the page on how the reference is built name the map.'
    ]
  },
  {
    n: 334,
    date: '2026-12-18',
    reader: "In inches, a species page's month table saved as CSV now holds rain in inches, as the table shows it.",
    lines: [
      'Until this fix, the month table\'s CSV gave rain in millimetres under an inches header: the three rain columns, and your own rain column with a comparison on.',
      'Rain is now written as the table prints it, two decimals under an inch and one from an inch up; in millimetres the file is as before.'
    ]
  },
  {
    n: 333,
    date: '2026-12-18',
    reader: 'The footer gives the number of sources and links the data page, which names each with its version or day read and licence.',
    lines: [
      'The footer no longer lists the sources by name: it gives their number and links the data page, whose table has a row for each source, with its version or the day it was read, and its licence.',
      'The site named CC BY 4.0 as the licence of Kew\'s World Checklist of Vascular Plants until this round.',
      'The README inside the file the site read (version 16, extracted 4 June 2026) says CC BY 3.0, and the site now says that.'
    ]
  },
  {
    n: 329,
    date: '2026-12-18',
    reader: 'On a species page, the heat card among the six figures now says "warmest month, daily high", as the front page does.',
    lines: [
      'The card said "warmest month\'s daily high"; on a phone in Chrome it took three lines, and the six figures ended under the tab bar.',
      'With the front page\'s words it takes two lines, and on a 390 px phone the six end above the tab bar in Chrome, Firefox and Safari\'s engine.'
    ]
  },
  {
    n: 323,
    date: '2026-12-18',
    reader: 'A species page from the Americas says how many of its records lie on ultramafic rock, from a published map.',
    lines: [
      '"What it grows on" gains a row, "Mapped rock under its records · ultramafic map", where at least two, and a tenth or more, of its records with exact coordinates lie on the map of ultramafic soils of the Americas.',
      '"Lists asked for this page" says, for every page the map covers, whether it took an entry, and if not, which of three reasons held.',
      'The data page lists the map with its version and licence, and the sources page and the page on how the reference is built name it.'
    ]
  },
  {
    n: 320,
    date: '2026-12-18',
    reader: "Where a species' photograph fails after its page is drawn, the page no longer rises under the reader.",
    lines: [
      'On a species page, a photograph that failed to load after the page was drawn took its credit line with it, and everything under it rose, about 50 px on a phone.',
      'The photograph\'s room now stays as it was, the credit\'s lines with it, empty; the placeholder says the photograph did not load, and "The photograph\'s own page" is still a link over it.'
    ]
  },
  {
    n: 318,
    date: '2026-12-18',
    reader: "The growers page, My plants, Today and the phone's top bar hold their room from the start, so nothing moves as your plants arrive.",
    lines: [
      'On a phone, the top bar no longer shows More for a moment before the page starts, so the search button stays where it is.',
      'The growers page holds the room for your growing plants from the first moment, so the form under them no longer jumps when they arrive.',
      'My plants draws its two columns from the first moment when you keep two plants or more, so Add a plant and the menu stay put.',
      'Today waits at most 0.6 s for its first list, so the sections under it are drawn where they stay, not pushed down.',
      'On the compare page, a photograph that fails to load keeps its credit line\'s room, so the rows under it no longer rise.'
    ]
  },
  {
    n: 311,
    date: '2026-12-18',
    reader: 'Every list of species that shows habitat figures now says, in one line, their sources and the days they were read.',
    lines: [
      'Search, the browse, family, genus, group and region pages, and the genus print sheet say under their rows where the habitat figures come from (CHELSA and NASA POWER) and the day, or span of days, the rows shown were read.',
      'So do Today, the frost list, the labels page and the similar-habitat strip on a species page; the growers\' tiles say the species page\'s own sources and day beside the habitat\'s figures.',
      'Each line ends by saying that each species page gives its own day. A list whose reference was built before the day was kept says the day read is not held for its rows, rather than give a span.'
    ]
  },
  {
    n: 309,
    date: '2026-12-18',
    reader: 'Compare, the front page\'s pair and a plant\'s record say the day each habitat figure was read.',
    lines: [
      'The compare page says, under its table, each figure\'s source and the day it was read: one line where the species agree, one for each where they differ.',
      'The front page\'s pair of species says the same under its five figures, and the compare page shows those five figures in the same words among its own.',
      'A plant\'s record says the day its habitat\'s figures were read, and so does the comparison shown when a plant is added.',
      'Where a front-page photograph fails after the page is drawn, the page no longer rises under the reader: its credit\'s room stays, empty.'
    ]
  },
  {
    n: 316,
    date: '2026-12-17',
    reader: "A plant's page no longer moves its Log and the rows under it when the species' figures arrive.",
    lines: [
      'On a plant\'s page, the habitat cards and the notes about its name arrive with the species\' figures; they used to push the Log and every row under it down, sometimes as you pressed one.',
      'The part of the page under the buttons now waits for those figures, for at most 0.6 s, and says "Reading the species sheet…" meanwhile.',
      'When the figures take longer, that visit shows them at the foot of the page, under every row.',
      'A page that has nothing to wait for (the figures already read, the device offline, or a hybrid with no space to compare) is drawn at once.',
      'The room at the top for the reference\'s photograph, or its offer, stays when none comes, so the buttons stay put; with photographs on it is an "Add a photo" tile that says why it is empty.',
      'A plant just added shows how it compares with its habitat under the buttons. When the figures come late, that line says "Against its habitat: at the foot of this page" and links it.',
      'The notes about a plant\'s name (no species page under it, "Is it an older name?", a page found under another name) now stand together under the buttons, with the other name notices.',
      'A plant\'s first line says "Acquired" and the day you acquired it, or "Acquired, day not recorded"; it said "Added", which the card under it uses for the day you entered it.'
    ]
  },
  {
    n: 305,
    date: '2026-12-17',
    reader: 'On a species page, the Ecoregion row of "What it is" now comes after Life form and Group.',
    lines: [
      'In "What it is" on a species page the rows read Family, Described by, Native to, Life form, Group, then Ecoregion; Ecoregion stood before Life form.',
      'Nothing else on the page moves, and every row says what it said before.'
    ]
  },
  {
    n: 273,
    date: '2026-12-17',
    reader: 'Growers opens on the latest reports, Compare offers three pairs, and on a phone the search opens over the page you are reading.',
    lines: [
      'Once a report is live, Growers leads with the latest reports and the guides, then "Write your own"; "How this works" is behind its link.',
      'An empty Compare offers three pairs, each with the one figure that sets them apart, read from the two species\' pages; /about/how says the rule.',
      'On a phone the magnifier opens a search sheet over the page, with Search and Cancel; Cancel or Escape leaves the page where it was.',
      'From 1,200 px the top bar holds Growers and Compare; below that they stay under More.',
      'Every page that searches says the same thing past the limit, the wait rounded up to the minute.'
    ]
  },
  {
    n: 274,
    date: '2026-12-16',
    reader: 'My plants starts with one button and the example; a plant\'s record and Today put what you use first.',
    lines: [
      'On a first visit My plants has one main button, "Add your first plant", with the example collection right under it.',
      'With plants, a line says how many Today has to look at and where, and leads there.',
      'Each row shows the plant\'s own newest photograph, or a camera tile, never the species photograph, and one line of space and watering.',
      'Sort, space and views share one row, the filters beside the search; "Select several" is at the foot of the list. On a wide screen, spaces and views are a column at the left.',
      'A plant\'s record leads with its photograph, its number and name, then Water, Photo, Record… and the species page in one row.',
      'This month at the habitat is a card of three figures, days, nights and rain, each in its colour.',
      'The log, the photographs and the sections below are one line each, opened in place; the log opens when you record something.',
      'On Today, a plant\'s days are in the heat colour, and with no location set, the frost watch is a card with "Use my location" and "Or find a town".'
    ]
  },
  {
    n: 272,
    date: '2026-12-16',
    reader: 'A species page sets where you grow in place: your location, a greenhouse, a windowsill or lights, then compares it with the habitat.',
    lines: [
      'A species page\'s "Add a greenhouse", "Add a windowsill" and "Add a shelf with a lamp" open one sheet on the page, asking a figure or two.',
      'A space saved there is named for its kind and is an ordinary space under My plants › Spaces. A note says what was saved, with Undo.',
      'A shelf with its lamp\'s hours set counts as under lights without a light reading: you get the habitat\'s day length and the lamp table.'
    ]
  },
  {
    n: 271,
    date: '2026-12-16',
    reader: 'The front page now shows the three parts of the site: the reference, growers\' reports and your own record, each with a real example.',
    lines: [
      'The day\'s species heads the page with its photograph, its year by month and its six figures, and every source named with the day it was read.',
      'Two species stand side by side, five figures each from their own pages, with a link that opens them in Compare.',
      'The newest report the editor has read appears as a card, and My plants previews your collection, or the example\'s, with its real figures.',
      'Every page\'s footer names the licence, the GNU AGPL 3.0, and links the source code.'
    ]
  },
  {
    n: 270,
    date: '2026-12-16',
    reader: 'Wide screens show a species page in two columns: photograph, six figures and section index at left; name and sections at right.',
    lines: [
      'From 900 px the photograph, the six figures and the compare row stand at the left over an index giving each section\'s one fact; it stays in the window as you read. The name heads the right column.',
      'Cultivation, From growers, Photographs, Related, Names & registers and Literature are rows that open in place; "How cold it gets" gives four figures, with the cold floor.',
      'Under the year\'s charts each month\'s figures stand under its month.'
    ]
  },
  {
    n: 269,
    date: '2026-12-16',
    reader: "A species page says what the plant is and where it is native under its name, and what its six figures rest on.",
    lines: [
      'Under the common names, Kew\'s word for the plant\'s form and its native regions; under the six figures, how many wild records and cells they come from, and which figure is at one spot.',
      'A row under the figures compares the plant with where you grow it. On a phone the trail stays one line, so nothing under it moves as your plants are read.',
      'The year\'s table colours each column as its measure, and "What it is", closed, opens with the Wikipedia quotation or Kew\'s description.'
    ]
  },
  {
    n: 280,
    date: '2026-12-15',
    reader: "Buttons stay where they are while a page finishes reading, and a species page's cold figures start with the lowest night.",
    lines: [
      'Settings, Backup, Sync, My plants, Labels, Today, a plant\'s page and the front page keep room for lines that arrive late, so nothing you are about to press moves under your finger.',
      'A species page you grow keeps the room for "You grow" from the first paint; this device remembers which species you grow to do it, and /about/privacy names what it keeps.',
      '"How cold it gets" starts with the lowest night of the years read, and its year. The hottest day is left to the six answers above it.'
    ]
  },
  {
    n: 278,
    date: '2026-12-15',
    reader: "A species page names its name's type specimen, with the herbarium that holds it, from the herbaria's open records on GBIF.",
    lines: [
      'Under where the name was published, the names block gives the holotype, else the lectotype or neotype, else a duplicate, with its herbarium and the year collected.',
      'Where the sheet carries another name that shares the type, the line names it.',
      "A sheet is read for the page only where its typified name is the page's, or its own name, status and year fit; a sheet another of the plant's names could own is left out.",
      'A page with none says none was found among the openly licensed records read.'
    ]
  },
  {
    n: 277,
    date: '2026-12-15',
    reader: 'A species page names the ecoregions its wild records fall in, from the RESOLVE Ecoregions 2017 map, with their biomes.',
    lines: [
      'Where it grows wild names up to three ecoregions its wild records fall in, each with the places it holds; "and N more" opens the rest.',
      'An ecoregion is named only where it holds at least a tenth of the places and at least two, so one record near a border names none.',
      'A page whose records spread thin says how many ecoregions they are spread across, and that none holds a tenth.',
      'The facts list gives the ecoregion holding the most places; the glossary explains ecoregion and biome.'
    ]
  },
  {
    n: 276,
    date: '2026-12-15',
    reader: "A species page gives the plant's IUCN Red List category and the year it was assessed, with a link, by IUCN's permission.",
    lines: [
      "A species page the IUCN Red List has assessed shows its global category in IUCN's words beside the CITES mark, with the year it was assessed.",
      "The record links the assessment and cites the Red List's version and the day it was read.",
      "Where IUCN assessed the plant under another of its names, the line says \"assessed as\" that name; where the Red List holds no assessment, the record says so and shows Kew's prediction open.",
      "The category is shown by IUCN's written permission and is left out of every download: the species files, the CSV, the feed and the deposit."
    ]
  },
  {
    n: 268,
    date: '2026-12-15',
    reader: 'A calmer look: a paper ground, headings in a serif, one style for buttons, fields and labels, and plainer words across the site.',
    lines: [
      'The page ground is a warm paper white; cards sit on it with a thin edge and no shadow, in both themes.',
      'Headings are set in Source Serif 4, the face the scientific names already use, at one weight. Its files are smaller than the italic it replaces: about 90 KB less to fetch on a first visit.',
      'Buttons, fields, chips and the small capital labels share one style. Water is always the rain colour and never green.',
      "Sentences across the site are shorter and plainer, with the same claims; where something was not checked or did not answer, it still says so. Batches is named Propagation."
    ]
  },
  {
    n: 257,
    date: '2026-12-12',
    reader: "The site no longer names a growing season: it says when the rain falls, and a plant's page offers you those months to set.",
    lines: [
      "A species page says \"wet summers\" or \"wet winters\" and whether the rainy months are warmer or cooler than the year; it no longer reads them as a growing season, which would be the plant's, not the habitat's.",
      "A plant's page no longer suggests a summer-grower or a winter-grower. Where its habitat has wet summers or winters it says where the rain falls and offers the other months as rest months; elsewhere it says why nothing is offered.",
      "Under 120 mm of rain a year, or with rain spread over eight months or more, nothing is offered.",
      "Seasons suggested before this change were the site's reading of the habitat, not of the plant. One you confirmed is kept, and said as set by you from its habitat."
    ]
  },
  {
    n: 256,
    date: '2026-12-12',
    reader: "Small fixes across the site, three lines a species in browse on a phone, and the hemisphere asked first in a report from memory.",
    lines: [
      "On a phone the month table no longer widens the page, and browse lists each species in three lines with its figures said in words, a figure not in the index said so.",
      "A species with no habitat climate says why inside its habitat section; the line under the six figures says each thing once.",
      "A report from memory asks your hemisphere just above the months; the report form's foot says what is still to choose in a sentence.",
      "A tap on a plant's photograph opens it even while a newer photograph takes the cover, and the cover keeps its size meanwhile."
    ]
  },
  {
    n: 252,
    date: '2026-12-11',
    reader: "A species page counts every photograph by its mark, says the day it last changed, and no longer mentions the soil.",
    lines: [
      "The photographs whose source marks neither cultivated nor not (GBIF's and Commons') are counted beside iNaturalist's two marks and have their own button, so the groups add up to all.",
      "Where a source's figures were written after a page was built, \"Where this page came from\" and the citation give the day the page last changed beside the day it was built.",
      "The soil's pH and texture are not planned, so the species page no longer lists them as not in the reference yet."
    ]
  },
  {
    n: 250,
    date: '2026-12-10',
    reader: 'Ready-made views, a species at random, and Compare from any browse list.',
    lines: [
      "Ready-made views (/views) are browse addresses made by rule, each named by its filters and counted as the address gives today.",
      'A species at random opens any species of the reference, each as likely as the next.',
      "A browse list's rows and a species page's related tiles have Compare, which puts the species in the compare tray."
    ]
  },
  {
    n: 247,
    date: '2026-12-10',
    reader: 'On a phone every link and button is at least 44 pixels to the finger, and nothing on the page moved for it.',
    lines: [
      "The source lines under the habitat's figures keep each figure beside its unit, as the sentences do.",
      'Small links set alone, the register links, the crumbs and the short labels take a larger invisible tap area.'
    ]
  },
  {
    n: 246,
    date: '2026-12-09',
    reader: 'A figure and its unit now stay on one line, even on a narrow phone.',
    lines: [
      'Temperatures, rain, lengths, distances and light keep their unit beside them in every sentence.',
      'Pages built before this change print their stored sentences the same way.'
    ]
  },
  {
    n: 245,
    date: '2026-12-09',
    reader: 'Comparing with another species no longer reopens its list of matches once one is picked, and phones are not told to press Enter.',
    lines: [
      'The name a pick writes into the box is not searched again.',
      "The search list's Enter badge shows only on a device with a keyboard and a mouse or trackpad."
    ]
  },
  {
    n: 244,
    date: '2026-12-09',
    reader: "Growers' reports: a slip sent back is corrected in place with its photograph, and a post the server took is never called failed.",
    lines: [
      'A report from memory keeps its draft apart from the others on its species; a name the editor refused is not offered again with each post.',
      "A report moved to a species of another genus is counted in that genus; a second device uses the grower's key the first made.",
      "The editor's desk says when it has no connection, and its buttons work again."
    ]
  },
  {
    n: 243,
    date: '2026-12-08',
    reader: 'Flowering by month counts plants seen north and south of the equator apart, so two seasons are no longer drawn as one.',
    lines: [
      'Hydrangea macrophylla, from Japan, drew its tallest month in January: its southern summer, summed with the north.',
      'Where both sides hold observations, a switch shows the other: your side first when the site knows it, else the habitat\'s.',
      'No month is moved: each side keeps the calendar it was seen in.'
    ]
  },
  {
    n: 242,
    date: '2026-12-08',
    reader: 'More species pages give an English name from Wikidata, and three kinds of name that are not English names are refused.',
    lines: [
      "Pages that GBIF gives no English name now read their Wikidata item's English names, by the rule other pages use.",
      'Refused, and said in the record: a genus from one of Kew\'s names for the species, named alone.',
      'Refused too: a name with an accented capital inside a word, and a name that gives a genus twice.'
    ]
  },
  {
    n: 241,
    date: '2026-12-08',
    reader: 'On a phone, the row of sections on a species page marks the section you are reading and keeps its tab in view.',
    lines: [
      'As you scroll a species page, the marked tab moves to the middle of the row; it could sit cut off at the edge.',
      'From growers is marked while you read it, and a tap on it lands its heading where the other sections land theirs.',
      'Spaces lost at the start of 26 short phrases are back, such as "lowest. The cold floor" on a species page.',
      "A shared species page gives its photograph's size, the photographs button takes a full tap, and the units switch is one named group.",
      'Links within a line of words on the browse pages are underlined, and /growers/write with no species leads to where a report is started.'
    ]
  },
  {
    n: 240,
    date: '2026-12-08',
    reader: 'The common dandelion is found by "dandelion", and searches such as "Turk\'s cap" find their plant.',
    lines: [
      "The common dandelion's page takes its English names from GBIF under the key it was matched to by hand, and is headed by them.",
      'A name in another script, quoted in a Wikipedia lead, no longer heads a page: Camellia sasanqua was headed by its Japanese name.',
      'A search of two words that are each very common starts, such as "Turk\'s cap", found nothing; it now finds the plant.'
    ]
  },
  {
    n: 239,
    date: '2026-12-08',
    reader: 'On a phone, the lead photograph of a species page is now the lighter copy, so the first screen draws sooner.',
    lines: [
      "A phone is now sent the lighter copy of each lead photograph that round 206 made, on species pages, the front page, Compare and a plant's own page.",
      'The same photograph, credit and licence; a photograph that is not a JPEG is sent as it was made.'
    ]
  },
  {
    n: 238,
    date: '2026-12-07',
    reader: 'A fixed copy of the reference as built on 7 December 2026 is deposited in Zenodo with a DOI, for citing figures as read.',
    lines: [
      'The reference as built on 7 December 2026, 63,372 species, is deposited in Zenodo as version 2026.12, with its own DOI.',
      'The data page says how to cite it, with a second DOI that names every version of the deposit; each part keeps its own licence.'
    ]
  },
  {
    n: 227,
    date: '2026-12-06',
    reader: "The downloadable dataset's derived figures now carry a licence: CC BY-NC 4.0, as the author decided.",
    lines: [
      'The habitat climates, seasons and cold floors rest partly on records whose licence allows no commercial use, so the dataset export releases them under CC BY-NC 4.0.',
      "No copy has been deposited yet; each source's own part keeps its own licence.",
      "The records read through GBIF's search are cited by a new GBIF derived dataset, registered on 6 December 2026: 4,377 datasets, 2,999,104 records."
    ]
  },
  {
    n: 225,
    date: '2026-12-06',
    reader: 'A grower in the south can say so without giving a location, and labels on A4 come in three sizes.',
    lines: [
      'Under a habitat\'s year chart, and in Settings, "I grow in the north" or "in the south": the months follow it until a location is set, and it is kept on this device.',
      'A plant\'s growing-season suggestion says what the habitat is: its cooler six months, read as its growing season, not that the plant grows in them.',
      'The soil is "not in the reference yet", and the front page\'s temperatures are read at a typical spot, as the species page says.',
      'Two A4 label sheets, Avery L7163 and L7651, beside L7160; the site says it is in English, with botanical names throughout.'
    ]
  },
  {
    n: 221,
    date: '2026-12-06',
    reader: 'Each thing in the tracker now has one name: a batch, your wanted list, your location, a stock check.',
    lines: [
      'A batch is "New batch" in the top bar, on Batches and on the form; a species page keeps "Sow seed".',
      'A species page\'s button is "Add to wanted", and the list\'s way to add the plant is "I have it now".',
      'Your location is where you grow; "this site" is the website. A stock check replaces the audit, and the Log is the Log in every hint.',
      'The habitat\'s light is in mol/m²/day throughout, and the month table\'s columns use the charts\' words.'
    ]
  },
  {
    n: 219,
    date: '2026-12-06',
    reader: 'The site works better by keyboard and with a screen reader, from the add sheet to the month table.',
    lines: [
      "After adding a plant, Tab moves on down the page and the toast's Undo times out; Escape puts it away from anywhere.",
      "On a phone the add sheet holds the keyboard, closes with Escape or its Close button, and the page behind it is out of reach.",
      'The month table heads each row with its month and says what each range is. The compare page names each line and gives its figures as a table.',
      'Add with no name now says what is missing. The "/" key to search can be turned off in Settings, under Keyboard.'
    ]
  },
  {
    n: 217,
    date: '2026-12-06',
    reader: 'The data page now says the downloadable dataset carries no licence for its derived figures until one question about non-commercial records is answered.',
    lines: [
      "The derived figures (habitat climates, seasons, cold floors) rest partly on records whose licence allows no commercial use.",
      "Whether they may be released under an open licence waits on the author's written answer. Until then neither the site nor its dataset export states one.",
      'The source code gained a short map of how the site is built, a five-minute note on the climate method, and a citation file.'
    ]
  },
  {
    n: 214,
    date: '2026-12-06',
    reader: 'The controls on a page\'s first screen work the moment it appears, before its script has started, and with scripts off.',
    lines: [
      'More opens its menu at once, in the top bar and in the phone\'s tab bar.',
      'A term\'s tip opens its glossary entry, and a figure\'s name opens its panel, until the page has started; then they open in place as before.',
      '"Add to wanted" takes you to My plants and adds the species to your wanted list, saying so, with an Undo. Compare opens the comparison.',
      'The °C and °F switch, the example collection, and on a phone the catalogue\'s A–Z and the filters all work before the page has started.',
      'Share card is the one control that still waits for the page: it draws the picture on your device.'
    ]
  },
  {
    n: 213,
    date: '2026-12-05',
    reader: 'The daily copies of the growers\' registry are now kept for 30 days, and the about page says so.',
    lines: [
      'Each day\'s copy of the registry of growers and reports is deleted 30 days after it is written.',
      'The copies of the editor\'s acts are kept.',
      'A backup made by the version before restores into this one whole, tested on a file that version wrote.'
    ]
  },
  {
    n: 211,
    date: '2026-12-05',
    reader: 'A photo round steps through a space photographing each plant, and Batches can list the seed you can offer an exchange.',
    lines: [
      'From a space\'s page, the photo round shows each plant in turn: Photograph, Skip or Not here.',
      'A photograph is kept with that plant and counts it as seen, as the space\'s Audit does.',
      'Seed I can offer lists your plants that set seed in a year, to copy or download for a seed exchange.',
      'A label\'s source line now carries the lot number, and the batch form asks for the seller\'s or the exchange\'s lot number.'
    ]
  },
  {
    n: 210,
    date: '2026-12-05',
    reader: "A species page's Growing it sets the habitat beside your location, greenhouse, windowsill and lights, in four panels.",
    lines: [
      'Each panel says what the year panel\'s comparison says for the same site or space, with a link that shows it month by month.',
      'You can set your location, or a windowsill\'s coldest night, in the panel itself, without going to Settings.',
      'With a comparison on, your own figures are printed in the month\'s read-out, as "Yours" columns in the table and the CSV, and in the legend.',
      'A windowsill\'s coldest night is drawn over the habitat\'s coolest months, and a space\'s page opened to set a figure comes back after Save.',
      'The rule-read cards (Seasons, Rain, Light, Warmth and air) are folded under one line below the panels; nothing in them is removed.'
    ]
  },
  {
    n: 209,
    date: '2026-12-05',
    reader: 'My plants grows for a large collection: filters, more table columns, a search by family, and lines recorded on many plants at once.',
    lines: [
      'Filter by genus, family, source, provenance, year acquired, or plants with a field number; each filter is in the address.',
      'The table takes more columns, such as family, field number, source, last repotted or flowered, and photographs; each heading sorts.',
      'The search finds a plant by its family and common names, from the reference entry for its species.',
      'Select can record a feeding, treatment, repotting or note on every ticked plant, and set their source or provenance, each with Undo.'
    ]
  },
  {
    n: 208,
    date: '2026-12-05',
    reader: "Pages load your collection's code after they are drawn, and a phone fetches only the maps and photographs you scroll to.",
    lines: [
      'A first visit to a species page or the front page downloads less script: the code that keeps your plants comes once the page is on screen.',
      'Your plants appear as before, and no page says you have none while that code is on its way.',
      'On a phone, a species page no longer fetches its maps and gallery before you scroll to them.',
      'A print taken on a phone before scrolling says which map or photographs were not loaded, with the page\'s address, instead of printing them blank.',
      'On a wider screen the page still fetches them once it is idle, so a printed sheet holds them, unless your browser is set to save data.'
    ]
  },
  {
    n: 207,
    date: '2026-12-05',
    reader: 'Name up to five fields of your own in Settings, such as a grade or a tray, and fill them in on each plant.',
    lines: [
      'Each shows on the plant under your name for it, and is filled in on its Edit.',
      'My plants searches them and sorts by each, plants with none stated last.',
      'The plants.csv sheet writes each as a column under its name, and the import reads it back.',
      'The import reads a column named as one of your fields, and can make an unmatched column one.',
      'Renamed, a field keeps its values; removed, the plants keep them until you name it again.'
    ]
  },
  {
    n: 206,
    date: '2026-12-05',
    reader: 'A first visit on a phone fetches fewer photographs before you ask for them, and Compare shows its photographs sooner.',
    lines: [
      'My plants shows its small thumbnails from the small photograph sizes, not the 500 px ones.',
      "Compare's photographs at the top are fetched at once, not when the page thinks you may scroll.",
      "On a genus page, the line on growers' reports now follows the species, so it no longer pushes them down as it arrives.",
      "Lighter copies of the phone's lead photograph are being made; pages will use them once every one is ready."
    ]
  },
  {
    n: 205,
    date: '2026-12-05',
    reader: 'A plant can say where it or its seed was collected: the locality, and if you know them the point and the altitude.',
    lines: [
      'Add and Edit take a locality, a latitude and longitude, and an altitude in metres or feet.',
      'A point is kept only whole, and a figure that cannot be read is refused with its words, never guessed.',
      'The plant\'s page says "Collected at" with the locality, the point and the altitude in your units.',
      'Labels can print the locality, and plants.csv carries the four as columns the import reads back.',
      'A sheet with a Locality column now fills the field instead of the notes.'
    ]
  },
  {
    n: 204,
    date: '2026-12-05',
    reader: "On a region's, genus's or family's page, your plants' lens keeps its place, so the species under it no longer jump as it fills.",
    lines: [
      "Where your collection holds a plant growing, the lens's box is drawn at once and filled when your plants are matched.",
      "Which of your plants belong, and next door on a region's page, are under Your plants here.",
      "A press on a species just as the lens filled could miss it; it no longer can.",
      "Pages no longer redraw part of themselves as they open, which the browser had warned of on every page."
    ]
  },
  {
    n: 203,
    date: '2026-12-05',
    reader: "A line in a plant's log can be corrected in place; My plants sorts by repotting and finds plants with no flowering recorded.",
    lines: [
      "Edit beside a log line opens it with its values filled in; Save changes that line, and Undo puts it back.",
      'The line keeps its place in the log and in sync; its kind stays the same.',
      'My plants can be sorted by the longest since repotted, oldest first, with plants that have none recorded last.',
      'A filter lists plants with no flowering recorded in the last few years, the number of years yours to choose.',
      'Both read your own log only, and say that none recorded is not the same as never.'
    ]
  },
  {
    n: 202,
    date: '2026-12-05',
    reader: "Browse lists can be narrowed by care group, Kew's life form and the coldest month's night, and each care group has its own page.",
    lines: [
      "The habitat and kind-of-plant filters now come first in the rail, as Habitat and Kind of plant.",
      "The coldest month's mean night is a filter and an order of its own, for the pages with no record low.",
      "The care group and Kew's life form are filters, and each care group has a page at /group.",
      "Searching a group's words, such as carnivorous, offers its page; one of Kew's words offers the species Kew so describes.",
      "A long list can be jumped within, by letter or by band, and a cold order says how many species follow without the figure.",
      "The CSV gains the night, the care group and Kew's life form, each with its source."
    ]
  },
  {
    n: 201,
    date: '2026-12-05',
    reader: 'Species pages link to where growers already write about them: societies for orchids, carnivorous plants and trees, and PlantZAfrica.',
    lines: [
      'A line under Cultivation searches the sites growers use for this name, each labelled by who writes it.',
      "Each site is chosen by a fixed rule from Kew's family and description or the native range.",
      'They are searches, not checked pages, and nothing from them is copied onto this site.',
      'Some groups have no line yet: the main site for them has no search to link.'
    ]
  },
  {
    n: 200,
    date: '2026-12-05',
    reader: "Browse lists can be narrowed by the habitat's record low, its rain a year and its season.",
    lines: [
      "Three filters sit under Show only: the habitat's record low, rain a year and season, each in your units.",
      'Each choice says how many species ticking it gives, and ticks within one filter are any of.',
      'A species the index holds no such figure for is counted and said, never taken as warm or dry.',
      "The filters name the habitat's figures, never what a plant can take.",
      'The list view adds rain a year and season columns, and the CSV keeps only the filtered rows.'
    ]
  },
  {
    n: 199,
    date: '2026-12-05',
    reader: 'Sync sends a session of edits as one batch, a minute after the first or when you leave the page.',
    lines: [
      'Each change used to be sent a few seconds after it, so watering a bench plant by plant filled the vault quickly.',
      'Changes now wait until the oldest is a minute old, or go at once when the page is hidden or closed.',
      'The sync page warns when a vault holds more than 40,000 batches, before the 50,000 a device can still read.'
    ]
  },
  {
    n: 198,
    date: '2026-12-05',
    reader: 'Growers, the glossary and the about pages are easier to find, and the site says what it is in one sentence.',
    lines: [
      'Growers is in the More menu after Today, and Growers and Guides lead the footer.',
      "The glossary has its own page, /glossary, its words in headed groups, the species page's first.",
      'The about pages are one list in one order, Privacy and Posting terms included, in the row, More and the footer.',
      "Each page's small heading names its part of the site: Reference, My plants, Growers or About.",
      'The addresses /spaces, /batches, /species and /about/changes now lead to the pages they meant.',
      "The title, the description, the app manifest and the footer say one short form of the About page's sentence."
    ]
  },
  {
    n: 197,
    date: '2026-12-05',
    reader: "The growers' records are copied out each day, and the pages read them by genus, not all at once.",
    lines: [
      "A species page counts its genus's growers' reports from that genus's own records, not the whole list, and waits two seconds at most.",
      "The registry of growers and reports is copied to the site's storage once a day, and each of the editor's acts as it is made.",
      "The daily clean-up of addresses deletes in batches; if it fails, the post still goes through and the editor's desk says so.",
      "Every deploy prints the storage, change-rule and backup versions, and says when going back to the build before would not be safe."
    ]
  },
  {
    n: 196,
    date: '2026-12-05',
    reader: 'The About page says what the reference is not, what the site will not do, who pays, and how to reach its owner.',
    lines: [
      'About names its maker JF and gives one address for corrections, takedowns and societies: hello@cultifolio.com, also on the posting terms.',
      'What this is not: the habitat figures are not care advice, with how many pages have no climate or no cold figures, and why.',
      'What this site will not do, who pays the running costs, and what is kept if the site closes.',
      "How it is made counts each door's families' pages with a habitat climate, and why the rest have none; a family page links it.",
      'A Questions page answers ten first questions in two sentences each, with where each is said in full.',
      "Corrections and How it is made say whether the editor's desk is open now, as the forms read it."
    ]
  },
  {
    n: 195,
    date: '2026-12-05',
    reader: 'Scan the code on Sync now works in every browser with a camera, not only those that read QR codes themselves.',
    lines: [
      "Sync's Scan the code is offered wherever the browser can open the camera: Firefox, Safari on an iPhone, Chrome on a desktop.",
      "Where the browser reads QR codes itself it still does; elsewhere jsQR reads the frames, fetched only once a scan starts.",
      "The reader, jsQR, is credited with its licence, Apache-2.0, on the data page and in the project's NOTICE."
    ]
  },
  {
    n: 194,
    date: '2026-12-05',
    reader: 'The front page says what the reference is for, opens doors by family, and shows one species in six figures.',
    lines: [
      "The front page leads with the climate each plant comes from, with both counts: the species with a habitat climate, of all.",
      "Six doors under the search, such as Orchids and Aroids, each open a list of Kew's families, with the count it lists.",
      'The lead figure is headed as a figure from the reference, and its photograph says whether it was in cultivation.',
      "Under it, the same species' six figure cards, each a link to its page.",
      'A few to start with shows one species a day from each door, the most grown with a photograph; Changed lately is at the foot.',
      'Browse takes several families in one address, and its rows on the front page use plain words.'
    ]
  },
  {
    n: 193,
    date: '2026-12-05',
    reader: "The editor's desk keeps up as reports grow: a page at a time, a list of what changed, and slips to correct.",
    lines: [
      "The desk lists 50 at a time and reads only those reports, so a long queue no longer stops it.",
      "A grower's first reports wait three at most, and the ceiling counts only reports waiting or live.",
      "Since you last looked lists reports that went live or changed unread, a changed one with its earlier words.",
      "An accepted grower's new name waits for the editor; a report taken down and posted again waits too.",
      "Block offers to take down all of a grower's reports; a slip can be sent back for its author to correct.",
      "Web addresses such as bit.ly links are held; plant numbers and temperature steps no longer are."
    ]
  },
  {
    n: 192,
    date: '2026-12-05',
    reader: "The common dandelion's page now reads GBIF's records and photographs, matched by hand and saying so.",
    lines: [
      "Kew accepts the common dandelion as Taraxacum sect. Taraxacum, a name GBIF holds under no key the rules read, so its page had no records.",
      "By the owner's decision it reads GBIF's Taraxacum officinale, and the page says the match is by hand, not by the rule.",
      "Two names GBIF files under that key, which Kew holds as other plants, are left out, record by record.",
      "The hand list on Corrections now has a section for GBIF keys matched by hand, with the reason and the day."
    ]
  },
  {
    n: 191,
    date: '2026-12-05',
    reader: "The growers' side is easier to find and use: My reports, writing from the growers page, and genus pages that list growers' reports.",
    lines: [
      "My reports lists every report this device has posted, with Change and Withdraw, including reports written from memory.",
      "The growers page lists your own plants to write about, takes a species for a report from memory, and shows the newest report.",
      "Every report is paged at 50, and says when some species' reports could not be read rather than leaving them out.",
      "A genus page names its growers' reports and the species they are on; genus and family pages show their guide.",
      "A report's page copies it as text with its credit and address, and shares its photograph as its picture.",
      "A guide can say where it was first published; Recognised links to what it means."
    ]
  },
  {
    n: 190,
    date: '2026-12-05',
    reader: 'A slow page now shows a thin bar while it loads, and the tool pages share one look with the species page.',
    lines: [
      'A move between pages that takes longer than a moment shows a thin bar at the top, and the link you pressed stays marked.',
      "Section titles on My plants, Today and the other tool pages are plain words in the ink, not small grey capitals.",
      'Choices are drawn one way: joined buttons for views and units, underlined tabs for Plants, Spaces and Batches.',
      'In the dark theme cards stand out from the band behind them, and paragraphs keep to a readable width.',
      'The cold-night bar can be put away where it stands; More offers Install where the browser does; the footer links to the feed.'
    ]
  },
  {
    n: 189,
    date: '2026-12-04',
    reader: 'A report being written is kept as typed, a loss can be written from memory, and the app asks once, at the right moment.',
    lines: [
      'A report form left for a dashed chip, a reload or Back comes back whole; Start again empties it.',
      "Unticking Still alive on a report from memory makes it a loss report; the winter minimum, dry months, coldest night, flowering months and a photograph can be added.",
      "After a death, the offer to write it up sits under the notice at the top of the page, and the report opens with the death line's note.",
      "A species page offers a plant that died its loss report; Add it to my plants first goes on to the report.",
      "One Not now quiets a plant's offers until a new moment; no anniversary is asked for 30 days after an import or a restore.",
      'The preview links the posting terms and says when a report is your first.'
    ]
  },
  {
    n: 188,
    date: '2026-12-04',
    reader: 'A pasted link now previews every page with its own words and a smaller photograph, and each description names its sources.',
    lines: [
      "A link's preview shows the lead photograph at quality 80, the file the page draws, not the original of up to a megabyte.",
      "The about, changes, growers' and guides' pages now carry a description, a canonical address and the site's card; My plants and Today have a title before scripts run.",
      "A page with a climate and no cold figures is described by its rain, dry, wettest and driest months and Kew's climate word.",
      "A page with no climate is described by Kew's quoted words, its range, older names and records, with each source.",
      "Search engines read the species with its genus, family, older names and registers, and the trail; /about/data says the reference is a dataset.",
      "The sitemap lists species in files by kind: with a habitat climate, without, and the barest pages.",
      "The site icon answers at /favicon.ico; genus and family addresses in capitals move to lower case for good, and permanent moves say so."
    ]
  },
  {
    n: 187,
    date: '2026-12-04',
    reader: "A grower's report carries what growers ask each other: a sowing's germination, waterings by month, flowering months and the grower's zone.",
    lines: [
      "A batch's report says how many came up of how many sown, the days to the first and the last, and the treatment, heat and cover.",
      "Waterings are counted by month of the year over the whole record, drawn as twelve bars, not the middle of the last few gaps.",
      "A report can say the months it flowered, feeds in the last year, a size then and now, and, if ticked, its cultivar or field number.",
      "The grower can state their zone or climate class, the water, a mount and the sun; each is shown as theirs.",
      "The counts across reports never headline a tie or one report, count lost plants apart, and say how many come from memory."
    ]
  },
  {
    n: 186,
    date: '2026-12-04',
    reader: 'On a phone the year charts are tall enough to read, a tapped figure opens in view, and the top bar shows the site.',
    lines: [
      "On a phone the temperature chart is 150 px tall and rain and light 110, with four ticks and one row of month letters.",
      "The lowest nights' chart is 150 px tall on a phone, its two lines named in a key above it; the controls are one line.",
      "Each small chart prints the two ends of its scale; \"wider scale\" is gone. Similar-habitat tiles print their record low, rain and season.",
      "A tapped figure card scrolls its panel into view and Escape closes it; the soil's \"not read yet\" moved into the Ground panel.",
      "Detail pages show the site's mark at every width, and one line under the six cards says what the site is.",
      "An upright tablet shows the photograph beside the name; a species you grow says so at the top, and the button reads Add another.",
      "Photographs stand four across on a desktop; long region lists fold after ten; no empty Literature band; the one-chart view takes the panel's colours."
    ]
  },
  {
    n: 185,
    date: '2026-12-04',
    reader: 'A problem reported with a photograph says which photograph, so the editor can find it and take it off the page.',
    lines: [
      "Report a problem with this page, with A photograph, lists the page's photographs by credit; pick one, or none in particular.",
      "The editor sees the photograph's source and its id there, a link to its page at the source, and the line that takes it off the page."
    ]
  },
  {
    n: 184,
    date: '2026-12-04',
    reader: 'Search results have their own page, a region spelt as typed beats a look-alike genus, and species pages link their genus, family and regions.',
    lines: [
      "Every species matching a search is its own page, /search, drawn on the server, so it works without scripts and the front page no longer gets stuck.",
      "A region or country spelt as typed, or USA, UK, Britain or Canaries, comes before a genus that only begins with its letters.",
      "A cultivar typed without quotes is answered with its genus, with no species guessed; Enter waits for the answer to what is in the box.",
      "A species page's trail, family and native regions link the genus, family and region pages; the old catalogue's genus and family rows move there.",
      "The sitemap lists /about, /about/data and /changes and no longer the old catalogue's genus rows; a genus page lists every species by name.",
      "Offline, a tap on a page not kept ends on No connection with Try again, not an error; the + on a species page adds that species."
    ]
  },
  {
    n: 183,
    date: '2026-12-04',
    reader: "My plants has one row of controls fewer, and a plant's page its menu in groups and a key on its small chart.",
    lines: [
      "My plants chooses a space from a list beside the view switch and Select, where a second row of chips stood.",
      "In the example, after the first page its bar is one line: Example collection, nothing here is kept, and Leave.",
      "A plant's ··· menu is in three groups, the record, propagation and leaving, with Delete in red; on a phone it opens above the tab bar.",
      "The small chart on a plant's page has a key, habitat days, habitat nights and the space's figure, and the months along it.",
      "On a desktop, a plant or batch with only the species' photograph shows it in a square beside the name, not stretched across.",
      "The first-run Add a plant is dark like every other main button, and Show the example collection is a proper button."
    ]
  },
  {
    n: 182,
    date: '2026-12-03',
    reader: "A species page's halves of the year, chart axes, inches, minus signs and world map read right, east of 120° too.",
    lines: [
      "The two halves of the year are written as runs, such as November to April, never Jan to Dec, each half's rain as its share of the year's.",
      "A species whose map marker and climate lie either side of the equator has its months said for its climate's side.",
      "Each chart's axis has round steps in your units, at most six; inches and °F are no longer converted metric steps.",
      "In °F and inches a sentence says inches in full, a rule's threshold keeps its own figure, under 0.20\u00a0in (5\u00a0mm), and every temperature has a true minus.",
      "The world map slides to hold the range, so plants of Japan, New Zealand and eastern Australia show on it.",
      "The Seasons card prints the share its figures give; flowering with no observation says so in one line; a page with no wild range heads its section Where it is recorded."
    ]
  },
  {
    n: 181,
    date: '2026-12-03',
    reader: 'An import can be undone, and a sheet run again fills what it left empty.',
    lines: [
      "An import makes the spaces its sheet names, each listed so you can untick it, and can be undone for a day from My plants.",
      "Running the same sheet again fills a field still empty on the plants it added, never one you set.",
      "A sheet's Last watered, Last repotted and Pot columns give each plant its own dated lines.",
      "Select mode can remove several plants at once, with a confirm and an Undo.",
      "A plant's cultivar and cross are shown in full on a space's page, in an audit, in the photo walk and in the pickers.",
      "No longer held… records a death with its cause, as one way to end a record; Delete is for a plant added by mistake.",
      "A plant's page sets its rest months beside its space's dry months, and the space form groups its fields and says how to measure light."
    ]
  },
  {
    n: 180,
    date: '2026-12-03',
    reader: "The exact localities of CITES-listed plants are no longer published again, and a genus prints as one sheet.",
    lines: [
      "Where CITES lists a plant in Appendix I or II, its record points are shown rounded to about 10\u00a0km, on the map and in its files. No figure changes.",
      "A genus page offers one sheet to print: the coldest night on record in each species' habitat, with its records, rain and season, and the species with none.",
      "A view's CSV gains the records each climate rests on, the rain a year and the season.",
      "A habitat's months are read in the hemisphere of its climate's typical spot, not the map's marker, where the two lie either side of the equator."
    ]
  },
  {
    n: 179,
    date: '2026-12-03',
    reader: "Today says what each of your plants' habitats is doing this month.",
    lines: [
      "Today opens with this month at your plants' habitats: each species' days, nights and rain at the same point in its habitat's year, and a line when it is the driest or wettest month or the rains begin or end.",
      "A plant's page gives the same month for its species, linked to the species page's year.",
      "A new collection gets a short list for day one that ends: a photograph of each plant, a first measurement, the coldest it gets for each space, a first backup.",
      "The cold-night bar shows only when a plant is not known to be indoors, and can be put away until a colder night is forecast; Today lists the plants whose habitat never got as cold as the forecast.",
      "The installed app opens on Today when this device holds a collection, and has shortcuts to Today, Add a plant, My plants and Photo walk.",
      "These changes are a feed: /changes.atom, one entry a round."
    ]
  },
  {
    n: 178,
    date: '2026-12-03',
    reader: "A page's cold figures are said as the habitat's, and its conservation lines lead with the strongest source.",
    lines: [
      "The header says \"Habitat zone\", and the title puts \"habitat\" before the zone, so neither reads as the plant's tested hardiness.",
      "The Cold card gives the mean of each year's lowest night, the record low with its year, and where the typical spot is.",
      "A page with a habitat climate and no zone says why, in its own reason, never as none.",
      "A space's \"coldest it gets\" is called that, not a \"floor\".",
      "Where the IUCN Red List has assessed a species, the assessment leads and Kew's model is folded under it.",
      "CITES tries the family before a synonym's genus: peyote is Appendix II at least.",
      "A plant Kew calls an artificial hybrid gets no wild habitat climate."
    ]
  },
  {
    n: 177,
    date: '2026-12-03',
    reader: 'My plants and Today say how much has changed since your last backup, and ask again when it matters.',
    lines: [
      'My plants, Today and Backup say when you last backed up and how many changes and photographs came since.',
      "The reminder comes back after 30 days with changes and no sync; on an iPhone's browser, after seven.",
      'A backup counts as saved only once you say the file saved; on a phone it can go straight to the share sheet.',
      "A label for a plant this device does not hold says so, never whose it is, and shows how to bring your collection over.",
      'Settings shows how much this site stores of what the browser allows, and whether the browser promised to keep it.',
      "The Install button is on My plants, Backup and Settings where the browser offers it, and the installed app asks the browser to keep your plants."
    ]
  },
  {
    n: 176,
    date: '2026-12-03',
    reader: "A species page is headed by the name people know it by, and its photographs and papers say what their sources say.",
    lines: [
      "A page is headed by its Wikipedia article's title where a source gives the plant that name: peyote, not \"Indian-dope\". Debris and one-letter slips are no longer names.",
      "A short list kept by hand, each entry with its reason and day, keeps slurs from heading a page; it is on Corrections.",
      "A photograph iNaturalist does not mark as cultivated is said to be \"not marked cultivated\", never \"wild\": a street tree carries the same mark.",
      "\"loquat\" and \"clivia\" put the plant growers mean first, though it has no English name of its own.",
      "Wikipedia's quotation loses footnotes and pronunciations, and says so; \"Also called\" puts Kew's synonyms first; a paper listed twice is shown once."
    ]
  },
  {
    n: 175,
    date: '2026-12-03',
    reader: 'Cultifolio no longer sets a watering rhythm of its own: a plant is due only by a rhythm you set.',
    lines: [
      'A plant is due for water only by a rhythm you set on it or its space; the 21 days every plant had by default are gone.',
      'Today lists a plant with no rhythm by the days since its last watering, as a fact, and never as due.',
      'The watering calendar holds only the rhythms you set.',
      'A windowsill, a room or a shelf counts as indoors for the frost watch unless you say otherwise.',
      "A bench in a lit greenhouse is not read as under lights: light counts only where it is set on the space itself."
    ]
  },
  {
    n: 174,
    date: '2026-12-03',
    reader: "The site is checked from outside the owner's computer, every hour and every night.",
    lines: [
      "The live site is checked every hour from GitHub, and every browser test runs each night there; a failure is mailed to the owner.",
      "Before a version is deployed, the type check, every unit test and the browser tests of the paths a grower takes run in every engine."
    ]
  },
  {
    n: 173,
    date: '2026-12-03',
    reader: "A grower's report says only what the record holds, and sends nothing before it is posted.",
    lines: [
      "A batch counts what came up, not what was sown, and a record with no log says \"no log yet\" and claims no age.",
      "A plant's setting is read along its space's path (a bench in a greenhouse is the greenhouse), and the form asks where the record cannot say.",
      "The report's draft id is a keyed hash that holds nothing of your device; your key is made at your first post, and a species page asks for your reports only after you post there; Helpful sends nothing of yours.",
      "\"Change it\" opens the report as posted, its photograph kept, replaced or removed; a withdrawn report's photograph is deleted at once and its text after 30 days; search engines hear of a report only once it is shown."
    ]
  },
  {
    n: 172,
    date: '2026-12-03',
    reader: "A grower's report can be written from memory and posted, with a photograph.",
    lines: [
      "Write from memory opens for every species again, and a post finds its species: both had asked the server for something the live reference no longer serves.",
      "A photograph chosen for a report reaches the preview; a report page opens from the device, offline too; your own waiting report shows on the species page however you reach it."
    ]
  },
  {
    n: 170,
    date: '2026-12-03',
    reader: "A plant's Record form draws its sixteen kinds as chips, with the date under them.",
    lines: [
      "Record… on a plant: the kinds to record are round chips, the chosen one filled, and arrow keys move between them; the date sits under them at a field's height.",
      "A batch's Covered and a space's dry months are plain tick boxes again, their words whole."
    ]
  },
  {
    n: 169,
    date: '2026-12-03',
    reader: "Growers' reports: the server and the editor's desk made harder to misuse.",
    lines: [
      'Nothing can be posted from the example collection: its plants are made up.',
      "A flag's reason reaches the editor; every change of a grower's name is logged, and one that copies another grower's waits for the editor.",
      "The server reads a report's photograph to its end, and refuses one over 1,600 px or with anything after the picture.",
      'Search engines and AI crawlers are kept out of the filtered, sorted and paged views of the catalogue; every page keeps its own address open.'
    ]
  },
  {
    n: 168,
    date: '2026-12-02',
    reader: "A species' \"Where it grows wild\" sits evenly, and the front page's photograph opens the species' page.",
    lines: [
      "Where it grows wild: the two maps side by side and level, the range's facts in two columns under both, the flowering under them.",
      "The front page's photograph opens the day's species on Cultifolio; its source is linked in the credit under it.",
      'A word explained in the six answers (DLI, cold floor) opens its meaning over the cards without stretching them.'
    ]
  },
  {
    n: 166,
    date: '2026-12-02',
    reader: "The small charts under a species' year now show its own shape, and none holds a month at its edge.",
    lines: [
      "The small charts under a species' year are scaled to that species, never tighter than a set span; a chart that needed more says \"wider scale\".",
      'No month is drawn at the edge of a small chart: until now a figure beyond its fixed scale was.'
    ]
  },
  {
    n: 164,
    date: '2026-12-02',
    reader: "A species page's lead photograph loads in about a third of the bytes on a desktop.",
    lines: [
      "A desktop loads a species page's lead photograph in about a third of the bytes.",
      'About says what the site is built to be.'
    ]
  },
  {
    n: 163,
    date: '2026-12-02',
    reader: "Every page now has the species page's look: plain section titles, soft cards and rounder corners.",
    lines: [
      'Section titles on every page read as headings, not small capitals.',
      'Cards, buttons and photographs share one set of corners.',
      "The front page shows the three newest growers' reports once there are three."
    ]
  },
  {
    n: 161,
    date: '2026-12-01',
    reader: "Growers' reports show from the top of a species page, set beside the habitat's figures.",
    lines: [
      "A chip under the name counts a species' live reports.",
      "Report counts sit beside the habitat's own figures.",
      'Your own notes sit at the foot of From growers.'
    ]
  },
  {
    n: 156,
    date: '2026-12-01',
    reader: 'A species page opens on its photograph, its name and six figures you can open.',
    lines: [
      'The page opens on the photograph, the name and six figures.',
      'Tap a figure for its range, its working and its day read.',
      'The habitat first, then growing it, then the rest.'
    ]
  },
  {
    n: 155,
    date: '2026-12-01',
    reader: 'A plainer top bar and footer, and type no smaller than 12 px.',
    lines: [
      'About, Labels and Settings are in More.',
      'No text on a species page is under 12 px.'
    ]
  },
  {
    n: 149,
    date: '2026-12-01',
    reader: "Read growers' reports newest, oldest or most helpful.",
    lines: [
      'Reports and guides: newest, oldest or most helpful.',
      'A grower shows how often readers found them helpful.'
    ]
  },
  {
    n: 148,
    date: '2026-12-01',
    reader: 'Compare with says where your figure sits in the recorded range.',
    lines: [
      'Compare with says where your figure sits.',
      'A mountain page says how far its cold can be off.'
    ]
  },
  {
    n: 145,
    date: '2026-11-30',
    reader: 'A name Kew changed is said on your plant; a new Corrections page.',
    lines: [
      'Your plant says when Kew changed its name.',
      'Corrections lists what was wrong, and whose.'
    ]
  },
  {
    n: 144,
    date: '2026-11-30',
    reader: 'Each habitat figure says how much stands behind it.',
    lines: [
      'Each answer names its cells, or its years.',
      'How cold it gets counts the years below the zone.',
      'The months table adds day to night.'
    ]
  },
  {
    n: 138,
    date: '2026-11-29',
    reader: 'Your plants: the medium, and cold nights.',
    lines: [
      'A plant records its medium and pot.',
      'Record a cold night, or one for a space.'
    ]
  },
  {
    n: 137,
    date: '2026-11-29',
    reader: 'New measures: cloud, snow, frost, the ground.',
    lines: [
      'Ground gives the elevation across the range.',
      'How cold adds snow days and freeze-thaw.'
    ]
  },
  {
    n: 136,
    date: '2026-11-29',
    reader: 'Shorter pages: eight photographs, then Show all.',
    lines: [
      'A plant page folds its sections to one line.',
      'The section tabs scroll on a phone.'
    ]
  },
  {
    n: 135,
    date: '2026-11-29',
    reader: 'Species pages list the papers whose title names them.',
    lines: [
      'Literature: the most cited, the newest, by decade.',
      'The front page is the same for growers.'
    ]
  },
  {
    n: 134,
    date: '2026-11-28',
    reader: 'Every photograph now comes from the site itself.',
    lines: [
      'Commons photographs come from its copies.',
      'No other photograph host is asked.'
    ]
  },
  {
    n: 133,
    date: '2026-11-27',
    reader: 'Literature can come back: no page lists papers yet.',
    lines: [
      'The reference can now ask OpenAlex for papers by title.',
      'A fill must run before any page shows them.'
    ]
  },
  {
    n: 132,
    date: '2026-11-27',
    reader: 'A plant page sets its first photograph beside its latest.',
    lines: [
      'The strip has First beside latest and + Photo.',
      'Its months are under each photograph, as before.'
    ]
  },
  {
    n: 131,
    date: '2026-11-27',
    reader: 'A plant page ends with a quiet link, not a red button.',
    lines: [
      'Remove is in the plant menu, with No longer held.',
      'Remove still asks before it removes.'
    ]
  },
  {
    n: 130,
    date: '2026-11-27',
    reader: 'A plant page sets its own space beside the habitat.',
    lines: [
      'On its space, against its habitat, open under its figures.',
      'A bench in a greenhouse is read as under glass.'
    ]
  },
  {
    n: 129,
    date: '2026-11-27',
    reader: 'A species page keeps its home figures in its year panel.',
    lines: [
      'At home, aim for is gone into Compare with.',
      'Its grow light is the last row of Under lights.'
    ]
  },
  {
    n: 128,
    date: '2026-11-27',
    reader: 'A species page can set the habitat of another species beside its own.',
    lines: [
      'Compare with Another species draws its year dashed.',
      'Each is shown in its own season.'
    ]
  },
  {
    n: 127,
    date: '2026-11-27',
    reader: 'A species page can set your greenhouse, sill or lamp beside its habitat.',
    lines: [
      'Greenhouse, Windowsill and Under lights read your own space.',
      'A space\'s light can now be typed in lux.'
    ]
  },
  {
    n: 126,
    date: '2026-11-26',
    reader: 'A species page can set your own site\'s climate beside its habitat\'s, month by month.',
    lines: [
      'Compare with Outdoors draws your site\'s days, nights, rain and day length dashed over the habitat\'s, from the same climate data.',
      'Its card names your figure and the habitat\'s in each line, and only the one-degree square around your site is asked of the site.'
    ]
  },
  {
    n: 125,
    date: '2026-11-26',
    reader: 'A plant\'s page leads with Water and Record…, and Record… is a grid of what you can record.',
    lines: [
      'Record… opens on its kinds as one-tap tiles; Move and Archive are in the plant\'s menu.',
      'Since watered says how often you water it on average, and the log shows its latest three lines first.'
    ]
  },
  {
    n: 124,
    date: '2026-11-26',
    reader: 'A plant\'s page says whether its name is as received, checked by you, or verified by someone.',
    lines: [
      'Set a plant\'s name as checked by you, with the day and what against, or verified by someone, with their name.',
      'The plants sheet has a column for what you checked it against, and the import reads it back.'
    ]
  },
  {
    n: 123,
    date: '2026-11-25',
    reader: 'A space\'s page is two buttons and its three conditions, and a space has a label of its own.',
    lines: [
      'A space shows the temperature, the days between waterings and the dry months as figures, with Watered and Add a plant here; the rest is in its menu.',
      'A label for a space opens its page from one scan, and the audit says when it was last done.'
    ]
  },
  {
    n: 122,
    date: '2026-11-25',
    reader: 'Your spaces keep the order you walk them in, and moving plants is one tap.',
    lines: [
      'A handle on each space sets your walking order, and Today follows it.',
      'Ticked plants move with one tap on a list of your spaces, and one Undo.'
    ]
  },
  {
    n: 121,
    date: '2026-11-25',
    reader: 'My plants, Spaces and Batches are one home, and your plants can be seen as photographs, rows or a table.',
    lines: [
      'One switch heads My plants, Spaces and Batches; each space with plants is one tap, and "To look at" is what Due was.',
      'Photographs, rows or a table, kept on this device; the table groups by space with a Watered for each, and gives the rows as CSV.'
    ]
  },
  {
    n: 120,
    date: '2026-11-25',
    reader: 'Today lists your spaces, and one Done records a whole bench: what you watered, and what you looked at and left dry.',
    lines: [
      'Each space is one row with what it has to look at; open one, tick what you water, and Done records the rest as looked at and left dry.',
      'A plant left dry is off Today for half its rhythm, at least three days, and a row says how often you have watered it.'
    ]
  },
  {
    n: 119,
    date: '2026-11-25',
    reader: 'An empty My plants offers three ways in, and a new plant is placed in its space with one tap.',
    lines: [
      'Add a plant, Photo walk and Import a list on an empty My plants, with nothing to set up first; on a phone the + opens them, and Sow seed.',
      'A new plant\'s card names your spaces as chips, so one tap puts it there beside its habitat; "Added as" has an Undo, and three small steps follow it.'
    ]
  },
  {
    n: 118,
    date: '2026-11-25',
    reader: 'A species page draws the habitat\'s year as one panel: temperature, rain and light on one month axis, with a table of the figures.',
    lines: [
      'The year panel: three charts and thin rows for day length, humidity, VPD and wind, this month marked, in your months or the habitat\'s.',
      'Table gives the same figures with their spans, and a CSV; under the panel the year is said in two halves.'
    ]
  },
  {
    n: 117,
    date: '2026-11-25',
    reader: 'The lower part of a species page says where its figures come from, and how to cite it.',
    lines: [
      'The record names the registers that accept the name, what was looked for and is not there, and where each figure comes from; "Cite this page" gives what a citation needs.',
      'Photographs stand in rows by how their source marks them, the ground under the range is named, and a species of similar climate you grow says so.'
    ]
  },
  {
    n: 116,
    date: '2026-11-24',
    reader: 'On an iPhone, the site now says how to keep your plants before Safari can clear them.',
    lines: [
      'After the first plant on an iPhone or iPad, a sheet offers sync, the Home Screen or a backup, sync first: the Home Screen app keeps a collection of its own, and a scanned label opens Safari.',
      'The card and the bar that asked iPhones to add the Home Screen first are gone.'
    ]
  },
  {
    n: 115,
    date: '2026-11-24',
    reader: 'A species page leads with what the plant is and its classes, and its photographs by how they were taken.',
    lines: [
      'Under the name: the Köppen class, USDA zone, RHS band, CITES Appendix and records as chips, and the first two sentences of what it is.',
      'A switch shows all the photographs, those observed growing wild, or those in cultivation, as their sources mark them.'
    ]
  },
  {
    n: 114,
    date: '2026-11-24',
    reader: 'The top of a species page answers six questions of the habitat: Cold, Heat, Rain, Light, Air and Ground.',
    lines: [
      'Six answers in the same order on every page, each a figure with its source: the cold floor, the warmest month\'s days, the year\'s rain, the light, the air\'s humidity and dryness, and the ground\'s height.',
      'On a wider screen each has the lines that qualify it and a small chart of its year.'
    ]
  },
  {
    n: 113,
    date: '2026-11-24',
    reader: 'A species page draws how cold its habitat gets: the coldest night of every year since 1981.',
    lines: [
      'The hardiness section is now "How cold it gets": a bar for each year\'s lowest night, their mean with the USDA zone it gives, and the cold floor.',
      'Beside it, four figures: the USDA zone, the RHS band, the frost nights, and the hottest day in 100.'
    ]
  },
  {
    n: 112,
    date: '2026-11-24',
    reader: 'The species suggestions on "Add a plant" are readable again, and stay where they are as they arrive.',
    lines: [
      'The list of suggestions has its own background again; its rows printed over the fields beneath it.',
      'Species pages come first, then at most two names with no species page, then GBIF\'s other names behind one row; each group keeps its place while the two searches answer.',
      'The part of a name not yet typed is set in bold, and every row is a finger\'s height.'
    ]
  },
  {
    n: 111,
    date: '2026-11-24',
    reader: 'The reference\'s photographs from iNaturalist and GBIF are served from the site\'s own copies, so those hosts no longer see who looks.',
    lines: [
      'Every photograph a page shows comes from img.cultifolio.com, copies made at the sizes the pages show, each under its own licence and credited as before.',
      'Photographs from iNaturalist and GBIF no longer tell those hosts your address; Wikimedia Commons\' follow once their copy, made at Commons\' polite pace, is complete.',
      'Each day\'s new pages have their photographs copied before they go up.'
    ]
  },
  {
    n: 108,
    date: '2026-11-22',
    reader: 'Plants whose locations are blurred to guard them now have a habitat climate, without a cold floor.',
    lines: [
      'Where no record is placed to within 10\u00a0km, records placed only to within 30\u00a0km give the months, rain and light.',
      'Each such record is read as the land around it, in southern Africa and South-East Asia, where a test held.',
      'No cold floor is derived from them: it is read at one point, and the test showed blurred records move it.'
    ]
  },
  {
    n: 107,
    date: '2026-11-22',
    reader: 'A plant just added is set beside its habitat at once, and the frost watch takes a town.',
    lines: [
      'A plant just added opens on one comparison: its space\'s floor or light beside its habitat\'s, each with its source.',
      'The frost watch says why before it asks where you are, and takes a town typed instead (OpenStreetMap).',
      'Today with no plants is one button to add one; the backup line asks once, at the tenth plant.'
    ]
  },
  {
    n: 106,
    date: '2026-11-21',
    reader: 'A species page answers in a grower\'s order: what it is, how to keep it at home, then its climate.',
    lines: [
      'A species page opens on what the plant is, then "At home, aim for" with the cultivation cards under it, then the hardiness of its habitat.',
      'The habitat\'s climate is one chart, with "Show in my months" for a reader in the other hemisphere; the climate class and the figures by month are folded under it.',
      'Under 12 flowering records, a sentence names the months; related species with a photograph come first.'
    ]
  },
  {
    n: 105,
    date: '2026-11-21',
    reader: 'The top bar names Sync and Add, and a browse list opens on the species with a habitat climate.',
    lines: [
      'The top bar\'s label beside the name of the site is gone; a page deeper in shows its trail, and its Back link.',
      'On a desktop Sync and Add say their names, Sync shows once there is something to sync, and a wide screen has Labels and Settings in the bar.',
      'A browse list opens on the species with a habitat climate, most grown first; most grown alone is still an order.'
    ]
  },
  {
    n: 104,
    date: '2026-11-21',
    reader: 'The front page\'s search box is the one at the top of every page, with your own plants first.',
    lines: [
      'The front page\'s large box is the search at the top of every page: your own plants first, matched on this device, then genera, families and regions, then species.',
      'A species row in the search says the record low, the rain a year and the season, or, with no habitat climate, where it is native and its photographs.',
      'A search for a cultivar or a trade name whose first word is a genus here names the genus and its count, where it said nothing matched.'
    ]
  },
  {
    n: 103,
    date: '2026-11-21',
    reader: 'A species page shows its habitat in four figures at the top on every screen, and explains its terms.',
    lines: [
      'The habitat in short, four figures each with its source, now sits at the top of a species page on a desktop too; a page with no habitat climate says so there, and why.',
      'A dotted word on a species page, such as cold floor, DLI or USDA zone, opens a one-line meaning from the glossary, with a link to it.',
      'Every species page has a title that says what it holds, within what a search result shows.'
    ]
  },
  {
    n: 102,
    date: '2026-11-20',
    reader: 'The front page says what Cultifolio is first, with one large search box.',
    lines: [
      'The front page now opens on what the site is, with one large search box, a figure of the day with where it came from, and the ways to browse.',
      'The catalogue\'s A to Z has left the front page; every address of it still opens it, and Browse lists every region, family and genus.'
    ]
  },
  {
    n: 100,
    date: '2026-11-20',
    reader: 'Opening a backup file no longer shifts under your finger while your collection opens.',
    lines: [
      'On the backup page, the file\'s preview waits for your collection to open, so nothing moves under your finger as you press it.',
      'No species page changed: a trial of the Catalogue of Life, the taxonomy GBIF is moving to, was run and recorded, and the pages keep GBIF\'s backbone.'
    ]
  },
  {
    n: 99,
    date: '2026-11-20',
    reader: 'Your collection can be locked with its passcode and kept encrypted on your device.',
    lines: [
      'Your collection can be encrypted on your device under the app lock\'s passcode: its records, photographs, papers and sync key are then kept in the browser only as ciphertext.',
      'With it on, nothing of the collection is read until the passcode opens it, and a sync key this device synced with opens it if the passcode is forgotten.'
    ]
  },
  {
    n: 98,
    date: '2026-11-19',
    reader: 'Species pages draw a Walter–Lieth climate diagram: rain and warmth on one chart, dry months marked.',
    lines: [
      'A species page now draws the Walter–Lieth diagram of its habitat\'s median year under its climate class: temperature and rain on one scale, arid months dotted, humid ones shaded.',
      'Where a plant\'s Wikidata item names no Commons category and its name\'s holds no files, the category the item links is read, only where Kew\'s file holds that name for this plant alone.'
    ]
  },
  {
    n: 95,
    date: '2026-11-19',
    reader: 'A page now says which of GBIF\'s names it leaves out, and how many records they held.',
    lines: [
      'A page that leaves out records GBIF files under one of its keys, as names Kew holds for another plant, now says which keys and how many: Weingartia canigueralii names 13 keys and the 12 records they took out.',
      'Where a page was merged into another, the page kept now reads what GBIF files under the merged name that Kew holds as its plant, older names among them; every page was built again with the newest rules.'
    ]
  },
  {
    n: 93,
    date: '2026-11-16',
    reader: 'Some species GBIF files under another name now read their own wild records.',
    lines: [
      'A species Kew accepts that GBIF holds as a synonym of another page\'s species now reads its own records, where Kew\'s file holds the name as this plant, of the same type: Oxalis smalliana reads GBIF\'s Oxalis smalliana R.Knuth.',
      'GBIF\'s name for a plant spelt with its epithet in another gender, by the same author, is read as Kew\'s: Rhus copallinum reads GBIF\'s Rhus copallina L. and its records.'
    ]
  },
  {
    n: 92,
    date: '2026-11-15',
    reader: 'Flowering months in the wild are counted for every species at once, from one GBIF download.',
    lines: [
      'Flowering months in the wild are counted for every species page at once, from one GBIF download of iNaturalist\'s research-grade observations, where before iNaturalist was asked a page at a time; each page cites the download by its DOI.',
      'A page with none says it found none under its own GBIF keys: GBIF files some names under another plant, a genus or a family, and those observations are counted there, not here.'
    ]
  },
  {
    n: 91,
    date: '2026-11-14',
    reader: 'A new icon: a plant growing from an open book.',
    lines: [
      'A new icon, a plant growing from an open book, and the site\'s mark beside its name.',
      'Selected text, the front page\'s figure of the day and the link preview take the icon\'s sunflower; the site\'s own colours are as they were.'
    ]
  },
  {
    n: 87,
    date: '2026-11-09',
    reader: 'A new look, browsing by region, family and genus, and new figures on species pages: hardiness, climate class and extinction risk among them.',
    lines: liveLines(R87_LINES, R87_LIVE_STAGE)
  },
  {
    n: 86,
    date: '2026-11-08',
    reader: 'The quoted Wikipedia text is the article\'s opening paragraph, and each photograph\'s credit gives the day it was read.',
    lines: [
      'A plant filed under GBIF\'s name for a page now says "GBIF\'s name for" that page, on the search, the add form, an import and the plant\'s page, never "an older name of".',
      'An old address no longer leads through GBIF to a plant Kew does not give the name to; the not-found page says what Kew holds.',
      'A record that states no country is no longer counted in a native region by the margin or the coast reach.',
      'A cultivated crop Kew lists only as a cultigen, such as the tomato, has no wild habitat climate, and its region is named "(as a cultigen)".',
      'The quoted Wikipedia summary is now the article\'s opening paragraph, read at a named revision; a summary read before says it is the summary service\'s text.',
      'A single photograph\'s credit gives the day it was read; a source that failed lends no day.',
      'Maps below the first screen are drawn as you near them, and offline after an update.'
    ]
  },
  {
    n: 85,
    date: '2026-11-05',
    reader: 'A wild record on another region\'s land no longer counts for a plant\'s native region.',
    lines: [
      'Records on another region\'s land no longer count for a native region: the border rule takes a record inside a region\'s shape as that region\'s.',
      'A plant filed under GBIF\'s name for a page, or kept as typed after the add form named its page, finds that page.',
      'The records a page reads are sampled across its whole range, one grid cell at a time, not the download\'s first rows.',
      'Each photograph\'s credit carries the day it was read from its source.',
      'Echinopsis pachanoi, San Pedro, has a page of its own.',
      'A thin climate names the state or province its typical spot lies in, beside the figures read there.',
      'Each section of the about pages opens with a short summary; the rules are folded under it.'
    ]
  },
  {
    n: 84,
    date: '2026-10-30',
    reader: 'Kew\'s accepted name heads every page, and records are tested against the native regions\' real shapes.',
    lines: [
      'Kew\'s accepted name heads every page that has a Kew entry; GBIF\'s name is kept among its names.',
      '366 of the 369 native regions are tested by their shapes, not by boxes.',
      'Every record, restricted ones included, is tested against the shapes; every page was derived again by this rule.',
      'The reason for extremes set aside is named: the weather cell\'s height, or its nights against the habitat\'s months.',
      'The about pages were rewritten for growers: a summary per section, the rules in short lists, a glossary.',
      'My plants no longer shifts as a large collection opens.'
    ]
  },
  {
    n: 82,
    date: '2026-10-24',
    reader: 'Searching an English name finds its plant first, and a thin climate is marked as from few records.',
    lines: [
      'A species whose English name is the query comes first ("peppermint" is Mentha × piperita); a genus typed alone lists first the species with the most English names ("echeveria" is Echeveria elegans).',
      'A name spelt the same by another author is no longer shown as an older name.',
      '"Not checked" is said once on a page, under the name.',
      'The close-up map names its regions and has a scale bar.',
      'A thin habitat climate is marked "from few records", never hidden.',
      'Replacing a collection from a backup in two tabs at once can no longer lose photographs.'
    ]
  },
  {
    n: 81,
    date: '2026-10-23',
    reader: 'A search kept in the address works again, and every touch target is at least 44 pixels on a phone.',
    lines: [
      'A search kept in the address, reloaded or shared, works again, and Back returns to it.',
      'The 485 hybrid pages carry their ×, with Kew\'s links.',
      'Care groups are given only where Kew\'s own description of the species agrees; four unsourced indoor temperatures were removed.',
      'A one-word group name such as "Cycad" is searched but not shown as a species\' name.',
      'A species page opened by a link is kept for reading offline.',
      'Touch targets are at least 44 pixels on a phone.'
    ]
  },
  {
    n: 80,
    date: '2026-10-22',
    reader: 'A search says its true count, and a page without a GBIF key says why its records were not asked.',
    lines: [
      '"Popular genera" was counted again over the full list: 118 genera, dated 22 October 2026.',
      'A search says its true count ("30 of 259 matches"), and "Show more" lists the rest.',
      '243 of the 369 native regions are tested by shapes made from Natural Earth\'s provinces, where every region was a box.',
      'A tomato\'s cold floor of 18.9\u00a0°C is set aside: extremes are not used when the weather cell stands far above or below the spot.',
      'Pages without a GBIF key say why their records were not asked.',
      'Back on a phone returns to the catalogue row you left.'
    ]
  }
];

export interface ChangeLine {
  round: number;
  date: string;
  text: string;
  /** The round on /changes. */
  href: string;
  /** The round's full record on GitHub. */
  record: string;
}

/**
 * The newest lines of the list, for the front page's "Changed lately": the first `count` lines of the newest rounds, in
 * order, each with its round, its date and where to read more. A count below one is none.
 */
export function changedLately(count = 3, rounds: readonly Round[] = ROUNDS): ChangeLine[] {
  const out: ChangeLine[] = [];
  for (const r of rounds) {
    for (const text of r.lines) {
      if (out.length >= count) return out;
      out.push({ round: r.n, date: r.date, text, href: roundHref(r.n), record: recordHref(r.n) });
    }
  }
  return out;
}

/** The rounds by month, newest first, for /changes (round 405): "December 2026" and its rounds. */
export function byMonth(rounds: readonly Round[] = ROUNDS): Array<{ month: string; rounds: Round[] }> {
  const out: Array<{ month: string; rounds: Round[] }> = [];
  for (const r of rounds) {
    const month = dayText(r.date).replace(/^\d+ /, '');
    if (out.at(-1)?.month !== month) out.push({ month, rounds: [] });
    out.at(-1)!.rounds.push(r);
  }
  return out;
}

/** The newest rounds' reader lines, for the front page's "Changed lately" (round 102): one a round, newest first. */
export function latestReaders(count = 3, rounds: readonly Round[] = ROUNDS): ChangeLine[] {
  return rounds.slice(0, Math.max(0, count)).map((r) => ({ round: r.n, date: r.date, text: r.reader, href: roundHref(r.n), record: recordHref(r.n) }));
}

/** A date as the pages write one: 8 November 2026. Read as a calendar day, never through a time zone. */
export function dayText(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return ymd;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month} ${m[1]}` : ymd;
}

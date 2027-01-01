/**
 * Every `<details>` in the app's source, where a person meets it, and how the single-tap check reaches it (round
 * sixty-nine; triage-68 P5, R46-31: r67h-disclosure tested 3 of the source's 26). A unit test
 * (tests/unit/r69p-disclosure-list.test.ts) reads the source and fails when a `<details>` is added, moved or dropped
 * without this list following; tests/e2e/r69p-disclosure.spec.ts presses each one once. No Playwright import here, so the
 * unit test can read it.
 *
 * `file` and `cls` name the element in the source (its static class attribute); `at` is the page and state the spec
 * sets up (a key of its setups); `sel` is the selector there. `unreached` says why one is not pressed here: a state the app cannot be brought to from a test without a
 * server whose clock is wrong, or a disclosure drawn only before the page starts (round 214).
 */
export type Disclosure = { file: string; cls: string; at: string; sel: string; unreached?: string };

export const DISCLOSURES: Disclosure[] = [
  // Round 214 (the owner's rule of 6 December 2026, b): More in the bar and in the phone's tab bar is a disclosure only
  // until the page has started; once started the script's button replaces it, so this spec, which waits for the start,
  // never meets it. tests/e2e/r214b-before-start.spec.ts presses both with JavaScript off, and the bar's before the start.
  { file: 'src/routes/+layout.svelte', cls: 'menudet bardet', at: 'how', sel: 'details.bardet', unreached: 'drawn only before the page starts; pressed by r214b 1 and 10' },
  { file: 'src/routes/+layout.svelte', cls: 'menudet tabdet', at: 'how', sel: 'details.tabdet', unreached: 'drawn only before the page starts; pressed by r214b 1 (390)' },
  // Round 450: the More menu's three groups (one element in the source), and the front page's other ways to find a plant.
  { file: 'src/routes/+layout.svelte', cls: 'mgroup', at: 'menu', sel: '#menu details.mgroup >> nth=1' },
  { file: 'src/lib/ui/front/Below.svelte', cls: 'ways', at: 'front', sel: 'details#front-ways' },
  { file: 'src/routes/climate-like-yours/+page.svelte', cls: 'how', at: 'how', sel: 'details#like-marks', unreached: 'drawn once a town is read; pressed by r451a 2' },
  { file: 'src/routes/climate-like-yours/+page.svelte', cls: 'how', at: 'how', sel: 'details#like-near', unreached: 'drawn once a town is read; pressed by r451a 1' },
  { file: 'src/lib/ui/ref/SetBeside.svelte', cls: 'bfold', at: 'species-phone', sel: '#set-beside details.bfold' },
  // /about/how's lists of rules in full (round eighty-four): four of the sources' rules, and six of the privacy
  // section's, on /about/privacy since round 260 (the UX hand-off's 97).
  ...[0, 1, 2, 3].map((n) => ({ file: 'src/routes/about/how/+page.svelte', cls: 'more', at: 'how', sel: `details.more >> nth=${n}` })),
  ...[0, 1, 2, 3, 4, 5].map((n) => ({ file: 'src/routes/about/privacy/+page.svelte', cls: 'full', at: 'privacy', sel: `details.full:not(.in-full) >> nth=${n}` })),
  // Each section's rules or format in full, one tap away (round eighty-five, A; S11): 34 on /about/how, 13 on /about/formats.
  // Round eighty-seven, stage 2: six more on /about/how (where the name was published; extinction risk, CITES and
  // chromosomes; flowering by month; climate class; hardiness of the habitat; at home, aim for): 40.
  // Round eighty-seven, stage 3: one more under the lineage (t2), and five more under "Your collection" (t3: a plant's
  // growing season, papers, labels, the sheet and the report, the app lock); t1's rules sit in existing sections: 46.
  // Round 108: one more, the climate from records placed only to within 30 km (#coarse): 47.
  // Round 135: one more, the published papers' rules (#papers): 49.
  // Round 196: /about/how#coverage's fold, why coverage is thin, makes 51.
  ...Array.from({ length: 52 }, (_, n) => ({ file: 'src/routes/about/how/+page.svelte', cls: 'full in-full', at: 'how', sel: `details.full.in-full >> nth=${n}` })),
  ...Array.from({ length: 13 }, (_, n) => ({ file: 'src/routes/about/formats/+page.svelte', cls: 'full in-full', at: 'formats', sel: `details.full.in-full >> nth=${n}` })),
  // Round 210 (80): the rule-read cards fold under one line below Growing it's panels; a card is pressed with that fold open.
  // Round 462: the growers' guides, each after the one open a closed line. The published guides' are the server's HTML (published/html.ts), pressed by r462a 5 and 7 and r462b 1.
  { file: 'src/lib/growers/FromGrowers.svelte', cls: 'gmore', at: 'species', sel: '.growers details.gmore', unreached: 'drawn once two guides are live; pressed by r462a 6 and r141b 3' },
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'byrule', at: 'species', sel: 'details#year-by-rule' },
  // Round 415: "Native where you live"'s list of countries, and a country Kew counts by several regions inside it.
  { file: 'src/lib/browse/WhereLive.svelte', cls: 'wherelist', at: 'regions', sel: 'details.wherelist' },
  { file: 'src/lib/browse/WhereLive.svelte', cls: 'wherein', at: 'regions-list', sel: 'details.wherein >> nth=0' },
  // Round 406: the report form's one fold.
  { file: 'src/lib/growers/ReportForm.svelte', cls: 'figures', at: 'write', sel: 'details#r-mix' }, // round 458
  { file: 'src/lib/growers/ReportForm.svelte', cls: 'figures', at: 'write', sel: 'details#r-figures' },
  // Round 273 (UX-5 5.2): Growers once a report is live; the fixture's registry holds none until a test posts one.
  { file: 'src/routes/growers/+page.svelte', cls: 'wway', at: 'how', sel: 'details#growers-pick', unreached: 'drawn once a report is live; pressed by r273b 1 after it posts one' },
  { file: 'src/routes/growers/+page.svelte', cls: 'wway', at: 'how', sel: 'details#growers-frommem', unreached: 'drawn once a report is live; pressed by r273b 1 after it posts one' },
  { file: 'src/routes/growers/+page.svelte', cls: 'how', at: 'how', sel: 'details#growers-how', unreached: 'drawn once a report is live; opened by r273b 1 from "How reports work"' },
  // Round 436: the plants with reports, over the list of every report.
  { file: 'src/routes/guides/+page.svelte', cls: '', at: 'how', sel: 'details#reports-plants', unreached: 'drawn once a report is live; its rows are pressed by r436b 1 after it posts one' },
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'cult acc', at: 'species-byrule', sel: 'details.cult.acc >> nth=1' }, // round 106: the first is open at rest
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'why howmade', at: 'species', sel: 'details.why.howmade' },
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'figures', at: 'species', sel: 'details#one-chart-fold' },
  // Round 158 (the look hand-off's 52): the rules' reading of the year, folded; round 159 (its 53): the evidence and how
  // regions are named, folded under Where it grows wild.
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'figures yearlines', at: 'species', sel: 'details#year-lines' },
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'figures', at: 'species', sel: 'details#evidence-fold' },
  // The same fold drawn open, where the evidence says a source was not asked or did not answer, or no record counts (rule 2).
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'figures', at: 'species-unchecked', sel: 'details#evidence-fold[open]', unreached: 'The evidence fold drawn open where it says a source was not asked or did not answer (rule 2): it is open before any press, and the closed one beside it in the source is pressed on the species page.' },
  // Round 160: a page with no habitat climate holds the climate section's words in a fold the band opens.
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'figures', at: 'species-unchecked', sel: 'details#s-climate' },
  // Round 158: how each of "How cold it gets"'s figures is worked out, and the halves of the year in words.
  { file: 'src/lib/ui/ref/Hardiness.svelte', cls: 'hfold', at: 'species', sel: 'details#usda-how' },
  { file: 'src/lib/ui/ref/Hardiness.svelte', cls: 'hfold', at: 'species', sel: 'details#rhs-how' },
  { file: 'src/lib/ui/ref/Hardiness.svelte', cls: 'hfold', at: 'species', sel: 'details#cell-how' },
  // Round 178: Kew's model's prediction, folded under the IUCN Red List's assessment where the file marks one.
  { file: 'src/lib/ui/ref/RiskLine.svelte', cls: 'riskmodel', at: 'species', sel: 'details#risk-model' },
  // Round 176: the papers OpenAlex classes outside the plant's fields.
  { file: 'src/lib/ui/ref/Literature.svelte', cls: 'lit-other', at: 'species', sel: 'details#lit-other', unreached: "Drawn only on a page whose papers OpenAlex classed outside the plant's fields, which no fixture page holds until the OpenAlex fill asks again; it is a plain details with its count in the summary, as the folds pressed here are." },
  { file: 'src/lib/ui/ref/YearPanel.svelte', cls: 'yfold halves', at: 'species', sel: 'details#year-halves' },
  // Round 358: where each of the six figures comes from, one details each, drawn only until the page's script runs; once it
  // has, the figure's button opens the same words in a sheet (tests/e2e/r156b 5). Rounds 156 to 357: a panel under the row.
  { file: 'src/lib/ui/ref/HabitatLine.svelte', cls: 'sixpanel m-{k}', at: 'species', sel: 'details#six-cold', unreached: "Drawn only while the page's script has not run, for a reader without it (tests/e2e/r214b-before-start.spec.ts presses its summary); once it has, the figure's button opens a sheet, which tests/e2e/r156b-first-screen.spec.ts presses." },
  // Round 106: the climate class and the Walter–Lieth diagram, folded under the chart.
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'figures', at: 'species', sel: 'details#climate-class-fold' },
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'why', at: 'species', sel: 'details.why:not(.howmade) >> nth=0' },
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'why', at: 'species', sel: 'details.why:not(.howmade) >> nth=1' },
  { file: 'src/lib/ui/Provenance.svelte', cls: 'prov', at: 'species', sel: 'details.prov' },
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'why unchecked-why', at: 'species-unchecked', sel: '#records-unchecked details.unchecked-why' },
  // Round 305: "Lists asked for this page", drawn only where lists.ts names a source read for the page. Round 327: the fixture read's cards draw it on every fixture page; no card of the site is shown yet.
  { file: 'src/routes/species/[slug]/+page.svelte', cls: 'asked', at: 'species-unchecked', sel: 'details#lists-asked' }, // round 327: the fixture read's page draws it
  { file: 'src/routes/plants/new/+page.svelte', cls: 'namehelp', at: 'add', sel: 'details.namehelp' },
  { file: 'src/routes/plants/new/+page.svelte', cls: 'moredetails', at: 'add', sel: 'details.moredetails' },
  // Round 138 (GROWERS 32 a): the medium, folded and optional, on Add a plant and a new batch; the plant page's two lines.
  { file: 'src/routes/plants/new/+page.svelte', cls: 'medfold', at: 'add', sel: 'details.medfold' },
  { file: 'src/routes/propagation/new/+page.svelte', cls: 'medgroup', at: 'batch-new', sel: 'details.medgroup' },
  { file: 'src/routes/plants/new/+page.svelte', cls: 'ownmother', at: 'add', sel: 'details.ownmother' }, // "Taken from one of my plants" (round eighty-seven, t2)
  { file: 'src/routes/plants/new/+page.svelte', cls: 'own', at: 'add', sel: 'details.own' },
  { file: 'src/routes/plants/import/+page.svelte', cls: 'full', at: 'import', sel: '#imp-csv-paste-box' },
  // Round 393: the fields a sheet gave no column to, and the review's columns with their filled and blank cells.
  { file: 'src/routes/plants/import/+page.svelte', cls: 'full', at: 'import-sheet', sel: '#imp-more-fields' },
  { file: 'src/routes/plants/import/+page.svelte', cls: '', at: 'import-sheet', sel: '#imp-columns' },
  // Round 405: /changes folds its rounds by month, one `<details>` in the source, every month closed as the page opens (round 412).
  { file: 'src/routes/changes/+page.svelte', cls: 'month', at: 'changes', sel: 'details.month >> nth=1' },
  // Round 399: what a corrected sheet changes on the plants here, or leaves, folded past five of them.
  { file: 'src/lib/ui/grow/RoundedSizes.svelte', cls: '', at: 'import-sheet', sel: '#sizes-rounded details', unreached: 'drawn once the log shows more than three sizes our rounding changed; pressed by r413c 3' },
  { file: 'src/routes/plants/import/+page.svelte', cls: 'updfold', at: 'import-sheet', sel: 'details.updfold', unreached: 'drawn once a sheet differs from more than five plants held; pressed by r399b-import-update 2' },
  { file: 'src/routes/plants/import/+page.svelte', cls: 'updfold', at: 'import-sheet', sel: 'details#imp-fill-who', unreached: 'drawn once a sheet would fill or date more than five plants held (round 430); pressed by r430a 2' },
  { file: 'src/routes/plants/import/+page.svelte', cls: 'updfold', at: 'import-sheet', sel: '.updpick li > details.updfold', unreached: 'drawn once a sheet and the plants held differ alike on more than one plant; pressed by r410b 3' },
  { file: 'src/routes/plants/import/+page.svelte', cls: 'updfold', at: 'import-sheet', sel: '.updpick > details.updfold', unreached: 'drawn once a sheet differs in more than five ways from what was changed here' },
  { file: 'src/routes/plants/[acc]/+page.svelte', cls: 'hab', at: 'plant', sel: '#habitat' },
  { file: 'src/routes/plants/[acc]/+page.svelte', cls: 'why', at: 'plant-habitat', sel: '#habitat details.why' },
  { file: 'src/routes/plants/[acc]/+page.svelte', cls: 'wide recfold', at: 'plant-edit', sel: 'details#ed-collector-rec' }, // round 181 (75.12)
  { file: 'src/lib/ui/RefPhotoOffer.svelte', cls: 'rpo link', at: 'plant', sel: 'details.rpo.link >> nth=0' },
  // Round 136: the plant page's one-line folds; the replaced note now sits inside the notes' fold, opened first.
  { file: 'src/routes/plants/[acc]/+page.svelte', cls: 'hab fold1', at: 'plant', sel: 'details#provenance' },
  { file: 'src/routes/plants/[acc]/+page.svelte', cls: 'hab fold1', at: 'plant', sel: 'details#plant-notes' },
  { file: 'src/routes/plants/[acc]/+page.svelte', cls: 'hab fold1', at: 'plant', sel: 'details#medium' },
  { file: 'src/routes/plants/[acc]/+page.svelte', cls: 'hab fold1', at: 'plant', sel: 'details#cold-nights' },
  { file: 'src/routes/plants/[acc]/+page.svelte', cls: 'hab fold1 logfold', at: 'plant', sel: 'details#log' }, // round 274b (UX-5 6.2)
  { file: 'src/routes/plants/[acc]/+page.svelte', cls: 'hab fold1', at: 'plant', sel: 'details#photos' }, // round 274b (UX-5 6.2)
  { file: 'src/lib/ui/grow/GrowingSeason.svelte', cls: 'season fold1', at: 'plant', sel: 'details#growing-season' },
  { file: 'src/lib/ui/grow/Attachments.svelte', cls: 'att fold1', at: 'plant', sel: 'details#attachments' },
  { file: 'src/lib/ui/ReplacedNotes.svelte', cls: 'replaced', at: 'plant-notes', sel: 'details.replaced' },
  { file: 'src/lib/ui/grow/PlantsFoot.svelte', cls: 'spend small', at: 'plants', sel: '#spend' },
  // Round 209 (85.1): My plants' filters, folded until one is on, and the table's columns.
  { file: 'src/routes/plants/+page.svelte', cls: 'plantfilters', at: 'plants-table', sel: '#plant-filters' },
  { file: 'src/routes/plants/+page.svelte', cls: 'tablecols small', at: 'plants-table', sel: '#table-cols' },
  { file: 'src/lib/ui/StorageFacts.svelte', cls: 'says', at: 'settings', sel: '#storage-says' }, // round 380: what the browser answered
  { file: 'src/lib/ui/StateNote.svelte', cls: 'why', at: 'parked', sel: '#waiting-notice details.why' },
  { file: 'src/routes/today/+page.svelte', cls: 'why howdecides', at: 'today', sel: '#how-today' },
  { file: 'src/routes/today/+page.svelte', cls: 'nights', at: 'today', sel: '#frost details.nights' },
  { file: 'src/lib/ui/grow/FrostPlants.svelte', cls: 'nocold', at: 'today', sel: '#frost-nocold', unreached: 'Drawn only for a plant whose species has no cold figure; pressed by tests/e2e/r396e-no-cold.spec.ts' },
  { file: 'src/lib/ui/grow/CalendarExport.svelte', cls: 'cal', at: 'today', sel: '#calendar' },
  { file: 'src/lib/ui/NotChecked.svelte', cls: 'nc', at: 'today', sel: '#frost details.nc' }, // inside the nights, after they are opened above
  // Round 204: the collection lens's plants, next door and its notes, behind "Your plants here" so the lens holds its room.
  { file: 'src/lib/browse/Lens.svelte', cls: 'more', at: 'lens', sel: 'section.lens details.more' },
  // Round 332: the order as one line that opens, drawn under 900 px only (r260b-region 1: a region's first plant on the first screen).
  { file: 'src/lib/browse/BrowseView.svelte', cls: 'sortd', at: 'browse-phone', sel: 'details.sortd' },
  { file: 'src/routes/compare/+page.svelte', cls: 'work', at: 'compare', sel: '.pairrow.m-rain details.work' }, // round 370
  ...[0, 1].map((n) => ({ file: 'src/routes/compare/+page.svelte', cls: 'figs', at: 'compare', sel: `details.figs >> nth=${n}` })), // round 396: each chart's figures
  { file: 'src/routes/backup/+page.svelte', cls: 'infile', at: 'backup', sel: 'details.infile' },
  { file: 'src/routes/settings/+page.svelte', cls: 'coords', at: 'settings', sel: 'details#site-coords' }, // round 396: the coordinates, under the town
  { file: 'src/routes/sync/+page.svelte', cls: 'tech', at: 'sync', sel: 'details.tech:has(#fold)' },
  { file: 'src/routes/sync/+page.svelte', cls: 'tech', at: 'sync', sel: '#sync-error-detail' },
  // Round 265: the species page's sections. Opened and closed by their heading on a phone, in r265b (one press, the state
  // kept across a reload); from 700 px the heading does not close one, which r265b 1 checks.
  { file: 'src/lib/ui/ref/Fold.svelte', cls: 'sfold', at: 'species', sel: 'details.sfold:not(.opener)', unreached: "A species page's section: pressed on a phone by tests/e2e/r265b-folds.spec.ts, open and closed, its state kept across a reload; from 700 px its heading does not toggle it (r265b 1)." },
  { file: 'src/lib/ui/ref/Fold.svelte', cls: 'sfold opener', at: 'species', sel: 'details.sfold.opener', unreached: "The record's section, opened under its card by 'Open the full record' on a phone and closed again, in tests/e2e/r265b-folds.spec.ts 6; from 700 px it is open and has no opener." },
  {
    file: 'src/routes/sync/+page.svelte', cls: 'tech inline', at: 'sync', sel: '#clock-ahead details',
    unreached: "Shown only when the sync server dates a batch ahead of its own clock, which a test of this app's own server cannot make it do; its summary is the same markup and style as the two sync disclosures pressed above"
  },
  {
    // Round 268: the row that opens in place, a shared piece rounds 269 to 275 put on their pages.
    file: 'src/lib/ui/kit/OpenRow.svelte', cls: 'orow', at: 'how', sel: 'details.orow',
    unreached: 'Drawn by no page until round 269 puts it on one; opened by a single press in tests/unit/r268a-kit.test.ts, and listed here so the page that first draws it is pressed here'
  },
  {
    // Round 301b (the reviewer's replies 29 and 31): a map's cover, listed under its source's row on /about/data.
    file: 'src/routes/about/data/+page.svelte', cls: 'terms-closed', at: 'how', sel: 'details.terms-closed',
    unreached: 'Drawn only under the row of a list source that is shown, and the map cards of round 301 are shown: false until the owner says yes; r301b 15 reads its markup, and the round that shows the first card presses it here'
  }
];

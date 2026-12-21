# Round 349: a record whose own notes say the plant was planted or tended leaves the map, the climate and the counts

The owner's D165 (20 December 2026), on round 347's count and D150's terms: a wild record whose habitat notes, occurrence
remarks or field notes hit one of the word list's 21 "leave out" rows (1.5's, read by list 1.7 after the reviewer's
reply 64) leaves the map, the marker, the habitat climate and
the counts, as a living specimen or a record at a botanic garden already does, and is counted and said. Notes that only
say where a plant grew or how it got there (a garden, a roadside, a field, an escape) keep their record; escapes outside
the native range were off the map, the climate and the counts by the range test already.

## Reply 64 and list 1.7 (scripts/lists/habitat-words/, 20 December)

The reviewer's reply 64 asked for phrases that keep a wild plant beside cultivation or planting, in every language, and
a fresh sample of 50 notes each of "cultivated" and "planted", boarding with no further reply if both are under about
10% still wild.

- **List 1.6**: 1.5's rows and 54 consuming phrases under "(kept by reply 64)" (cultivated fields, land, ground, area,
  edge of / weeds of / in cultivated; among, near, under, between planted; planted trees, forest, woodland, pines,
  eucalypts; pine and eucalyptus plantations; their es, pt, de, af and la forms). Its tests: 1.5's 223 (T211 now kept)
  and T224 to T239. Of 1.5's 202,774 taken notes 21,509 no longer leave; all 3,948 "Mezcla de Árboles Plantados" still
  do ("árboles plantados" alone and the singular "planted tree" are not excepted: they are usually the plant itself).
- **The second sample** (50 and 50 new notes, seed 64, none drawn before; `2026-12-20-r349-notes-16esample-50-50-read.tsv`):
  still wild, "cultivated" 9 (18%), "planted" 15 (30%). "Planted" mostly names the neighbours, before a noun ("planted
  fields", "bordered by planted Pinus", "with planted and feral-wild trees"), which no list of phrases reaches.
- **List 1.7** (the coordinator's choice, 20 December): a column `only_before`, set on W1258 "planted" (en) alone: the
  hit counts only where the next token in its clause is in it (in, by, as, on, at, near, since, years, tree, specimen,
  hedge and the like) or there is none ("Planted.", "Planted 2008", "probably planted", "planted in car park"); a skip
  says "not only before". Five more consuming phrases: cultivated grounds, cultivated paddock(s), spread from (a)
  cultivated, rather than planted. Every other row is 1.6's; its tests are 1.6's 239, unchanged, and T240 to T253. On the
  second sample 1.7 keeps 10 of the 15 wild "planted" notes and 4 of the 9 wild "cultivated" ones, and one planted note
  ("It's probably planted given the location": "given" is not in the column) and two unclear ones.
- **The third sample** (50 and 50 notes 1.7 still takes, none drawn before; `2026-12-20-r349-notes-17\resample-3-50-50-read.tsv`):
  still wild, **"cultivated" 5 (10%), "planted" 4 (8%)**; unclear 6 and 5. Under reply 64's bar of about 10% a word, so
  the round boards with no further reply. The misses: "not captive/cultivated" twice (the negation does not look across
  a slash), weeds of cultivated land ("ditch banks, cultivated and vacant lots"), one canal habitat text quoted on two
  records ("planted/escaping garden plants"), "too odd ... to be considered planted, so I marked it wild", and "beside
  and through a planted hedge".
- **The 1.7 pass** (20 December, 21:08 to 22:03 UTC, under the lease): 164,993 records taken (158,279 and 6,714), on
  20,528 pages.

### The trial with list 1.7 (20 December 22:30 to 21 December 00:42 UTC, under the lease, on 5e37c9ad)

On copies of the 44,114 pages of `bulk\r349-keys.json` (sha256 5209bbb0…948c: the 23,055 with a record 1.5 took and
21,059 more whose records came from GBIF's search), in this worktree, the live corpus untouched; 2 hours 12 minutes.

- **The fill's line**: 44,114 read; **15,994 written with records left out, 5,734 with the clause alone, 391 said not
  checked**, 0 already holding it; left as they are: **21,995 not derived**, every one a page whose source is GBIF's
  search. **A fault, fixed in f4f89529**: a species whose key the search download asked is derived with the file and
  without it, and neither derivation reads its records offline; the not-checked branch asked for no derivation without
  the file, so these pages fell through to "not derived" and said nothing, the 3,710 of reply 64 among them. With the fix
  about 22,386 are said not checked (391 + 21,995), and the plan's expects say so.
- **Against the live pages** (`2026-12-20-r349-notes-17\trial-pages.tsv`): **27,127 records in range left out, on 9,520
  pages; 227 pages lose a tenth or more** (112 reading under 10, 102 reading 10 to 99, 12 reading 100 to 999, 1 reading
  1,000 or more: Juglans neotropica, 1,940 to 976 after records at one spot are merged; its line, counting records as
  read, says "976 of its 1,952 records in range (50%)"). Climates: 17,207 the same, 4,607 with other cells or records,
  289 with another typical cell, **16 lost**, each now naming the records left out (400 climates not shown do, the 16
  among them). 281 USDA zones and 44 Köppen classes change.

## The fixed file (src/lib/dossier/notes-left-out.ts; scripts/dev/notes-left-out-file.ts)

The download's kept rows carry no notes (80 bytes a row, round 283), so the build does not read notes. It reads one file,
made once:

- **Its source.** Round 347's pass run again with the word list (`habitat-leave-out-count.ts --version 1.7`, 20 December,
  under the lease, read only; first with 1.5, then 1.6, then 1.7, each file replacing the last) over both of the site's GBIF downloads: the archive the build reads,
  0038605-260928105237408 (doi:10.15468/dl.hbdw64, 146,433,123 records), and the SQL download of the species GBIF's search
  serves, 0006111-261214114630708 (doi:10.15468/dl.kxksma, 12,330,292 records, its 22,731 keys). With 1.5, 202,774
  records taken (193,005 and 9,769), on 23,055 pages; with 1.6, 181,366, on 21,501 pages; with 1.7, 164,993, on 20,528 pages.
- **Why run again.** Round 347's taken files keep one row a record, the first that hit; a record whose first hit was a
  row D150 kept (garden, say) and which also said "cultivated" was not in them. Filtering them by D150's rows gave
  199,398; the pass with 1.5's list gives 202,774, 3,376 more.
- **The file.** `bulk/notes-left-out-0038605-260928105237408.tsv`: its format line; the list (1.7; the reader refuses
  any other); its source; the download it read whole (by DOI); the search download's DOI and its 22,731 keys; then
  `gbifID<tab>word`, **164,990 records** (three ids are in both downloads), each with the English word a page counts it
  under: cultivated 98,636, planted 56,615, greenhouse 5,601, in cultivation 2,012, potted 1,511, ex hort. 607, nursery 8.
  **sha256 1780b6656f731ad02cb77fffab0923467436395905b2c03f3a668890928c4fc0.** 1.5's file had 202,768 records (sha256
  018f277f…8570a), 1.6's 181,363 (b2151680…c294); neither is used.
- **Fixed, not guessed again.** `NOTES_FILE_SHA256` holds that sha256; /about/how#notes-planted shows it, with the day,
  the count and both DOIs; the builder refuses a file with any other. A build that derives pages from the download the
  file was read over (`NOTES_DOWNLOAD_KEY`, 0038605-260928105237408; `--bulk`, or `bulk\` with it in), run in a checkout
  of the site (svelte.config.js beside it), refuses to start without the file, so no later build puts the records back.
  A build from any other download reads no notes and its pages say nothing of notes either way; in a checkout it warns
  (below). The tests' builds run in folders of their own and are neither refused nor warned: the first unit run refused 27
  tests in 16 files, and the second, with the refusal tied to the key alone, still 8 tests whose fixture downloads copy
  the real key.
- **Whose notes were read.** A record from the archive was read. A record GBIF's search served was read where its page's
  key, or its own, is among the SQL download's keys. Any other record's notes were not read, and are counted as such
  (rule 2: not read is never none).

## The builder (src/lib/dossier/build.ts, build-kew.ts)

`readRecords` takes the page's rule (`notesRuleFor`): after the living-specimen and establishment tests and before the
botanic-garden test, a listed record is counted by its word and left out (so a record both listed and near a garden is
counted once, by its notes); a record whose notes were not read is counted and kept. Then the one-record-a-coordinate
merge, the range test, the marker and the climate run on what is left, as before. The occurrence source's record takes
one clause beside the garden clause (`notesWords`):

- "16 records left out whose own notes say the plant was planted or tended (cultivated 12, planted 3, greenhouse 1;
  habitat notes, remarks and field notes, read by word list 1.7); in range, 9 left out by their notes (cultivated 7,
  planted 2) and 140 kept" (the in-range part since reply 64: the page's share line reads it)
- "no record's notes say the plant was planted or tended (the habitat notes, remarks and field notes of 2,000 records,
  read by word list 1.7)" (numbers with commas since reply 64)
- "; 389 records from GBIF's search not checked for such notes"
- A climate not shown where records inside the range were left out ends "; 4 records inside the range were left out
  because their own notes say the plant was planted or tended", in the map line's words (reply 64; `notesClimateWords`).

With no rule given (fixtures, tests) nothing is said: no claim either way.

## The page (src/lib/ui/ref/notes-line.ts; species page, /about/how, the glossary)

- **Under the records map** (`#records-caption`, `#notes-left-out`), where records were left out: "12 records were left
  out because their own notes say the plant was planted or tended (planted 9, cultivated 3; word list 1.7)."; where a
  tenth or more of the records in range left (reply 64): "976 of its 1,940 records in range (50%) were left out because
  their own notes say the plant was planted or tended (planted 973, cultivated 3; word list 1.7)."; where some were not
  checked: "389 records from GBIF's search were not checked for such notes." Nothing where nothing was left out (the
  record of sources says so), and nothing on a page built before the rule.
- **Pages the fill cannot derive offline** (records GBIF's search served, no kept answer) are said not checked: "Its
  records from GBIF's search were not checked for such notes."; where the page holds download records as well, none of
  which were checked either, "Its records were not checked for such notes." (a departure from reply 64's words, for
  accuracy).
- **/about/how, "Which records count"**, a new item `#notes-planted` after the botanic-garden item; `#records-unseen` now
  reads "The tests leave out a garden plant that its source marks or its notes name, and cannot see one that neither
  does."
- **The "Wild record" tip and the glossary** list "its own notes do not say it was planted or tended" among the tests and
  end as `#records-unseen` does.

These words go to the reviewer (D131) with the pictures: ux-handoff\reports\2026-12-21-r349-for-reviewer.md.

## The fill (src/lib/dossier/notes-fill.ts; `--fill notes-left-out`)

`npm run dossier -- --fill notes-left-out --offline --bulk bulk --grid climate [--keys <file>]`, as round 283's fill:
each page derived as the dry run derives it (offline, nothing sent, no cache written; it refuses `--offline-ask`, `--walk`,
`--upload`, no grid, no ecoregion grid). A page the file takes a record from is derived twice, with the file and without
it. A page is written only where the derivation is the page's:

- the file takes nothing: the derivation with the file must give the page's records, marker and climate; the page takes
  the clause alone (**said**);
- the file takes records: the derivation without it must give the page's records, marker and climate; the page takes the
  derivation's `occurrences`, `centroid`, `climate` (its ecoregion tally with it), the occurrence source's clause and the
  climate source's detail, and its hardiness and Köppen figures are worked out again (**written**). Every other key is the
  page's, in its own order.
- a page not derived offline whose occurrence source answered takes the not-checked clause (**not checked**);
- otherwise left as it is, counted by why: not derived (the API path with no kept answer, a source not asked), records
  differ, marker differs, climate differs. A second run writes nothing (**unchanged**). No index: `--index` after.

### The first trial on copies, list 1.5 (20 December, 15:51 to 17:59 UTC, under the lease; superseded)

On copies of the 23,055 pages with a taken record, in this worktree with its corpus link removed (the live corpus
untouched; 73,378 files before and after), the project's download, Kew's files, the climate grid and POWER cache read in
place. **2 hours 8 minutes in all**: the archive's records (146 million rows; 23,429,261 kept for 19,534 species), its
photographs (the build reads multimedia.txt too), then the pages, each derived twice where the file takes a record from
it. Run from PowerShell: under Git Bash `tar` is GNU tar, which reads "C:" as a host, and the first try stopped there.

- **23,055 read: 17,925 written with records left out, 1,420 with the clause alone, 3,710 not derived; 0 records
  differ, 0 marker differs, 0 climate differs.** The 3,710 are species the download leaves to GBIF's search with no kept
  answer: offline, nothing is sent, and they stay as they are, with no clause (they make no claim). Deriving them needs
  `--offline-ask=gbif`, a fetch, which is the owner's.
- **Against the live pages** (the copies read beside the corpus, `2026-12-20-r349-notes\trial-pages.tsv`): 81,311 records
  left out on the 19,345 derived pages (the build reads at most 2,000 a species, so fewer than the file's 202,768);
  **35,746 of them inside the range, on 11,729 pages**. **240 pages lose a tenth or more** of their records in range:
  115 reading under 10, 111 reading 10 to 99, 13 reading 100 to 999, 1 reading 1,000 or more (Juglans neotropica, 964 of
  1,940: 973 of its notes are a city tree survey's "Mezcla de Árboles Plantados"). Climates: 13,192 the same, 5,775 with
  other cells or records, 359 with another typical cell, **19 lost** (ok to none). A correction: the reviewer's file
  said every record left on these was planted; that was wrong. Each keeps records but falls under the three climate
  cells needed ("only 2 distinct land cells"; 1 on Euphorbia bourgaeana), having lost 1 to 4 records to notes out of 3
  to 702 in range. Their reason now names the records left out (above).
  Figures: 348 pages with another USDA zone, 54 with another Köppen class.
- **The fill's keys since reply 64**: 44,114 pages, the 23,055 with a taken record and 21,059 more whose records came
  from GBIF's search, so every page whose search records went unchecked says so.
- Round 347's range step had 411 pages losing a tenth by its own test of each taken record; the build's figures are
  lower, as round 347's report said they would be: one record a coordinate, records already out at a garden or a default
  point, and the 2,000-record sample.

### The live fill (21 December, on f4f89529) and the follow-up

The live fill printed the trial's line again, 21,995 left "not derived": f4f89529's fix asked that the derivation's
occurrence row not be "ok", but a page whose records the offline build cannot read has its records and their row carried
from the build before as one snapshot (`carriesCore`), status "ok", detail "carried from build of ...; this build:
gbif.occurrences skipped". f4f89529's test used a "skipped" row the build never gives here. Now a row counts as read only
when it is "ok" and not carried (`carriedParts`); r349a holds it on Lithospermum mirabile's live row (k2343346), the
carried row made by the build's own `carriedDetail`.

For such a page the fill's result rests on the page file alone, so the follow-up is `--fill notes-not-checked --keys
bulk/r349b-keys.json` (`notesNotCheckedOf`): the page files alone, no derivation, no download pass, through the ledger,
byte for byte what the derived fill gives (r349a). The 21,995 (read live 21 December 07:02 UTC): 21,205 from GBIF's
search alone ("Its records from GBIF's search were not checked for such notes."), 790 holding download records too
("Its records were not checked for such notes."). Plan lines: `2026-12-21-r349b-plan-lines.txt`.

## Tests

- **r300a 6g, 6h**: list 1.6's and 1.7's rows and test notes; `only_before`'s skip; Mezcla still leaves.
- **r349a**: also a page derived twice with neither read, the live carried row, the page-only fill against the
  derived one, and the builder's `--fill notes-not-checked` (r349a 7: written, left, ledger, a second run).
- **r349a (28)**: the rule in `readRecords` (left out and counted by word; kept; once near a garden; not read counted and
  kept; the next record at a coordinate kept; no rule, no change); whose notes were read; the clause; the file's reader's
  refusals; the fill (said, written in the page's key order with figures worked out again, each reason left, a second run
  unchanged, the line); the builder's refusal in a checkout with no file, writing nothing; no refusal outside one; the warning in a checkout
  from another download.
- **r349b (7)**: /about/how's item and its constants, `#records-unseen`, the tip (r103b holds the glossary to it), the
  constants are the file's, the line under the map. Where the page puts the line is not read from its source (r85q's
  rule); the reviewer's pictures show it.
- **r257c** (browser): the glossary's and `#records-unseen`'s new last sentence.
- On main 2fade982 r349a and r349b fail (no notes-left-out.ts, no notes-fill.ts, no `#notes-planted`).

## Known limits

- **A new download quietly brings the planted records back unless its notes file is made first.** D165 makes a record
  whose notes say planted or tended never wild; the file is read over one download, so a build from another reads no
  notes and counts them again. Such a build of the site's own pages (in a checkout, svelte.config.js beside it) prints a
  WARNING naming the missing file and D165; the tests' fixture builds print a quiet line. D136's plan for the download
  after 16 January now says the notes file is made for that download before its first build (the coordinator, 20
  December).
- The file is tied to one download; records GBIF's search served whose keys the SQL download did not ask are not read.
- Round 347's known errors now move the map and the climate as well as the count: with 1.5, "cultivated" took weeds in
  cultivated fields (13 of its 50 notes) and "planted" plants among planted trees (16 of 50); reply 64's second sample,
  with 1.6, still 9 and 15 of 50; 1.7's third, 5 and 4 (above). The kept "hort" lets some garden plants through
  (7 of 25).
- 3,710 pages served by GBIF's search with no kept answer are not filled offline (above).
- The trial ended through the dry run's summary and wrote an empty `dry-run-ranges.txt`; the fill now ends with its own
  line, as round 283's does.

## The GBIF derived dataset registered again (21 December; its own commit, D126)

The owner registered the derived dataset again on 21 December 2026: DOI 10.15468/dd.fs86cd. The list is
derived-dataset-2026-12-21.csv, from `--list-derived` over the live pages after round 349b, at 11:50 UTC:
- 4,316,640 in-range records read through GBIF's search API;
- 24,009 of 73,372 pages, from 4,871 datasets;
- 1,294 pages built before round eighty-seven hold no count, so they are not in it, as the command says.

The coordinator read it back from GBIF's API the same day: 4,871 datasets, registration date 2026-12-21, source URL
https://cultifolio.com/. The file's rows sum to the same 4,871 datasets and 4,316,640 records.

What changed, as round 227 did it:
- `GBIF_DERIVED_DOI` and `GBIF_DERIVED` (citation, counts and day) in src/routes/about/data/reference.ts, so /about/data links and cites the new DOI with its counts.
- /changes has round 349's entry, its last line saying so.
- The earlier DOIs (dd.pmx97y, dd.wewc53) stay GBIF's records of their lists.

Tests: r87p-data, r196a and the spec r87p-pages read the new DOI, citation and counts; r87p-changes holds the entry;
r217a is unchanged. The four unit files passed 54 of 54.

## 349c: the count in the page's units (reviewer reply 66, 21 December)

Reply 66 passed the rule, 349b, Lithospermum and Euphorbia live. It found one fault. Juglans's "976 of its 1,952
records in range" counted records as read, before records at one spot are merged into one. The rest of the page counts
after that merge, and after leaving: "765 in range". So 976 + 765 is not 1,952.

**The count, in the page's units.** readRecords now counts the records the notes left as the page counts "in range":
- **One a spot:** one per three-decimal spot, past the garden and default-point tests. The merge's own choice says which record stands for a spot (open over restricted, then the better placed).
- **Left only:** a spot whose every record was left counts as left, if the range takes it.
- **Mixed:** a spot in range that also holds a kept record is still the page's. Its left records cannot be counted in those units.

So, where no spot is mixed, left + kept = the page's in-range count before leaving. r349a checks this against the same
records read with no rule.

**What a reader sees:**
- **No mixed spot:** "N of the M records in range (P%) were left out …", where M = N + the page's in-range count. Below a tenth it reads "N records were left out …". Where none in range was left there is no line, since the map lost nothing.
- **A mixed spot** (reply 66's case 4): the clause, the line and a lost climate's reason count the records as read and say so, with no share: "976 records were left out because their own notes say the plant was planted or tended (…; word list 1.7), counted before records at one spot are merged."

**Which of 1 or 4, from 15 live pages** (the probe of 21 December 11:56 to 12:56 UTC: the new code's fill on copies,
offline, one download pass; the corpus untouched). All 15 were recounted:
- **Mixed (case 4), 10 pages:**
  - Juglans neotropica, 9 mixed spots;
  - Euphorbia bourgaeana, 1 (its 3 left records lie at spots, one of which also holds a kept record);
  - Garcinia mangostana 1, Banisteriopsis caapi 8, Cordyline obtecta 2, Lepisanthes amoena 1, Wahlenbergia vernicosa 1, Arachis repens 2, Juglans hindsii 5, Juglans californica 4.
- **Page units (case 1), 5 pages:**
  - Crocus flavus, 6 left and 156 kept;
  - Allium barsczewskii, 17 of the 162 records in range (10%);
  - Hicksbeachia pilosa, Ixora thwaitesii, Hibiscus waimeae.

The probe's pages were chosen as the largest shares, so mixed pages are likely fewer across the corpus. The fill counts
them.

**Two smaller changes:**
- **The fill:** `--fill notes-left-out` takes the clause as now counted, and a lost climate's reason, on a page the rule wrote before, where the derivation's records are the page's ("recounted"). Nothing else on the page changes. It cannot run from the page files and the notes file alone: the notes file holds a record's id and word, no place, and a page file keeps no place for its restricted records. So it needs one pass over the download.
- **The lower case:** after "No habitat climate can be derived:" the reason keeps its own first letter ("only", as the page file holds it). The Climate section's sentence() had raised it; the strip at the top already kept it. The page changes alone, with no fill.

**Tests:**
- r349a: the units, a mixed spot (and one outside the range), left + kept = the in-range count before leaving, the recount and its second run.
- r349b: the line, both cases.
- r349c 1: the lower case, a mount of the species page; it FAILED on 6729111f.
- Before the push: house rules and units 849 of 849 (68 files); svelte-check 0 errors; 10 specs in Chromium and phone, 117 passed and 1 flaky (r331a 4, GATE-FAILURES' second sighting, cause not found); r87p-pages, r79k, r82u and the budget specs in WebKit, 66 passed.

### 349c live (21 December, 16:12 UTC)

The coordinator ran the fill from main 58f9270b (GitHub's gate a strict pass, 18 jobs, no retry) with the plan lines of
2026-12-21-r349c-plan-lines.txt. Corpus e9625b4a45f0353d; the live check 27 of 27; the index's change check MV 0.
- **The fill** read 15,994 pages: 13,748 recounted, 2,246 already holding the new form, none left.
- **The count script** (2026-12-21-r349c-count.mjs, read only), over the same pages:
  - 176 with a share, 6,852 with the count alone and 6,440 with none in range left: these are counted in the page's units;
  - 2,492 counted before the merge, since a spot of theirs holds both a left and a kept record;
  - 34 with no range tested;
  - checks: "units not the page's: 0" (on every page counted in the page's units, the clause's kept is the page's in-range count, so left + kept is the in-range count before leaving) and "old clauses: 0".

**Why 2,246 pages already held the new form.** The clause changes only where two records share a spot.
- On a page where every in-range record, kept or left, has a spot of its own, the counts are equal both ways: the left counted as records and as spots, and the kept counted as records (round 349's clause) and as spots (now). So the clause the fill derived was the page's own, and the fill left the page as it was ("unchanged", as a second run does).
- Read back from the fill's own log: of the pages it names as already holding it, all but 33 have as many in-range records as spots (the sum of `admitted` equals `nOpenInRange + nRestrictedInRange`). The 33 hold no range test (no `admitted`); with one more, they are the 34 untested pages, whose clause has no in-range part to change.
- **The plan's expect:** it put "recounted" at 15,900 or more and did not foresee these. It failed on them, and the coordinator passed it on the count's zeros.

**Pictures from cultifolio.com after the fill** (ux-handoff\reports\2026-12-21-r349-c-*.png, at 390 and 1280):
- Juglans neotropica's line and the sources' clause.
- /about/data's paragraph on the derived dataset, 10.15468/dd.fs86cd.

## 349d, held: a share in spots on case-4 pages (reviewer reply 67's optional item)

Reply 67 passed case 4 and the derived-dataset paragraph. Nothing is owed. Its one optional item: on a case-4 page, give
the share in spots where the removed spots are a tenth or more of removed + kept. Removed spots are the in-range spots
whose every record was left, with no kept record there. The form: "967 of the 1,732 records in range (56%) were left out
…; 9 more stood at a spot that also holds a kept record".

**The bound** (read only, from the live page files after 349c, 21 December):
- **Not stored:** the case-4 clause holds the in-range records left (N) and the mixed spots (K); the page holds its kept spots. Nothing holds the removed spots: not the clause, not the page, not the fill's log (which names a page only as "recounted"). Counting them needs the records' places, so a download pass.
- **The bound itself:** each mixed spot takes at least one left record, so removed spots ≤ N − K, equal only where every other left record stands at a spot of its own.
- **The count:** pages where (N − K) × 10 ≥ (N − K) + kept number **at most 73 of the 2,492**. Juglans neotropica is among them (at most 967 removed against 765 kept, 56%). Several are just over a tenth at the bound (Agave tequilana 11%, Acacia covenyi 13%) and drop out if two left records share a spot.

**The decision** (the coordinator, 21 December): no round now. A download pass and a fill are not worth a share on at
most 73 pages, likely fewer. 349d is held, to be built and filled with the next fill that reads the download anyway.

**Its four parts:**
1. **The clause:** readRecords' tally already counts the removed spots (`outIn`), and the case-4 clause now drops them. It writes them beside N and K.
2. **The line:** on a case-4 page where removed × 10 ≥ removed + kept, the share in spots, then the records at mixed spots ("…; N more stood at a spot that also holds a kept record"). Below a tenth it stays as now.
3. **The test:** removed + kept = the page's in-range count before leaving, on case-4 pages too (r349a, against the same records read with no rule).
4. **The fill:** `--fill notes-left-out` over the 2,492 case-4 pages, in that download pass.

### 349d closed (21 December): 11 of 2,492, a handful

The owner asked for the exact count. It was made read only (17:10 to 18:09 UTC):
- **The pass:** one offline pass over the download, through the builder's own `--fill notes-left-out` on copies of the 2,492 case-4 pages. Every page came back "unchanged", so nothing was written.
- **The print:** a temporary print of readRecords' tally, never committed, gave each page's removed spots.

**11 pages** have removed spots at a tenth or more of removed + kept. The largest is Allium fuscum, 12 removed against 14 kept.

**Juglans neotropica is under a tenth:** its 976 left records stood at 83 spots, 9 of them mixed, so 74 removed against 765 kept (8.8%). The bound's 967 assumed one record a spot.

**Checks, holding on every page:**
- removed ≤ N − K;
- removed + kept = the in-range count derived with no notes rule;
- kept and the clause's N and K are the page's own.

The count file is ux-handoff\reports\2026-12-21-r349-case4-count.md, with the table beside it as
2026-12-21-r349-case4-count.tsv. By the coordinator's rule (a handful closes it), 349d is closed and will not be built.

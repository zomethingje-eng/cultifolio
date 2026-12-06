# Round 221: one name for each thing

The review hand-off's round 84, its words (84.7, 84.15 to 84.18, 84.20), built on track A on 6 December 2026, on
93e0645 (round 219). Round 219 was its keys and screen readers.

## What was found, and what was done

- **84.7, the batch:** one feature had six names (Batches, Propagation, Sow seed, Start, New batch, "propagation
  batch"). Now "batch" is the noun and "New batch" the one action: the top bar's + on Batches (was "+ Start", named
  "Start a propagation batch"), the empty state's link (was "Start one."), the '+' sheet's fourth way (was "Sow seed"),
  a space's menu ("New batch here"), and the form's heading, "New batch: seed" or "New batch: cuttings" and so on (was
  "Sow seed" or "Start a propagation"). A species page keeps "Sow seed", its button and its '+' sheet (`waysFor`), where
  seed of that species is what it starts. A batch's report crumb is "Batches" (was "Propagation"); Today says "1 batch
  in progress" (was "1 propagation batch in the tray"); the offline page, Backup's counts and /about/formats say
  "batches". The form's kicker was already "My plants" (round 198).
- **84.15, "the sheet":** the plant page's links to its species' Cultivation are "Cultivation on its species page" (was
  "The sheet" and "The full cultivation sheet"); Today says "Reading the species pages" and "the species pages did not
  answer", as does the front page's grower panel; /about/how says "the Cultivation section" and "the species pages".
  Other uses of "sheet" on /about/how (a label sheet, the plants sheet, figure sheets, a herbarium sheet) are other
  things and stay.
- **84.16, site and address:** the grower's place is "your location" everywhere it was "your site" (Settings' heading,
  Today's frost watch and its offer of a space's position ("Use Bench 2's position as my location"), the year panel's Outdoors, a plant's months, the example's notes, /about/how and
  /about/formats, and the backup's restore, which names "the file's location" among the settings it applies), and "this
  site" is kept for the website. Where an IP address is meant, "your internet address"
  (Settings' Photographs and Your data, /about/how's privacy lines, /about/formats); "address" stays for a page.
- **84.17, light:** the habitat's light is in mol/m²/day throughout (was also "mol a day": the chart's mean, the views
  on your spaces, the plant page's comparison, /about/how). The month table's columns use the charts' words: "Light,
  DLI", "Humidity, %", "Dryness of the air, kPa" (was "DLI", "RH %", "VPD kPa"); the climograph's key says "Humidity,
  %". The space form says that light × hours gives the space's DLI, which a plant's page sets beside its habitat's.
  The light card keeps "DLI" with its tip, as the hand-off's first form had it.
- **84.18, the tracker's words:** "Stock check" for audit (a space's button, its heading while ticking, "Finish stock
  check", "Stock check recorded", "never checked", "not seen at the stock check of", the Log's "Seen at a stock check"
  and "Not seen at a stock check", Today, /about/how). The Log is "the Log" in every hint (was "the timeline"), and its
  empty state says "each button above" (was "each verb above"); Backup counts "log entries". How Today decides is a
  list of seven rules, each starting with its case, not one paragraph of about 257 words, and says "watering days you
  set" for "rhythm". A greenhouse or cold frame not indoors reads "under glass, follows the weather", never
  "outdoors". The flowering page's filter says "Plants no longer held too" (was "Dead and archived plants too"). The
  Today row's figure already said what it counts since round 175 ("watered 9 days ago · you set 7 days for this
  space"), so it stays.
- **84.20, the list:** the species page's button is "Add to wanted", then "On your wanted list ✓" (was "Follow" and
  "Following ✓", whose meaning was only in a title a phone never shows), with "See the list ›" beside it; My plants'
  Wanted says "Species you want and do not grow yet", and its way to add the plant is "I have it now" (was "Got it",
  which read as dismiss). A grower's front page heads those species "Wanted" (was "Following"). "Wanted" is the one noun.

## Not in this round

84.1 (Follow's place), 84.8 (the record of sources' long sentences), 84.13 (a plain hemisphere choice) and 84.19 (the
growing-season clause) are left for later rounds. /changes entries of earlier rounds keep their words: they say what
was true then. Code comments and identifiers (`audit`, `sheets`, `site`) are not renamed.

## Tests

- `tests/unit/r221a-words.test.ts` (4): the ways in say "New batch", and "Sow seed" only from a species page; the Log's
  stock check line; a space's light in mol/m²/day; Outdoors' "your location". Through the functions that make the
  words, not the source text (r85q).
- `tests/e2e/r221b-words.spec.ts` (3): Batches' + and empty state and the form's heading; "Add to wanted", "See the
  list ›" and "I have it now"; a space's Stock check, a greenhouse under glass, and How Today decides as seven rules.
- Moved, each where it read the old words: `r119b-first-ten`, `r60-grow`, `r73p-first-visit`, `r81u-phone`,
  `smoke-1` (Backup's preview, the stock check), `smoke-2` (the Cultivation link, "No location set", "Your location"),
  `smoke-3` (the same link, "Set your location"), `r62a-interface` (the species pages), `r106b-species`,
  `r126b-lens-outdoors`, `r67v-example`, `r123b-space-page`, `r211b-photo-round-seed`, `r127b-lens-spaces`,
  `r85e-species` (the table's columns); unit: `formats-doc`, `r67p-reach`, `r62ba-words`, `r70p-about-seams`,
  `r126a-site-climate`, `r127a-lens-spaces`, `r85q-reverts` (the backup's settings); e2e also `r84u-frame` (the
  restore's sentence). `smoke-2`'s envelope test now waits for the add form before pressing its Add: the species page's
  "Add to wanted" also starts with "Add", and a press made while the page was still changing took it (a test's race,
  not a grower's). For the same reason the shared `addPlant` (helpers/smoke.ts) presses the Add inside a form: four
  smoke-3 tests that click "Add one to my plants" and then add pressed "Add to wanted" on the species page before the
  form came, and timed out. Also moved: `r179b-month-at-habitat` ("as my location") and `r87b-browse` (the front page's
  "Wanted").

## Runs

- Merge6's whole gate (rounds 217 and 219 with track B's 206 and 208) ran on the PC while this round was written, so
  no browser test was run then (the coordinator's word); unit tests and svelte-check only.
- r221a: 4 of 4. On 93e0645, in a worktree made for it: 4 of 4 FAILED (the ways said "Sow seed"; "Seen at audit";
  "mol a day"; "Your site's coldest nights").
- svelte-check: 0 errors (two warnings, older, on the plant page's separators; the Today rule left unused by the list
  removed).
- The unit suite: 7,315 passed, 12 skipped, 1 failed, r62ba (it read Today's "No site set"; moved). Then the tests that
  read the changed words and /changes (r62ba, r221a, r87p, r102b, r85q, r84a, r70p, r62w, formats-doc): 292 of 292.
- After merge6's gate, all with no retry and one worker: the whole unit suite, 7,319 passed, 12 skipped. r221b and
  the moved e2e files in Chromium and phone: 6 failed of 227 (two old words in smoke-1 and smoke-3, and four smoke-3
  adds that pressed "Add to wanted", above); with those fixed and Today's and the front page's words, the five
  touched files 106 of 106 and the rest 140 of 140. On 93e0645, in the worktree: r221b 3 of 3 FAILED ("Start a
  propagation batch"; no "Add to wanted" button; the greenhouse "outdoors").
- WebKit 209 of 209 and phone-WebKit 28 of 28 (the run stopped for merge6's next gate after them); Firefox 209 of 209
  afterwards. In the stopped run one Firefox test, r106b 2, timed out while its page was being set up, before its
  first line; alone, three times each, it passed 3 of 3 on this round and 3 of 3 on 93e0645: not this round's.
- svelte-check again: 0 errors.

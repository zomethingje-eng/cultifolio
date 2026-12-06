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

## Fixed after merge6's gate f (6 December 2026)

Gate f (on e21c30e): 3,751 passed, 1 failed, r156b 1 in WebKit, on its retry too: the six cards on
/species/copiapoa-cinerea ended at 942 px of a 1280 × 900 window, against 900. It passed in WebKit in gate d on ddc6de1.

**What it can move (the owner's rule (a), 6 December).** Budgets: the species page's first screen at a desktop (r156b,
r103d), its layout (r80u, r87l, r76p, r79f), the lead photograph's drawn size and so the file a browser takes (smoke-3's
round forty-two test, r83w). Flows: reading a species page on a desktop; adding it to the wanted list there. Specs changed:
r156b (1b new), smoke-3 (the lead's `sizes`).

**The cause, measured** (aa981e9, 1280 × 900, WebKit and Chromium). The name card's column was 532 px. The verbs under the
brief, "Add one to my plants" (181 px) and then Sow seed, Add to wanted, Compare and Share card with their gaps, need 551:
with "Follow" (43 px against "Add to wanted"'s 93) they were one line, and since round 221 the verbs take a second (+46
px). With the species on the wanted list ("On your wanted list ✓", 139 px, and "See the list ›", 75) they need 680 and
take two lines in every engine. Apart from round 221, WebKit already set the name on two lines: "Copiapoa cinerea (Phil.)
Britton & Rose" is about 523 px, and WebKit broke inside the binomial, so its name card was 221 px tall against
Chromium's 165. With both, the six ended at 933 in WebKit (887 with "Follow" put back in the same page; 877 in Chromium
with the species on the list).

**What was done.** The photograph 460 px wide from 860 px and the gap beside it 40 (were 500 and 48), so the name card's
column is 580 at 1280. The verbs are one line again while the species is not on the list, the name is one line in WebKit
too, and the six end at 831 px in both engines, 877 with the species on the list (measured the same in WebKit and
Chromium). The photograph is 345 px tall (was 375); its `sizes` says 460px, so a 1× screen still takes the 500 px file
and a 2× screen the 1,024 px one. The verbs' words are the hand-off's and stay; the 900 limit stays.

**Tests.** r156b 1b (new): with the species on the wanted list, the name, the brief and the six end within 900 at 1280 ×
900. On aa981e9, WebKit, no retry, three runs: 1 FAILED 3 of 3 (933) and 1b FAILED 2 of 3 (933); 1b passed 3 of 3 in
Chromium. smoke-3's round forty-two test reads `sizes` with 460px.

**Runs** (on aa981e9 with the fix, one worker, no retry, track B running beside it). r156b with the specs that read the
species page's head (r156a, r154a, r155a, r161a, r87l, r80u, r103d, r76p, r79f, r186b, r83w), three times each in
Chromium, phone, WebKit, phone-WebKit and Firefox: 705 passed, 18 skipped, 9 failed, every one a page that did not finish
loading (`html[data-ready]` not set in 30 s, a `goto` still waiting at the test's end, the plant page's bar not there in 5
s), none a layout assertion: r79f 1 and 1b in Chromium and phone, r76p 4 in Chromium, r87l 10 in phone. Those three files
alone, three times each in Chromium and phone: 75 of 75. smoke-3's round forty-two test, three times in the five engines:
9 of 9. r156b 1 and 1b (desktop projects only): 18 of 18, in Chromium, WebKit and Firefox. svelte-check: 0 errors. The
whole unit suite: 7,340 passed, 12 skipped.

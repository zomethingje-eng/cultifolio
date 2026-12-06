# Round 225: a hemisphere without a location, the habitat's words, and A4 labels

The review hand-off's round 84, the rest of its small items (84.13, 84.19, 84.28, 84.29), built on track A on 6 December
2026 on 97519e2 (merge6 with round 221). Round 221 was its words; round 219 its keys and screen readers. Track A was moved
forward to merge6 first (a fast-forward: 7759b30 is in it), so the round is written on round 208's code, where a page
takes the collection through `$lib/db/open`.

## What it can move (the owner's rule (a), 6 December; listed after the code, since the rule came after it was written)

- Budgets: the species page's bundle (HemiChoice and the site store's choice; check-bundle, r208b); the species page's
  first screen (r156b: the year note is under the six, the Ground words inside a closed card, so neither should move it);
  layout shift on the species page (the note's words change once the store loads).
- Flows: reading a species' year with no location (the choice, its cookie, a reload); Settings' location and the new
  hemisphere fieldset; a plant page's months; a growers' report's hemisphere; printing labels on A4.
- Specs changed: r225b (new), r87l, r156b, r186b, r161a, r106b, r126b, smoke-2, smoke-3; unit r225a (new), r70p, r186a.
  Specs it could move besides: r156b and r186b in full, check-bundle and r208b, r87t3-labels, r179b, r81a, r84a, r82u.

## What was found, and what was done

- **84.13, a plain hemisphere choice:** a grower in Cape Town or Sydney with no location was drawn northern months and
  told "Northern hemisphere unless you set your location"; the only way to change it was a location. Now, under a
  habitat's year chart, the sentence holds the choice: "Northern hemisphere unless you say: I grow in the north or in the
  south, or set your location" (`HemiChoice.svelte`), and once chosen "Southern hemisphere, as you said". Settings has
  the same choice under Your location ("Your hemisphere, with no location": not said, north, south). It is kept on this
  device (`cultifolio.hemisphere` in its storage, the sample's own in the example) and written to the same one-letter cookie a
  location writes, so the server draws the months in it from the first paint. A location set in Settings overrides it.
  It is read after a location and before a space's coordinates (`readerLat`, `readerFrom` in `site.svelte.ts`;
  `reader-lat.svelte.ts`): a grower's own word is taken over what a space implies. The plant page names it ("shifted to
  your hemisphere, as you said"; "your spaces' hemisphere" where a space decides, which it called "your location";
  "(no location or hemisphere set)" for none). A growers' report starts from it where no location is set. Before the
  site store has loaded, the species page says "Your hemisphere as this device keeps it", since the cookie may hold a
  location's letter or a choice's (it said "from your location").
- **84.16, left from round 221:** Settings' button is "Save location" (was "Save site").
- **84.19, the one clause about the plant:** a plant's growing-season suggestion by the temperature rule said "it grows
  in the habitat's cooler six months, December to May, here". It now says "the habitat's cooler six months are December
  to May here, read as its growing season", as the rain rule beside it is written (`ruleWords` in `season.ts`). The
  label "a winter-grower" stays.
- **84.28, small naming slips:** the front page's temperature row says "at the grid cell of a typical spot" (was "a
  typical record"), as the species page says; the Ground answer and the Ground line say the range and the soil are "not
  in the reference yet" (was "not read yet"), as does the growers' tile and /about/how. Two of the four slips were gone
  before this round: the cards' hidden heading "Habitat in short" (now "The habitat in six figures") and the "RHS" chip
  (round 178 took it off). The year note's quoted control already read "My months".
- **84.29, A4 labels and the site's language:** Avery L7163 (14 a sheet, 99.1 × 38.1 mm) and L7651 (65 a sheet, 38.1 ×
  21.2 mm, no code, as 5167 has none) beside L7160, so a grower on A4 has three sizes, as on Letter. Their margins are
  what the page leaves around the labels and the 2.5 mm between columns (4.65 and 15.15 mm; 4.75 and 10.7 mm). /about/how's
  "In brief" says "In English, with botanical names throughout; figures in metric units, or in US units if you choose them
  in Settings". The hand-off's wording, "metric units throughout", would not be true: Settings offers US units.

## Not in this round

84.8 (the record of sources' long sentences, the ten rewrites in the hand-off's notes, 3 and 7 for the owner first) and
84.27 (one rule for dates) are the next round's. Moving the month names and the units' words to one module (84.29's
"before any translation") is not done: nothing is translated. Whether L7163 and L7651 print true on the stock itself is not
checked: no printer here.

## Calls made for the owner

- The order of the hemisphere's sources: a location, then the choice, then a space's coordinates.
- L7163 and L7651 as the two A4 sheets (the hand-off's examples), L7651 without a code.
- "In English, with botanical names throughout" with the units as they are, not the hand-off's "metric units
  throughout".

## Rule 5: /about/how, before and after

- "Your hemisphere is your location's, else that of your first space with coordinates, else the northern" now has "else
  the hemisphere you chose (north or south, under the year chart or in Settings)" after the location.
- The cookies: "once a location is set, its hemisphere" is "once a location or a hemisphere is set, that hemisphere";
  "once a location is set, one letter for its hemisphere" is "once a location or a hemisphere is set, one letter for it".
- "the range across the cells and the soil are not read yet" is "not in the reference yet".
- New in "In brief": the language line above.

Track B, whose pages the about pages are, was told of each line before it was changed.

## Tests

- `tests/unit/r225a-hemisphere-words.test.ts` (3): the hemisphere's order and its source; the choice's cookie on the two
  paths, overridden by a location and taken back; the suggestion's clause.
- `tests/e2e/r225b-hemisphere-labels.spec.ts` (3): "in the south" under Copiapoa cinerea's chart, kept on a reload and
  shown in Settings, and taken back there; the Ground answer's words; the A4 sheets, three in the list, 14 and 65 a sheet,
  inside the page.
- Moved where they read the old words: `r70p-about-seams` (the cookies' sentence, and the choice writes the same cookie),
  `r186a-phone-species`, and e2e `r87l-look`, `r156b-first-screen`, `r186b-phone-species`, `r161a-growers-look`,
  `smoke-2` (the plant page's "(no location or hemisphere set)"), and "Save location" in `r106b-species`,
  `r126b-lens-outdoors`, `smoke-2` and `smoke-3`.

## Runs

All with no retry and one worker (the coordinator's word while track B ran beside it).

- The whole unit suite: 7,346 passed, 12 skipped. On the way, two rule tests found what the round had missed: r62w,
  the new storage key not named on /about/how and /about/formats (now `cultifolio.hemisphere`, named on both, kept apart
  from the `cultifolio.hemi` cookie's name); r74, a new bare `'places'` in code (the value is `'spaces'`).
- svelte-check: 0 errors.
- r225a 3 of 3, r225b 4 of 4 (Chromium and phone). On 97519e2, in the worktree: r225a 3 of 3 FAILED (`hemiLat is not a
  function`, `site.setHemi is not a function`, "it grows in"), r225b 3 of 3 FAILED (no "Northern hemisphere unless you
  say"; "Soil pH and texture: not read yet."; one A4 sheet in the list).
- Chromium and phone, r225b with the moved files and the about pages' (r84a, r82u): 180 of 181. The one, smoke-3:1335 (a
  letter near the end of the catalogue lands 40 px low), failed 3 of 3 alone on 97519e2 too: round 208's, fixed by track
  B's 66c1978 (merged as aa981e9, which this round now sits on).
- WebKit and phone-WebKit, the same files: 171 passed, 5 skipped, 1 failed: r156b 1 in WebKit (the six cards end at 933
  px at 1280 × 900, against 900). Round 221's, not this round's: "Add to wanted" took the species page's verbs to a
  second line; fixed on its own after merge6's gate f (bfd9a88, round 221's record), which this round now sits on.
- On bfd9a88, after merge6 went live (the owner's rule (c)): r225b and the specs above with r156b, r208b and r63fv,
  once each in Chromium, phone, WebKit, phone-WebKit and Firefox: 525 passed, 8 skipped, 1 failed: smoke-2's "an
  unreachable reference is 'not reached'" in Chromium, its plant page read before the page had started (the card not
  there in 5 s). It now waits with `ready(page)` after that `goto`, as rule (b) asks. Then, three times each in
  Chromium, WebKit and Firefox: 8 of 9, one Firefox run held on "Adding…" past the test's 5 s for the plant's address.
  In Firefox, six times on this round twice, 4 of 6 and then 6 of 6; on bfd9a88 without this round, in a worktree made for
  it, 6 of 6. This round does not touch the Add or the plant page's loading (the plant page names where its hemisphere
  came from, from a module it already imported), so the two runs held past 5 s are the PC's load, not the round's.
- Then, on the same tree: svelte-check 0 errors; the whole unit suite 7,346 passed, 12 skipped; check-bundle passed on
  the run's build (30 reader pages' first downloads hold none of the collection's code, the species page the heaviest at
  286 kB, within its ceiling).

# Round 294: the live check reads the front page's count as round 271 says it; the record of the deploy of 390b0262

17 December 2026. Scripts and a test; the app is not changed.

## What happened

The train of rounds 291, 272 and 271 (390b0262) passed GitHub's gate (strict pass, 18 jobs, no retry) and the full PC
gate (`--tier=app`: 153 and 4,249 tests, every engine, first time, 2.7 h), main was moved to it and
`node scripts/deploy-clean.mjs` deployed it at 09:35 UTC (4:35 am Eastern) as version
70e79c4c-db17-4018-8bb8-3d520aec9e67; Cloudflare confirmed cpu_ms 10000. Then the deploy's live check failed:

    live-check FAILED: /: the share card's count (69,000) or the page's (not found) could not be read

The page was right. Round 271's front page says the count in the line under the headline, "72,372 species, every figure
with its source.", and the live check still looked for round 263's sentence ("… species, a habitat climate for …").
Nothing before a deploy runs the live check against the new front page (the fixture corpus skips this reading, its count
being a handful), so the first run that could fail was the deploy's own.

## What changed

- `scripts/live-check-front.mjs` (new): `frontCount(html)` and `cardCount(html)`, the two readings taken out of the
  live check so a test holds them. Round 271's wording is read first, in the body alone and never after "More than":
  the card's alt in the head says the same words about its own rounded count ("More than 69,000 species, every figure
  with its source."), and a first draft of this reading took the card's 69,000 for the page's.
- `scripts/live-check.mjs` calls them.
- `tests/unit/r294a-front-count.test.ts`: round 271's line; the page's count and not the card's; the description's
  words are not the count's sentence; the older wordings; no count is null. On 390b0262 there was no such module.

## Checked

- `node scripts/live-check.mjs` from this tree against cultifolio.com as deployed: passed, 27 checks, with round 292's
  note ("GBIF's search still takes occurrenceStatus=PRESENT as DETECTED (Fagus sylvatica: 1,533,168 records either
  way)"). The live page: 72,372; the card: 69,000 (3,372 behind; the note comes at 5,000).
- The same two files were put in the project folder, uncommitted, before the day's run was started, so its `live-check`
  step reads the page as served; they are put back before main is moved to this round.

## For later

A round that changes the front page's count line runs `frontCount` on its own built page before it is pushed: the
sentence is now one place, and r294a says which wordings are read.

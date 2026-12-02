# Round 148: where your figure sits, how far a mountain's cold can be off, and the posting terms (the owner's decisions of 30 November 2026)

Built in the clone on 30 November and 1 December 2026, on the owner's decisions of the evening of 30 November.

## Done

- **Where your figure sits** (GROWERS 42 d, the owner: "yes build that"; `src/lib/climate/lens-range.ts`): under
  "Compare with", for each measure the lens compares, one fixed line saying where the reader's figure falls against the
  habitat's 10th to 90th percentile across its cells, month by month in the same season: "Your nights. November to
  February: below it, colder than nine in ten of the cells it is recorded in; March to October: inside the range it is
  recorded in." Outdoors: nights, days and rain; Greenhouse: the temperature it is held at; Windowsill: its light and its
  coldest night; Under lights: its light. A figure on an edge is inside; a month with no figure is left out. Under the
  lines: "The range is where its records are, not the limit of where it can grow." No line says "too", "will",
  "needs", "safe" or "risk". /about/how's "It gives no verdict" now reads "It says where your figure sits in the
  recorded range, and gives no verdict on the plant", with the rule in full (`#lens-range`).
- **How far a mountain's cold can be off** (the owner's decision on docs/PLAN-146.md: no switch to CHELSA-daily, say the
  margin): /about/how (`#stations`) gives round 147's station check (ten GHCN-daily mountain stations: NASA POWER as the
  site corrects it missed the cold floor by 4.5 °C on average and the zone by 1.7 half zones; CHELSA by 3.7 °C and 1.4;
  6 to 8 °C too cold on the Alpine summits). A page whose height correction is over 800 m says so under "How cold it
  gets": "The typical cell lies 1,240 m above NASA POWER's cell, so these figures are corrected 8.1 °C colder. At
  mountain stations, corrections this large missed by several degrees, most often too cold on summits." In the reader's
  units.
- **The posting terms** (the owner's three changes): a first report is read before it appears, "and every photograph
  until the editor trusts the grower's"; "Withdrawing takes it off this site; copies others made under the licence keep
  it" (on /about/how too); "The site may change or close, and gives no warranty for what a report says."
- **The desk's subtitle** names the problems readers reported. **The top bar's trail** gives way before the wordmark
  (at 1,280 px on /desk the wordmark read "Cultifo").
- Rule 7 accepted by the owner and added to CLAUDE.md (round 143's record says so). /changes.

## Calls made, said so they can be reversed

- **800 m** is where a correction is said: about 5 °C, past which the stations' misses were largest (the Alpine
  summits' corrections were 1,200 to 1,800 m). Pages under it say nothing more than before.
- **The lens's lines lead with their months**, so a line across the year's end ("November to February") reads as one.

## Tests

- r148a (unit, 5): an edge inside; below and above; the months named, a run across the year end one; every month; a
  month with no figure left out; none gives no line; no line and not the note says too, will, needs, safe or risk.
  FAILED on 3ca5a0f.

## Found at the gate, and fixed

- **The trail at 1,280 px:** making the trail give way first (flex-shrink 1000) cut a species' name from it (r85u's W14 in
  three engines). The wordmark is now kept whole from 961 px (`flex-shrink: 0`), and the trail shrinks as before.
- **r87s3 3 named a sample plant past its rhythm** (2025-0003), which from 1 December is in its bench's dry months and so
  rightly not due; no sample plant was due that day. The test now adds a plant of its own, in no space and last watered
  40 days ago, to the example's collection, and reads its "not watered for 40 d" as words. The lasting fix of the
  sample's dates (round 131) is still open.

## Gate and deploy

- Rounds 148 to 153 gated together, 1 December 2026, after the day's run (corpus 47604193ea1125a4; its hybrid table made
  again, 645, /about/how says so). The app gate (`--tier=app`, Chromium at two workers, WebKit and Firefox at one): 6,735
  unit tests, 3,207 browser tests, every test first time in every engine, on the second run. The first stopped on the
  two faults above (the trail at 1,280 px; the sample plant in its dry months).
- Deployed with `node scripts/deploy.mjs` (svelte-check and the unit tests ran again in it: the records were written
  after the gate). Deployed 1 December 2026 about 09:20 UTC as version b6a9e07f, live check 24 of 24; on the live site
  the IndexNow key file answered with the key, the home page held its one WebSite block, posting stayed open.

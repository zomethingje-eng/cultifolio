# Round 150: the rain-days test (docs/PLAN-SPECIES-24.md), run and failed; nothing drawn

Run on 1 December 2026 in the clone, during the daily run. A test before anything is shown: no page changed, so
/changes has no line for it.

## Done

- `scripts/dev/r150-rain-days.py` (steps `cru`, `pages`, `power`, `compare`, each logged with its day in UTC): CRU TS
  4.09's wet-day decade files for 1981 to 2024 (five files, about 280 MB, not the 2 to 3 GB the plan expected of the
  whole series); 200 pages with a habitat climate, 40 in each of five bands of the year's rain (the index holds no
  Köppen class, and 40 polar pages would have needed some 2,300 pages read; each page's class is in the record); NASA
  POWER's daily corrected rain at each typical cell; the comparison.
- **The result** (docs/PLAN-SPECIES-24.md, "The test, run 1 December 2026"): within two days a month in 8.0% of
  page-months counting POWER's days of 0.1 mm (CRU's own definition of a wet day), 59.0% at 1 mm, against a bar of 80%.
  POWER counts four to nine more wet days a month than CRU like for like; at 1 mm it agrees in dry habitats (93.8% under
  250 mm a year) and drifts high in wet ones (29.1% over 2,500 mm). **Rain days are not drawn**, as the plan set before
  the test.

## Calls made, said so they can be reversed

- **Compared like for like at 0.1 mm** as well as at the plan's 1 mm: CRU's `wet` counts days of 0.1 mm or more, which
  the plan's text did not say. Neither count passes.
- **Bands of the year's rain** in place of the climate classes, for the reason above.

## Tests

None: the test changes no code a page runs.

## Gate and deploy

With round 148's: see docs/REVIEW-ROUND-148.md, "Gate and deploy".

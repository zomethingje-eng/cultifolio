# Round 146: the CHELSA-daily trial (GROWERS round 43)

The growers' hand-off, its round 43, run on 30 November 2026. A trial and its report for the owner: no page changed,
so /changes has no line for it.

## Done

- `scripts/dev/r146-chelsa-daily.py`: the trial in four steps (`count`, `cells`, `read`, `compare`), each logged with its
  day in UTC; resumable by year; the figures by the build's own rules (src/lib/core/extremes.ts, the yearly lows' 347
  days, the zone of the mean as `usdaOfShown` gives it).
- The run: the archive listed (30,951 days a variable, 1941-01-01 to 2025-09-30, 9.69 TB, 3 days missing); five
  *Meconopsis* species and five cells each from the live site's dossiers; 32,142 partial reads of 1981 to 2024 (none
  missing, none failed, 1.13 s a file); the comparison. Its files are in `bulk/r146/`, not in git.
- **The report, docs/PLAN-146.md:** the sizes and times, the two sets of figures side by side, what a pass would cost
  and what a switch would retire and add, the three choices, and the recommendation: set both sources against mountain
  stations (GHCN-daily) before choosing, since the trial shows the two disagree by a zone or more but not which is
  nearer the truth.

## For the owner

Read docs/PLAN-146.md and choose: switch, a cross-check, leave it, or (recommended) the station check first.

## Tests

None: the trial changes no code a page runs. Its rules are those the build's own tests hold.

## Gate and deploy

With round 141's: see docs/REVIEW-ROUND-141.md, "Gate and deploy".

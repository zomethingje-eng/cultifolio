# Round 252: the owner's three small things of 11 December 2026

The owner's note of 11 December 2026: remove the soil line, since soil is not planned; say whether Welwitschia
mirabilis's photograph groups (42 and 31 against 93) and its flowering source, dated after the page's build, are faults;
and say what a check on figures that move between daily runs would take. That check is round 253.

## 1. The soil, said nowhere

"Soil pH and texture: not in the reference yet" stood in three places on a species page: the Ground panel of the six
answers (HabitatLine.svelte, since round 186), the facts of "Where it grows wild" ("the soil's pH and texture: not in the
reference yet") and the growers' medium tile ("Habitat: soil pH and texture not in the reference yet", round 161). Soil
is not planned, so none of them says it now. The Ground panel still says "Range across the cells: not in the reference
yet." where a page lacks the range. The facts point to the range or say it is not there yet. /about/how says the same.
/about's line "Not measured: the soil and how it drains, …" stays: it states what the climate figures cannot see, which
is still true.

## 2. Welwitschia mirabilis: the photograph groups (a fault, fixed) and the flowering day (not a fault in the figure)

**The groups.** The page holds 93 photographs: 42 that iNaturalist does not mark cultivated, 31 it marks cultivated, and
20 from GBIF, which carries no such mark. The section's sentence counted iNaturalist's two marks alone, and its pills
offered All, the 42 and the 31, so the 20 were in no count and no pill. The gallery's own row for them ("Not marked by
their source", round 117) is drawn only when the first two rows leave it a place, and on this page they took all eight.
Now the sentence ends "; 20 from sources that mark neither." (`marksLine`, src/lib/ui/ref/photos.ts). A pill
"Not marked by their source · 20" shows them. The pills show when two kinds have any, so a page of iNaturalist's
unmarked photographs and GBIF's has its switch too. The three counts add up to All (`markCounts`).

**The flowering day.** The page was built on 30 November. A later corpus step wrote its flowering count from GBIF's
download of 8 December, read on 9 December, and the page's change stamp says 9 December. The figure carries its own
source and day, as rule 1 asks, so it is not a fault. What was weak is the date shown with it: "Where this page came
from" and the citation said "built 2026-11-30" alone, beside a fingerprint that is 9 December's. Both now add the day
the page last changed where it is after the build: "built 2026-11-30, changed 2026-12-09" (`changedSince`,
src/lib/core/dates.ts; two of the builder's UTC days compared as written, listed in r84u's allowed UTC days).

## Tests

- tests/unit/r252a-soil-marks-changed.test.ts: the soil said in no species-page source and /about/how's words; the
  counts and sentence on Welwitschia's 42, 31 and 20; the pill in the page and the gallery's unmarked row under it;
  `changedSince` and Provenance's "built …, changed …"; the citation's words. On 2fb0cffd: 5 FAILED (the three places
  said the soil; no markCounts, marksLine or changedSince; Provenance said the build day alone).
- Updated to the new rule: r186a 3 (the Ground panel drawn, no soil anywhere), r156b 2, r186b, r225b 2 (no soil in the
  panel or the facts), r161a 2 (two tiles carry the habitat's line), r84u (the new UTC day comparison listed).
- No fixture page has unmarked photographs or a change after its build, so the browser specs check the soil only; the
  photographs and the changed day are proved on the server's render.

## Gate

Gate a (11 December 2026, 14:47 to 16:49 UTC) ran to its end: 3,756 passed, 47 skipped, three passed only on their
retry: r67v V1 and r82u 14 in desktop WebKit, r87t2 in Firefox; none reads a page round 252 changed. Under the rule
of 9 December each ran 20 times in its engine under the gate's load: r67v V1 and r82u 14 40 of 40 together in WebKit,
r87t2 20 of 20 in Firefox. r82u 14 is a second sighting (round 249) with its cause not yet known; logged in
docs/GATE-FAILURES.md, and round 253 makes the poll name the photograph it waits on.

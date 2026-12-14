# SIZE-2 round 106: how many GBIF records state a length on their label (13 December 2026)

A count, not a feature: nothing is shown on any page. It answers SIZE-2's round 106: how many open-licence records in
GBIF's download say a plant's size in their own notes, for Orchidaceae, Araceae, Bromeliaceae and the whole index, with
preserved specimens counted apart from observations.

## What was read

- The download: bulk\occurrence.zip (a Darwin Core Archive: 146,433,123 records, 47,097 taxa), occurrence.txt streamed
  from the zip, nothing unpacked. Its notes: occurrenceRemarks, fieldNotes, dynamicProperties and habitat.
- Open licences only: CC0 1.0 and CC BY 4.0 (88,165,270 records of 146,433,116 on an index page).
- Wild and in range: each record passes the same test the pages' climate uses (`readRecords`: no cultivated or captive
  record, the institution list, the native range).
- A length: a number or a range, then a metric unit, in English, Spanish or Portuguese ("30 cm", "1,5 m", "30 a 50
  centímetros", "5 x 2 cm"). Three things are left out:
  - elevations ("alt. 1200 m", "1500 m s.n.m.", "a 1500 m de altitud"; "de alto", tall, is kept);
  - a vegetation plot's header (the European Vegetation Archive's "Relevé no.[…]");
  - a cover-abundance code (`coverScaleCode: '2m'`).
- The script and its test: scripts/dev/size106-label-count.ts, tests/unit/size106a-label-pattern.test.ts.
- The output (not in git): bulk/size/labels106/counts.tsv, species.tsv (every species with its count), sample.tsv
  (20 notes a family, drawn by a seeded reservoir), run.log.

The first full pass had no plot or cover rule. Its sample showed 14 of Araceae's 20 notes were `coverScaleCode: '2m'`,
a Braun-Blanquet cover class. The rules were added and the count run again, 26 minutes. The first pass is kept as
run-first-pass.log, counts-first-pass.tsv and sample-first-pass.tsv. The rules took Araceae's observations from 16,220
records to 350, and the whole index's from 238,432 to 203,563.

## The counts

Records: wild, in range, open licence, stating a length.

| Group | Species in the index | With rows | With 1 or more | With 5 or more | Records |
|---|---:|---:|---:|---:|---:|
| Orchidaceae | 4,816 | 2,530 | 986 | 412 | 15,467 |
| Araceae | 1,006 | 577 | 324 | 182 | 5,377 |
| Bromeliaceae | 1,027 | 660 | 385 | 216 | 6,615 |
| The whole index | 69,372 | 45,979 | 25,658 | 16,135 | 1,213,470 |

By basis of record. "Observations" are human, machine and plain observations; "other bases" are the rest: material
samples, occurrences with no basis given, living specimens. A species is counted once in each basis it has rows of.

| Group | Basis | With rows | With 1 or more | With 5 or more | Records |
|---|---|---:|---:|---:|---:|
| Orchidaceae | preserved specimens | 2,456 | 929 | 388 | 8,673 |
| | observations | 2,230 | 203 | 61 | 6,780 |
| | other bases | 1,330 | 9 | 0 | 14 |
| Araceae | preserved specimens | 562 | 312 | 177 | 5,015 |
| | observations | 536 | 64 | 13 | 350 |
| | other bases | 379 | 6 | 1 | 12 |
| Bromeliaceae | preserved specimens | 646 | 372 | 212 | 6,452 |
| | observations | 591 | 70 | 4 | 132 |
| | other bases | 331 | 3 | 2 | 31 |
| The whole index | preserved specimens | 44,775 | 23,897 | 14,893 | 998,255 |
| | observations | 42,402 | 10,196 | 3,879 | 203,563 |
| | other bases | 31,682 | 1,726 | 357 | 11,652 |

By field, across the whole index (a record may state a length in more than one):
- occurrenceRemarks: 979,143
- fieldNotes: 162,526
- dynamicProperties: 186,087
- habitat: 152,845

## What a length on a label measures: the 60 notes read by hand

The pattern finds a length; it cannot tell what was measured. Each of the 60 sampled notes was read by hand:

| What it measures | Orchidaceae | Araceae | Bromeliaceae | All |
|---|---:|---:|---:|---:|
| The plant's own height or size ("Herb to 30 cm high", "Tamaño: 40 cm") | 10 | 8 | 7 | 25 |
| A part of the plant (an inflorescence, a petiole, a stem's width) | 0 | 5 | 4 | 9 |
| Something else (the height on the host tree, a forest's height, a patch's extent, a distance, a coordinate, a water depth) | 9 | 6 | 8 | 23 |
| Not clear from the note | 1 | 1 | 1 | 3 |

So the counts above are an upper bound. About 4 in 10 of the lengths found are the plant's own size and about 1 in 7
a part of it; the rest measure something else. The commonest of those:
- the epiphyte's height above the ground ("a 3 m do solo", "Acima de 4m");
- the Swedish Artportalen's coordinate accuracy ("Obskoord: …/300 m");
- a population's extent ("inom 5x3 m").

These have shapes a rule could take out, as the plot and cover rules did.

## Reading it for SIZE-2

- Preserved specimens carry most of it: 998,255 of the 1,213,470 records, and 23,897 of the 25,658 species. A
  collector's label says "Herb to 30 cm". An observation seldom does: 10,196 species have one, mostly from a few
  datasets with a height attribute.
- At five records or more there are 16,135 species, before the hand reading's discount. At about 4 in 10, a species
  with five matching records would hold about two of its own height. A figure from labels would need a stricter
  pattern, words that say what was measured ("de altura", "tall", "high", "Tamaño"), before it is a size.
- For the three families SIZE-2 names: 412 orchids, 182 aroids and 216 bromeliads have five or more matching records.
  Before the discount that is 9%, 18% and 21% of the index's species in each.

Nothing here is shown on a page. Whether labels become a source, and with what pattern, is the next size round's
decision.

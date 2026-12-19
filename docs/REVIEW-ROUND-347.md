# Round 347: the habitat words' count of D48 (read only; nothing on a page changes)

D48 (round 300's decisions, 17 December 2026) asked for a count across all pages before the wild rule changes: how many
wild records carry a "leave out" hit of the habitat word list (a note that says the plant was cultivated), and how many
pages would lose a tenth or more of their records. Word list 1.4 is the build's (D66), so the count is made now. The plan:
`ux-handoff\reports\2026-12-19-habitat-count-plan.md`; the coordinator accepted it on 19 December.

## Why a new pass

Round 300's notes files (`bulk\data1-counts\habitat\notes-*-1.1.tsv`) hold only CC0 and CC BY records, the quotable
ones: 57.9 million of the archive's records were left out of them for their licence. The wild rule moves the climate
figures, the map and the counts, which read every wild record whatever its licence. So the count reads the records again.

## What changed

- `scripts/lists/habitat-leave-out.ts`: `countRecord`, the rule. A record mapped to a page and wild as the build reads wild
  (`isWild`) counts on each of its pages, of any licence. Records with coordinates are counted apart, since the climate
  and the map read those. When the record carries a note, it is matched by the list (`matchRecord`), with all of the
  list's rules: field limits, negation, the plant's-name rule with Kew's genera from the index. A "leave out" hit takes
  it. The CC0 and CC BY subset is kept apart, so a run can be checked against round 300's files. A seeded reservoir of 200
  taken records is kept for the hand check. Also `countPass`, `pageShares`, `summary`, `mergeCounts`.
- `scripts/dev/habitat-leave-out-count.ts`: the pass over a DWCA's occurrence.txt or an SQL download's csv (round 300's
  reader, streamed in this process), and `--merge`.
  - It writes count-, pages-, terms- and samples-<tag> files and a .done line.
  - It refuses an --out under bulk\ or static\.
  - It fetches nothing.

## Tests

`tests/unit/r347a-habitat-leave-out.test.ts` (9):
- every licence counts, and "cultivated" takes a record under each;
- not wild and no page are counted apart;
- a record on two pages counts on both and once in the totals;
- the matcher decides, note by note, including negation and field limits ("garden" and "nursery" only in habitat);
- the shares by both readings;
- two passes add page by page;
- the sample is bounded and seeded;
- the limit stops the read.

## Checks

- The first gigabyte (19 December, 20:21 UTC), under the lease: 60 MB/s with the matcher, about 56 minutes for the whole
  archive.
  - Its CC0 and CC BY counts equal round 300's own file for the same gigabyte matched by 1.4: 67,567 records with a note,
    422 taken.
  - Of every licence: 687,329 wild records on a page, 105,307 with a note, 782 taken.
- The hand check of 20 taken notes: about 4 are plants that were themselves cultivated. The rest are wild plants in or near
  cultivation ("Weed in garden bed", "Garden escape growing in the street", "seeded in from some that were planted").
  The list's "leave out" group takes them on purpose (1.1), so the count is an upper bound on cultivated plants. That is
  for the owner, with the count per term.
- The whole pass: see the report, `ux-handoff\reports\2026-12-19-habitat-count\`.

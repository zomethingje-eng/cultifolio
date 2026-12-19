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

`tests/unit/r347a-habitat-leave-out.test.ts` (12):
- every licence counts, and "cultivated" takes a record under each;
- not wild and no page are counted apart;
- a record on two pages counts on both and once in the totals;
- the matcher decides, note by note, including negation and field limits ("garden" and "nursery" only in habitat);
- the shares by both readings;
- two passes add page by page;
- the sample is bounded and seeded;
- the limit stops the read;
- how a page reads each taken record (inside its range, outside, no point, an institution, a default point), per row and
  per page, the share on the records the page reads;
- the taken file: each taken record once, with what the range test needs, read back the same;
- the range test over that file alone, per row and per page, the page's own records read as the denominator.

`tests/unit/r300a-habitat-words.test.ts` 6f: list 1.5's 223 notes, each its own test; its rows are 1.4's but for the 38
moved to "ignore"; a kept word takes nothing from a left-out one ("Ex hort. Kew" is still left out).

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
- With the range test on every record, the first gigabyte read at 19 MB/s (about 175 minutes for the archive). So the
  pass writes its taken records to a file and the range test runs over that file alone (the coordinator's choice (c)).
  Both steps on the first gigabyte: 61 MB/s, and 1 s for the range test of its 782 taken records.
- The whole pass (19 December, 21:39 to 22:42 UTC, under the lease, read only): 158,763,415 records read,
  154,342,337 wild on a page, 389,284 taken by 1.4's "leave out" rows, on 28,695 pages. The range test of the taken
  records (22:54, 30 s, after a first try ran out of memory keeping whole dossiers) found 816 pages losing a tenth or more
  of the records they read, 529 of them reading ten or more.
- The hand check: 1,561 seeded notes, 50 for each of the 8 largest rows and 25 for the rest, each judged planted, wild or
  unclear.
- The map, like the climate, draws only records inside the native range. The "leave out" rows take a record from the
  habitat words' tally alone, which reads the same records.

## The outcome: list 1.5 (D150)

D150's rule, applied term by term:
- A row that says the plant itself was planted or tended is kept where its notes show fewer planted than wild.
- A row that says where it grew or how it got there is left out only where half or more of its notes are planted.
- "Garden" alone gives no clean split (1 of its 50 notes planted), so it is kept.
- The judgment call, accepted by the coordinator (19 December): the first test is applied at every size, not only to
  rows that remove many records inside the range. "Fewer planted than wild" is D150's "few cultivated plants", and a row
  whose own notes are mostly wild costs real places at any size. It moves four small rows to keep: "en culture",
  "gepflanzt", "estufa" and "Gewächshaus", each under 100 records inside the range.
- Errors the rule still makes, named in the report: "cultivated" also names the field a weed grew in (13 of its 50 notes
  wild); "planted" catches plants among planted trees (16 of 50); the kept "hort" lets some garden plants through (7 of
  25).

38 of 1.4's 59 "leave out" rows move to "ignore" under the term "(kept by D150)"; 21 stay. List 1.5 is 1.4 otherwise.
The term list, each row's group, hand-check split and records inside and outside the range, is in the report,
`ux-handoff\reports\2026-12-19-habitat-count-report.md`. No page shows the habitat line yet, so no page words change.

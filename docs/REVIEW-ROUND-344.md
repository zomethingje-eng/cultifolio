# Round 344: a page read from GBIF's download says it read at most 2,000 of its records there

19 December 2026. The reviewer's reply 52, entry 14(c), rule 2, asked through the coordinator, whose conditions of 19 December are below. Built on c73c5249, branch round-344.

The reviewer read *Aster alpinus*. Its page says "across its 1,735 places" and "none of its places lies on a mapped unit", and no line says these come from at most 2,000 of its GBIF records. A reader who knows the plant grows in Colorado takes "none of its places" to mean all of them. The page must name what was read: where it cites its GBIF download, it should add "at most 2,000 of its records, chosen the same way for every page", only where its records exceed 2,000, and with the download's count where the build knows it.

## What the build knew

Nothing of either. A build reads the download through `OccIndex` (src/lib/dossier/bulk.ts). It keeps at most 2,000 records of each GBIF key: every distinct cell of the climate grid first, then by a hash of the record's id (round 85's rule, the same for every page). A page was answered with the rows kept and no more (`count: rows.length`), and stores only its own tallies (in range, outside, the records it left out).

Read over the 73,372 pages on disk (19 December, read only): 45,965 cite the download. Their stored totals pile up just under 2,000: 909 pages at 2,000, 791 at 1,999, 501 at 1,998 and 344 at 1,997, tapering to about 1,990. But from 1,950 to 1,990, 15 to 30 pages sit at each value, and a page whose records number 1,995 in all reads every one. A threshold on the stored totals would therefore say "at most 2,000" of pages that read every record they have. The coordinator ruled it out.

## The count, and the double-count question

- **Per key.** `OccIndex.add` now counts, for each wanted key, every row it is given under that key (`recordKeys`, the same keys the sample is drawn under, a key filed under another included), before the cap. `heldOf(key)` gives the count.
- **Distinct records.** One part of a download (one DWCA's occurrence.txt, or one SQL file) holds a record once, so the rows are distinct GBIF ids. The download the corpus reads, https://doi.org/10.15468/dl.hbdw64 of 21 October 2026, is one DWCA part: 146,433,123 records under 47,097 keys (bulk/download.json). A download in several parts (round 79's form) can hold one record in two parts. For one, `heldOf` gives no count, the build writes no sample, and `--fill sample` refuses.
- **Several keys.** A page that reads other GBIF keys reads up to 2,000 of each, so it keeps one count per key, never a sum: two keys can hold the same record, so a sum would not count distinct records. The clause then names the key each count is of. This was the coordinator's condition: distinct records across the keys, or the clause names the key.
- **The bulk cache** keeps the counts with the sample (`OccDump.held`). An index read back from a cache written before this round has none, so it gives no count, and the build writes no sample from it.

## What a page keeps, and what it says

- **`occurrences.sample`** (src/lib/dossier/schema.ts, src/lib/dossier/sample.ts): `{ cap: 2000, keys: [{ key, n }] }`. It lists each key the page read from the download whose records there exceed the cap, the page's own key first. It is absent where no key exceeds the cap. The build writes it (build.ts for a page with a GBIF key, build-kew.ts for one read by Kew's synonymy alone), from the count the download's answer now carries (`OccPage.downloadHeld`, `downloadCap`; `gbif.occurrences` passes it on as `held`).
- **The words** (src/lib/ui/ref/sample-words.ts) go in the record's row for GBIF's occurrence records, "Where this page came from" (src/lib/ui/Provenance.svelte), right after the download's citation and its day:
  - one key: "GBIF occurrence download https://doi.org/10.15468/dl.hbdw64, of 2026-10-21: at most 2,000 of its N records there, chosen the same way for every page; …";
  - several keys: "at most 2,000 of the N records there under its own key and at most 2,000 of the M records there under GBIF's key K, each chosen the same way for every page".
  The stored detail is not changed: the clause is read from `sample` as the page is drawn, so the fill writes one key only.
- A page with no sample says nothing new.

## The pages on disk: `--fill sample`

`npx tsx scripts/build-dossiers.ts --fill sample --bulk bulk [--dry-run]`:
1. It reads every page on disk for the keys it read from the download: its own GBIF key, and its other keys marked `from: 'download'`.
2. It reads the download as a build does (the same wanted keys, the same keys filed under others, `scripts/extra-keys-infra.txt`), for its counts alone. No cache is read or written, nothing is asked of any server, and no index is written (`--index` after).
3. On each page that cites this download (by its DOI), it writes `occurrences.sample` only where it differs, as the last key of `occurrences`.
4. It counts every page by why it was or was not written: gained, changed, removed, already right, none over the cap, no download cited, another download.

A second run writes nothing. The coordinator runs it as a corpus plan: a backup, the fill, a review with expect lines (the pages that gain a sample, *Aster alpinus*'s N), the index, the upload, the live check. The plan file sits outside scripts/. It runs before 23 December 07:00 UTC, when the daily runs resume, or between two of them.

## Tests

tests/unit/r344a-sample.test.ts:
1. The index counts every row under a key, over the cap, a key filed under another included. It gives no count for two parts, and none from a cache written before the counts.
2. The bulk answer carries the count and the cap, and GBIF's source passes them on. `sampleOf` keeps only keys over the cap. A build of the fixture *Copiapoa cinerea*, answered as from the download with 5,412 records under its key, writes the sample; with 2,000, none.
3. The fill: gained, then the same on a second run; none over, no download, another download, changed, removed. Another key read from the download is counted by its key, and one read from the API is not.
4. The words for one key and for several, and none where there is no sample or no citation.
5. "Where this page came from", rendered: the clause after the citation; no clause without a sample.

## The dry run (19 December)

`--fill sample --bulk <the main checkout's bulk> --dry-run`, over the 73,372 pages on disk, read through a link to the main checkout's static\s. It ran under the PC lease and ended at 19:46 UTC by its log's time. It read the download's 146.4 million records, then its 85.5 million image rows, which the loader reads with them. Nothing was written, no cache was read or written, and nothing was asked of any server.

- **10,578** pages would be given a sample. None would change or lose one, none already had one.
- 35,387 read from the download with no key over 2,000.
- 27,407 cite no download: GBIF's API path, or no key.
- 0 cite another download than 10.15468/dl.hbdw64.
- *Aster alpinus* (k3099366): would gain one, 46,308 records under key 5387396.

10,578 is about twice what the stored totals suggested. Each page's tallies leave out, uncounted, the living specimens and the records marked cultivated (`readRecords`). So a page cut at 2,000 can store far fewer, which is why a threshold on the stored totals could not be used.

## For the reviewer (through the coordinator)

ux-handoff\reports\2026-12-19-r344-for-reviewer.md, with *Aster alpinus*'s record at 1,280 and 390 px in 2026-12-19-r344-pics. They were made from its page on disk with the dry run's count added, as a local fixture copy that was removed after. The reviewer rules on the words before the fill runs.

## The gate's first run (00119609, run 50536341371): the test servers' certificate

The gate failed in one job, files 1/1, before any test ran: the files shard's web server did not start, and OpenSSL refused a certificate with "illegal padding" (ERR_OSSL_ASN1_ILLEGAL_PADDING). The cause is not this round's code. The stand-in for the photograph hosts (scripts/dev/no-internet.mjs, round 319) makes a self-signed certificate at each start, and its serial is 8 random bytes with only the top bit cleared. When the first byte comes out 0x00 and the next is under 0x80, the INTEGER is not minimal DER, and OpenSSL refuses it, about one start in 256. Each gate starts the stand-in in every shard.

The fix, in its own commit: the serial's first byte is 0x40 to 0x7f, always positive and never zero. Checked by making 3,000 certificates by each rule and handing each to `tls.createSecureContext`: the old rule's were refused 12 times, the new rule's none. The row is in docs/GATE-FAILURES.md. Under the rule of 11 December, the fix rides this round's next gate, a new commit on the branch.

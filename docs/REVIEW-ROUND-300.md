# Round 300: habitat words on wild records (DATA-1 part 6, item 2), the code and the pass

Track B of DATA-1, by the coordinator's plan of 17 December 2026. Code and unit tests only: no page changes, no field is
written into a page, and nothing in this round reaches the site. The fill into pages is a later round, planned with
track C's so every page is filled once.

## What it is

- **One pass over the held archive, for every page.** `scripts/dev/r300-habitat-pass.ts` streams `occurrence.txt` out of
  `bulk/occurrence.zip` in this process (`scripts/lists/zip-member.ts`: zip64, deflate, no tar child, so a pass stopped
  early leaves nothing running) and writes two files under `bulk/data1-counts/habitat/`, never in git:
  - `notes-<tag>.tsv`: one row a record that is wild, CC0 or CC BY, mapped to a page and holding words in habitat,
    occurrenceRemarks or fieldNotes: record id, page, licence, basis, the three fields, collector, collector's number,
    date, institution, catalogue number, the coordinates (for the build's institution test, below) and the record's link;
  - `withheld-<tag>.tsv`: every record mapped to a page whose dataGeneralizations or informationWithheld is set, whatever
    its licence or notes (record id, page, which field, its words), for track C.

  The pilot, the later build and track C read these and never the 200 GB again. `pass-<tag>.json` keeps the counts, the
  read rate and the files' sizes.
- **The same rows from GBIF's SQL download.** The reader takes a column map (`columnMap`, names with case folded), so
  `--member csv` on the download for the 22,731 pages added since 21 October gives the same rows.
- **The pilot reads the notes file** (`scripts/dev/r300-habitat-pilot.ts`): the 12 genera's pages by the index's names,
  coverage by genus and by page, the sample of counted hits for the hand check, and the notes that matched nothing.

## Decisions

- **A record's pages, by the build's own rules.** `recordKeys` (now exported from `bulk.ts`, and what `OccIndex.add`
  calls) gives the keys a record is indexed under: species, taxon and accepted key, and the keys under another
  (`withKeysUnder` of `scripts/extra-keys-infra.txt`, as the build reads it). A page reads its own key (`ids.gbif`, every
  record) and the other keys its file records in `occurrences.keys`, which hold the hand list's keys (`hand: true`) and
  each key's exceptions; `readsUnderKey` (now exported from `build.ts`, the rule `extraOccurrences` uses) decides whether
  a record under such a key is read. The page files are the build's own record of what it read, so no mapping is made
  anew. A record under a key two pages read is a row on each, as the build gives it to both.
- **Wild as the build reads wild:** no LIVING_SPECIMEN, and nothing `CULTIVATED_RE` matches in establishmentMeans and
  degreeOfEstablishment. The build's third test, a record within 1 km of a botanic garden or herbarium, needs the
  places' index; the notes file keeps the coordinates so the build can apply it, and the pilot does not.
- **Licence by record:** CC0 and CC BY only, GBIF's names or a licence URL (`licenceTag` gives cc0 or by); not BY-SA, not
  a public-domain mark, never NC, never a record with none.
- **Locality is never read.** It is not among the columns the reader cuts out.
- **One collection:** the collector's names folded (accents, case, punctuation) with their words sorted, the number's
  letters and digits, the date's day. A record missing any of the three is its own collection: two such records are
  never guessed to be one. A collection has a note when any of its records has one and mentions a term when any of its
  notes does; its first record by id is the one quoted.
- **The matcher:** whole word, stem (the word's start) or phrase (whole words in order); look-alikes listed with a term
  never count at its place; accents and case folded unless the entry says not. **A negation ends at a clause break**
  (comma, stop, semicolon, colon, bracket): "no sand here, on limestone" counts limestone. The hand-off says "within a
  few words"; the clause rule is mine, so the reviewer can see it.
- **The line:** part 6.2's words, the two terms most mentioned (ties by the list's order). Two choices the rule does not
  make, for the reviewer: a term one collection mentions reads "1 mentions limestone"; a page of 10 or more notes that
  mentions no term has no line (never "none": it is the list's silence, not the source's).
- **The three settings the reviewer has not ruled** are parameters, printed at the head of every output: the sample
  (`--sample even`, round by round across the cells of genus and term with seed 300, or `random`), a note in two
  languages (`--two-languages term`: one hit a shown term; `language`: one a language; the page's figure is collections
  either way), and the window (`--window 4`).
- **The stand-in list** (`scripts/lists/habitat-words-standin.json`): 27 English entries in the four groups, marked
  "stand-in, not the reviewer's" in the file and at the head of every output made from it. The reviewer's version 1
  replaces the file whole.

## Tests

r300a (26 unit tests, made-up rows and a zip made by the test; no archive or page read): the column map for a DWCA and an
SQL header; locality never read; licence and wild; a record's pages by own key, other key, exceptions and keys under
another; the two files; one collection; the matcher's kinds, look-alikes, negation in and beyond the window and past a
comma, folding as the entry says; the three states and the line; the pass on a DWCA zip and an SQL zip giving the same
rows, and its byte limit; the sample even, fixed by its seed; the stand-in mark and settings at the head of every output.
All FAILED on 27396b7d (none of the modules exists). The tests of OccIndex and the extra keys (13 files, 150 tests) pass
unchanged.

## Not done here

The first gigabyte's measure and the full pass wait for the coordinator's word and the PC lease; their counts, sizes
and the pilot's files are reported when run. The pilot's 300 hits for the hand check go to the hand-off folder.

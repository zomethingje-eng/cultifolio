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
    its licence or notes (record id, page, which field, its words), for track C, which joins on the record id.

  Both files are written from both sources: the archive (`--tag dwca`) and GBIF's SQL download for the 22,731 pages
  added since 21 October (`--member csv --tag sql`); the reader takes a column map, so the rows are the same. The pilot,
  the later build and track C read these and never the 200 GB again. The pass prints its source (the archive's day and
  key from the download.json beside it, or the SQL download's key from its zip's name) and, once both files are closed,
  writes `pass-<tag>.done`: rows read, records kept, and each file's SHA-256 and size, so a reader can check it holds a
  whole file. `pass-<tag>.json` keeps the counts, the read rate and the files' sizes.
- **The word list is the reviewer's, version 1,** in the repo as data under its version: `scripts/lists/habitat-words/`
  holds the list (`habitat-words-v1.csv`, 1,247 rows), its settings (`habitat-words-v1.json`) and its 144 test notes
  (`habitat-words-v1-tests.csv`), each the reviewer's file as written (git keeps the two CSVs with LF line endings; the parser reads either), and `log.json`, the versions' log the data page
  will print. A change is a new version: new files and a line in the log.
- **The pilot reads the notes file** (`scripts/dev/r300-habitat-pilot.ts`): the 12 genera's pages by the index's names,
  and six files for the reviewer: coverage by genus, each page's line and quotations, the 300 hits for the hand check,
  100 skips, 100 notes that matched nothing, and every row's counted hits.

## The matcher (src/lib/dossier/habitat-words.ts)

Built to the list's note, not to its reference script, in the note's order: fields read on their own (never locality);
tokens are runs of letters; clauses end at `. ; : ! ? , ( ) [ ] /`, a line break and a spaced dash; folding is lower
case, the settings' extra letters, then accents off, and an `exact` row is matched on the lower-cased word as written;
the skips in order (a consuming phrase; `require_capital`, `skip_if_capital`, `not_after`, `not_before`; a question
mark; negation four tokens before, the "after" words, "non" adjacent only, Portuguese "no" in a field that looks
Portuguese; for a one-word hit an organism's name, a man-made thing and the four geographic-name tests); a record once a
term, two terms in one note one hit each, a generic term giving way to another of its group in the record.

**It passes all 144 test notes,** each its own unit test, on its first run. One reading where the note and the reference
script differ: the script tests `not_after` and `not_before` against the token before or after whatever the clause; the
note says no rule looks across a clause's end, so the matcher keeps them inside the clause. No test note tells them
apart. The question goes to the reviewer at the head of the pilot's coverage.md, with a made-up note that tells the two
readings apart ("Vlakte, brak; water staan na reën": row W0716, `not_before` water, across a semicolon). The skip
reasons say "geographic name (a)" to "(d)" for the settings' four place-name tests (the house rule keeps "place" for
where a plant grows wild); the reviewer's files name each reason's rule in the list beside it (`place_names, rule (a)`).

## Decisions

- **A record's pages, by the build's own rules.** `recordKeys` (now exported from `bulk.ts`, and what `OccIndex.add`
  calls) gives the keys a record is indexed under: species, taxon and accepted key, and the keys under another
  (`withKeysUnder` of `scripts/extra-keys-infra.txt`, as the build reads it). A page reads its own key (`ids.gbif`, every
  record) and the other keys its file records in `occurrences.keys`, which hold the hand list's keys (`hand: true`) and
  each key's exceptions; `readsUnderKey` (now exported from `build.ts`, the rule `extraOccurrences` uses) decides whether
  a record under such a key is read. A record under a key two pages read is a row on each, as the build gives it to both.
- **Wild as the build reads wild:** no LIVING_SPECIMEN, and nothing `CULTIVATED_RE` matches in establishmentMeans and
  degreeOfEstablishment. The build's third test, a record within 1 km of a botanic garden or herbarium, needs the
  places' index; the notes file keeps the coordinates so the build can apply it, and the pilot does not.
- **Licence by record:** CC0 and CC BY only, GBIF's names or a licence URL; not BY-SA, not a public-domain mark, never NC.
- **One collection:** the collector's names folded with their words sorted, the number's letters and digits, the date's
  day. A record missing any of the three is its own collection. A collection is read as one record: all its records'
  fields, each on its own, a term once, from its first record by id, and the generic rule across them.
- **The page's words, by reply 11, part 6:** "Of {n} wild records with a habitat note, {k} mention {term}, {j} {term}
  and {i} {term}." Three terms at most, the commonest first (ties by the list's order), a term named only from three
  records; a page of 10 or more notes with no term from three records has no line. Under 10, quotations only; under 3,
  nothing, and the foot's reason: "habitat notes (2 on its open wild records; 3 are needed)", "none" for 0. Up to two
  quotations, each the field whole, linked to its record. The credit: "Counted by a fixed word list, version 1. A note
  can mention more than one. Notes are in the collectors' words." The index fact: "limestone in 31 of 39 notes".
- **The reviewer's rulings:** two languages on one record once a term; "limestone and sand" one hit each; the 300 are 20
  from each genus by a seeded draw (seed 300), then 60 from hits on rows whose language holds no "en", the shortfall at
  random from all hits; each line the record's address, the field, the note whole, the term, the row's id. The 100 skips
  are drawn round by round across the reasons, so a rare reason is seen. The bar: 285 of 300 right, and no term wrong on
  more than three of its sampled hits.

## Tests

r300a (175 unit tests, made-up rows and a zip made by the test; no archive or page read): the column map for a DWCA and
an SQL header; locality never read; licence and wild; a record's pages by own key, other key, exceptions and keys under
another; the two files; one collection; the 144 test notes, one test each; a record once a term across fields and
languages; the generic rule across fields; skips logged with their reasons; the page's three states, the line with one
to three terms and the floor of three, the credit, the fact and the foot; the pass on a DWCA zip and an SQL zip giving
the same rows, and its byte limit; the 300's draw, the skips' draw, the pilot over a collection; the list's files agree
with their version and the log; the pass's source and .done line; the clause question's note; the ten pages for the owner. All FAILED on 27396b7d (none of the modules exists). The tests of OccIndex and the extra
keys (13 files, 150 tests) pass unchanged.

## Not done here

The first gigabyte's measure, the full pass of both sources and the pilot wait for the coordinator's word and the PC
lease; their counts, sizes and files are reported when run. The pilot's files go to the hand-off folder.

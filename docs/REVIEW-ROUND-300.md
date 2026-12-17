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

## Version 1.1 (the reviewer's reply 14, 17 December)

The pilot's hand check: 285 of 300 right, the bar with nothing to spare, and "bog" wrong on four, so version 1 does not
go to a build. The reviewer's version 1.1 is in `scripts/lists/habitat-words/` beside version 1, each file his as
written, with its line in `log.json`. The matcher now follows 1.1 (match.py, his reference, read and not run):

- an accent may be missing from a note, never added (Danish "bøg" is not "bog", Swedish "gräva" not "grava");
- a plant's name is not a habitat word (`binomial`): a lower-case, unaccented hit of an es, pt or la row right after a
  genus, an initial and a full stop, or a rank word; the genera are Kew's, as the corpus's index names them (each page's
  first word), and the tests' own ten in the unit tests;
- the group "leave out" (cultivated, 59 rows): a record that hits it counts for nothing and is never quoted; negation
  applies; a row's `field` limits it to that field ("garden" in the habitat field only);
- forms (two labels or more) turn place-name rules (c) and (d) off; a colon begins a sentence; rule (b) needs a
  capitalised hit; a road cut or road bank is ground; the organism rule applies to its 17 nouns only;
- `not_after` and `not_before` inside the clause, as this round already read them.

It passes all 193 test notes, each its own unit test, and version 1's 144 still pass by the same code on version 1's
files. The page's words follow reply 14, part 4: a term is named only from three records and a tenth of the notes;
where none is, the quotations stand alone over "{n} notes read; no term of the word list is in a tenth of them." and
the index fact is "{n} habitat notes"; quotations from the habitat field first, 20 to 240 characters, no link, markup or
form line, never from a record left out, each holding a named term where the line names terms, two different
collectors, the shortest first.

The pilot now reads a page's records as the build reads them (`readRecords` in build.ts, its order and its functions):
no point, not read; within 1 km of a botanic garden, herbarium or zoo (`PlaceIndex.near` over
`scripts/institutions.txt`), not read; at a dataset's default point unless placed to within 10 km
(`scripts/default-points.txt`), not read; outside Kew's native range (`rangeTest` over the page's native regions and
`scripts/tdwg3-shapes.json`, the point to three decimals, the country and state), not read; a page the build did not
range-test reads every record with a point. coverage.md counts what each rule took out. Then the same text from the same
dataset counts once on a page. The notes file gains four columns for this, `datasetKey`, `countryCode`,
`stateProvince` and `coordinateUncertaintyInMeters` (both sources hold them), so both passes run again, under new tags
beside the old files; the withheld file's columns are unchanged, so its rows and hash should be too. The
pilot adds `dataset-texts-40.tsv`, `left-out.tsv` and, given version 1's folder, `v1-mistakes.md`: version 1's 15
wrong hits and the 19 wrong skips the reviewer named, each read again by 1.1.

## Version 1.2 (the reviewer's reply 19, 17 December)

The second pilot (1.1, seed 301) passed: 295 of 300 right, no term wrong more than once. Version 1.2 goes to the build,
for two things that should not wait (a place-name rule for "Boulder, Colorado", an imaging stamp the repeated-text rule
cannot fold, and the words a page prints) and three small mends. It is in `scripts/lists/habitat-words/` beside 1 and
1.1, his files as written, with its line in `log.json`. The matcher adds, to the reference script (read, not run):
place-name rule (e), a capitalised hit that is not a named rock, then a comma and a capitalised word that is no hit and
no label; a question mark before a word skips it; the plant's-name rule takes any white space; a named rock stands
before the settings' formation words in rule (c); the group "ignore", whose phrases take their words and count nothing.
Rule (e) and the question mark before a word apply to lists of version 1.2 and after, so each version still reads its
own tests as written. The line takes each term's `in_line` words after "mention" ("20 mention rocky ground, 11 sand and
9 a road cut"); the index fact keeps the term. No third pilot: 1.2 runs on the same 12 genera for the "boulder" row's
count before and after, the five lines judged wrong read again, and the ten pages (`v1.2-check.md`, `ten-pages.md`).

## Version 1.3 (the reviewer's reply 21, 17 December): the build's list

Line 249 of the second pilot counted a lithophyte from a web address ("…?Genus=Penstemon&Species=rupicola"); the
reviewer's own script did the same. Version 1.3 mends it with the first of the two mends offered: a web address takes no
terms. Its rows are version 1.2's (the same content; the repo keeps LF line ends), its settings gain the rule `links`
(from http://, https:// or www. to the next white space, replaced by a clause break before a field is read), and its
tests gain two, 205 in all. The rule applies to lists of version 1.3 and after, so 1, 1.1 and 1.2 still read their own
tests as written. r300a holds the 205, line 249's whole note (nothing under 1.3, a lithophyte under 1.2), and that 1.3's
rows are 1.2's. No further pilot. (Version 1.4, below, replaced it as the build's list the same evening.)

## Version 1.4 (the reviewer's reply 24, 17 December): the build's list

Of rule (e)'s 7 skips in the 1.2 pilot's sample, two were wrong: "Sandy, E-facing hill, …" lost its sand and "Bogs, SW of
the river, …" its bog. Exempting a note's first word, which this record offered, would have counted the stamp's
"Boulder" again, since it follows a semicolon. The reviewer's mend is narrower: rule (e) does not apply where the token
after the comma is one of sixteen compass words, matched as written ("Boulder, CO" stays a place). Version 1.4 holds 1.2's
rows (the same content), 1.3's links rule, that clause (settings `place_names.compass`), and 209 tests. r300a holds the
209 and the two notes. The three "Moss" skips in lists of associated plants are right as they are. The other 94 of rule
(e)'s skips are read when the notes file is next open. Version 1.4 is the list the build uses.

# Round 298: GRIN's common names in the search

GRIN Taxonomy gives English common names for about sixteen thousand of the reference's species (the counts of 16
December 2026: 16,190 pages, 941 of the 1,000 most grown; 2,490 of them hold no common name now). The reviewer's reply
11, part 7, puts them into the search first. This round does that and nothing else: the species page is not changed
and no species file is written.

**What goes live is the index step's to make.** The round is code, a names file and the About pages' words. The
search reads GRIN's names once the index has been written again (`--index`, no API call, no page rebuild) and its
search files uploaded. The About pages' sentences are true from that upload, so the round's deploy and the upload
belong together.

## The rule

A name of GRIN's enters a species' index entry, in `commons`, **only where the entry does not already hold it**.

- Held already means the same name by the index's own rule for one name written two ways (`nameKey`): capitals,
  hyphens, spacing, apostrophes, accents and a closing full stop set aside. GRIN hyphenates ("rose-of-China",
  "crape-myrtle"), so most of its names for a well-known plant are held already and are left out.
- A name is entered **as GRIN writes it**, after the names the entry held: a name the index held ranks as it did.
- `common`, the name a page and a search row show, is never changed. A species with no English name of its own stays
  without a shown name and is found by GRIN's.
- Left out, each counted in the step's line: a name the index holds; a name on the excluded list or waiting for the
  owner's answer; the plant's own scientific name or an older one written as a common name; a second spelling of a name
  GRIN has already given the species; what is no name (empty, over 60 characters, a control character, an angle
  bracket, no letter).
- A name two species share is entered on both, and a search for it lists both.

One side effect, said on /about/how already as the rule stands: a genus typed alone orders its species by how much
each is grown, then by how many English names the sources give it. GRIN is now one of those sources, so among species
grown equally one with names from GRIN stands before one with none.

## How the names reach the index

1. `scripts/grin-names.ts <bulk> <corpus>` reads `grin.zip` (held to the card's size and sha-256 by the list loader's
   guard), takes the names of **accepted names of species rank** from VernacularName.tsv, and matches them to pages by
   the list loader's name rule (D28: the exact name, the name with Kew's author, a homotypic synonym; a name that fits
   two species is not taken). It is the same reader, card and matching as a list source (`grin-names`).
2. With `--write` it writes `scripts/grin-names.txt`: a page's key and its English names, in GRIN's order, every one
   (the excluded ones too), with the version, the day and the archive's sha-256 at its head. Beside it,
   `src/lib/dossier/grin-names-on.json`: the day and that day's counts, which /about/data states.
3. The builder's `nameEntries`, which both writers of the index call, reads that file and adds the names
   (`addGrinNames`, `src/lib/dossier/grin-names.ts`). It reads no archive and asks no service. It always says a line:
   the counts, or why none was entered (no file, or a file that is not one).

The names file is in the repository because the index's stamp reads the files at the top of `scripts/` by content: a
new file, or a changed list, makes the next `--index` write the index again, and a missing file cannot pass silently.
A page that joined the reference after the file was made has no name of GRIN's until the file is made again;
/about/data says the day.

The step's line, with the counts to check against the file's head:

    GRIN's common names (scripts/grin-names.txt: version of 13 December 2026, read <day>): <n> English names of <n>
    pages read; <n> entered on <n> pages; left out: <n> the index already holds, <n> excluded, <n> waiting for the
    owner's answer, <n> the plant's own scientific name, <n> a second spelling, <n> no name, <n> of a page no longer
    in the index

Entered and the seven kinds left out add up to the names read (r298a 3).

## The excluded list and the names that wait

Two lists in `src/lib/dossier/grin-names.ts`, each entry a name, a reason and a day:

- `GRIN_EXCLUDED`: the names the owner has excluded.
- `GRIN_WAITING`: names put to him that he has not ruled on, kept out until he has.

A name on either is kept out of every page it names, compared as the index compares names. It is kept out when the
index is written, not when the file is made, so the step counts it and a change of a list needs the index step alone.
Neither list removes a name the index holds from another source.

**Neither list says GRIN holds no other name a reader would object to** (rule 2). The candidates are found by one
search: every English name GRIN gives an accepted species, for a fixed list of words (`CANDIDATE_WORDS` in
`scripts/grin-names.ts`), each as a whole word or the start of one. A word not on that list was not looked for.
/about/data says so, with both lists' counts in sentences that are true whatever the lists hold.

## The row for the species page (not shown)

The card `grin-names` stands in "Names & registers" (`names`, a spot the page does not draw yet), `shown: false`.
Its entry is two parts: the row's words, "China-rose, Chinese hibiscus, Hawaiian hibiscus, rose-of-China,
shoeblackplant and 2 more in English; 5 in other languages" (five names at most and 240 characters of names at most,
so the row is within 600 bytes at its longest), and the one English name where GRIN holds exactly one, else nothing.
The second part is for the name card's one line, which is the species page's session's to draw: where a page has no
English name of its own and GRIN holds exactly one, the card may take it from the shard.

## The About pages (rule 5)

- /about/how: GRIN Taxonomy is a row of the sources (its licence in GBIF's words, with whose statement it is); the
  summary of "English names" and two items of its rules say what is read, how it is matched, and that it is never
  shown.
- /about/data: a row of the licences; a paragraph (`#grin-names`) with the day the file was read and that day's
  counts, the two lists' counts, how the candidates were found, and links to both lists and the words in the source.
  The Dataset description names GRIN among what the index is based on.
- /about/formats: `commons` holds GRIN's names last.
- /about, the footer and the NOTICE name GRIN Taxonomy.

The licence words are the card's: "CC0 1.0 by GBIF's record of the dataset, with GRIN's permission of 15 January
2024". The archive's own metadata says "license: unspecified"; the words say whose statement the CC0 is. They are the
owner's to settle (the decisions' row O8 (b)), and this round is the first to print them on the live site.

## Tests

`tests/unit/r298a-grin-names.test.ts`, 32 tests: the reader; only the names the index lacks; the excluded and waiting
names in no entry and no search file, counted apart; the search by GRIN's name typed GRIN's way or open, shared names,
the key files answering as the whole index does; the names file read back and refused when it is not one; the row and
its budget; the real builder's `--index` on a made-up project folder (the names added, the line, no file, a bad
file); the pages' words. Twelve changes to the rule, one at a time, each fail it
(the builder not writing the names, a held name entering, an excluded name entering, the own name, a second spelling,
GRIN's names before the held ones, no fold of hyphens, a page that left not counted, synonyms and genera read, the
second part where GRIN holds several, every language read as English, the sources list without GRIN).

Round 297's tests now count their own seven cards among all the cards (its commit `f0b47c8d`), and r297d 4 names the
eighth card.

No browser spec: the search's code is not changed, the fixture index is read by eighteen test files and is left as it
is, and the proof that a name is found is the unit test through the search files.

## Not done

- The name card's one line (the species page's session).
- A name in another language is counted in the row and not searched: the search reads English names only.
- The names file is made once. Making it again when the reference has grown is a run of the script and a commit.

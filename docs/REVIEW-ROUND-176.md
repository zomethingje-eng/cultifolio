# Round 176: names, photographs and papers, read by rule, and a short list kept by hand

Built on track B on 3 December 2026, from the review hand-off's round 67 (batch 4; findings 67.1 to 67.12). Each finding
was read against the code at ac7a199 first. Most of what this round changes is read when a page is served (`safeUrls` in
`src/lib/dossier/schema.ts`, the species page's server), so a deploy corrects every page; the index's heading names and
search order change at the next `--index`, which the daily run does. No page needs rebuilding for this round alone
(see "Pages" below).

## What was done, in the hand-off's order

1. **The heading name** (67.3, 67.6). `englishNames` (`src/lib/dossier/index-entry.ts`) takes the page's scope with the
   quoted Wikipedia summary (`wikiOf`: an English Wikipedia article only) and the page's slug:
   - the article's title heads the page where one of the page's sources gives the plant that name, in any language or
     none (Peyote, which NCBI and Catalogue of Life give with no language and ITIS as Spanish, heads Lophophora
     williamsii). Not a title no source gives (rule 3: Wikipedia's title alone names nothing), the genus, the species'
     own or an older name, another genus of the corpus as its first word, a generic noun, a hand-listed name, a title
     holding brackets, digits or punctuation, or one that reads as a Latin binomial;
   - else a name a source marks preferred, in any language, that the article's opening paragraph uses as a word;
   - else the order as before.
   The page title, the link preview and the index read the same function, so "Lophophora williamsii (Indian-dope)" goes
   with the heading.
2. **Debris and slips** (67.3, 67.6). A name that begins "Species code" or holds a bracket, brace, slash or backslash is
   not shown ("Species code: Ea"; Cestrum nocturnum's "Lady of the night)"). Two names one edit apart, each of five
   letters or more and not a plural of the other, are one name (`foldSlips`): the sources of both count once, the
   spelling more sources give is shown, on a tie the longer, and a hand-listed spelling never wins ("Clubed begonia"
   folds into "Clubbed begonia"). "Golden dewdrop" and "Golden dewdrops" stay apart, as before.
3. **The hand list** (67.1 to 67.3, 67.5, 67.6, 67.12). `corrections/hand-list.json`, read by `src/lib/core/hand-list.ts`:
   - a name entry keeps that name from heading any page (or the one page given) and from the first three names shown;
     it stays in the full list with its source and in the search ("Indian-dope" still finds peyote);
   - a photograph entry, by source and id (`inat`, `gbif`, `commons`): `not shown` takes it off every page
     (`shownPhotos`), `lead` makes it its page's lead (`heroOf`; a lead entry must name its page);
   - every entry has its reason and day; an entry that does not hold is refused, never guessed at; `--index` prints the
     list's counts and each name barred and photograph applied (rule 6); /about/corrections lists every entry
     (`#hand-list`).
   The entries today are nine names: Kaffir lime, Kaffir lily, Hottentot-fig, Hottentot bread, Negrohead, Squawroot,
   Wandering-Jew (slurs as headings, finding 67.3's list), Indian-dope (finding 67.6) and Clubed begonia (a
   misspelling, which the slip rule now folds anyway). **These are this round's choice, for the owner to read:** the
   list removes and never writes, and each entry can be taken out in one line.
   No photograph is on the list yet: the owner reads the contact sheets (item 9) and fills it.
4. **Search** (67.7). A much-grown species (grown 1,000 times or more, `GROWN_AMONG_NAMES`) that the query reaches only
   otherwise (an older name's start, a spelling), and whose own English names do not reach the words, stands among the
   common names' hits that hold the words, ordered with them by how much each is grown. "loquat" puts Eriobotrya
   japonica (18,300 grown, no English name, reached by its older name Rhaphiolepis loquata) first. A genus word's
   species are ordered by how much growers grow them first, then their names and photographs (`known`): "clivia" puts
   Clivia miniata (8,750) first, where it was sixth of six. "rose" leaves Rosemary where it was (a guard).
5. **"Also called"** (67.10). `alsoCalledOrder` (`src/lib/ui/ref/notes.ts`): Kew's synonyms first, the accepted name's
   slips (within two letters) and the accepted name with a rank last, so "Lavandula angustfolia" and "Euphorbia obesa
   subsp. obesa" are never the visible two where a real synonym exists. Nothing is dropped.
6. **The quoted summary** (67.11). `quoteDebris` (`src/lib/core/text.ts`), run by `cutSummary` at every read: a trailing
   footnote (a quoted title, then "Retrieved"), a pronunciation bracket (respelling or IPA, with a language or none; the
   bracket's other parts kept: "(Carnegiea gigantea)"), an empty bracket and "(see X below)". The credit says what was
   removed ("a footnote and a pronunciation removed"), as CC BY-SA asks (rule 4).
7. **Papers** (67.9). OpenAlex is asked for each work's primary topic; the work's field is its subfield. Works in the
   plant's fields (`PLANT_SUBFIELDS`, thirteen of OpenAlex's subfields, from Plant Science to Molecular Biology) and works
   OpenAlex does not class come first; up to three of other fields go behind "Other fields (n)", with their count among
   those read. A work listed twice under one title and year is shown once (`oneEach`, at read), and a title's lost
   spaces are put back (`mendTitle`, at read: "ofEchinopsis", "pachanoisubsp."). The source line says the field is
   OpenAlex's own classification and links /about/how#literature-fields. The field reaches a page only when the
   OpenAlex fill asks it again (`--fill openalex --again`, about $55 for the corpus): **the owner's decision.** Until
   then the fold is not drawn and the list is as before, less its duplicates and with its spaces mended.
8. **"Wild"** (67.4, 67.12). Until each photograph's place is tested against the native range, the page says what
   iNaturalist's mark is: "Not marked cultivated" for the row and the count, "not marked cultivated (iNaturalist)" in a
   credit; the thumbnail's "wild" tag is gone. "In cultivation" stays as it was: that is iNaturalist's own mark. So the
   tulip page no longer says "no wild habitat" above "59 in the wild", and the toromiro's print is not called wild.
   **Not built:** the range test needs each observation's place kept; the open-data store the photographs mostly come
   from holds none, so it means rebuilding that store with coordinates. It is a pipeline round of its own.
9. **The contact sheets** (67.1, 67.2, 67.5). `scripts/dev/contact-sheets.ts`: HTML sheets of the 500 most-grown pages
   (`--top N`), or of a list of slugs or names (`--list`), ten pages a sheet, each with its heading, its lead as the page
   chooses it and its next eight photographs, each with its source, id and mark, so a hand-list entry can be copied from
   the sheet. It reads the corpus and writes only the sheets (bulk/contact-sheets); it takes no lock. Tried on the
   fixture corpus.

## Rule 5

/about/how's search example for echeveria reads the order the new `known` gives (r84a and r85a read it in the browser
against the code).

/about/how said the English name was "picked by a fixed rule, never by hand". It now says the rule and the hand list,
with the heading rule (`#names-heading`), debris and slips (`#names-debris`), the hand list (`#names-hand`), a row with
no language shown only as the heading, the photographs' mark (`#photos-unmarked`) and the hand list for photographs
(`#photos-hand`), the papers' fields with OpenAlex's subfields as the code holds them (`#literature-fields`, read by
r176a against `PLANT_SUBFIELDS`), and the search order for a much-grown species. /about/corrections lists the hand list.

## Pushed back, or left

- **iNaturalist's English name first** (REVIEW's first source for the heading). The dossier does not hold iNaturalist's
  taxon name; the photographs come mostly from iNaturalist's open data, which holds none. Starting from Wikipedia's
  title, which the page already quotes, gives Peyote. Adding iNaturalist's name is a fill, for a later round.
- **Favourites first.** The open data holds no favourites count; the sets iNaturalist's API gives are already ordered by
  votes (round 80). Keeping the count means asking the API for every photograph: not done.
- **A name with no language counted when two sources give it** (67.3 b). Not taken: NCBI's untagged rows are 94%
  English, Catalogue of Life's are in every language (round 86). The heading rule reaches Peyote without it.
- **The dandelion's GBIF key** (67.8): a hand correction of a match, put to the owner as REVIEW says; not made.
- **Hand-written English names** for the 31 unnamed of the top 1,000: not made (REVIEW: a name no source gives breaks
  rule 3). Wikidata's names for keyed pages are the `--fill wikidata-names --keyed` step, the owner's (round 86).
- **The photograph report reaching the desk with the photograph's id.** The problem form and the desk are the growers'
  server, track A's; asked through the coordinator.
- **The read-through of a community's top 20** (67.5) is the owner's, on the contact sheets.

## Pages

No rebuild for this round alone. Read at serve: the heading, debris, slips, the hand list, "Also called", the summary's
debris, the papers' duplicates and titles, the photographs' words. At the next `--index` (the daily run): the index's
headings and the search's names. The papers' fields: `--fill openalex --again`, the owner's (about $55).

## Tests

- `tests/unit/r176a-names-photos-papers.test.ts` (14): the hand list's entries hold and a bad one is refused; names
  matched folded, on every page or one; photographs hidden or leading by source and id; a barred name after the first
  three; Peyote heads Lophophora williamsii from the article's title, not a title no source gives, not the genus or the
  scientific name, not another language's Wikipedia; debris and slips; the summary's footnote, pronunciation, empty
  bracket and pointer (ginkgo, saguaro; a synonym bracket kept); "Also called"'s order; "loquat", "clivia" and the
  "rose" guard; papers' fields, duplicates and spaces; the mark's words; /about/how's and /about/corrections' lines.
- Moved: r67n-names (Wandering-Jew is no longer the heading; Cestrum's "Lady of the night)" is debris, not shown and not
  flagged), r86s-common-names (peyote's index heading with no article is "Cactus pudding"), r133a (works of one title and year are one work, so the fixture's works have
  titles of their own), r69p's list (the "Other fields" fold, not reached: no fixture page holds a paper OpenAlex classed
  outside the plant's fields until the fill asks again).
- `tests/e2e/r176b-marks.spec.ts` (2): the photographs' switch, count and thumbnails say iNaturalist's mark and never
  "wild"; /about/corrections lists the hand list.
- Seen once: r88s (the proof on twelve made-up pages) found one page whose Kew area differed between the one-at-a-time
  and the eight-at-once build while the whole unit suite ran (one build of that page took 16 s); alone it passed. This
  round changes nothing the builder reads for Kew's area; it is put to the coordinator as a possible load flake.

On ac7a199: r176b FAILED (the switch read "In the wild", the thumbnails "wild"; no hand list on /about/corrections);
r176a FAILED (no hand list, no heading rule, debris and slips kept, no `quoteDebris`, `alsoCalledOrder`,
`oneEach`, `mendTitle` or `markWords`; "loquat" put Eriobotrya japonica last; /about/how said "never by hand").

## The gate

svelte-check 0 errors in 2,097 files; the smoke gate (`--tier=smoke`): 6,862 unit tests, 73 smoke browser tests, every
test first time in every engine, Chromium at two workers: "the deploy may go ahead". r176b, outside the smoke tier,
passed in Chromium (2 of 2).

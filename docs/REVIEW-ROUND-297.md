# Round 297: seven list sources described, as the reviewer's reply 11 draws them

Round 291 built the loader and proved it with one source. This round writes the descriptions of the seven lists the
counts kept: storage organs (the data hand-off's source 4), growth form (6), the flora of Brazil (7), seed dormancy
(8), GRIN's recorded uses (9), GloNAF's naturalised range (10) and EIVE's indicator values (12). The first version of
the round (`6c2fd923`) drew them as the hand-off worded them. The reviewer's reply 11 and board 31 (17 December 2026)
then replaced the wording, the positions and the form of every row, and the owner let its four calls stand (D39). This
record describes the round as it is after that.

**No card is shown and nothing is drawn on the live site.** Each source waits for the owner's read of its lines on
five real pages (his decision of 16 December 2026, D27), and four of the rows wait for a spot the species page does
not have yet. The species page, its shards and the About pages are what they were.

Built on main's tip `27396b7d` (round 294) and on the interface commit `a92ef4f3` (below), as one commit. The two
earlier versions of the round (`6c2fd923`, `22134476`) were never pushed.

## The rows

A description is a card (`src/lib/dossier/list-cards.ts`) and a reader (`scripts/lists/descriptions.ts`) under one id.
Where a row stands, its label, its form and the words of its credit are the card's (`rows`); the words of its value
are the reader's, one constant a source (`BRAZIL_LINE`, `DORMANCY_LINE`, `USES_LINE`, `GLONAF_LINE`, `EIVE_LINE`).

| Row | Spot, order | Label | The value | Credit on the row |
|---|---|---|---|---|
| `growth-form` | inside the Life form row | Life form | Taseski's word under Kew's; where each word is a whole word of Kew's phrase it is not said twice, only credited ("· also Taseski et al. 2019") | Taseski et al. 2019 |
| `storage-organ` | traits, 10 | Storage organ | bulb, corm, rhizome or tuber | Howard et al. 2019 |
| `seed-dormancy` | traits, 20 | Seed dormancy | "physiological (class PD)" | Rosbakh et al. 2023 |
| `grin-uses` | What it is, 10 | Recorded uses | GRIN's classes in the file's order, each with its kinds, four at most, then "and n more classes" | GRIN Taxonomy, version of 13 December 2026. A record of use, not advice that a plant is safe to eat or to use. |
| `glonaf-naturalised` | Where it grows wild, 10 | Naturalised | Kew's areas by name, ten at most, then "and n more areas" | GloNAF 2.02, by Kew's areas |
| `glonaf-invasive` | Where it grows wild, 20 | Reported as invasive | the same, for the areas GloNAF reports so; no row where there is none | GloNAF 2.02 |
| `brazil-flora` | Where it grows wild, 30 | In Brazil | "Substrate: on rock; terrestrial. Vegetation: Caatinga, Cerrado, Restinga, rain forest and 3 more." | Flora e Funga do Brasil, v393.434 · its terms put into English by a fixed table (a link to that table on /about/data) |
| `eive` | Where it grows wild, 40 | In Europe's vegetation · indicator values, each on a scale of 0 to 10 | five small figures, each with its name above and "higher: wetter ground" under it | EIVE 1.0, Dengler et al. 2023 · where it is found in Europe's vegetation, not what a plant needs |

Every row is open. A source with no entry for the page draws nothing where its row would be.

What draws no row, by the reply's calls:

- **Uses (call 1).** No use is shown on a page where GRIN holds either poison class of the plant: "medicines
  (folklore)" with GRIN's own record of poison taken away would mislead more than showing neither. No line either
  where the one use left is "environmental (ornamental)". Five classes that are no uses stay left out (the two CITES
  listings, "Center for Plant Conservation listed", "Weed", "Harmful organism host"). A class in no list, which a later
  version might add, is not worded, so it is seen in a build's count before it is seen on a page.
- **EIVE (call 2).** Only on a page Kew gives as native somewhere in Europe, whatever EIVE holds of another page. Two
  of EIVE's names that reach one page with different values draw neither.
- **Growth form.** "Free-standing" draws nothing. **Storage organ.** The source's "non-geophyte" draws nothing.
- **Brazil.** Only where the list itself gives the species as native to Brazil; a substrate the list gives as
  "Desconhecido" is not shown.

Left out of the round, as the coordinator ruled on 17 December: the gypsum list (2), the epiphyte list (5), GRIIS (11),
AusTraits (13, on the site since round 264), CITES trade (14), CHELSA (15, on the site), and sources 1 and 3 (not
fetched). GRIN's common names are the next round's, into the search.

## A row is data: spot, order, form, credit

`ListCard` gains `rows`: for each row its `section` (the spot), `order`, `label`, the `parts` of the entry it draws,
its `form` and its `credit`. A card with no `rows` draws one row by its own section, order and label, as round 291's
did, so that round's cards and tests stand.

- **Order.** The rows of a spot stand by `order`, lowest first; rows of one number, or of none, keep the cards' order
  after the numbered ones. The board moves a row by changing its section and order (`r297b 1`).
- **Parts.** An entry may be several lines. GloNAF's is two (every area; those reported as invasive) and draws two
  rows; Brazil's is two (substrate; vegetation) and draws one row of both, so the substrate can move to "What it grows
  on" in wave 3 by the card alone (`r297b 7`).
- **Forms.** `words`; `figures` (an entry of "name=value=note" joined by "|", drawn as small figures); `under` (drawn
  inside the page's own Life form row, and only there: `cardFaults` refuses the form anywhere else and any other form
  in that spot) (`r297b 9`).
- **Credit.** The card's words, with `{linked words}` leading to the source and `{words>/a-path}` to a page of the
  site. Every word is escaped; unbalanced braces or an address that is no path of the site are a fault. A row with no
  credit of its own keeps round 291's full credit: source, version, licence, day read (`r297b 8`).

## The spots of the page, and who draws them

**The page owns every wrapper and its heading; `lists.ts` returns what goes inside, as whole block elements** (the
coordinator's ruling of 17 December 2026), each spot in the form of what the page draws around it (round 305's
placements). `what`, `traits`: bare rows (a div of a dt and a dd) for a description list of the page's own. `wild`:
items of the page's own list in "Where it grows wild" (`div.ls-w`, the label in bold over its words), straight after
"Introduced in", with nothing around them. `ground.html`: one list (`dl.ls`). `cold`: each row a paragraph, the
label, its words and the credit in one line; the page's wrapper carries the reader's unit. `names`: a paragraph too
(`p.ls-n`), among the paragraphs of "Names & registers", its label written as theirs, with no colon. `asked`: the lines (a table) and the foot line; the page draws the
closed `details` and its summary "Lists asked for this page", only where the markup is not empty. `life`: inline,
inside the page's own Life form row.

`ListSection` names eight spots: `what`, `wild` (round 291's two), `life`, `traits`, `cold`, `names`, `ground` and
`asked`. `LIST_SECTIONS` says of each whether the page draws it: today `what` and `wild` only. `listSpots(sets, page)`
returns the markup of each spot ('' where the page draws no element) and, for "What it grows on", its lines, closed
line, index fact and foot, or null. `listsHtml`, round 291's call, is kept and returns the two spots main draws.

**A card shown in a spot the page does not draw yet is not sound** (`cardFaults`): no build takes it, no page draws
it and it is on no About page, so a source is never named while its fact is seen nowhere (`r297b 6`, `r297c 6`). The
species page's files belong to another session's round (305), which adds the spots; this round changes each spot's
word in `LIST_SECTIONS` in the push that carries the proof of that spot filled, and the rows are then there with no
other change. Growth form, storage organ and seed dormancy wait for that; uses, GloNAF, Brazil and EIVE stand in spots
the page has.

The UX-4 session's four cards go in a file of their own: `list-cards.ts` and `descriptions.ts` each import one
(`list-cards-ux4.ts`, `descriptions-ux4.ts`, empty in this round).

**The interface landed first** (the coordinator's ruling of 17 December 2026). The types, `LIST_SECTIONS`, `listSpots`
returning today's two strings and nothing elsewhere, the switch for a photograph alone, the two empty UX-4 files and the
shards' numbers read as "draws nothing" are one commit of their own, `a92ef4f3` on the branch `iface-297`, with no
card, no row and no wording. The round that adds the spots to the species page carries it, so neither round builds on
a stand-in. `r297d` is its test; its first part was run on `27396b7d` before the numbers were named and passed there,
so a build that writes them is safe beside the code main serves.

## "Lists asked for this page"

The four states are said once a page, in one closed list at the foot of "The record" (`askedHtml`, the spot `asked`),
one line a source from its card (`asked`): "taken"; "no entry"; the card's own words where the source holds the plant
and states only what draws no line ("listed as free-standing, which draws no line"); "name not matched" with why;
"not asked" with why. The list links /about/data#lists, which says what each word means. No state is ever said as
another, and "no entry" only of a page in the read with no entry of the source (`r297b 10`). Until the page draws
the list, /about/data explains the four states without naming it (rule 5).

For the reasons a shard now holds more than round 291's 0 and 1 (`LIST_WHY`):

| Entry | State | Said as |
|---|---|---|
| a string | taken | the row's words |
| 2 | held, nothing drawn | the card's words for it |
| 10 | not matched | it fits two species in Kew's list |
| 11 | not matched | the list has it under a name Kew gives as a synonym, which the name rule does not take |
| 12 | not matched | its entry holds a term the site has no words for |
| 13 | not matched | the list has it under two names whose entries differ |
| 20 | not asked | the card's words for what the list covers |
| 21 | not asked | the page has no Kew name to match by |
| 22 | not asked | its places could not be read again in this pass (for round 301's cards) |
| 23 | not asked | every record at its places has rounded coordinates (for round 301's cards) |
| 0, 1 | not matched, not asked | no reason kept (round 291's entries, still read) |

A number outside these is never read as a fact or as none (`r297b 2`). A source shown only for the pages it covers
(EIVE; `scope.strict`) is stored as not asked for another page though it holds a row of it, and the build counts
those pages (`r297a 8`).

## The reviewer's budget: 600 bytes a row, 3,000 a page

A row is known by its `data-ls`. In a description list of the page's own (`what`, `traits`) it is a div of a dt and
a dd, as that list's rows are; in "What it grows on" the same, in a list of its own (`dl.ls`); in "Where it grows
wild" an item of the page's list (`ls-w`); under the four figures and in "Names & registers" a paragraph. The styles
are a few rules in `src/lib/ui/lists.css` (`[data-ls]`, `.ls`, `.ls-w`, `.ls-n`, `.ls-cr`, `.ls-asked`, `.ls-c`,
`.ls-f`), since the page's scoped stylesheet does not reach markup the server draws. Round 291's
style attributes are gone.

**The styles are in a file the species page alone imports, not in the site's stylesheet** (the coordinator's ruling of
17 December 2026). `theme.css` is sent with every page of the site and is on the list of files that make a round a
site-wide one; the first version of this round added the rules there. `theme.css` is now what it is on main. The
import is one line of the species page, which is the other round's file: until that round is under this one the rows
on a page are unstyled, and the browser specs are run after the rebase onto it.

A class on each element did not fit: EIVE's row was 641 bytes with them. It is 594 as built and 599 with every value
"10.0" (`r297b 12`, which fails with one class put back). The eight rows together, each at the longest its reader can
write, are 3,219 bytes, over the page's 3,000. No page is a monocot native to both Brazil and Europe with every list
at its longest, so the page's budget is held on real pages, not by construction: `scripts/dev/r297-lines.ts` reads a
build's shards, reports the heaviest row and page, and ends with an error where either is over.

## The fixed tables and the notes (rule 5)

A source that writes a code, or a term in another language, is said by a fixed table in
`src/lib/dossier/list-terms.ts`. Each card carries its tables and its notes; the reader words a fact by the same
tables; **/about/data prints both** under the licences' rows of the sources the served read shows, with what each
word of "Lists asked for this page" means (`listTable`; `r297a 9`, `r297b 4`, `r297c 5`).

- **Brazil.** Nine substrate terms and 24 vegetation types, in the reviewer's words: "Terrícola" is "terrestrial",
  "Área Antrópica" is "human-altered areas". A vegetation type with no entry keeps the list's own name; a substrate
  with none is not worded.
- **Storage organ.** The dataset carries no README (the owner opened its Dryad page on 17 December 2026; D40). The
  codes are as the dataset's usage notes give them: "character coding (bulb = 0, corm = 1, rhizome = 2, tuber = 3,
  non-geophyte = 4)". The card's note says so, and code 4 is said in the source's word wherever it is named.
- **Seed dormancy.** The four codes were held against the paper's Materials and Methods (Rosbakh et al. 2023, New
  Phytologist 240: 555-564, pages 556 and 557), read on 17 December 2026 in the copy the University of Pisa's
  repository holds. The paper joins two pairs of classes under one code each, so "M(P)D" is "morphological or
  morphophysiological" and "PY(PD)" is "physical, alone or with physiological".
- **GRIN.** Eighteen classes: eleven named, two never named (a page with either shows no use at all), five left out.

/about and /about/how are prerendered and name a source only when its card is shown (`r291a 2` fails the suite
otherwise). No card is shown, so neither page changes; /about/data is generated and says nothing of these sources
until a read shows one.

## The open set takes open licences only (D19, point 2)

`cardFaults` refuses a card of the open set whose licence does not begin with one of `OPEN_LICENCES`: CC0 1.0,
CC BY 4.0, public domain, "no restrictions beyond citation". A source shown by permission, or under a non-commercial
licence, cannot be built into the open shards or drawn from them (`r297b 3`). All seven pass; the Red List stays in
its own held shards.

## A temperature in both units

The reviewer's line for the soil's coldest month "follows the unit switch". A row drawn by the server cannot follow a
choice the reader makes in the browser, and the page's script must not grow with a source. Ruled by the coordinator on
17 December 2026: the markup carries both units. The build writes each temperature with `listTemp` (`{4.9 °C|40.8 °F}`,
one decimal, a true minus sign in each, never a minus before a zero); the row draws two spans, `ls-c` and `ls-f`; the
page's wrapper of the `cold` spot names the reader's unit (`data-units`, in the units' own words, "us" or "metric"),
and `lists.css` hides the other. With no attribute, and before the page's script runs, the line reads in °C, as the
four figures above it do. Only what `listTemp` writes is read so: other braces in a source's words, a hyphen for the
minus or a figure with no unit are drawn as the words they are (`r297b 13`).

What it costs against the 600 bytes: the reviewer's line at its longest (a four-figure count of places, every figure
negative) is 463 bytes, 132 of them the second unit: two pairs of spans and the two figures in °F. Where no markup is drawn (a section's closed line, the index's fact) a temperature is said in °C (`listPlain`).

None of the seven sources of this round states a temperature. The soil's source is the UX-4 session's; the fixture
holds a made-up line (`test-soil`) in `cold`, a spot not drawn yet, so it is on no page today.

## For the UX-4 session's cards (round 301)

Two things its cards need are in this round's `lists.ts`, so one table holds them. Two more reasons a page is not
asked: 22, "its places could not be read again in this pass" (`NOT_ASKED.placesNotRead`), and 23, "every record at its
places has rounded coordinates" (`NOT_ASKED.roundedOnly`). And a row's `fact`: the part of the entry that says the row
in a few words ("granodiorite under 26 of 41 places"). The closed line and the index's fact of "What it grows on" are
the first row, in the rows' order, that has one (reply 11, part 6); the row itself draws its line and never those
words (`r297b 11`).

## Tests

| File | What it proves | On main before this round (`27396b7d`) |
|---|---|---|
| `tests/unit/r297a-list-readers.test.ts` (44) | The seven descriptions, none shown; each row's spot, order, label and credit; each reader on tables written by hand: what is read and what is not, the wording, what is held and not drawn, what is not worded, each scope; what the loader stores; the printed tables and notes | Cannot pass: it imports the readers and tables the round adds. Not run there |
| `tests/unit/r297b-list-order.test.ts` (53) | Order, the entry 2 and the reasons, the open set's licences, the tables and notes on /about/data's rows, the fixture, the spots, a card's rows, the credit, the forms, "Lists asked for this page", "What it grows on", the row's budget, a temperature in both units | Cannot pass: it imports what the round adds. Not run there |
| `tests/unit/r297d-list-interface.test.ts` (11) | The interface commit's test, as it stands with the rows built: the shards' numbers draw nothing; the spots and the card shown in one not drawn; what `listSpots` returns; the UX-4 files | Its first test PASSED on `27396b7d` (run there before the commit); the others import what the commit adds |
| `tests/e2e/r297c-list-order.spec.ts` | On the fixture: rows by their order numbers; two rows of one source with their credits and links; figures that fit at both widths, light and dark; a page with nothing drawn; /about/data's terms, notes and states; a card in a spot not drawn yet is nowhere | Not run in a browser yet, on either tip. 1, 2, 3 and 5 rest on what the round adds; 4 and 6 hold what must stay true |
| `tests/unit/r291a`, `r291b`, `tests/e2e/r291c` | What they proved, on the new markup and entries: a row of "Where it grows wild" is a label, a value and a credit in a list; a not-matched or not-asked entry carries its reason; the dormancy words are "(class PD)" | pass |

**Checked to fail, one change at a time, on this round's code** (the change made, the file run, the change undone;
23 changes, each caught by a test): a row drawing every part of its entry; a card shown in a spot not drawn taken as
sound; a link into the site given the source's `rel`; a word inside another taken for that word; "no entry" said in
other words; a held page said as "no entry"; a photograph alone opening "What it grows on"; a spot's own list left
off; the form `under` allowed anywhere; a class put back on each row (the budget); a strict scope not held; the
reason left out of a not-matched entry; a poison class not hiding the uses; "ornamental" alone drawing a line; five
classes of use; six areas; EIVE on a page where the plant is introduced; the first of EIVE's two entries drawn;
Brazil's native-only rule; six vegetation types; "none" for the source's "non-geophyte"; a credit naming another
version than the card's; another word for "Terrícola".

The fixture (`fixtures/lists.json`) holds eight made-up cards: round 291's two; one that stands later in the cards
and earlier on the page; one drawn as figures, with a note; one that draws two rows from one entry, with a link into
the site; and three in spots the page does not draw yet (`life`, `traits`, `cold`), which must stay undrawn. One
page's entry says why it is not matched.

Run for this record: the unit files r290, r291 and r297 with the house-rule tests (14 files, 217 passed). The 23
one-change checks were run on the round's second version, before the styles moved and the temperatures were added;
the code they change is as it was. Not run yet: the browser specs (they wait for the species page's import of
`lists.css`), the site's build, the full unit suite.

## The trial build on the real files (17 December 2026)

`scripts/list-build.ts` as a trial (nothing uploaded, no card shown), then `scripts/dev/r297-lines.ts` on what it
wrote: 73,372 pages, 257 files, 7,969,745 B of shards, the largest 39,107 B. 29,039 pages draw at least one row.

| Row | Pages that draw it | Of the 1,000 most grown | Heaviest, B |
|---|---:|---:|---:|
| growth-form | 8,425 | 70 | 169 |
| storage-organ | 1,937 | 68 | 203 |
| seed-dormancy | 6,936 | 434 | 275 |
| grin-uses | 4,966 | 435 | 518 |
| brazil-flora | 5,381 | 79 | 479 |
| glonaf-naturalised | 10,783 | 907 | 403 |
| glonaf-invasive | 3,730 | 574 | 383 |
| eive | 4,794 | 156 | 596 |

No row is over 600 B on any page. The heaviest page is Typha angustifolia, seven rows, 2,507 B; four pages draw
seven rows and none eight. The counts after the reviewer's calls 1 and 2 are the uses row's 4,966 and EIVE's 4,794.

What the real files showed that the tables written by hand did not:

- **GloNAF holds regions that lie in no Kew area** (its code for them begins "000"): 29 whole countries and 16
  stretches it draws its own way ("St. Martin (island)", "China incl. Taiwan and Hong Kong", "Russian Far East,
  temperate part, Russia"). The first version said each by GloNAF's label, and the coordinator's read of the five
  pages found the labels raw beside Kew's names. Now: Kew's areas by Kew's names in the order the page's own range
  lists use (TDWG's region, then the code); a whole country by the site's own name (`GLONAF_COUNTRY`, 29 codes, to
  the country table of `tdwg-levels.json`), after the areas and only where none of the country's areas is on that
  row; the 16 others by no name, counted among the "more areas" (r297a 6). "Leeward Is. AB Ant" is Kew's own name of
  the area, as the page's range list writes it.
- **Flora e Funga do Brasil's file holds 16 substrate terms; the table has words for nine.** The seven with none are
  terms of mosses, fungi and lichens, and no page here holds one (the build counted no page as matched and not
  worded for this source). All 24 vegetation types have words.
- **87 pages are "name not matched" for GloNAF with no reason given**: beside a name of its list that the name rule
  does not take as a species (below species rank, not a species name, or one Kew gives no species). The closed list
  says "name not matched" and no more.

- **What the strict name rule costs among the 1,000 most grown.** 73 of them are a page some list's name might have
  meant where the name, given with no author, fits two species in Kew's list (growth form 60, seed dormancy 38, EIVE
  10, storage organ 7, Brazil 2; GRIN and GloNAF none, since they give an author or Kew's number); 20 are a page
  the list has under a name Kew gives as a synonym; 88 either. A pair of pages counts twice, and at most one of a
  pair would have taken the row. Aloe vera is one: Kew holds "Aloe vera (L.) Burm.f.", accepted, and "Aloe vera
  Mill.", illegitimate, which it places under Aloe succotrina (`scripts/dev/r297-kew-words.ts`).

The read-back picks its pages by a rule (`--pick n`): first the pages that between them draw every row some page
draws, the more grown first; then, to the count asked for, the much-grown pages whose closed list says the most
states no page chosen says. With the page of most rows and the heaviest page they were, on this build: Bougainvillea
glabra, Narcissus pseudonarcissus, Aloe vera, Typha domingensis and Typha angustifolia. They went to the owner and
the reviewer as a file outside the repository.

## Not done

- No card is shown, no shard is built for upload, nothing is deployed.
- The spots `life`, `traits`, `cold`, `names`, `ground` and `asked` on the species page: another session's round.
- GRIN's common names into the search: the next round.

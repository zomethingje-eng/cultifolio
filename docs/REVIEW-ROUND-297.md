# Round 297: seven list sources described, as the reviewer's replies 11 and 12 draw them

Round 291 built the loader and proved it with one source. This round writes the descriptions of the seven lists the
counts kept: storage organs (the data hand-off's source 4), growth form (6), the flora of Brazil (7), seed dormancy
(8), GRIN's recorded uses (9), GloNAF's naturalised range (10) and EIVE's indicator values (12). The first version of
the round (`6c2fd923`) drew them as the hand-off worded them. The reviewer's reply 11 and board 31 (17 December 2026)
then replaced the wording, the positions and the form of every row, and the owner let its four calls stand (D39). The
reviewer's reply 12 read the lines on five real pages and changed four things, and the owner ruled on the name rule
and the short credits the same day (17 December 2026). This record describes the round as it is after both.

**No card is shown and nothing is drawn on the live site.** Each source waits for the owner's read of its lines on
five real pages (his decision of 16 December 2026, D27), and four of the rows wait for a spot the species page does
not have yet. The species page, its shards and the About pages are what they were.

Built on main's tip `27396b7d` (round 294) and on the interface commit `a92ef4f3` (below): eight commits for reply
11, to `c4eede03`, and one for reply 12 and the owner's rulings. None is pushed, and the two earlier versions of
the round (`6c2fd923`, `22134476`) never were.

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
| `glonaf-naturalised` | Where it grows wild, 10 | Naturalised | ten areas or fewer: Kew's areas by name, in the alphabet's order; more: "65 areas: Northern America 38, Europe 14, ..." by Kew's continents, the largest first | GloNAF 2.02, by Kew's areas; by continent: GloNAF 2.02, by Kew's areas and continents |
| `glonaf-invasive` | Where it grows wild, 20 | Reported as invasive | the same, for the areas GloNAF reports so; no row where there is none | GloNAF 2.02; by continent as above |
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
  "Desconhecido" is not shown. The closed list says which of three things held: the list gives it as not native, the
  list gives no substrate or vegetation for it, or the list does not say whether it is native (its origin field is
  "Nativa", "Exótica" or empty).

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
- **A second credit.** A row may carry a credit for words of one pattern (`creditFor`): GloNAF's rows said by
  continent say "by Kew's areas and continents" (`r297a 6`).
- **No label is followed by a colon** (reply 12, 1c): a label and its value are two elements in every form
  (`r297b 14`). The line under the four figures had one and has none.
- **A row of the page's fact list is one element** (reply 16, part 4): the list of "What it is" reads down its left
  column and then down its right, and a row made of two block siblings could break between them. Each row of `what`
  and `traits` is one div holding its dt and its dd, and the growth form is words inside the page's own row
  (`r297b 16`).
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

Five states are said once a page, in one closed list at the foot of "The record" (`askedHtml`, the spot `asked`), one
line a source from its card (`asked`), in the words of the reviewer's reply 12 (1d): "taken"; "no entry"; "name not
matched" with why; "not shown" with why; "not asked" with why. The list links /about/data#lists, which says what each
word means. No state is ever said as another, and "no entry" only of a page in the read with no entry of the source
(`r297b 10`). Until the page draws the list, /about/data explains the states without naming it (rule 5).

"Not shown" is the state round 291 did not have: the list holds the plant and nothing of it is drawn. It is not none
(the list has the plant), not "name not matched" (the name was taken) and not "not asked".

What a shard holds for a page and a source (`LIST_WHY`, `NOT_MATCHED`, `NOT_SHOWN`, `NOT_ASKED`):

| Entry | State | Said as |
|---|---|---|
| a string | taken | the row's words |
| a string after a tab | taken | "taken: matched by its accepted name; the same words are also an older name of another species" |
| 10 | name not matched | it fits two species in Kew's list |
| 11 | name not matched | the list has it under a name Kew gives as a synonym, which the name rule does not take |
| 20 | not asked | the card's words for what the list covers ("the list covers monocots only") |
| 21 | not asked | the page has no Kew name to match by |
| 22, 23 | not asked | round 301's two reasons (below) |
| 30 to 35 | not shown | the card's own reasons, by place ("the list gives it as free-standing") |
| 36 | not shown | the list has it under two names whose entries differ |
| 37 | not shown | its entry holds a term the site has no words for |
| 40 to 47 | not shown | the same as 30 to 37, for a page matched by its accepted name: the reason, then those words |
| 0, 1, 2 | not matched, not asked, not shown | no reason kept (round 291's entries and the interface commit's, still read) |
| not in the shard | not asked | the page joined after the lists were read |

A number outside these is never read as a fact or as none (`r297b 2`, `r297d`). A source shown only for the pages it
covers (EIVE; `scope.strict`) is stored as not asked for another page though it holds a row of it, and the build
counts those pages (`r297a 8`).

## The name rule for a list that writes no author (the owner's ruling of 17 December 2026)

Round 291's rule took a name that fits two species in Kew's list for neither. Four of the seven lists write no author
beside a name (growth form, storage organ, seed dormancy, EIVE), and the trial build showed the price: Aloe vera took
nothing from three lists, since Kew holds "Aloe vera (L.) Burm.f.", accepted, and "Aloe vera Mill.", illegitimate,
which it places under Aloe succotrina (`scripts/dev/r297-kew-words.ts`).

The owner changed the rule (D28) for such a list. A reader says so (`bare: true`), and `matchRow` then takes a bare
name for the page whose own accepted name it is, where:

- the row has no author and no IPNI number;
- exactly one accepted species of those words has a page here;
- every other row of the words is a synonym of a species: not a second accepted name, not a name Kew places nowhere,
  not a hybrid's (`r291a 3`).

His condition: every page matched that way says so in "Lists asked for this page", and the record keeps which rule
matched. The entry carries a mark (`LIST_BY_ACCEPTED`, or a not-shown reason moved up by ten), the closed list words
it, the row itself does not draw it, and the build counts the names taken by each rule and the pages matched this way.
A list that writes authors keeps the strict rule, also for a row of it that has none. `matchName`, which the size
rounds share, is not changed.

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
write, are 3,373 bytes (3,219 before reply 18 named GloNAF's own regions on a short row), over the page's 3,000. No page is a monocot native to both Brazil and Europe with every list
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
- **GloNAF.** Two tables: the 29 countries it lists whole and the 16 regions it draws its own way, each with the
  continent of Kew's it is counted in (`GLONAF_COUNTRY`, `GLONAF_STRETCH`). A country's continent is the one that
  holds the Kew area of its capital, so Russia is counted in Europe and Türkiye in Asia-Temperate; every one is
  checked to hold at least one of the country's areas (`r297a 6`). A region of GloNAF's own drawing is counted and
  never named. Four of the sixteen carry GloNAF's mark that they equal areas of Kew's (Borneo, New Guinea, the Korean
  peninsula, the Comoros); that key was not read, so they are counted and not named either (rule 3).
- **EIVE.** The card's note says that each value rests on one or more of the indicator systems EIVE was made from,
  and that how many is not shown (reply 12). The reader never read those counts.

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
negative) is 462 bytes, 132 of them the second unit: two pairs of spans and the two figures in °F. Where no markup is drawn (a section's closed line, the index's fact) a temperature is said in °C (`listPlain`).

None of the seven sources of this round states a temperature. The soil's source is the UX-4 session's; the fixture
holds a made-up line (`test-soil`) in `cold`, a spot not drawn yet, so it is on no page today.

## For the UX-4 session's cards (round 301)

Two things its cards need are in this round's `lists.ts`, so one table holds them. Two more reasons a page is not
asked: 22, "its places could not be read again in this pass" (`NOT_ASKED.placesNotRead`), and 23, "every record at its
places has rounded coordinates" (`NOT_ASKED.roundedOnly`). And a row's `fact`: the part of the entry that says the row
in a few words ("granodiorite under 26 of 41 places"). The closed line and the index's fact of "What it grows on" are
the first row, in the rows' order, that has one (reply 11, part 6); the row itself draws its line and never those
words (`r297b 11`).

## No row without "Lists asked for this page" (the owner's ruling of 17 December 2026)

The rows' credits are a few words ("Rosbakh et al. 2023"); the version, the licence and the day read are said once,
in the closed list's foot and on /about/data. The reviewer accepted that on one condition, which the owner confirmed:
no row is shown on the site before the closed list is shown with it.

- `sectionsSound(drawn)`: a table of spots is sound only where no row's spot is drawn unless `asked` is.
- `r297b 15`: on every fixture page and for every real card, a drawn row means the closed list is drawn, with a line
  that says "taken" for the row's source.
- `scripts/dev/r297-lines.ts` ends with an error where a page of a build draws a row without the list: 29,880 of
  29,880 on the build below.

`LIST_SECTIONS` on this commit is main's (`what` and `wild` drawn, `asked` not), and no card is shown, so no row is on
the site. The six words turn after the rebase onto the round that adds the spots, in the push that carries the proof
of each filled; `LIST_SECTIONS` is held to `sectionsSound` by a test in that push, not before, since it would fail on
main's table today.

## Rebased onto main; the proof of the spots filled waits (17 December 2026)

The round is rebased onto main, which has round 305's spots on the page and round 301's four cards. Three files
conflicted and each keeps both sides: `lists.css` (main's was a comment alone), `r297d 4` (this round's seven cards,
then the maps' four) and r74's list (each round's allowance). `r297a 1` and `9` ask the day a licence was read and the
notes of this round's seven cards, not of every card: the maps' four were read on another day.

**`LIST_SECTIONS` is main's: `what` and `wild` drawn, the six others not yet.** The plan was to turn the six words in
this push, with the proof of each spot filled that round 305's session wrote (`r297s`, on `spots-297`). Run for the
first time on a served page, the proof does not pass for one spot: it asks every spot of *Hesperocyparis lusitanica*,
whose fixture page has no climate, so the page draws no "How cold it gets" and the line under its figures has no
place. The page's load carries the line; the HTML does not hold it.

That is a gap on real pages too, and the finding that matters: a page with a soil temperature and no "How cold it
gets" would draw nothing for it while "Lists asked for this page" said "taken" (rules 2 and 5). The coordinator's
ruling of 17 December 2026, a condition on showing any list: for every spot, on every page, either the fact is drawn
or the closed list says so, held by a test over every fixture page and by the read-back of a build. The reviewer's
reply 22 gives the words and keeps the states at five: it is "not shown", never "taken", with a reason about the page
(`not shown: this page has no "How cold it gets" section, where it would stand`), and /about/data is to say that
"not shown" has two kinds of reason: the list's entry is one the site does not show, or the page has no place for it.
That is round 315, with round 305's session: the page's side is its, `lists.ts` and /about/data are this session's.
None of this round's seven lists stands in `cold`, and no other spot's section can be absent (the rows of "What it
is" and "Names & registers" stand in lists always drawn; the Life form row and "What it grows on" open themselves;
"Where it grows wild" is always drawn), so no fact of these seven is without a place. The cold line is round 301's
list; how many of its pages have no "How cold it gets" is not counted yet.

The work for the turn is kept on the branch `round-297-turn`, not pushed: the proof, the six words, a fixture read of
ten cards, and the tests of the empty spots (`r305a 1`, `r305b 1` and `2`, `r291d 2` and `3`) asked of the four fixture
pages that take nothing, where the closed list is then the one thing drawn.

**This round's browser specs were run for the first time here** (they waited for the page that imports `lists.css`).
`r291c 1` and `r297c 2` and `3` read a row of "Where it grows wild" as a `dt` and a `dd`; since this round's commit
that made such a row an item of the page's own list, it is a `b` over its words, and the three tests read that.

**One test of round 301's is changed** (`r301a 8`, which holds that a map's own name is escaped where the row is
drawn). It built a row by hand as round 291 had it and read the label with a colon after it. A row now carries its
form, its few words and its credit, and no label is followed by a colon (reply 12, 1c): the test builds the row whole
and reads the label as it is drawn. What it holds is unchanged.

**One script of round 301's is changed** (`scripts/ground/shards.ts`). Its empty count named four ways a name is
matched; this round adds the fifth, by the accepted name, and `svelte-check` refused the file on the two rounds
together (the only error of 3,301 files), and after that for the four counts this round adds to a list's tally
(`notShown`, `quiet`, `byAccepted`, `heldOutside`). The empty count now names each as 0. The maps are read by place:
they match no name by the accepted name, and `groundLoaded` counts a page as taken, none, not matched or not asked
as before, so no figure of round 301 moves. Whether a map's page that is not shown (codes 22 to 24, round 301b's)
is counted in `notShown` is that round's.

**GitHub's first gate on the two rounds (28f5f362) failed on one test, twice: `r87p 7`** (phone and phone-webkit,
shard 2 of 2; every other job passed). It holds that at 320 px no About page is wider than the screen and that the
licences' table on /about/data stacks, and it found the table's head as `.data thead`. This round prints a list
source's table of terms on that page, a second table with a head, so the words named two elements and the test
stopped before it compared anything. The page is as meant: no page was wider than the screen, and the terms table
stacks as the licences' does (a term, then what it says under it). The test now names the licences' table by its
name, and `r297c 5` holds the terms table's phone reading. The cause on this side: `r87p 7` runs only on a phone
and was not among the specs run before the push, which were this round's own. A round that adds to an About page
runs the specs that open that page before its push.

**Two pushes of this branch, and which is the tip** (added in round 327, 18 December 2026). 28f5f362 (21:51 UTC
on 17 December): the gate failed as above. 4b770d3a (22:25 UTC): the mend, GitHub's checks and gate a strict pass
(18 jobs, no retry); it is the tip that went to main with round 298, and it differs from 28f5f362 by `r87p 7`,
`r297c 5` and this record, no file of the site. There was no third push. By the coordinator's word the test was to
hold every table of the page, not the licences' alone; that stricter `r87p 7` was written the same evening, kept
off the branch that had passed, and rides with round 327 (its record says what it was run on).

## Tests

| File | What it proves | On main before this round (`27396b7d`) |
|---|---|---|
| `tests/unit/r297a-list-readers.test.ts` (49) | The seven descriptions, none shown; each row's spot, order, label and credit; each reader on tables written by hand: what is read and what is not, the wording, what is not shown and why, what is not worded, each scope; GloNAF by name and by continent, and every name a row can draw against the site's region pages; what the loader stores; the printed tables and notes | Cannot pass: it imports the readers and tables the round adds. Not run there |
| `tests/unit/r297b-list-order.test.ts` (59) | Order, the five states and their reasons, the mark of a page matched by its accepted name, the open set's licences, the tables and notes on /about/data's rows, the fixture, the spots, a card's rows, the credit, the forms, "Lists asked for this page", "What it grows on", the row's budget, a temperature in both units, no colon after a label, no row without the closed list | Cannot pass: it imports what the round adds. Not run there |
| `tests/unit/r297d-list-interface.test.ts` (11) | The interface commit's test, as it stands with the rows built: the shards' numbers draw nothing; the spots and the card shown in one not drawn; what `listSpots` returns; the UX-4 files | Its first test PASSED on `27396b7d` (run there before the commit); the others import what the commit adds |
| `tests/e2e/r297c-list-order.spec.ts` | On the fixture: rows by their order numbers; two rows of one source with their credits and links; figures that fit at both widths, light and dark; a page with nothing drawn; /about/data's terms, notes and states; a card in a spot not drawn yet is nowhere | Not run in a browser yet, on either tip. 1, 2, 3 and 5 rest on what the round adds; 4 and 6 hold what must stay true |
| `tests/unit/r291a` (24), `r291b`, `tests/e2e/r291c` | What they proved, on the new markup and entries: a row of "Where it grows wild" is a label, a value and a credit in a list; a not-matched or not-asked entry carries its reason; the dormancy words are "(class PD)"; and the name rule for a list that writes no author | pass |

**Checked to fail, one change at a time, on this round's code** (the change made, the file run, the change undone).
After reply 11, 23 changes, each caught by a test: a row drawing every part of its entry; a card shown in a spot not
drawn taken as sound; a link into the site given the source's `rel`; a word inside another taken for that word; "no
entry" said in other words; a held page said as "no entry"; a photograph alone opening "What it grows on"; a spot's
own list left off; the form `under` allowed anywhere; a class put back on each row (the budget); a strict scope not
held; the reason left out of a not-matched entry; a poison class not hiding the uses; "ornamental" alone drawing a
line; five classes of use; six areas; EIVE on a page where the plant is introduced; the first of EIVE's two entries
drawn; Brazil's native-only rule; six vegetation types; "none" for the source's "non-geophyte"; a credit naming
another version than the card's; another word for "Terrícola".

After reply 12 and the rulings, 23 more, run on this commit's code: the looser rule applied to a
list that writes authors; the other row of the words taken as a synonym whatever it is; a page matched by its
accepted name not marked, taken or not shown; the closed list not saying how a page was matched; the mark drawn in
the row; "not shown" with no reason; a not-shown page said as "no entry"; fifteen areas by name; the names not in the
alphabet's order; the continents in Kew's order only; equal continents in the alphabet's order; a region in neither
table counted in Europe; a whole country counted beside its own area; the first credit on a row by continent; a
colon after a line's label; Russia counted in Africa; a country by another name than the site's; an area by a name
that is not its region page's; one reason for every Brazilian page; EIVE's two entries said as a name not matched; a
table of spots sound without the closed list. 22 were caught at once. One was not: no test held that another row of
the words must be a synonym of a species, and `r291a 3` now does (an artificial hybrid of the same words; a third
row Kew places nowhere). The last, the count of accepted species relaxed alone, changes nothing a test can see,
because the next condition refuses a second accepted row too; with both changed at once `r291a 3` fails.

The fixture (`fixtures/lists.json`) holds eight made-up cards: round 291's two; one that stands later in the cards
and earlier on the page; one drawn as figures, with a note; one that draws two rows from one entry, with a link into
the site; and three in spots the page does not draw yet (`life`, `traits`, `cold`), which must stay undrawn. One
page's entries say why a name is not matched and why a row is not shown.

Run for this record, on this commit's code: the unit files r290, r291 and r297 with the house-rule tests and the
About pages' (15 files, 254 passed); svelte-check (0 errors). Not run yet on this commit: the browser specs (they
wait for the species page's import of `lists.css`), the site's build, the full unit suite.

## The trial build on the real files (17 December 2026)

`scripts/list-build.ts` as a trial (nothing uploaded, no card shown), then `scripts/dev/r297-lines.ts` on what it
wrote. The second build of the day, on this commit's code: the read `2026-12-17-7c45b4ac`, 73,372 pages, 257 files,
7,991,581 B of shards, the largest 38,705 B. 29,880 pages draw at least one row (29,039 on the first build, before
the name rule changed).

| Row | Pages that draw it | First build | Of the 1,000 most grown | First build | Heaviest, B |
|---|---:|---:|---:|---:|---:|
| growth-form | 8,796 | 8,425 | 79 | 70 | 169 |
| storage-organ | 2,093 | 1,937 | 74 | 68 | 203 |
| seed-dormancy | 7,570 | 6,936 | 461 | 434 | 275 |
| grin-uses | 4,966 | 4,966 | 435 | 435 | 518 |
| brazil-flora | 5,381 | 5,381 | 79 | 79 | 479 |
| glonaf-naturalised | 10,783 | 10,783 | 907 | 907 | 380 |
| glonaf-invasive | 3,730 | 3,730 | 574 | 574 | 383 |
| eive | 5,677 | 4,794 | 165 | 156 | 596 |

No row is over 600 B on any page. The heaviest page is Typha domingensis, seven rows, 2,466 B (the first build's was
Typha angustifolia at 2,507 B: a long GloNAF row is shorter by continent than by ten names); four pages draw seven
rows and none eight. Every page that draws a row draws the closed list.

**The name rule.** Pages matched by their accepted name, where the words are also a synonym of another species:

| List | Pages | Of them, draw the row | Among the 1,000 most grown | Of them, draw the row |
|---|---:|---:|---:|---:|
| growth-form | 2,164 | 377 | 55 | 9 |
| storage-organ | 258 | 156 | 8 | 6 |
| seed-dormancy | 635 | 635 | 27 | 27 |
| eive | 890 | 886 | 9 | 9 |

58 of the 1,000 most grown are matched that way in at least one list. Those that draw no row are pages the list
gives as free-standing (1,787) or as a non-geophyte (102), or that EIVE holds under two names whose values differ
(4). Under the strict rule 73 of the 1,000 most grown were a page a bare name might have meant and that took nothing
(growth form 60, seed dormancy 38, EIVE 10, storage organ 7, Brazil 2; both pages of a pair counted). What still
takes nothing among them: 8 pages whose name fits two species where the looser rule does not apply, 17 a list has
under a name Kew gives as a synonym, 24 in all. "Name not matched" over every page: growth form 1,194 (2,955 on the
first build), storage organ 148, seed dormancy 245 (1,128), uses 296, Brazil 204, GloNAF 470, EIVE 187 (1,064).

What the real files showed that the tables written by hand did not:

- **GloNAF holds regions that lie in no Kew area** (its code for them begins "000"): 29 whole countries and 16
  regions it draws its own way ("St. Martin (island)", "China incl. Taiwan and Hong Kong", "Russian Far East,
  temperate part, Russia"). The first version said each by GloNAF's label, and the coordinator's read of the five
  pages found the labels raw beside Kew's names. Now: Kew's areas by the names of their pages here; a whole
  country by the site's own name (`GLONAF_COUNTRY`, 29 codes, to the country table of `tdwg-levels.json`), only
  where none of the country's areas is on that row; the 16 others by no name, counted. A row's name of an area is
  the heading of the area's page under /region/, which `r297a 6` holds for every area, letter for letter.
- **"Leeward Is. AB Ant" is not Kew's name of the area** (the reviewer's reply 17; an earlier commit of this round,
  `86269fc5`, said in its message that it is, and that was wrong). Kew's distribution file as the site holds it
  (`wcvp_distribution.csv`, 1,995,338 rows) writes "Leeward Is." on each of its 4,426 rows of LEE. The site names an
  area by its code from its own table (`src/lib/dossier/tdwg3.json`, in the repository's first commit, with the
  areas' boxes), and that table differs from the file's spelling for 15 of 369 codes: LEE, and 14 where Kew has
  since renamed the area ("Turkey" for "Türkiye", "Zaïre" for "DR Congo", "Yugoslavia" for "NW. Balkan Pen.",
  "Czechoslovakia", "Swaziland", "Sudan", "Surinam", "Kirgizistan", "Yakutskiya", "Turkey-in-Europe", "Panama",
  "Gambia, The", "Cocos (Keeling) I.", "C. American Pacific Is."). The region pages, every page's list of native
  areas and these rows all say the table's name. Not changed here: the region pages are not this round's, a name
  is a page's address, and it was put to the coordinator. The test names no area, so the rows follow a heading
  when it is set right.
- **GloNAF's own regions on a short row** (the reviewer's reply 17 read "and 3 more areas" on *Aloe vera* as a list
  cut short; a count that said what they are, in `5f922fc2`, still hid where; reply 18 names them). A row of ten or
  fewer says Kew's areas and the whole countries first, then "; and in GloNAF's own regions: " and those, each kind
  in the alphabet's order: "Aruba, Cuba, Leeward Is. AB Ant, Netherlands Antilles, Puerto Rico; and in GloNAF's own
  regions: China incl. Taiwan and Hong Kong, St. Martin (island), Virgin Islands". Both kinds count toward the ten.
  The names are GloNAF's as the fixed table holds them (`GLONAF_STRETCH`, printed on /about/data); two are said
  without the bracket that lists what the region holds ("Virgin Islands", "French Subantarctic Islands"), as the
  reply's own example has the first. This withdraws the earlier rule that no label of GloNAF's stands on a row. A
  region the table does not hold is counted and not named ("and 1 of GloNAF's regions the tables do not name"); the
  real file holds none. A row with a region of GloNAF's own at its longest is 77 B longer than before
  (`r297b 12`).
- **Flora e Funga do Brasil's file holds 16 substrate terms; the table has words for nine.** The seven with none are
  terms of mosses, fungi and lichens, and no page here holds one (the build counted no page as matched and not
  worded for this source). All 24 vegetation types have words.
- **Its origin field is "Nativa", "Exótica" or empty.** 1,246 pages are of a species whose field is empty: the
  closed list says "the list does not say whether it is native to Brazil" (rule 2). 2,983 are given as not native,
  and 4 as native with no substrate or vegetation.
- **87 pages are "name not matched" for GloNAF with no reason given**: beside a name of its list that the name rule
  does not take as a species (below species rank, not a species name, or one Kew gives no species). The closed list
  says "name not matched" and no more.

The five pages the owner and the reviewer read are the first build's, named again for the second so the two files
can be set side by side: Bougainvillea glabra, Narcissus pseudonarcissus, Aloe vera, Typha domingensis and Typha
angustifolia. They were picked by a rule on the first build (`--pick n`: the pages that between them draw every row
some page draws, the more grown first; then the much-grown pages whose closed list says the most states no page
chosen says; the page of most rows and the heaviest). They went to both as a file outside the repository.

## Not done

- No card is shown, no shard is built for upload, nothing is deployed.
- The spots `life`, `traits`, `cold`, `names`, `ground` and `asked` on the species page: another session's round.
  `LIST_SECTIONS`' six words, and the test that holds the table to `sectionsSound`, come with the rebase onto it.
- The glossary's term for seed dormancy. Its text went to the reviewer first, as reply 12 asked, and reply 16 (part
  5) accepted it as drafted, linked to the list's note on the data page. It says "The page shows the class", so it
  is added in the push that shows the row, not before (rule 5).
- GRIN's common names into the search: the next round.

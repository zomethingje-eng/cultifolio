# Round 327: the narrow turn

18 December 2026. The coordinator's ruling of that day. No card is shown by this round, so a reader sees nothing
from it; it is the ground the four mapped-ground cards' rounds (323 to 326) and the seven lists' cards stand on.

The branch stands on round 321 (39b12440, which is main's 716eed64 and one commit), by the coordinator's word: on
main `r80u offline 2`'s limit is still under 272 and a cold front-page cache takes its count to 274 or more, so a
push on bare main can fail GitHub's gate on timing alone. Round 321 sets the limit under 285.

## What was missing, and what was not

A list source's card names the spot of the species page its row stands in. `LIST_SECTIONS` (src/lib/dossier/lists.ts)
holds a word for each spot, "drawn" or "not yet drawn", and a card marked shown in a spot not yet drawn is a fault:
the loader refuses it and no page or About page names it. On main (716eed64) the table said that only `what` and
`wild` were drawn.

It was read on 18 December that the species page had nowhere to draw "Lists asked for this page", so that the
first card shown would need the page changed. That was wrong, and the coordinator checked it against main: round 305
put every spot on the page, the closed list at the foot of "The record" among them (`details#lists-asked`), each
empty and drawing nothing until its markup arrives. What was missing was the table's word for six spots. Round 305
left the words alone on purpose: a word changes when a served page has been seen with the spot filled, and that
proof (`tests/e2e/r297s-spots-filled.spec.ts`) was written after it and never reached main.

## What changed

- `src/lib/dossier/lists.ts`: `LIST_SECTIONS` reads "drawn" for `life`, `traits`, `names`, `asked` and `ground`.
  `cold` stays "not yet drawn" (below). The line is DATA-1's alone by the coordinator's ruling: a round that shows a
  card changes the card's `shown` and never a word of that table.
- `fixtures/lists.json`: five made-up cards, one for each spot the fixture did not reach (a life form, a storage
  organ, a soil temperature, common names, a substrate), so the fixture site draws every spot. The soil card stands
  in `cold` and is therefore a fault today: in no row, in no line of the closed list, on no About page.
- `tests/e2e/r297s-spots-filled.spec.ts`: the proof. On the fixture site's served pages the Life form row, the
  traits, "Names & registers" and "What it grows on" each hold their card's row where the design puts it, the closed
  list is at the foot of "The record", closed, with a line for each of the nine cards, and the cold card is nowhere.
- `src/lib/dossier/list-cards.ts`: two comments that named spots the page did not draw.
- No file of the species page is touched (`src/routes/species/[slug]/`), nor `rounds.ts`: there is nothing for the
  readers' list of changes to say.

## Why `cold` waits

"How cold it gets" is the one section a species page may lack: it is drawn where the page has a habitat climate
(`climate.status` is "ok": its daily extremes, or the reason it has no zone) and not otherwise. The other spots
stand in sections every page draws, or open their own ("What it grows on", the Life form row). With `cold` drawn
today, a page with a soil-temperature fact and no such section would draw nothing and its closed list would say
"taken". The owner's ruling A of 17 December is that "taken" means the row is on the page.

So this round writes the list's side of the answer (the reviewer's reply 22, round 315's half that is DATA-1's) and
leaves the word unturned until the page's side is in:

- `ListPage.homes` (lists.ts): the page says which sections it draws; absent or true, it draws them.
- Where a section is not drawn, `listSpots` puts nothing in that spot, and the closed list's line reads
  `not shown: this page has no "How cold it gets" section, where it would stand`. The section's words come from one
  table (`LIST_NO_HOME`). The states stay five; a source with a row in each of two sections, one of them drawn,
  stays "taken".
- /about/data's paragraph on the five states says "not shown" has two kinds of reason (the list's entry is one the
  site does not show; or the page lacks the section the fact would stand in) only once such a spot is drawn. Its
  load reads that from the table (`listsNoHome`), so today the sentence is as it was (rule 5).

Still to come, in round 315 with session 1, which owns the species page's files: one rule for whether "How cold it
gets" is drawn, read by the page's `{#if}` and by its loader's `homes`; a spec over every fixture page; the served
proof; then the word for `cold`, turned by DATA-1. The reader's-unit test of the cold line (°C and °F in one row)
is kept on the branch `round-297-turn` (6b13d053) for that round.

**The cold count** (the coordinator asked for it before round 315 builds the cold side): of the pages whose tally
holds a soil-temperature fact, how many have no "How cold it gets". See "Checked".

## A reader sees nothing, and how that is held

Every card of the site is `shown: false` (twelve: eight in `list-cards.ts`, four in `list-cards-ux4.ts`), and a card
not shown is in no row and no line whatever the table says. `tests/unit/r327a-no-card-shown.test.ts`:

1. The species page's own server load, on each of the five fixture pages, with a read that names every card of the
   site and holds words for the page under each: equal in every byte to its load with no read at all. No row, no
   closed list, no "What it grows on". The comparison can see a difference: with the same cards marked shown the
   load differs, the closed list has a line for each card in a drawn spot (eleven), and none for the soil card.
   The test takes each card as not shown, so it stays this round's claim after a later round shows one (the
   mapped-rock session's note); beside it, a card the site does show must be sound, in a spot the page draws.
2. The page mounted on that load has no `details#lists-asked`, no row of a list and no "What it grows on".
3. /about/data's sentence, mounted both ways (one kind of reason today; two once such a spot is drawn).

`r291d` (the page as it was) and `r305a 1` (an empty spot adds no key) hold the same from their sides.

**The offline install:** the round adds no module, route or asset, and no file to the install's list. The count,
from `offlineBuild` on this round's build, is in "Checked".

## What rides with it

- **`r87p 7`, stricter** (tests/e2e/r87p-pages.spec.ts): at 320 px every table of /about/data stacks, not the
  licences' alone (the coordinator's word on round 297's gate failure). It was written on 17 December and kept off
  the branch that had passed. `docs/REVIEW-ROUND-297.md` is corrected: two pushes of that branch, 4b770d3a the tip.
- **Reply 23's check** (tests/unit/r297a-list-readers.test.ts): EIVE's row stands under "Where it is recorded", and
  a page with no wild range must never draw it. EIVE's scope is a native area in Europe, so a page with no native
  area is never asked, whatever it holds as introduced; the test holds that on a made page and over every fixture
  page (six of them, none without a native area, which the test counts). The build's read-back holds it for the
  corpus when the card's round runs; a page found there would be a fault to report, not a row to hide.
- **Source 1 is closed** (Mota et al. 2016, the gypsophytes' checklist). The article was fetched on 18 December 2026
  by the owner's yes and read whole: it holds no checklist (five tables, none a list of gypsophytes; twelve species
  marked gypsophile, "tentative"). The owner closed the source the same day. No card, fixture, test or About page
  ever carried a line of it; one comment in `scripts/dev/r290-data1-sources.ts` now says so.

## Tests

| File | What it proves |
| --- | --- |
| `tests/unit/r327a-no-card-shown.test.ts` | New. No reader change with no card shown; /about/data's sentence both ways |
| `tests/unit/r297b-list-order.test.ts` | The table's words (every spot but `cold`); group 17, new: a fact whose section the page does not draw |
| `tests/unit/r297a-list-readers.test.ts` | Reply 23: no page without a native area is asked by EIVE |
| `tests/unit/r297d`, `r291b`, `r291d`, `r305a`, `r69p-disclosure-list` | The fixture's nine sound cards; the closed list reached on a species page |
| `tests/e2e/r297s-spots-filled.spec.ts` | New on main. Each spot filled on a served page; the cold card nowhere |
| `tests/e2e/r297c`, `r291c`, `r305b` | The fixture pages with the closed list and the new rows |
| `tests/e2e/r87p-pages.spec.ts` | `r87p 7` over every table of /about/data |
| `tests/e2e/helpers/disclosure-list.ts` | `details#lists-asked` is on the list as a disclosure a fixture page reaches |

## Checked

- **The cold count: 0 of 38,023.** 18 December 2026, 05:15 UTC, read-only under the PC lease. The ground fill's
  tally of 17 December holds a soil-temperature figure for 38,023 pages (of 38,069 tallied; 46 hold none), the
  fill's own figure. Each of those pages' built files was opened: every one has a habitat climate, so every one
  draws "How cold it gets". No page would lose the line. 35,762 of them have the section's four figures; 2,261 have
  the section with the reason the page has no zone and no figures (the weather cell set aside for its height on
  1,482, for the sea on 779), where the line would stand under that sentence.

- **Two house rules broken by the first commit, mended before this round's own run.** The mapped-rock session ran
  the whole unit suite on round 323's tree, which carries this round, and two tests failed that are this round's:
  `r63h-engines` (r297s 4 reads layout-shift entries, Chromium's alone, and was not marked so: now `chromiumOnly`
  with its reason) and `r87p about 4` (/about/data's sentence on "not shown" read as over sixty words, both branches
  of the `{#if}` being read as one text: each branch now ends its own sentence). The rest of that suite passed.

- **The runs before the push, all on 955775bf** (18 December 2026, on the PC under its lease, each hold under ten
  minutes; specs at the gate's counts: 2 workers in Chromium and phone, 1 in WebKit and in Firefox):
  - The round's own and changed unit tests with `r87p-about` and `r63h-engines` (07:59 UTC): 13 files, 301 passed,
    1 skipped. The house-rule tests alone: 29 of 29.
  - svelte-check (08:45 UTC): 0 errors, 7 warnings, none in a file of this round's (YearPanel, Late, a plant's page).
  - The whole unit suite (08:45 to 08:50 UTC): 896 files passed, 1 skipped; 9,864 tests passed, 12 skipped.
  - The six changed specs (r297s, r297c, r291c, r305b, r87p-pages, r69p-disclosure), which hold the 25 items not
    run since their fixes: Chromium and phone 106 of 106; WebKit and phone-WebKit 102 of 102 (r297s 4 is
    Chromium's); Firefox with the budget specs, below.
  - The other 138 specs that open a species page, Chromium and phone, in three holds (08:11 to 08:28 UTC): 907
    passed, 4 skipped, 1 failed. The failure is `r67v V10` in Chromium, both tries, a shift of 0.0145 on the
    catalogue for a returning visitor: the figure and the page of docs/GATE-FAILURES.md's row of 17 December on
    round 309's branch (a fixture photograph asked of the real image host, whose 404 after the first paint removes
    the credit; main's code, mended by round 309). Not this round's: nothing the catalogue reads is changed here
    (`lists.ts` is read by the species page's load and /about/data's alone). Not rerun on the base here.
  - BUDGET_SPECS (eight files): Chromium and phone 64 of 64; WebKit and phone-WebKit 51 of 51; Firefox, with the
    six changed specs, 92 of 92 (08:38 to 08:44 UTC).
  - No pass in any run was on a retry. The two faults known on the PC (`r85u A16f` in phone, `r80u offline 2`) did
    not show: A16f passed, and the install asked 265 files in WebKit and 274 in phone-WebKit against 285.
- **The offline install: 259 files listed, none added.** `offlineBuild` on this round's build (955775bf, the
  build the specs ran on) lists 259 build files, and the species page's 20 more. Round 321's record gives 259 for
  main at 716eed64, and round 321 changes no file of the build. The base was not built again here.
- **The 323a commits** (the read's name carries the tally's hash; a read is never written over), which the
  mapped-rock session carries in round 323 and are not in this branch: `r291a` 27 of 27 on round-323a (08:01 UTC).

- **GitHub's first gate (a5168708, run 50261191934): not a pass, by one retry-pass.** The checks run passed, and 15
  of the gate's 16 jobs. In chromium 1/4, `r207b 1` (the collection's own fields) ran out of its 30 s before its
  first Add's wait could end and passed on the retry; the other 335 tests of the shard passed. The cause is not
  found. It is taken as a second sighting of the runner fault of 17 December (docs/GATE-FAILURES.md, with the
  grounds): over 20 s gone before the Add, the shard's own time normal, and this round changing nothing the test
  reads. On the PC, on a5168708, the test passed 20 times of 20 in Chromium at the gate's two workers with no
  retries (09:38 UTC, 1.1 min). The mend for that fault is round 330. This commit adds the row and is pushed once
  more; nothing but the two docs changes.

What has not been checked here: the second gate on GitHub (the gate of record), and the real corpus's pages in a
served build with a list read in the bucket, which waits for the first card's round.

## Not yet

- Round 315's other half (session 1) and the word for `cold`.
- The first card shown (the ultramafic ground, the first of rounds 323 to 326) is where "Lists asked for this page"
  first appears on every page, and where the page's bytes are measured against its budget.
- The species page's first download against 296,960 B: owed since round 297, measured with the first card's round.

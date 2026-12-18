# Round 309: the day each habitat figure was read (the reviewer's reply 15), and "A few to start with" shows the wild photograph

Origin: the reviewer's reply 13, part 3. The front page matches board 26, with one change, the owner's to make by D28's rule: "A few to start with" prefers a wild photograph, as the hero and the pair do. A species with none keeps what it has.

The coordinator approved the plan on 17 December 2026 with four conditions. Round 271's two open points need no change: the live page (390b0262) already keeps "no analytics" in the My plants sentence and says "not in its page's figures" for a pair's empty cell.

## What changed

- **`src/lib/ui/ref/lead-figure.ts`.**
  - `frontPickOf(d, pin)` is the front page's rule, taken out of `frontPhotoOf` unchanged: the pinned photograph, else the wild ones ranked by heroOf's rules, else none.
  - `frontPhotoOf` now picks through `frontPickOf`.
  - `frontTileOf(tile, d, pin)` gives a tile the picked photograph's thumb and its own credit (`tileCreditOf`). Where there is no pick, the tile is returned as the index made it.
- **`src/routes/+page.server.ts`.** The day's six pages are read together (`Promise.all` through `readLead`) on every address that draws the strip, and each tile goes through `frontTileOf`. A page that cannot be read keeps its tile.
- **`/about/how#starters`** states the tiles' photograph rule.
- **`/changes`** has an entry for round 309.

## The four conditions

1. **The cost, measured (pending the PC).**
   - The bare `/` is a held page (`src/hooks.server.ts`, HELD_PAGES). One rendered copy per key is held 60 s in each data centre's cache, so the six reads are paid on a render, not on every visitor.
   - The front page's server time: its "before" from the live site ("The cost of the sheet's change", below); the "after" on the live site after the index step that writes `rd` (the coordinator's, 17 December).
2. **The size asked exists.**
   - The tile asks the strip's `small` copy (`photoAt(thumb, 'small')`, as plain copies through `imgUrl`), never a `q80/` copy.
   - `pageWanted` asks the `small` of every showable photograph, so a wild photograph that is not its page's lead has it.
   - r109a's count of the places that ask a photograph at a size is unchanged at photoAt 16, since the tile's call is the strip's own; its note records round 309.
   - The live HEAD check: all 42 of the week's tile addresses answer 200 on img.cultifolio.com (17 December, 16:40 UTC; a HEAD with no header of the owner's, from `scripts/dev/starters-wild.ts --head`).
3. **The credit and the alt follow the photograph.**
   - The credit line under a tile is the shown photograph's (`tileCreditOf` of the pick). A photograph whose credit cannot be said short leaves no old credit behind.
   - The tile's image is decorative (`alt=""`), since the link names the species, so no alt names a photograph.
4. **The test.**
   - r309a covers the fixture corpus's starters over a week, and the edges: one wild photograph, as Kroenleinia grusonii has (1 of its 29 showable); none (the tile kept); and a credit that cannot be said.
   - The week's 42 come from `scripts/dev/starters-wild.ts` against the live corpus; its output goes below.

## The week's 42 on the live corpus

Read on 17 December from starters.json and each page's record:

| Door | Today's tile | Seven of the door's picks |
|---|---|---|
| Cacti | Carnegiea gigantea | all gain a wild photograph |
| Mesembs | Mesembryanthemum cordifolium | all gain |
| Orchids | Arundina graminifolia | all gain |
| Bulbs | Tulipa gesneriana | all gain |
| Carnivorous plants | Dionaea muscipula | 6 gain; Nepenthes mirabilis already shows a wild photograph |
| Aroids | Epipremnum aureum | 6 gain; Zamioculcas zamiifolia already shows a wild photograph |

In all: 40 gain a wild photograph and 2 already show one. None keeps a cultivated photograph, since every page holds at least one wild photograph; Kroenleinia grusonii's single wild photograph is the edge.

The script's own output, with the HEAD answers (`node --import tsx scripts/dev/starters-wild.ts --root <the corpus> --head`, 17 December, 16:40 UTC):

```
﻿== Cacti
Carnegiea gigantea (today) | gains a wild photograph | wild 34 of 71 | shown 132912289 | credit "CC BY, Nick Block" | HEAD 200
Kroenleinia grusonii | gains a wild photograph | wild 1 of 29 | shown 451271761 | credit "CC BY, Kevin Faccenda" | HEAD 200
Opuntia ficus-indica | gains a wild photograph | wild 77 of 120 | shown 469728818 | credit "CC0, Zoltán Stekkelpak" | HEAD 200
Opuntia microdasys | gains a wild photograph | wild 58 of 98 | shown 119106438 | credit "CC BY-SA, Andrew Hankey" | HEAD 200
Schlumbergera truncata | gains a wild photograph | wild 38 of 52 | shown 670665349 | credit "CC BY, Pablo Cauã da Silva Toledo" | HEAD 200
Selenicereus undatus | gains a wild photograph | wild 57 of 100 | shown 66325186 | credit "CC BY-SA, Oscar Alejandro Morales Juárez" | HEAD 200
Austrocylindropuntia subulata | gains a wild photograph | wild 43 of 82 | shown 620678954 | credit "CC BY, zebedeugalinha" | HEAD 200
== Mesembs
Mesembryanthemum cordifolium (today) | gains a wild photograph | wild 48 of 90 | shown 353505157 | credit "CC BY-SA, James K. Douch" | HEAD 200
Delosperma cooperi | gains a wild photograph | wild 79 of 104 | shown 293407220 | credit "CC BY, Eleftherios Katsillis" | HEAD 200
Lampranthus spectabilis | gains a wild photograph | wild 69 of 78 | shown 626072767 | credit "CC BY-SA, Nicola van Berkel" | HEAD 200
Carpobrotus edulis | gains a wild photograph | wild 46 of 97 | shown 735982104 | credit "CC BY-SA, Tony Rebelo" | HEAD 200
Drosanthemum floribundum | gains a wild photograph | wild 41 of 82 | shown 392284829 | credit "CC BY, Jenny Saito" | HEAD 200
Malephora crocea | gains a wild photograph | wild 43 of 72 | shown 35894023 | credit "CC BY, Sula Vanderplank" | HEAD 200
Carpobrotus acinaciformis | gains a wild photograph | wild 39 of 83 | shown 482282711 | credit "CC BY, zebedeugalinha" | HEAD 200
== Orchids
Arundina graminifolia (today) | gains a wild photograph | wild 45 of 88 | shown 624408990 | credit "CC0, Светлана Царахова" | HEAD 200
Dendrobium nobile | gains a wild photograph | wild 31 of 56 | shown 652750982 | credit "CC BY, Ramesh Shenai" | HEAD 200
Spathoglottis plicata | gains a wild photograph | wild 44 of 74 | shown 3836701 | credit "CC BY, John Barkla" | HEAD 200
Epidendrum radicans | gains a wild photograph | wild 46 of 97 | shown 336779487 | credit "CC BY, Josiah Londerée" | HEAD 200
Bletilla striata | gains a wild photograph | wild 25 of 55 | shown 460336817 | credit "CC BY, Timur Kalininsky" | HEAD 200
Vanilla planifolia | gains a wild photograph | wild 46 of 88 | shown 348337216 | credit "CC BY, Kevin Faccenda" | HEAD 200
Calanthe tankervilleae | gains a wild photograph | wild 46 of 83 | shown 733524080 | credit "CC0, Damien Wallace" | HEAD 200
== Bulbs
Tulipa gesneriana (today) | gains a wild photograph | wild 59 of 97 | shown 38071897 | credit "CC BY, Rebecca Ray" | HEAD 200
Agapanthus praecox | gains a wild photograph | wild 45 of 82 | shown 458437486 | credit "CC BY, zebedeugalinha" | HEAD 200
Narcissus pseudonarcissus | gains a wild photograph | wild 75 of 121 | shown 623370227 | credit "CC BY, jamie-aa" | HEAD 200
Iris × germanica | gains a wild photograph | wild 49 of 90 | shown 117125041 | credit "CC BY, Todd Boland" | HEAD 200
Clivia miniata | gains a wild photograph | wild 43 of 80 | shown 499745174 | credit "CC BY, Robin White" | HEAD 200
Dietes bicolor | gains a wild photograph | wild 39 of 79 | shown 58801991 | credit "CC BY-SA, Tony Rebelo" | HEAD 200
Dietes grandiflora | gains a wild photograph | wild 43 of 80 | shown 471751654 | credit "CC BY-SA, James K. Douch" | HEAD 200
== Carnivorous plants
Dionaea muscipula (today) | gains a wild photograph | wild 64 of 102 | shown 432274864 | credit "CC0, Chris Wyse" | HEAD 200
Sarracenia leucophylla | gains a wild photograph | wild 39 of 78 | shown 44060768 | credit "CC BY, Daniel McClosky" | HEAD 200
Sarracenia purpurea | gains a wild photograph | wild 52 of 93 | shown 707036 | credit "CC BY, Aaron Carlson" | HEAD 200
Drosera capensis | gains a wild photograph | wild 57 of 89 | shown 207582055 | credit "CC0, Zoltán Stekkelpak" | HEAD 200
Sarracenia flava | gains a wild photograph | wild 83 of 127 | shown 65496526 | credit "CC BY, Alpha Wolf" | HEAD 200
Utricularia gibba | gains a wild photograph | wild 81 of 133 | shown 318967745 | credit "CC BY, Michelle W. （鍾偉瑋）" | HEAD 200
Nepenthes mirabilis | already wild | wild 65 of 91 | shown 453452700 | credit "CC BY, Gerard Chartier" | HEAD 200
== Aroids
Epipremnum aureum (today) | gains a wild photograph | wild 35 of 83 | shown 197976074 | credit "CC BY, Tyler Bishop" | HEAD 200
Anthurium andraeanum | gains a wild photograph | wild 44 of 79 | shown 498051243 | credit "CC BY, Diogo Luiz" | HEAD 200
Monstera deliciosa | gains a wild photograph | wild 44 of 84 | shown 736243904 | credit "CC BY, zebedeugalinha" | HEAD 200
Spathiphyllum wallisii | gains a wild photograph | wild 32 of 58 | shown 26772758 | credit "CC BY, GERMAN LEONEL SARMIENTO CRUZ" | HEAD 200
Caladium bicolor | gains a wild photograph | wild 28 of 64 | shown 134719600 | credit "CC BY, Helio Lourencini" | HEAD 200
Zantedeschia aethiopica | gains a wild photograph | wild 40 of 80 | shown 750825880 | credit "CC BY, zebedeugalinha" | HEAD 200
Zamioculcas zamiifolia | already wild | wild 17 of 30 | shown 669797626 | credit "CC BY-SA, Tony Rebelo" | HEAD 200

40 gain a wild photograph, 2 already wild, 0 kept; 0 addresses not answering 200
```

## Tests

`tests/unit/r309a-starter-wild.test.ts`. On 3073e80f it fails at its import, because `frontTileOf` and `frontPickOf` do not exist there. There, the tiles took the index's thumb: a cultivated photograph on all six of 17 December's tiles and on 40 of the week's 42.

# Part 2: the reviewer's reply 15 (rule 1: from where and of what day)

The reviewer checked, on the live site, two pages: `/compare?s=astrophytum-asterias,copiapoa-cinerea` and the front page.
- Compare named each figure's source and never its day.
- The front page's pair showed five figures with neither a source nor a day, under the words "Each figure from its species page, with its source."
- The pair said 1.3 °C for the coldest night of a typical year. The Compare page it links to had no such row: its cold row was the cold floor, 3.7 °C.

The coordinator joined the reply to this round on 17 December, so the front page is gated once.

## The reading (the coordinator's, 17 December)

The unit is the page, not the section. A page passes if it says, once and findably, each source's day for every habitat figure it shows. There is no source-and-day line in each section, and none in the meta description.

## What changed

- **`src/lib/ui/ref/source-line.ts`** (new):
  - `sourceLineOf(src)` reads the six cards' fields (`sixPropsOf(d).src`): each source to its first comma, and the days from the record of sources.
  - `sourceLineText` writes the line. It ends with the day once where all the days agree ("… · read 30 November 2026", the hero card's model line). Where they differ, each source carries its own day.
  - `sourceLinesOf` takes several species: one line where theirs are the same text, else one line per species, named.
  - `readWords(from, to)` writes a single day or round 311's span ("read between 19 October and 17 December 2026").
  - `READ_DAY` reads back a single day, the six panels' ISO day, or a span.
- **The hero card** draws its line from `sourceLineText(sourceLineOf(…))` instead of its own copy. Two small changes come with it:
  - NASA POWER is named only where extremes are shown.
  - A NASA POWER read on another day than CHELSA's now says its own day, where the copy said one day for both.
- **The front page's pair:**
  - A source line under its five rows (`.pairsrc`, from `sourceLinesOf`).
  - Its foot is now "Each figure from its species page."
  - The five rows come from one list, `PAIR_ROWS` in `src/lib/ui/front-pair.ts`: label, class, cell and note.
  - A side carries the six's `src`.
- **/compare:**
  - The pair's five rows, from `PAIR_ROWS`, in the same words and figures (`pairSide` over each column's `sixPropsOf`), drawn after its own rows and before "The year".
  - Under the table, one source line, or one per species where they differ (`.cmpsrc`).
- **A plant's record and its payoff:**
  - A species' sheet (`src/lib/dossier/sheet.ts`) now carries `src`: the sources to their first comma, and the climate's and the extremes' days read.
  - The record draws one line under "How it compares" (`#habitat-src`). The month card's CHELSA line ends with the climate's day.
  - The payoff after "Add one to my plants" gives the day of the figure it sets beside the space (`#payoff-read`): NASA POWER's for the cold floor, the climate's otherwise.
  - A sheet built before has no `src`. Until the index step writes the sheets again, a live record says exactly: "The habitat's figures: CHELSA and NASA POWER; its species page says the day each was read." ("CHELSA" alone where the sheet holds no extremes; "its species page" links to the six cards, which give each source's day). It claims no day, and the payoff draws no day line. r309c 4 holds this form on sheets served without `src`.
- **`src/lib/ui/ref/habitat-pages.ts`** (new): every page that shows a habitat figure, each marked 'held', 'not yet' or 'no figure', as LIST_SECTIONS marks its spots.
- **/about/how#pair** says what the pair shows, its line of sources and days, and that Compare holds its five rows.

### The cost of the sheet's change

- The sheets are written by the index step (`sheetBuckets` in `scripts/build-dossiers.ts`). Live, a plant's record has the line only after the next index step (index, img, upload) writes the buckets again. That step is the coordinator's, named as its own step, run once round 309 is live; tonight's index step for round 312 comes before 309 and does not carry `src`.
- Until then the record names the sources and links to the species page for the day.
- The fixture corpus derives its sheets from the dossiers, so the tests see the line now.
- The size is about 150 bytes raw per species before compression. The fields are the same few strings on every sheet, so they compress to little.
- **Measured (18 December, read-only, the live corpus's 73,372 entries, the products built twice in memory with this round's `buildProducts`; nothing written):** sheets/* raw 126,311,995 to 136,136,907 B (+7.78%), gzip 27,602,633 to 27,975,158 B (+1.35%); one bucket's sheet, gzip, median 107,678 to 109,061 B, largest 125,421 to 126,987 B (+1,566 B). The coordinator's bounds (6% gzip, 2 KB a bucket) hold. The two days alone would save 204,251 B of the 372,525 B gzip added. The sheets name only three sources (CHELSA V2.1 1981–2010 climatology, ETOPO 2022, NASA POWER (MERRA-2) daily 1981–2024): whether a one-letter code table takes most of it back is on round 319's list.
- **The front page's "before"** (live, read-only, 20 requests, 18 December 00:17 UTC, 119,499 B each): 17 held, first byte median 0.29 s (0.19 to 0.71 s); 3 rendered, 1.97, 1.58 and 1.59 s. The "after" is taken on the live site once the index step that writes `rd` has run after the train's deploy (the coordinator's). The Worker's parse is checked by the deploy's cpu_ms line.

## The species page (the test, not new lines)

Every habitat figure on a species page is from CHELSA, NASA POWER or ETOPO, and the six cards' panels say each one's day:
- the cold card: NASA POWER's, or CHELSA's where no cold floor is read
- the heat card: CHELSA's, and NASA POWER's with its 99th percentile
- rain, light, season: CHELSA's
- the ground: ETOPO's, on the climate's day

Checked case by case:
- **The coarse climate** is CHELSA read as areas, on the same day.
- **CHELSA's extra measures** (humidity, vapour pressure deficit, wind, cloud) are in the climate's months, on the same day.
- **The Parents table** gives each parent's own day ("Derived <day> for <name>'s page").

No source's figure lacked a day, so the species page needs no new line. The test (r309c 2) holds it: every panel's source line has a day read, and the page states the record of sources' day for the climate.

**Today**'s sentence "each species page says the day its figures were read" stays. It is true of the page, and the species entry of the list holds it.

## The share card

The og:image is the lead photograph, or the site's fixed og.png, with no figure drawn. Its description is the meta description, which names NASA POWER and CHELSA. The page it opens says the day. Marked 'no figure' in the list.

## Not yet: round 311 (the owner's D52, 17 December)

These pages show habitat figures without their day. Each gets one line: the sources by name, the span of days read, and "each species page says its own day". Each is marked 'not yet' in the list, never dropped:
- Today
- Frost plants
- the search rows' rain and season
- labels' care line
- the browse, family, genus, group and region views
- the similar-habitat tiles
- the growers' habitat tiles
- the genus print sheet

The genus print sheet prints, as its last source line, "The figures as the reference built on <day> holds them." That day is the reference's build day (`builtWords`, src/lib/browse/sources.ts), not the day the climate was read. Round 311 prints the day read.

# Round 305's two layout points (the reviewer's reply 16, part 4)

1. **"What it grows on"** is a section of its own: `<Fold id="s-ground">` in its own `section.sband`, after "Where it grows wild".
   - It is drawn as that section is: a Fold with a closed line (`data.ground.closed`) and no `row`.
   - Under 700 px it is a closed line on a phone. From 700 px it is open, so it is open at 900 px. It is not one of the six lower rows.
   - Read from the code on 3073e80f; no change was needed.
2. **The fact list's balanced columns** (`dl.whatlist`):
   - The list flows in CSS columns: `columns: 2 18rem` at 860 px with no summary, and `columns: 2 12rem` from 900 px in the right column. So it reads down the left column, then down the right.
   - Each row is a div with `break-inside: avoid`, global, so it covers the server-drawn ecoregion row and the list sources' rows too.
   - No test held it. r309d now does: at 860, 1,000 and 1,280 px, with one, two and three rows added, each row's dt and dd are in one column, the rows read down then across, and there are two columns at most.

## Tests (part 2)

- `tests/unit/r309b-day-read.test.ts`: the line, the reader, the list of pages, the five rows from one list, and the sheet's sources.
- `tests/e2e/r309c-day-read.spec.ts`:
  - the hero, the pair and Compare (including the pair's five rows found on Compare with the same figures)
  - the species page
  - a plant's record and its payoff
- `tests/e2e/r309d-fact-columns.spec.ts`: round 305's columns.
- Each file says what failed on 3073e80f.

## The first run, after the rebase onto 3f5bea0e (17 December, evening)

- svelte-check found 4 errors in 309's code. In `AddedPayoff.svelte`, `readOn` read `line` before `line` was declared; the two are now in order.
- The unit suite found:
  - **A real fault.** On the front page's pair and on Compare, a line named for a species was written `<i>{l.name}</i>: {/if}`. Svelte drops a space at a block's edge, so it read "Copiapoa cinerea:CHELSA…". The space is now explicit (`{' '}`). r241a found it.
  - **Tests that read code.** r309a 3 (the tile's empty alt and its credit) and 4 (the server's one `Promise.all`), and four lines of r309b (the pair's and Compare's lines, the record's and the payoff's), read the source for code. The house rule (r85q-source-text) allows no new ones.
    - The pair's, Compare's, the record's and the payoff's lines are already held as served by r309c 1 and 3.
    - The tile's empty alt and its credit are now r309c 5, on the served front page.
    - That the server asks the six pages together is left to the front page's cost measurement.
  - **Words over the changelog's limits.** The reader line was 31 words (limit 24) and the tiles' line 44 (limit 40). Both are shortened.

## The whole spec run, and r67v V10 (17 December, 22:18 to 23:40 UTC; the coordinator's D85, folded here)

- **The whole spec run on 7629c924** (Chromium and phone, 1687 tests, 21.9 min): 1669 passed, 16 skipped, 2 failed, each on its try and its retry.
- **r271b 4 (the round's own words).** The pair's foot no longer says "with its source": round 309 put the sources and days on their own line above it. The spec now reads the new foot, and that the sources line stands there.
- **r67v V10 (CLS 0.0145 against 0.01, /?by=genus, a returning visitor at 390 px): main's, found and mended here.**
  - V10 now keeps each shift with its node and its box before and after, and says them when it fails. Its log named the mover: "0.0145 at 887 ms: table.trail y 558->515".
  - The fixture's photographs are not on img.cultifolio.com, which answers 404. On that failure the lead's placeholder took the photograph's own room, but its credit was removed (`.leadph figcaption.gone { display: none }`), so everything under it rose 43 px.
  - It happened only where the 404 came after the first paint: on this PC tonight, alone (3 of 3) or in a whole run. It did not happen on GitHub's runners on 8740ea1b, nor with the request aborted at once. Round 316's run, with neither 309 nor 311, failed it the same way.
  - The front page did the same twice: the hero's credit (`{#if … !failedPh.has('hero')}`) and the pair's credit line were removed on failure, and the next section rose 43 px at 390 and 1280.
  - **The reader's side:** on a slow line, a photograph that fails no longer moves the page. Each credit is drawn and, on failure, hidden with its room kept (`visibility: hidden`), as the tiles' credits have been since round 67. The pair's line hides each failed photograph's credit, and is hidden whole when every photograph failed.
  - A figure whose photograph the server knows is absent draws no caption at all, as before. Only a failure heard on the client keeps an empty room.
  - **r309e (new):** the photographs are answered by the test itself, never the real host: held until the page is quiet, then refused with a 404. The boxes under the figure must not move. Each credit must be computed hidden, and the accessibility tree must hold none of their words and no empty caption (the reviewer's reply 27). It runs on /?by=genus and / at 390 and 1280.
    - With the mend out, it FAILED on /?by=genus at 390 (the trail and everything under it, 558 to 515) and on / at 390 (the hero's credit gone, the next section 1251 to 1208). Run 23:30 UTC.
    - With the mend, 8 of 8 in Chromium and Firefox (23:37 UTC), before the accessibility checks were added.
    - **The accessibility checks (the reviewer's reply 27) found one more (18 December, 01:10 UTC):** on /?by=genus at 390 and 1280 in Chromium, the failed lead's figure was still named "In cultivation. (c) grower0, CC BY, via iNaturalist, credit read 20 September 2026". A figure is named by its figcaption even when the caption is hidden or aria-hidden, as a label is (Chromium's tree and Playwright's alike). A failed lead's credit is now a plain block (`.leadcap`), not a figcaption, kept hidden and aria-hidden, with its room.
    - The same run's Firefox failures on / were the test's: the pair's photographs are below the screen, asked only when scrolled to, so they had not failed and their credit rightly showed. r309e now checks the failed photograph's own credit, and listens to its figure and the hero's line; the pair has its own test.
    - With both: r309e, r271b, r87l and r309d in Chromium, phone and Firefox, 70 passed, 2 skipped (01:20 UTC); V10 alone 3 of 3. The caption-reading specs (r168a, r181b, r271b, r61w, r76p, r82u, r87l, r87t1, r87u, r98c, smoke-3, r309e) in Chromium and phone: 167 passed, 2 skipped, the two failures being the figure's name above (01:08 UTC).
  - **The pair's credit line, as drawn (the fixture):** with both, "Photographs: (c) Reid Hardin, CC BY, via iNaturalist. (c) grower0, CC BY, via iNaturalist."; with the first failed, seen and heard, "Photographs: (c) grower0, CC BY, via iNaturalist."
  - **The pair's credit line, with one of two photographs failed (the coordinator's (d), rule 4).** My first mend hid only the failed photograph's name, inside one sentence, so what remained could read "Photographs: ; B, …" and its "via" could still name the failed photograph's source. Each photograph's credit is now whole and its own sentence (who, licence, via, a full stop), and is hidden with its room kept when that photograph did not load, so any credit that remains is a whole, true credit. The line is hidden whole when every photograph failed. r309e's last test serves one of the two and refuses the other, and holds the line seen and heard: "Photographs:" and one credit (passed in Chromium, phone and Firefox).
  - r271b 7's two "credit absent" checks now read hidden.
- **What the rule does not reach:**
  - `.leadph` is the front page's alone. The species page's 52 px at 390 on a failed lead (r305c) is a different box: the species hero's placeholder (`.hero.photo.failed`) is shorter than the photograph. That is left for its own round.
  - A plant's own photograph (the reviewer's reply 27) comes from the device's vault, never from a host. Measured on main's page (18 December, 01:17 UTC, Chromium, a scratch probe not kept): a plant given a photograph, its page drawn again with the picture read after the first paint (late), and again with the vault's photographs cleared (never). The cover stays 260 px at 390 and 430 px at 1280 in both, and nothing under it moves; with none, PhotoImg's waiting placeholder holds the room. At 1280 two early shifts come either way, so not the photograph's: the header's controls (0.0059 at about 100 ms) and the habitat fold replaced by its month section (0.0072). They are sent to the coordinator for the plant page's round; nothing changed here.
- **Set aside:** at 1280 on /?by=genus, under repeat load, an early shift (380 to 970 ms, before any photograph answers) moves section.factsline 22 px with text nodes and the nav, likely a font swap. It is main's and not this class; it is noted for its own row.
- **Guard owed (GATE-FAILURES, repeated causes):** a test's page asking a fixture photograph of the real host. It is on round 319's list, as tooling.

## The first gate on GitHub (9346ae5b, 17 December) and the push of 18 December

The gate on 9346ae5b failed in two shards; everything else passed.

- **webkit 2/4, r309e's four cases:** each timed out in the settle that follows the held photograph.
  - `heldQuiet` (goneQuiet's rule without `document.fonts.ready`) was the first mend. It still hung in desktop WebKit
    at 1280 px, 10 of 10 on the PC, in the two frames that followed.
  - A probe (18 December, about 05:05 UTC): with the front page's photographs held, WebKit at 1280 px ran no animation
    frame in 2 s, though the page was visible and its timers ran. At 390 px, and in Chromium at both widths, frames came.
  - r309e now settles on two tasks; what it reads is layout. 15 of 15 in five engines, and 25 of 25 in WebKit.
- **phone-webkit 2/2, r80u offline 2 (273 files against 272):** round 321 reset the ceiling.
  - A cold page cache then showed that r80u counted the server's own reads through its proxy.
  - This push counts the browser's requests alone (tests/e2e/helpers/cut.ts, r80u). The record is round 321's
    correction and the GATE-FAILURES row.

Rebased onto main at 716eed64 (rounds 297 to 316 under it) and stacked on round 321 (39b12440):

- **The plant page.** Round 316 moved the payoff of a plant just added under the verbs, and to the foot when the sheet
  is late. Both of its draws take 309's `src`, so the comparison says the day its figures were read wherever it
  stands.
- **The changes list.** 309's and 311's entries are dated 18 December, the day they reach readers.
- **The offline install.** 309 and 311 add 3 files to it: offlineBuild 259 on main, 262 on the tip. The new files are
  the front-pair, six-props, source-line, read-day and reader-lat chunks; arch and dedupe fold into others.

Before the push, at the gate's worker counts:

- The round's own specs, the payoff specs (r107b, r119b, r316a, r309c) and the budget specs ran in five engines:
  390 passed, 9 skipped, and r309e's two WebKit cases at 1280 failed. That run was before the mend above; r309e and
  r80u were run again after it.
- r85u A16f passed in that run. It fails often at those counts (GATE-FAILURES), and round 322 mends it.

## The tiles taken out, the pair pinned (18 December 2026; rule 3)

**What was found.** The reviewer's screenshots of 18 December, on the real corpus (f9315d19d5b43a60), showed Kroenleinia grusonii's tile as dry grass with no barrel cactus to be seen (the coordinator's reading).
- The photograph is iNaturalist 451271761 (Kevin Faccenda, CC BY, observed 31 October 2024). It is the species' only wild photograph out of 30, so the rule had no choice.
- Its record says nothing of its subject. The wild set is iNaturalist's open data, research-grade observations, the 24 received last (`inat-open.ts`). Research grade says the observation is the species; it says nothing about what each photograph shows.
- Of today's other five tiles, Sarracenia leucophylla's showed a wetland with no pitcher plain to see, and Agapanthus praecox's showed burnt ground and one small flower.
- So the tile rule (`frontTileOf` over `frontPickOf`) failed rule 3: a photograph's subject is matched by rule or left out.

**What changed.**
- **The tiles.** Each tile of "A few to start with" shows the index's photograph again, its species page's lead, as on the live site before this round. `frontTileOf`, r309a and `scripts/dev/starters-wild.ts` are gone.
- **The pair.** Its two photographs were chosen by the same rule since round 271, with no pin. They are now pinned by the ids the rule gave them, which the screenshots show to be the plant:
  - Astrophytum asterias: iNaturalist 669758646, Reid Hardin, CC BY, 2026.
  - Copiapoa cinerea: iNaturalist 204629782, Nicolás Villaseca Merino, CC BY-SA, 2022.
- **FRONT_PIN** moved from the front page's load to `src/lib/ui/front-pair.ts`, so its test can read it.
- **The hero.** Welwitschia mirabilis's pin is unchanged.

**What the pages say** (rule 5):
- **/changes.** Round 309's entry no longer says the tiles show wild photographs: its summary ends with the day read, and the tiles' line is gone.
- **/about/how.**
  - The starters' rule loses the sentence on wild tiles. Its next rule, "A tile's photograph is its species page's lead photograph, chosen by that page's rule. Nothing reads what a photograph shows", is true again.
  - The summary says the doors and tiles are chosen by rule, and the figure's photograph and the pair's two by hand.
  - A new rule (`#front-photos`) says those three are each one photograph chosen by hand and looked at, by its source's id. It also says what the front page shows where a record no longer holds one: the rule's pick, which reads nothing of what a photograph shows.
  - The page said nothing before of the hero's and the pair's photographs being chosen; round 271 left that unsaid.

**Tests.**
- **r309f (new):** the tile rule is gone (held by the export's absence; r85q allows no new source-text test); FRONT_PIN holds the three pins; a pin the record holds is the one shown over the rule's pick. On round 320's tree without this change (51b57166) both cases FAILED: `frontTileOf` is exported, and FRONT_PIN is not.
- **r62w words:** reads the new summary.
- **r271a:** reads the pin from front-pair.ts.
- **r109a:** its comment is updated; the count is the same.
- **r309c 5** (the served front page): each tile's photograph is its index entry's, with a stand-in photograph served so each tile draws its image.
  - This is a guard, not a proof: it passed on round 320's tree too. The fixture's pages hold no photograph marked cultivated, so the index's photograph is also the wild rule's pick, and no spec on the fixture can tell the two apart.
  - The rule's removal is held by r309f.
  - r309c 5's empty alt and credit words are unchanged; r271b is unchanged.

**What is to come, and the owner's choice (18 December 2026, reviewer reply 38).** The owner chose (b): the tiles stay on each page's lead for good, and there is no hand list for them. The reviewer read the real corpus: three of today's six wild picks did not show their plant (dry grass for the barrel cactus, burnt ground for the agapanthus, a wetland for the pitcher plant). A starter tile's job is to let a first visitor recognise a plant, and the lead does that. A list of 42 that must be re-read whenever the seven change would be upkeep without end. The candidates file (`ux-handoff\reports\2026-12-18-front-photographs-hand-list-candidates.md`) is kept as the record of why, and its plan is dropped. The hero's and the pair's hand-chosen photographs (`FRONT_PIN`) stay as they are. On the real corpus (0c351bf1, the screenshots note), each of the six tiles shows its index thumb, the page's lead, at 390 and 1280; Kroenleinia shows its cultivated 536177365 again. The reviewer read 309 as 309t, and it boards.

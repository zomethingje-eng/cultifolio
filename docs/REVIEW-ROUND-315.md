# Round 315: one rule for "How cold it gets", told to the lists

18 December 2026. Session 1's half of round 315 (the reviewer's reply 22), on round 327 (955775bf, DATA-1's half, on round 321). A reader sees nothing from this round: every card of the site is still not shown, and the word for `cold` in `LIST_SECTIONS` stays "not yet drawn". DATA-1 turns that word once this round is in.

## What was missing

Round 327 gave the lists a way to be told which sections a species page draws (`ListPage.homes`). Where a page does not draw the section a fact stands in, the lists draw nothing in that spot, and the closed list says "not shown: this page has no "How cold it gets" section, where it would stand".

Nothing told them yet. The page decided whether to draw "How cold it gets" by its own condition (`extremesShown || zoneWhy`, three times in `+page.svelte`), and its load passed no `homes`. Once the word for `cold` was turned, a page with a soil-temperature fact and no such section would have been served the cold line, with nowhere to draw it, and its closed list would have said "taken". The owner's ruling A of 17 December is that "taken" means the row is on the page.

## What changed

- **`src/lib/ui/ref/cold-words.ts`:** `coldSectionDrawn(climate)` is the one rule. A page with a habitat climate (`climate.status` "ok") draws the section: its daily extremes, or, without them, the reason it has no zone (`notDerived`, which is never null there). A page with none draws neither. It is the page's old condition, written once.
- **`src/routes/species/[slug]/+page.svelte`:** the section and its two rows in the section index are drawn `{#if coldDrawn}`, from that rule.
- **`src/routes/species/[slug]/+page.server.ts`:** the load tells the lists `homes: { cold: coldSectionDrawn(d.climate) }`, the same rule's answer.
- No reader change, so there is no `/changes` line. No About page changes; /about/data's sentence on "not shown" reads round 327's table and changes when the word turns.

## The cold count (DATA-1, before this round)

0 of 38,023 pages on the live corpus (f9315d19d5b43a60) whose ground tally holds a soil figure lack the section. Every one has a habitat climate:
- 35,762 have the section's four figures;
- 2,261 have the reason they have no zone (1,482 for the weather cell's height, 779 for the sea), and the cold line stands under that sentence.

The file is `ux-handoff\reports\2026-12-18-data1-cold-count.md`. So on the corpus today no page loses the line, and the "not shown" case is the fixture's (Hesperocyparis lusitanica), held by the tests.

## Tests

- **r315a (new, unit).** It drives the species page's own load, with the word for `cold` turned as DATA-1 will turn it and the soil card shown.
  1. On every fixture page, the rule is the page's old condition in both units. The fixture holds pages of both kinds: two with a habitat climate, three with none.
  2. The load tells the lists the rule's answer on every fixture page.
  3. Copiapoa cinerea (a habitat climate) gets the cold line and "taken". Hesperocyparis lusitanica (none) gets no cold line, no word of it anywhere in its data, and "not shown: this page has no "How cold it gets" section, where it would stand".
  4. The page mounted on those loads draws the line inside "How cold it gets" on the first, and on the second neither the section nor the line.
- **r315b (new, spec).** On every served fixture page, at 1280 and on the phone: the section and its index rows are where the rule says, and no line of a list stands in the section.

## The word for `cold` (DATA-1's half, the round's last commit)

With the rule above read by the page and told to the lists, the last of the eight words is turned.

- **`src/lib/dossier/lists.ts`:** `LIST_SECTIONS.cold` is "drawn", so the table is `LIST_SECTIONS_ALL`'s. A card
  that stands in "How cold it gets" is sound, and on a page that draws no such section its line of "Lists asked for
  this page" reads "not shown: this page has no "How cold it gets" section, where it would stand" (reply 22).
- **No reader sees it.** The site's one card in that spot (the soil's temperature) is not shown, and round 326 is
  where it is. `r327a` holds, as at round 327, that with no card shown a species page's load is equal in every byte
  to its load with no read.
- **/about/data says the second kind of reason only when it can be read on a page** (rule 5).
  `listNoHomeShown(read)` is true where a list the served read shows stands in a spot whose section a page may lack.
  At round 327 the page read the table's word, which would have had it speak of "How cold it gets" as soon as the
  word turned, with no list in that section shown. Today the live read shows no list, and the paragraph is not drawn
  at all.
- **The fixture** (`fixtures/lists.json`): its made-up soil card is sound now. Hesperocyparis lusitanica holds its
  figure and draws no such section; Astrophytum asterias (a layout fixture with a habitat climate, served by its
  slug) is given a figure and shows it.

Tests changed with it:

- **`r297s 3`, rewritten, and split in three after its first Firefox run** (`3`, `3b`, `3c`; spec): on Hesperocyparis the figure is nowhere in the page as sent and the closed list
  says "not shown" with the reason; on Astrophytum the line is in the HTML as sent, inside "How cold it gets" after
  its figures, said "taken", in °C before any script and in °F for a reader whose cookie says so (the test kept on
  the branch round-297-turn, 6b13d053). `r297s 2` counts ten lines, nine taken.
- **`r315b`** reads the layout fixture too: a list's line stands in the section exactly on a page that draws it and
  holds a figure in the read.
- **`r297c 6`**: ten rows on /about/data, the two kinds of reason said there, "no entry" for the soil's list on
  Copiapoa cinerea.
- **`r297b` 5 and 6, `r297d 2`, `r291b`**: every card sound; the table's eight words; the fixture page as served
  (nine taken and the soil's "not shown") and as a page with the section.
- **`r327a`**: no card waits; the soil's figure in the load only of a page that draws the section; /about/data's
  rule on the site's own cards (no read, no list, lists in spots every page draws: no; the soil's shown: yes).

Run by DATA-1 on this commit's tree before it was committed (18 December 2026, on the PC under its lease, on
1d7de995 with the draft; 2ad6d6c2 differs from that by two docs files):

- Unit (09:27 UTC): the sixteen files it touches or rests on, r315a among them: 338 passed, 1 skipped. The first run
  (09:06 UTC) had 5 failures, each an expectation of the state before: four of DATA-1's (the word, the fixture's
  soil card) and `r305a 2c`, which expected the page to tell the lists two things and now expects `homes` with them;
  that one fails on 2ad6d6c2 alone and passes with this commit.
- The house-rule tests: 26 of 26. svelte-check: 0 errors.
- Specs, Chromium and phone at the gate's two workers (09:35 UTC), with its build: `r297s`, `r297c`, `r315b`,
  `r291c`, `r305b`, `r87p-pages`, `r69p-disclosure`, and the two specs that read the Astrophytum page (`r271b`,
  `r273b`): 122 passed, 1 skipped, 2 failed, both `r291c 3` (nine rows on /about/data, now ten). That count is
  reworded here and **not rerun by DATA-1**: session 1's runs on this commit, in every engine, are its first.
- Not run by DATA-1: WebKit, phone-WebKit, Firefox, the other species-page specs, the whole unit suite. Session 1
  runs those on this commit before the push.
- **Session 1's Firefox run on c28b1931 (about 10:45 UTC): `r297s 3` ran out of its 30 s at both widths**, "Test
  timeout of 30000ms exceeded" ending in `browser.newContext: Test ended`; it passed in Chromium, phone, WebKit and
  phone-WebKit, and the other 101 Firefox tests of the hold passed.
  - **DATA-1's first reading was wrong.** It took the test for too long (it did what three do) and split it as
    `r297s 3`, `3b` and `3c` (29ae95ce, unrun). Session 1's Firefox run on that: `3` 1.7 and 1.9 s, `3b` 2.6 and
    2.3 s, `3c` 30 s on both tries at both widths. The split stays, since each test now names its part.
  - **The cause, found by session 1:** in Firefox `browser.newContext` never returns for a context with JavaScript
    off that is given the config's stored state. tests/e2e/helpers/folds.ts has said so since round 265 and
    exports `NO_STATE` for it; four other specs use it; `3c`'s first context did not. DATA-1's probe on the same
    build agrees (12:12 UTC, seven cases of one context each, every step timed): the two cases with script off
    stopped at "start" and never reached "context made"; the five with script on were done in 2.5 to 6.5 s, the
    fold already open before the test set it (the stored sections), the page answering 300 ms later. Why: the
    stored state is one localStorage entry for three local addresses, which Firefox writes by a script in a page
    of each; with script off the write cannot run.
  - **The mend (this commit):** `3c`'s context with script off takes `storageState: NO_STATE`, and the test opens
    nothing there (without script the page is as served, every section open, which is what it should hold).
  - **Run with the mend (12:14 UTC, Firefox, one worker, no retries, the browser's own log kept):** `r297s` whole,
    10 of 10 in 52 s; `3c` 5.1 s at 390 and 6.5 s at 1280.
  - **Firefox's "Script terminated by timeout" lines are not a side effect of the hang: they are there in the run
    that passed**, four of them, and none in `3c` or `3b`. Each stands straight after a test that opened
    Hesperocyparis lusitanica and ended (`r297s 2` and `3`, at both widths), tests that took 1.7 to 3.9 s in all,
    so no script of theirs ran for the ten seconds Firefox allows; the line is what Firefox prints for any script
    it stops, and here it stops one as the test's page is closed. Two stacks: the species page's scroll listener
    that keeps the section tabs' current tab (it reads each section's box on a scroll), and Svelte's own
    dispatch of a delegated event. (The probe kept the browser's log for its failed cases only, so it says
    nothing on this.)
    **The lines are there without round 315** (13:18 UTC, the same run on round 327's kept build, abd6452f, which
    is on the site since the train of 18 December): `r297s` 6 of 6 in 33 s, and four such lines, again straight
    after `r297s 2` and `r297s 3` at both widths, the tests that open Hesperocyparis lusitanica. So they are
    neither this round's nor the hang's. **Not shown here:** how long that scroll listener takes in Firefox; it
    is session 1's page (the section tabs' listener, from rounds 60, 82, 186 and 241, which this round does not
    touch) and the coordinator's to weigh.
  - It is DATA-1's fault twice over: the helper's own warning was not read before a context with script off was
    made, and the test was handed on without a Firefox pass.
- The other four engines with the mend (13:19 UTC, the gate's workers, no retries): `r297s` in Chromium, phone,
  WebKit and phone-WebKit, 44 of 44 in 58 s.
- **A unit test the word left behind** (found 16:16 UTC, reading this round against round 323 before the rebase
  onto it). `r291a 1` ("refuses by name what is not sound") still asked that a build refuse a card shown in
  `cold`, the spot the page did not draw. With the word turned a build takes such a card, so the test FAILED on
  054cb58c: 23 of 24, run alone. It is of this round by itself, not of the two rounds together. Mended: the fault
  is asked of `cardFaults` with the table as it was, and `describe` is asked to take the card. `r291a` alone 24
  of 24 (16:18 UTC). A comment in `r291d` said the cold spot is not drawn; it now says why that page has no cold
  line (no "How cold it gets"). `r291d` alone 3 of 3 and `r301b` alone 44 of 44 on 054cb58c, both unchanged in
  what they test.
  - DATA-1's fault: the word's commit was checked by the unit files it changed, not by the whole unit suite, and
    was handed on so. The whole suite on this round is the hold before its push.
  - With round 323 under it: the two rounds change two files in common (`src/lib/dossier/lists.ts`,
    `tests/unit/r297d-list-interface.test.ts`), at different lines; a trial merge has no conflict. Round 323
    touches none of /about/data's load, `fixtures/lists.json`, `r291b`, `r297b`, `r305a` or `r327a`; those meet
    round 333, not round 323.

With it rides a correction to round 327's row in docs/GATE-FAILURES.md (the coordinator's word: on the next commit
that stands on round 327): what the failed shard's kept results held once the owner allowed their download. They
hold no page snapshot, so the cause of `r207b 1`'s retry-pass stays not found.

## Checks

The runs, on the PC under the lease, at the gate's workers (2; WebKit 1; Firefox 1), in holds under ten minutes with the lease let go between them.

**Failing first, on a5168708 (round 327 alone).**
- r315a: 3 of 4 fail ("coldSectionDrawn is not a function"). Case 4 passes there too, because that page cannot draw the section either way.
- r315b: passes (2), as a guard. The page's condition is unchanged in effect, so it holds the same pages either way.

**Session 1's commit alone (1d7de995).**
- The lists' unit tests and the house rules: 218 passed, 1 skipped, 1 failed. The failure is r305a 2c, DATA-1's expectation of what the page tells the lists, which DATA-1's commit mends.
- svelte-check: 0 errors.
- The 13 changed and budget specs: Chromium and phone 115 of 115; Firefox 65 of 65; WebKit and phone-WebKit 98 of 98.
- The offline install: 259 files on the base and the tip. The routes are unchanged, and the only differences are 46 chunks named by their hash, renamed.

**The round's tip with DATA-1's commit (c28b1931).**
- The 17 changed and budget specs (DATA-1's nine with session 1's): Chromium and phone 188 passed, 1 skipped. This hold's build and first specs ran while another session's unit suite ran outside the lease (10:25 to 10:33 UTC); it was clean first time, so it stands.
- Firefox: 101 passed, 1 skipped, 2 failed, both r297s 3 (below).
- WebKit and phone-WebKit: 169 passed, 1 skipped.
- The species-page specs, groups 1 to 3 of 4 (Chromium and phone): 688 passed, 2 skipped, 1 failed. The failure is r67v V10, main's known failure of 17 December (the catalogue's 0.0145), which round 309 mends; it is not in this round's base.

**r297s 3 in Firefox, and the "Script terminated" lines.** DATA-1's rewritten r297s 3 timed out (30 s, both tries) at both widths in Firefox. Split in three (29ae95ce), 3 and 3b passed in 1.7 to 2.6 s, and 3c alone timed out.

The cause was 3c's context with JavaScript off. It takes the config's stored sections, and Firefox never finishes making such a context (two probes, 120 s each, no page opened). This is the trap `NO_STATE` in tests/e2e/helpers/folds.ts records from round 265. With `storageState: NO_STATE` there (a122c970), r297s passes 10 of 10 in Firefox: 3c in 5.1 s at 390 and 6.5 s at 1280.

Firefox's log still holds "Script terminated by timeout" lines in that passing run: four in ten tests, each straight after a test that ended on Hesperocyparis lusitanica.
- Three stand in the species page's section-tab scroll handler (`onScroll` in src/routes/species/[slug]/+page.svelte, rounds 60, 82, 186 and 241).
- One stands in Svelte's delegated-event dispatch at mount.

The handler is not a loop. On each scroll event it reads the headings' boxes once, sets the marked tab, and moves only the tab strip's `scrollLeft`, never the page's scroll. It has no effect and nothing writes back to it.

The tests before each line took 1.7 to 3.9 s in all, well under Firefox's ten seconds for a slow script. So the line is read as Firefox naming a script it stopped mid-run as the test's context closed (Playwright scrolls a page before it acts), not as a hang. This round neither adds nor changes the handler. It only takes "How cold it gets" off pages with no habitat climate, one heading fewer.

Not shown:
- (Since shown: the lines stand without this round. DATA-1's run on round 327's build, 13:18 UTC, has four, at the same places; see DATA-1's section.)
- The handler's cost per scroll in Firefox. That goes to round 332 as a measure first (performance marks over a scripted scroll at 390 and 1280), and a mend there if it is above a frame.
- Whether Chromium and WebKit stop the same script at a context's close. They print no such line, so their silence shows nothing either way.

**On round 323 (327f4c55), the tree that ships (18 December, from 16:25 UTC).** The round was rebased there without a conflict:
the two rounds share src/lib/dossier/lists.ts and tests/unit/r297d-list-interface.test.ts at different lines. Its tree is
DATA-1's own rebased copy's (482285d2), with DATA-1's mend of r291a 1 (a build no longer refuses a card shown in `cold`).

- The whole unit suite: 9,963 passed, 12 skipped; one file failed, r311c's teardown ("Hook timed out in 10000ms"), the
  cause round 329 mended. Round 323 holds no round 329, so that commit is taken here as well (git drops it at assembly
  as the same patch).
- The build and the 17 changed and budget specs: Chromium and phone 196 passed, 1 skipped; Firefox 107 passed, 1
  skipped; WebKit and phone-WebKit 177 passed, 1 skipped. No retries.
- The specs that open the species page, /changes and /about (176 files, five groups), Chromium and phone: 131; 180
  passed and 1 flaky; 302; 255; 374 passed; 4 skipped (their own). The flaky one is `r208b 8` at 1,280 px in Chromium,
  passed on its retry ("no JavaScript 99.40625, with it 121.796875"): GATE-FAILURES' LATE DRAW row of round 271, the
  same 22 px, a page this round does not touch.
- Two more commits ride with the push, of no page:
  - r305c's poll after its second mount, and r243a's first, have 30 s, not Vitest's one second (the PC's smoke tier on
    e9d11213, 17:13 UTC; GATE-FAILURES' row);
  - GATE-FAILURES holds r334b's rounding edge as a known case (the reviewer's reply 44).

  The five mounted unit files (r305c, r243a, r268a, r85q-picker, r87s2-integration), each run alone, and the house rules
  ran before the push (18:36 UTC), each alone: r305c 19, r243a 14, r268a 6, r85q-picker 5 and r87s2-integration 7
  passed; the house rules with r102b, r84a, r281a and r311c, 74 of 74.
- The offline install: 262 files against round 334's build (main with one component changed), 262 on the tip; the
  only differences are 47 chunks renamed by their hash. No file added.
- svelte-check and the unit suite: in the pre-push hook.

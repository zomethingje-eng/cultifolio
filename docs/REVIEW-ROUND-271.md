# Round 271: the front page (UX-5 part 3)

16 December 2026. UX-5's round 271, built in its own worktree on round 270 (458bcff8) by the first of the two UX-5
sessions (reports\2026-12-16-ux5-plan.md, outside the repo). Part 3 with amendments 1, 2, 4 and 5 (part 10), the
reviewer's reply 9 on the growers' card, and two batches of 7.6: the species panels' (with reply 8's "Native to"
credit) and the front page and browse words. The words not given by part 3, what left the page and the batch are in
reports\2026-12-16-271-words.md (outside the repo); the card's rule in reports\2026-12-16-271-report-card.md.

## Room

The front page's first download has a budget of 200 kB (check-bundle, round 208). Round 270 left it at 189,330 B (the
PC's measure, compressed as the wire sends it). Drawn with the growers' card component it was 201 kB and the build
refused it; the card's lines are now worked out on the server (below, 6), and the page is 193,765 B. The species page
carries none of the front page's code; with 7.6's words it is 287,876 B, 9,084 B under its 296,960 B ceiling.

## What changed

1. **The pitch** (items 1 to 3): the eyebrow "A reference for the plants people grow"; the headline in three lines,
   the second in green, "Where each plant grows wild." / "How others grow it." / "A record of your own."; one line under
   it, "{total} species, every figure with its source. Free and open source, with no account.", the link on "open
   source" as round 263 left it (amendment 4).
2. **The index** (item 5), from 900 px, under the search and its "Try" line: three rows, each a link to its part.
   **The hero card** stands at their right: the page's blocks are siblings (their `{#if}`s draw no element), so a grid
   on their parent places the pitch, the search, the "Try" line and the index in the left column by row, the card in the
   right across them, and every other block across both.
3. **The hero card** (item 6), for the species the page already picks: the photograph with the name and Kew's native
   regions over it; the year chart (`YearStrip`) in the species page's months at that moment (`myMonthsShift` on the
   habitat's hemisphere and whether its months may shift, read on the server as the species page reads them; the
   reader's place or chosen hemisphere once the page has started, since the hemisphere's cookie is kept to /species and
   /compare and never reaches this address), its label and caption saying which months in the species page's words
   ("your months", "the habitat's own months"), the caption naming the wild records and cells; the six (`HabitatLine` on the lead's own record, as round 194); the source line, each source by its name
   and the day the climate was read; "The whole page →"; the photograph's credit.
4. **The reference** (item 7): the count of the whole, the range rule (amendment 4), "wild records" as the glossary's
   button (amendment 5: its definition already says garden and roadside plants inside the range can be among them).
   The pair, *Astrophytum asterias* and *Copiapoa cinerea* (fixed, as the lead is): their photographs by the lead's rule
   (`leadPhotoOf`, split out of `leadOf`), their places, and five rows, each figure read by the six's own readings
   (`pairSide` in `src/lib/ui/front-pair.ts`: `sixAnswers`, `yearLowsOf`, `yearRain`). A figure a page lacks is said
   "not in its page's figures", the six's own words (reply 10), never a number or a dash. "Compare these two →" opens
   `/compare?s=astrophytum-asterias,copiapoa-cinerea`. A side whose page is not read leaves the pair out.
5. **From growers** (item 8, amendment 2, reply 9): the count of live reports, and the newest report the editor has
   read: the newest **first report** (`newestFirst` in `src/lib/server/front-report.ts`). A report qualifies when it is
   its grower's first report of all (withdrawn and taken-down reports included, whose index stays), has not been edited
   (an accepted grower's edit goes live unread), and its grower is still accepted (holding or blocking a grower leaves
   their reports live). The registry's list gains each grower's first report and standing (`growers-do.ts`, `lists`).
   Reply 9 accepted "posted on the grower's first day"; building the tests showed a grower accepted in the morning can
   post a second report that day, which passed that test once the first was withdrawn, so the test is the first report
   itself. No report: the heading, the sentence without its count, "Write one". The list not read: no count, no card.
   The earlier rule of three reports is withdrawn by the owner. The editor's mark on a report is for after the first
   readers (reply 9).
6. **The card** is board 26's shape (the grower and day, the kind, the title, the chips, the lines, the words in a
   box), its lines worked out on the server by the cards' own rules (`frontCard`: `cardTitle`, `kindTag`, `basisChip`,
   `stateChip`, `settingWords`, `evidenceLine`, `factsLine`, `mediumWords`, `causeWords`, `cutWords`), so the page
   carries none of the cards' code (ReportCard and what it imports, 12.9 kB at the wire's compression).
7. **My plants** (item 9, amendments 3 and 4, reply 10's choice 1): "kept on your device unless you turn on sync", "A
   plant's space, outdoors, in a greenhouse, on a windowsill or under lights, is shown beside its habitat" (the four
   views the species page's lens draws; /about's "a plant's space set beside its species' habitat figures") and "no
   analytics". A small
   preview, three counts and three rows: the device's own collection where it holds plants (read in the browser), else
   the example's, read on the server from the records the example writes (`examplePreview` in
   `src/lib/ui/front-plants.ts`): 12 plants, 4 spaces, the batch S2026-001 with 40 sown and 23 up. One row a species (the
   two seedlings potted from the batch are the newest plants). Two buttons either way, so the block keeps its height.
8. **How it is made** (item 10): the sentence, then the lead's record low and its chain, the same table as the lead's on
   a catalogue address (one snippet, `trail`). **Browse** (item 11) under its heading and sentence, beside it from 900
   px, the doors as chips under its table (board 26). "A few to start with" and "Changed lately" as before.
9. **What left** (rule 5): the three opening lines, the three blocks, the tracker's invitation, the six's line, the
   three newest reports, and the old blocks' "not advice" line and frost warnings, labels and watering (reply 10). Of the
   facts the old blocks stated, the space beside its habitat is back in item 9's words and the licence is in the footer
   (below, 15).
10. **Amendment 1, recorded with the rule 5 check** (`tests/unit/r102b-front-words.test.ts`): the owner's ruling that the
    headline "Where each plant grows wild." is not a break of rule 5, since a species with no native range or a
    cultigen says so on its page. r102b 1's phrases are the new page's claims beside /about's.
11. **7.6, the species panels' batch**, as the reviewer ruled (reports\2026-12-16-76-species-panels.md): list A, all of
    B, line 1204 in the reviewer's words, Hardiness:78 split at its semicolon. Reply 8's "Native to" credit is kept whole
    on its own line when it does not fit (`.whatlist .src { display: inline-block }`).
12. **7.6, the front page and browse batch**: the four plain changes of the words file's section 5 A, and B as reply 10
    rules it: BrowseView's "+" note in two sentences; a country "the level-3 regions it covers: those it covers alone or
    covers most of"; the welcome list's third line in the front page's words ("Your plants stay on your device unless you
    turn on sync. Free and open source, with no account."). Its first two lines go to the reviewer with the next batch.
13. `--on-photo` (theme.css): white in both themes, for words over a photograph's darkened foot; the dark theme's
    `--on-accent` is dark.
14. A layout fixture: `fixtures/dossiers/layout/k2664164.json`, the real page of Astrophytum asterias with its daily
    light taken out (every month's, p10's and p90's `dli`), served by its slug alone and in no index, so the front page's
    pair draws on the test corpus and one of its cells is a figure the page lacks.
15. **The licence on every page** (reply 10, choice 2 and its addition): the footer's line "Open source under the GNU
    AGPL 3.0 · Source code", the licence's name linking its text in the repository (/about names it without a link of its
    own), "Source code" the repository, which the AGPL asks a network service to offer. The footer's own "Source" link
    leaves, the line taking its place; the menu's stays. `src/routes/+layout.svelte`.
16. **A photograph that does not load** (the coordinator, from the shots): the hero card's photograph, each of the pair's
    and the catalogue address's lead are the placeholder that says "photograph did not load", in the photograph's own
    box, with no credit under it, as on a species page (`failedBeforeHydration`, which also hears a failure before the
    page's script runs). The shots on the test corpus showed the browser's broken-image icon over the hero: what a reader
    offline, or with img.cultifolio.com failing, would have seen. The catalogue lead's lack predates this round (it had
    no fallback on round 270 either); it is fixed here, beside the hero's, as one rule.
17. **The eyebrow keeps two lines' room under 420 px** (GitHub's gate on 781f5549, WebKit): r67h engines 4 saw the
    headline move as the web face arrived at 390 px, and r69p P4 the pitch end 18.6 px apart between the faces, the
    eyebrow's own line height. In Linux's fallback face the eyebrow wraps where the web face keeps it on one line (on
    this PC, in Windows' fallback, it fits either way: 292 and 311 px in a 343 to 358 px box). With room for two lines
    held, a wrap moves nothing; on a phone the eyebrow has a line's space under it when it fits on one.
18. **The headline wraps alike in every face** (the probe of item 17, the coordinator's ruling that it is this round's):
    at 320 px "A record of your own." was 289 px in the web face and 287 px in the fallback, in WebKit's 288 px box, so
    the page moved 32 px as the web face came. Under 360 px the headline's size now follows the screen, leaving that line
    about 9% of its box in either engine. A second edge was found at 428 to 430 px phones: "Where each plant grows wild."
    is 394 px, and the box there 394 to 398 px. The phrase is now held to 13em, so it always takes the board's two
    lines. r67h engines 4 reads the front page at 320 and 430 px as well as 390.
19. **The front page's photographs are wild ones** (the owner's decision of 17 December: "use a wild picture"): the hero
    card's and the pair's prefer a photograph taken in the wild, by heroOf's own size and shape rules
    (`frontPhotoOf`, src/lib/ui/ref/lead-figure.ts); a species with none keeps its page's lead and says "In
    cultivation". The species page and the catalogue address are not touched. Welwitschia mirabilis's is pinned
    (iNaturalist 145086665, Thibaud Aronson, CC BY-SA, Erongo Region, 2016: the plant in open desert at low sun; the
    coordinator's choice). A wild pick asks its plain copy: the q80 copies are made for each page's own lead only, and
    the pinned one's is absent (404). The copies asked, checked once: 145086665 57,692 B, Astrophytum asterias's
    669758646 102,213 B, Copiapoa cinerea's 204629782 220,672 B, each 200. Both pair species have wild photographs (62
    of 110, 40 of 66). The card's crop stays centred: the plant fills its width, so no crop clears the name, and one
    kept to the foot (tried) cut the horizon on a phone. The pair's two photographs are `loading="lazy"` and start below
    the first screen at 390 and 1,280 px (about 1,110 px down at 1,280), so Copiapoa cinerea's 220 kB is not asked
    before the reader scrolls toward it.
20. **The line under the headline keeps three lines' room under 370 px** (the gate on 88d5f2d8: r67h engines 4 at 320
    px in Chromium on Linux, both tries, the first heading 647 -> 621 as the web face came). At 320 px the fixture's line
    is two lines and one word ("account.", 58 px of 273). Linux's fallback face sets it in three and its web face in two;
    the PC's web face in three. A probe set the line 2% narrower on the PC and the heading rose the same 26 px, 647 to
    621. The line now keeps 4.5em (three lines) under 370 px; from 370 px the real count's two lines leave 8% of their
    width or more. r271b 9 sets the line 2% narrower at 320 px and reads three lines' room (before the hold: two lines,
    51 px).

## Tests

- `tests/unit/r271a-front-blocks.test.ts` (new): the card's rule through the registry's own store, one test for each way
  out (edited, withdrawn with a second report live, grower held or blocked, none left); the card's lines are the
  cards' own; the pair's five are the six's readings on two real pages; the example's preview. Before: FAILED (no such
  modules; the list held no grower's first report or standing).
- `tests/e2e/r271b-front-page.spec.ts` (new): the desktop layout, the phone's first screen, the hero card and its
  months (the reader's months with the other hemisphere's cookie), the pair and Compare, the example's preview. Before:
  every test FAILED.
- r271a 2 also holds a missing figure as null, and r271b 4 its words and its row at 390 and 1,280 px (the cells on one
  row, side by side, inside the card, the words in two lines at most); r271b 6 the licence line and its two links on
  eight kinds of page (90 s for its eight loads: 30 s ran out once at the seventh on a shared PC); r271b 7 (new, desktop
  and phone) refuses the photographs' hosts and finds the placeholder in each photograph's box, the hero's, the pair's
  and the catalogue lead's, the same size as the photograph drawn, and no credit under it. Before: FAILED (an img with
  no fallback). The tests that read a front-page photograph or its credit (r271b, r168a 3, r194b 1, r61w, r87u 4,
  smoke-3's preload) now have the photographs answered first (`servePhotos`), as a reader's would be.
- Changed: r194b 1 to 3, r102a 1 and 2 (the catalogue's `nav.letters`, the hero chart holding a `span.letters` of its
  own), r263a 1 and 2, r135b, r69p (the lead's sentence now under "How it is made"; the pitch has one line; what follows
  the head is measured from the pitch), r168a 3, r163a 2 (from the first report, not the third), r102b 1 (the space
  sentence beside /about's), r111a (the pair's photographs by the lead's rule), r87s2u (7.6's split sentence), r83a and
  smoke-2 (7.6's species words), r87l, r190b and r198b (the footer's links without "Source").

## Checks

- svelte-check: 0 errors (the two warnings in plants/[acc] as before). The unit suite: 8,386 passed, 12 skipped.
- Chromium desktop and phone, every spec that opens the front page or a species page (169 files): 1,186 passed, 12
  failed, 7 skipped. Six were this round's (r257c 1 and 1b, r87u 4 and smoke-3's preload test reading the old lead;
  r87rec 2 against a build older than the changelog's entry; r247b, the card's grower link 20 px tall), fixed and passing
  (135 of 135 on the rerun of the failed files). r208b 8 and the three private pages slow to start are main's, not this
  round's, each in GATE-FAILURES.md with its cause: round 270's build failed them as often or more.
- WebKit, the WebKit phone and Firefox, the round's new and changed specs (17 files): 318 passed, 10 skipped.
- The shots (outside the repo, ux-handoff\shots\ux5\271-*): the front page before (round 270) and after at 390 and
  1,280 px, the whole page and the first screen, and the My plants block alone, as reply 10 asks. They showed two faults
  the tests did not: the pair's missing figure ran on into its neighbour ("not in its page's figures30–65 DLI"), and the
  hero's name and native line were the lead's grey, not white, over the photograph. Both fixed, and r271b 3 and 4 now
  hold them.
- The push's hook refused the first push on two timeouts, r79z-index-memory (240 s) and r99a-aes-gcm (20 s), while
  another session's clean-copy build and unit runs went beside it: two heavy runs at once on one PC. Neither file is this round's. The
  r79d-gbif-forms lines quoted at first were 15 December's, in the same appended log, from before the hook's PATH fix.
  Run alone, the second push's hook passed.
- GitHub's gate on 781f5549 failed in WebKit on three tests, each understood: r271b 7 found no placeholder because it
  had drawn the photographs first and WebKit drew them again from its memory cache (and keeps a failed photograph
  failed for the page's life), so test 7 now reads the photographs' boxes in a context of their own; r67h engines 4
  and r69p P4, the eyebrow (item 17). r271b 2 now holds the eyebrow's room in any face. Run here after the fixes:
  r271b, r67h-engines and r69p-engines in Chromium, the phone, WebKit and the WebKit phone, 32 passed and 2 skipped,
  then r271b 7 4 of 4; r271b and r69p in Firefox, 9 passed, 1 skipped.
- Not fixed here, seen by the probe: at 320 px in WebKit the headline breaks into one more line in the web face than in
  the fallback (32 px), so it moves as the face arrives. No test reads 320 px; a later round.
- f07e92ad: strict pass, 18 jobs, no retry (r194b 1 in both WebKit projects among them).
- Items 18 and 19, under the PC's lease: r271b, r67h-engines and r69p-engines in Chromium, the phone, WebKit and the
  WebKit phone, 42 passed, 2 skipped (r67h at 320, 390 and 430 px; r271b 8 among them). r271a 4 (the wild rule, the
  pin, the fall-back to the page's lead, the plain copy) and r271b 8 (a copy answering 404 is the placeholder) new;
  r271b 3 reads that the hero's credit does not say cultivation where a wild photograph exists.
  The push's own unit run refused it: r109a counts the places that ask a photograph at a size, and the wild pick is a
  new one (15 calls of photoAt on the train's tip, where round 274 took one away, not 14). The address it asks is the photograph's own thumb, which pageWanted already
  copies: over a 4,825-page sample of the corpus, 2,634 wild picks, every one held. r109a's count is 15, and r271a 4
  holds the rule (a pick's address is among its page's copies).
  r194b 1 reads the front page's mark as the wild one's ("Not marked cultivated (iNaturalist)."). The round's changed
  specs in Chromium desktop and phone (19 files): 193 passed, 1 skipped, 2 failed (r194b 1's old mark), then r194b 5 of
  5.
- After the fallback: Chromium desktop and phone, the specs that read a front-page photograph (r271b, r168a, r194b, r61w,
  r87u, smoke-3, r82u, r76p): 132 passed, 2 skipped, 1 failed (r271b 6's timeout, above); r271b again: 8 passed.

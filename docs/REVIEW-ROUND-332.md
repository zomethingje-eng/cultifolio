# Round 332: what round 318's audit and round 319's suite found on the reference's pages

18 to 19 December 2026. Round 332's list from the coordinator (after round 318's audit, round 331's trail and round 319's
whole-suite pre-run), on branch round-332 with round 319 (D126: one branch, one push, one gate, each round its own
commits and record). The branch stands on round 336 (187be05c), itself on main 7af9da76.

## What a reader sees

- On a phone, the list of species on /browse and on a region's, family's or group's page shows its order as one line,
  "› Order: A–Z", which opens to the orders; the plants start higher on the screen (about 70 px on Namibia's page). From 900 px the
  order line is as it was.
- A species page's "Published in" line says the day Cultifolio asked the Biodiversity Heritage Library for the page.
- /labels no longer drops 62 px when the species sheet's read line arrives.
- On a plant's page at 1280 px, "+ Add" no longer moves as your collection opens.
- On a phone, a species page no longer moves up 264 px as it starts.

## The list, item by item

1. **A species page's shifts.**
   - 390 px: the six panels' summaries (each panel's way in for a page with no script) stood 264 px tall until the page
     was ready (html[data-ready]), then went, and everything under the six cards moved up (probe 1: div.panels 264 → 0,
     div.hfrom moved with it). app.html's first inline line now marks html[data-js] before the first paint, and the
     summaries are hidden wherever the script runs; with no script they are drawn and open their panels (r214b 3).
     Before the start, a figure's name followed lands on its panel (#six-cold), whose summary is then shown (:target);
     once started the panel opens itself, as before. The rule on html[data-ready] stays, for a page whose first line
     failed before it marked.
     **How the CSP is held:** no 'unsafe-inline'. The line's new sha256 replaces the old one in svelte.config.js's
     script-src, as each of app.html's inline lines is listed, and r61h-csp-hash (a unit test) hashes every inline script
     of app.html and fails if any is not in the list. Old hash sha256-/8Jb5rn4…q3wg=, new sha256-RDoZwZRY…q1As=.
     Test: r332f (the panels' block 0 px when the document is parsed and once ready; html[data-js] set).
   - 1280 px: the search box, from round 331's trail: round 331's own mend (the trail drawn with the page), not built
     again here (the coordinator, 19 December).
   - The lead photograph's declared size (round 318's cold pass): declared where the page holds it; its box was already
     held, so nothing moves.
2. **Firefox's scroll handler** (probe 2): measured under one frame per scroll event; no mend.
3. **The BHL day:** the "Published in" line says the day BHL's resolver was asked, beside BHL's page ("asked 9 November
   2026"); where BHL was asked and gave no one page, that it was asked and gave none, the citation staying text; a
   citation changed since it was asked, or never asked, no day, as before. links-words.ts, published-html.ts; r332c.
4. **"+ Add" moves** (probe 3, 1280 px, a plant's page): the back arrow and the crumb crowd the bar once the collection
   opens, and Sync and Add shrank (Add 59 to 41 px, its words cut): Add moved 18 px. They are flex: none, as More was;
   the crumb and the search box give way. r332e.
5. **/labels' read line** (found by round 318's audit, session 2's r225b 3): the room of round 311's read line is held
   while a picked plant's species sheet is read, in its likeliest form, unseen and out of the accessibility tree; the
   preview no longer drops 62 px.

Found by round 319's pre-run and mended here:

6. **The order line on a phone (r260b-region 1).** With round 319's fixture index holding the record low and the
   coldest month's night, the order's links (44 px tall each, for a finger) took three lines (115 px) and the actions
   under them two (92 px): Namibia's first plant at 854 px, below an 844 px screen (probe 7). Under 900 px the order is
   now a fold (details.sortd), its summary the order now ("Order: A–Z"), the same links inside, one 44 px line closed:
   the first plant at about 783 px. The live index's line is longer still (the two most-grown orders), so it gains more
   there. Drawn as the site's other one-line folds (theme.css's details.why: the arrow drawn, not said). The links are
   one snippet, rendered in both. The fold is in the disclosure list (r69p presses it on a phone-sized /browse, a new
   setup); r260c 3 reads the order that is drawn; r332d holds the fold at 390 and the line at 1280.

The photographs pill (r241b 3), found the same way, was a live fault and became round 336.

## Checks

On the branch (round 319's and round 332's commits on 187be05c), each run under the PC lease at 2 workers (WebKit and
Firefox 1). The coordinator chose the scope on 19 December: the whole suite in Chromium and the phone; in Firefox,
WebKit and the iPhone in WebKit the new and changed specs, the specs of the pages the rounds touch, and smoke-1 to
smoke-4 (round 319 changes the harness every spec runs through); GitHub's full gate is the five-engine whole run.

- **Before the mends (main's build, r1219m):** r260b-region 1 (Namibia's first plant at 854 px), r332d 1 and 2 failed in
  Chromium, the phone and the iPhone in WebKit, as written to.
- **The new specs with their mends:** r332d, r332e, r332f, r214b and the probes in Chromium, the phone and the iPhone in
  WebKit, 40 passed; in WebKit and Firefox with r87b 7, 44 passed; the units r61h-csp-hash and r69p-disclosure-list, 4 of 4.
- **The whole suite in Chromium and the phone** (bdcabbab, the branch before the order fix below, which put a new reader-line commit in its place; six holds, one retry each): 1,885 passed, 3 failed in 2 tests.
  - r208b 8 at 1,280 px (Chromium): GATE-FAILURES' LATE DRAW of round 271, made round 339 (pushed 19 December, c42e9334).
  - r87p 3 (/changes newest first), Chromium and the phone: this round's reader line stood under rounds 333 and 334
    (18 December) though dated the 19th. Moved after round 336 (the reader line's commit). With a build, r87p and r87rec in
    all five projects: 50 passed.
- **Firefox, WebKit and the iPhone in WebKit** (16 holds: the changed specs, the touched pages' specs r260b-region,
  r156b, r186b, r214b, r106b, r225b, r87p, r87rec, r280a, r61w and r62w, and smoke-1 to smoke-4): 666 passed, 4 skipped,
  3 failed, all r87p 3 (the same order, mended as above). None passed on its retry.
- **The first push (19 December, refused at 10:42 UTC) was refused by the hook's unit suite,** two faults of this round's,
  each passing on main and failing on the branch:
  - r87p changes 2: a /changes line began "/labels", and each must begin as a sentence does. It now reads "The /labels
    page no longer drops when a species sheet's read line arrives." (the reader line's commit);
  - r90g 1, two tests: their expected "Published in" lines lacked the day BHL was asked, which this round adds
    ("asked: '15 November 2026'"; the BHL day's commit). r332c holds the day's own rules.
- **House rules** (the 48 files): 49 files, 665 passed, 1 skipped, before each push.

## Pictures

In ux-handoff\reports\2026-12-19-r332-pics\ (22), with 2026-12-19-r332-for-reviewer.md:
- /region/namibia and /browse?view=list at 390 px in Chromium, the phone and the iPhone in WebKit: before (main), after
  (the order closed) and open (the fold opened). They differ as meant: the order is one line.
- /browse?view=list at 1,280 px in Chromium: before and after byte-identical (from 900 px the order line is as it was).
- A plant's page's bar at 1,280 px: before, Add at x 1,132 and 41 px wide at rest; after, at 1,114 and 59 px wide from
  the first frame, its words whole (r332e).

## The reader line, after the reviewer (reply 51, entry 12, 19 December)

The line as first offered said a region's first plants show on the first screen. In after--region-namibia-390 the first
tiles start at about 783 px and the bottom bar covers from about 790 px, so a reader sees about 7 px of them: not true
of the pictures. The reader line is now the reviewer's (21 words): "On a phone, a list of species folds its order into
one line, so the plants start higher on the screen." The plant bar's picture at 1,280 px (after-plant-bar-1280) was
taken before round 331's bar; the coordinator retakes it once the train stacks round 332 on round 331.

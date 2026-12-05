# Round 204: the lens holds its room, and pages hydrate without a mismatch

The coordinator's two decisions of 5 December 2026, after merge5's whole gate met r73p keys 1 in Firefox (round 202's
record, its last section). Track B, built on 3c5a031. Done as a round of its own, before the review hand-off's round 78,
which is large (the first visit's weight, measured in the lab step by step) and follows as round 206.

## What was done

**1. The collection lens holds its room (a page fault: a grower's first press could land on the wrong thing).**
- What moved: on a region's, a genus's or a family's page, the lens's section was drawn only once the reference's
  entries for the grower's species came back, after the collection had opened. It was drawn above the tiles, so every
  tile moved down by its height. A press made just then met the lens, as r73p keys 1 did in Firefox.
- The frame is drawn before the entries come:
  - The lens's state has a new step, `reading`: the collection is open, a plant is growing, and the entries have been
    asked for and not yet come. The frame is drawn then, with its heading, "Matching your plants to this page…", and
    its buttons not yet live. It is filled when the entries come.
  - From the first paint where the device knows: `cultifolio.growing` is set in this device's storage whenever its
    collection holds a plant growing, and is removed when it holds none. app.html's script, run before the first paint,
    sets html[data-growing] from it. The server's page always carries the lens's frame, hidden unless that attribute is
    set, so a grower's second visit draws the frame from the first paint. Its CSP hash in svelte.config.js moves with it.
  - The example collection holds the room while it is open (`data-growing` with `data-demo`); the hint is never written
    from it.
  - A device with no plant growing gets no frame and no room, as before. "None" is said by drawing nothing, as it was.
- Every line in the frame keeps its height when it fills:
  - The lead ("You grow 1 of the 2 species of Copiapoa here.") shares one grid cell with an unseen copy holding the
    page's own total as the count. A count is never more than the total, and figures are set in tabular numerals, so the
    sentence never takes more lines than the room held for it.
  - All, Yours and Not yours are always there, inactive until the lens is filled and while you grow none of the page's
    species. Before, they appeared only when you grew one.
  - What varies has moved behind "Your plants here", a disclosure the reader opens: how many of your growing plants
    belong, which ones, next door on a region's page, the plants of a name with no page, and the foot. A move that the
    reader makes is not a fault.
- Kept: the lens's place above the tiles, its words, its marks on the tiles (an outline, which takes no room), and that it
  asks only by hash group.
- The tests now wait as a reader would: r73p keys 1 (round 202's fix, unchanged) waits for #lens-h, which is now drawn
  before the entries come.

**2. No hydration mismatch.**
- Every hydrated page warned `hydration_mismatch` (live on cultifolio.com too), which would hide a real one. There were
  two causes:
  - The layout drew the font preload in the head inside `{#if !browser}`, so the server rendered the branch and the
    browser did not. It is now drawn the same in both and stays after hydration. That is harmless: the font is already
    asked for.
  - The browse pages' tiles: the text after the climate's span in a tile's figures line was empty on the server
    wherever a species had no grown count, record low, rain or season (all of the test corpus). Svelte's client expected
    a text node there. The text now has its own span.

## Rule checks

- Rule 2: the lens's frame while it reads says "Matching your plants to this page…", never a count. A device with no
  plant growing is shown nothing, as before.
- Rule 5: /about/how names `cultifolio.growing` among the keys kept in this browser, and says the lens's frame holds its
  room and that the plants are under "Your plants here".

## Tests

- `tests/unit/r204a-lens-room.test.ts`:
  - the lens's state is `reading` before the entries come, then `ready`, and `none` with no plant growing;
  - app.html's script, run as the browser runs it, sets data-growing from the hint, and not without it.
- `tests/e2e/r204b-still.spec.ts`, in chromium, phone, firefox, webkit and phone-webkit:
  1. With a plant growing and the entries held back:
     - the frame is there, busy, before the entries come;
     - the first tile's top is the same before they come and after the lens fills;
     - on the second visit, with the hint set, it is the same from the first paint, through the collection's opening,
       to the fill.
  2. No hydration warning on the front page, a species page, /browse, a genus, a family and a region page, /about/how
     and /group, and on the entrance pages and a species page again with a collection that holds a plant growing.

## Rebuilds

None. Nothing in the corpus or the index changes.

## Gate (5 December 2026, on 3c5a031 with this round)

- r204a and r204b were run on 3c5a031 in a worktree made for the purpose and removed afterwards: r204a 1's first test
  and 2's first FAILED; r204b 1 FAILED (no section.lens before the entries came) and r204b 2 FAILED (8 warnings: the
  head's on every page, and the tiles' on the browse pages).
- svelte-check: 0 errors in 2,254 files.
- The unit tests: 7,268 passed and 1 failed. The failure was r69p's list, which must name every `<details>`; the
  lens's "Your plants here" was added to it and to r69p-disclosure's setups, and r69p, r85q and r87p-changes then
  passed 48 of 48.
- Browser, chromium and phone, no retry: r204b, r69p-disclosure, r87b, r73p, r87s2u, r87c-browse, r200b, r202b,
  r190b, r82o-csp, r84a, r196b, r63v-first-screen, r63fv-guard, smoke 1 to 4 and r62w, 238 passed and 1 failed.
  The failure was r69p P5 on plants-table (#plant-filters: two toggles for one press). It passed 8 of 8 again with
  --repeat-each=4. The disclosure is round 209's (track A), `open={filtersOn}`, so a later re-evaluation shuts one
  the reader opened; it is reported to the coordinator, not changed here.
- webkit, phone-webkit and firefox, no retry, the same files but r63fv-guard, smoke 3 and 4 and r62w: 252 passed and 5
  skipped (tests for one engine only).

## The font preload, corrected (5 December 2026, after merge5's gate)

merge5's whole app gate failed r80u layout 13 in Chromium. A collection page drawn on the device (/plants/new) raised
Chrome's "source-sans-3-latin-wght-normal…woff2 was preloaded using link preload but not used within a few seconds".

- **Why.** Round eighty drew the layout's preload inside `{#if !browser}` for that reason: the server's page preloads the
  body face, and a page drawn on the device must not. Round 204 drew the link on both sides to end the hydration
  mismatch the block caused, and so a device-drawn page drew it too.
- **What changed, keeping both guarantees.**
  - The preload is not drawn by Svelte at all. `$lib/server/font-preload` puts it into the server's HTML in
    hooks.server.ts's `transformPageChunk`, right after the charset, so it is outside Svelte's tree and hydration has
    nothing to compare.
  - It goes only into a page the server drew. SvelteKit's start script hydrates such a page with `node_ids`; a shell
    for a page drawn on the device starts without them and gets no link. A chunk that already holds one is left alone.
  - The link is as before: `as="font"`, `type="font/woff2"`, `crossorigin="anonymous"`, the same hashed asset. A link
    needs no CSP hash, and `font-src 'self'` covers it.
- **Tests.**
  - `tests/unit/r204c-font-preload.test.ts`: a server-drawn chunk gets one link after its charset, a shell and a later
    chunk none. On af32422 it FAILED (no helper). r83w 2 moved: it reads the hook's line with the helper.
  - r80u layout 13 (no unused-preload warning on /plants/new; one preload on a species page), r87l look 1 (one font
    preloaded, from this site) and r204b 2 (no hydration warning on a hydrated page) are its guards in the browser.
- **Checks.** svelte-check 0 errors in 2,258 files; the unit tests 7,283 passed (with round 206's uncommitted work in
  the tree); r204b, r80u-layout and r87l-look in chromium and phone 37 passed, in webkit, phone-webkit and firefox 56
  passed, no retry, the PC under merge5's gate.

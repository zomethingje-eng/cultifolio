# Round 331: the header's trail drawn from the route

18 December 2026, UX-5 session 2. Planned at about 09:50 UTC (the plan: round-331-plan.md in the sessions' notes folder). Built on round 318's branch under the owner's rule D126 (rounds that can be combined ride one branch, one push, one gate; each keeps its own commit and record). The two were split on 18 December (the coordinator): round 318 rides the train of 19 December alone, and this round the train of 20 December. This round's commit sits on round 318's, not on main alone: r331a 3 holds the bar at 390 px from its first frame, which needs round 318's mend of the bar's More (`.bardet` not drawn on a phone before start).

## The cause (round 318's audit)

Each page that drew a trail in the header set it in an `$effect` (`setCrumb`). An effect runs only after the page has started, so the bar's first frame had no trail, no back link and the whole wordmark:
- **on a page the server draws:** the server's HTML;
- **on a grower's page the device draws** (plants, spaces, propagation, backup, labels, sync: `ssr = false`): the app's first frame.

At start the three arrived and moved the bar:
- **1280 px:** the search box shrank from 346 to 122 px and moved right 265 px; the links, More and Add moved right 21 to 42 px.
- **390 px:** the wordmark shrank from 102 to 40 px.

## What changed

- **`src/lib/ui/crumb.svelte.ts`:** the trail from the route, `routeCrumb(route id, params, url)`.
  - **Fixed trails:** the 21 routes whose trail the route fixes (the about pages, changes, backup, labels, sync, the plants' and propagation's own pages, compare, the editor's desk) have their trails written here, the one place.
  - **Held trails:** five routes' last name is the grower's record, which only the device has: a plant, its report, a batch, its report, a space, and a photo round in a space. Here the route gives the first part, the back link's target, an empty last label and the report's own word ("Loss report" from `?kind=loss`), and marks the trail held.
- **`src/routes/+layout.svelte`:**
  - The bar draws the page's own trail if it has set one, else the route's. So the server, or the app's first frame, has the trail, the back link and the wordmark's collapsed form.
  - A held trail gets a fixed width from 961 px (`clamp(10rem, 18vw, 15rem)`, 240 px at 1280), where it shares the bar with the search box. The first width tried, `clamp(14rem, 26vw, 22rem)`, left the search box 48 px at 1280 (the first pictures, 18 December). The name's arrival then moves neither the box nor the links, and a long name ends in an ellipsis as any trail's does.
  - At 960 px and under, the trail already fills what is left before the search button, whose place is the bar's end, so nothing beside it moves.
- **The trail cut at 1280** (found in the first pictures, 18 December; on main too). With a grower's Sync drawn, "Species › Compare" read "Species › Comp…" and a species page "Cactaceae ›… › Copiapoa cine…". The bar is never wider than `--maxw` (1080 px), so this held at every width from 1240 up.
  - **The first mend, retracted:** the search field giving way first (`flex-shrink: 8`, down to 10rem) and the earlier parts ending in an ellipsis. On 19 December's pictures it still cut both trails: the trail shrank by a part of a pixel whenever the bar was short, and that drew the ellipsis.
  - **The mend (19 December):** above 480 px, as on a phone, a detail page's trail draws its own name alone.
    - The bar lights the section, Back leads to the part before, and a species page names its family and genus under the bar.
    - The earlier parts stay in the list, clipped (not `display: none`), so a screen reader reads the whole trail and r105b's list items stand.
    - From 961 px the name takes its own width, up to a held trail's (`clamp(10rem, 18vw, 15rem)`, 240 px at 1280), and does not shrink. The search field gives way, down to 10rem.
    - A name longer than that ends in an ellipsis, as before.
  - **The trail's line height kept when empty:** with the earlier parts out of view, a held trail whose name had not come was 0 px tall at its first frame and 40 at rest (r331a 1 and 3, 19 December). The trail keeps its line's height.
  - **Below 961 px it matters too:** at 900 px a plant's report page moved "Report" when the plant's name arrived before it (r331a 4); with the name alone drawn, nothing follows the held name.
- **The pages:**
  - The fixed routes' pages no longer set a trail.
  - About and Settings no longer set their one-part label, which drew nothing.
  - Sync keeps its scanner's stop on leaving, which shared that effect.
  - The held pages set their full trail once the record is read, as before.
- **Not per request:** the server never writes the module's trail. `routeCrumb` reads the route, its parameters and its address, which are each request's own, so one reader's trail cannot be drawn on another's page.

**How this differs from the plan:** the plan put each trail in its page's `load`. One table read by the layout does the same with one file in place of thirty, and it serves the device-drawn pages too, which have no server `load` to carry it.

## What a reader sees

At rest, the same bar, with three exceptions:
- **Above 480 px a detail page's trail is its own name alone** (on a phone it already was): "Compare", not "Species › Compare"; "Copiapoa cinerea", not "Cactaceae › Copiapoa › Copiapoa cinerea". Back is beside it, and the bar lights the section. The reviewer reads this in the pictures of 19 December.
- **A held trail's fixed width from 961 px:** at 1280 px a plant's trail, and the search box beside it, keep one width whatever the plant's name. The reviewer reads that in pictures (owed: 1280, 900 and 390 px, of a plant page and the compare page).
- **A plant, batch or space not on this device:** its trail is now the first part and an empty name ("My plants ›"), with the back link, where before the bar had no trail. The page says "not on this device" as before.

## Not mended here

- **The species page** (`/species/[slug]`) still sets its trail in an effect. It is session 1's (round 315 and its train). The same mend is one line there: its trail into the route's table, or `routeCrumb` reading its data. It is left to session 1, or to after 315 lands.
- **The front page has no trail** and is not touched.
- **Found and left (main's, round 280's Sync room):** on a plant's page at 1280 px, "+ Add" moves 14 px right when Sync is drawn, because the held Sync room is narrower than the drawn "⟳ Sync". Seen in this round's pictures on 18 December (at about x 1141 in the first frame, about 1155 at rest). It is on session 1's list for round 332 (shifts).

## Tests

- **r331b (unit):**
  - each fixed route exists, has two parts or more, and its page sets no trail;
  - the pages that still set one are exactly the held routes' and the species page's;
  - the held trails' parts and targets, the loss report's word, and the photo round held only with a space;
  - any other route has none.
- **r331a (e2e):**
  - **1 to 3:** at 1280, 900 and 390 px (390 also in the phone projects), on the 21 fixed pages and the five held ones, the bar's parts (the wordmark, the back link, the trail, the search, the places) have the same boxes at the first frame that has a bar and at rest, within 1 px. The held pages are checked after their names have arrived.
  - **4 (Chromium):** a plain reload's layout-shift entries name no node of the bar, on every one of those pages at the three widths.
  - **5:** two readers at once on server-drawn pages, five times over, each bar its own trail. (Its first form opened /plants/new with scripts off; the plants' pages are drawn on the device, so there was no bar to read. It now reads /about/data.)
  - **6:** at 1280 px with a grower's Sync drawn, on /compare, a species page and a plant's page:
    - the trail's own name is drawn as wide as it is (its width at `max-content` read in the same task, against its drawn width, within 0.01 px);
    - it is inside its item and the trail's box;
    - the earlier parts are still the trail's first list item, read;
    - the search field is at least 160 px.
    - On 18 December test 6 ran with no collection (no Sync) and passed while the pictures showed the cut. With Sync and the scroll widths' 1 px it passed again on 19 December. With the natural width it FAILED on the committed CSS (the species name 1.06 px short; /compare 0.06 px, which also draws "Comp…") and passes on the mend (0 on all three).
- **r85u's W14:** reads the parts drawn; a part clipped to 1 px (read, not drawn) is no longer counted as a cut part.

## The combined tree's first run (18 December)

The combined tree let round 331's prerender fault (`url.searchParams` read on a prerendered page, the build's `500 /about`) stop round 318's measurement, in B0b at 15:39 UTC. Mended in 331: the query is read only where a trail needs it, and r331b 5 holds that. Had 331 failed a second time, 318's holds would have gone back to cultifolio-r318 alone and 331 would have ridden later.

## The reader's lines

- **Round 331's entry on /changes**, 19 December: the reader sentence and four lines (src/lib/changes/rounds.ts); r87p-changes and r102b-front-words pass.
- **Round 318's line** rides with this round as its own commit (the coordinator, 19 December; it went live with none).
- **The reviewer's file:** ux-handoff\reports\2026-12-19-r331-for-reviewer.md and its 27 pictures (2026-12-19-r331-pics), queued as entry 11. The coordinator recommends the name alone.

## Checks

All under the lease, on round 331's tree on round 318 (7af9da76, main since 02:40 UTC), 19 December.

- **The build and svelte-check:** 0 errors; offline 262 (03:58 UTC, and again at each build).
- **House-rule units:** the 35 tests/unit/r85*.test.ts by glob, with r331b: 36 files, 280 tests passed.
- **The whole Chromium and phone suite** (04:15 to 05:16 UTC): 314, 286, 305, 298, 302 and 303 passed.
- **WebKit and phone WebKit:** r331a and the specs that read the bar or the trail (r85u, r105b, r256b, r214b, smoke-2, r318a, r273b), with BUDGET_SPECS: 60, 45 and 51 passed.
- **Firefox:** r331a, r85u and r105b, 17 passed and two failed, r331a 5 and 6. Both are the test's faults, not the bar's:
  - **r331a 5:** `browser.newContext: Test ended` after the 30 s limit. A context with scripts off and the config's storage state never opens in Firefox, and its first page never opens unless the test's own page has opened a site page first (r318b 1's waits, GATE-FAILURES of 18 December). The bar was never read.
    - **Mend:** the contexts take an empty storage state, and the test's page opens /about first.
  - **r331a 6:** "/compare: the last name cut inside its item", expected false, received true. The read compared every element's `scrollWidth` with its `clientWidth`. The name is an inline span, whose `clientWidth` is 0 in every engine. Firefox gives it a `scrollWidth` (50 on /compare, 95 on a species page) where Chromium gives 0.
    - The item itself: `scrollWidth` 50, `clientWidth` 50, drawn 49.67 px wide on /compare. Nothing was cut.
    - Firefox's pictures at 1280 (ff-bar-*) show "Compare", "Copiapoa cinerea" and "2026-0001 · Copiapoa cinerea" whole, the bar's parts as in Chromium.
    - **Mend:** the read skips inline elements.
  - After the mends: r331a 5 and 6 pass in Firefox, Chromium, phone and WebKit.
- **Each mended test still fails on main's code** (main's `src` at 7af9da76 built in this tree, then put back and built again; 06:32 UTC). r331a 5 and 6 FAILED in Chromium, Firefox and WebKit:
  - **5:** with scripts off the bar has no trail ("About", "Privacy" expected, nothing found);
  - **6:** "/compare: the last name cut inside its item".
- **r331a 6 on the committed CSS of 18 December** (the first mend): FAILED on the name's natural width (the species name 1.06 px short); passes on this round's CSS (0 on all three pages).
- **The push of 509846cb** (07:26 UTC, after the hook refused 70aec346 on r74-spaces: round 318's line said "places"): svelte-check and the whole unit suite passed.

## The branch gate of 509846cb, and what followed

- **Not a pass:** GitHub's gate (run 50459749143) had r331a 3 fail once in phone-webkit and pass on its retry: "/propagation/s1: a bar at the first frame", received null. Every other shard passed.
- **The cause, in the test:** it read the first frame's record right after `ready()`, which waits for `html[data-ready]`. On a page the device draws, the app can mark itself ready before the browser's first frame, and WebKit under load had not drawn one yet.
  - The test now waits for that record, polled every 50 ms on a timer (WebKit can hold frames back: r318b 3).
  - On the PC the first frame came after ready on 81 page loads in 20 repeats in phone-webkit (100 to 300 ms each), 22 in WebKit, 7 in Firefox and 1 in Chromium.
  - r331a 3, 20 of 20 in phone-webkit at two workers.
- **Then r331a 1 to 3 failed in Firefox** on the PC, 509846cb's own test as well (9 of 9 each). The first frame's record had the search box at its full 480 px and no places nav.
  - Firefox runs frames while the page is still being parsed: the bar was half read (the places nav comes after the search box), not moved.
  - It had passed at 04:00 UTC and in GitHub's Firefox shards, by timing.
  - The record is now the first frame that has the whole bar (`#main`, which follows `</header>`, parsed). Earlier frames are counted: 6 page loads in Firefox, none in any other engine.
  - r331a 1 to 3 in Firefox, Chromium, phone and WebKit, twice each: 20 of 20; r331a 3 in phone-webkit 20 of 20 again.
- **The final test on main's code** (7af9da76's `src` built in this tree, then put back): r331a 3 FAILED in phone-webkit and in Firefox, as it must. At "/about/corrections" the first frame had no Back and no trail and the whole wordmark (102 px); at rest Back, the trail, and the wordmark at 44 px.
- **docs/GATE-FAILURES.md:** two rows.
- These mends are a new commit on 509846cb (no amend: its gate is on record), pushed as usual.

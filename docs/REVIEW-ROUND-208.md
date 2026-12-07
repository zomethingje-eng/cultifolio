# Round 208: the collection's code after first paint, and a phone's print that says what it left out

The review hand-off's round 78, in part:
- step two (78.4, 78.9, 78.10): the tracker's code comes after the first paint, and a 200 kB budget for a page's first
  download is held in the build's checks;
- 78.6 brought back on the coordinator's terms of 5 December 2026: a phone fetches the species page's maps and gallery
  only when scrolled to, and a print never shows what it did not load as sea or as empty frames.

Track B, built on 8f13643 (round 206).

## What was done

**Step two: the collection's code after the first paint.**
- Before, the root layout imported the collection's store (`$lib/db/collection.svelte`), the sync engine, the vault and
  the seal statically, and some 80 components did too. Every page's first download held them, about 58 kB on the wire,
  though a reader with no plants never runs them.
- `src/lib/db/open.ts` (new) holds the four as ES live bindings (`export let collection`, `sync`, `vault`, `seal`) and
  fills them with one dynamic import, `openStore()`, once however many ask.
- `src/routes/+layout.ts` (new) awaits `openStore()` in the root universal load. On a first visit that load runs in the
  browser after the server's HTML has painted and before the components hydrate, so every component that reads
  `collection` finds it filled, exactly as with a static import. No component had to learn to wait, and no page can say
  "no plants" while the code is on its way (rule 2): until it comes, the page is the server's HTML, not hydrated.
- 78 files under src switched their imports of `collection` and `sync` to `$lib/db/open`; the layout, LockScreen,
  Today, the example and the lock read the vault and the seal through the namespaces (`vault.getMeta`, `seal.haveKey`, …).
  Only src/lib/sync/*, the store itself and open.ts import the modules directly. Types are imported as types.
- The front page drew three things that only the server needs: the TDWG region table for the Try line (43 kB
  compressed), the changelog for "Changed lately" (19 kB) and the readers' lines. `+page.server.ts` now sends the one
  region, the four changes and the three lines it shows, and Today's panel is loaded on demand (it is hidden while a
  search is typed and drawn from the collection).
- The species page's Lightbox (a grower's own photographs, full screen) loads when it is opened.

**The budget, in the build's checks (scripts/check-bundle.mjs).**
- The layout check bans `src/lib/db/` and `src/lib/sync/` as it bans backup/ and grow/, with four small modules named
  with their reasons (open.ts itself, demo.ts, types.ts and links.ts).
- New: each reader page's first download is weighed. That is Kit's two entries, the root layout's node, the page's node
  and their static imports, at brotli quality 4, which is what Cloudflare serves (twelve live chunks matched quality 4
  within 2%). The check fails a page that is over 200 kB, or whose first download reaches a chunk of the store, the
  engine, the vault or the seal (found as the chunks open.ts loads on demand, since the bundler gives only the engine an
  entry of its own).
- The collection's own pages (/plants, /propagation, /places, /today, /labels, /backup, /sync, /settings, /desk and the
  growers' writing pages) are not weighed: a grower opens them for the collection's code.
- Two pages are held to a ceiling instead of the budget, each with its reason in the script:
  - the species page, 290 kB (285 kB now, 335 kB before): its own node is 95 kB (its markup, the year panel, From
    growers, the maps' drawing). Loading those on demand is 78.9's next step, a round of its own.
  - /about/how, 220 kB (217 kB now, 269 kB before): prose that hydrates. Its live parts as small components and the
    prose as plain HTML (78.4) would bring it under. The about pages are track A's for hand-off 84, so it is left alone.
- `node scripts/check-bundle.mjs --weights` prints every page's weight.

**Weights, the first download on the wire (brotli quality 4), 8f13643 against this round.**

| Page | Before | After |
|---|---|---|
| /species/[slug] | 335 kB | 285 kB |
| / | 312 kB | 182 kB |
| /about/how | 269 kB | 217 kB |
| /about/formats | 227 kB | 173 kB |
| /compare | 208 kB | 155 kB |
| /genus/[slug] | 205 kB | 151 kB |
| /browse | 195 kB | 141 kB |
| /search | 165 kB | 112 kB |

All 30 reader pages fell by 50 to 55 kB (the store), and the front page by 130 kB. Before, six were over 200 kB; now
none is but the two held to ceilings. The figure live before this round was 343 kB on the species page (the review's).

**78.6 on the coordinator's terms.**
- A phone no longer fetches a species page's maps and gallery at idle: they come when scrolled to.
  `fetchesAtIdle()` ($lib/ui/ref/after-lead) says yes only at 701 px and wider, and never when the browser asks to save
  data (`navigator.connection.saveData`), on a desktop too.
- **Term 1: a print is never wrong.** As a print begins (`beforeprint`, after the page opens its folds),
  `markUnprinted` ($lib/ui/ref/print-gaps, new) finds every map not drawn and every photograph not loaded on this device,
  marks it so the print leaves it out, and puts one short line where it was:
  - "This map was not drawn on this device before printing. It is on the page at <the page's address>";
  - "N photographs here were not loaded on this device before printing. They are on the page at <address>", one line
    under each list.
  A map counts as not drawn when a shape still waits to be named, or when a shape named has no box yet: the map row's own
  `beforeprint` names every file, and a print does not wait for one (round 86's U1). `afterprint` takes the marks and the
  lines away; the screen never shows them.
- **Term 2: a Print control of the page's own.** Not added. The species page has no Print control, and round 78's design
  adds none; a control that loads first and prints after is a new piece of the page, for a round that designs it. The
  browser's own print, the only way a page is printed now, is covered by term 1.
- **Term 3: the desktop keeps U1.** At 701 px and wider the idle step is as it was: the maps drawn and every photograph
  asked once the lead has come, so a sheet printed from a desktop holds them (r208b 4).
- **The trade, recorded.** On Welwitschia mirabilis the idle step fetched 1.4 MB of the page's 2.3 MB (the review's lab:
  the close-up's map files and the gallery). A phone now saves that on every visit it does not scroll; a print from a
  phone holds the maps and photographs only once scrolled to, and says so where it does not.

## Rule checks

- Rule 2: a page never says "none" while the collection's code is on its way (the root load holds hydration until it
  is in; r208b 2). A print says what it did not load, never shows it blank (r208b 3).
- Rule 5: no about page says what a first visit downloads in a way this changes, nor that a phone's print always holds
  the gallery. No about edit.
- Rule 6: the build's log names every page's weight with `--weights`, and its last line the heaviest page.

## Tests

- `tests/unit/r208a-first-download.test.ts`:
  1. open.ts fills its bindings with the modules' own exports, once;
  2. `fetchesAtIdle`: desktop yes, phone no, Save-Data no, a browser that cannot say keeps the step;
  3. the print's lines;
  4. check-bundle on a made-up build: pages within the budget pass, a 300 kB page fails and /plants is not weighed, a page
     whose first download reaches the store fails.
  On 8f13643: 1 and 3 FAILED (no such module), 2 FAILED (no fetchesAtIdle), 4 FAILED (nothing weighed).
- `tests/e2e/r208b-first-download.spec.ts`, as served:
  1. the species page and the front page announce no chunk of the collection's code, and the page asks them after;
  2. My plants with that code held back never shows "Nothing here yet" or the first-ways panel; let through, the plant
     is there;
  3. a phone's print with nothing scrolled to: the line with the address, no undrawn map and no empty frame laid out,
     and the screen as it was after (@phone-only);
  4. a desktop at 1280 x 480 draws the close-up with no scroll;
  5. with Save-Data a desktop fetches no map file at idle.
  On 8f13643: 1, 3 and 5 FAILED; 2 and 4 held and guard the change.
- Moved:
  - r86m 1 (phone-only) to the phone's new rule: after the lead, no close-up file is asked and the map's shapes wait to
    be named; the world map's check is gone, since it is not within a phone's reach.
  - r86m 2 and 2b: desktop only (2b at 1280 x 480), as U1 now is.
  - r62h: its made-up build has Kit's entries, a page and the loader, since the gate weighs pages; its pass message
    names db/ and sync/.
  - r67p and r69p read `vault.vaultWritesInFlight()` and `vault.whenVaultIdle`.
- The unit tests: vitest aliases `$lib/db/open` to `tests/stubs/open-static.ts`, which re-exports the modules statically,
  so each file's `vi.mock` and `resetModules` work as before. The mount harness (tests/unit/helpers/mount.ts) opens the
  store before it mounts a component, as the root load does.
- `print-gaps.ts` inserts its line with `insertAdjacentElement`, not `after()`: svelte-check reads `Element` there as
  the Workers types' HTMLRewriter element.

Runs on this tree, 5 and 6 December 2026: the unit suite 7,305 passed (r87p's two record checks failed only until this
record was written); svelte-check 0 errors; the build's check passes; Chromium, the collection's and the species page's
specs with no retry (smoke 1 to 4, r99c, r70w, r67v, r69x, r70x, r63v, r69p, r84e, r85e, r87s2, r204b, r206b, r208b): 188
passed; r208b, r86m and r206b in Chromium and the phone: 11 passed, 1 skipped (r86m 2 needs pdftoppm, not on this PC).
r89a (a builder test) failed once under load and passed alone: unrelated.

## Lab figures

scripts/dev/r206-lab.mjs on this tree, 6 December 2026, 03:30 UTC, the phone profile of round 206 (390 x 844 at 3x,
slow 4G by Chromium's throttling, the processor slowed four times, cold, five runs, the median), a local `wrangler dev`
on the test corpus:

| Page | First paint | Largest paint | Document | Stylesheet files |
|---|---|---|---|---|
| /species/welwitschia-mirabilis | 1,252 ms | 1,252 ms | 24.9 kB | 3 (26.8 kB) |
| / | 1,236 ms | 1,236 ms | 21.4 kB | 2 (16.4 kB) |

- This lab measures paint, and a page's paint waits on its HTML and stylesheets, not on its script (the modules are
  deferred). So step two is not expected to move these figures, and they are recorded as a baseline that nothing here
  made worse; what step two saves is the script above (50 to 130 kB a page on the wire), which a slow phone downloads
  and parses before the page answers a tap.
- The comparison run on 8f13643 did not take place: its worktree was built with `vite build` alone, without the build's
  last step (attach-do.mjs), and its server did not start. Paint was not this round's aim, so it was not run again.
- The trade above (1.4 of 2.3 MB on Welwitschia) is the review's own lab figure, of the live page.

## Rebuilds and runs for the coordinator or the owner

- No dossier or index is rebuilt; nothing the corpus holds changes.
- The whole gate is merge6's, the coordinator's.

## Fixed after merge6's gate (6 December 2026)

- **Offline (r172b 3 timed out in Chromium).** The service worker's install list (scripts/offline-files.mjs) reads each
  generated node's route from its first `src/routes` import. This round's `+layout.ts` made the root layout's node import
  its universal load first, so the node read as `src/routes/+layout.ts`, which the offline routes do not name. The
  install then left out the layout's own node and its imports, 15 files (235 against 250 on this build), and a
  collection page opened offline waited for them. `routeFromNode` now reads a node by its component's route
  (`routeFromSource`). r208a 5 holds it: a node with a universal load is read as its component, and the install walks
  the layout and what `$lib/db/open` loads on demand. r172b and r80u passed after, in Chromium, with no retry.
- **r208b 2 in WebKit and Firefox (held 0).** The page was right; the test was not. Its second visit to /plants took
  the store's chunks from the engine's memory cache, which no route sees (Playwright's route turns Chromium's cache off,
  not the others'). The held visit is now a new context carrying the first one's collection
  (`storageState({ indexedDB: true })`), so the chunks are asked of the network in every engine. After the hold, the
  plant is shown in each engine. r208b in every engine, three times, no retry: 42 of 42.
- Both were run on track-b's tree with round 210's work beside them, uncommitted; neither touches it.

## Fixed after merge6's gate d (6 December 2026)

Gate d on ddc6de1 (rounds 206, 208, 217, 219, 223): 3,413 passed, 3 failed, 3 flaky. Every one is round 208's, and
none of them is round 206's or track A's.

- **r62a a11y-perf 61-5 (Chromium, 0.10086 on try and retry): a grower's front page moved as Today came.** This round
  loads Today's panel on demand, and on `/?view=mine` it was drawn by `{#await import}` after the tiles, which it pushed
  down. The view now waits for it under the skeleton it already had, with a ceiling (`TODAY_WAIT`, 1.5 s). Past the
  ceiling the view is drawn with Today's room held (`.today-wait`). The room is the panel as a new grower first sees it,
  the backup line and the frost watch's note: 99 px at 1280 px and 115 px at 390 px, measured with 2 and with 8 plants,
  margins as Today's. A panel that cannot be fetched is left out. r208b 6a (at once) and 6b (Today's chunk held until the room is drawn)
  measure the layout shift under 0.1 in both cases.
- **smoke-3:1359 (WebKit, flaky, 120.59 between two tiles of one row): the same cause.** With two growing plants Today
  always draws the backup line and the frost watch's note, about 120 px on a phone, and it came between the two
  `boundingBox` calls. It is fixed by the wait above. The test now reads both tiles in one frame (`evaluateAll`); the
  side-by-side assertion is unchanged.
- **r84g (phone, flaky, [null, null] on its first try): the test, not the page.** Under 78.6 a phone draws a map once it
  is near the screen, and the test read the maps' `href`s before the IntersectionObserver had named them. It now scrolls
  each map into view and waits for it to be drawn (`use[data-href]` gone).
- **smoke-4:44 (Firefox, flaky, no `<main>` within 5 s on the first cold `/plants`).** The pages drawn on the device
  (plants, propagation, places, today, labels, backup, sync; `ssr` false) show nothing until the root layout's load has
  filled `$lib/db/open`. That load's dynamic import starts only once Kit's entry, the layouts and the page have arrived
  and run. Before this round the store came with the page's own static imports. Now `$lib/db/preload` imports the four
  modules statically, and each of those seven layouts re-exports it (`_store`), so the page's response announces the
  store's chunks as modulepreload links with its own. The root load's dynamic import then finds them loaded.
  - SvelteKit's walk of a node's imports (`find_deps`) marks a chunk seen when it first meets it through a dynamic
    import, and then never announces it, even when a static import reaches it later. The store's chunk imports the vault
    on demand, so the vault and the seal were missing until `preload.ts` imported them first.
  - A bare `import './vault'` was dropped by the bundler (no side effects); the layouts' export keeps it.
  - The engine is then a shared chunk named for its module, with no entry of its own. `check-bundle`, r208b's
    `storeFiles` and the timing script find it by entry or by name (r208a 4's new case; FAILED on cf68a3e: "no chunk
    loads … on demand").
  - r208b 7: `/plants`, `/today`, `/propagation` and `/labels` announce all four chunks. The build's node files show
    all seven layouts announcing them and no other page.
- **r80u offline 2 (WebKit and phone-WebKit, 262 against 245 on try and retry).** By `offlineBuild` on each build: 221
  build files at aa8ce09 and at 8f13643 (round 206 adds none), 249 at cf68a3e and at ddc6de1 (track A's 217, 219 and 223
  add none). Round 208 adds all 28. With the store, the vault, the seal and the engine loaded on demand, the bundler
  split the small modules they share with the pages into chunks of their own:
  - 26 modules: accession, attach, collected-at, crypto, dates, day, demo, held-words, hlc, identity, index-client,
    keep-ask, key, limits, lock, medium, number-order, older-kind, own-fields, photo-label and its styles, pins, runs,
    season, tag, types;
  - the vault and the seal became chunks (2), and `$lib/db/open` one (1);
  - the front page's changelog chunk left (-1, read on the server).
  None of them is a share image, a large icon, a region map, a WOFF or a browse or about component. The ceiling is 272,
  WebKit's 262 with its wander of ten.

### Time to `<main>` on a cold `/plants` (scripts/dev/r208-cold-main.mjs)

Each run uses a fresh context, 1280 × 900, with the service worker blocked and no retry. The server is `wrangler dev`
on this PC (HTTP/1.1). Each build runs in its own worktree, with all three servers up at once and each warmed by one
untimed run. "The fix" is cf68a3e with only this section's files. Figures are five runs per engine, in ms from
navigation start, the median first.

| Build | Chromium | Firefox | WebKit |
|---|---|---|---|
| aa8ce09 (before 206 and 208) | **393** (352, 381, 413, 429) | **672** (612, 634, 685, 795) | **408** (391, 401, 422, 439) |
| ddc6de1 (merge6) | **535** (512, 517, 549, 563) | **997** (741, 747, 1033, 1217) | **625** (533, 612, 654, 668) |
| the fix | **650** (593, 644, 676, 706) | **903** (750, 862, 962, 1094) | **554** (488, 525, 649, 669) |

When the store's four chunks were asked for:

| Build | Chromium | Firefox | WebKit |
|---|---|---|---|
| aa8ce09 | 19 to 35 ms | 29 to 189 ms | 25 to 44 ms |
| ddc6de1 | 344 to 397 ms | 545 to 919 ms | 361 to 460 ms |
| the fix | 26 to 159 ms | 32 to 172 ms | 29 to 52 ms |

- 208 made the cold visit slower: medians 142 ms in Chromium, 325 ms in Firefox and 217 ms in WebKit, ddc6de1 against
  aa8ce09. Two causes are seen in the resource timings.
  - **The store asked late.** On ddc6de1 the store's chunks were asked 340 to 690 ms after navigation, once the nodes
    had run. With the fix they are asked with the page's own chunks (about 30 ms), as on aa8ce09.
  - **More files.** The page now waits for 94 or 95 scripts, 28 more than before. On this server, over HTTP/1.1 with
    six connections, the last script arrives at 420 to 690 ms in every build after 208, and `<main>` follows it, so
    removing the chain alone moves `<main>` little here. With the fix, the medians moved 94 ms sooner in Firefox and
    71 ms sooner in WebKit, and 115 ms later in Chromium. Chromium was later in both measuring passes that day.
    With the store announced in the Link header, Chromium gives the 94 preloads its own order over six connections,
    and the page's own chunks share them with the store's. With 150 ms of latency and 1.5 MB/s in Chromium, `<main>` came at
    3,008 to 3,023 ms with the fix against 3,045 to 3,056 ms on ddc6de1, with the file count dominating.
- On Cloudflare (HTTP/2 and 3, many files on one connection) the chain costs a round trip, which the fix removes. The
  file count costs little there.
- Grouping the split chunks back would need a Vite chunk rule in vite.config.ts. About 41 kB of them already ride on the
  species page, which sits at 288 of its 290 kB ceiling, so a group would have to keep the reader's modules apart from
  the collection's. The coordinator decided on 6 December: no chunk rule in this round. The file count is a measured cost
  only on HTTP/1.1, the local server's and the gate's, and is recorded here with these figures for a later round.

### Runs (6 December 2026, track-b's tree, with round 210's work beside it, uncommitted and untouched)

- svelte-check 0 errors. The build's check: the front page 182 kB of its 200 kB budget, the species page 285 kB of its
  290 kB ceiling (288 kB with round 210 beside it); neither announces a store chunk.
- r208b, r84g, r80u-offline, r80u-layout, r62a, r63fv-front, r135b, r81h-hybrid-tiles, r85u-frame, r172b, smoke-3:1359
  and smoke-4:44, three times each with no retry, in Chromium, phone, WebKit, phone-WebKit and Firefox: 624 passed, and
  9 failed, all r208b 6b. Its own fault: it read Today's chunk by an entry the build no longer gives it (Today is a chunk
  named for its module, since /today imports it too). Found by entry or name, r208b in every engine, three times with no
  retry: 69 of 69.
- smoke-4:44 in Firefox passed all three runs; smoke-3:1359 in WebKit and phone-WebKit passed all of theirs; r80u
  offline 2 under the new ceiling in every engine.
- On a clean cf68a3e build: r208b 7 FAILED (/plants did not announce the store), 6b FAILED (no room held), r62a 61-5
  FAILED five of five at 0.10086. 6a held there, and its header says so.
- r208b 6a and 6b are marked chromiumOnly, with the reason (r63h: layout-shift entries are Chromium's alone, so in WebKit and Firefox the
  sum was always 0 and the runs there proved nothing of the shift).
- The unit tests of round 208 (r208a): 10 of 10. Its new case FAILED on cf68a3e's check-bundle.

## Fixed after merge6's gate e (6 December 2026)

- **smoke-3:1335 (Chromium, flaky, W's heading at 239.89 against under 200.80): a letter tapped before the page had
  started.** The letters are links to the server's window at the letter (`?by=genus&from=W#l-W`), followed by the browser
  until the page has started. The failed run's snapshot showed that window, a new document. The browser's own jump added
  html's `scroll-padding-top` (`calc(var(--bar-h, 49px) + 12px)`, the bar not yet measured) to the letter's
  `scroll-margin-top` (150 px on a phone, 210 px on a desktop), so the heading sat lower than `jumpToLetter` puts it. It
  sat 46 px lower at 390 and 155 px lower at 1280, measured alike in Chromium, WebKit and Firefox; the page's jump moved it
  once the page started. Since this round, a reader's page starts after the collection's code, which its first download
  no longer holds, so the load event can come before the start, and a test's tap right after `goto` lands in between.
  - The letter's margin is now the page's place less those 61 px: 104 px at 390 and 55 px at 1280 (`--letter-land-phone`,
    `--letter-land`). The page's jump put W at 164.7 px and 115.7 px; the browser's, with the old margins, at 211.1 px
    and 270.9 px.
  - The server's window at a letter draws a screen's padding under its rows (`fromPad`), so a letter near the end is not
    clamped at the footer without JavaScript. It is dropped as `tailPad` is: once a chunk fills in above, or the rows are
    replaced. `jumpToLetter` keeps padding already there while the heading needs it, so the page's start moves nothing.
  - r208b 8: with JavaScript off, at `?by=genus&from=W#l-W`, the heading lies within 4 px of where the page's jump puts it,
    at 390 and 1280 px. With the old margins it FAILED, 211 against 165 at 390 and 271 against 116 at 1280. smoke-3:1335 is
    unchanged and now covers the tap before the start too.
- **Every test that taps right after a `goto` on a server-drawn page.** A scan found 16.
  - Five run with JavaScript off on purpose. Five follow links whose native navigation lands the same. r69x opens
    about:blank. r73p waits through `decided()`.
  - smoke-3:541 is the same letter jump, covered above.
  - Two were real, and now wait with `ready(page)`. smoke-3:1640 taps a view button on `/?view=mine`: a button, unlike a
    link, does nothing before the page has started. smoke-3:169 dispatched `beforeinstallprompt` before the page listened,
    so its negative held whatever the page did.

### The window before a reader's page starts (scripts/dev/r208-hydrate-window.mjs)

Cold runs, five each, in Chromium at 390 × 844 (mobile, touch), on `wrangler dev` over HTTP/1.1. The window runs from the
first contentful paint to the layout's `data-ready` mark, the page started. Medians in ms:

| Build, page | First paint | Load | Started | The window (range) |
|---|---|---|---|---|
| aa8ce09, `/?view=mine` | 252 | 405 | 415 | 151 (140 to 163) |
| aa8ce09, `/?by=genus` | 264 | 425 | 417 | 148 (127 to 176) |
| merge6 97519e2, `/?view=mine` | 260 | 311 | 504 | 247 (242 to 280) |
| merge6 97519e2, `/?by=genus` | 268 | 331 | 512 | 244 (196 to 301) |

- This round makes the window about 95 ms longer on HTTP/1.1. Before it, the page started about at the load event; now
  it starts about 190 ms after it.
- A button tapped in that window does nothing for a visitor. A link is followed by the browser, and with the margins
  above it lands in place.
- The coordinator's decision, 6 December: the window is recorded as it is. It is measured again on cultifolio.com over
  HTTP/2 after the deploy, with the same script, five runs in Chromium at 390. That figure is the one that counts for
  visitors.
- Track B's next small round, before 212: the view switch on `/?view=mine` becomes `?view=` links with a native
  fallback, as the letters are, with a test that each segment lands on its view with JavaScript off, and a fresh scan for
  any other button on a reader page that a visitor taps in the first second.
- Preloading the store on reader pages is out: it would undo this round.
- Corrected after round 210's build was served, 6 December: the view switch is never in the server's HTML.
  - /?view=mine and /?by=genus answer 200 with no "Your species" and no `viewseg`. The switch is drawn only where the
    device holds plants (`yourView`, `hasMine`), and the store opens in the root load before the page starts. So it
    comes as the page starts, with its handlers, and cannot be tapped in the window.
  - The reading of smoke-3:1640 above as a tap before the page started was wrong. Its ready(page) stays, as the owner's
    rule of 6 December asks of every test.
  - The coordinator's decision: the switch stays as it is. Round 214 takes the guard for ready(page) and the scan of
    the buttons reader pages do draw on the server.

#### On cultifolio.com after merge6's deploy (version 8bfbf97f, main 6b516c2, 6 December 2026)

The same script, `node scripts/dev/r208-hydrate-window.mjs https://cultifolio.com 5`, from the owner's PC over the
internet, a fresh context each run, Cloudflare's edge cache as each request found it. Medians in ms:

| Page | First paint | Load | Started | The window (range) |
|---|---|---|---|---|
| `/?view=mine` | 752 | 832 | 950 | 297 (198 to 502) |
| `/?by=genus` | 312 | 345 | 664 | 222 (144 to 352) |

- The window on the live site is about the size measured on wrangler dev (247 and 244), not smaller. The page starts 120
  to 320 ms after the load event (medians), as on wrangler dev. The first run of each page was the slowest (502 and
  255 ms), a cold edge and connection.
- So, for a visitor, a button on a reader page's first screen does nothing for about a quarter of a second after it is
  drawn, longer on a slow line. Round 214 makes those controls links and forms, which the browser follows at once.
- Five runs from one machine are a small sample on a public network; the ranges are wide.

#### On cultifolio.com after merge7's deploy (version 77bddb14, main a7b0df7, 7 December 2026)

The same script and command, from the owner's PC, with rounds 210, 214, 219, 221, 225, 227 and 229 live beside 208.
Medians in ms:

| Page | First paint | Load | Started | The window (range) |
|---|---|---|---|---|
| `/?view=mine` | 332 | 379 | 510 | 249 (146 to 306) |
| `/?by=genus` | 340 | 352 | 503 | 157 (138 to 169) |

- The window is no longer than on merge6's deploy (297 and 222), and on `/?by=genus` about 65 ms shorter. The page
  starts about 130 to 150 ms after the load event (medians), within the range of 6 December.
- The slow first paints (820 and 948 ms, one run each, and 740 ms) came with ordinary windows: the edge and the line
  set when the page is drawn, the window stays about the time the start takes.
- The buttons a reader page draws on the server are links and forms since round 214, so a tap in that window is
  followed by the browser.
- Five runs from one machine, as before: the difference from 6 December is within the ranges, so read it as no worse,
  not as better.

### Runs

- r208b 8 in Chromium, WebKit and Firefox at 390 and 1280: 6 of 6. It first timed out in every engine: it waited on the
  JS-off page's animation frames, which do not run there. It now polls the place until it holds.
- smoke-3 whole, r208b and r63fv-front, three times each with no retry in all five engines, on track-b's tree (round
  210 beside it): 619 passed and 32 failed.
  - 18 were r208b 8's timeout, since fixed.
  - Three in each desktop engine were smoke-3:228, the species page in reference order. It passes on merge6, without round 210:
    round 210's to settle, not this.
  - r208b 6b failed once in Chromium: Today's chunk was held for a fixed 4 s, and a page that started late under load
    found it already come, so the room was never drawn. It is now held until the test has seen the room, then let go.
  - Four failed once: smoke-3:207 in WebKit (addPlant, which round 221 changes) and smoke-3:1564, 1656 and 1867 in
    Firefox. The run that counts is the merged one below.

## smoke-3:1656, timed and split (6 December 2026)

Round 54's fourth finding, one test until now, ran out of its 30 s twice: once in Chromium on merge6's run of 66c1978
(cb272bf), in the wait for `#water .stop .row.ahead` at its last /today, and once in Firefox on track-b's tree, in the
wait for the "No space" stop after an earlier /today. Each failure was a 5 s expect that began with less than 5 s of the
test left. So the question was which earlier step had taken the time.

Every step was timed (a logged lap after each await, and any request over 1.5 s logged), with no retry, on builds of
aa981e9 (merge6) and aa8ce09 (before round 208):

| Build, load | Chromium | Firefox | WebKit |
|---|---|---|---|
| aa981e9, one at a time, 3 runs | 8.0 to 8.2 s | 10.9 to 11.6 s | 12.5 to 12.9 s |
| aa981e9, four at once, 8 runs | 15.3 to 17.0 s | 23.1 to 27.6 s | 14.6 to 17.1 s |
| aa8ce09, four at once, 8 runs | 12.9 to 15.8 s | 23.0 to 25.7 s | 15.3 to 16.6 s |

- No step hung. The largest step was the two plants added through the form. Under load it took a median 7.6 s in
  Firefox on merge6 and 7.9 s on aa8ce09, and 4.7 s against 4.1 s in Chromium.
- Each goto to /today took 0.5 to 1.9 s. No request took over 2 s.
- Round 208 adds about 1.5 s in Chromium under load and nothing measurable in Firefox or WebKit. No single step grew;
  the cost is spread across the 28 more scripts, round 208's HTTP/1.1 cost, recorded above.
- The test was long, not stalled: under load in Firefox its sum came within 2.4 s of the ceiling.

So, on the coordinator's rule (split it when every step is honest and only the sum is long), it is now two tests, each
in its own context with its own two plants and the 21-day rhythm:

1. A site set in Settings is watched without a reload, and a cold Today asks once for the forecast.
2. A Today page left open overnight dates the morning's watering today, and a watering dated ahead has its own row.

Nothing either checks changed. The timeout is unchanged, and no page changed.

### Runs

- On merge6's tree (aa981e9's build), five times each with no retry, in chromium, phone, webkit, phone-webkit and
  firefox at the gate's workers (2, WebKit 1, Firefox 1): 30 passed. The two tests carry no phone tag, so the phone
  projects run neither.
- Durations under that load:
  - the settings test: Chromium 18.5 to 18.8 s, Firefox 9.4 to 10.2 s with one run at 21.8 s, WebKit 8.1 to 15.9 s;
  - the Today test: Chromium 6.5 to 7.1 s, Firefox 5.5 to 6.7 s, WebKit 10.9 to 14.6 s.
- Alone in Chromium the settings test took 4.1 to 4.3 s and the Today test 1.8 to 2.0 s, with every step run.

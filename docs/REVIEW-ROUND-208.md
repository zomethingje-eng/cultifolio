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

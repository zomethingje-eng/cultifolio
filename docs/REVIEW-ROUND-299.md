# Round 299: the species page split (the year section)

The coordinator approved the split on 17 December 2026 with four conditions, and this round meets them. The year section has three parts: the year panel, the year as one chart, and the climate class with its Walter–Lieth diagram. The server still draws all three into the page's HTML as before. Their code now arrives after the first download and hydrates the server's nodes in place. Readers see no change, so there is no /changes entry.

## How it works

- **`src/lib/ui/ref/Late.svelte`.** Each part sits in a wrapper with its server markup in one `{@html}` block.
  - The block's client value is a constant `' '`. With an empty value, Svelte steps over one node when it hydrates, and the page's own hydration failed. The first draft had this fault.
  - At idle, or at once on the first press, focus or key inside a part, the part's code is fetched. Svelte's `hydrate()` then adopts the same nodes; nothing is drawn again.
  - When a part is reached by the client's own navigation, it has no server markup, so it is mounted instead.
  - Each part's markup sits in one element of its own, `div.late-in` with `display: contents`.
- **`src/lib/ui/ref/late.ts`.** Holds the loaders: one chunk, `year-late.ts`, for all three parts.
- **`src/lib/server/late-ssr.ts`.** The server's renderer, imported only by the page's server, so `svelte/server` and the parts never reach a client chunk by this path.
  - Each part's `$props.id()` ids carry a prefix of its own, such as `tip-koppen-s1`. A separate render starts its own count, and without a prefix a part's ids repeated the page's (`tip-s1` appeared twice).
- **`src/lib/ui/ref/late-ready.ts`.** The count of parts still waiting, and the record of each arrival.
  - It is a module of its own because the root layout imports it. When the layout imported `late.ts`, Kit named the late chunk's stylesheet on every page of the site.
- **The parts' styles** stay in the page's own stylesheet, through `scripts/late-css.mjs` (a Vite plugin):
  - `virtual:late-css` gathers every late component's compiled CSS, and the page imports it.
  - In the client's build, each late component's own style import resolves to an empty script, so the late chunk carries no stylesheet and Kit names none.
  - The page's sheet is 66.3 kB, as before. WalterLieth is on the list because only Koppen reaches it. UnitSwitch and Term are not, because the page uses them itself.
- **The fact row** stays in the first download.

## Weight

| Build | First download (check-bundle's measure) |
|---|---|
| 3073e80f | 288,528 B |
| This round | 264,664 B |

The ceiling stays at 296,960 B.

## The four conditions

1. **A tap is never lost.**
   - While a part's code is on its way, a press on a control (button, tab, switch, radio or slider) is kept with where it was made. Keys other than Enter and Space are kept too; on a button, Enter and Space make a click, which is kept.
   - When the code lands, each kept press and key is dispatched again on the same element. Hydration keeps the server's nodes, so the element is still the same one.
   - r299a 1 tests "Table" with the chunk held 3 s, on a desktop and on a phone (a tap there). r299a 1b tests an arrow key on the month slider. "Show in my months" is not tested: the server's markup does not hold the switch, which appears once the page knows the reader's hemisphere, as it did before the split, so it cannot be pressed before the code is here.
2. **One ready signal.**
   - Each part counts as waiting from its mount until it has hydrated. The layout's `html[data-ready]` turns only once none waits.
   - No e2e helper changed: `helpers/smoke.ts` `ready()` and `helpers/text-size.ts` already wait on that mark, so they now meet every part hydrated.
   - r299a 2 holds that the mark stays off while the chunk is held. At the mark, all three parts have hydrated with nought changes, on cinerea and humilis.
3. **Shared state reaches the parts as before.**
   - Each part's props are read from the page's own values: the values the server drew with while it hydrates, then live.
   - One event needed a fix: a "Month by month on the year's charts" press sent before the panel's code arrived. The panel took the lens bus's count at its own start, so the send was dropped. It now starts from the count at the page's start (`busFrom`), which is taken afresh on a move to another species.
   - r299a 3a covers the units (the habitat line's switch), 3b the place (Outdoors set in place, a southern site), and 3c the lens on a greenhouse. Each is changed in the page's part and read in the late part, while the chunk is held and after it has landed.
4. **A mismatch fails loudly.**
   - The changes each part's hydration makes to the server's markup are counted and must be nought. A count above nought is logged as a console error.
   - **What counts as a change.** Svelte 5 writes back every numeric attribute as it hydrates, comparing the server's string with the client's number (`x="12.5"` against 12.5). That write changes nothing. So a change is a record whose value differs, backed by a comparison of the part's markup before and after.
   - **Measured on 3073e80f's build.** Counted raw, the page's own hydration made exactly as many writes as the split, part by part: on cinerea at 390 px, 1,899 for the year panel, 639 for the one chart and 227 for the climate class.
   - **Effects after hydration** are counted apart (`effects`). These are the charts measuring their width and drawing to it, as they did after the page's hydration before.
   - **One fix.** Round 214's glossary word is a link until the app has started and a button after. It hydrated after the start and swapped while hydrating: four changes counted. A part now hydrates as before the start and swaps in its own mount, as before the split.
   - r299a 4 alters one grid line's `x1` in the server's markup of the climate class. The change is counted and logged.

## Probe against 3073e80f

Both builds were served side by side: cinerea and humilis, at 390 and 1280 px, waiting for the ready mark plus 800 ms.

- The final HTML of the year panel and the one chart is identical.
- The climate class differs only by the id prefix.
- The DOM changes inside each part are equal in number.

## Tests

- `tests/e2e/r299a-late-year.spec.ts`. Before the split there is no late chunk or `__late` record, so the file cannot run on 3073e80f. The behaviour its tests check was probed on 3073e80f's build. The split's own drafts failed:
  - 2: the page's hydration failed and the mark never turned;
  - 4's count: the glossary word swap;
  - 3c held: the dropped send.

## The hook's first refusal, and the house rules it met

- **r214a (the owner's rule of 6 December: no action before `ready(page)` after a goto).** r299a's held tests act on the page before its ready mark on purpose: the page has started (the layout's arrival mark), and the mark waits for the parts whose code the test holds back.
  - r214a's list of goto markers gains one: "// the late parts held, on purpose".
  - Each held goto in r299a carries it.
- **The mount helper (`tests/unit/helpers/mount.ts`).** It serves the page through its own Vite, which does not resolve `virtual:late-css`, so every mount of the species page failed to load.
  - The helper now takes the app's own page plugins from the one list `vite.config.ts` reads (`pagePlugins`, scripts/late-css.mjs), so a mount resolves what the built page resolves (the coordinator's condition: no second copy of the plugin in the helper).
  - The plugin gathers the late parts' styles only in a build. Served (the dev server, a mount), the sheet is empty and each late part keeps its own styles, as any component does: a served module has no compiled styles to gather, and a mount has no server markup to style before the code arrives.
- **r305c.** Its two layout tests failed in the hook's run by 52 px, the train's known flake: the lead photograph asked of img.cultifolio.com failed in the mount and its placeholder is 52 px shorter. The coordinator's fix (1d63c4a7 on round-train-307) is taken onto this branch by cherry-pick, so the hook's run is the fixed test's; at the rebase onto main it is the same change.

## The gate of 17 December on c976eca3: failed, and why

- **The failures:** r127b 1 and r148b 1 failed in Chromium, phone and Firefox. Each test holds a plant of the species in a greenhouse held at 5 °C. Each expected the year panel to open on Greenhouse by itself, and it opened on Nothing.
- **The cause** (found by reading the code; the PC was under the train's gate):
  - The year panel picks its opening lens once, in an effect, at its first run after the collection is ready, from its `plants` prop.
  - Late.svelte gives a part the server's props (its snapshot, `first`: no plants) until it goes live, so the hydration matches the server's markup.
  - It went live only after `flushSync()`, which ran the panel's effects. So the opening effect read no plants, marked itself opened, and never read them again.
  - r299a 3c did not catch it: its lens arrived by the bus ("Month by month on the year's charts"), not the opening.
- **The fix:** a part goes live between `hydrate()` and `flushSync()`. hydrate() adopts the markup with the server's props and leaves the part's effects pending. The effects then read the page's props as they are now. A change those props make is drawn in the flush, and is counted with the effects, not as a change to the server's markup.
- **The test:** r299a 3d, held and landed: a plant in a greenhouse opens the year panel on Greenhouse. r127b and r148b are run beside it before the push.

### The class, part by part (the coordinator's question of 17 December)

**Which props a held part sees.** Late.svelte gives a part `first` until it goes live. `first` is the page's props when Late was built on the client, so it is not the server's: it is the page's props at the page's own hydration, before the device's collection opens (`plants` is `[]`). After that the part gets `current`. Each prop is a getter on `live`, a `$state`, so any reactive read sees the switch.

- **What failed:** only a read that runs once and latches.
- **When it runs:** under the old order, any such read in an effect ran in `flushSync()`, on `first`.
- **The fix:** Svelte 5's `hydrate()`, like `mount()`, runs no effects and no onMount until a flush. Going live between them moves every effect's first run, and every onMount, onto `current`.
- **What the fix does not reach:** a read in the component's script itself (construction) runs inside `hydrate()`, before going live, and still sees `first`.

Read from the code, the three parts Late holds (YearPanel, Climograph, Koppen), and what each reads of its props once:

- **YearPanel:**
  - **The opening lens** (`opened`, an effect that marks itself done) reads `plants` (through `growing`). This was r127b's fault, and going live before the flush covers it (r299a 3d).
  - **`busSeen = busFrom ?? lensBus.n`**, at construction, NOT covered. But `busFrom` is the page's `$derived` of `untrack(() => lensBus.n)` keyed on the page's dossier, the same value in `first` and `current` for one page. No other `$state(prop)` initial, `untrack` of a prop, or onMount reading a prop. `mine`, `sel`, `lens`, `chartW` and `spQ` start from constants. The other effects (the site's nights, the bus, the scroller, the species search) re-run on the props they read, so they followed the switch under either order.
- **Climograph:** no read once. `mine`, `shown` and `label` start from constants; `cin` and the drawing are deriveds; its one effect (the text-size probe) reads no prop.
- **Koppen:** no state, no effect: everything is derived from its props.

So no part reads, at construction, a prop whose `first` differs from `current`. A part that ever does must not be held by Late as it stands. The fix there is for the page to pass the value only once it is final, or for Late to rebuild the part on the switch. Neither is needed today.

### The count, and which test fails on a shift

- **What the counts measure:** `mutations` counts changes to the server's markup made inside `hydrate()`, which r299a holds at 0. The first effects' changes, which now run on the live props, are counted in `effects`.
- **What holds `effects`:** no test. Each part's measuring effects (the scroller's fade, the chart widths) write to it on any page, so the claim "counted as effects" says where they are counted, not that anything holds them.
- **The new test:** what would fail on a live prop redrawing markup the server drew, and moving the page, is new: **r299a 3e**, held and landed. It counts Chromium's layout-shift entries from nodes inside the climate section, from the start to two frames after the last arrival, with no plant on the device, and expects 0.
- **The greenhouse case** (3d) changes the panel's content on purpose, as the page before the split did at its own hydration, and is not held to 0.
- **Status:** 3e passes held and landed in Chromium (0 shift from nodes in the climate section); it is tagged @chromium (Firefox and WebKit have no layout-shift entries), as r63h-engines asks of a test that reads them.

## The run before the push (17 December 2026, on 3f5bea0e)

- **3d before the fix:** with Late.svelte set back to its version on c976eca3 and the rest of the tree on 3f5bea0e, r299a 3d FAILED in Chromium, held and landed, and on the retry: Greenhouse's button `aria-pressed="false"`, the panel on Nothing, as the gate saw r127b 1 and r148b 1.
- **With the fix:** r299a (every test), r127b and r148b in Chromium, phone and Firefox: 39 passed, 2 skipped (3e in Firefox, which has no layout-shift entries), no retry, 2.1 minutes.
- **The unit suite by hand** (the hook found corpus-step.lock held and ran nothing): svelte-check 0 errors; 1 failed of 8,849, r63h-engines: 3e reads layout-shift entries and skipped the other engines in its body, where the rule asks for the @chromium tag. 3e now carries `chromiumOnly(...)` and the skip is gone; a second push follows (4a21aa4b's gate cancelled by it).

## The gate on c9d773fd (17 December 2026): one retry, outside the round

- **The checks run passed.** Every gate shard passed but firefox 3/3 (run 50143874565). There, smoke-1:649 ("sync: two devices share one encrypted vault…") failed once at line 702, device B's `openRow(b, 'log')`, and passed on its retry. So the strict gate failed.
- **The failure:** after the sync join, `details#log` was not open within 5 s of its summary being clicked.
- **The cause, found in the failed job's trace** (downloaded on the owner's yes, D69; read by session 2): late content moved the target, round 280's class.
  - The plant page's compare card ("On Kitchen sill, against its habitat") arrived above the Log in the same few ms as the click: its sheet had just come.
  - The Log moved down under the pointer. The mouse's down and up fell on different elements, so no click was dispatched.
  - A reader tapping the Log as the card arrives loses the tap the same way.
- **Two readings were ruled out first** (GATE-FAILURES has the row, with the probes' figures):
  - Mine, that the line-count effect's first pass shuts a Log opened early, cannot happen.
  - Session 2's, that the page's own auto-open races the click, did not reproduce in 22 probe runs.
- **The mend is round 316** (session 2): the card's place held, the page-ready rule counting it, tests that failed before.
- **Why 299 is not held:** the page is round 130's and 274b's, and this round touches neither. By the coordinator's D67, 299 goes for a fresh gate on this commit.

## Noted for a later round

- The coordinator found this while fixing r305c on 17 December. On the live page at 390 px, a lead photograph that fails to load moves the page up 52 px, because the placeholder's box is shorter than the photograph's. This is a layout-shift item for a later round, not 299.

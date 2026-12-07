# Round 214: every first-screen control works before the page starts

The owner's rule of 6 December 2026, (b): no control a visitor may tap in the first second may depend on the page having
started (hydration) alone. Prefer a link or a form with a native fallback; never just disable it. Every browser test
waits with ready(page) after a goto before it taps, fills or checks, unless it runs with JavaScript off on purpose.
docs/GATE-FAILURES.md counts HYDRATION three times: r84g, smoke-3:1335, and smoke-3:1254 before them.

Track B, on cc04fae (round 210), 6 December 2026. This replaces the view-switch round: that switch is never in the
server's HTML (REVIEW-ROUND-208, the corrected reading of smoke-3:1640), and the coordinator decided to leave it as it is.

## Plan (written before the code)

### The survey

Round 210's build was served with wrangler dev and each reader page read in Chromium with JavaScript off, at 390 and
1280 px. The survey lists every visible button, summary, input and select. A `<summary>` opens a `<details>` without the
page having started, and an input inside a form with an action submits, so those are fine. Everything below is a button
that does nothing until the page starts.

| Page | Control | Where | Proposed, then decided |
|---|---|---|---|
| every page | More (top bar from 901 px; the phone's tab bar) | first screen | Proposed: a link to a new page, /more. Decided (the coordinator): no /more page; More is a `<details>` holding the same links, in the top bar and in the phone's tab bar, and the script takes it over once the page starts |
| every page | a term's tip (Term.svelte: DLI, Habitat zone, CITES, Köppen, USDA zone, RHS band, Cold floor, cells, …) | first screen on the front and species pages | a link to the term's entry in /glossary (or its section of /about/how where the glossary has none); once started, the tap opens the tip as now |
| / | See the example collection | first screen, visitor | a link to /plants?example=1, whose page enters the example when it starts; once started, the tap does as now |
| /?by= (the catalogue) | A–Z, show the letter index (phone) | first screen | a link to the index (`#letters`), shown by `:target` before the page starts; once started, as now |
| /?by= | Not now (the welcome's ×) | first screen | Proposed: a form setting a cookie. Decided: recorded as harmless, no cookie. A tap before the start leaves the welcome up, which a visitor reads as nothing having happened yet; no figure, page or record is touched |
| /genus, /browse | Filters (phone) | first screen | a link to the rail (`#bv-rail`, already a GET form with an action), shown by `:target`; once started, as now |
| /species | the six figures' buttons (Cold … Ground) | first screen | links to their own `<details>` (`#six-cold` …), which open on arrival; once started, as now |
| /species | Compare (sent disabled until the tray is read) | first screen | a link to /compare?s=<slug>; once started, it adds to the tray as now. Not disabled before the start. |
| /species | Follow, Share card | first screen | Proposed: both inert until the start. Decided: Follow is a link to My plants with the species named (`?want=`), whose page adds it to the Wanted list, says so and offers Undo; Share card is inert in its room and named "not ready yet" to a screen reader, the one recorded exception (it draws the picture on the device, from the page's own figures, so it has no server answer to fall back on) |
| /species | °C \| °F (hidden until the page started, round 84's A13) | first screen | Decided: a form sent by GET to a new server route, /api/units, which sets the units cookie as the browser does and sends the reader back to the page, drawn in those units; once started, the press is answered in the browser as now |
| /species, below the first screen | the year panel's switches (the lens, My or Its months, Chart or Table, Köppen–Geiger or Walter–Lieth), the photograph filters, Show all photographs, Copy, "revision and day read" | below the fold | Recorded, not changed: no visitor reaches them in the first second. The ready(page) guard holds the tests. |

### The guard (r214a)

- tests/unit/r214a-ready-guard.test.ts scans every spec.
  - It flags a goto followed by a tap, fill or check with no ready(page) or `data-ready` wait between, in a test that
    does not turn JavaScript off.
  - Each file may hold no more places than it held on 6 December (BASELINE: 103 places in ten files, smoke-3 49 and
    smoke-1 27 of them). A new spec may hold none.
  - A file that loses some must lower its number, so the count only falls.
- Giving the 103 places their wait is the backlog, for later rounds, smoke-1 to smoke-4 first.

### Budgets it can move

- Each reader page's first download (check-bundle): the links add a few bytes to each component. The species page has
  2 kB of headroom (288 of 290 kB) and /about/how 2 kB (218 of 220 kB).
- The offline install count (r80u-offline): no new page; it moves only if a shared chunk splits.
- Layout shift (r62a, r79f-steady): Follow and Share card keep their room. Nothing is drawn later than now.
- The first-screen fits (r156b): the six figures, the actions row and the bar keep their sizes. A link is styled as the
  button it replaces.

### User flows it touches

- The menu, from every page.
- A term's tip.
- Entering the example from the front page.
- The catalogue's letter index on a phone.
- Genus and browse filters on a phone.
- The species page's six figures, Compare, Follow and Share card.

### Specs it changes or adds

- New: r214a (unit), and r214b (JavaScript off: each control above reaches its fallback at 390 and 1280).
- Likely moved: the menu specs (r58 and r60's keyboard and focus tests, smoke-3:404), the tips' (r103's terms), the
  example's (r69x), and the switch's (r84e: it was hidden before the start).
- All are named once the code is written, and run in all five engines with no retry before the commit.

## What was done

Each control is drawn as its native form on the server and until the page has started (a `live` flag set in onMount);
once started, the same button as before replaces it, unchanged.

- **More** ($routes/+layout.svelte): a `<details>` whose `<summary>` is the bar's More from 901 px and the phone's More
  tab, holding the menu's links (the example as a link, below), drawn in the menu's own place and styled as the menu
  (`.menu-early`), so it opens over the page as the menu does. Whether the swap moves the layout is r62a's and r156b's
  to measure (Runs). Once the page starts, the
  script's menu replaces it; a More opened before the start is opened as the script's menu, so nothing closes under the
  reader.
- **A term's tip** (Term.svelte): a link to its entry in /glossary. Every term holds a glossary entry (all 12), so none
  is left without one and none links to a section of /about/how.
- **The six figures' names** (HabitatLine.svelte): links to their own panel (`#six-cold` …), whose summary is shown before
  the start and opens it; once started, a panel named in the address is opened as a tap would.
- **Follow**, "Add to wanted" since round 221 (FollowButton.svelte): a link named as the button is, to My plants, `/plants?want=<slug>#wanted`, on the existing page (the Wanted
  list is at its foot; there is no /plants/wanted). Once that page has started it reads `want`, takes it out of the
  address (replaceState, so a reload adds nothing), adds the species to the Wanted list and says so ("Added Copiapoa
  cinerea to your wanted list.") with an Undo; a species already there is said to be there. If the reference does not
  answer, it says not added, never that the species is not there (rule 2). The address is read in afterNavigate:
  replaceState from a page's onMount during the first hydration threw (the router's root not yet set) after it had
  changed history, and nothing after it ran.
- **Compare** (CompareButton.svelte): a link to /compare?s=<slug>, not disabled.
- **Share card** (ShareCard.svelte): the one recorded exception. It draws the picture on the device from the page's own
  figures, so there is no server answer to fall back on. Before the start it is drawn in its room, `aria-disabled`, and
  named "Share card, not ready yet" to a screen reader.
- **°C | °F** (UnitSwitch.svelte, and a new route, src/routes/api/units/+server.ts): a form sent by GET to /api/units with
  the units and the page's path. The route sets `cultifolio.units` as the browser does (a year, the whole site, Lax,
  Secure over HTTPS) and nothing else, and answers 303 to the page, which the server then draws in those units (the page
  cache's key carries the units). It goes back to a path on this site only: another host, a scheme, `//`, `/\`, a
  control character, or a path that parses to one beginning `//` (`/.//host`) goes to the front page, so the route is no
  open redirect. It answers no-store and noindex. It is a GET, not a POST: a form POST met SvelteKit's cross-site check
  under wrangler dev, and a units cookie needs no such guard (a link from elsewhere can only change the units). The
  switch is no longer hidden before the start (round 84's A13 hid it because it did nothing).
- **The front page's "See the example collection"**: a link to /plants?example=1; My plants enters the example once
  started, and takes `example` out of the address. The menu's example is the same link before the start.
- **A–Z on a phone** (/?by=): one link to the letter index, `#letters`, before and after the start; once started the
  script takes the tap (it moves the letters under the pinned row and puts the keyboard on the first). It is never
  swapped for a button, so nothing in the catalogue's bar is replaced as the page starts.
- **A letter tapped before the start** (round 208's server window at the letter): once the page started and the rows
  before W came in above it, W sat 75 px low (240 against under 200 px at 390; merge6's gate e had it as smoke-3:1335,
  239.89). The page's `growBefore` dropped the window's padding in the same step as it put the rows in, so the page was
  too short to hold W under the bar, the browser clamped the scroll and the correction fell short. Now the scroll is
  corrected with the padding still there, and only the padding the view still needs is kept (`tailPad`). It showed in
  round 214's runs because smoke-3:1344 (then 1335) taps a letter with no wait, and its tap now comes before the start
  more often.
- **Filters on a phone** (BrowseView.svelte, /genus and /browse): a link to the rail, `#bv-rail`, shown by `:target`
  before the start (the rail is a GET form with an action already); once started, a rail named in the address is opened.
- **Not now** (the catalogue's welcome): recorded as harmless, the coordinator's decision. A tap before the start leaves
  the welcome up; nothing else happens.
- **Left as they are, said here as the coordinator asked**: the lens's "Turn the lens off", "All", "Yours" and "Not
  yours" (Lens.svelte) are drawn only on a device with a collection (`html[data-growing]`, set by the script), so no
  visitor without the script sees them; they are disabled only while the lens matches. PinButton's "Pin this view" is an
  invisible, `aria-hidden`, unfocusable placeholder holding its room until the start. None has a native form: each
  reads or writes the collection on the device.
- /about/how's list of requests names /api/units (one sentence; the about pages are track A's, told to the coordinator).

## Tests

- `tests/unit/r214a-ready-guard.test.ts`: the guard (above). A goto marked `// JavaScript off, on purpose` or `// before
  the start, on purpose` is left out (r214b's). On d26afde: FAILED (no such test).
- `tests/unit/r214c-units-back.test.ts`: /api/units's way back keeps a path on this site with its query and fragment, and
  sends every foreign or ambiguous address to the front page. On cc04fae: FAILED (no such route).
- `tests/e2e/r214b-before-start.spec.ts`: with JavaScript off at 390 and 1280, More (bar and tab), a tip, a figure's
  name, Follow, Compare, Share card, °F and back to °C, the example link, A–Z and Filters; with JavaScript, /api/units
  setting the cookie only and refusing foreign return addresses, the Wanted landing once with Undo, the example landing,
  and More opened before the start found open once started. The phone's controls are tagged @phone at 390. On cc04fae:
  every test FAILED. 11: a letter followed before the start keeps W under the bar once the rows before it come in
  (scripts held, the tap before the start, then let through); with the old growBefore it FAILED two of two.
- Moved, as the served HTML now holds a link where it held a button:
  - r103c (a term as served is a link to its glossary entry), r87v and r92a (their text reads a term's link as its word),
    r186a 3 (a figure's name as served is a link to its panel).
  - r84e 6: with scripts off the switch is shown and is a form returning to the page (hidden from round 84 to 213).
  - The disclosures' list (r69p): More's two disclosures, drawn only before the start, are listed and said to be pressed
    by r214b, not by r69p's spec, which waits for the start.
  - r75h: a goto marked `on purpose` is left out, as r214a leaves it out.

## Runs

Unit (from PowerShell, 6 December 2026): 7,572 passed and 3 failed on the whole run. One failure was r92a, a term's
link (moved above), and it then passed. The other two were timeouts under the whole run's load, and each passes alone
(for merge7's gate to watch):
- tests/unit/r69w-server.test.ts, "W2: the listing budget holds for walks in flight … what a walk did not use is given
  back: a small vault is pulled a thousand times in an hour, one after another": "Test timed out in 20000ms". Alone it
  takes 15.3 s, three quarters of its 20 s, so a loaded machine takes it past the limit. Its file took 23.4 s in the
  whole run.
- tests/unit/sync-engine.test.ts, "the pull cursor > 501 batches that arrived in the same second all arrive: the second
  page continues after the (arrival, key) pair": "Test timed out in 20000ms". Alone it takes 1.8 s. Its file took 56.7 s
  in the whole run.
- Neither is touched by this round.

Browser (track-b's tree, round 210 and its fix beside it, 6 December 2026, no retry, three workers, one each for WebKit
and Firefox):
- First, in Chromium and phone, the specs that read the changed controls: 431 passed and 2 failed. The failures:
  - r62ba N10, 399 px wide at 320 with 200% text: round 210's Growing panels, fixed there (REVIEW-ROUND-210).
  - smoke-3:1344, a letter 75 px low: the letter landing above, fixed here.
- r214b 11 against the old growBefore: failed two of two. With the fix: four of four in Chromium and phone.
- Then the whole set in chromium, phone, webkit, phone-webkit and firefox: 1,222 passed, 0 failed, 1 skipped, in
  45 minutes. The set was the 33 specs that read the changed controls (smoke-1 to smoke-4 among them), r214b, r69p,
  r210b, r208b, and the budget specs r80u-offline, r62a, r62ba, r156b and r79f-steady.
- First downloads (scripts/check-bundle.mjs): the species page 289 kB of its 290 kB ceiling, 1 kB more than round 210
  (the links and the panel's way back). /about/how is 218 kB of 220 kB. Every other reader page is within 200 kB, and no
  reader page loads the store's chunks.
- svelte-check: 0 errors (its 2 warnings are in the plant page, untouched).
- The window before a reader's page starts, on cultifolio.com after merge6's deploy: REVIEW-ROUND-208.


## Rebuilds and runs for the coordinator or the owner

- No dossier or index is rebuilt.

## After merging merge7 (6 December 2026)

- Merged as 0f08ed1b (merge7's rounds 219, 221, 225 and 227 into track-b). Then, run in all five engines with no retry at
  the gate's pace (two workers, WebKit and Firefox one each): r214b, r210b, r126b, r127b, r156b, r186b, r225b, r84e and
  smoke-3: 360 passed, 11 failed, 1 skipped. The 11 were two tests in each engine, both faults of the merge, not load:
  - r210b 4 expected "mol a day", which round 221 made "mol/m²/day". Moved.
  - r214b 2 to 4 found no Share card with scripts off. Round 219's noscript style in app.html hides every
    `type="button"` but a term's, so Share card, which needs the script, is hidden with scripts off. That is right, and
    the test now says so. Its inert placeholder, named "not ready yet", is for the moment before the start with scripts
    on: a new r214b 12 holds the scripts and checks it, then the button once started.
  - The same noscript style made a term's word plain text (`.term .tw`), which hid round 214's working link to the
    glossary as text. It is now `.term button.tw`, and r214b 4 checks the link keeps its look.
- Then r214b and r210b in all five engines: 78 of 78. r84e and r186b, which also run with scripts off: 51 of 51.
- The species page's first download is 296,771 bytes against its ceiling of 296,960: 189 bytes of room after merge7.
  /about/how is 224,059 bytes of 225,280.


## After merge7's gate b (6 and 7 December 2026)

Merge7's gate b (64be07a) failed r86m 1 (r86m-labels.spec.ts:15) in WebKit with the page error "ResizeObserver loop
completed with undelivered notifications"; alone, with no retry, it failed 5 of 10 in webkit and phone-webkit. The
coordinator's probe showed the error during a client-side move into a species page. Track A's tree (faffbb7, without
rounds 210 and 214) gave 0 of 8.

What it was:
- The cause was not round 214's swaps. The proposed fix went first: each of round 214's controls starts as its button
  once the app has started (below). With it, r86m and the new r214d still failed: 17 of 64 in webkit and phone-webkit.
  With round 214's species-page components undone, r214d failed 4 of 10 in phone-webkit. With track A's YearPanel and
  species page (no round 210), 0 of 10. With track A's YearPanel alone, 1 of 10.
- A probe that wrapped ResizeObserver and kept the callbacks before each error found the same frame every time (6 of
  8): YearLows' figure and the year panel's charts measured, then an observer on the `html` element, after which
  WebKit threw. That observer is Climograph's. It watched the page's root to see the reader's text size change, but the
  root's box also changes whenever anything on the page is laid out again. Round 210's panels and year panel settle in
  the same frame as the charts, so the root changed again after its notification. The root is the top of the tree, so
  WebKit could not deliver that change and threw.

The fix:
- Climograph watches a probe one rem wide and no height inside its figure ($lib/ui/Climograph.svelte). The probe changes
  size only with the text, which is what it was watching for.
- Round 214's controls (Term, HabitatLine's six, Add to wanted, Compare, Share card, the front page's example and
  A–Z) start as their buttons on a client-side navigation: `$lib/ui/started.ts` holds a flag the root layout sets in its
  onMount, after the first page's components have mounted. So a fallback is drawn only in the server's first paint,
  never after the app has started, and no control is drawn twice on a move. It was not the cause, but it is right on its
  own: on 64be07a every move into a species page drew the fallbacks and swapped them.

Tests:
- r214d (new, every engine and the phone): a client-side move from /about/how into a species page draws no fallback at
  any moment (a MutationObserver set before the tap sees none added or swapped out), and the page throws nothing while
  its map and charts come into view. On 64be07a it FAILED 8 of 8 in chromium and phone-webkit (the wanted link swapped
  out). With the started flag alone, r214d and r86m still failed 17 of 64 in webkit and phone-webkit.
- With both changes, r214d and r86m 1 ran 16 times each in webkit and phone-webkit: 64 of 64 passed, with no
  ResizeObserver error.
- Then r214b, r214d, r85e, r61w (both read Climograph with larger text) and r86m, in chromium, phone, webkit,
  phone-webkit and firefox, with no retry at the gate's pace: 115 of 115. r214d again, after its fixed wait became
  goneQuiet (r85q): 20 of 20, four times in each engine.
- svelte-check 0 errors. Unit 7,627 passed and 3 failed in the whole run. Two were r85q on r214d's fixed wait, fixed.
  The third was r213g's second taker, a load timing; it passed alone. Then r85q, r213g, r214a and r75h alone: 274 of 274.
- The species page's first download is 296,419 bytes of its 296,960 ceiling, 541 bytes of room. /about/how is 223,984
  of 225,280. No rebuild; not pushed.

## After merge7's gate c (7 December 2026)

Gate c (5b83552) passed with one flaky test, of the same family: r62l clock 3 (r62l-plant.spec.ts:81) in WebKit threw
"ResizeObserver loop completed with undelivered notifications" on its first try and passed on retry.

What it was:
- It did not show beside the daily run at one worker: the wrapping probe ran r62l clock 3 84 times in webkit with no
  error. It needs the gate's load.
- A run that logged every observer's delivery along the flow (/plants, a plant injected, /plants/r-fast, Apply, back to
  /plants) found only the root layout's two observers deliver there:
  - the bars' heights (the top bar and the tab bar, written to the root as --bar-h and --tab-h);
  - the tab bar's fit, which sets data-small and data-icons on the bar and so changes the labels it observes. Its labels
    were delivered 40 times on /plants alone.
  Both wrote to the page inside the observer's call. A write there is laid out again within the browser's loop of
  observers, and under load a change landed where WebKit could not deliver it.

The fix (the rule, for every observer of the app's): an observer's call only asks for a frame, and its writes happen in
that frame, outside the loop.
- The layout's bars and tab bar fit: in the next frame, with the frame cancelled when the observer goes.
- SelectMode's bar (it observes the body too, for rows that move the bar without resizing it): its existing next-frame
  `soon` in place of `place`.
- Add's bar on /plants/new: in the next frame, measured once at the start so its padding is there from the first frame.
- Left as they are, with the reason: Climograph's text-size observer (it watches its one-rem probe since gate b; only the
  text moves that box); propagation's fade (it flips a class on an absolutely placed gradient, so the observed scroller
  keeps its box); the front page's settle observer (already in the next frame).
- The four charts' size bindings (bind:clientWidth on Climograph, WalterLieth, YearLows and the year panel's charts) are
  Svelte's and set their width inside the call. Each figure's width is its column's, so a redraw at that width does not
  change it. They stay, named in r214e.

Tests:
- r214e (new, unit) checks, over every file under src/:
  1. every ResizeObserver writes in the next frame, or is named with its reason;
  2. nothing observes the page's root, and the body only from an observer that writes in the next frame;
  3. the size bindings are the four charts' figures.
  On 5b83552, 1 FAILED with the layout's two, SelectMode's and Add's observers. On 64be07a, 2 FAILED too (Climograph on
  document.documentElement).

Runs, with no retry, one worker beside the daily run:
- r62l clock 3 in webkit (not tagged @phone, so it does not run in phone-webkit), and r86m 1 and r214d in webkit and
  phone-webkit, 16 times each: 78 passed, 2 failed. No ResizeObserver error. The two were r62l clock 3 with another page
  error, WebKit's cancelled-fetch message for /service-worker.js (below).
- r62l, r60, r61a, r62a, r62ba, r63h, r214d and r86m in chromium, phone, webkit, phone-webkit and firefox: 248 passed,
  1 failed. No ResizeObserver error. The failure was r60 2 in webkit, a name check left on "checking…" past 10 s.
- Both alone, 24 times each in webkit: 48 of 48.
- svelte-check 0 errors. Unit 7,637 of 7,637, r214e among them.
- The species page's first download is 296,721 bytes of its 296,960 ceiling, 239 bytes of room. /about/how is 224,051
  of 225,280. No rebuild; not pushed.

WebKit's cancelled-fetch message for the worker's script (r62l clock 3):
- The message: name "Cannot load http", message "/127.0.0.1:4173/service-worker.js due to access control checks.".
  This is the word WebKit uses for a fetch a navigation cancels, as r62l already says of /api/sheets (round 69, round 76).
- A trace from a failing run (webkit, 1 of 16 with r86m 1 and r214d beside it) shows:
  - the test's goto back to /plants at 218,742.959 ms;
  - the plant page's /api/sheets "Load request cancelled" at 218,745.947;
  - this message at 218,799.877, 57 ms after the goto, with no stack;
  - the plant page's own fetch of the script never completing, while /plants's first visit and the next /plants each
    fetch it with a 200.
  So the goto cut off the plant page's registration of the worker. Nothing on the page threw.
- New with merge7 or older:
  - On merge7's code (ab7068c, and the run before it), with r86m and r214d beside it in one worker: 3 of 32.
  - On 6b516c2 (merge6's last merge), r62l clock 3 with r86m 1 in webkit and phone-webkit, 32 times: 96 of 96, never
    seen. That run left out r214d, which 6b516c2 does not hold.
  - Alone, 48 times on each tree: never seen.
  It is a matter of when the registration's fetch is still in flight at the goto, and it shows with merge7's timing.
- r62l sets aside only this site's own address, the script's exact path and WebKit's exact wording, with the name
  "Cannot load http". Checked: the trace's error is set aside; another name, another host, a query on the path and
  another script are not. Then the same mix 32 times: 160 of 160. The message did not come in that run, so the set-aside
  was not exercised there.

## The ready() backlog cleared (7 December 2026)

The coordinator's next item after merge7's deploy: the 103 places r214a's BASELINE held when the rule came, a goto
followed by a tap, fill or key before the page had started. Hand-off 82 was read first against round 180's record: the
review's round 82 (the genus sheet, CITES points rounded) is all built, and the live Mammillaria sheet holds its record
counts, so nothing of it is left to build.

- Each of the 103 places now waits with `ready(<page>)` on the goto's own line, after its statement: smoke-3 49, smoke-1
  27, smoke-2 10, smoke-4 8, r60 3, r73p 2, r100c, r64f and r78i 1 each (102). r73p imports the shared helper; the
  others already had one.
- r100c's goto keeps `waitUntil: 'commit'` and then waits: its observer, an init script, records which of the card and
  the preview came first whenever they come, so the wait changes nothing it measures, and the file is no longer set
  before the input's handler is bound.
- r69x X2's place was `second.goto('about:blank')`, a page away from the app that never starts, followed by a tap on the
  other tab. The scan now leaves out a goto to about:blank (a case in r214a 1), as it leaves out a test with JavaScript off.
- BASELINE is empty: no spec may hold a place. On a7b0df7's specs with it empty, r214a 2 FAILED in each of the ten files.

Runs, with no retry, after track A's quiet timings (PW_WORKERS 2, WebKit and Firefox 1): the ten specs and the budget
specs in chromium, phone, webkit, phone-webkit and firefox, 609 passed, 2 failed, 2 skipped (38.5 min).
- smoke-4:133 (chromium; the text at 200% at 320 px): `#tabbar a` named Today twice. Its loop over nine routes went
  to each and measured the tab bar with no wait, and before the page starts the tab bar's More is round 214's
  `<details>` fallback holding the early menu, with a Today link of its own. The scan counts a goto followed by a tap,
  not by a read, so it did not list this one. The loop now waits with ready(page). TEST kind.
- smoke-3:1887 (webkit; a hundred Tab presses checked under the bars): the test's 60 s ran out in its last forty
  presses on the species page. Not touched here; it already waits with ready(page), and its own comment puts it at
  36.6 s of its 60 in WebKit alone. LOAD kind.
- Alone, four times each with no retry: smoke-4:133 in chromium 4 of 4, smoke-3:1887 in webkit 4 of 4. r214a 246 of 246.
- A goto followed by a read, not a tap, with no wait: 189 places in 34 files by a rough count (a wait within the next
  three lines). Many are on purpose (offline pages, first-paint and network counts). Widening the scan to them is
  proposed to the coordinator as a round of its own.

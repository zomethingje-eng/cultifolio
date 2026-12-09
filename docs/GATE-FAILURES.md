# Gate failures and their causes

The owner's rule of 6 December 2026: every real failure of a whole gate (a test failed on its retry, or passed only on
its retry, so the strict run failed) gets one line here with its cause and its fix. A cause seen twice gets a guard (a
test or a check that fails before the gate) in the round that sees it the second time. Every round reads this file
before it plans. Kinds: NETWORK (a test that waited on the internet), BUDGET (a limit moved), HYDRATION (a tap or a read before the page started), LATE DRAW (something
drawn after the first paint moved the page), ENGINE (one engine's metrics or behaviour), LOAD (a test near its time under
the gate's load), TEST (the test itself was wrong).

| Gate | Test | Engine | Kind | Cause | Fix |
|---|---|---|---|---|---|
| merge5 a | r161a 1 | all | TEST | two growers' tests shared one species | track A |
| merge5 b | r80u layout 13 | four | LATE DRAW | the body face preloaded on a page drawn on the device, unused | 9b53328, 07da176: the preload in the server's hook only |
| merge5 b | r141b 2 | webkit | TEST | engines took each other's reports down on one species | 9b2a5eb: a lock file per species |
| merge6 a | r172b 3, collection | all | BUDGET | round 208's offline install left out the layout's node | cf68a3e, r208a 5 |
| merge6 a | r208b 2 | webkit, firefox | TEST | the memory cache kept the first download | cf68a3e: a new context |
| merge6 d | r62a 61-5 | chromium | LATE DRAW | Today drawn after the tiles (shift 0.1009) | 96e5637: Today with the tiles, a held box |
| merge6 d | r80u offline 2 | webkit, phone-webkit | BUDGET | 208's split chunks, 262 files against 245 | 96e5637: the 28 named, ceiling 272 |
| merge6 d | r84g | phone | HYDRATION | the maps read before drawn | 96e5637: `drawn()` |
| merge6 d | smoke-4:44 | firefox | LOAD | cold /plants: the store's chunks requested late | 96e5637: the device layouts announce the store's chunks |
| merge6 d | smoke-3:1359 | webkit | LATE DRAW | Today moved the own tiles 120 px | 96e5637; the test reads one frame |
| merge6 e | smoke-3:1335 | chromium | HYDRATION | W tapped before hydration: the browser's own jump lands lower | 66c1978: the native landing equals jumpToLetter's, r208b 8 |
| merge6 (track B's run) | smoke-3:1656 | chromium, firefox | LOAD | a long test's sum near 30 s under load | d26afde: split in two |
| merge6 f | r156b 1 | webkit | ENGINE | round 221's "Add to wanted" wrapped the actions row: the six at 942 px | track A |
| merge6 (217, 219, 206, 208) | r119b 3, r116b 3, r138b 1, r119b 4 | chromium | LOAD | "Adding…" past 5 s: the next page's code fetched only after the press | round 223 (93e0645): fetched while the form is open |
| track A's run of 225 (bfd9a88) | smoke-2 "not reached" | firefox | LOAD | "Adding…" past 5 s: the name check, the writes and the navigation summed under load (round 229 measured each, the worst 3.4 s in 240 Adds) | round 229: helpers/added.ts, r229a |
| merge7 a | smoke-1:588 | chromium, webkit, firefox | TEST | round 210 put two more disclaimers in the note ("nothing there says", "It does not say what the plant will do."), and the test stripped only the old one's wording | 64be07a: the test strips each disclaimer; the comparisons' line says "your location" |
| merge7 b | r86m 1 | webkit, phone-webkit | ENGINE | "ResizeObserver loop completed with undelivered notifications": Climograph observed the page's root, which every relayout changes, and round 210's panels settle in the frame the charts measure | 5b83552: a one-rem probe inside the figure |
| merge7 b | r99c 2 | webkit | LATE DRAW | passed on its retry; alone 10 of 10. Named at its second sighting (merge8 a): the same cause | round 220 |
| merge7 c | r62l clock 3 | webkit | ENGINE | the same message: the layout's bar heights and tab-bar fit wrote to the page inside their ResizeObserver callbacks | ab7068c: every observer writes in the next frame; r214e |
| merge8 a | r99c 2 | webkit | LATE DRAW | Settings drew "Your own fields" (round 207) only once the collection opened, moving everything under it 109 px; a press on "Set the passcode" whose mousedown came before the move and mouseup after landed on the form, so no submit (a probe logging the events: 2 of 40 in WebKit, mousedown on #lock-set, mouseup and click on the FORM). /backup's count line arrived the same way (26 px) | round 220: both drawn from the first paint; r99c waits for the collection; r220 |
| merge9 a | r102b 2 | node | TEST | round 238's reader line ran 29 words, past the changelog's 24; the round ran r87p and the about tests, not r102b | round 238's fix: the line in 24 words |
| merge9 b | r62bw 320 × 640 family, r62ba N10 | chromium | LATE DRAW | round 238's line on /changes held a bare address (https://doi.org/10.5281/zenodo.24952177, 41 characters), which cannot wrap: the front page's catalogue, which shows the newest lines, was 509 px wide at 320 px with text at 200% | round 238: the line says "with its own DOI"; r87p fails on a word past 24 characters in any line or reader sentence |
| unit runs of rounds 180, 219 and 214 | r69w W2 "given back" (with sync-engine's 501 batches) | node | LOAD | 20 s timeout under the whole run's load: a thousand pulls in a row, each waiting the fake bucket's timer, which Windows rounds to its 15.5 ms clock tick (15.5 s alone, 15.8 s in the whole suite; the vault's pull under 0.2 ms) | round 231: the test's bucket answers on the next turn (`nextTurn`), 43 ms; r231a |
| unit runs of rounds 180, 214 and 219 | sync-engine "501 batches … all arrive" | node | LOAD | 20 s timeout under the whole run's load: no timer; 501 seals, posts and a two-page join, 0.7 s alone and 11.0 to 21.4 s in a whole run, every part slowed alike by the CPU | round 233: its own time, 60 s (three times the worst), the reason beside it; r233a |
| round 231's whole unit run | r213g 1 | node | ENGINE | Windows answered EPERM on creating the lock while the last holder's copy was still being deleted, and `exclusive` threw on any code but EEXIST | round 233: EPERM and EBUSY looked at again for up to 2 s, then failed naming the code; r233b |
| round 241's changed specs, five engines (before any gate) | smoke-2 "pages about your own plants…" | chromium, webkit, firefox | TEST | round 239 turned LEAD_PHONE_Q80 on and the plant page's species photograph is asked through the 500 px helper (round 206), so it is the `q80/` copy; the test waited for the original's address | round 239's follow-up: the test waits for `q80/inat/700/medium.jpg` |
| round 241's changed specs, five engines, twice | r188b 2 | firefox | LOAD | about twenty pages in the default 30 s: 11.8 s alone, past 30 s with three workers beside the daily run | round 241: its own time, 90 s, the reason beside it |
| round 241's changed specs, five engines | r241b 8 | firefox | ENGINE | a tab's jump lands at 128 or 129 px (a fractional scroll rounded) | round 241: one height to within 1 px |
| round 241's changed specs, five engines | r241b 7 | phone | LATE DRAW (one sighting) | with the database held, every heading from From growers on stood 66 px lower before the collection opened than after; not seen again in 120 runs of a probe that records every block's height (30 at three workers, 90 at six), cause not found | none yet: a second sighting gets a guard |
| round 242's gate a | r64f 7 | webkit | LOAD (one sighting) | the service worker still installing after 65 s (`{"controller":false,"installing":"installing"}`), its install copying the site's files while a page build read the 62 GB download from the same disk | none yet: the gate run again with the disk quiet; a second sighting gets a guard |
| round 243's gate a | r64f 7 | webkit | LOAD (second sighting: round 242's gate a) | the first worker still installing at 65 s again, its retry 2.4 s, this time with no build reading the disk: not the disk alone. The install waited on each of its two hundred files with no limit, so one request that never answered held it | round 243: each install file let go after 30 s and said, as a failed one always was (`precacheAll`, src/lib/core/sw-keep.ts; r243b) |
| round 243's gate a | r214b 11 | phone-webkit | HYDRATION? (one sighting) | a catalogue letter followed before the page started: W not under the bar within 10 s once the rows before it came in (10.9 s; its retry 1.9 s). The poll said no figures; WebKit has no scroll anchoring, so the page's own correction (`fillBefore`, src/routes/+page.svelte) is all that holds W | the poll now says where W, the bar's foot and the scroll were last; a second sighting is read from them and gets a guard |
| round 243's gate b | r60-review-server "/48" | unit | CLOCK | a walk of 200 requests on the real clock across 17:40:00 UTC, a boundary of the server's ten-minute rate windows, counted two windows: 160 stopped where one window stops 176. The same walk on the real clock stood in r213e, r61h, r82o and sync-hardening | round 243: every such test starts one second into a window (`atWindowStart`, tests/unit/helpers/window-start.ts; r243c) |
| round 243's gate c | r189b 4 | webkit | LOAD (one sighting) | the species page's loss offer for a dead plant (`#write-gone`) not drawn within 10 s of pressing Write a report; it waits on the collection opening and on `./moments` loaded on demand (FromGrowers.svelte); its retry 5.5 s | none yet: a second sighting gets a guard (the offer drawn without the chunk, or the test waiting for the collection) |
| round 243's gate c | r67p P6 | webkit | LOAD (one sighting) | the menu opened on /plants with no link marked the current page within 10 s; its retry 3.0 s. Gate c ran beside my own svelte-check, unit runs and component screenshots in the same tree, as r189b 4 did: load the gate does not have alone | gate d run with nothing beside it; a second sighting gets a guard |
| round 243's gate d | r77c, r82u 2, r84e 6, r84u P4 and A13, r87c 7 | firefox | NETWORK | each timed out at 30 s on both tries: a page whose load waited on the internet. The fixture's photographs are made-up addresses on the real hosts; r77c's page with scripts off (not routed) asked img.cultifolio.com for nine and one was never answered in Firefox (curl: 0.1 s). Alone, four of six failed in one run, none in the next | round 243: Firefox's tests ask nothing of the internet, every address but the test server's refused at once (OFFLINE_FIREFOX, playwright.config.ts); the six 18 of 18; r243b fails with the guard off |
| round 243's gate e | r86f U3 1b | phone (Chromium) | NETWORK (second sighting: gate d) | /?view=mine drawn whole, its load never fired in 30 s; passed on its retry. Gate e stopped there, 30 minutes in (strict: it could not pass) | round 243: every engine's tests ask nothing of the internet: the browsers' proxy is a stand-in (scripts/dev/no-internet.mjs, the third webServer) that answers every outside address 502 at once. A closed port was tried first: WebKit on Windows took 2 s a refusal, one after another (r243b's page 18.5 s); the stand-in, 0.67 s. The failed specs and the guard's, 212 of 212 in five engines |
| round 243's gate g | r64f 7 | webkit | LOAD (third sighting: round 242's gate a, round 243's gate a) | the first worker still "installing" at 65 s, with each install file held to 30 s since gate a: something past a file's fetch held it (an abort WebKit's worker did not honour, or a cache write that did not return); its retry 2.4 s. Everything else in gate g, 3,905 tests, passed first time | round 243: the whole install ends at 40 s with what it has, whatever is open (PRECACHE_ALL_MS, precacheAll); r243b's two new unit tests FAILED on 95417826; r64f 7 four of four in WebKit, 2.1 to 2.3 s |
| round 243's gate h (first pass) | r80u offline 3 | webkit | LOAD (first sighting) | offline, the tab bar's Today clicked from /plants and the address still /plants after 10 s; the trace holds no build file missing from the worker's cache (the one request it could not answer was /api/growers/open, offline by design) and Today's styles loaded; its retry passed. Alone, 8 of 8 in WebKit and the WebKit phone | none yet (first sighting); the gate run again |

Repeated causes and their guards:
- HYDRATION (r84g, smoke-3:1335, and before them smoke-3:1254 in round 62): a unit test that fails on a spec tapping
  after goto without ready(page) (track B's viewseg round), and controls with a native fallback.
- BUDGET (r172b, r80u): the budget specs always run in the gate's first pass (scripts/predeploy-order.mjs
  `BUDGET_SPECS`, r215g, 6 December 2026).
- LATE DRAW (r80u layout 13, r62a, smoke-3:1359): each round's plan names the layout-shift and first-screen specs it can
  move and runs them in every engine before its commit.
- LATE DRAW, the collection's opening (r99c 2 in merge7 b and merge8 a): r220 holds the browser's database 1.5 s and
  fails on any control on /settings, /backup, /sync or /labels that moves when the collection opens (round 220,
  7 December 2026).
- LOAD (smoke-4:44, smoke-3:1656): a test whose sum under four workers passes 20 s is split.
- LOAD, Add's wait (round 223's four, smoke-2 in round 225's run): every wait on a plant's address after Add goes
  through tests/e2e/helpers/added.ts (`addAndWait`, `waitAdded`: 10 s, an Add over 5 s logged, the form's state said when it runs out);
  r229a fails on a bare one (round 229, 6 December 2026).
- ENGINE, ResizeObserver loop (r86m, r62l, merge7 b and c): r214e fails on an observer that writes to the page inside its
  callback or observes the root (round 214, 7 December 2026).
- LOAD, a unit test's timer loop (r69w W2 in rounds 180, 219 and 214): r231a fails on a loop of 200 or more awaits in a row
  over the shared fake bucket's timer; such a loop uses `fakeR2({ wait: nextTurn })` (round 231, 7 December 2026).
- LOAD, a unit test's honest work past 20 s in a whole run (sync-engine's 501 batches): measured alone and in the whole
  run, then its own time of two to four times the worst, the reason beside it; r233a (round 233, 7 December 2026).

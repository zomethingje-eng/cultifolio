# Round 350: housekeeping (r331a 4's flake found; the Safari probe's /growers timings)

The coordinator's round of 21 December 2026, on round-350 from b32072e5. It carries 349d's closing line and two
GATE-FAILURES rows the coordinator asked for (fda051af). Nothing in it changes what a reader sees.

## 1. r331a 4, the layout shift on reload (GATE-FAILURES: two sightings, cause not found, the trace lost both times)

**The hunt.** r331a 4 alone in Chromium on the PC: 60 runs at PW_WORKERS=2, --retries 0, trace kept on failure, in
three batches of 20, the lease released between them. It failed 5 times in 60 (1, 4, 0). Every failure named the bar's
text, or what stands after it in its row:
- **at 1280:** the main nav, the add button, "More" and the "/" hint, three times, each on /about/corrections, the test's first page;
- **at 900 and 390:** the search button, twice.

**The cause.** The site sets its faces with font-display: swap over fallback faces scaled to the web fonts' metrics
(src/lib/ui/theme.css, rounds 44 to 87).
- **The swap:** a face that lands after the first layout sets the same words a few pixels wider or narrower than the fallback did, and the bar's later items move. Chromium names each moved item in a layout-shift entry.
- **When it happens:** the trace shows the load: /about/corrections answered in 1,992 ms. The fonts came from the cache in about 1 ms, but swap gives them no block period, so a busy first layout can be drawn in the fallback.
- **Held, it repeats:** with the fonts held 300 ms (a probe, not committed) the bar moved on the first page at 1280 three times in three; with no hold, never.
- **The timing:** a face is used as it lands, and document.fonts' loadingdone is dispatched after it. The entries came at 391 and 355 ms, loadingdone at 449 and 390 ms.

**The fix, in the spec.** The nudge is the fallback faces' known residue. It is not what r331a 4 guards (the bar drawn
from the route, unmoved at start), and changing how the faces load would change what a reader sees, outside this round.
- **r331a 4** now records each of the bar's entries with its time, and the times faces landed. An entry within a second of a face landing, either side, is kept apart and named in an annotation; any other entry fails as before.
- **r331a 4b (new)** holds the fonts 300 ms on three pages at 1280, with no grower's state first (a page opened before would put the fonts in the memory cache, where no hold reaches them). It needs no other entry, and at least one entry told apart as a face's. Under the old count it failed 3 of 3.

**After the fix:** r331a 4 passed 60 of 60 in three batches of 20 (PW_WORKERS=2, --retries 0), and 4b 5 of 5. The
trace setting stays as it was in the gate's config: the cause is found.

## 2. The Safari probe's /growers timings printed empty

**The run of 20 December** (2026-12-20-r345-safari-live.md): the opens ran, but "the ten timings printed empty ("none
read")".

**The cause.**
- **The frame never loaded:** scripts/dev/safari-probe.mjs timed each of the ten opens of /growers in a same-origin frame, and every page refuses to be framed (hooks.server.ts: X-Frame-Options DENY, and the CSP's frame-ancestors 'none'). So the frame never loaded /growers.
- **So each open answered null** after its 20 s, and `times.join(', ')` printed a null as nothing.
- **Seen in two engines:** Playwright's WebKit and Chromium on cultifolio.com, the old frame script: `{"null":true,"at":"no document"}` in both.

**The fix.**
- **A window, not a frame:** the probe opens /growers in a window it opens itself. The header governs frames, not windows; the window is of the same origin, so the opener reads the window's own clock, from its start to html[data-collection=open], every 2 ms, as the frame was meant to be read. On cultifolio.com: WebKit 584, 553 and 545 ms; Chromium 209, 166 and 166 ms.
- **Where Safari blocks the pop-up:** the window answers so, and the probe moves the top window to /growers instead and reads its clock between two polls ("880 to 930 (polled)"), returning to /about after.
- **Every one of the ten** prints a figure or why there is none (scripts/dev/safari-probe-words.mjs, apart from the probe so a test reads it without Safari). The slowest and the count over 1,000 ms read figures only, with "read: N of 10".

**Not yet seen:** whether real Safari opens the window or blocks it. That shows on the owner's next run of the
workflow (by hand, in the Actions tab).

## Tests

- **r331a 4 and 4b** (changed and new): as above.
- **r350a** (unit, new): the 20 December answers (ten nulls) print as ten reasons, read 0 of 10; a window's figure, a polled range, a blocked pop-up, a timeout and an error each print as themselves. It FAILED on b1cd2a69: no such module, and the probe printed blanks.

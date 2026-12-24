# Round 390: a page is drawn before its scripts are asked for (24 December 2026)

Design's entry 19 left one question: on a 4G-like line a species page's sans arrives in time in none of 30 first visits. Looking for why found something larger.

**What was measured** (the live site, Chromium's trace, 80 ms and 9 Mb/s): the sans reaches the browser 0 to 20 ms after it begins to lay the page out. It shares the line with the page, two sheets, two serif files and 83 scripts of 273 KB, which SvelteKit names in the response's first bytes. Nothing in a first view needs the scripts.

**Now** a page the server drew names its scripts just before the one that starts it, after its text (`src/lib/server/script-preload.ts`, the hook). A page drawn on the device keeps them in the header: it has nothing to draw before them. A page built ahead (the about pages, /changes) named its fifty in its head; they move as well.

**Measured** with the live pages replayed from this PC over HTTP/2, the two orders by turns, Chromium at 390 px, empty cache (two species pages, 12 loads each on 4G, 5 on the slow line; medians):

| Line | First drawn, before and after | Ready to press, before and after | Sans in time, before and after |
|---|---|---|---|
| 4G-like, 80 ms, 9 Mb/s | 652 to 664 ms, 608 ms | 1,335 to 1,371 ms, 1,300 to 1,319 ms | 6 of 24, 8 of 24 |
| Slow, 150 ms, 1.6 Mb/s | 2,268 to 2,300 ms, 1,124 ms | 4,107 to 4,278 ms, 4,359 to 4,449 ms | 2 of 10, 0 of 10 |

- On the slow line a page is ready to press 2 to 8% later. That is the price.
- **What this is not:** a cure for the sans. It is still a race the sans often loses. A smaller file would win it, but its licence reserves the name "Source", so a file cut again must be renamed, inside and out. Left.
- **The figures are a model.** Chromium's throttling shares the line evenly between files; a real line lets the page and its sheets go first, so the gain there may be smaller. To be measured on the live site after the deploy.

**Tests:** r390a (the rule), r390b (as served; every script a page names is one it asks for).

**Checked on this PC:** svelte-check clean; the specs that watch loading in Chromium, phone, WebKit and Firefox, and every spec that opens a page built ahead in Chromium and phone, all passed on the first try.

**The first gate (0771c6fb) was not a strict pass:** r67h disclosure 4 failed once in phone-WebKit (four frames read, where it asked for six; nothing had moved) and passed on its retry. The page it opens is drawn on the device and is served as before. The test's own wait was the fault: it counted only the requests begun after it was called, so with the name check already out it could end before the late answer the test is about, and its count of frames told how fast the machine was. It now waits for the answer's words and asks for a frame after them. Twenty of 20 with four at once in phone-WebKit; with the room under the field taken away it fails in both phone engines.

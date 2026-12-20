# Round 345: the desktop front page's first paint no longer waits on its photographs

20 December 2026. Round 328's decision C (docs/REVIEW-ROUND-328.md, "The run (19 December 2026)"): in WebKit at desktop
width the front page painted nothing until its photographs had arrived. r328p measured first paint at 10.07 s after a
10 s hold, every time, at the load event; at 390 px it painted at once. The coordinator's brief: find the cause first
(the hero's photograph boxes, a font, or the layout waiting on image sizes), then mend it before 16 January. The
mend must be held by a WebKit paint test at 1280 px (first contentful paint under 2 s with the photographs held 10 s),
with pictures before and after for the reviewer.

## The cause

It is none of the three, though fonts are half of it. WebKit's rule for painting a page that is still loading
(LocalFrameView::checkAndDispatchDidReachVisuallyNonEmptyState, read from WebKit's source):

1. once it has counted more than 200 characters of text, or more than 32 x 32 px of picture, it paints;
2. short of that, once parsing has finished, it paints unless a stylesheet or a font is still loading;
3. otherwise it waits for the load event, and the load event waits on the photographs.

What it counts, found by measurement (below) where the source would not say:

- **No text in a web font still loading when the text is laid out.** The front page's text is all in Source Sans 3,
  Source Serif 4 or Source Code Pro, preloaded, and arriving at about 0.27 s. By then the page's text has already been
  laid out, and WebKit does not count it later. At 1280 px the first screen holds about 1,230 characters, none of
  them counted.
- **No SVG whose width is a percentage.** The hero's year strip (YearStrip, `width: 100%; height: 48px`) is 370 x 48 px
  on the first screen, about 17,760 px², and WebKit counts none of it. The same SVG at a fixed 370 px, or even a fixed
  22 px, is counted.
- **No photograph that has not arrived.**

Each part of rule 1 fails at 1280 px. Rule 2 fails too: parsing ends while the fonts are still loading. So the page
waits for the load event. At 700 px and narrower the phone's tab bar is shown. Its five icons are 18 x 18 px SVGs with
fixed sizes, about 1,620 px², and they pass the 32 x 32 threshold, so the page paints at once. That is why the hold
began at 701 px, not at the 640 px breakpoint the first readings suggested.

The pictures do not decide it either way. Hiding every `<img>` still holds. Neither does any single block of the first
screen, nor JavaScript: with JavaScript off it still holds.

## How it was found

Every reading was taken in Playwright's WebKit on the PC, on round-345's build at cc06c6d7, under the PC lease. The
readings came from scratch specs that are not kept. In every run, all photographs were held 6 s, at 1280 x 900 unless
the width is named.

**The method's own trap.** Any Playwright command sent to the page during its load lets WebKit paint: an evaluate, a
screenshot, a wait on the page, a routed document. Twelve of the first variants painted at about 150 ms for that reason
alone. The valid method sends nothing between the navigation and the end. It waits on Node's clock, changes the page
only through init scripts, and reads `first-contentful-paint` at the end. A second trap: an init script that appends a
style to `document.documentElement` at the document's start appends to nothing, because there is no root element yet,
so every CSS variant written that way was void and was run again with a MutationObserver. r345p keeps the first rule;
its header names it.

| Variant (1280 unless named) | First contentful paint |
|---|---|
| as built | 6,084 to 6,258 ms (the hold's end) |
| 701, 800, 1000 px | held |
| 700, 641, 640, 390 px | 115 to 207 ms |
| every font file refused (404) | held |
| system-ui on every element | 238 ms |
| every `<img>` hidden | held |
| 150 characters added at DOMContentLoaded, in the page's font | held |
| the same in `font-family: serif`, `monospace` or the local stand-in faces (`--ui-local`) | 146 to 227 ms |
| the same in `'Source Serif 4'` | held |
| 300 characters as 60 nodes, in the page's font | held |
| 700 px, the tab bar hidden | held |
| 1280, the tab bar shown | 170 ms |
| 1280, the tab bar shown, its icons hidden | held |
| 1280, the tab bar shown, its labels hidden | 191 ms |
| the year strip's SVG at a fixed 370 px, or 22 px | 169 to 210 ms |
| the wordmark at 34 x 34 px | 171 ms |
| the year strip's SVG `width: 100vw; max-width: 100%` | 208 ms; 1000 px: 159 ms |

Every font and stylesheet finished by about 0.34 s at both widths (resource timing).

## The mend

src/routes/+page.svelte, the hero's year strip:

```css
.heroyear :global(.ystrip svg) { width: 100vw; max-width: 100%; }
```

`100vw` is a fixed length once computed, so WebKit counts the strip. `max-width: 100%` caps it at its box, so it draws at
the width `100%` gave it (370 px in the hero at 1000 and 1280 px). The rule is scoped to the front page's hero. YearStrip
on the species pages is unchanged: no hold was reported there. The comment above the rule gives the reason.

The pictures before and after, in WebKit and Chromium at 1280 and 1000 px, are pixel-identical (the "before" taken
with the rule reverted on the same build): the hero box 400 x 784.7 px and the strip 370 x 48 px in both.

What it rests on: the strip is drawn whenever the lead has the six figures (`data.leadSix`). The page's own rule
already ensures that, as the coordinator asked to be checked. `leadOf` gives a lead only from a record whose climate is
`ok` with its extremes, and `sixPropsOf` is null only where the climate is not `ok`. So no species can lead without its
strip. r345a holds the two rules together, over every fixture record and for each climate status that is not `ok`. The
one gap left is a second read of the lead's record (`leadD`, +page.server.ts) failing after the first succeeded, a
failed read and not a rule. r345p also fails if the fixture's lead draws no strip.

## The test

tests/e2e/r345p-first-paint.spec.ts, in the WebKit desktop project only (the other projects list it as skipped):

- at 1280 x 900 with every photograph held 10 s;
- nothing is sent to the page until one reading at 3 s;
- it asserts that photographs were asked for, that the hero's strip is drawn, and that first contentful paint came in
  under 2 s.

On the build without the mend it failed 3 of 3 (no paint by 3 s). With the mend it passed 5 of 5.

If the hero ever loses its strip, or the strip's width rule is changed, r345p is the test that will say so.

## Checks

On the PC, under the lease:

- **The 76 spec files that open the front page**, in Chromium and phone, on cc06c6d7 with the mend: all passed in four
  holds (106, 145, 148 and 275), 7 skipped. One test passed only on its retry: smoke-3:944, the photo viewer's three
  photographs stored at once (`.phgrid .ph` 0 of 3 on 14 polls in 5 s). That is the photo store's load tail, the cause
  GATE-FAILURES has for e24c956b (smoke-1:329), not this round. Run 20 times in Chromium at two workers with no retries,
  it passed 20 of 20. The fix that row gave the others is given to this expect too (15 s), in its own commit.
- **The pictures before and after**: pixel-identical (above).
- **The branch moved onto main at 8171b33d** (train 1220f), which changes none of the round's files. Then:
  - a fresh build, then r345p and BUDGET_SPECS in WebKit and phone-webkit: 52 of 52;
  - r87rec-changes, r342a-changes-reader, r102a-front and smoke-3:944 in Chromium and phone (16 of 16); smoke-3:944 in
    WebKit and phone-webkit (1 of 1);
  - the house-rule unit tests with r87p, r87rec and r102b: 757 passed. One timed out at 10 s, r85q-reverts 1 (the sync
    log's catch-up). It failed while 56 files ran at once and passed alone in 1 s. It is not this round's (no file of the
    sync touched), so it is noted here, not mended;
  - pre-push.mjs (svelte-check and every unit file): see the commit.

## Not done here

- The species pages: YearStrip is the same SVG there, and their first screens were not measured. No hold has been
  reported on them.
- The real Safari: round 328's Safari run is what put the desktop hold on record. This round's readings are Playwright's
  WebKit. GitHub's Safari probe (safari-probe.yml) can confirm it in the next run.

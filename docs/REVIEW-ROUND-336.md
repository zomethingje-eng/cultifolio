# Round 336: the photographs pill takes its taps on a phone when the lead photograph loads

18 to 19 December 2026. A live fault found by round 319's photograph guard (r241b 3 failed on the phone project once
the suite's photographs loaded), made its own round by the coordinator (D126: a live fault's fix is not held behind a
larger round). The branch stands on main 7af9da76 (round 318 live, 12761ab3), rebased from 14d8f5e2 without a conflict.

## What a reader sees

On a phone (a touch screen), a species page whose lead photograph has loaded: a tap on the "N photographs ›" pill over
the photograph goes to the page's photographs again. Before this round it opened the photograph's own page (the same
address as the photograph's credit), because the credit's tap area covered the whole photograph. Nothing on the page
moves: of the six pictures of the hero (below), three are byte-identical and three differ only in how Chromium
blends the photograph's edges, by a level or so.

## The fault

- Under a coarse pointer, theme.css gives the hero's credit an invisible 44 px tap area: `.hero .cred::after`,
  absolutely positioned, `top: 50%`, `min-height: 100%` (round 81).
- Round 320 drew the loaded hero's credit under the photograph, `position: static`
  (`.hero.photo:not(.failed) .cred`). The `::after` was then placed against the nearest positioned ancestor, the whole
  `.hero.photo`, and covered the photograph and the pill above it.
- The browser suite never saw it: every photograph there failed (the hosts refused) until round 319, and the failed
  hero's credit is absolutely placed, so its area stays on its own line.
- Probe (round 332's tree with round 319's stand-in, the phone project, 390 × 844): the six points 5 px and 1 px above
  the pill, 1 px inside its top and bottom, 1 px and 5 px below, each met `a.cred` with the photograph loaded, and the
  pill with it failed. In the chromium project (a fine pointer) the pill took all six either way.

## What changed

`src/routes/species/[slug]/+page.svelte`, one line after the loaded credit's rule:

- `.hero.photo:not(.failed) .phbox { z-index: 1; }`: the photograph's box (the photograph and the pill on it) is drawn
  above the credit's 44 px area. The photograph and the pill take their own taps; the credit's area answers where the
  box is not, its own line and, under a finger, the gap between it and the photograph. The credit itself is not moved.
- The overlays drawn over the page all stand above 1 (the top bar 60, the menu 65, the bar below 70, the section tabs
  50), and the name card does not overlap the photograph at any width (theme.css:883 resets its overlay margins; the
  species page gives it only margins below or beside), so the new stacking order covers nothing else.

Two earlier forms failed their holds and were not pushed:

1. `.cred { position: relative }` and `.phpill { z-index: 1 }`: theme.css's overlay offsets for the credit
   (`right: 12px; top: 10px`), ignored while static, applied once relative, and moved it 10 px down and 12 px left.
   r241b 3, r61w's phone credit test and r76p strip 4 failed in all five projects (19 December, about 00:10 UTC).
2. The same with `top: auto; right: auto`: r76p strip 4 still measured the credit cut at 390 px in every engine (a
   relative credit's contents measure otherwise), and the test's tap 6 px under the credit line met the name card,
   which is drawn over that strip on main as well (about 02:40 UTC).

## The test

r241b 3 (tests/e2e/r241b-leftovers.spec.ts) now loads the lead photograph (`servePhotos`, the photograph hosts answered
by the test, the service worker blocked as in the whole file) and asserts:

- the lead photograph loaded (complete, a natural width);
- each of the six points is the pill's;
- the credit line takes a tap at its middle, and under a coarse pointer 3 px above it, between it and the photograph
  (its 44 px area; below the credit line the name card is drawn over that area, as on main).

On fe982902 (the test on main 7af9da76's code): r241b 3 failed in phone and phone-webkit ("a tap at -5 px from the
pill's top"), passed in chromium (a fine pointer). On the round (f07a7d18): passed in all three.

## Checks

All on 19 December (UTC), under the PC lease, PW_WORKERS=2, PW_WEBKIT_WORKERS=1, PW_FIREFOX_WORKERS=1, retries 0
except where said.

- The test on main's code (fe982902, built): r241b 3 failed in phone and phone-webkit, as above; 10 passed.
- The round (f07a7d18, built): r241b, r61w and r76p in chromium, phone and phone-webkit (retries 1, none used): 32
  passed.
- The specs that open a species page's hero, in all five projects: r156b-first-screen, r183b-tracker-look,
  r186b-phone-species, r241b-leftovers, r270b-desktop, r316a-sheet-held, r320a-species-lead-held, r61w-pages,
  r62h-harness, r62w-pages, r63fv-front, r67p-pages, r76p-strip, r79f-steady, r80u-plant, r81u-a11y, r81u-phone,
  r82u-pages, r85m-merge, r86m-maps, r86w-words, r87l-look, r87pd-predeploy, smoke-1, smoke-2, smoke-3.
  Chromium and phone 325 passed; Firefox 90 + 164 passed (two parts); WebKit and phone-webkit 90 + 53 + 172 passed
  (three parts). None failed, none flaky.
- The house rules: every tests/unit/r85*.test.ts by that glob, with r74, r69p-disclosure-list, r109a and
  r63h-qa-removed: 40 files, 300 tests passed (the first run found the scratch picture spec's fixed sleep, r85q; the
  spec was never committed and was moved out of the tree).

### The pictures

The hero with the lead photograph loaded (the test's 240 px photograph), cut to the hero, at 390 px and 1,280 px in
chromium, phone and phone-webkit; before on main 7af9da76, after on the round. Kept with the hand-off reports
(ux-handoff\reports\2026-12-19-r336-pics), with a picture of each difference.

| Picture | Result |
|---|---|
| phone, 390 px | byte-identical |
| phone-webkit, 390 px | byte-identical |
| phone-webkit, 1,280 px | byte-identical |
| chromium, 1,280 px | 2,265 pixels, at most 4 of 255 levels, on the photograph's bands |
| chromium, 390 px | 25 pixels: one of 13 levels at the photograph's top-right corner, the rest at most 8 |
| phone, 1,280 px | 84,982 pixels of at most 8 levels on the photograph's bands; 60 of 9 to 51 levels, all on the photograph box's four rounded corners |

The pill, its words, the credit line and every other mark are the same pixel for pixel. The z-index gives the box its
own stacking context, and Chromium draws the photograph and its rounded clip as a layer of its own, blended a level or
so otherwise; WebKit does not differ. The coordinator judged it explained (19 December) and kept this form; it goes to
the reviewer with the reader line.

Correction (the reviewer's reply 51, entry 9, 19 December, made in round 332's commit): the pill is not the same pixel
for pixel in all six. In phone at 1,280 px, 100 of the pill's pixels differ by 1 level, at x 902 and 1,147: the pill
lets the photograph's new layer show through slightly. Nothing a reader can see.

## For the reviewer (through the coordinator: ux-handoff\reports\2026-12-19-r336-for-reviewer.md)

The round's words, in src/lib/changes/rounds.ts:

- The reader line, shown on the front page among the three newest changes (`latestReaders(3)`), on /changes, and as
  the Atom feed entry's title (round 342, 19 December: /changes did not draw it then, and no version of the page had;
  it does from round 342, under each round's heading): "On a phone, the photographs pill over a species page's lead photograph takes you to its
  photographs again, not to the photograph's own page." (24 words.)
- Its two lines, on /changes and in the feed entry: "With the lead photograph loaded, a tap on the pill opened the
  photograph's own page instead: the credit line's tap area, made for a finger, covered the whole photograph." and "It
  covers the credit line alone now, and the pill takes its own taps."

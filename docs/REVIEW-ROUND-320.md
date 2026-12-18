# Round 320: a species page's photograph that fails late moves nothing under it

The coordinator's order of 18 December 2026, from the reviewer's reply 34 and r305c's 52 px. On round 322 (640c30ba).

## What was wrong

A species page draws its lead photograph's box, 4:3 on a desktop and a third of the window's height on a phone, with the credit's line under it. When the photograph failed, the page drew a different hero (`.hero.photo.failed`): the box alone, with the placeholder and "The photograph's own page" over it. So a failure heard after the page was drawn took away the credit's line and its margin, and everything under the photograph rose:
- at 390 × 844: 23.5 px (the line's 17.4 px and its 6 px margin) in this round's reading;
- 52 px in r305c's mount, where the credit wrapped to two lines;
- at 1280 × 900: 25 px.

## What changed

`src/routes/species/[slug]/+page.svelte`. The failed hero is now drawn with the loaded hero's structure:
- The photograph's box (`.phbox`) holds the placeholder, with "The photograph's own page" and the photographs' pill over it as before.
- The credit's line is drawn under the box (`.credkept`):
  - It holds the same words the loaded credit holds, so it wraps where the loaded one wraps.
  - It is hidden with its room kept (`visibility: hidden`) and is out of the accessibility tree (`aria-hidden`). It is a span, not a link, so it is not in the tab order.
  - This is round 309's rule for the front page's credits.
- The CSS follows: the failed hero takes the loaded one's margin and the box's size at every width. The rules that sized the failed hero on its own (4:3, 260 px in the two-column top, the phone's clamp) are gone, since the box now carries them.
- Print still hides the failed hero.

Readers see it in /changes (round 320): "Where a species' photograph fails after its page is drawn, the page no longer rises under the reader."

## Tests

- **r320a (new).**
  - Setup: every photograph from the photograph host is held until the page is quiet. The boxes under the hero are read, the photographs are refused (404), and the boxes are read again.
  - Checks, at 390 and 1280: they must not move. The kept credit is hidden, nothing of it is heard (no licence, author or day in the hero's accessibility tree), and "The photograph's own page" is still a link.
  - It settles on two tasks, not a frame, since WebKit at 1280 draws no frame while the photographs are held (r309e).
  - On round 322's build, all four (Chromium and WebKit, 390 and 1280) FAILED: everything under the photograph moved, at 390 the breadcrumb rose from 288 px to 265 px, at 1280 the six from 385 px to 360 px.
- **r81u a11y 5:** the placeholder fills the photograph's box (`.phbox`); the hero also holds the credit's room now.
- **r156b 2:** the phone's first screen (below).

## A finding: the phone's first screen in Chromium

r156b 2 holds that at 390 × 844 the first screen shows the photograph, the name, the chips and the six cards. The fixture's photograph never loads, so before this round it measured the failed hero, 23.5 px shorter than the hero a reader sees. With this round it measures the reader's page. Where the six end, against the tab bar at 787 px:

| Build | Chromium | WebKit | Firefox |
|---|---|---|---|
| Round 322 (failed hero, no credit room) | 770.8 | 754.6 | 754.8 |
| Round 320 (as a loaded page) | 794.3 | 778.1 | 778.2 |

- In Chromium a card's words wrap, and the six are 16 px taller (297 px against 281).
- So on every page whose photograph loads, Chromium's six end 7 px under the tab bar at 390 × 844. That is true on the live site today; the test never saw it.
- WebKit (the iPhone's engine, at the iPhone's 390 × 844) and Firefox hold the whole six.
- r156b 2 now holds the whole six in WebKit and Firefox, and the six's first row in Chromium, and says why.
- **Round 329** (the coordinator's D114) is the round of its own that gets the second row onto Chromium's first screen. The reviewer chooses which gives way, a card's words or the phone hero's height. That round restores r156b 2 to the whole six in every engine, and its comment says so.

## Checks (18 December 2026, at the gate's worker counts)

- **r320a, the specs of the species page's hero** (r81u a11y, r67p, r86w, r62a, r63v, r87p) **and the budget specs, in five engines** (chromium, phone, firefox, webkit, phone-webkit): 261 passed, 1 failed. The failure was r156b 2 in Chromium, read above and mended in the spec.
- **smoke-2's photograph cases:** 2 passed.
- **Offline install** (offlineBuild): 262 files on round 322, 262 on this round. The same files by what they hold; no file is added.
- **The reviewer's screenshots**, before (322's build) and after (this round's), 390 and 1280, held and refused: in `ux-handoff\reports\2026-12-18-shots\320-*`.
- **r156b (changed) and r320a again, in five engines:** 33 passed.

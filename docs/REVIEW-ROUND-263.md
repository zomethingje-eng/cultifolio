# Round 263: the home page's opening words (UX-3 round 110, item C)

14 December 2026. The hand-off: UX-3.md round 110, item C, and its board 23 (outside the repo, never staged). The owner
approved the wording on 13 December. The first draft's opening sentence did not hold against the code, and its
correction was approved the same night (below).

## What changed

- **Three paragraphs:** the one paragraph under the home page's headline (`p.frontwhat`) is three, in the owner's words
  exactly:
  1. "Worked out from wild records. Not advice on how to grow it."
  2. "{total} species, a habitat climate for {withClimate} of them, and every figure names its source and the day it was
     read. Set a plant's habitat beside your own conditions, outdoors, in a greenhouse, on a windowsill or under
     lights."
  3. "Keep your collection on your device. Free and open source, with no account, no tracking and no advertising."
- **Counts:** the two counts are the page's own (`data.total`, `data.withClimate`), all species first.
- **The link:** "open source" is the one link in the three. It goes to `/about#source`, where "the source" in "Open,
  private, free" goes.
- **Unchanged:** the eyebrow, the headline, the title, the description and the share text. `/about`'s own sentence
  and the lower blocks are untouched.
- **Wrapping:** `text-wrap: pretty` is set on the three paragraphs. On a phone they are 1.0625rem, where they were
  0.9375rem (below).

## Rule 5, checked against the code before the change

- **The first wording.** It began "Where each species grows wild, worked out from its records". It was stopped:
  - the native range is Kew's, not worked out from records (`/about/how#range`);
  - 129 species have no native range, and their pages head the section "Where it is recorded".
- **The corrected first paragraph.** It holds:
  - the habitat climate is read from wild records tested against Kew's range (`#climate`, `#range`);
  - every one of the 52,551 climates marked "ok" has a native range;
  - a cultigen reads no habitat climate (`#cultigen`);
  - "Not advice on how to grow it" agrees with `/about`'s "The habitat figures are not care advice."
- **The rest:**
  - the four panels of Growing it (`#growing-panels`, CompareCard);
  - on the device, free, no account, no tracking, no advertising;
  - open source under the GNU AGPL 3.0, "the source" at `/about#source`.

## The phone's size

At 0.9375rem the third paragraph sat on a line's edge at 390 px. It took two lines in r69p P4's narrow face and three
in the others, so the page below moved by a line as the fonts came (r69p P4 failed in Chromium).

A probe set each size from 0.875 to 1.125rem at 360, 375 and 390 px, in the web, narrow, wide and fallback faces, in
Chromium, WebKit and Firefox:
- no size from 0.875 to 1rem wraps alike everywhere: Chromium's desktop project wraps as if about 15 px narrower;
- 1.04 to 1.08rem wraps alike at all three widths in all three engines, so 1.0625rem (17 px), the middle of that band.

`text-wrap: pretty` against plain wrapping changed no count.

The three paragraphs are 2, 5 and 3 lines at 390 px, and the whole search box stays above the tab bar at 375 × 667 and
390 × 844 (r263a 4).

## Tests

- **r263a, new:**
  - with scripts off, the three paragraphs and no trace of the old one, their counts the description's;
  - "open source" the one link, at "the source"'s address;
  - no sideways scroll at 320 px;
  - the whole search box above the tab bar at 375 × 667 and 390 × 844.
- **r194b 1:** reads the three paragraphs.
- **r102a 1:** reads the second paragraph's counts.
- **r102b:** the phrases "names its source", "Not advice on how to grow it" (with /about's "not care advice") and
  "open source", and the counts' new order, never typed.
- **r69p P4:** counts the lines of each of the three paragraphs in every face.

While the daily run of 14 December was building beside them, r194b 1 failed once in WebKit's phone. The browse page's
requests took 8.6 to 9 s to answer, against the test's 10 s wait. Instrumented copies passed 30 of 30 alone and 15 in
each engine under the specs' own load. No change was made for it: gate d passed it in every engine on a quiet PC.

## Gate

Rounds 261 and 263 in one gate, 14 December (04:46 to 06:55 UTC, after the daily run; round 264's files set aside so
they did not ride it): svelte-check clean, the unit tests, then the browser suite in every engine, 3,871 passed and 53
skipped in 2.1 hours, every test first time in every engine.

## Deploy

14 December 2026, about 07:05 UTC, with round 261 (main at 5109cbd5). The Worker deployed; the live check failed on
reading the front page's count: it read "of N species, and every figure", round 194's sentence, which this round
replaced. scripts/live-check.mjs now reads "N species, a habitat climate for" first (the old patterns kept after it),
and its /about/privacy NEL note says the page says so (it named /about/how's sentence, which round 260 moved). The
live check's unit tests (52) pass, and the check run again against cultifolio.com passed, 27 of 27. Only the check
changed: nothing served.

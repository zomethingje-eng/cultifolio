# Round 389: three plants compared stay inside the window (24 December 2026)

Found while the live site was looked at from 50% to 400% zoom, nine pages at seven levels, before an outside review.

- **Measured on the live site** (Chromium): with three plants compared the page could be scrolled 74 px aside at 390 px wide, 69 at 427, 39 at 640 and 9 at 320. With two, none. No other page of the nine moved, at any level.
- **Why.** "Chart on its page" carries the plant's name for a screen reader, hidden and placed absolutely. The table's scroller was not the box it was placed in, so under the third column the words stood outside the scroller and widened the page.
- **Now** the scroller is that box (`position: relative`, compare/+page.svelte), and clips them.
- **Zoomed out** (50, 67 and 80%) the nine pages keep their 1,080 px column in the middle and nothing is lost.

**Test:** r389a. It needs a plant with a climate in the third column: one with none has no such link, and a first form of the test passed on the old code for that reason.

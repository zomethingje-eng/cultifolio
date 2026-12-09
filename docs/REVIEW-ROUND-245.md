# Round 245: two of the reader's small faults (9 December 2026)

From the second review's WebKit and Firefox pass, read against the code on 9 December. Shipped with round 244 under one
gate.

1. **The Compare-with picker's matches came back after a pick.** Picking a species wrote its name into the box, and the
   box's search ran again on that name a moment later, so the list of matches opened over the comparison just drawn.
   The name a pick wrote is no longer searched (src/lib/ui/ref/YearPanel.svelte); typing anything else searches as
   before. Test: r128b 4 (the page's clock run past the search's pause; the searches asked kept by the route), which
   FAILED on 3d019d84.
2. **The search list said "Enter" on phones.** A phone's keyboard says Go or Search, and the badge took width from the
   name. It is hidden where the device has no hover and a coarse pointer (src/lib/browse/SiteSearch.svelte). Test:
   r245a (the phone's first row has no badge, FAILED on 3d019d84; a desktop's has one, passing then and now).

Looked at and left:

- **A figure split from its unit at a line's end** ("−3.2" / "°C"). A no-break space in `temp`, `deltaT`, `rain` and
  `length` was tried: 60 unit tests across 29 files read these strings with a plain space. It is a change across every
  page's wording and its tests, and is its own round (246), not a fix beside this one.
- **Small tap targets** (the DLI term, a chip's inner buttons, "1 more", the credit link, the crumbs): to be measured on
  a phone first, each against the 44 px token, in round 246.
- Firefox's preload warning and WebKit's light weights: no change, as the review found.

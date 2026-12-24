# Round 388: a species page's top bar arrives whole (24 December 2026)

Found while round 387's first load was measured. The server drew a species page's bar without its trail and back link; the page set them as it started, and the search field made room.

- **Measured before** (Chromium, 1,280 px, the fonts held or not): the search field from 206 to 364 px across and from 476 to 318 px wide, a layout shift of 0.002. At 390 px the wordmark gave way to the back arrow and the name.
- **Why.** Round 331 gave the server the trails an address fixes. A species page's names its family, its genus and the plant, which only its data holds, and was left to the page.
- **Now** the page's own data carries the trail (`+page.server.ts`), and the bar reads it (`+layout.svelte`). The page sets none. Genus, family and region pages have no trail, by design.

**Tests:** r331a 1 to 4 hold the species page with the other fixed trails (the bar at its first frame is the bar at rest at 1,280, 900 and 390 px; no layout shift names it). r331b: no page but the grower's own sets a trail.
r387a 2 reads 0 over a whole first load of the front page and a species page, with nothing left out.

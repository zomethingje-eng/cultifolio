# Round 455

**What moves the page and what does not.** An outside check of how the site scrolls, 31 December 2026. Every fault was made to happen on the live site (round 452) before anything was changed.

**Found and mended.**
1. On a phone, the "From growers" and "Cultivation" chips did nothing where the section is one quiet line, and an address of either opened at the page's top. Both lead to the line, and its chip stays marked. "From growers": every species page, since no guide or report is posted yet. "Cultivation": pages with no habitat climate that are in no care group.
2. The page behind an open sheet scrolled. One rule in theme.css holds it for every sheet, dialog and the photograph viewer, and the viewer's own is gone.
3. In Compare on a phone, three plants swiped sideways took the rows' labels off the screen, and the strip of names ended short. A row is as wide as its columns now. Two plants look as they did.
4. Back left the page while a sheet was open. Every sheet, "+" and the region map is a layer Back closes, by the one method the menu had (`backLayer`, now inside Sheet.svelte).
5. Closing "+" moved the page by half a screen.
6. "/" and Tab into the top bar moved the page.
7. On a phone, "How the rule decides" landed with its heading under the bars.

**Found while mending.**
- A filter ticked in the filter sheet changes the page's address, and Back then took the tick away with the sheet. The change is made on the page's own step, under the sheet (`underLayers`), so Back closes the sheet and keeps it.
- A chip pressed by keyboard stopped with its section low on the screen, on every species page: the rule that keeps focus clear of the bars cut the slow scroll short. By keyboard it goes at once. This was also the report's wrong chip after "Related" is folded: the section stood low on the screen, and the chip marked was that of the section at the top.
- A link in a sheet ended at the page's top in Safari's engine once the sheet had a step of its own. The app makes that step itself now.

**Left as it is.**
- The menu kept its place in every engine, so nothing of it was changed.
- The report's earlier note on the search box's Cancel was dropped by its writer. It was the test tool's own scroll.
- Focus given back to a link that stands under the bar still moves the page, so that the link can be seen (round 59).

**Tests.** r455a, browser, eleven in three engines: 1 to 5 and 7 to 11 FAILED on 0f03ea2f. r411b 6 looks for the quiet line or the heading, whichever is drawn, since the address is now the section's own.

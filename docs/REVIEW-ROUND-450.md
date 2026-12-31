# Round 450

Three asks of the owner's, read on his phone on 30 December 2026 (31 December UTC).

**1. The More menu is five rows.** It was nineteen links in one column. It is Find a plant, Your plants, Growers, Settings and About; the first, second and last open to show the rest, one at a time (`src/lib/ui/menu.ts`, native `<details name>`). It opens with all closed, on every page: the page being read marks its row, and does not open it, since the front page and every species page are under Find a plant. Every address that was in the menu is still in it (r198a). The groups work before the page has started, as the menu does (round 214).

**2. "More ways to find a plant" on the front page.** The menu's own list, behind a button beside "Native where you live": filters, the map, houseplants, plant groups, genera, families, regions, ready-made views, Compare and a plant at random. It lies over the page, so nothing under it moves, and goes at Escape or a press outside it. On a phone the button says "More ways" and its name is the whole of it, so that it fits the examples' second row and the plant's photograph stays whole on the first screen.

- The map of regions (round 87) could be opened only from inside the filters. `/browse#map` opens it at once, at any width.

**3. A species page on a phone: the plant before the reader's own plants.** From the six figures' end to "What it is" was about 900 px on Welwitschia's page, more than a screen: a filled Add button and four links, the lines on what the site is, the whole comparison box, and "From growers: none for this plant yet". It is now two rows of small buttons and the brief.

- Add is a small outlined button, "Add to my plants" (it said "Add one to my plants", now changed everywhere), with Wanted, Compare and Share on its line. Sow seed is in Cultivation.
- "Set it beside where you grow" is a button that opens the box where it stands (the owner's own answer; the first sketch moved the box to Cultivation). It keeps the sections' rule: open again on the next page if it was left open.
- What the site is, and that it gives no care advice of its own, stands at the head of Cultivation, on every visit and with no button to put it away.
- "None for this plant yet" is said once, by its own section. A plant with a report, or with relatives that have one, keeps its line at the top.
- A wide screen is as it was.

**Room.** The menu's list is in every page's first download, and /about/how went over its ceiling. The compare tray and the menu's Install row are now asked for when they are drawn, as the install box is (round 426): /about/how has 828 bytes to spare (696 before the round), the front page 873 (1,075), a species page 1,263 (1,360).

**Design's reply 37** agrees, with one change: the mark for "opens here" is the sections' chevron everywhere, since a plus on this site means adding a plant. The five rows are the same on a wide screen.

**Tests.** r450a, new: 1, 2, 3, 5 and 6 FAILED on 62580788; 4 passes there too, since it holds that a wide screen is as it was. The tests that press something in the menu open its row first (`helpers/menu.ts`). r379b, r358b and r186b read the phone's new order.

**Found by Safari's engine before the push:** every link in "More ways" was dead there. Safari gives a pressed link no focus; the focus goes to what holds the list, and the list took that as moving on and closed before the press landed. It closes now only when the focus goes somewhere outside that does not hold it (r450a 6 FAILED on WebKit without the change, at both widths).

**Not built: plants from a climate like your own.** The owner's fourth ask. It needs a rule for how near two climates must be; put to the reviewer first.

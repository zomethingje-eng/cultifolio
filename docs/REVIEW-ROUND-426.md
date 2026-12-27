# Round 426: a blank My plants after an update, and an outside review's faults (27 December 2026)

An outside review's findings, each held against the code, the live site and every built page before anything was changed; built on the owner's yes. The wild places it names are not repeated here.

1. **My plants could be blank, and stay blank.** A build file that is missing is answered by the server with the header rule every build file has: keep this for a year. While an update goes live, two versions answer for some seconds. A browser that asked for a new script then kept
   the "not found", and drew My plants and Today empty from then on, through every reload, without asking again. Shown in Chromium with one script answered so once. That this is what the review met is likely and not proven. No plant was lost: they are in the browser's own storage.
   - The server never says that a missing file may be kept (`src/lib/server/missing.ts`, put around the built worker by `scripts/attach-do.mjs`, which stops the build if it cannot).
   - The service worker asks again past the browser's cache where a file is "not found".
   - The page itself does the same for each script it needs, up to five times 2.5 s apart, and opens again by itself, once a minute at most. Where a file still does not come it says: "Part of this page did not arrive. This does not touch your plants, which are kept in this browser. Open it again" (the reviewer's words: with no script the page has not looked, and a first visitor has none), the way on drawn as a button by the page's own few lines of style, since the stylesheet may be what failed (Design's reply 32).
   - "Opening your plants…", the line such a page shows until its scripts run, had been hidden since a style came to stand between it and the page's box: its rule looked at the next element alone. It is shown again.
2. **Quotations** no longer end at "syn." and other abbreviations (599 pages), nor run on past "fig."; a pronunciation of which only the joining words were left ("( or )") goes, on 28 species pages and 108 genus texts.
3. **"Kew names X. The typical spot … is in Y" is gone.** It read the first bracket of Kew's words alone and said a mismatch where the words outside it name the place (4,552 of the 6,945 pages that had it).
4. **Records and spots.** One count was of records and the other of spots, each spot counted once, and both were called records (23,501 pages). Records are records on both now, and spots are called spots.
5. **Ecoregions.** "None holds a tenth of its places" was untrue where each holds a tenth or more but one place only (648 pages), and "under a tenth of its places each" in the same way (5,515).
6. **The flowering strip's first side** is the typical spot's, not the side most records are on (421 pages).
7. **Regions where the plant is extinct**, by Kew, stand beside native and introduced (701 pages; 75 have no native region left).
8. **The range of the typical places** leaves out the figure over it no more by rounding (1,408 pages in °F, 16 in °C). Where the place shown is truly outside, the page says so still (154).
9. **Small ones:** a doubled full stop, a missing space, commas in counts, "The next 1", the plus in CalPhotos' links, the lead photograph's focus ring, a link to a genus page that came straight back, round numbers on the Corrections and region pages, zone errors in °F too.
10. **Search.** A plural finds what its singular finds, in its order: "strawberries", "lilies", "roses" and "irises" each gave one to six odd rows, by one page's name. "Blueberries" is no longer said to be tried again as "blueberr". An English word that ends over half of a genus's headings offers the genus ("rose", Rosa; "lily",
    Lilium), read from the headings held and from nothing else. "Dragon fruit" is Selenicereus undatus first. No row is marked for Enter while its answer is on the way. Not mended: "moth orchid", "living stones", "christmas tree", "pencil cactus" and "amaryllis", since no English name held says them of those plants.
11. **The example collection** contradicted itself: a bench said to be kept dry was watered in its dry months, and a bench in a greenhouse read "outdoors" (in real collections too). Import inside the example says that plants imported there are deleted with it.
12. **My plants.** "Newest first" ordered by number and is "Highest number"; "Longest unwatered" says how many plants have no watering recorded; selecting leaves one list, not two.
13. **The keyboard.** The install bar came before everything on the page and is reached last, standing where it did. On a plant's page between about 480 and 700 px the site's name read "Cultif": the mark stands alone up to 700 px.
14. **/about/how** gave up examples and side remarks in its search section, and the item on the phone's magnifier, to hold these rules within its size.

After the reviewer's reply 132 and Design's reply 32, before it went live: the words of 1 and 5, the way on as a button, "Extinct in X" naming Kew once, and the rule that no second name displaces a first with as high a count put back on /about/how.

/about/how also lost nine sentences that described a screen and no method, for the same reason.

**Tests.** r426a, r426c, r426e and r427b in Chromium, WebKit and Firefox; the budget specs in WebKit; 47 older specs in Chromium. One older test failed there, rightly: the Questions page gave the mountain stations' errors in both units and /about/how, which it links, in one. Both give both now.

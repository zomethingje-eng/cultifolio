# Round 364: what the designer and the reviewer found on the live pages

22 December 2026. Both pages of round 363 were read live and passed (Design's reply 4, the reviewer's reply 77). These are their
seven small things.

1. **"See it month by month" set an extreme beside averages.** A space's coldest night, or the temperature it is held at, was read
   against the months' average nights, two lines under the line that sets it against the average coldest night of the year. Now:
   - a greenhouse or a windowsill with a coldest night, or held at a temperature, has the year's line alone;
   - a room at night, an average itself, keeps the coolest month's line and the range by month;
   - on a page with no yearly lows both figures are given, with no difference between them, as the box above does.
   The words "Its coldest night" and "The temperature it is held at" are gone from the range lines (`lens-range.ts`).
2. **The line under the six figures** counts the species with a height too.
3. **A height's sheet** says how many of the cells have one. A cell without is one the map of heights reads as sea, kept because a
   native region's own land lies in it (`readCell`, `provider.ts`).
4. **"How cold it gets"**: the zone is from the average, the band from the lowest night. The tile now says so.
5. **The lux line** stands on the windowsill's sheet from the start, and says "for sunlight", as /about/how does.
6. **Small.** "unless you turn on sync" in the year panel and Growing it; one full stop after "when this page was built"; and the
   year panel's one change to the server's markup, an empty text the server leaves out where a page has no cold floor. It showed
   nothing wrong.
7. **The trail on a phone** was cut by the Brief and Full switch. It runs to a second line inside the height the switch already
   gives that row, so nothing under it moves. Where "You grow" shares the line it stays one line, as round 269 has it.

Tests: r364a; r127a, r148a, r148b, r358a, r359a and r361a changed or added to.

Checked on 22 December 2026, before the push: svelte-check without an error; the browser suite's 27 spec groups near the change in Chromium, desktop and phone (319 passed), six of them in WebKit and Firefox (48 passed), and r364a in every engine; the unit suite whole (the 12 files that read a zip run with Windows' own tar, as they need). r364a's own two tests failed at first by how they measured: the first counted the links' 44 px tap areas as text, the second waited for the line of the six bars, which the suite's small corpus does not draw (r361a's unit test holds its words).

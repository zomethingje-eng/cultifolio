# Round 241: five small leftovers, and the section row on a phone (8 December 2026)

The second review's round 88, one commit, and the owner's note of 8 December 2026 from his phone: "The scroll of the
sections is a little wonky when scrolling on my phone. The top listing the sections that is. Doesn't match up exactly as
I'm scrolling down and sometimes the section title isn't properly aligned." (screenshots of /species/welwitschia-mirabilis).

## The five

1. **A missing space** (Hardiness.svelte). "the mean of every year's lowest.The cold floor". Svelte drops the whitespace
   at the start and end of a block's content: `lowest.{#if extremes} The cold floor` renders without the space. A scan
   of every `.svelte` file found 26 such spaces in 14 files: the guides' page ("…what it says.The habitat's figures"),
   the genus sheet, the literature lead, /about/data, the growers' tiles and cards, the desk, Compare, Sync, Today, the
   import page and a plant's page (its " · " separators), the region page. Each is now an explicit `{' '}`. The compiler
   probe in r241a shows the rule is Svelte's, and the scan fails on any new one.
2. **The share image's size.** A species page whose lead is an iNaturalist photograph now says `og:image:width` and
   `og:image:height`: the original's size, which the record holds, fitted within 1024 px, rounded half up. Read against
   the files on img.cultifolio.com on 8 December 2026: 60 of 60 leads sampled matched (with Python's rounding, 50 of
   60: iNaturalist rounds half up, 682.5 to 683). A Commons or GBIF lead, or one whose size is not on file, gets no size
   tag: no tested rule gives it (rule 3). About 87% of leads are iNaturalist's.
3. **The "N photographs" pill** stays 32 px to the eye and takes a tap 6 px above and below it, 44 px in all, as the
   cards' labels do (REVIEW 71).
4. **My plants' space picker in the dark theme.** Not reproduced as the review measured it (axe, 4.27 to 1): in Chromium
   the picker's text, the theme's ink, sat on the browser's own dark grey (rgb(59, 59, 59)) at about 8.9 to 1. It was the
   one select of the tracker not on the site's field colours. It now has the theme's field ground and ink, as every
   `.field select` has, about 14 to 1, the same in every engine.
5. **/growers/write with no species** answers 303 to /growers#growers-write, where "Write a report" says how a report is
   started, not "Not found". A species named and not held is still a 404.

## The axe notes, judged

- `aria-allowed-role` on the units switch (12 nodes): real. A form may not take `role="group"`. The group named "Units"
  is now a span inside the form; the form is the form.
- `link-in-text-block` on region pages (19 links): real. The "Whole country:" line was `.plain`, its links colour alone,
  and the order's links ("Order: most grown · A–Z · …") likewise. Both are now underlined as running text's links are;
  the order's current choice, not a link to follow, stays ink and bold.
- `label-content-name-mismatch` on the photograph links (8 a page): no change. Each link's name begins with the credit
  shown on the photograph ("Nogga_Eugene, no rights reserved (CC0): Welwitschia mirabilis, photograph 3 of 4"). Axe reads
  the hidden "did not load" text and the "cultivated" badge set flush against the credit as part of the visible label,
  so it finds no match. A reader who says the visible words reaches the link.

## The section row (the owner's note)

Three causes, each found and measured at 390 px in Chromium:

1. **The marked tab sat cut off at the strip's edge.** The scroll handler moved the strip to keep `a.on` in view, and read
   `a.on` before Svelte had moved the mark, so the strip kept the tab before in view and the one just marked half out of
   it (the screenshots: "P…" for Photographs, "Cul…" for Cultivation). The tab is now found by the section it names, and
   centred in the strip, so the tabs on either side show too.
2. **From growers was never marked, and its heading landed lower.** The page's `h2.sec { scroll-margin-top: 64px }` is
   scoped to the page's own markup; From growers' heading is drawn by its own component and kept 108 px. A tap landed it
   at 172 px where every other heading lands at 128, below the line the strip counts a heading as passed at (136), so
   Cultivation was marked again once the tap's grace ended, and stayed marked through From growers. The page's rule
   now reaches that heading too. Also, the headings are read again at each scroll, so a section drawn after the page
   starts is counted.
3. **The sections below "At home" moved 20 px as the collection opened.** "Under your lights" read "Your spaces · opening ·
   what its habitat's light comes to" on one line, then "No space with a lamp yet · …" on two. A tap made in the first
   second landed its heading 20 px off once the collection opened. The table's words are now a line of their own, so
   the line above is one line either way.
4. **The "Elsewhere" line's gaps** (the owner's next screenshot, Names & registers). On a touch screen each of its links
   is a 44 px box to take a tap, set on lines of the text's own height, so the lines stood 44 and 34 px apart on Copiapoa
   cinerea, and wider on Welwitschia's three lines. Every line of that paragraph is now the tap's height on a touch
   screen, so they stand evenly apart, and each link still takes a 44 px tap.

The live page in the owner's screenshots runs round 238's code: the marked tab half out of the strip ("Cul…", "P…") and
Names & registers marked out of view are cause 1.

## Tests

- r241a (new, unit): the compiler drops a block's edge space and keeps `{' '}`; no `.svelte` file holds such a space;
  `inatLargeSize` (two cases read from the files, a portrait, a small original; none for Commons, GBIF or a size not on
  file). FAILED on efc2527 (26 found; no `inatLargeSize`).
- r241b (new, browser): 1 the cold section reads "lowest. The cold floor" and the units group is not the form; 2 the share
  size tags; 3 a tap 5 px above and below the pill reaches it; 4 the picker on the theme's field ground in the dark, 4.5
  to 1 or better; 5 /growers/write lands on "Write a report"; 6 scrolled to each section in turn, the marked tab is that
  section's and sits whole in the strip; 7 with the database held 1.5 s, no section heading moves when the collection
  opens; 8 each tab tapped lands its heading at one height (to within 1 px), within the line the strip marks it at; 9 on a touch
  screen the Elsewhere line's lines stand 44 px apart and each link is 44 px tall (on efc2527: 44 and 34 px apart, FAILED). 8 run on this round's code
  with only the From growers margin taken out: From growers at 172 px, the others at 128: FAILED.

## Runs

- Unit suite 824 files, 7,920 tests; svelte-check 0 errors.
- The changed specs and every spec reading the changed markup (29 files) in chromium, phone, webkit, phone-webkit and
  firefox: 795 passed, then the failures, each read: smoke-2's plant page asks the `q80/` copy since round 239 (TEST,
  fixed on round 239's line), r188b 2 past its 30 s in Firefox under load (LOAD, its own 90 s), r241b 8 at 128 and 129
  px in Firefox (one height to within 1 px), r241b 7 once on phone (one sighting, 120 probe runs without it;
  docs/GATE-FAILURES.md). Then the photograph and layout specs again (11 files, five engines): 488 passed, smoke-2 in
  every engine, the failures r241b 9 (it read Welwitschia, which the test corpus gives no Elsewhere links; now Copiapoa
  cinerea, skipped where the pointer is a mouse) and r188b 2 in Firefox again; r188b alone in Firefox 6 of 6 (r188b 2 in
  11.8 s); r241b and r87s2 in the five engines with no retry 52 passed, 3 skipped (9 with a mouse).


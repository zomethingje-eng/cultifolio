# Round 358: the top of the species page (stage 1 of the first-visit rework)

The owner's yes of 21 December 2026 to the first-visit rework, drawn by Design. Code only: no page is rebuilt for it. Round 359
(the comparison with where you grow) rides the same branch.

## 1. Where a figure comes from

Each of the six figures is a button. It opens a sheet, "Where this figure comes from" (`HabitatLine.svelte`, its words in
`src/lib/ui/ref/sourcing.ts`):

- **the records:** those GBIF publishes with a position, those read, those kept, and what the rest were left out for. The
  counts are round 356's `occurrences.funnel`, and they add to the records read. No page holds them until it is next
  built, and until then the sheet says that they were not recorded when the page was built.
- **the places:** for the cold figure the one typical spot and every night there; for the others each grid cell holding a
  kept record, read once, and the median across them. Where some cells could not be read, that is said and counted.
- **then** what the old panels held: the range, the other readings, the source in full and the day read.

It ends "A fact about a place. Not a tested limit for the plant." Without the page's script the same words are a panel each,
as before (r214b).

The clause "of the places the weather model can be read at" is always said of the typical spot. The record does not hold
whether the spot was moved off a cell of sea, so the page does not claim that it was, or was not.

"How we know" stands over the six: the records kept, whether they were tested against Kew's native range, and the years of
nights behind the cold figure. The line under the six is then "Fog, dew and shade are not measured.", with the way to the
page's note where the records are few or placed roughly.

## 2. The order of the page

The photograph, the name, what the site is (a first visit only), "How we know" and the six, the comparison, what growers have
written, the actions, "Habitat in brief", the sections. From 900 px the photograph, the six and the index are at the left;
the name, the comparison, the growers' card and the rest at the right.

- **What the site is** goes away at "Got it" (`cultifolio.stanceSeen`, on the device).
- **Brief | Full** takes the place of "Open all sections": Brief is the page as each width folds it, Full is every section
  open, kept on the device (`cultifolio.view`). A section closed by hand while Full is on is closed on that page only.
- **The sections' names on a phone** are a row that stays under the top bar. Round 265 had left the row out under 700 px.

Both keys are read by app.html's first line, so nothing moves when the script starts; its hash in `svelte.config.js` is
changed with it.

## 3. How cold it gets

Three figures, lowest first: the lowest night on record, with its year; the average coldest night of the year, under the
name the cold card gives it (Design, 22 December: one name everywhere); the cold floor. Then the zone and band, and frost.
"These describe the place, not a tested limit for the plant."

## 4. Tests

New: r358a (the sheet's words and sums), r358b (the page). Rewritten, each saying what it held before: r103c, r103d, r106b,
r108a, r144b, r156b, r186a, r186b, r225b, r265b, r269a, r269b, r270b, r280a, r61w, r69p, r82u, r84e, r85e, r87l, smoke 2
and 3.

## Found when the rounds were joined (22 December 2026)

- **The marked section.** An address that opened at "The year" left "How cold" marked. The line a heading counts as passed
  at was read once, as the page started, before the bar's height was measured; it is now read at each pass (r82u 6).
- **The kind and the zone** stood with no space between them on a desktop.
- **A fold's landing** counted the top bar twice, so a section opened by an address landed too low.
- **Tests that read the old order** (r103d, r84e, r85e), the six's old panels (r106c and r309c now open each sheet and read
  it), and a map picture taken under the sticky heading (r83w) follow the page as Design drew it.

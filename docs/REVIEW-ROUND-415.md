# Round 415: native where you live, and the front page's pair

26 December 2026. The owner's request ("Yes add native where you live"), Design's reply 25 on it, and the reviewer's reply 111 on
the pair. One round, one push, on top of round 414 (f013ce07).

## What changed

1. **The front page.** The last example under the search box, "plants native to Angola", is "Native where you live →", in the
   accent colour with an arrow, the same height as the others. It opens the Regions page at its box. Under "I am choosing a plant"
   the group's line ends "Or start with what is native where you live."; a phone does not draw that line, so the first door's
   short words carry it.
2. **The Regions page** begins with a box, "Your state, province or country", matched as the reader types by the search's own
   names (`src/lib/browse/place-names.ts`, out of `suggest.ts`; the rows in `where-live.ts`). A typing error is read by the server, on Go. A country Kew counts by
   several regions is followed by each. Two places spelt the same (Georgia) are both shown and neither is taken. Under it a
   closed list: countries, and inside the 40 Kew divides, their states or provinces. The by-country list that stood at the
   page's foot is that list now. Without scripts the box is a form (`/region?where=`) and the list is links.
3. **A place's page** says at its head whose word "native" is, how many species Kew lists there beside how many this reference
   has, and that the list is not advice.
4. **Kew's counts** (`src/lib/browse/kew-region-counts.json`, made by `scripts/kew-region-counts.mjs` from version 16 of Kew's
   file, extracted 4 June 2026): 365,813 accepted species, 429 regions of the three levels. Counted twice, by two programs,
   with the same 429 numbers. In no region does the reference hold more than Kew lists (index of 26 December). Ohio 1,788 of
   Kew's 2,032; Ontario 1,835 of 2,235; California 3,447 of 5,805; Angola 1,716 of 6,228. Run again with a new version of the file.
5. **The pair** in "Compare plants" and Compare's first is *Rhipsalis baccifera* and *Opuntia basilaris* (1,461 records, 1,443
   cells, all land, no mark; 177 mm a year beside 1,969). *Copiapoa cinerea*'s rain reads high since round 414. No example may
   carry a mark on a figure it prints (r396d 6).

## What Design asked to be said if already there

None of the three lines was on the page. The table's "Species native here" gave the count, and Kew was named only under the results.

## Presses

On a computer and on Android the box has the cursor when the page opens: the button, four letters, the row. An iPhone does not
raise its keyboard for a page: one more press, in the box.

## What a species page no longer sends

Round 414 alone did not pass GitHub's gate: one of its sixteen machines built the species page a little larger than this PC does
and met its ceiling (290 kB; the PC's build stood 57 bytes under it), so that machine's tests did not start. The cause was not
round 414's few lines: every page that writes one region's name was sent the table of 369 regions' boxes with it, and never read
it. The names' reading and writing now stand in a file of their own (`src/lib/core/region-names.ts`), and the species page's
first download is 287,295 bytes where it was 296,903. The ceiling is as it was. Round 414 goes live with this round.

## Tests

r415a (unit; 6 holds which files load the regions' boxes), r415b (browser); r396d 6; the disclosure list holds the two new folds; r163a, r271a, r273a, r273b, r309c, r309f
follow the pair and the section's new heading.

Live since 16:29 UTC on 26 December 2026 (11:29 am Eastern) with round 414: main ff9dfc43, version 3495db4e-f0bc-4a37-9d59-5aa5b1a54938, live check 27 of 27.

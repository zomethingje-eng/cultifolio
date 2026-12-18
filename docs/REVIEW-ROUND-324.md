# Round 324: the EGDI map's card, shown

19 December 2026. O16, the owner's D108: the second of the four mapped-ground cards, shown with rounds 325 and 326
on one branch, one push and one gate (D126), each round its own commit and record. The cards' plan was read by the
coordinator on 18 December. The branch stands on main 14d8f5e2 (round 333 live), and this is its first commit.

## What a reader sees

- A species page with places inside the map's cover takes the card's row in "What it grows on", where it takes an
  entry. The row is labelled "Mapped rock under its places · EGDI map", for example *Salvia rosmarinus*: "Of its 409
  places inside the map’s cover: impure carbonate sedimentary rock under 88; limestone under 71; gravel under 48.".
- The closed list "Lists asked for this page" gains the card's line on every page the map asks. A page with places
  inside the cover but fewer than three on a mapped unit says "no entry: fewer than three of its places lie on a
  mapped unit" (wording B, as ruled). These are the card's own words, in its `asked.none`, not a new code: lists.ts
  and `LIST_SECTIONS` are untouched.
- /about/data gains the card's row from the card's own file (round 333's rule), and the footer's count reads 23.
- /about/how's opening list and table, and /about's sources, name the map.

## What changed

- `src/lib/dossier/list-cards-ux4.ts`: the card's `shown: true` and its `asked.none`.
- `src/lib/ui/source-count.json`: n 23, written by `npx tsx scripts/source-count.ts`.
- `src/routes/about/how/+page.svelte`, `src/routes/about/sources.ts`: the map's name, row and licence.
- /about/how's brief, which names every source in one sentence, would run past sixty words with the three maps (r84a,
  r86w), so its closing clause comes first, as a sentence of its own: "Every figure on a species page names its source.
  Each page is built ahead of time from public data (GBIF, …)." Round 326 names SoilTemp in it without its paper, as
  the Ultramafic map is named without "(Dryad)" (r67p's BRIEF). r74's geographic phrases gain the cards' own words
  about a page's places, one round's at a time.
- The tests that hold the cards shown (r291a, r297a, r297d, r301a, r333a) and r87p's sources.

## Tests

- r324a (new): each rock map shown says wording B where it took no entry with no code; code 50 keeps its words;
  fewer than three places on a unit is no row and three is a row; the ultramafic map keeps its own line.
- r291a, r297a, r297d, r301a, r333a, r87p: the cards shown and the count.

## The read

The read to upload is built once for the whole branch, after the reviewer reads the pictures. It is recorded in
docs/REVIEW-ROUND-326.md. EGDI's counts in the trial read match the plan's expected lines exactly: 5,118 taken,
117 with no entry (wording B), 145 not shown, 67,992 not asked.

## Offline install

This round adds no file to the offline install: the card is data, read by the page's server.

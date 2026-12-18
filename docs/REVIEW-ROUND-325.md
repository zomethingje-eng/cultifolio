# Round 325: the USGS map's card, shown

19 December 2026. O15, the owner's D108: the third of the four mapped-ground cards, the second commit of the branch
that carries rounds 324 to 326 (D126). docs/REVIEW-ROUND-324.md gives the branch.

## What a reader sees

- A species page with places in the lower 48 states of the United States takes the card's row in "What it grows
  on", where it takes an entry. The row is labelled "Mapped rock under its places · USGS map", for example *Magnolia
  grandiflora*: "Of its 1,244 places inside the map’s cover: unconsolidated, undifferentiated under 711 (sand 441,
  clay 136). 15 other classes of rock under the rest. 25 lie on no mapped unit".
- The closed list gains the card's line on every page the map asks. A page takes one of two "no entry" lines:
  - "no entry: none of its places lies on a mapped unit". This is code 50, unchanged, on 3 pages, *Aster alpinus*
    among them.
  - "no entry: fewer than three of its places lie on a mapped unit". This is wording B, the card's own
    `asked.none`, on 147 pages, *Saxifraga paniculata* among them.
- /about/data gains the card's row, and the footer's count reads 24. /about/how and /about name the map.

## What changed

- `src/lib/dossier/list-cards-ux4.ts`: the card's `shown: true` and its `asked.none`.
- `src/lib/ui/source-count.json`: n 24, written by the script.
- /about/how, `src/routes/about/sources.ts`: the map's name, row and licence (CC0 1.0).
- The tests that hold the cards shown, r87p's sources, and r324a's list of the rock maps shown.
- r301b's `asked({ 'rock-usgs': 53 })` now expects wording B.

## The read

USGS's counts in the trial read match the plan's expected lines exactly: 6,644 taken, 150 with no entry (code 50: 3;
wording B: 147), 145 not shown, 66,433 not asked. The read to upload is in docs/REVIEW-ROUND-326.md.

## Offline install

This round adds no file to the offline install.

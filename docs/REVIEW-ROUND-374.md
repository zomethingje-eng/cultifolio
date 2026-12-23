# Round 374: what the other typical places read (23 December 2026)

The reviewer's replies 84 to 87 and Design's reply 11. A species page reads its coldest nights at one typical place; others are as typical,
and on 59% of 1,923 pages drawn at random they differ by more than 3 °C. The page now gives their span beside the figure.

- **The rule** (`src/lib/climate/alike.ts`): the cells within 0.5 °C of the nearest to the median, counted by NASA POWER cell, each read at its own
  height as the shown one is. Lowest to highest; from ten other POWER cells up the 10th to the 90th percentile, with the two ends kept.
- **The words** (`src/lib/core/alike-words.ts`), one place for the card, the sheet, the zone, Compare, the month by month lines, a plant's own
  page, the front page's example and "Set it beside where you grow".
- **A page that chooses its spot** takes, of the equally typical places, the one whose average coldest night is nearest the middle of
  them all, by weather cell; the most records break a tie (the reviewer's reply 89, in place of reply 87's "most recorded inside the span", which
  could carry a page from one end of the span to the other).
- **A fifth condition for keeping a spot** (the reviewer's reply 90, `kept-spot.ts` e): its average coldest night is no more than 3 °C from the middle
  of the typical places', or none of them is nearer it by half a degree (of two places, each is as far from
  their middle as the other). Round 372's column A again, through the builder (`scripts/dev/r374-steady.ts`, 1,768 pages, three trials each with one
  record in twenty left out): the average coldest night moves by more than 2 °C in 0.64% of 5,278 trials (0.5% with four conditions).
- **NASA POWER**: 9,474 cells fetched on 23 December 2026 with the owner's yes (`scripts/dev/r374-power-fill.ts`).
- **Pages already built** (`scripts/dev/r374-span-fill.ts`): only `climate.alike` is written, and only where the page's spot, records, cells and
  months come out exactly from its own records. The rest get it at their next build.
- **A sheet's title** (`src/lib/ui/kit/Sheet.svelte`) stays over what scrolls under it; found in this round's own pictures, and on the live site.
- **The built pages far from their middle** choose their spot afresh once by the rule above (`--spot-afresh` with `--keys`) where the figure is outside the span or more than 2 °C from the
  middle, and every weather cell is read, and another typical place is nearer the middle by half a
  degree: some 7,500 of 49,970 before the last weather cells were in (the owner's D205 and D206, the reviewer's replies 89 and 90). That move is data, not code: it goes up after the owner
  has read its counts, and /changes says it then.
- **The line under the six cards** gives no count for height: every page with a climate now has one, so it is the count already given.

Tests: r374a (unit), r374b (browser).

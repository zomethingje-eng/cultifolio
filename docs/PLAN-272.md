# Round 272: plan, "Where you grow" set on the plant's page

UX-5 5.1 with amendment 8 (board 28's first frames); UX-5 session 2, from main da54ee79. The record is
docs/REVIEW-ROUND-272.md.

## Files

- New `src/lib/ui/where/`: `where-save.ts` (each kind's least, the name, the record, the toast's words),
  `WhereYouGrow.svelte` (the sheet, on kit/Sheet), `open.svelte.ts` (mounts it once on the page's body).
- `src/lib/ui/ref/lens-bus.svelte.ts`: `whereBus` and `openWhere(kind)`, the opener every link calls; `lampOf` reads the
  hours alone.
- `src/lib/ui/ref/GrowingPanels.svelte`: hosts the sheet (loads its chunk on the first ask); "Add a …" links at lines
  161, 181 and 219 open it at their kind.
- `src/lib/ui/kit/Sheet.svelte`: one added prop, `refocus`.
- `src/lib/ui/grow/CompareCard.svelte`: the lamp by the hours alone, as on the species page.
- After round 269 is on main, as a rebase: `YearPanel.svelte` 407 and 443, and `CompareRow.svelte`'s handler.
- `/about/how` (#lens-spaces, #growing-panels, #lens-plant, a new #where-you-grow), `/about/privacy` (the place search).

## Budgets and late content it can move

- The species page's first download (ceiling 296,960 B): only the bus reaches it; the sheet is a chunk of its own loaded
  by Growing it's panels, which load after the page is drawn.
- Late content (D15): the sheet opens once the collection is open (at most 2 s), so the reader's spaces, listed above
  the four kinds, are never drawn under a finger.

## Tests

New: unit r272a, e2e r272b. Run before the push, in every engine: r272b, r210b, r126b, r127b, r128b, r129b, r130b,
r148b, r107b, r265b, r69p-alerts, r70p-alerts, r73p-toast; unit r210a, r74-spaces, r268a, r272a. Round 272 adds form
controls (fields, radios): D17 asks for the full PC gate, which the coordinator runs.

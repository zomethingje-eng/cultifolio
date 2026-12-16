# Round 274: plan, My plants in the new order

UX-5 6.1 with amendments 3 and 14 (board 29's first three frames); UX-5 session 2, from main da54ee79. The record is
docs/REVIEW-ROUND-274.md. A plant's record (6.2) and Today (6.3) are round 274b, as amendment 14 numbers them (274 My
plants, 275 a plant's record and Today); the session's plan file had 274 as all of part 6, split if it grew past one gate.

## Files

- `src/routes/plants/+page.svelte`: the head (counts, no second "Add" on a first visit), the line to Today, the first
  visit's order, one row of controls (sort, space, the filters, the views), "Select several" at the list's foot, the rows
  (no species thumbnail: `th` dropped from the rows), a desktop left column from 1,100 px.
- New `src/lib/ui/grow/my-plants-head.ts`: the count's words, the line to Today (Today's own count), the first lead,
  the example's card.
- `src/lib/ui/grow/ways.ts` (`OTHER_WAYS` for `FIRST_WAYS`), `src/lib/ui/grow/WayRows.svelte` (`lead`).
- `/about/how` (#one-home, #plant-views, #first-ways, the example's line).

## Budgets and late content it can move

- My plants' first download: the page's own chunk only; check-bundle passes it.
- Late content (D15): the line to Today and the left column are drawn with the list, when the collection is `opened`
  (the page's own wait for its notices), never after it. The species page is not touched.

## Tests

New: unit r274a, e2e r274b. Changed: unit r183a 6 (Select at the foot), r221a (OTHER_WAYS), r87p (the changelog by
day, as round 272); e2e as they move. Run before the push, in every engine: the plan's list for 274 (r119b, r121b,
r183b, r209b, r60-grow, r61a, r62a, r63h, r63v-visitor, r64f, r85u-plants-cls, r84u, r67h-budget, r208b, r136b, r78m,
r79f, r82d, r125b, r131b, r179b, r181b, r261a, r120b, r175b, r221b, r69p-alerts, r87t3, r99c, smoke, r206b, r219b,
r207b). No form control is added (a details and buttons that were chips): the GitHub gate is of record.

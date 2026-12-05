# Round 211: the photo round, and seed I can offer

Built on track A on 4 December 2026, on track-a at d13bcc2 with rounds 201 to 209 beside it, from the review hand-off's
findings 85.5 and 85.7 (the last of round 85's five parts here; the split is in docs/REVIEW-ROUND-203.md). Each read
against the code first: the photo walk only adds new plants; the batch form had a Lot field but no list of seed to offer,
and a label printed no lot.

## What was done

1. **The photo round (85.5)**, `/plants/round?space=<id>`, from a space's page ("Photo round", beside Audit). It steps
   through the space's growing plants, the space's own and those of the spaces inside it, in number order. The number
   is large and the name under it. By default it offers the plants with no photograph in twelve months, the set My
   plants' chip lists, or all of them. Photograph keeps the picture with that plant, resized on the device as every
   photograph is, and writes an audit line, so the plant counts as seen as the space's Audit counts it. Not here writes
   the audit line "not seen", as the Audit writes it; Skip writes nothing. The round is fixed when it starts, so a
   photograph does not move the next plant. Each answer is saved as given, and the end says each count. Nothing is sent.
2. **Seed I can offer (85.7)**, `/propagation/offer`, from Batches. It lists the growing plants with a "Set seed" line in
   the year chosen, by name: the name, the field number, the origin, the year and the grower's number. The origin is
   "garden seed" with the parent's provenance as recorded, or "the parent's provenance not stated" (rule 2). Seed set in
   cultivation is not called wild (rule 3). Where the parent was collected (round 205) is added only when ticked. "Copy
   the list" gives plain text, one line a plant, for an email; "Download as a sheet" gives the same as CSV, its cells
   guarded against formulas. Made on the device. One module: `src/lib/ui/grow/seed-offer.ts`.
3. **The lot on a label.** A label's source line ("Source and date") now carries the lot: "Uhlig · lot L-77 · 2024-05-01",
   for a plant and for a batch. The batch form's Lot placeholder reads "the seller's or the exchange's lot number".

## Rule 5

/about/how's folded list under My plants gains `#photo-round` and `#seed-offer`, each saying what the page reads and
writes. No format changed: the round writes photographs and audit lines as the walk and the Audit write them.

## For the owner

- 85.7 says to mention both when writing to NARGS and the Pacific Bulb Society. That is outreach, the owner's.

## Left, with reasons

- **A monthly reminder for the round.** Today already links "No photo in 12 months"; a reminder of its own is a Today
  change, not made here.
- **Seed lots held in batches** as a second source for the list: a batch is seed sown, not seed to give; left.

## Found by the first browser run (4 December, on 941092c)

- r211b 1 looked for "Audit" in the log; the log says "Seen at audit" and "Not seen at audit", as the Audit writes
  them. The test reads those words now; the page was right.
- The Chromium suite's 200% text test (r67h engines 3, smoke-4) found Batches 413 px wide at 320 px: "Seed I can offer"
  was a second button in the page's head. It is now a line of its own under the switch, a link with what it lists.

## Tests

- `tests/unit/r211a-seed-offer.test.ts`: the years offered; a year's list with its origins, field numbers and the
  locality only when asked; the text and the sheet, a formula guarded. On 8ad255b + d13bcc2: FAILED, each (no
  seed-offer module). 3 of 3.
- `tests/e2e/r211b-photo-round-seed.spec.ts`: the round from a space's page, Photograph, Not here and Skip and what each
  wrote; Seed I can offer with and without the locality; the lot on a label. On 8ad255b + d13bcc2: 1, 2 and 3 FAILED.
  Not yet run: runs with the gate.

## The format, sync and going back

See docs/REVIEW-ROUND-213.md, "The format, sync and going back": DB_V, FOLD_RULES and BACKUP_V did not move; a backup
written by 8ad255b restores into this build (r213c), and 8ad255b reads this build's backups and synced batches whole,
keeping the new fields unseen and carrying them on. The deploy prints no "not safe" line.

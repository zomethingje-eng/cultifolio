# Round 413: the sizes our rounding changed, and what the reviewer and Design asked after rounds 410 to 412 (26 December 2026)

## The rounded sizes

Round 410 stopped a Save from rounding a size it had only shown. Its record said the sizes already changed "cannot be told from sizes typed". That was wrong. The collection is a log and keeps every value a size has had.

- **When.** A line already saved could first be corrected in round 203 (4 December 2026). From then to round 410 (26 December) its form showed a size in inches to one decimal and stored the shown figure back.
- **How one is known** (`src/lib/core/rounded-sizes.ts`). The last change of the size gives exactly the value before it, shown in inches to one decimal and read back: 4 mm, 0.2 in, 5.1 mm. A size typed again since is the grower's and is not listed. A change after those days is not read: 4 mm now shows as 0.16 in, and a grower who types 0.2 over it makes the same arithmetic on purpose.
- **What is offered** (`RoundedSizes.svelte`, on My plants). Each size with its plant, its day, what it was and what it became, in the reader's unit with the millimetres. "Put them back" writes them in one commit, and one Undo takes that back. "They are right as they are" ends the offer on that device. Nothing is written without a press.
- **What it costs.** Only a line whose size is a whole tenth of an inch has its log read. The list waits for the answer as it does for its other notices, 400 ms at most.
- Cold lows and a space's floor were rounded by the same form, by at most 0.03 °C, which no page shows. They are not listed.
- On /about/corrections as this site's error, and on /changes under what may need a check.

## The reviewer's reply 108

1. **Counts across growers** need two growers for every figure, not two reports, and each says how many: "18 to 30 times a year, by 2 growers". The value headed is the one most growers give. What one grower alone says is "Recorded by one grower", with no figure.
2. **The terms**: "it says too little to use, such as nothing of what you do or what happened". A report sent back for that is its author's to add to and post again, at the same address, as a slip is.
3. **One report alone**: "Another may do otherwise."
4. **A region's list by record low**: "in the order of their record low. Each low is read at one typical spot in the plant's whole range, which can be outside Angola."
5. **An import whose page was closed** looks for what the sheet gives and names the plants without it, or says all of it is in. The import's mark keeps which lines give a watering, a repotting or a mother plant. An import stopped part way says it too, for the plants already in.

## Design's reply 24

1. **The update box** says right over its button what becomes of values changed here since the import: they stay, or how many will be replaced. The line is always there, so a tick changes its words and moves nothing. The ticks start unticked, as they did; the picture showed them after the test had ticked them.
2. **The headline's underlines** stand a little lower, clear of the tails of g, p and y.
3. **A genus's quotation** is three lines with "more" on a phone. The server cuts it at a word, so nothing moves. A wide screen, a browser without script and an old one have it whole.

## The owner

The paragraph on About ends "Built with Claude; it writes nothing about any one species."

## Tests

- `tests/unit/r413a-rounded-sizes.test.ts`: which changes are found and which are not. The module did not exist before.
- `tests/unit/r413b-reply-108.test.ts`: the counts, the terms, the import's words. On 786dfb04 one grower's two records made a range.
- `tests/e2e/r413c-sizes-back.spec.ts`: the offer, the putting back, the Undo, and leaving them.
- `tests/e2e/r413d-genus-and-update.spec.ts`: the genus paragraph on a phone, on a wide screen and with no script. `r410b` 3 reads the line over the update's button.

Live since 15:12 UTC on 26 December 2026 (10:12 am Eastern): main aff7946d, version 4268501d-afd7-4876-98e1-948760b435d7, live check 27 of 27.

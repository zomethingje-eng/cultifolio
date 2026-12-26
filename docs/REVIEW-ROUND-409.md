# Round 409: a species page opens in the months last chosen; Compare's headings and a genus's count, tidied (26 December 2026)

**Live 26 December 2026, 02:03 UTC** (25 December, 9:03 pm Eastern): main 92d3cb2f, version e00b568d-6892-4d7f-a19e-968ca5f2f8ea, live check 27 of 27, corpus 21e0746c5f955fb3 unchanged. GitHub's strict pass, 18 jobs, no retry.

Design's reply 23, on rounds 402 to 407 as built. It holds nothing back; these are its four points.

- **Whose months.** One choice for both pages. A species page already opened in the reader's months once their hemisphere was known, and forgot "Its months" on the next page. It now opens in the months last chosen there, on another species or on Compare.
  - With no hemisphere said, it opens in the habitat's own, as before. Nothing is guessed.
  - The line under the charts says whose months they are, and "as you last chose" where they are the habitat's by choice. The read-out over them names both months, as it did.
  - The server draws the right months in its first answer: the hemisphere cookie on species pages has a second letter while the habitat's months are chosen (`readHemi`). The held copies are keyed by its four values, so a reader who has chosen nothing shares the plain copy as before.
  - A comparison with the reader's own setting is drawn in their months while it is open, as before, and no longer changes the choice.
  - "The year as one chart" starts in the same months; its own switch still turns it alone.
- **Compare's row headings** hold the figure's name, its source and "Working". What the figures need said is under them, a sentence each: "Under each figure: what its typical places read. Not marked as differing: one of these reads warm."
- **A genus, family or region page on a phone** said its count three times before the first plant. The heading under the filter bar is no longer drawn there. A screen reader still has it, and paper and wider screens show it.
- **The report form's hemisphere** was asked to be filled from what the device holds. It is, and was: from the location, the choice, or a space. The browser Design read it in held none. A test holds it now.

The reviewer's reply 107, on the words (all built):

- "Both of these read warm" where two figures do, "all" where three do; "some" said less than it knew. Each row is judged by its own figures: a species whose cell is part sea no longer keeps a row unmarked where it has no figure in it.
- Where no hemisphere is said, the line reads: "The habitat's own months (southern hemisphere), as you last chose. "My months" above asks which hemisphere you grow in." Where the hemisphere is the habitat's, or the year cannot be moved, the line is as it was.
- /about/privacy, read against the code. Changed: the cookie carries whose months too; the pages "draw the months you chose"; what keys a held copy; `cultifolio.months` says where the choice goes. Kept, since it is true: with no location or hemisphere set, no such cookie is written, and Compare gets it only while the months are the reader's.

## Tests

`tests/unit/r409a-months-cookie.test.ts`, `tests/e2e/r409b-design-23.spec.ts`; `r374b 5`, `r404c 4`, `r407a 3` and `hooks` follow the new words and values.

## For /changes

The entry of round 409 in `src/lib/changes/rounds.ts`.

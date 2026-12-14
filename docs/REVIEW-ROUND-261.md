# Round 261: Today puts the jobs first, and a plant not got to can be skipped

14 December 2026. Two hand-off rounds about Today, gated together as the combined queue of 12 December set them:

- the UX hand-off's round 96 (UX-HANDOFF.md, board 17);
- the outside hand-off's round 102 (OUTSIDE-HANDOFF.md, board 20).

Both hand-offs are outside the repo and never staged.

## 96: the jobs first

- **What was wrong.** At 390 px with the example, "This month at your plants' habitats" was the first thing in
  `section#water`, 592 px tall. "By space" began 847 px down, under the first screen.
- **The order now:** By space, Frost watch, the habitat card, Also today, at every width.
  - The card is its own block between `#frost` and `#rest`, placed by the page's CSS `order`: `#water` 2, `#frost` 3,
    the card 4, `#rest` 5.
  - `#frost.first` still lifts Frost watch to the top when it has something to say.
- **Unchanged:** the card's condition, words, figures and heading level. It is drawn exactly when the stops are (the
  same condition as Frost watch and Also today: the converse of `waterWaiting`, the condition it had in `#water`).
- **Rule 5:** /about/how's Today paragraph said "Above the spaces, a card gives each species' habitat month". It now
  says "After the frost watch". "How Today decides" says nothing of the order.

## 102: a plant not got to

- **Rule 2 in the tracker.** Done wrote "looked at, left dry" for every unticked plant, so a plant never reached was
  recorded as looked at, and kept off Today for half its rhythm.
- **The row.** An unticked row says what Done will write, "Will be recorded: looked at, left dry", with Skip.
  - A skipped row is dimmed and says "Skipped: nothing is recorded, it stays on Today", with Undo.
  - Ticking a skipped plant un-skips it.
  - Skip and Undo are 44 px tall.
- **Done.**
  - It writes nothing for a skipped plant.
  - Its words count only what it writes ("Done · 1 watered, 1 left dry").
  - A line under it says how many were skipped.
  - With every plant skipped there is nothing to record: the button says "Nothing to record: every plant here is
    skipped", is aria-disabled and does nothing.
- **After Done.**
  - A skipped plant stays listed under its space, as it was before the round, and the space's pill counts it ("1 to
    look at").
  - The space can be opened again beside its done line.
  - Undo takes back what Done wrote and leaves the skip.
- **Where the skip is held.** On the device for the day, in `cultifolio.todaySkips`: the day and the plants' ids.
  - A reload the same day keeps it.
  - The next day starts clean: a skip of another day is not read, and is removed.
  - It is not part of the collection: not synced, not in a backup.
  - The decision: the day, as the hand-off suggested. A skip is "not today", and a plant left on Today should come
    back to the grower tomorrow unskipped.
- **Rule 5:**
  - /about/how#today-spaces says Skip records nothing.
  - #left-dry says Done writes a left dry for an unticked plant, never a skipped one.
  - "How Today decides" and the button's title say the same.
  - /about/privacy lists `cultifolio.todaySkips` with the other keys.
- **The old `skipped` set.** Round 58 left a set of that name, never set since round 120. It is left as it was: this
  round's state is its own (`skipState`), so nothing that read the old set changes.

## Tests

- **r261a** (new; FAILED on 1bd09829, 1 and 2 with the card first, 3 and 4 with no Skip):
  - 1, at 390 and 1280 px with the example: the tops run By space, Frost watch, the card, Also today. At 390 px the
    first tick is inside the first screen, above the tab bar.
  - 2: with a frost, Frost watch first and the card after By space.
  - 3: one ticked, one unticked, one skipped. The rows' words; Done's words and the skipped line; the logs (a left dry,
    none for the skipped plant, its "since watered" unchanged); the plant still listed and counted after Done; Undo
    leaving the skip; a reload the same day; the next day clean; Skip and Undo 44 px tall.
  - 4: all skipped writes nothing; ticking un-skips.
- **r179b 1:** reads the card below By space.
- **Every engine:** r261a, r179b, r120b, smoke-4, r256b and r107b, 118 passed (beside the daily run's builder).
- **Found by the first run:** Svelte dropped the spaces around the row's " · ", which read "dry·Skip". It is written
  `{' · '}`.

## Gate

Rounds 261 and 263 in one gate, 14 December (04:46 to 06:55 UTC, after the daily run; round 264's files set aside so
they did not ride it): svelte-check clean, the unit tests, then the browser suite in every engine, 3,871 passed and 53
skipped in 2.1 hours, every test first time in every engine.

# Round 322: My plants says when its notices are read, and r85u A16f waits on it

18 December 2026. The coordinator's ruling, the same morning, after round 321's budget run and the mapped-rock
session's pre-push run (GATE-FAILURES). This round goes right after rounds 309 and 311.

## The fault

r85u A16f reads the backup line (`#backup-nudge`) 5 s after the first plant's row is on screen. That line waits on
the last backup's read: `readSince` runs over every plant's photographs (GrowLayer.svelte), and only then is
`backupReminder.known` set.

The page waits for that read, with the other answers its notices need, for 400 ms at most (`settled`,
plants/+page.svelte). After that it draws the list whatever is still unread, and the notices go to its foot
(round 280). So the row can stand while the read is still going. The test gave the read 5 s and had nothing to
wait on.

- **Round 321's budget run** (8 workers, Playwright's default): the test failed at 375 px on its try and its retry.
- **The mapped-rock session's run** (the gate's workers): the test failed on both attempts.
- **The 20 repeats** (the gate's workers, the test's own hold of the lease, 18 December, ending 04:34:54 UTC):
  15 of 60 failed, at 320, 375 and 414 px. Every failure was the line not found after 5 s.

**Why it passed elsewhere.** It passed in every engine on GitHub's gate of 39b12440 and in the run for rounds 309
and 311 (each width once):

- At about one failure in four, three passes in a row is likely, about 0.42.
- GitHub's runners finish the read inside 5 s under the test's 4× CPU throttle; on this PC it lands near 5 s.
- So the gate passing said its machines are fast, not that the test waited on the right thing.

## What changed

**The page: one attribute.** `src/routes/plants/+page.svelte` gives the main column (`.mpmain`) the attribute
`data-notices-read` once `settled` is true. Its value says where the notices were drawn:

- `above`: drawn above the list, the answers in before the list was drawn;
- `foot`: drawn at the list's foot, the list drawn first after 400 ms.

Nothing a reader sees changes. No file is added to the offline install (offlineBuild: 262 files on the base, rounds 309 and
311 at 4eee2bc5, and 262 on this round, the same files by what they hold). No storage version changes.

**r85u A16f.** It waits for `[data-notices-read]` with `writeWait(15_000, 50)`, as it waits for the list, before it
reads the backup line. That wait ends when the read ends; a longer timeout on the line alone would not say when
the read ended.

**The premise, checked.** A16f's claim is that the backup line under the search does not reflow when the web fonts
arrive after the list, so the list under it does not move.

- **With the notices `above`:** the line is on screen, and the shift reading tests that claim.
- **With the notices at the `foot`:** the line stands under 421 rows, off a 664 px screen. The fonts' swap cannot move
  the list through it, and the shift reading cannot see the line's own reflow.
- In the `foot` case the test asserts that the line is inside `.keepbelow`, says so in its log, and adds an
  annotation ("notices at the foot"). A run then says which page it measured.
- How often each case comes: in the 20 repeats below, the notices were drawn above in 52 of 60 runs and at the foot in 8
  (at 320 px 4 of 20, at 375 px 1, at 414 px 3).

## Checks

All runs at the gate's worker counts (PW_WORKERS=2, PW_WEBKIT_WORKERS=1, PW_FIREFOX_WORKERS=1), each on its own hold
of the lease, on this round's build.

- **Before:** the old test failed 15 of 60 (above).
- **A16f, 20 repeats in phone, no retries:** 60 of 60 passed. The notices were drawn above the list in 52 runs and at
  its foot in 8.
- **Five engines** (Chromium, phone, Firefox, WebKit, phone-WebKit): the budget specs (BUDGET_SPECS), r84u-frame (the
  same page every frame) and r280a (late content): 200 passed.
- **offlineBuild:** 262 and 262.
- **The pre-push hook:** svelte-check and the unit suite.

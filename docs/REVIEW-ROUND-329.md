# Round 329: the heat card says the front page's words

18 December 2026. This is the coordinator's D114, with the reviewer's replies 38 (part 2) and 39 (part 1). It is built on the tiles commit (0c351bf1) and rebased onto main 83146ecf, after the train of 18 December.

## What was wrong

On a species page, the six figures' Heat card read "warmest month's daily high". At 390 × 844 in Chromium those words took a third line. The first row of the six grew from 127.4 to 143.5 px, and the six ended at 794.3 px, past the tab bar's top at 787. WebKit and Firefox kept two lines. Since round 320 the failed hero is drawn like the loaded one, so r156b 2 measured the page a reader sees and failed in Chromium. Round 320 loosened r156b 2 in Chromium to the first row, until this round.

## What changed

- **src/lib/ui/ref/HabitatLine.svelte.** The card's short label, the one a phone shows, now reads "warmest month, daily high". These are the front page pair's words for the same figure ("Warmest month, daily high"), so one figure has one name on both pages. The comma gives the line a place to break. The long label is unchanged.
- **The hero.** Its height is not changed (reply 38: "Do not take the 8 px from the hero").
- **tests/e2e/r156b-first-screen.spec.ts.** r156b 2 is restored to the whole six in every engine, with `dl.six` at least 4 px above the tab bar. Round 320's loosening is gone.
- **src/lib/changes/rounds.ts.** The round's line.
- **docs/REVIEW-ROUND-309.md.** Round 309's "What is to come" now says the owner's choice (b), reply 38: the tiles stay on each page's lead for good, with no hand list. The train's record says it too.

## Measured

The page is the fixture's Copiapoa cinerea, built from this round's tree, with the photograph served locally. The figures are from a pass with no other load on the PC (10:37 UTC). Both wordings were measured on the same build, the second set in place of the first in the visible label. An earlier pass read the hidden long label, and its counts are void.

Lines in the Heat card's label, Chromium / WebKit / Firefox:

| Width | "warmest month, daily high" | "daily high, warmest month" |
| --- | --- | --- |
| 390 | 2 / 2 / 2 | 2 / 2 / 2 |
| 360 | 3 / 3 / 3 | 3 / 2 / 2 |
| 320 | 2 / 3 / 3 | 2 / 3 / 3 |

**At 390 × 844, the reviewer's pass is met.** Every card is 127.4 px. The six end at 778.1 (Chromium, WebKit) and 778.2 (Firefox) against the tab bar at 787, clearing it by 8.8 to 8.9 px. r156b 2 as restored passes in all three engines; that file passed 30 of 30.

**360 is not this round's to mend** (reply 39). At 360 × 844 the six end past the tab bar even where the card takes two lines: 790.3 in WebKit and Firefox with the second wording, and 806.5 with three. The coordinator's open list carries it for after the first readers: at 360 px wide the six do not fit the first screen in any engine, which is a question about the six's layout.

At 320, Chromium lays the six out at 943 px with every card at 127.4. In WebKit and Firefox, Light and Air take three lines too, with either wording.

## Checks

On 8006f419, 18 December 2026, under the PC lease, in eight holds from 13:52 to 15:05 UTC (08:52 to 10:05 Eastern), at the
gate's workers (PW_WORKERS=2, PW_WEBKIT_WORKERS=1, PW_FIREFOX_WORKERS=1), no retries in any:

- The build, then `r156b` with the budget specs (BUDGET_SPECS: r62a, r63v, r67h-budget, r67h-offline, r80u, r81u, r85u):
  Chromium and phone 64 passed; Firefox 38 passed; WebKit and phone-WebKit 51 passed.
- The specs that open the species page, /changes and /about (176 files, in five groups), Chromium and phone: 131,
  181, 294, 255 and 374 passed, 4 skipped (their own skips).
- The first try of the first hold (on 48d05fbb) stopped at the build: the reader's line in rounds.ts held an unescaped
  `'` in "Safari's" inside a single-quoted string. Mended in the commit; nothing else of that try ran.
- Offline install: no file added (the change is one string in a component already in the species page's chunk).
- The first push (eef14f3c, 15:12 UTC) was refused by the hook: svelte-check passed, and of the unit suite one test
  failed, `r102b 2` (a round's reader line is at most 24 words; this one had 25). The line is now "On a species page,
  the heat card among the six figures now says "warmest month, daily high", as the front page does." (22 words);
  `r102b` and the house-rule files then passed, 37 of 37. No page's text but /changes' line moved, so the browser runs
  above stand.
- The second push (ff544e96, 15:25 UTC) was refused by one unit file of no change of this round: `r311c-strip-read`'s
  teardown ("Hook timed out in 10000ms"; its four tests passed). The cause is known (rounds 168 and 281): closing the
  mount helper's browser can pass Vitest's ten seconds under the whole suite's load, and every file that mounts gives it
  60 s but this one, written as an arrow that `r281a`'s pattern did not read. The round's second commit gives r311c its
  60 s and has `r281a` read the arrow form (its pattern matches r311c's old line, and no file now).
- svelte-check and the unit suite: in the pre-push hook.

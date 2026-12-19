# Round 342: /changes gives each round its reader sentence under its heading

19 December 2026. The reviewer's reply 52, entry 15, asked through the coordinator; built on main 59f51fc7, branch round-342.

The reviewer found that each round's section on /changes has its heading, its lines and the link to its record, but not the round's one plain sentence. That sentence is the `reader` field of src/lib/changes/rounds.ts. The front page's "Changed lately" and the Atom feed's entry titles show it; /changes did not. Without it a round's lines can lose their subject: round 339's "a slow font could move the letter up…" does not say which letter. Round files said /changes showed it.

## Did /changes ever draw it

No. Every version of src/routes/changes/+page.svelte was read from git, from round 87 (d049a10e, 9 November 2026), which made the page, to round 331 (bce99209). None reads `r.reader`. The field came in with round 102 (f7f28672, 21 November), whose commit says "/changes keeps every line": the lines, not the sentence. The field's own comment in rounds.ts said the same. Round 179 (the feed) made the sentence the Atom entry's title. Round 336's record then said the sentence was shown "on /changes", which it was not.

## What changed

- **src/routes/changes/+page.svelte.** Each round's section draws `<p class="reader">{r.reader}</p>` between its heading and its lines. It is the same field, read from the same list, that the feed titles each entry with (src/lib/changes/atom.ts). Its type is that of the lines, in body weight, with no bullet. The server's HTML holds it, so a reader with no script sees it too.
- **src/lib/changes/rounds.ts.** The field's comment now says where the sentence is drawn. Round 342's own entry is added.
- **docs/REVIEW-ROUND-336.md.** Its line saying the sentence was shown on /changes now carries a dated note: it was not then, and is from this round.

The reviewer files of rounds 336 and 339 in the hand-off folder said /changes showed "the reader line as its heading". They are outside the repository and were not changed. From this round the sentence stands under the heading, not as it: the heading keeps the round's number and day, which the page's anchors (`/changes#round-N`) and the front page's links name.

## Tests

- **tests/e2e/r342a-changes-reader.spec.ts** (new).
  - 1, in Chromium and the phone: every section's `.reader` reads, in order, `ROUNDS`' sentences. Each section's first three children are the heading, the sentence and the list. The feed's entry titles are "Round N: " and the same sentences.
  - 2: with scripts off and no stored state, the server's /changes already has round 339's sentence, and one sentence a round.
  - On main's page (59f51fc7's src/routes/changes/+page.svelte built with this round's list, Chromium, no retries) both FAILED: there is no `.reader` on the page.
- On the round's build: r342a 3 of 3 (Chromium 1 and 2, the phone 1); r87rec-changes in Chromium and the phone. The unit files r87p-changes, r87rec-changes and r102b-front-words pass with round 342's entry (7 files, 86 tests).

## For the reviewer (through the coordinator)

ux-handoff\reports\2026-12-19-r342-for-reviewer.md, with /changes at 390 and 1,280 px in 2026-12-19-r342-pics.

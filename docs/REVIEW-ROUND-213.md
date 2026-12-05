# Round 213: the registry copies kept 30 days; the format across versions

Built on track A on 4 December 2026, after rounds 201 to 211. Round 197 (the review hand-off's 79.3) copies the growers'
registry to the bucket once a UTC day (`growers/v1/registry/<day>.json`) and each of the editor's acts as it is made
(`growers/v1/log/`). The owner decided on 4 December ("Yes, all four") that the daily copies are kept 30 days, and set
the rule himself: "growers-registry-30-days" on the bucket cultifolio, prefix `growers/v1/registry/`, deleting objects
30 days after upload, enabled (seen by the coordinator in his screenshot). `growers/v1/log/` has no rule. The sentence
waited until he confirmed the rule was set, as asked.

## What was done

- /about/how's `#registry-copy` (folded, under the growers' data) gains: "Each day's copy of the registry is kept 30
  days, then deleted by the storage's own rule; the copies of the editor's acts are kept." Before, it said nothing of how
  long a copy is kept.
- No code changed: the rule is the bucket's, set by the owner, not this site's.

## The format, sync and going back (rounds 203 to 211)

Asked by the coordinator on 4 December before the hand-over, since rounds 205 and 207 add fields to the plant and
setting records that hold a grower's own field names, and round 203 corrects a line in place.

**The numbers.** None moved: DB_V 5, FOLD_RULES 8, BACKUP_V 3, and the synced batch's versions (`BATCH_VERSIONS`, 1 and
2) as they were.
- DB_V: no store or index of the device's storage was added or changed; the new fields are fields of records already stored.
- FOLD_RULES: no fold changed. The fold-rules test's source hash moved twice (rounds 205 and 207) because FIELD_TYPES
  gained `locality`, `collLat`, `collLon`, `collAltM` and `own1` to `own5`, and the collection gained readers and
  writers. It was recorded again under 8 each time with its reason. The behavioural guard's folds (`RECORDED_FOLDS`)
  did not move. No log written before holds these fields, so none folds differently.
- BACKUP_V: the backup's entries and their shapes are as they were. plants.csv gains columns (the four of round 205,
  and one for each named own field), but plants.csv is a copy for people; restore reads changes.json.

**A backup made by today's live build restores into this one.** `tests/unit/fixtures/r213-backup-8ad255b.zip`
was written on 4 December by 8ad255b's own `buildBackup`, run in a worktree at 8ad255b, from a sample log of 28
changes. `tests/unit/r213c-across-versions.test.ts` reads it with this build:
- every change is read and none is unreadable, and the plants, space and lines fold as written;
- nothing is moved on reading, so "Locality: Paposo" stays in the notes (rule 3);
- the new fields written on top, then backed up and read back, keep each value, and plants.csv gains `locality` and `Grade`.

Run in the 8ad255b worktree, the same file fails only at plants.csv's header (no such columns); the fold and the
backup already carried the fields.

**What an older build does with a new backup.** It neither refuses it nor half-reads it. A backup this build writes
is still BACKUP_V 3, so 8ad255b opens it. `changeError` lets a field it does not type pass ("so a newer build's
records still sync to an older one", since round fifty-seven). So it keeps the new fields in its fold, unseen on its
pages, and carries them on.
- Run on 8ad255b's code: `readBackup` of a backup written by this build read 36 of 36 changes, 0 unreadable.
- p1's locality, point, altitude and own field were all kept, as was the setting naming the own field "Grade". The
  line corrected in place reads "Neem oil", 2 November.
- A backup 8ad255b then wrote of what it read kept the locality and the own field.
- Only its plants.csv lacks those columns, as its pages lack the fields.

A refusal would come only with a raised BACKUP_V. An old build then refuses the whole file and says it is from a newer
version; that path is unchanged.

**A synced batch read by a device still on the old version.** The same rule holds. 8ad255b's `readChanges`, which
`takeBatch` folds a batch through, read a batch of this build's 8 new changes (the four point fields, `own1`, the
setting's name and the corrected line) with none dropped. A plant edited on a new device and then on an old one keeps
both edits, since each change is one field and 8ad255b's Edit writes only the fields its form changed (round fifty-two). The old device cannot show or edit the new fields, and its own edits leave
them as they are. A batch version it does not know is set aside, not half-read; the batch versions did not move.

**The deploy's line.** `scripts/deploy-versions.mjs`, as it will print for this tree against a live build at
8ad255b or d13bcc2:

```
deploy: DB_V 5 -> 5
deploy: FOLD_RULES 8 -> 8
deploy: BACKUP_V 3 -> 3
```

No "a rollback to the build before it is not safe" line follows, because none of the three is raised. Going back is
safe in the sense above: the older build keeps and carries what this one wrote, without showing it. A grower who goes
back loses sight of locality and own fields until the build returns, but not the values.

## An object on the previous build (after the deploy of 941092c, 4 December)

The coordinator deployed 941092c (version 7d111e66), and 38 of 40 live species pages answered 500. The counter object
was still on the code before round 197. It answers an op it does not know, here `genus-live`, with undefined, and
`.then((r) => r.byKey, () => null)` read `byKey` of undefined inside the success handler, outside the catch. The site
was rolled back to ee9fb7fd, and the fix is the coordinator's, on main (r201b-genus-live-old-object). The gates never
see this, because their object always runs the same build as their Worker.

Rounds 201 to 213 add no registry or species op: none of them changes server code. The ops track A added in rounds 185 to
199 that 8ad255b's object does not know are `genus-live`, `export-due`, `log-newest` and `desk-seen`. The `desk` reply
also gained `since`, `rowGrowers`, pages and renames in round 193. Each was read at every caller:

- `genus-live`: a reader's species page reaches it. This is the coordinator's fix.
- `export-due`, `log-newest` and `purge-due`: a post, a withdrawal or the desk reaches them. Each reply was read inside a
  try, so nothing failed, but each logged a TypeError as a fault. They now read `a?.rows`, `a?.entries ?? []` and
  `a?.rids ?? []`: nothing to do, nothing logged.
- The desk's list (the editor only) answered 500 on the old reply (`d.rowGrowers.map`). Each list now reads `?? []`,
  and the growers stand in for `rowGrowers`.
- The desk's "mark read" sent an empty body. It now says "not marked: the registry did not answer this".

The rule now followed: a reply from an object is never dereferenced inside the success handler of `.then(ok, err)`, nor
outside a try, and an op or a field added in a round is read so that its absence means "not read". The test is
`tests/unit/r213d-old-object.test.ts`: 3 of 3, and on 941092c 3 FAILED.

## Two tests from merge4's gate (5 December)

The whole app gate of merge4 (9b230d1: e728f63, track B's 190, 194 and 196, and this track's 201 to 213) failed one test
and had one flaky. Both were the test's fault; the pages are unchanged.

- r81a W6, WebKit, both tries: the care line read "". The label sheet's pages are `content-visibility: auto` on a
  screen, and WebKit gives innerText as "" for a page skipped below the window, though its layout is whole: the fitter
  had shown two clauses and hidden the third, 20 of 20 px. Track B's 72ch paragraphs put the sheet below WebKit's
  window. Each read now scrolls the label into view first.
- r128b 3, Firefox, passed on its retry: Welwitschia's page is read from the test server, not routed, and under three
  engines on one server its /api/dossier read had no answer within the default 5 s (the trace shows the request open).
  The wait is now 15 s, a server read's.

Run with no retry, each three times, in WebKit, phone-WebKit and Firefox: 39 of 39 on merge4 (where W6 failed before) and
39 of 39 on track-a; in Chromium and phone, 7 of 7.

## r161a 1 on merge5's gate (5 December)

merge5's whole app gate (dc33561, the package round ff84889, track B's 198 to 202) failed r161a 1 in Chromium on both
tries: the species page drew a live report's chip ("1 grower's report", r140b's E2E Grower) after noReports() had
taken the species' reports down. The test was at fault, not the page.

The species read (`/api/growers/species/<key>`) shares the site's "reference" limit with the dossiers, report pages and
sitemaps: 600 a ten-minute window per address, a fixed window. A whole gate from 127.0.0.1 can spend it. The read then
answers 429, `cards` was undefined, `?? []` made that an empty list, and nothing was taken down. The page itself reads
the counter object directly, so it drew the report that was still live. One window covered both tries. Run alone, the
limit is far off and the test passes.

Shown on track-a's server: a report posted and accepted, 620 species reads (the last answered 429), then the old
noReports: the chip was drawn. With the new one: it waited 233 s for the window, took the report down, and no chip.

The coordinator's call: raise the limit on the test servers, and keep `answered()` as well.

- **REFERENCE_PER_ADDRESS.** `referenceLimit()` in src/lib/server/sync.ts gives the reference bucket's figure:
  RATE.reference's 600, unless the Worker's settings name a positive whole number. `limited()` scales the address's
  window, and the /24's, by it for the reference bucket alone. Production sets nothing and keeps 600. Both e2e servers in
  playwright.config.ts set 100000, as they set GROWERS_PER_ADDRESS (only the two `--var` lists changed).
- **answered().** noReports and each take-down read through it. A refusal is never read as an empty list: a 429 asking
  for 30 s or less is waited out once, and any other refusal, or a longer wait, fails the test by its status.

## The posting specs once each (5 December)

Asked by the coordinator: whether r149b 1 failed beside its own copies only, or beside the other posting specs.

- Beside its own copies only (r149b, three copies): 6 of 6.
- Beside the ten other posting specs, each run once: it failed every time (3 of 3 runs), and r161a 1 failed beside it
  once. The two collided both ways. r161a 1 took every report on Copiapoa cinerea down, r149b's among them (its first
  report then missing from its own list), and r149b's posts landed after the take-down (r161a's chip). So the cause was
  not --repeat-each: a "no report" test swept a species other files post on.
- **r161a 1 now reads Refusia testii**, the fixture's fifth species, which no file posts on. It still takes down any
  report there first. Copiapoa humilis is still cleared, for r161a 3's relatives' pointer.

That uncovered a page fault. r161a 2 then read its species page three reports behind the object for 20 s and more, three
runs in five (r161a 1's take-down had been dropping the page from the cache again).

- **The page cache after the object.** `applyViews` (a post, the desk's acts, a flag) dropped the species page from the
  page cache before it wrote the reports into the species' object. A reader who loaded the page between the two put the
  old page back for the copy's life. The drop now comes after the writes, in a `finally`, so a write that fails still
  drops the page and its failure is not swallowed.
- **r161a 2's wait.** A render that read the object before the write and stored its copy after the drop can still leave
  the page behind. The page cache lets a copy live out its minute by design, so r161a 2 now waits up to 75 s at each
  width (20 s before).

## My plants' filters, the reader's (track B's r69p P5, 5 December)

r69p P5 on the plants table failed once in Chromium for track B: one press toggled `#plant-filters` twice. The
disclosure was `<details open={filtersOn}>`, one way from state. It fought its own toggle: set again after a press, it
could undo it on a slow device. It also shut under the reader's hand when Clear filters turned the filters off.

- Its open state is now the reader's: `bind:open={filtersOpen}`. It starts open where the address carries filters, and
  opens by itself when filters come on.
- r209b 1 now checks that Clear filters leaves it open and that a press shuts it, staying shut while the search is typed.
  On the old page: FAILED (Clear filters shut it).

## Runs for this commit

- r69p P5 on the plants table and r209b, in Chromium, phone, WebKit, phone-WebKit and Firefox, five times each, no
  retry: 70 of 70.
- The eleven posting specs in Chromium, two workers, no retry, each run once, three times: 29 of 29 each time. With three
  copies each: 87 of 87.
- Across WebKit, phone-WebKit, Firefox and phone at once, before r161a 2's wait: r141b 2 failed once in WebKit (its
  report's page gone: another engine's r141b 1 took Welwitschia's reports down). That is r141b's own design, the same
  file in every engine on one server, and is not changed here.
- Unit tests r213e (the limit: unset 600, a 429 at 601; set to 5, a 429 at the sixth, said as the address's; no other
  bucket moves) and r213f (the drop after the writes, and after a failed one). On 03621bf: r213e FAILED (no
  `referenceLimit`); r213f 1 FAILED (the drop came first), r213f 2 passed.
- svelte-check: 0 errors. The unit suite: 7,207 passed.

## r141b, the engines taking turns (5 December, after merge5)

r141b's tests 1 to 3 walk Welwitschia mirabilis through no report, one and three, with exact counts, posting and taking
reports down on the one server every engine's run shares. Run in every engine side by side, the engines took each
other's reports down (r141b 2's report page gone in WebKit). No other file makes a report on that species live (r142b and
r172b post first reports, which wait for the editor), so the collision was r141b with itself.

Two fixes were set aside. Running tests 1 to 3 in Chromium alone (first proposed) runs fewer engines on a growers flow,
against the owner's rule of 5 December: speed or stability never comes from running fewer tests, and growers' reports
get the most careful tests. A species for each engine would need five new fixture species in the index, which moves the
count about fifteen tests and the about pages read (rule 5).

- **The lock.** tests/e2e/helpers/exclusive.ts: a lock file made with O_EXCL under the run's output folder
  (`test-results/.locks/`), which Playwright empties at each run's start, so no lock outlives its run. r141b takes
  `species-welwitschia` in beforeAll, with the hook's own time (15 minutes, so the wait never eats a test's), and gives it
  back in afterAll, which runs even when a test fails. A lock older than three minutes, longer than any turn seen (under
  40 s), is broken and the breaking logged with whose it was. A release never removes another's lock. Every engine runs
  every test; each waits for the others' turns.
- **r213g**, the helper's unit test: the second taker waits until the first releases; a release frees it; a stale lock is
  broken and said; a fresh one is not, and a waiter past its time fails naming the lock; a late release leaves another's
  lock in place. 4 of 4; on 8ebe979, FAILED (no such module).
- Runs: r141b in Chromium, no retry, 4 of 4; svelte-check 0 errors. In every engine at once (Chromium, phone, WebKit,
  phone-WebKit and Firefox asked; the phone projects run only tests tagged for phones, so r141b runs in Chromium, WebKit
  and Firefox, as in the gate), two workers, one each for WebKit and Firefox, no retry: 12 of 12 in 1.2 minutes. Three
  engines' runs began at once; WebKit's took the lock first and ran its four, then Firefox's, then Chromium's, and no lock
  was broken.

## Tests

- `tests/unit/r213a-registry-days.test.ts`: the sentence is on the page, and the code writes the day's copy under the
  rule's prefix and the editor's acts and photographs outside it, so the sentence is true of the copies as written. On
  d13bcc2 + rounds 201 to 211: 1 FAILED (no such sentence), 2 passed (the paths were round 197's). 2 of 2.
- The rule itself is in the bucket's settings, which no test here can read; the record above is its evidence.
- `tests/unit/r213c-across-versions.test.ts`: the 8ad255b backup restores into this build, the new fields ride on it,
  and an untyped field is kept, not refused. On 8ad255b (run in the worktree): 1, 2 and 4 passed, 3 FAILED at
  plants.csv's header. 4 of 4.
- `tests/unit/r213d-old-object.test.ts`: the purge and the two copies out, the desk's list and "mark read", each against
  an object on the previous build. On 941092c: 3 FAILED. 3 of 3.

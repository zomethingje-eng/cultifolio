# Round 173: the first reports are true

Built in the clone on 3 December 2026, from the review hand-off's round 64 (batch 2; findings 64.1 to 64.10). Each
finding was read against the code first. Round 172 is the base. No report has been posted on the live site yet (posting
could not reach a species until round 172), so nothing here needs a report moved or a draft rewritten.

## What was done, in the hand-off's order

1. **A batch counts what came up** (64.1 of REVIEW, findings 64.2). `batchAlive(germinated, lost)` in
   `src/lib/growers/from-record.ts`: those up less those lost, potted on or not; null when nothing is recorded as up. The
   form passed `count - lost` (forty sown, none up: "40 alive"). A batch with nothing up has no growing report: the form
   says so in a line under the chips, with a link to record the germination or the choice of a loss report, and Preview
   stops with the same words. A report that says "Alive" of a batch with no plant would be untrue, and the report's format
   has no state for "sown, nothing up".
2. **One rule for the setting** (64.1). `settingAlong(path)` walks up the space's path, the space first: the nearest
   greenhouse, cold frame, windowsill, garden or outdoor space decides; a space with its own hours of light on the way is
   under lights; else a room is indoors; else the nearest space that says whether it is indoors; else nothing, and the form
   asks. A bench in a greenhouse read "outdoors" (a bench's own flag) and a plant with no space "indoors"; neither now.
   The form has a field, "Where it grows", with the record's reading first and every other setting after it; where the
   record cannot say it reads "Choose…" and Preview says "Say where it grows: the record does not." From growers reads the
   reader's own setting by the same function.
   **Pushed back:** the comparison card (`CompareCard`, round 107) keeps its own reading. It is not a statement anyone
   signs and publishes, it compares the reader's space with the habitat, and it draws a space's own figures (its floor,
   its months kept dry) where they are set; walking it up to a greenhouse would draw the greenhouse's figures for a heated
   bench inside it. A report says a setting in one word; the card measures a space.
3. **The draft publishes nothing of the device** (64.3). `draftFor(growerKey, recordId, kind)` in `src/lib/growers/key.ts`:
   "d" and 20 symbols of an HMAC-SHA-256 under a key derived from the grower's key (HKDF, its own `info`), over the record's
   id and the kind. Two synced devices hold the key and make the same draft, so a change from either replaces the report;
   without the key nobody can tell the record, the device or the time from it. A report from memory keeps a random draft.
   The draft is made when the report is posted (the key is made then, item 5); the preview never showed it and still does
   not; "Save a copy" leaves it out. The server takes a draft only as "d" and 10 to 20 symbols of the grower alphabet
   (`DRAFT_SHAPE`, `src/lib/growers/report.ts`), so a record's id (longer, and holding 0 and 1) is refused, and no public
   answer holds it: `publicReport` drops it from the report's address, the report page, and the species' cards (on write
   and on read, so a card written before is answered without it).
4. **"From their record" says what the log holds** (64.4). The evidence gains `lines` (the dated lines up to the day
   written), `first` and `last` (their months); with no dated line, `lines: 0`. The card's line reads "log from Apr 2025
   to Oct 2026 · 4 waterings · …", "log of Mar 2026", or "no log yet", in place of the years since the acquisition date.
   A plant's age ("Alive at 11 years") is said only where its log holds a dated line; an acquisition date typed into a
   record made a minute ago is kept as the grower's "Since". A batch's age is from its sowing, a line of the record.
   Version 2 of the format still takes a report without `lines` (posted before), which shows its counts as before.
5. **Nothing is sent before a post** (64.5). The name sheet keeps the name on the device and makes no key; the key is made
   when the report is posted. From growers asks the server for the grower's own reports only where this device has posted
   one on that species (a setting record, `reports-posted`, of species keys, written at each post, memory's included).
6. **A Helpful press carries no token** (64.6): the reader's random id only. The device keeps a grower from marking their
   own, as before; the server still takes a token from an older page.
7. **"Change it" loads what was posted** (64.7). A plant or batch whose report this device posted opens its form on that
   report, read from `mine`: the words, the cause, the caption, the setting, the chips left out (each chip the record
   holds and the posted report did not), and "You are changing the report posted on <day>". The photograph posted with
   it: **Keep it** (the default), **Remove it**, or choose another below. The post says which: a new photograph replaces
   the object; `keepPhoto` keeps it as it stood (the server refuses a keep with none to keep); neither removes it, and the
   Worker deletes the object.
8. **A withdrawal and the revisions** (64.8). A withdrawn report's photograph is deleted at once; its text after 30 days
   (`WITHDRAWN_TEXT_DAYS`): the registry marks the day, and the first post, withdrawal or desk visit of a day past it
   deletes the text (`purge-due`, once). The index stays, so the address still answers "withdrawn". A report keeps its
   newest 20 earlier texts (`REVISIONS_KEPT`).
9. **Search engines hear only of a report shown** (64.9). Each change of a card says whether the card was shown before
   (`was`); `toAnnounce` sends a report's address only where it is shown now or was before. A first report waiting for
   the editor, changed or withdrawn while it waits, is never announced.

## Rule 5: the sentences changed

`/about/how`:
- "From their record" means it was built from their own record in the app, **so the grower's device says; the server
  cannot check it**.
- The limits: "… 50,000 reports in all. **The daily ones lift at midnight UTC; the total counts every report the server has
  taken, withdrawn and taken-down ones included, and does not lift.**" (was "Each lifts at midnight UTC"; round 65 may
  count only reports waiting or live, and will change this sentence with it).
- Posting: the key "made … **the first time you post**"; the draft id, what it is and that the preview does not show it;
  "The server keeps the report **and at most 20 earlier texts a change replaced**, …; **it gives the draft id to nobody**."
- New: "A withdrawn report's photograph is deleted at once, and its text 30 days after, on the first post, withdrawal or
  visit to the editor's desk of a day past that. Its address goes on saying it was withdrawn."
- Helpful sends "nothing of a grower's"; a flag's reason "is kept with the report for the editor" (true since round 169);
  a flag from a device holding a grower's key sends that grower's id and token, and why; the addresses "dropped two days
  after, on the first post, flag, Helpful press or problem reported on a later day" (was "kept as long" as sync's); "Nothing
  the server keeps for a grower names a device or a sync vault" (was "Nothing joins a grower to a sync vault", untrue while
  the draft held the device's id).
- What is sent: once this device has posted a report on a species, that species' page asks for the grower's own reports.
- Other hosts: "The fifth is IndexNow (api.indexnow.org) … Those five are the only hosts the server asks." (was "Those
  four"). The Commons sentence removed: every Commons photograph is served from img.cultifolio.com since round 134.

`/about/posting`: "Only what you preview is sent, and the report's draft id, which you do not see: …"; what the log holds
(its dated lines and their months) with the counts; a plant's age only where its log holds a dated line; a withdrawn
report's photograph deleted at once and its text 30 days after.

The hold's days and the revisions kept are printed from `src/lib/growers/limits.ts`, the server's own constants.

## Rule 2

A record that cannot say where a plant grows is asked, never read as indoors; a batch with nothing up is said as such,
never as a count; a record with no log says "no log yet".

## Tests

- `tests/unit/r173a-first-reports.test.ts` (12): a batch of 40 with none up has no count, 23 up and 2 potted is 23; the
  setting along the path (a bench in a greenhouse, a tray on a windowsill, a lamp on a shelf, a bench in a room, none),
  and a report with none refused; the draft's shape, the same under the same key, another for a loss or another key,
  nothing of the record's id in the document, a record's id refused as a draft, `publicReport`; a record of 2015 with no
  log ("no log yet", no age, "Since" kept) and an imported history's span; through `handlePost` on a fake store, a change
  that keeps the photograph keeps its object, one that removes it deletes it, a keep with none refused; a withdrawal
  deletes the photograph at once, the text once past the hold and once only, and the address answers 410 "withdrawn"; 23
  changes keep the newest 20 earlier texts; a waiting report posted and changed is never announced, a live one is, and
  the species' card holds no draft; the hosts named in the code the Worker runs are the five /about/how names, and the
  page says "Those five".
- `tests/e2e/r173b-first-reports.spec.ts` (Chromium; it posts): no request to /api/growers but "open" before the first
  post, the draft's shape in the post, `mine` asked after it; the setting from a bench in a greenhouse, and asked with no
  space; a batch with nothing up; "Change it" loads the words, the caption and "Keep it", the change sends `keepPhoto`
  and no photograph, "Remove it" sends neither.
- Moved: `r139a`, `r140a`, `r141a`, `r161b`, `r162b`, `r169a`, `r172a` (their drafts in the new shape; r161b's evidence
  and card line, and its setting said); `r140b`, `r141b`, `r143b`, `r149b`, `r161a`, `r163a` (their posted drafts made in the new
  shape); `r87p` 3 and `r87rec` 2 (/changes opening on round 173); `r172b` 2 (its plant has no space, so it chooses where it
  grows); `r149b` (its drafts); `r85a` 2 (/about/how's visible words under 7,250, 7,226 now: the privacy lines above,
  tightened first, with round 111's Commons sentence gone).

## Found by the clone's checks, and fixed

- r173b and r172b were tagged a bare `@chromium`, which r63h refuses: the two that post (r172b 4, r173b 1 and 4) say why
  with `chromiumOnly`; r172b 3 (the report page offline) and r173b 2 and 3 (the form) post nothing and now run in every
  engine, and pass in WebKit and Firefox.
- "You are changing the report posted on" cut its day with `slice(0, 10)`, which r84u refuses: `utcDay`, the one helper
  for a day the server stamped.
- The helper that reaches the preview looked for the name sheet before it was drawn: it waits for the sheet or the
  preview, whichever comes.
- Round 173's first /changes line ran to 49 words (40 at most): two lines.

On fb53d01 (and on round 172): r173a FAILED (the functions and fields did not exist; the batch read 40; a record's id was
taken as a draft); r173b FAILED (the key and `mine` before any post; no setting field; "40 alive"; an empty form on a
change).

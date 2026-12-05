# Round 203: a log line corrected in place, and two views from the grower's own log

Built on track A on 4 December 2026, on track-a at d13bcc2 with round 201 beside it, from the review hand-off's round 85
(the first of its rounds here: 85 is split in five, 203 to 211, because it touches the backup's format, sync and
/about/formats in some parts and not in others). This round takes findings 85.4 and 85.6, which change no format. Each was
read against the code first.

The split, a call for the owner to reverse: 203 the log line and the two views; 205 where a plant or its seed was
collected (85.3); 207 the grower's own fields (85.2); 209 the desktop table, its filters and bulk actions (85.1); 211 the
photo round and "Seed I can offer" (85.5, 85.7).

## What was done

1. **A log line corrected in place (85.4).** Each line of a plant's log the Record form records now has "Edit" beside
   its ×, named for screen readers by its line ("Correct this entry: Treated, 2026-12-01"). It opens the Record form
   headed "Correct: Treated", filled with the line's day, note and its kind's own values (the product and rate, a
   death's cause, a measurement's figures and a repot's pot in the reader's length units, a cold night's lowest in the
   reader's degrees with its roots and outcome, a cross's pollen parent, a graft's scion and stock). Save writes over the
   same event, field by field, so the line keeps its id, its place in the change log and in sync, and the toast "Line
   corrected." has an Undo that puts the fields back. The kind stays (the kinds are greyed: another kind is another line).
   A repot's medium is kept as recorded and the form says so, since it is the plant's as well as the line's. A death's
   day corrected moves the plant's deaccession day with it, in one commit, where the two were the same day. A line the
   app wrote (a space-wide watering, a rename) and the sowing lines are not offered Edit. A correction cancelled, or left
   by Back, keeps nothing for the next "Record…".
2. **Longest since repotted, and no flowering recorded in N years (85.6).** /plants's sort gains "Longest since
   repotted": the oldest repotting in the plant's own log first, the plants with none recorded last. Its chips gain "No
   flowering in N years" (offered once any plant has a flowering line), the growing plants with no flowering line dated
   in the last N years, N chosen beside it (1, 2, 3, 4, 5 or 10; 2 by default; the address carries `?years=`). Over the
   list a line says what it reads: "No flowering line in the last 2 years, from your own log only: a plant listed has none
   recorded, which is not the same as not flowering" and "Oldest repotting in your own log first; 3 with none recorded
   come last", then "Neither says when a species should flower or be repotted" (rules 2 and 3).

## Rule 5

No about page said a line could not be changed, and a correction is the field edit the change log has always carried
(/about/formats, the log's rules): nothing to change there. The format is unchanged.

## Pushed back, or left

- **Changing a line's kind.** A watering corrected into a feeding is a different line; the form keeps the kind, and
  removing and recording again stays the way.
- **A repot line's medium corrected from the line.** The medium is the plant's current one as well; it is set on the
  plant's Edit page, which writes its own line.

## Found by the first browser run (4 December, on 941092c)

- r203b 1 read the kinds' fieldset as disabled; Playwright reads a fieldset's own state, not its controls', so it now
  reads a kind's radio. The page was right: the radios are disabled while a line is corrected.

## Tests

- `tests/unit/r203a-log-and-views.test.ts`: a corrected line keeps its id and other fields, the log holds it once, the
  change log's new entries are all that record's (`d`, `note`, `measures`), a reload reads them; a death's day and the
  deaccession day in one commit; `lastLine` (latest of a kind today or before; a line typed ahead is not; none is null).
  On 8ad255b + d13bcc2: 1 and 2 passed at the store (a put on an event's id was always a field edit; the page offered no
  way to make one, which r203b proves), 3 FAILED (no lastLine). 3 of 3.
- `tests/e2e/r203b-log-and-views.spec.ts`: a treatment with a typo and the wrong day opened by Edit with its values, its
  kinds disabled, saved over the same line (one Treated line, the new words and day), Undo back, kept over a reload; a
  correction cancelled leaves "Record…" empty; /plants sorted by repotting with its line and order, and "No flowering in
  3 years" from the address listing only the plant with no flowering line. On 8ad255b + d13bcc2: 1 FAILED (only ×), 2
  FAILED (no such sort or filter).

## The format, sync and going back

See docs/REVIEW-ROUND-213.md, "The format, sync and going back": DB_V, FOLD_RULES and BACKUP_V did not move; a backup
written by 8ad255b restores into this build (r213c), and 8ad255b reads this build's backups and synced batches whole,
keeping the new fields unseen and carrying them on. The deploy prints no "not safe" line.

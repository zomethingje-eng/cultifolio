# Round 189: writing a report

Built on track A on 4 December 2026, on track-a at e231f7e (main 91563a7 with batch 6, round 181 and round 183), with
rounds 185 and 187 beside it, from the review hand-off's round 65 (batch 8), its second part: writing one (findings
65.3, 65.4, 65.5, 65.7, 65.15, 65.16, 65.20, 65.23, 65.24, 65.26, and 65.1's two moments). Round 187 was the report's
content; 191 is after posting and finding the growers' side; 193 the desk.

## What was done

1. **The form is kept as it is typed (65.3).** Every field of the report form (the chips left out or ticked in, the
   setting, the hemisphere, the medium, the water, the sun, the zone, the memory fields, the cause, the words, the
   caption, the photograph chosen) is written a second after typing stops, and as the page is left, to a setting record
   with the record on the device: `reportdraft-<record>-<kind>`, or `reportdraft-mem-<species>` from memory. It is in
   the backup and syncs as the record does. The form comes back whole after a dashed chip, a reload or Back, says "Your
   draft from <day> is back, as you left it" with "Start again", and is cleared when the report is posted. A report
   changed after posting opens on the draft where one is kept, newer than what was posted. The plant's or batch's page
   says "Grower's report: a draft is kept · Go on with it". A dashed chip says it keeps the report as left.
2. **A loss from memory (65.4).** Unticking "Still alive" makes the report a loss report (it built kind growing with the
   plant lost, which the check refused): the causes, "What happened" and the month lost. A grower from memory may also
   state the winter minimum, the dry months, the coldest night it came through and the months it flowered; each is said
   on the card as from memory ("winters down to 3 °C", "flowered in Mar"), and the tiles count memory apart (round
   187). One photograph from the device, made again here so nothing of the file's metadata goes with it, with the month
   it was taken, which the grower gives: the file's date is not when it was taken (rule 3). "Where it grew" starts with
   no choice (it was Greenhouse). The check takes flowering months alone from memory and refuses the years flowered,
   which are counted from a record.
3. **The loss offer where the grower is looking (65.5, 65.7).** On a plant's page it sits directly under the "No
   longer held since …: died" notice at the top. Just after a death is recorded, by Record… → Died or by No longer held…
   → Died, it is scrolled into view and its heading takes focus. The bare "Grower's report: none yet · Write one" row is
   hidden while the offer asks the same thing. The loss report opens with the death line's note in "What happened",
   said as "Opened with the note on the Died line of your record. It is yours to change; nothing is sent until you
   post." (Rule 7: the grower's own words from their own record, shown before anything is sent.) Path B's cause field
   and Died line were round 181's.
4. **A dead plant with a growing report (65.16).** The offer is answered by Not now or a loss report, no longer by a
   growing report: such a plant is asked "Your report says it was growing. Write up what happened?", the growing report
   kept as written and the loss report beside it (they are two reports since round 173's drafts by kind). "Change it" on
   a plant's page opens the kind its report is (`?kind=growing` on a dead plant's growing report; it opened the loss
   form). The species page lists the reader's plants that died or failed and are not yet written up: "Your 2024-0191
   died on 2026-11-03. Write up what happened?", in place of "You have no plant of it in your record" (rule 2).
5. **"Add it to my plants first" remembers the report (65.15).** The link carries `then=report`; the add form says "Then
   you can write its report. Where it is kept and since when are what a report needs most." and one plant added opens
   its report form.
6. **The preview (65.20).** "The posting terms" linked under "By posting you say…", opening a new tab so the preview
   stays. "This is your first, so the editor reads it before it appears" said from the server's answer (no report of
   this key live yet), else from the key alone when the server cannot be asked. The grower's name drawn as text, not a
   link to /growers/you, which is no page.
7. **When the app asks (65.24, 65.26, 65.1).** `src/lib/growers/moments.ts`: a plant's first flowering, and a year or
   five, only the latest (five years is not followed by one year); no anniversary for a record made in the last 30 days
   (a plant typed in or imported with an old date), and nothing for an imported record that new nor for 30 days after a
   restore (`cultifolio.lastRestore`, written by a restore from a backup). One "Not now" quiets every moment the page
   offered then, until a new one arrives (`moment-<id>`'s `quiet`); round 162's one moment declined is still read. A
   batch: one card at a time, its loss first, then seedlings potted up (65.1's moment), else its first germination; its
   losses asked about only when it is given up or has lost half or more of those up (3 of 50 seedlings no longer asks).
   65.1's other moment, "after a sowing is given up", is the loss offer, which a given-up batch already has.
8. **65.23, the form's part.** The hemisphere is kept with the grower's name (`hemisphere` on the grower's setting record)
   and is always a choice on the form, so a wrong tap can be undone and it is not asked again. Chips are 44 px on a touch
   screen. The "Loss report" pill is as wide as its words. The report's causes are offered on the death line (a list on
   the Cause field of both Died paths, other words still taken), so the loss report opens on the cause chosen. The
   plural and the two causes were round 187's. A change to a posted report now keeps what was stated (water, a mount,
   the sun) and the cultivar or field number ticked in; round 187 left them out of the form it reopened.

## Rule 5: the about pages' sentences this round made untrue

`/about/how` (r85a's visible words unchanged at 7,249: all three are in folded rules):

- `#report-moments`: "When the app asks for a report: once after a loss is recorded, once the first flowering is
  recorded, once a plant has been held a year and again at five, and once a batch's first germination is recorded. Each
  is one line on the record's page, after it is saved, with Not now as large as the offer. The answer is kept with the
  record." became "When the app asks for a report: once after a loss is recorded, once the first flowering is recorded,
  once a plant has been held a year or five (the latest only), and once a batch's seedlings are potted up, else its
  first germination. A plant's loss is asked under the notice at the top of its page; a batch's once it is given up or
  has lost half or more of those up. Each is one line on the record's page, after it is saved, one at a time, with Not
  now as large as the offer. Not now quiets every moment shown then until a new one arrives, and is kept with the
  record. No year is asked of a record made in the last 30 days, and nothing for 30 days after an import or a restore. A
  report being written is kept as it is typed, with the record on the device, so it is in your backup and syncs as the
  record does; posting it clears it." The rest of the item is unchanged.
- The first rule of From growers: one sentence added after "A loss report is one of a plant that died.": "From memory a
  grower may also state the winter minimum, the dry months, the coldest night it came through and the months it
  flowered, and add one photograph from the device, each said as from memory."
- The device's keys: one item added after `cultifolio.lastImport`: "`cultifolio.lastRestore`: when this device last
  restored a backup, so no plant or batch asks for a grower's report for 30 days after." (r61w, r62h and r84a read the
  list against the code.)

`/about/posting` and `/growers` say nothing this round made untrue.

## Pushed back, or left

- **A dashed chip as a sheet over the form (65.3).** Not built. The form kept as typed answers the finding's harm
  (everything typed lost) for every way of leaving, a reload included, which a sheet would not; a sheet for each of the
  eight things a chip records would copy the Record form, the space form and the plant's Edit into the report form. The
  chip still opens the place to record it, now saying the report is kept, and the record's page leads back.
- **Ask where it is kept and since when on the add form (65.15).** The add form already asks both (its space and
  Acquired); the line names them. "After an import, list the long-held plants whose species have no report" needs each
  species' reports asked of the server: round 191, with My reports.
- **"Write it up" in the toast beside Undo (65.5, 65.7).** The toast holds one action, Undo; the offer is brought into
  view and focused instead, which the finding gives as the first way.
- **The /desk title and noindex (65.23).** Done in round 169: "The editor's desk · Cultifolio", a robots meta tag and
  `X-Robots-Tag: noindex` from the hook's private paths. robots.txt does not list it on purpose: a crawler kept out by
  robots.txt never reads the noindex, and the page holds nothing without the editor's key.
- **The hemisphere on the first-time sheet.** On the form, where it was, kept with the name: a grower who signed before
  this round has no sheet to see it on (as the zone in round 187).
- **A loss report beside a growing one.** The growing report is kept as written, not replaced: it was true on its day.
  The plant's page then follows the loss report; the growing one is found again from My reports (round 191).

## For the owner

- Nothing new to decide. The 30 days of quiet after an import or a restore, and "half or more of those up" for a batch's
  losses, are the finding's and the round's own figures; either can change in `src/lib/growers/moments.ts`.

## Tests

- `tests/unit/r189a-writing-a-report.test.ts`: a loss from memory with every field passes the check and the card says
  each as from memory; the years flowered refused from memory; one year moment, the latest; no anniversary for a record
  made in the last 30 days, nothing for an import that new or after a restore; the restore mark's 30 days; a batch's one
  card and when its losses are asked; one Not now quiets the moments offered then, a new one asked; the loss offer
  answered by a loss report or Not now, not a growing report. On 91563a7 + e231f7e: FAILED, each.
- `tests/e2e/r189b-writing-a-report.spec.ts`: the form left by a dashed chip comes back whole, the plant's page saying
  so, and Start again empties it; a loss from memory with its fields on the card, the terms linked to a new tab, the
  first said, the name as text, the hemisphere changed back; a death from No longer held… brings the offer into view
  under the notice, focused, the bare row hidden, and the note in "What happened"; the species page offers the dead
  plant its loss report; Add first opens the report; one Not now on a plant held seven years that has flowered. On
  91563a7 + e231f7e: FAILED, each. 5 of 5 first time in Chromium.
- Found while proving round 191 and fixed: the preview waited for the hemisphere to be written before opening the name
  sheet, so r169c 1, which looks for the sheet as soon as Preview is pressed, missed it and failed; the write no longer
  holds the step (the fields merge, so the name written next keeps it). r169c 3 of 3 after.
- Moved: r162a 1 (the plant made 60 days ago, since one made yesterday asks for no anniversary; "Write one" names the
  kind), r74-growers (report.ts's `caudex`, round 187).
- Run alone: the unit tests that read the changed files; r141b, r142b, r143b, r149b, r161a, r162a, r169c, r172b, r173b,
  r187b and r189b in Chromium. r161a 1 failed once when run after r141b and r172b in one selection, which post reports
  on the same species; it passed alone, and in the whole suite it runs in its own file order as before. svelte-check 0
  errors. The gate waits for the coordinator's slot.

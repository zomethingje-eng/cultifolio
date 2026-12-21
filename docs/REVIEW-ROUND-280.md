# Round 280: late content moves no control

15 December 2026. The owner's decision D15 ("go with your recs", about 14:30 UTC), on the layout-shift audit
(reports\2026-12-15-layout-shift-audit.md, outside the repo).

## Why

Most of December's gate failures were one fault: something arrives after the first paint (a font, a browser answer,
the collection opening, a fetched sheet) and moves what is under it. Each was found one per 2.5-hour gate, often as a
test passing only on its retry, because the tests measured against real timing. The audit read the code and listed
what still moves; this round fixes those that can move a control a reader presses, and makes the tests hold each late
source back on purpose.

## What changed

1. **/settings, the passcode's way back.** "First turn on sync or make a backup" vanished under the passcode fields
   once the last backup was read, and a press before the read was refused. The line is now a slot that holds the room
   of its longest words and says one of three things: reading, what to do, or which way back there is. "Set the
   passcode" and "Encrypt it" wait until it is known (`wayKnown`: the backup read and sync's key read), and a press
   meanwhile is said ("Still reading whether this device has a way back").
2. **/backup, the since line.** Read after the collection opens, it arrived above the storage facts and "Choose a
   file". It now holds its room from the first paint: reading, the line, or "No plants on this device yet".
3. **/sync.** Its first frame was "Not syncing" with "Set up sync" and "I have a key", which then swapped. The page is
   drawn once sync's key is read (`example.settled`); until then it says it is reading, and the footer waits with it.
4. **The header's Sync link.** It arrived once the records were counted and moved the search box and More by its
   width. app.html's line now sets `html[data-sync-link]` from the device's hint (`cultifolio.syncLink`, written by
   the layout), and the link holds its room, unseen and out of reach, until the collection opens. Its CSP hash is
   redrawn.
5. **My plants, the keeping lines.** Under load the list was drawn at the 400 ms ceiling and the backup or storage line
   arrived above it, moving the rows and their Water buttons. The lines are drawn above the list only when they were
   known as it was drawn; otherwise under it. The storage estimate now counts towards "settled".
6. **/labels.** The care lines' notices arrived above the plant list; they are drawn over the preview now. Print holds
   the width of "Reading the reference…" (a pseudo-element, not in the page's text).
7. **Today.** "Reading the species sheets first…" stood before the Water button, and the Done button's reason above
   it; both are after their buttons now.
8. **A plant's page.** What the species sheet says of the plant's name and key (#key-differs, #name-change,
   #key-no-page) arrived above the card; it is drawn under the card and the verb bar now.
9. **The front page's "Your species" line.** It arrived over the search box. app.html sets `html[data-mine]` from the
   existing hint (`cultifolio.hasMine`), and the line is drawn from the first paint, its counts filled once the
   collection opens.
10. **A species page's top.** "Add another" was narrower than "Add one to my plants" and moved the other verbs; it holds
    the longer words' width (pseudo-element). The crumb line holds the you-grow chip's 30 px. The plants compared with
    it come after the verbs. On a phone the chip wraps under the trail, a line of its own: each species page, once the
    collection is open, notes on the device whether it is grown here (`cultifolio.grows`, the slugs, at most 500), and
    app.html sets `html[data-grows-this]` before the first paint, where an unseen stand-in of the chip, built as the
    chip is, holds its line (r280a 2 at 390 px FAILED in Firefox and WebKit with a one-run stand-in, 157 px against
    the chip's 171; then 18 of 18 in three engines). A species not yet opened since it was added still moves once.

Left for the second pass (lower on the page, or not a pressed control): Settings' own fields and location sentence,
the Today panel's keeping and frost lines, the frost bar, the install bar, My plants' image column, the growing
panels, "Show in my months", /today's forecast, the plant page's name line and menu button, the Follow button's words.

## Tests

- r280a (new): the database 1.5 s late and the storage answers 1.8 s late on every run. At 1280 and 390 px: the Sync
  link, More, the search boxes and "Your species" on the front page; a grown species' verbs, heading and Add; the
  passcode fields and button, a press before the read disabled, and the way-back line's three states.
- r280b (new, unit): app.html's line sets data-sync-link, data-mine and data-grows-this (a whole slug, on /species/ only)
  from their hints, and the CSP holds its hash.
- r220: the storage answers held with the database; the second measure waits for every "Reading…"; /sync's case.
- r87pd 7: the estimate held as well as persisted; the since line and the storage line waited for.
- r99c, r87s3, r87t3: wait for the way back to be read before the first press.

## Folded in: "How cold it gets" leads with the lowest night

The owner's note of 15 December, on Welwitschia mirabilis on a phone: the section named for the cold showed the USDA
zone, the RHS band, the frost and the hottest day in 100, and no lowest temperature as a figure (it was only in the RHS
tile's small line and the sentence below). The first tile is now "Lowest night": the lowest of the series' yearly lows,
its year and how many years were read (`yearLowsOf`, the same figures the sentence and the chart use). The RHS tile's
small line says "from the lowest night" when its night is that one. The hottest day in 100 leaves the cold section; it is
in the Heat panel of the six answers, where it already was. /about/how says the four figures as they are. r280a 4.

## Deploy (15 December 2026)

The PC gate on cc49e29f: 4,034 passed first time in every engine (2.2 h), "the deploy may go ahead". main fast-forwarded
to cc49e29f and pushed through the hook (the unit tests passed in 195 s). The first `node scripts/deploy.mjs` refused:
main's own checks run was still going (gh-wait had read the branch's earlier runs; round 281 fixes it). After main's
checks passed at 22:42 UTC, deployed as version bdf210f0 at 22:43 UTC; live check 27 of 27.

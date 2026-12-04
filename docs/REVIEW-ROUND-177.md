# Round 177: a collection is not lost quietly

Built on track A on 3 December 2026, from the review hand-off's round 70 (batch 6; findings 70.1 to 70.14). Each
finding was read against the code first. Where a finding and REVIEW.md differ, REVIEW.md was followed.

## What was done

1. **The backup's age where the grower works (70.1, 70.4).** "Last backup 12 November: 37 changes and 4 photographs
   since." on My plants (the storage line, and its own line where the browser has promised to keep the plants), on Today's
   keeping line and on /backup; "No backup yet: 37 changes on this device only." before the first. Counted on the device
   from the change log: every stamp whose wall clock is past the backup, whichever device wrote it, and the photographs
   made since (`src/lib/ui/backup-since.ts`, `collection.photosSince`). Read when a page opens and after each write here.
2. **Asked again (70.1, 70.4).** The reminder comes back after 30 days with changes and no sync. "Not now" now keeps its
   moment (`cultifolio.backupNudgeDone`, "1" before, read as long ago) and lapses after 30 days with changes; it held for
   good. On an iPhone or iPad in the browser without sync, the "Keep your plants" sheet comes back once the backup is more
   than seven days old with changes since; one backup silenced it for good. A collection unchanged since its backup is not
   asked again.
   - Found while building it and fixed: a "Not now" kept as a moment was not read as put away in a new tab (the old check
     read only "1"), so the line would have come back on the next tab at once.
3. **"Saved" only when it is known (70.9).** Download says "Download started: <file>, <size>. Put it somewhere that is
   not this device." and asks once "Did the file save?": Yes stamps the backup; "No, try again" downloads again and stamps
   nothing. On a phone whose browser can share a file, "Save or send backup…" sits beside Download and stamps the
   backup when the share sheet reports it done (70.12): "Sent. The backup is counted from now."
4. **/backup says the right thing in each place (70.2).** Three forms: an iPhone in the browser ("Safari may delete a
   site's storage after seven days unused, and the Home Screen app keeps a collection of its own, apart from Safari's");
   inside an installed app ("the browser has not promised to keep this app's storage"); elsewhere (install named as one
   thing a browser weighs, with the Install button where the browser offers one). "So they are safe" is said nowhere.
5. **A label this device does not hold never says whose it is (70.3, 70.13, 70.14).** "This device's collection does not
   hold this plant: <name>", then the way on: on an iPhone or iPad that Safari and the Home Screen app keep separate
   collections; elsewhere "If this plant is yours and on another device or browser, join its sync or restore a backup
   here", and My plants. The same line on a plant, space or batch address this device does not hold.
6. **The browser is asked to keep the storage again (70.8)** when the app is installed (`appinstalled`) and on the first
   load each day in an installed app while it has not promised (`cultifolio.persistAskedDay`), outside the month's rule.
7. **"Install" is a button (70.7)** where the browser offers one (`beforeinstallprompt`): on My plants' storage line, on
   /backup and in Settings; where it does not, /backup says how from the browser's menu. More is the layout's (below).
8. **Settings prints two facts (70.11):** "This site is using about 3.2 MB of about 1.2 GB this browser allows (the
   browser's estimate, read at 21:04)" and "This browser has promised to keep your plants: yes/no", each "not reported by
   this browser" where it reports nothing. The same on /backup, before Restore.
9. **A restore checks the file's size first (70.10):** over 300 MB on a phone it says "A phone may not finish reading a
   file this large: restore it on a computer if you can", with "Read it here anyway". 300 MB is a working figure, named as
   such in the code, not a measured limit; the page states the size, not a promise.
10. **A version error says what is true:** "This device's storage was opened by a newer version of Cultifolio than this
    page. Your collection is safe and unchanged. Reload the page in a minute, once the newer version has reached it."
11. **My plants' empty page** says, on an iPhone, that Safari and the Home Screen app keep separate collections.

## Rule 5: the about pages' sentences this round made untrue

Changed in the same commit (the coordinator's ruling of 3 December 2026), in `/about/how`:

- `cultifolio.backupNudgeDone`: "…was put away with Not now, so it is not shown again on this device." became "…was put
  away with Not now, and when; it comes back after 30 days with changes since and no sync."
- `cultifolio.keepSheetShownAt`: "…so it shows again only a week later." gained "; once there is a backup, only when it
  is more than seven days old with changes since."
- `cultifolio.persistAskedAt`: "…and a page asks once at most." gained "The installed app asks again when it is
  installed, and on its first load each day while the browser has not promised."; the key list gained
  `cultifolio.persistAskedDay`: "the day the installed app last asked the browser to keep this site's storage."
- The iPhone item (keeping the collection), added: "Settings and the backup page show the storage used, the browser's
  allowance, and whether it has promised to keep it."

Left to track B (the layout): the More menu's Install button (`<InstallButton label="Install the app" />`, drawn only
where the browser offers an install).

## The owner's

- **"Scan the code" in every browser with a camera (70.5)** needs a script decoder where the browser has no
  `BarcodeDetector`: a library, so a change to `package.json`, which is the owner's. Not built; put to the coordinator.
- **A dated backup written by itself to a folder the grower chooses (70.6):** REVIEW.md puts it to the owner as a later
  round. Not built.
- **The cookie that would tell "cleared" from "never had one":** not decided by the owner (REVIEW.md). Not built.

## Pushed back, or left

- **The share sheet's stamp.** `navigator.share` resolving means the sheet was closed by a choice, not that a file was
  written. REVIEW.md says to stamp it then; it is done so, and the page says "Sent", not "Saved"; a cancelled share stamps nothing.
- **The question "Did the file save?" stamps on Yes, not on the download.** Tests that relied on the download stamping it
  (r87s3-fixes, r87t3, r99c, smoke-1, smoke-3) press Yes, as a grower now does.
- **`since.ts` lives in `src/lib/ui/`,** not `src/lib/backup/`: the bundle gate keeps `src/lib/backup/` out of the root
  layout, and the grow layer needs the count on every page; the module is small and loads the vault on demand.

## Tests

- `tests/unit/r177a-backup-since.test.ts`: the line in each form, a mark this device cannot read, the stamps counted
  past the backup; asked again after 30 days with changes and not with sync, nothing changed or sooner; "Not now" holds 30
  days and lapses with changes, with and without a backup; the iPhone sheet after seven days; "Not now" kept as its moment
  and read as put away in a new tab; the version words.
- `tests/e2e/r177b-backup-age.spec.ts`: after a backup and three changes My plants says "3 changes since"; "No, try
  again" leaves no backup stamped; /backup in an iPhone's browser never says "so they are safe"; a label this device does
  not hold never says "someone"; Settings prints both facts.
- Moved: r107a (the moment kept), r60-grow 15, r61l and r87s3-fixes (the label's words).
- Re-recorded: fold-rules' hash under FOLD_RULES 8 (`load()` names a storage opened by a newer version before the
  storage error words; no fold comes out otherwise). The tests that press Yes after a download wait for the question to
  go, the stamp written, before leaving /backup.

On ac7a199: r177a and r177b FAILED (no count, no lapse, the download stamped at once, "from someone's collection", no
storage facts).

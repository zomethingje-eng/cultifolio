# Round 337: the search sheet keeps the reader's place on a phone

19 December 2026. Round 335's brief (docs/REVIEW-ROUND-335.md, "Round 337's brief"): on a phone in WebKit, opening the
top bar's search sheet on /browse moved the page under it, and once in the gate a tap on the magnifier opened no sheet.
The branch was written on round-train-1220b at 0943622c (the list cards, rounds 331, 332, 319 and 339, and the r316b
clock fix), whose `src/routes/+layout.svelte` is the one this round mends, and rebased without a conflict onto main
59f51fc7 when that train went live (one line of docs/GATE-FAILURES.md between them, so the spec runs below stand).

## What a reader sees

On a phone, a reader 300 px down /browse taps the magnifier: the sheet opens over the page where it was, and the page
stays there while the sheet is open, until the reader scrolls it. Before this round, in WebKit the page jumped 48 px
up as the sheet opened (about 1 run in 7 at six WebKit workers).

Not mended here: now and then the first tap opens no sheet (below, "The dropped tap"). It happens on main's code and on
this round's alike, so it is open as its own round, 341.

## What was found

r337a (below) logs, on a failure, what happened when: the press, the click, the focus, the sheet's class and each
scroll. Its runs on the PC, phone-webkit at six WebKit workers:

- **The 48 px came on the magnifier's press, before its click.** Three failures of a draft whose hold started at the
  sheet's opening: `pointerdown at 300; scroll at 252; click at 252; focusin at 252` (pointerdown to scroll 28 to 37 ms). WebKit
  moved the page as the press landed on the link, before any of the page's code ran. The brief's probe had also seen a
  scroll 25 to 225 ms after the focus; a hold that starts at the click keeps the moved place, so the press is what
  matters.
- **The dropped tap: open.** Failures on main's layout and on every draft: `pointerdown at 300; click at 300;
  scroll at 300`, the address still /browse, no focus, no sheet. The scroll at 300 is the hold putting the page back,
  so the sheet did open; it closed before the field took the cursor. Which of its three closers fired (a navigation,
  Cancel or Escape, focus leaving the sheet) is not shown. On the final code r337a met none in 420 runs and r273b 2 one
  in 60 (its trace holds only incremental snapshots, so it says no more). The coordinator's decision of 19 December:
  it is main's fault, not made worse here, so round 337 goes as it stands and the dropped tap is round 341, with a
  GATE-FAILURES row; a retry-pass of r273b 2 or r337a on a dropped first tap is that row's sighting.

## What changed

`src/routes/+layout.svelte`:
- The magnifier's mousedown is prevented where it opens the sheet (`!ownSearch && barBox()`), as the sheet's Search
  and Cancel already are: the press takes no focus and WebKit no longer moves the page on it.
- `holdPlace`: from the moment the sheet opens until it closes, a scroll the reader did not make puts the page back
  where it was; after the focus the place is put back at once if it moved. The reader's own touch, wheel, pointer press
  or Page Up/Down, Home or End ends the hold at once, so their scroll is never undone. Closing the sheet (Cancel,
  Escape, a navigation) ends it; a second opening replaces the first's.
- /changes: round 337's entry.

r273b 2 is not changed: it reads the place once, and now passes because the place holds.

## Tests

- **r337a (new), `tests/e2e/r337a-sheet-place.spec.ts`, @phone-only:** /browse at 300 px; the magnifier tapped where it
  is drawn; the page's place read on every frame for a second of the page's own clock after the tap, every frame at
  300; a scroll the page made while the sheet is open is put back to 300; after a touch, a scroll to 500 stays at 500,
  with the sheet still open. No fixed sleep (r85q): it waits on the page's clock and its frames.

The runs, on the PC, phone-webkit at six WebKit workers (`PW_WEBKIT_WORKERS=6`), 19 December 2026:

| Tree | r337a | What failed | r273b 2 |
|---|---|---|---|
| 0943622c's layout (no mend), the final r337a | 0 of 60 | 3 with frames at 252 (a scroll at 252 40 to 120 ms after the focus); 57 on the put-back | |
| 582395ba's layout (no mend), r337a's first form (frames only) | 49 of 60 | 9 at 252, 2 dropped taps | |
| a 600 ms hold from the focus (a draft) | 57 of 60 | 3 dropped taps | 58 of 60: 1 at 252, 1 dropped tap |
| a hold from the focus until the sheet closes (a draft) | 57 of 60 | 2 at 252 from the first frames, 1 dropped tap | 60 of 60 |
| a hold from the sheet's opening, the press not held (a draft) | 112 of 120 | 3 at 252 (the scroll before the click), 5 dropped taps | |
| this round: the press held, the place held while the sheet is open | 120 of 120; 60 of 60 on the final test | none | in the checks below |

The drafts' r337a differed from the final one only in what a failure logs and, before the hold lasted while the sheet
was open, in its second part. A probe of the first tap alone (60 runs on the fourth draft, not kept) opened the sheet
every time.

## Checks

- r337a, with the mend: 60 of 60 in phone-webkit at six WebKit workers.
- D102, at `PW_WORKERS=2`, `PW_WEBKIT_WORKERS=1`, `PW_FIREFOX_WORKERS=1`, in five engines: r337a and BUDGET_SPECS
  (r62a-interface, r63v-first-screen, r67h-budget, r67h-offline, r80u-offline, r81u-offline): 53 of 53.
- Every spec that uses the magnifier or the sheet, in chromium, phone and phone-webkit: r102a, r104b, r184b, r247b,
  r273b, r280a, r318a, r331a, r61w, r62bw, r62w, r63h, r67v, r76p, r87b, r87c, r87l, r87pd, r87u, smoke-3: 376 passed,
  21 skipped (the files' own engine rules), none failed.
- A first set of these two runs went without the mend: the script saved it as a patch through PowerShell's Out-File,
  which wrote CRLF, and `git apply` refused it without a word in the log. Its figures are not counted; the mend was
  put back from the patch with LF endings, checked whole, and committed before the runs above.
- The offline install: unchanged (the mend is a few lines of the layout's script, no file added).
- r273b 2 on the final code (b45ccabb), phone-webkit at six WebKit workers: 59 of 60, the one a dropped first tap
  (above). r337a on the final code: 240 of 240 more at six WebKit workers (420 of 420 in all, none dropped).
- Units on b45ccabb, from PowerShell with Windows' tar first on PATH, under the lease: svelte-check 0 errors, 6
  warnings; the suite 918 files passed, 1 skipped, 10,081 tests passed, 12 skipped; the house rules
  (r85*, r74*, r69p, r109a, r63h, r67h, r267a, r306a) 49 files, 668 tests passed, 1 skipped.

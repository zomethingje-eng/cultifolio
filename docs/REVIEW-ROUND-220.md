# Round 220: the pages of controls hold still when the collection opens (7 December 2026)

The coordinator's round after merge8's gate a. Merge8's whole gate passed 3,085 tests and failed the strict run on one:
r99c 2 in WebKit passed only on its retry. It is the same test that did so in merge7's gate b, logged then as LOAD with
"first seen". Seen twice, it gets its cause found and a guard (the owner's rule of 6 December 2026, docs/GATE-FAILURES.md).

## The cause

- The failing try's trace showed the click on "Set the passcode" (#lock-set) completed. Ten seconds later the form was
  unchanged: both passcodes still filled, no message, the button never busy. `setLock` had not run.
- At the click the page had no `data-collection="open"` (the collection was still opening on /settings), and it had one
  in the snapshot taken just after. In between, "Your own fields" (round 207) appeared above the lock form.
- A probe logged every pointer, mouse, click and submit event in the capture phase and ran the same steps 40 times in
  WebKit at three workers. It failed 2 of 40. In each failure the mousedown landed on #lock-set with the collection not
  yet open, and the mouseup came with it open; in one of them the mouseup and click landed on the FORM. A click on the
  form is not a click on the submit button, so the form never submits.
- Settings drew the own-fields block only once the collection had opened (`{#if collection.ready}`). With an empty
  collection that moved everything under it 109 px.
- A second probe held the browser's database 1.5 s past its opening and measured every control in main before and after
  it opened (Chromium, an empty collection):
  - /settings: 13 controls moved (#lock-set from 3,970 to 4,079 px);
  - /backup: 2 moved, #bk-export 396 to 422 px, because PageHead's count line ("0 plants · 0 photos") arrived only with
    the collection;
  - /sync, /labels, /today, /plants, /wanted: none moved. One /sync run first showed a 23 px move, which did not come
    back; it was the body face arriving, not the collection.

A grower's press can be lost the same way: a tap that begins as the page moves ends on whatever is under the finger.

## The fix

- Settings: "Your own fields" is drawn from the first paint. Its list is empty, and its New field input and Add field
  button are disabled until the collection opens. Once it opens, the list fills and the row stays, or gives way to "All 5
  are named". A collection with fields still grows by its list once it opens, as any page grows by its own content.
- /backup: the count line is there from the first paint, as "… plants · … photos" (not yet read; it is never said as a
  number before the collection is read). If the collection fails to open there is no line.
- r99c's `lockAndEncrypt` waits for `html[data-collection=open]` on /settings before its first press, as its `open`
  helper already does on /plants.

## The guard

r220 (tests/e2e/r220-still.spec.ts, every engine): with the browser's database held 1.5 s past its opening, no control
on /settings, /backup, /sync or /labels moves on the page when the collection opens. The faces are loaded before the
first measure. It also checks the first measure was taken with the collection not yet open. On 1956816 the probe it is
built from measured /settings 13 moved and /backup 2 moved: FAILED.

## Runs

- r99c (both tests) 20 times each in WebKit at three workers, no retry: 40 of 40.
- r220, r207b (own fields), r100c and r177b (backup), and r99c in chromium, phone, webkit, phone-webkit and firefox,
  three times each, no retry: 132 of 132.
- svelte-check: 0 errors.
- The whole gate follows, on merge8 with this round.

# Round 195: Scan the code where the browser has no reader of its own

Built on track A on 4 December 2026, on track-a at 8ad255b (main as deployed, ee9fb7fd) with rounds 185 to 193, at the
coordinator's request, by the owner's word.

## package.json and the lock

They changed by the owner's word, typed in the coordinator's session: "Yes, add jsQR". The coordinator ran
`npm install jsqr` in the project and committed package.json and package-lock.json in main with the merge of 4 December
(jsqr 1.4.0). This track ran `npm ci` after the rebase and touched neither file.

## What was done

1. **Scan the code wherever the camera can be asked for.** The sync page offered it only where `BarcodeDetector` exists
   (Chrome on Android, Safari on a Mac): Firefox, Safari on an iPhone and Chrome on a desktop had to type the 30 letters.
   It is now offered where `navigator.mediaDevices.getUserMedia` exists (`cameraAvailable`, src/lib/sync/scan.ts).
2. **The browser's own reader first.** Where `BarcodeDetector.getSupportedFormats()` lists `qr_code`, it reads the frames
   as before. A detector that reads other codes only, or none, gives way to jsQR.
3. **jsQR by a dynamic import only.** `import('jsqr')` runs once a scan starts without the browser's reader; the build
   puts it in a chunk of its own (130 KB, 46 KB compressed), and no page fetches it before then: r195b reads every script a
   page fetched, on My plants and on Sync before and after the scan, for a word of jsQR's own code. Each frame is drawn
   into a canvas of at most 640 px on its longest side and read with both inversions; what it reads goes through
   `parseVaultKey` as a typed key does, so a code that is not a key is never taken for one (rule 3).
4. **A camera that fails ends the scan** (its tracks stopped), with the browser's words, as before.

## Rule 4: the credit

jsQR (github.com/cozmo/jsQR) is under the Apache License 2.0. `/about/data`'s "The source code" gains one sentence:
"Sync's Scan the code reads the code with jsQR (Apache-2.0) where the browser has no reader of its own." NOTICE gains a
paragraph naming it, its licence and where the licence's text is. The licence asks that its text travel with copies of
the work; the package's LICENSE is kept in node_modules and the deployed chunk is the package's own minified build.

## Rule 5

No about page said the scan needed BarcodeDetector; nothing else on them was made untrue.

## Found while proving it and fixed (rounds 185 to 193)

The whole unit suite, run after the rebase, failed four tests on rounds 185 to 193, each fixed here:

- r102b: round 193's reader line was 28 words; the changelog's style is 24 at most. Shortened.
- r111a: two `<img src>` not through a copy's address: the problem form's photograph took `imgUrl` from the species page
  (now applied where it is drawn, in PageProblem), and the report form's device photograph is an object URL (named
  `objectUrl` as the rule reads it).
- r84u: the report form's "Your draft from <day> is back" cut the kept instant's first ten characters, Greenwich's day;
  it is now the device's day (`localDateOf`).
- r85q: r185a 4 read the problem form's, the endpoint's and the desk's source for lines of code (seven assertions), which
  r85q forbids in a new test; taken out, since r185b proves each where it runs. r195a's first draft did the same twice;
  rewritten.

The whole browser suite in Chromium, desktop, phone and files (1,315 tests, no retries), found two more, both fixed:

- r154a 1: round 187's waterings by month printed its month letters at 10 px on a species page, whose least is 12 px.
  They are 12 px, the bars' box 44 px high.
- r193b 2: Block… with "Block and take them down" blocked the grower first, which closed the form and read the desk
  again, and took the reports down after: for that moment the desk said "blocked" over live reports, and the test read
  them. The reports now go first, then the block, and the form stays until both are done.

## Pushed back, or left

- **WebKit.** Playwright's WebKit has no `canvas.captureStream`, so there is no stand-in camera there; r195b runs in
  Chromium and Firefox and is skipped in WebKit with that reason. The reader is the same code in every engine, and r195a
  proves jsQR reads the page's own code.

## Tests

- `tests/unit/r195a-scan.test.ts`: jsQR, through scan.ts, reads the code the sync page draws (a fresh key's pairing link)
  and the key parsed from it is the key; a frame with no code reads nothing; the browser's detector is used when it lists
  `qr_code`, not when it reads other codes only or is missing; no file of the app imports jsqr statically; /about/data
  and NOTICE name jsQR and Apache-2.0. On 8ad255b: 1, 2 and 4 FAILED (no scan.ts, no jsQR, no credit); 3 passed (nothing
  imported jsQR). 6 of 6.
- `tests/e2e/r195b-scan.spec.ts`: a canvas showing the code stands in for the camera. 1: with a detector that reads QR
  codes, it is used (`data-way="detector"`), the key read is joined ("No vault answers" for a key no vault holds), and
  no script holding jsQR is fetched on My plants or Sync. 2: with no BarcodeDetector, Scan the code is offered, nothing
  holding jsQR is fetched before it is pressed, one script is after, and the key jsQR read from the frame is joined. On
  8ad255b: 1 FAILED (no #scan-way), 2 FAILED (no Scan the code without BarcodeDetector). Chromium and Firefox, 4 of 4
  first time; WebKit skipped, as above.

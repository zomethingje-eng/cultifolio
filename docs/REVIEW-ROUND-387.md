# Round 387: a page keeps the letters it was first drawn in (24 December 2026)

Design's reply 16. Until now a page was drawn in the device's own letters and changed to the site's when they arrived (`font-display: swap`), and a line could wrap anew under the reader.

- **The rule.** `font-display: optional` on each of the ten faces: a face that is not there at the first drawing is not drawn on that page.
- **What `optional` alone would have done.** The site changes pages without a new document, and a browser holds its answer for the life of the document. Measured in Chromium, WebKit and
  Firefox: a first visitor would have kept the stand-in letters on every page until a reload. So once a page's fonts are in, each face it asked for is taken again from the browser's
  cache and kept aside, and added as the next page is drawn (`src/lib/ui/faces.ts`): the change falls with the new page. No page change waits for a face.
- **Asked for sooner.** The page named one face, after every script in the response's `Link` header: on `/` and a species page it landed 300 to 1,300 ms after the first drawing even on a fast line, and
  none was used. Now the faces of the first screen (sans, serif, and the names' italic on `/` and species pages) stand first in that header and in the page.
- **Firefox.** app.html's script opens the stand-ins as each sheet loads. When a further sheet arrives Firefox may drop every face it had opened and list them anew, unopened (watched: ten of 49 face objects left, 0 loaded),
  and nothing asked again: the stand-ins came only when the web faces landed or gave up, and the front page grew 2 to 20 px shorter then. The script now looks again every tenth of a second for the first ten seconds
  (watched: dropped at 555 ms, open again at 569). Reopened, it left a block or two in
  the lines it had measured before (1 to 3 px here, a line on GitHub's Linux), so one empty face is then added, which has it lay the whole page out anew.

**Which faces the first drawing used** (Chromium, an empty cache, the local server over HTTP/1.1, ten loads a cell on the first two lines and ten on the third; sans, serif, italic):

| Line | `/` | species page | `/about/how` (sans, serif) |
|---|---|---|---|
| 40 ms, 20 Mb/s | all three, 10 of 10 | all three, 9 of 10; serifs 10 of 10 | both, 10 of 10 |
| 80 ms, 9 Mb/s | all three, 10 of 10 | serifs 10 of 10, sans 1 of 10 | both, 10 of 10 |
| 150 ms, 1.6 Mb/s | both serifs 7 of 10, sans none | serifs 10 of 10, sans 5 of 10 | both, 10 of 10 |

On a species page at 80 ms the sans lands about 25 ms after the sheet, and the drawing has begun. The live site answers over HTTP/2 and 3, so it is measured again there after the deploy.

**Tests:** r387a (new): with the fonts held, `/` and a species page at 390 and 1,280 px stand still when they are let through (every block where it stood; r387a 2 reads Chromium's own layout shift below the bar over the whole first load as 0), and the next page, reached by a
link, is in the site's faces. On the code before it fails. r204c: the header's order. r265c: the Firefox script asks again for faces dropped. r87l and r80u expect the new requests; r80u opens eight kinds of page and finds no face asked for in vain.
r265e and r63u measure in the site's faces taken by the test
(`tests/e2e/helpers/faces.ts`). r331a 4b asks that held fonts move nothing in the bar, and proves its watcher with the old `swap` put back.

**Found, not of this round:** a species page's bar is drawn by the server without its trail and back link, which appear as the page starts, and the search field makes room for them: a layout shift of 0.002 at 1,280 px, with
the fonts held or not. Live before this round, on genus pages too. Round 331 gave the server only the trails an address fixes. For the next round.

**Design's reply 17:** the stand-ins need no change; a species page with the serif in the site's face and the sans in the device's own is acceptable for one page; Firefox's 1 to 3 px accepted; the round may go live. Not
seen by anyone: an Android phone's own serif.

**The first gate** (eab9eee3, 24 December) failed on two tests, both this round's doing:
- r104b 4, WebKit: the first form of the page-change step held the old page up to 150 ms while it took the faces. After a plant was added the form stood on, its next free number showing, and the test read that number. Nothing waits now.
- r387a, Firefox on Linux at 1,280 px: the page moved by a line when the fonts landed. The empty face above is the cure; this PC's Firefox showed 1 to 3 px of the same.

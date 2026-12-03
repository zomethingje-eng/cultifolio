# Round 172: a report can be posted from end to end

Built in the clone on 3 December 2026, from the review hand-off's round 63 (batch 2; findings 63.1 to 63.6). Each finding
was read against the code first. Round 171's commit is the base.

## The fault, read in the code

Since round seventy-seven the live corpus is read through its lookup files, and `indexOf` refuses (503, "something asked
for its whole index") any request that asks for the whole index. Five places in the growers' code still asked for it
with `getIndex(...)`:

- `/growers/write` caught the refusal as an empty list and answered 404 "No species page has this address" for every
  species: "Write from memory" on every species page led to Not found (seen live by three reviewers).
- `handlePost` caught it as null and answered 503 "The reference could not be read just now; nothing was posted." to every
  post, from a record or from memory. Not proved by posting live (the review was forbidden to); it follows from the code,
  and the new tests show it on a corpus read as the live one is.
- `applyViews` (the species pages a change redraws), the report's page and the guide's page caught it as nothing found:
  the page cache was not cleared, a report's page lost its link to the species, a guide its species.

Every test passed because the browser tests and the growers' unit tests read the fixture through its index (the unit
tests mocked `getIndex` itself).

A second fault stopped any report with a photograph at Preview: the form fetched the photograph's `blob:` object URL, and
the site's content policy (`connect-src 'self'`) forbids that fetch. No test chose a photograph in the form.

## What was done, in the hand-off's order

1. **No growers' code asks for the whole index** (63.1, 63.2). `src/lib/server/growers-species.ts` finds a species through
   the lookups the species page and the search read (`lookupOf`: one small file a key, a slug or a name, whether the
   corpus is read through its files or an index): `speciesMatch` (a post), `pageOfSlug` (the write page), `pageOfKey` and
   `pagesOfKeys` (the report's page, the pages a change redraws), `pageOfName` (a guide). The match keeps round 139's
   rule: the key; else the exact accepted name; else an older name one page alone holds, the page's own older names and
   the names Kew files under it counted together, so a name two pages hold by either is on no page. One difference, by
   design: an older name is now read as the species route reads it, which includes `hom` (a record's names by another
   author, round eighty-two); the index matcher did not read `hom`. A grower types a name without its author, and the
   species page already answers that name with that page.
2. **A failed read is never "Not found"** (63.2). A lookup that cannot be read throws the site's 503 ("The reference could
   not be read just now"): the write, report and guide pages let it through; a post says "The reference could not be read
   just now; nothing was posted." and stores nothing; the redraw logs it and leaves the page's copy to its hour.
3. **The photograph step is handed the stored photograph** (63.3): `collection.photoBlob(id)` gives the stored pixels; no
   fetch, and `connect-src` is not widened. The message that stops the form (`#r-msg`) is drawn in the site's error colour
   and weight (it was the body's ink), and a photograph that cannot be drawn says so rather than going on without it.
4. **A photograph made in Safari is not refused** (63.4). `stripJpegMeta` (`src/lib/photo/strip.ts`, pure) rewrites the
   JPEG the device drew without its APP1 to APP15 and comment segments, the mirror of the server's check, before it is
   sent. Harmless where there is nothing to remove (the same bytes come back). Not reproduced without an iPhone; the
   owner's first post with a photograph from his iPhone confirms it.
5. **The report pages are served from the device** (63.6). The service worker's shell rule covers `/plants/<id>/report`
   and `/propagation/<id>/report` (and `/places/<id>/report`, which has no page and falls to the section's shell). A full
   load sends no record id; offline the page opens.
6. **The author's waiting report shows on a fresh load** (63.5). From growers asks for the reader's own reports once the
   collection is open (it asked once at mount, when on a full load the collection was not open and the key read as none).

## Rule 5: the sentences changed (/about/how)

- "A photograph is drawn again on the device, 1600 px on its long edge at most, so nothing of where it was taken goes with
  it, **and any metadata block the browser's own encoder writes is taken out before it is sent.**" (true with item 4).
- "One path does reach the server: the address of a plant's page (`/plants/2026-0001`), **or of its report page
  (`/plants/2026-0001/report`).** It is fetched when that page is loaded in full before the service worker is in place
  ..." (true with item 5: the report page now follows the same rule).

## Rule 2

A lookup not read is a 503 in the site's words on every growers' page and the post, never a 404 or "no such species".

## The harness: a server whose corpus is read through its files

The point of the round is a browser test on the live site's shape, so the browser suite now starts a second server:
`scripts/dev/files-corpus.ts` builds the fixture index's products (the lookup and search files under a manifest naming
them) with the build's own `buildProducts`, writes them and the fixture dossiers into a local R2 bucket of its own
(`.wrangler/state-files`, through wrangler's local platform), and `wrangler dev --persist-to` serves the same build from
it with the build's headers. Tests tagged `@files` run there alone, in Chromium (`playwright.config.ts`, the `files`
project); every other project leaves them out. `--tier=corpus` runs the project too, and a run without it is a part
(`scripts/predeploy-scope.mjs`).

## Tests

- `tests/unit/r172a-growers-lookups.test.ts`: on a corpus built by `buildProducts` and read through its files (asserted),
  the match is the index matcher's on ten names (by key, by key under an older name, by accepted name in any case and
  spacing, an older name, a Kew name, a name two pages hold, one page's older name that is another's Kew name, none); the
  write page opens for a species, 404 for an address no page has, 503 when the lookup files cannot be read; a post by key
  and by a Kew name ("written as") goes through, one on a shared name is refused as such, and with the lookups unreadable
  it says so and stores nothing; a JPEG with APP1, APP2 and a comment is refused as it is and taken once rewritten, the
  rest byte for byte; one with nothing to remove is the same bytes; a WebP or a cut file is given back unchanged.
- `tests/e2e/r172b-post-end-to-end.spec.ts`: 1 (`@files`) "Write from memory" opens (200) and posts; 2 (`@files`) a plant
  with a photograph, its report with the photograph chosen, the preview reached, the post carrying the photograph, and
  no content-policy refusal in the console; 3 a full load of `/plants/<id>/report` asks the server nothing for that
  address once the worker is in place, and offline it opens; 4 post, then a full load of the species page: "Only you can
  see this." 3 and 4 in Chromium (4 posts to the server every engine shares).
- `scripts/live-check.mjs`: `/growers/write?species=<the sitemap's first species>` opens and names the species.
- Moved: `r140a` and `r169a` (they mocked `getIndex`; now `growers-species`, over their small lists by `matcher`);
  `r63h` (two servers; the `files` project; `@files` runs there alone; `PW_CHROMIUM` reaches it); `r84u` (the corpus
  tier names `files`); `r87p` 3 and `r87rec` 2 (/changes opening on round 172).

On fb53d01 (and on round 171): r172a's write page and post FAILED, its new modules did not exist; r172b 1 FAILED (404),
2 FAILED ("could not be made ready"), 3 FAILED (the address asked of the server; offline "No connection"), 4 FAILED (no
card on a full load). r172b was run against 57331f5 (round 171, the code live) with this round's harness copied in for
the run and taken out after: 1 a 404, 2 the alert "The photograph could not be made ready; post without it, or try
again." on the report page.

The harness, found while proving that: the files server's corpus held no sheets (`sheets/<bucket>.json`), so a plant's
report page there read "the reference holds no page for Copiapoa cinerea"; `scripts/dev/files-corpus.ts` now files each
fixture species' sheet in its bucket as the build does (`sheetBuckets`). And r172b 2 waited for the photographs' strip,
which is drawn only from two photographs: it waits for the one photograph in the grid.

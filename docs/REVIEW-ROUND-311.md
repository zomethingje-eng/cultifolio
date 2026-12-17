# Round 311: one line of sources and days read on every list page (the owner's D52)

Origin: the reviewer's reply 15, and the owner's ruling of 17 December 2026 (O20, now D52). This is the plan, sent to the coordinator before building; the record of what was built replaces it.

On each list page that shows habitat figures without their day, one line gives the sources by name, the span of days read, and "each species page says its own day". The reviewer's three conditions:
1. Where every row was read on the same day, the line gives that day, not a span.
2. The span contains every row shown. Where the server draws the page, it is the span of its rows. Where the browser filters a list (search, browse), the whole list's span will do.
3. Round 309's test covers these pages and accepts a span.

The coordinator's five conditions (17 December) are numbered C1 to C5 below.

## Plan

### The day held (C1, C2)

- **`rd`, one field an index entry:** the day or days the species page's own source line prints.
  - It is derived by `sourceLineOf(sixPropsOf(d).src)` in round 309's source-line.ts (`upstream['climate'].at` and `upstream['climate.extremes'].at`), never computed a second way.
  - Where the line's parts were read on one day, `rd` is one number. Where they differ, it is a pair [earliest, latest], so a span is never narrower than a row's own days.
  - Numbers are days since the index's own first day read, `rd0`, an ISO day written once beside the index, not days since 1970. Each number is one to three digits instead of five.
- **No `rd`** on a page with no ok habitat climate. Such a page is in no span.
- **A list whose rows show no habitat figure** (a family of no-climate species, the "no climate" chip) draws no line.
- **The test (r311a):** for every fixture dossier, the entry's `rd`, read back through `rd0`, equals the days of the line `sourceLineOf` draws for its page.

### Where the day is read

The Worker serves the list pages from the index step's products, not from index.json, which is only read where no manifest exists (the fixture corpus, an old upload). So `rd` must ride in the products the lists read, and the build will confirm each one:
- `entries/<bucket>.json`: the search rows and browse's client-filtered lists
- `rows/<by>/<n>.json`: the family, genus, group and region views
- `cards/<n>.json`: the species page's similar-habitat tiles
- the growers' tiles, wherever their rows come from

The whole list's span, `readSpan: { from, to }`, is one figure the index step writes:
- It is computed over every entry with `rd` in the step that writes the index, held by the index's stamp, and named in the manifest beside `built`, so it cannot disagree with the rows.
- Search and browse read it, so no day ships per row to the browser for a list it filters.

Three pages need no index field, because they read the grower's own plants' sheets, and round 309 puts each sheet's days read in `src`:
- Today
- Frost plants
- labels' care line

There, the span is the span of the sheets of the rows shown.

### The line

- Where the span is one day: "CHELSA V2.1 1981–2010 climatology · NASA POWER (MERRA-2) daily 1981–2024 · read 30 November 2026 · each species page says its own day".
- Otherwise: "… · read between 19 October and 17 December 2026 · each species page says its own day".
- Both come from round 309's `readWords`, and the sources from one list per page kind (the names the page's columns already use, `src/lib/browse/sources.ts`).

### The interim form (C4)

An index or a product without `rd`, or a sheet without `src`, is read as "no day held". The line then says the sources and "the day read is not held for these rows; each species page says its own day". It never gives a made-up span. So the deploy and the index step need not land together, and one index step serves 309's `src` and 311's `rd` (and 313's names if they land with them), run by the coordinator after the last of them is live.

### The genus print sheet (C5)

Its last source line, now "The figures as the reference built on <day> holds them" (`builtWords`), becomes the day read: the span of its rows' `rd`, or the interim form. The build day is kept only where it is said as the build day.

### The cost (C3), measured tomorrow under the lease

- index.json before and after, raw and gzip, on the live corpus (73,372 entries since 17 December's run; round 283's 71,372 was the count of pages on disk).
- Each product that carries `rd`, before and after, summed.
- The Worker's time to parse index.json now and after, where it reads it, against the deploy's cpu_ms check of 10,000.
- The per-request cost of the products that grow.

**Measured (18 December, 00:55 to 01:07 UTC, under the lease; read-only: the live index and its 73,372 dossiers, the products built twice in memory with round 309's `buildProducts`, without and with `rd` (and round 309's `src`); nothing written).** 54,693 entries carry `rd`.

| product | gzip before | gzip after | gzip Δ | raw Δ |
|---|---|---|---|---|
| index.json | 11,543,355 | 11,599,052 | +0.48% | +1.13% |
| entries/* (256) | 13,195,240 | 13,268,557 | +0.56% | +0.97% |
| cards/* (2,048) | 12,175,212 | 12,255,569 | +0.66% | +1.37% |
| browse.json | 1,987,192 | 2,017,874 | +1.54% | −0.65% |
| sheets/* (256; round 309) | 27,602,633 | 27,975,158 | +1.35% | +7.78% |
| search/* (516) | 2,463,544 | 2,463,556 | 0.00% | 0.00% |

Unchanged: postings, short.json, catalogue, older, rows (genus, origin, family), genera, older-genera, featured, starters, browse-counts, sitemap. JSON.parse in node, median of 7: index.json 294.0 to 267.5 ms, browse.json 28.1 to 27.2 ms (no growth; node's timing varies that much). All within the coordinator's bounds (3% gzip a product, 6% and 2 KB a bucket for the sheets, 10% on the index's parse). The Worker's parse is checked by the deploy's cpu_ms line; the builder's own figures come from the index step that writes `rd`, after the train's deploy.

### Tests

- **r311a (unit):**
  - `rd` against the line for every fixture dossier
  - `rd0` and the pair form
  - `readSpan` over the index
  - the interim form on an index without `rd`
  - the line's words: a single day, a span, the interim form
  - `HABITAT_PAGES`: the eight round-311 entries turned 'held', none dropped
- **r311b (spec):** each list page in Chromium desktop and phone, its line matching round 309's `READ_DAY` (a day or a span) or the interim form:
  - Today
  - Frost plants
  - search
  - labels
  - browse, family, genus, group, region
  - the genus sheet
  - the similar-habitat and growers' tiles
- **r309c** is unchanged, and must pass on 309's commit alone.

### Order (the coordinator's, 17 December)

1. Code tonight on top of 309 in the same worktree; nothing run.
2. Tomorrow after the rebase: 299's push first.
3. Then 309 and 311 as two commits on one branch, one push, one GitHub gate. 309's tests pass on 309's commit alone, so it can ride without 311.
4. If 311 has its strict pass by about 15:00 UTC, it rides tomorrow's train; else the next train, with round 313.

## As built (17 December, code only: nothing run while the train's PC gate ran)

The plan above, with one change made while writing it: **no span beside the index in the manifest.** A search hit is a whole index entry (the show blocks hold the entries), and a similar-habitat tile is a card, whose `figuresOf` now carries `rd`. So every list's span is over the rows it shows, and the search line needs no figure of the whole reference.

- **The day held:**
  - `rd` on an index entry, written by the builder from `rdOf(d)`. That is `sourceLineOf(sixPropsOf(d).src)`, the line the species' own pages print.
  - Days since 1 January 2026 (`RD_EPOCH`, a constant, so each product reads on its own), one number, or [first, last] where the sources' days differ.
  - The builder's index line counts the entries with `rd`.
  - `sourceLineOf` and its types moved to `src/lib/core/source-days.ts` (no imports), which `src/lib/ui/ref/source-line.ts` re-exports, so the builder and the pages read one function.
- **The change check** (scripts/index-moves.ts): a field the index before held on no page is counted apart (`NEW_FIELD`), as the cross fields are. The first index with `rd` would otherwise name every page with a climate as moved, and hold the figures. A later change of `rd` is a move like any other.
- **The products:**
  - The browse table gains `rd` (null where none) and `rdTo` (the last day of a pair, by row).
  - Cards carry `rd` through `figuresOf`, and the species page's tile trim keeps it.
  - The entries, rows, show blocks and the fixture's index.json carry the whole entry.
- **The lines:**
  - Each is drawn by `listReadLine(LIST_SOURCES, spanOf(rows))`, reading "Habitat figures: CHELSA · NASA POWER · read … · each species page says its own day."
  - Places:
    - BrowseView (browse, family, genus, group, region), over the rows shown
    - the genus sheet, over its rows, beside the build day (C5)
    - search, over its hits
    - Today, over its sheets
    - Frost, over the listed plants' sheets
    - labels, over the picked plants' sheets
    - the species page's similar-habitat and genus strips, over their tiles
  - The growers' tiles add the page's own source line (`sourceLineText`).
- **The interim form (C4):** any shown row with a climate and no day makes the line "… · the day read is not held for these rows · each species page says its own day." It never gives a span. This happens on a table or card files written before this round's index step, and on sheets written before their `src`.
- **Not done here:** the fixture corpus's index.json carries no `rd` until the builder writes it again (tomorrow, under the lease). Until then the fixture's lists draw the interim form. r311b (the spec) is written after that, against the days the fixture then holds.
- **Tests:** r311a (unit). r309b 3 now holds the eight list pages 'held' for round 311.

## The coordinator's three conditions on the build (17 December)

1. **A row with a climate and no `rd` is a fault, not an interim state.** The index step checks every entry (`rdFaults`) before it writes anything. On any fault it prints the count and the first ten keys, writes no index, product or manifest, and exits 1. A page that meets such a row anyway says the interim form for the whole list, never a span that leaves the row out (`spanOf`: one row not held makes `held` false and `span` null).
   - Since `rd` takes a fixed epoch (1 January 2026) and not an `rd0` beside the index, "an index with no `rd` at all" is told from a mixed one by the step's check, not by the page: after this round's index step none can be mixed.
   - r311a 3a holds the check, its place before the index is written, and that no fixture dossier with an ok climate lacks a day. r311a 3 holds the interim form.
2. **One reader, one span:**
   - `rdDays` (src/lib/dossier/read-day.ts) is the only decoder of an `rd`, and `spanOf` the only maker of a span. Every line is `listReadLine(LIST_SOURCES, spanOf(rows))`.
   - The rows come from the products as they are: search hits and tiles are entries and cards. The browse table's columns are re-shaped by `readRowAt`, and the sheets (Today, Frost, labels) by `sheetReadRow`. Neither adapter decodes anything.
   - The genus sheet goes through `readRowAt`; Frost and labels through `sheetReadRow`.
3. **One stamp:** there is no `readSpan` in the manifest (see "As built"). Every product's `rd` is written in one call of `buildProducts` (src/lib/dossier/products.ts) from one `index`.
   - Each product is stored under the hash of its content (`productPath`). The manifest names each product by that hash (`files`), and its `id` is a hash over every product's name and hash.
   - The Worker reads products only through the manifest's hashes (src/lib/server/dossiers.ts), so it cannot pair a manifest with products of another index step. That is the existing check; nothing is added.

## The coordinator's four points on 76c35982 (17 December)

1. **The genus sheet prints the day read in place of the build day** (the owner's ruling). The build-day sentence is gone from its sources ("The figures as the reference built on … hold them" / "The build day of the reference is not stated."), and its loader no longer reads `built`. The read line stands in its place, and "Cultifolio, cultifolio.com/genus/<slug>." stays. Nothing else on the sheet says when it was built. r311a 6 holds it. r180b 2 reads only "NASA POWER" and "CHELSA V2.1" in the sources, which stay.
2. **The interim form and the fault:** in 1a5a5fad (see "The coordinator's three conditions"). r311a 3 and 3a hold both.
3. **The change check:**
   - Only a field the index before held on no page at all is set apart, now in its own count (`fresh`), not among the cross fields. A field one page held before is compared as ever.
   - On the same page every other field is compared as before. A page whose `rd` is new and whose `low` moved is counted as moved, with `low`. r311a 5 holds that, and that a field held by one page before is a move on another.
   - The words are a fourth line, only when a field is new: "the change check: rd: new to the index on N pages (counted, not stopped on)".
   - **Review lines touched:** the daily plan's stops read the first two lines (scripts/corpus-plan-daily.txt 28 and 29, `expect let MV` and `expect let US`). Their words and counts are unchanged, so no `expect` line changes. r253a's lines 0 to 2 and r254c's cross counts are unchanged.
4. **A day a row on search:** kept for now, measured tomorrow under the lease (entries/<bucket> raw and compressed, before and after, with the rest). The coordinator then chooses between a day a row and one figure for the whole list.

## The first run, after the rebase onto 3f5bea0e (17 December, evening)

- svelte-check found 3 errors in 311's code: the labels page read `picked` before declaring it, and the species page passed a possibly empty source line to `sourceLineText`. Both are fixed.
- The unit suite found three more.
  - **The change check hid a move.** r253a: a change stamp appearing on a page no step wrote, a field no page of the index before held, was counted as new and not as moved. That is the hiding the coordinator's third point ruled out.
    - Only a field the code names as new (`NEW_IN_CODE` in scripts/index-moves.ts, today `rd`) is set apart, and only the first time.
    - Any other field is a move, however new. r311a holds it.
  - **/about/formats did not name `rd`.** r84a: the index entry's fields are each named there. It now has a line for `rd`.
  - **Tests that read code.** r311a 3a and 5 read the builder's source (r85q-source-text).
    - Replaced by running the builder's index step (`--fixtures --index`, in a scratch folder) on the fixture's Copiapoa cinerea.
    - Run on the page as committed, the index carries its `rd`.
    - Run with no day for its climate, the step fails, says "1 entry has a habitat climate and no day read (rd): k2735933", and leaves the index written before as it was.
  - r311a 5's check that the species page's tiles carry `rd` read the loader's code. It is gone: r311b 2's line under the strips holds it, since the line says a day only where the tiles carry one.
  - r311a 6 read each list page's markup for its line. It now reads only the three r311b does not serve: Frost, the labels' care notes and the growers' tiles.
    - The rule's count misses those three, because the file's path is a variable.
    - They are kept, and said here, until a spec serves those pages with a plant: the coordinator's to rule.

## The third run, and the coordinator's ruling on r311a 6 (17 December, evening)

- svelte-check and the whole unit suite passed (893 files). r311b in Chromium and phone: 1, 4 and 5 passed; 2 and 3 FAILED, each on a fault the spec found:
  - **The genus strip claimed figures it does not show.** Its tiles come from the catalogue's rows, which carry no habitat figures, so no tile prints one. Its line said "the day read is not held for these rows", a day for figures the strip never shows.
    - Each strip's line now spans only the tiles that print figures (`figured`, by `rowFigures`, as the tile draws them).
    - The similar-habitat strip keeps its line; the genus strip has none.
    - r311b 2 holds both, and holds that the strip with no line prints no figure, while the strip with a line prints some, so the two cannot part again (the coordinator's check). The changelog's line says the similar-habitat strip only.
  - **Today reads sheets for the plants due, and only those.** A plant just added is not due, so Today read no sheet and drew no line, which is right. r311b 3 now puts a plant due on the device, as r261a does.
- **r311a 6 no longer reads markup (the coordinator's ruling).** Each page's line is held as served:
  - browse, the family, genus and search pages and the genus sheet (r311b 1, which also holds that the sheet no longer says the reference's build day);
  - the similar-habitat strip (r311b 2), Today (3), Frost with a forecast low fulfilled (4) and the labels' care notes (5);
  - the growers' tiles, in r161a: its pattern for #growers-beside ended at "Neither changes the other.$" and would have failed on 311's added sentence anyway. It is widened to hold that sentence with the fixture's day, Chromium only, as r161a posts reports.

## The fifth run (17 December, evening)

- svelte-check and the whole unit suite passed. Two specs failed, each on a real gap:
  - **r311b 2: the similar-habitat strip had no line either.** In the fixture its tile prints no figures: the fixture index, kept by hand from before rounds 87 and 104, holds no `low`, `rain` or `yr`, though the live index does. Writing them into the fixture (tried on the rebase onto round 314) moved seven tests in four other specs (r200b 1 and 2, r87u 6, r87c 2) before the whole run had been read.
    - **The coordinator's D76:** not a rider on 311. The figures are reverted, and the fixture index holds `rd` alone.
    - The strip's line is its own part, `RelRead.svelte`, over `figuredRows` (row-words.ts), and is held mounted by r311c: tiles that print figures have the line; tiles that print none have none; a strip of both spans the tiles that print figures alone; a page with no habitat climate has none.
    - r311c passed 4 of 4; with `RelRead` counting every card, as 311 first did, it FAILED 2 and 3 (a line over tiles that print no figure; "read between 20 September and 28 October 2026" for a strip whose figures were all read on 20 September). Run 17 December, 22:05 UTC.
    - r311b 2 holds the served half: on the fixture pages no tile prints a figure, and neither strip has a line.
    - **No served fixture page prints the near line yet.** Round 319 brings the fixture index up to what a build writes, for every fixture page, as a site-wide test round with the whole suite first.
  - **r161a 2: the growers' line ran two sentences together** ("…changes the other.The habitat's figures…"). Svelte trims a space at the start of an element, and the space was inside the `<span>`; it now stands before it (`{' '}`), as round 241's rule asks.
    - r161a's pattern now takes the page's own sources, which in the fixture are not CHELSA, and the fixture's day.

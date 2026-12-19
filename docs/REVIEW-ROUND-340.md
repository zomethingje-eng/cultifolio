# Round 340: the search box's placeholder, whole at every width

The reviewer's reply 51 (entry 11): the bar's search box drew its placeholder cut, "…a family or a reg" on /compare and
"Search a plant, a ge" on a plant's page. Reply 53 boards it as below, with no wording per width.

## What changed

- `src/lib/ui/site-words.ts`: SEARCH_PLACEHOLDER is "Search plants" (was "Search a plant, a genus, a family or a region").
  Round 260's rule stands: one wording in every search box but /compare's, never a second.
  - The bar's box gives way to the trail from 961 px (round 331). With a grower's Sync drawn it has 111 px of text room on a
    plant's or a space's page, where the old words needed 252 px at its 14 px; "Search plants" needs 80.
  - The front page's box at 900 px (360 px in 340) and the bar's search opened at 390 px (288 in 210 to 252) were cut too.
- `src/routes/labels/+page.svelte`: the filter says "Filter by name or number" (was "Filter by name, number, field
  number…", 262 px in 200 to 215 at 390 px).
- What the box finds is unchanged: a family, a country, a TDWG region, a genus, the grower's plants and the species.
- `src/lib/changes/rounds.ts`: round 340's line.

## Tests

- `tests/e2e/r340a-placeholder-whole.spec.ts`:
  - r340a 1 to 8: at 390, 700, 900, 961, 1024, 1100, 1280 and 1440 px, a grower's Sync drawn, on 16 pages, each drawn box's
    placeholder at its natural width fits the box's text room. The natural width is the text laid out in a span of the box's
    ::placeholder face, in the same task, so it is the browser's own layout, not a canvas estimate.
  - Each width names the boxes it must have read (the front page's, /labels', /compare's, the not-found page's; the bar's on
    /compare, a species page and a plant's page from 961 px).
  - r340a 9: the bar's search opened over the bar at 390 and 900 px, on /compare and a plant's page.
- r260a 4 and r260c 5 hold the new wording.

## Checks

- On main's words r340a failed as it must, 10 times in Chromium and the phone (the bar at 961 to 1440 px, the front box at
  900, /labels and the opened search at 390).
- On round 340's words: r340a and r260c in Chromium, the phone, WebKit, the phone's WebKit and Firefox.
  - WebKit's first run read /labels before its filter was drawn: the collection opens later in Safari's engine (round 66,
    r62g 9). The test now waits for the filter there, and names the boxes it must read instead of counting them.
- The build's offline count is 262. r260a, r87p, r102b, r74 and the house-rule units pass.
- Pictures for the reviewer: `ux-handoff\reports\2026-12-19-r340-for-reviewer.md` and `2026-12-19-r340-pics\`.

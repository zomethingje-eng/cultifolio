# Round 187: what a grower's report carries

Built on track A on 4 December 2026, on track-a at e231f7e (main 91563a7 with batch 6, round 181 and round 183), with
round 185 beside it, from the review hand-off's round 65 (batch 8), its first part: the report's content (decision 9;
findings 65.1, 65.2, 65.8, 65.9, 65.10, and 65.23's causes and plural). Hand-off 65 is built as four rounds: 187 the
content; 189 writing one (65.3, 65.4, 65.5, 65.7, 65.15, 65.16, 65.20, 65.23, 65.24, 65.26); 191 after posting and finding
the growers' side (65.11, 65.12, 65.17, 65.18, 65.19, 65.21, 65.22, 65.27's field, 65.28); 193 the desk (65.6, 65.13,
65.14, 65.25).

## What was done

1. **Format 3** (`src/lib/growers/report.ts`, `REPORT_FORMAT` 3, formats 1 and 2 still read and accepted). The new fields
   are on the allow-list, which /about/how prints from the code; a document of an older format holding one is refused,
   naming it.
2. **A batch's germination (65.1)**: sown, how many came up (the batch's highest count), the days from sowing to the first
   and the last germination line, the treatment, bottom heat (above 0 °C) and cover, each only where the batch's record
   holds it; a chip on the form ("23 of 40 up · first at day 14, last at day 25 · …"), the same line on the card. The
   count chip now leads to the batch where it is not held.
3. **Waterings by month (65.8)**: every watering line up to the day written, counted by month of the year, January first,
   with the months of the first and the last ("waterings by month, Jun 2023 to Jun 2026"), drawn on the card as twelve
   small bars with the total and the span, the bars named in words for a screen reader. It replaces the middle of the last
   six gaps on the day written, which was blind to the season. A report of format 1 or 2 keeps its figure, now said in
   full: "watered every 14 days, the middle of the last 3 gaps when written". `watered` is refused in format 3.
4. **The dry months are their own field**: the plant's rest months, else its space's; posted with or without waterings
   (they were posted only inside the watering figure, so a plant with fewer than four waterings lost them). The dashed
   chip leads to the plant's Edit, where rest months are set.
5. **What growers ask next (65.10)**, each a chip read from the record that the grower may leave out: the months it has
   flowered with the years they were recorded in ("flowered in Mar Apr, in 2 years"); feeds in the twelve months up to
   the day written; one measure then and now, the measure read in the most months, its first and latest readings with
   their months ("diameter 12 mm (Mar 2023) to 48 mm (Oct 2026)"); the month of a loss. **The cultivar or a collector's
   field number** is left out until the grower ticks it (`FORM_OPT_IN`): it names one plant more nearly. A field number is
   not a plant's number; /about/how says so.
6. **What the grower states (65.10, 65.2)**, each optional and said on the card as theirs: the water (rainwater, RO or
   distilled, tap, well); "Mounted, or grown with no medium", which takes the medium's place (both is refused); the sun,
   outdoors and under glass only (full sun, part shade, shade cloth with its percentage); **their USDA zone or Köppen
   class**, chosen from a list on the form, kept with the name they sign with (the grower's setting record, so it syncs and
   is in the backup) and offered on their next report. It may go with any setting from format 3 ("windowsill, zone 6b"
   tells a reader about winter light and heating). The card says "their zone 6b", "their climate Cfb (Köppen)". No
   position leaves the device.
7. **Nearest your conditions** counts the stated zone: the same zone one point, a zone either side half, only where both
   the reader and the report stated one.
8. **The tiles (65.9)**: no tile headlines a tie or a value only one report holds ("No setting in more than one report",
   "No one setting in more reports than another", with the counts under it); Watered and Medium count living plants, the
   lost counted apart and said ("1 lost, counted apart"); Watered is waterings a year (a format 3 report's count over its
   span of three months or more; an older one's 365 over its middle gap), the middle of two or more, with the range; the
   coldest night is "Lowest of N: −9.0 °C", with its setting, roots, outcome and "from memory" where it was, linked to its
   report; under every tile, how many of the reports it counts are from records and how many from memory; two tiles more,
   shown where reports hold them: Germination ("28 of 60 up across 2 sowings · first up at day 14 to 21") and First
   flowered, from seed (the middle of two or more).
9. **65.23, its form parts**: two causes more, Never rooted and Sun scorch; "1 photograph", not "1 photographs", and the
   same for waterings and repots.

## Rule 5: the about pages' sentences this round made untrue

`/about/how` (all three in the folded rules of From growers, which r85a's visible-word budget does not count; r85a passes):

- `#report-evidence`: "… They are counts alone: no day and no interval goes with them. The grower may leave them out. They
  came with the format's second version; a report of the first has none." kept, and one sentence added after it: "The
  third adds the waterings counted by month of the year over the whole record, with the months of the first and the
  last, in place of the middle of the last six gaps, and the dry months on their own. It adds a batch's germination, the months it
  flowered, feeds in the last year and one measure then and now; and, only if the grower ticks it, the cultivar or a
  collector's field number, which is not a plant's number. The water, a mount and the sun, and the grower's zone or
  climate class in any setting, are the grower's statements, shown as theirs; the class is chosen from a list, so
  nothing of where they are is sent." (Three sentences, so none runs over sixty words, r84a and r86w's rule; the last is
  the rule-7 statement.)
- The counts: "The counts across a species' reports start at the third report, and each says how many reports it
  counts." became "… each says how many reports it counts and how many of those are from records and how many from
  memory. None makes a tie or a value of one report its figure; Watered and Medium count living plants, the lost apart;
  the coldest night is the lowest of those that say one, with its report."
- The allow-list prints from the code, so it names the new fields by itself.
- `#orders` ("A species page lists its reports nearest your conditions first") names no criteria, so the stated zone counting
  toward nearness leaves it true; unchanged.

`/about/posting`, "Only what you preview is sent": "… and three counts: your waterings, repots and photographs of the
plant. You can leave them out." became "… and three counts: your waterings, repots and photographs of the plant; your
waterings counted by month of the year, a batch's germination, the months it flowered, feeds in the last year and one
measure then and now; and, only if you tick it, its cultivar or collector's field number. You can leave them out."

## Pushed back, or left

- **The zone on the first-time sheet (65.2).** It is on the form, under "What you state", beside the water and the sun,
  and kept with the name: a grower who signed before this round has no first-time sheet to see it on.
- **The two moments for a batch (65.1: after potting up, after a sowing is given up)**: they are when a grower is asked,
  round 189's part with the other moments (65.24, 65.26).
- **Tiles only from five reports (65.9)**: the owner's call; tiles stay at three (REVIEW: "Tiles stay at three reports").
- **Size from the record only.** A report from memory has no size, feeds or waterings by month: they are counts of a
  record. 65.4's fields for a report from memory (winter minimum, dry months, coldest night, flowering months) are round
  189's, with the memory form.
- **The medium's own scale is unchanged**: mounted is beside it, not a sixth step, so the tracker's medium and its tests
  do not move.

## Tests

- `tests/unit/r187a-report-content.test.ts`: germination from the record and on the card; waterings by month and dry
  months on their own, `watered` refused in format 3 and read in 2; flowering months, feeds, a size, the month lost, the
  form only when ticked; the zone on a windowsill, water, a mount, the sun, the causes; the tiles. On 91563a7 + e231f7e:
  FAILED, each.
- `tests/e2e/r187b-report-content.spec.ts`: a batch's germination chip and card line; a plant's waterings bars and span,
  dry months, the form chip ticked in, water and zone said as theirs, to the preview. On 91563a7 + e231f7e: FAILED, each.
- Moved: r74-growers (report.ts's 'caudex', the tracker's own measure, on its list of facts, beside types.ts); r139a (the allow-list's new fields; a report built from the record holds waterings by month; a tile with one
  report's value or a tie has no headline; Watered in waterings a year of living plants), r141a (the old figure said in
  full), r161b (format 3; format 1's checks without waterings), r141b 3 (Watered, living plants, 24 times a year, range 18
  to 30; one from memory), r142b (the waterings chip).
- Run alone: r187a, r139a, r141a, r161b and the about and changes tests; r187b, r141b, r142b, r161a, r173b and r185b in
  Chromium. The gate waits for the coordinator's slot.

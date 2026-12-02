# Round 166: the small charts scaled to the species (the charts hand-off's 60)

Built in the clone on 2 December 2026 with round 165. The owner's choice of 2 December, of the four drawn for him:
"Minimum span, band kept" (the mock's third row).

## The rule (`src/lib/climate/small-scale.ts`)

For one species and one measure:

1. **Low and high:** the lowest and highest of everything the chart draws: the twelve months, the 10th and 90th
   percentiles where the spread is drawn, and the reader's figures where "Compare with" lays them on (the reader's site,
   or another species).
2. **The span:** the larger of the measure's minimum span and that range with 6% room.
3. **Centred** on the middle of the range.
4. **Kept inside what is possible:** nothing below zero; humidity and cloud cover not above 100%; day length 0 to 24 h.
   Slid back without changing its span; where the span is wider than what is possible (a habitat past the polar circle,
   whose days run 0 to 24 h), the whole of it.

A chart whose range with its room is wider than its minimum span says **"wider scale"** beside the measure's name, small
and in the muted ink, no colour and no icon. A screen reader is given it with the name: "Humidity, %, wider scale".

## The minimum spans, from every page with a climate

Worked out again on 2 December 2026 from every page with a climate in the corpus (45,156 pages; cloud cover where the
page holds it, 39,686; wind 44,914), by the hand-off's two rules, with `scripts/dev/r165-scales.ts`:

| Measure | The rule | From every page | The hand-off's sample of 400 | **Minimum span** |
|---|---|---|---|---|
| Day length | the swing nine in ten habitats stay within | 6.8 h | 6.6 h | **7 h** |
| Humidity | the range, spread included, three in four stay within | 20 points | 21 | **20 points** |
| Dryness of the air | the same | 1.17 kPa | 1.21 | **1.2 kPa** |
| Wind | the same | 3.5 m/s | 3.6 | **3.5 m/s** |
| Cloud cover | the same | 47 points | 50 | **50 points** |

Each rounded to a plain number (day length to the hour, 6.8 to 7; cloud cover to ten points, 47 to 50). They are fixed as
constants (`MIN_SPAN`); the species page's "How this section is made" and /about/how (#small-scales) name them from the
same table, and r165a holds the three to each other and to this record. The other measures round 137 added (elevation
range, snow days, frost change) are not drawn as small charts, so no other span is needed.

**How many charts say "wider scale"** (every page, 2 December 2026; `scripts/dev/r166-examples.ts`): day length 11.5%,
humidity 32.6%, dryness 27.4%, wind 28.6%, cloud cover 23.5%. More than one in four for the spans set at three in four,
because step 2 adds 6% room before comparing: a range just inside the span is wider once its room is added.

## What it does to the three species the hand-off measured

From the corpus as built on 2 December:

- *Welwitschia mirabilis* (20°S): day length 10.9 to 13.4 h on a 7 h span, a gentle curve using 36% of the chart's
  height; humidity "wider scale" (41 to 65% with its spread); dryness, wind and cloud cover on their minimum spans.
- *Drosera stenopetala* (41°S): day length 9.3 to 15.1 h, a steep curve; humidity 67 to 68%, a flat line on 57 to 77%;
  wind "wider scale" (2.9 to 9.4 m/s with its spread), its 6.3 drawn at 6.3.
- *Ceropegia sahyadrica*: humidity, dryness, wind and cloud cover each "wider scale"; no peak cut. Its day length on the
  minimum.

## What does not change

The range printed over each chart ("46–82 over the year"); the read-out month's figure and its 10th to 90th percentile;
the shaded spread, drawn as before; the three large charts, the table and the CSV.

The tiles' rows are aligned (each tile's name, range, chart and figure on its row's own lines, CSS subgrid): a name that
wraps with its mark ("Dryness of the air, kPa" and "wider scale" at five across) no longer drops its chart below its
neighbours'.

## Calls made for the owner (each can be reversed)

1. **The shaded spread stays on the small charts.** The line alone gives clearer shapes (the mock's fourth row); it was
   set aside because it takes information off the page.
2. **The minimum span is where three in four habitats fit** (day length nine in ten). A tighter span shows more shape
   and puts more charts on a wider scale.
3. **"wider scale"** is Cowork's wording, kept. The mock drew it in red capitals; the hand-off's text asks for small
   muted text with no colour, and that is what is built: a red mark would read as a warning about the plant, and the
   scale says nothing about the plant (rule 3).
4. **Day length's span rounded to 7 h,** not the hand-off's 6.5 (every page gives 6.8; the sample gave 6.6).

## Tests

- r165a (unit): a range inside the minimum takes the minimum, centred, unmarked; a wider one takes its range with room,
  marked; cloud cover of 0 to 8% on 0 to 50; humidity near 100% held at 100; day length 0 to 24 h on 0 to 24; the
  reader's figures inside; the spans in the code equal this record's, the species page's and /about/how's. FAILED on
  1fe2aa8.
- r165c (unit, the panel drawn by the server from the pages' own figures): Ceropegia's four marked charts and the mark
  read with the name; Drosera's humidity under a sixth of its chart, unmarked; Welwitschia's day length between a quarter
  and a half; Carex atrofusca's day length (past the polar circle) on 0 to 24; on each page each chart's span the minimum
  or its figures with room. FAILED on 1fe2aa8.
- r165b (browser, Chromium and the phone): Copiapoa cinerea's humidity (78% every month) on 68 to 88, unmarked, no chart
  for the measures it does not hold (rule 2); compared with Fenestraria rhopalophylla (55 to 63%), the chart widens to
  hold it and says "wider scale". FAILED on 1fe2aa8.
- Moved: r87p 3 and r87rec 2 (/changes opening on round 166).
- Made sure of what it tests under load: r67r's snapshot test (the collection's vault) waited a fixed 20 ms for the
  collection to catch up after the wipe before it, and on this round's first gate took its snapshot three changes short
  (unrelated to these rounds; likely the unit test that failed once in round 163's deploy). It now waits for the catch-up
  itself, the fold's frontier at the vault's last arrival; eight runs at once all passed.

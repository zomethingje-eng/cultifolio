# Round 182: the year, the units and the world map read right

Built on track B on 3 December 2026, from the review hand-off's round 68 (batch 5), the half of its 42 findings that a
species page's sentences, charts and map print. The other half (search, the old catalogue's addresses, offline, Back,
the "+" menu) is round 184. Where a finding and REVIEW differ, REVIEW is followed.

## What was done

1. **The two halves of the year in words** (68.6, 68.14, 68.22; `src/lib/ui/ref/YearPanel.svelte`). A half's months were
   printed as the first and last of a calendar-sorted list, so a half holding December and January read "Jan to Dec" on
   nearly every page with a climate (Acer palmatum's dry months, November to April). Now each half is written by
   `monthRunsText` as runs that may cross the new year and may be two ("March to June; September and October"), in the
   habitat's months and, where shifted, the reader's. The half's rain is its share of the year's ("1,249 mm, 72% of the
   year's rain"), not a second year's total beside the card's (68.15). How far apart days and nights are is the
   difference of the two figures as printed (68.42: "23 °C and 15 °C, 7 °C apart" was two roundings).
2. **The habitat's hemisphere on the page** (68.1, the page's part; the pipeline's is round 180). The sheet, the species
   page, Compare and the export read the hemisphere from the climate's typical cell (`habitatLatOf`, round 180), so
   Adansonia digitata (marker 10.6° N, typical cell 3.8° S, the climate's cells south) is said for the southern
   hemisphere. Its months are the habitat's own there, the cell lying within 10° of the equator.
3. **Axes in the reader's unit** (68.16; `src/lib/climate/axis.ts`). Each chart's step is 1, 2 or 5 times a power of ten
   chosen from the range in the unit read, at most six ticks: Ceropegia sahyadrica's 1,679 mm month gives 0 to 2,000 by
   500, not eighteen ticks by 100; inches read 0, 5, 10, 15, 20, 25, not "0.0 3.9 7.9 11.8"; the lowest nights in °F
   read on round °F ticks, not converted Celsius steps (`lowsScale(values, units)`).
4. **Units in sentences** (68.21, 68.26, 68.40; `rainSay`, `ruleRain` in `src/lib/core/units.ts`). "Rain is 3.1 inches
   a year", "3.1 inches in the median year"; "7 months bring under 0.20 in (5 mm)", the rule's own figure kept (the
   brief, the Rain card, the season suggestion's 120 mm rule); in °F the climate class says its thresholds are in °C and
   mm.
5. **One minus sign** (68.32, 68.36, 68.39, 68.42). `temp` and `tempN` write U+2212, so the table, the read-out, the
   halves, Cultivation, the search rows, the frost lines and the share card print "−10.9 °C" as the cards did; `fixed`
   stays ASCII for a figure read back as a number. A range with a negative end reads "−12 to 1" and "−17 to −9"
   (`tempRangeN`, and the table's spans).
6. **The Seasons card's share** (68.34). "70% of the median year's rain (1,249 mm of 1,738 mm)" was 71.9%: it prints the
   share the two figures give, "72% … ; the rule asks for 70%"; "at least 70%" where it says the rule alone.
7. **One figure for a year's rain** (68.15, 68.24). The Outdoors lens gives the habitat's year as the card's figure (the
   median of the cells' own yearly totals); the Rain card says "The month-by-month year below adds to 519 mm, the twelve
   monthly medians: why the two differ" where the two differ by more than a tenth. The sum stays in the rain rule's own
   working, named as that.
8. **The world map's window** (68.5; `worldWindow` in `src/lib/map/still.ts`). The 3:2 frame shows 240° of longitude and
   was centred on 0°, so a species of Japan, Korea, New Zealand or eastern Australia had no range and no marker on it.
   The window now slides to hold every region's box and the marker, across the date line where that is shorter (the
   land and the range drawn again a world east or west), and a range wider than 240° is drawn on the whole world,
   letterboxed. A range that 0° already holds is drawn as before.
9. **Flowering's empty state** (68.19). No "from few records: 0" badge; one line, "No flowering observation counted
   (iNaturalist research grade, via GBIF): …", and the months' words only where there is a count.
10. **One "Compare with" on a phone** (68.20, 68.23): the hide is `.yps.lensbtns`, since the later `.yps` rule undid it.
11. **No wild range, and extinct in the wild** (68.17, 68.25). Where Kew gives no native region the section is headed
    "Where it is recorded" and its records are records ("in-range" and "of those in range" dropped from its lines); a
    plant whose only regions Kew marks extinct says so at the top: "Kew's World Checklist records it as extinct in
    KwaZulu-Natal and lists no region where it is native, so there is no habitat to read." (Rule 2: in place of a "not
    verified" that read as not checked. The finding's "Every record is of a plant in cultivation" is left out: no source
    states it of every record; rule 3.)
12. **The small text faults** (68.33, notes/species.md 18): the missing spaces after the snow and freeze-thaw sentences;
    "My months" named, where "Show in my months" pointed at a button in a closed fold; "after the slash" (there is none)
    now "under it"; "Kew gives its climate as “temperate”"; "in 11 of them"; counts with their separators in the stored
    source sentences and the climate's own lines (`srcWords`, `count`), so "ETOPO 2022, 2,013 m" no longer reads as two
    years, and in °F that elevation in feet with its metres; "The Gambia" in every region list; "see the note at the
    top" for "see under the name"; the fold "How regions are named" gone, since it repeated the note beside the regions
    from a lower-case start; the hidden heading "The habitat in six figures", no longer one word from "Habitat in brief".
13. **Frost in the brief** (68.36): "Frost on about 143 nights a year", never a 44-year total read as a year's.

## Rule 5

/about/how: `#year-runs`, `#axis-steps`, `#units-words`, `#season-share`, `#world-window`, `#no-wild-range`, each in the
fold of the rules it belongs to; "see the note at the top"; "The habitat in six figures". Visible words 7,245, under
r85a's 7,250.

## Pushed back, or left

- **The flowering strip inside the year panel** (68.19's second half). REVIEW gives only the empty state; drawing the counts
  in the panel's months is a design change for round 71's phone charts or later, and the strip keeps saying whose months
  it shows.
- **The caption card shrinking to its text** (68.5's last line): the map's caption is round 71's layout.
- **The stored source sentences** (68.33 (6)) are mended where printed (`srcWords`), not rewritten in the builder: a
  rebuild of every page for separators is not worth its hours. The builder's words are unchanged.

## Pages

Everything is read at serve: no rebuild. Batch 4's plan (`scripts/corpus-plan-r180.txt`) is unchanged.

## Tests

- `tests/unit/r182a-year-units-words.test.ts`: runs across the year and with a gap, Copiapoa cinerea's halves rendered in
  both hemispheres; a marker north and cells south said southern; the rain, inch and °F axes; the true minus and ranges;
  the brief in inches with the rule's figure and Kew's field quoted; frost a year; the Seasons share equal to its figures'
  ratio; the Outdoors lens's year; Japan's and New Zealand's markers inside the map's frame, a date-line range drawn
  twice, a wide range whole; flowering's empty state; the source sentences' separators and feet; the page's heading,
  the extinct line, the phone's one "Compare with", the small faults; the about page's anchors.
- `tests/e2e/r182b-year-units.spec.ts`: at 390 px one "Compare with"; the halves fold as runs with shares; in °F the
  brief in inches with "(5 mm)" and no hyphen-minus temperature on the page.
- Moved: r113a (the lows' ticks from the range), r114b (Kew's field quoted, inches), sheet, r60x (the share, the minus),
  units (inches), climograph, dates-names, forecast, forecast-api, r104a, r82d-frost-bar, r84e, r87l-parents, r138b,
  r82d-record, smoke-2 and smoke-3 (the true minus), r87l-flowering, r92a, r106a (the empty state), r79k and r79m (the
  note at the top), r62bw and r86m (the hidden heading), r69p's list (the regions fold gone).

On ac7a199: r182a FAILED (no axis module, `tempRangeN`, `rainSay`, `srcWords` or `worldWindow`; a hyphen from `tempN`;
"Kew places it in"; "under 5 mm" in °F; "70% … (136 mm of 194 mm)"; Japan's marker outside the frame; "from few records: 0");
r182b FAILED (both "Compare with" controls at 390 px; "Jan to Dec"; "3.1 in a year").

## The gate

`node scripts/predeploy.mjs --tier=smoke` from PowerShell (PW_WORKERS 2, WebKit and Firefox 1): svelte-check 0 errors in
2,112 files; 6,915 unit tests passed (12 skipped); 73 smoke browser tests passed first time in every engine; "the deploy
may go ahead".

## After the whole gate on main

The coordinator's app gate on 54a2c29 failed tests this round had changed on purpose and outside the smoke tier; they
were moved, with one code fix, in the fix commit on 54a2c29: see docs/REVIEW-ROUND-184.md, "The whole gate on main, and
its fix".

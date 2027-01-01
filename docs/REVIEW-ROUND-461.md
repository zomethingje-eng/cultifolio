# Round 461: photographs looked for again on iNaturalist

The owner's yes of 1 January 2027. 17,030 of 79,236 pages show no photograph from iNaturalist, GBIF, Commons or the Smithsonian: 16,894 show none at all, and 136 only a picture from a paper. Each page's iNaturalist sets had been read once, from the open data of 20 October or from the API, and not again unless the page was rebuilt.

- **`--fill inat-empty --bulk <dir> [--monthly] [--dry-run]`** (src/lib/dossier/inat-empty-fill.ts). It asks iNaturalist's species counts for 200 taxa a request, research grade and then cultivated, under CC0, CC BY and CC BY-SA only. For the taxa counted it reads the two sets by the daily fill's own rules (Kew's reading of names below the species, the agreement rule for cultivated ones). Only pages given a photograph are written.
- **Once a month.** The daily plan asks on the first run 28 days after the last look that iNaturalist answered in full; on other days it asks nothing. What was not answered is counted so, and the next run asks again.
- **Which pages are asked** is the page's own rule for what it shows: a herbarium sheet from Commons, a photograph on the hand list or one another species' page holds is no photograph here either.
- **A photograph another species' page holds is left to it.** The index hides such a one on both pages, so taking it would have cost the other page its own. The trial on a copy of the 154 pages found this: six pages hold only such photographs already, hidden; two more would have taken one from a sister species. Whose each is, now that iNaturalist has moved the observation, is a round of its own.
- **A page's record** says the day and the rule, so that the daily fill does not read the set again from the older open data.

## What the first look finds

The dry run of 1 January on every page: 14,522 of them have a checked iNaturalist taxon, asked in 146 requests; 2,508 have none and are not asked. iNaturalist counts an observation for 189; the rules take a photograph for 154, and refuse what the other 35 hold. Of the 154, 8 hold only photographs another species' page holds (below). **146 pages gain 870 photographs**: 143 pages of plants iNaturalist does not mark cultivated, 3 of plants in cultivation. Of the pages found, 31 rest on observations first added after 20 October. Two other searches were measured and not built: "needs ID" observations (not confirmed) and a fresh copy of the open data (34 GB, for no more than this finds).

## Looked at by eye, all 948

- None is a drawing, a pressed sheet or a plant that is plainly another species. Names were not checked beyond what the eye shows: they are iNaturalist's identifications.
- One is a photograph of an information sign (Melicope baueri): on the hand list, not shown.
- On 17 pages the rule put first a landscape, a bare stalk or a bowl at a market where the page holds a clearer photograph: the hand list puts that one first, each with its reason.
- Three pages hold only fallen fruits or leaves, held in a hand or beside a ruler. They are of the plant, and are kept.

/about/how says the monthly look; /changes says the first. tests/unit/r461a; r110b counts the plan's new step.

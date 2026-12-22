# Round 355: stage 0 of the first-visit rework

The owner's yes of 21 December 2026. Two faults on the live site, no design: one temperature path, and everyday names in
the search. Round 356 (the data the later stages need) rides the same branch.

## 1. One temperature path

The mean of the yearly lowest nights was printed by two roads. The tile and the chart converted the exact mean; the
sentence and the zone rounded it to a tenth of a °C first (round eighty-seven's M1, so that a printed sum held) and
converted that. The snake plant's mean, 12.557 °C, is 54.60 °F, and 54.68 from 12.6: 54.6 °F in the tile, 54.7 °F in the
sentence. Counted over the corpus of 21 December: 22,188 of 50,879 pages with the figure differed by a tenth of a °F.

Now the mean is worked out in one place (`meanOfLows`), converted once and rounded last (`usdaOfMean`), and the zone is
the printed °F's, so M1's point stands: a page never names a zone its own °F is outside. 491 pages' zones move by a half
zone. No page is rebuilt for it: `usdaRead` reads the yearly lows a record holds, whatever its stored zone says. "How the
USDA zone is worked out" gives the °C and the °F, "each rounded from the exact mean", in place of the written sum, which
would be false on 4 pages in 10. The record low and the cold floor are held to a tenth and were the same everywhere.

Seven files turned °C into °F, or a difference of them, by themselves; they use `$core/units` now, and r355a 3 keeps it so.

## 2. Everyday names in the search

"pothos" opened the genus Pothos, and "christmas cactus" *Schlumbergera kautskyi*, with no photograph and no climate. Now an
everyday name typed whole puts one species first, above the genus of that name (`everydayFirst` in `src/lib/core/search.ts`):

- of the species that show the name, the one with the most observations marked cultivated on iNaturalist;
- weighed by how firmly each holds it (`NAME_PLACE`): a page lists first the names more sources give, so one that holds the
  name further down needs 10 times the count, and past the sixth name it counts only where no species holds it higher. A
  first build of the rule went by the count alone, and stray names put Chlorophytum comosum under "hens and chicks",
  Crassula ovata under "japanese laurel" and Zantedeschia aethiopica under "jack in the pulpit";
- a name that only ends a longer one counts where none holds it whole, or where it heads the page and is far more recorded
  (`LONGER_NAME`): Schlumbergera truncata, "False Christmas cactus". Design has yet to confirm this case;
- a genus typed alone keeps its order unless a species elsewhere is far more recorded, and is called by the word, or ends a
  longer name with it and was once named in that genus. Scientific names keep the order they had.

Design's heading, "Sold as", is not used: no source the site reads says what a plant is sold as (rules 1 and 3). The heading
is "Everyday name “pothos”", and the row gives the count it rests on.

**Enter** (Design's amendment of 22 December) opens a page only where the words are one of its names whole or begin its
scientific name (`namesTheHit`); for "pothos" and "christmas cactus" it opens the list. There, the other species that hold
the name give their counts too and stand in that order (Design's reply 1), and the line over them counts the species besides
the first.

**The Reviewer (reply 72):** yes. The entry in the queue had said the snake plant's 54.6 °F was in zone 11b; that was a slip
in the entry, and the code gives 12a, so the 491 pages stand. r355a 4 holds the zone to the printed °F at both edges of every
half zone. Reply 73 found "Every record left out is counted" on /about/how untrue: records GBIF marks as cultivated or
introduced are left out uncounted. It now says "left out by the site's own checks".

**Read on the live index of 21 December.** Of the 1,200 everyday names whose species are most recorded, about 85 change
their first result. Read by hand: the garden plant now leads for nasturtium, croton, schefflera, crown of thorns, desert rose, bird of
paradise, black eyed susan, star jasmine, dusty miller, foxtail fern, bachelor's button and others. Doubtful: "sea holly"
(Acanthus mollis, before Eryngium maritimum), "naked lady" (Euphorbia tirucalli, before Amaryllis belladonna), "christ's
thorn" (Euphorbia milii). Unchanged and still poor: "prayer plant" and "nerve plant", whose shop plants the index holds only
closed up ("Prayerplant"); that needs the index step.

Twenty shop names, each with the shop plant first: pothos, golden pothos, christmas cactus, thanksgiving cactus, snake plant,
spider plant, jade plant, peace lily, money plant, bird of paradise, crown of thorns, desert rose, wax plant, croton,
heartleaf philodendron, fiddle leaf fig, rubber plant, zz plant, swiss cheese plant, corn plant.

## Tests

r355a (on f5a70d6c all three failed) and r355b, unit (1, 2 and 3 failed there) and in the browser. r87y's sum is now the
printed line's two figures; r87v and r144b read the same path.

## The first gate (22 December 2026)

2489ceae did not pass. r106c and r156a hold every figure a page once served, and Copiapoa cinerea's "43.16 °F" was gone: the
sum from the rounded 6.2 °C, the fault this round takes out. Both now ask for the figure in its place, 43.1 °F
(`tests/e2e/helpers/retired-figures.ts`). No page changed. The two were not run before the push: a round that takes a figure
off a species page runs them.

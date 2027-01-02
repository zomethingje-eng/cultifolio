# Round 467: another 76 published guides

The reviewer's reply 164 of 2 January 2027 (UTC). The owner said yes to their going live.

| Source | Cards |
| --- | --- |
| San Marcos Growers, third batch | 30 |
| PROSEA Handbook, third batch | 23 |
| PROTA Handbook, second batch | 23 |

- Each was written by one reader, an AI agent, and checked row by row against its page by another. A third read looked for one fault alone: advice whose purpose had been dropped ("for ylang-ylang production"). It changed 21 cards.
- **No card:** *Broussonetia papyrifera*, *Orthosiphon aristatus*, *Pandanus utilis*, *Araucaria cunninghamii* and *Senna didymobotrya* (no growing advice on water or soil); *Asystasia gangetica*, whose article covers two species Kew now keeps apart.

## The rules

- **No hemisphere on PROSEA and PROTA cards.** Both handbooks cover lands on both sides of the equator, and their cards said "Northern hemisphere". The line is off all of them, old and new, and `guide.ts` refuses a card of theirs that has it. A month in one of their rows names its country, region or hemisphere, held by test 2k. Nothing else read the field: guides stand newest first, and no row's season is moved.
- **A danger stays even as hearsay**, in the page's own "are said to be". Put back: *Momordica charantia*'s wild fruits and *Crinum asiaticum*'s sap. No other danger was found cut for that reason in the notes and second reads of the earlier batches.
- **"Poisonous"** is for what the plant can do to someone who grows, touches or eats it, or breathes its dust, and for the danger of its own oil. *Cananga odorata*'s row, on an allergy to finished cosmetics, is out. *Thymus vulgaris*'s line on its oil is back.
- **A page that itself urges care before planting** has that stand second, with or without a region named (*Ipomoea indica*). *Eucalyptus robusta*'s ban in Kenya is given with the year it was written.
- **"Invasive" stands second** on two cards from Chicago that had it lower: *Monarda* and *Solidago rugosa*. *Tipuana tipu* keeps it below, the word being used of its roots alone.

432 cards on 518 species' pages, 42 of them to a genus.

## Checks

- svelte-check: no error. Unit tests: 12,675 passed, 14 skipped, and one failed: *Momordica charantia*'s "Poisonous" row was a word over the limit. It was shortened, and the whole suite runs again before the push.
- In the browser, in Chromium, WebKit and Firefox: 767 passed, 4 skipped, none failed: the guides' spec, the budgets, offline, the first screens, and every spec that opens /about/how. That build held the same row one word longer.
- The species page's first download has 1,086 bytes to spare under its ceiling.

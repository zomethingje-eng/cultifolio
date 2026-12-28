# Round 432: a species page true of ferns, of shade, and of where the reader left it

28 December 2026. Six items of an outside review on the species page, each checked in the code first and found true.

## 1. Ferns, horsetails and clubmosses

2,133 pages are of plants that bear spores. They offered "Sow seed" and held "Flowering by month", with a count of none.

- `isSporePlant(family)` (src/lib/core/spore-plant.ts): 25 families as Kew's file names them. 23 have pages; Cystodiaceae and Saccolomataceae are in the file with none yet. The 2,133 pages' records were read: not one holds a flowering count above nought.
- Such a page has no flowering section, no flora's flowering time, and no line in "Lists asked for this page" on one. The JSON leaves `flowering` out. "No flowering in N years" on My plants leaves these plants out.
- Its button, and the phone's +, say "Sow spores" and open a batch with the method **Spores**. The method is offered to every plant. The form chooses it, or seed, by the family once a name is known, and never over a method the grower chose.
- Spores cannot be counted, so the batch's count is the **pots** sown. No share is worked out of it, and more young plants than pots can be counted and potted. A plant potted up from one is "a sporeling", with the provenance the spores carry (wild gives F1). A grower's report says "from spores", with how many came up and nothing sown.

**An older version of the app** reading a newer backup or sync keeps the batch and every line of it: a word it does not know is folded as it stands (r432a 3 reads such a log with round 86's own code). It shows the method as the word "spore" and the count as "units", refuses a count above the pots, and pots up plants with no provenance stated. Nothing it writes harms the record.

## 2. Light

A reading is at the leaf; the habitat's figure is open sky. Both comparisons, a windowsill's and a lamp's, now say so in one sentence, and both lamp tables say open sky in their heading. "Its shade in the wild is not known" stood on pages that quote a flora on where the plant grows: the sentence now says the comparison does not count shade, and points at the flora's words where the page has them. They stand further down the page, so it says "on this page", not "above". No word is taken out of the flora.

## 3. Back to a species page

The page's snapshot holds the year's table and the opened halves beside the place, and the section is marked again as the page grows. /about/privacy says what is kept. The marking had run before the year panel was drawn, when a later section stood on the screen.

The new test found one more, older than this round: in Safari's engine, Back to a place just under the year landed 925 px too far down. The page is held where it was left by looking at what stands in the middle of the window; the panels' waiting box stood there, was replaced as they came, and the hold let go. It now looks at three heights.

## 4. Cold and rain that read wrong

Where the weather cell is part sea, each low of "How cold it gets" carries "reads warm": the three tiles, the chart's mean and its caption, and the 1st-percentile night in "How this section is made". Where the gauges show the rain too high, "reads high" stands in the month table, the read-out over the charts and the two halves.

## 5. Records that may be of planted ones

"How cold it gets" links to the note over the climate, on the pages that have it. The link is in the page as served, so nothing moves.

## 6. Sentences

"Kg." (Kampung) and "transl." end no sentence. Of 44,128 texts of the pages and the genera on this PC, two hold either word, and both changed: each page's quotation stopped in the middle of its first sentence, *Paphiopedilum liemianum* at "endemic to northern Sumatra (Kg." and *Aquilaria malaccensis* at "transl.". Both now run to the sentence's end. No other text changed.

## Left

- The form for a report from memory is told whether the plant bears spores, and then does not ask for the months it flowered (added when the rounds were joined).
- The example collection has no batch of spores.

**Tests:** r432a and r432b (units), r432c (browser). Changed for the new words: r127a, r141a, r359a, r412b, r70p (the privacy page's sentence and the snapshot) and the browser's r127b, r129b and r359. `fold-rules` holds the log's new hash under the same number, 8: the method's list is read by forms and restores, never by the fold.

**Size:** the species page's first download grows by 600 B, to 290,789, with 6,171 B free; /about/how by 22 B, with 634 B free.

## Back in Safari's engine, once more

When the rounds were joined, the test of Back under the year failed on some repeats, always 900 px too far down. It was first put down to the test, which was made to wait for a quiet page; 11 of 60 repeats on a phone in WebKit still failed, and measuring every part of the page showed each at its right height and the place alone wrong. So it was the page: as the late parts are drawn, Safari's engine moves the page by itself, and the hold (`hold-scroll.ts`) tells that from a reader's scroll by whether something in view stayed where it was. Where everything it had looked at was replaced in the same step, it let go. A scroll that comes with a page grown since it was last held is now taken as the browser's as well; a reader's touch, wheel, press or key lets go before any scroll. 50 of 50 in WebKit on a phone and 20 of 20 in Chromium after it.

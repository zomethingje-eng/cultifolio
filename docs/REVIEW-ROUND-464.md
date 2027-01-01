# Round 464: eighty-one more published guides, the way from a species to its genus's, and the region map moved by hand

The reviewer's addition to reply 160 and their reply 161, both of 1 January 2027. The owner approved the pointer and its words.

## The pointer

- Where a species has no published guide and its genus has one or more, two lines stand where the guides would: "No published guide to this species yet. There is one to its genus, Othonna ›", and under it "Written for the whole genus, so not all of it may suit this plant." 1,966 pages on the day, counted on the live index.
- The genus is the one Kew files the plant in now, so *Crassothonna clavifolia* has no pointer to *Othonna*. A genus of which the site holds one species has no page of its own (its address opens the species), so no pointer is drawn there.
- "On this page" lists it as "Published guides · genus". It is no guide: no number beside it, and the foot of the page does not speak of rows the page does not show.

## The cards

- 124 pages of the Henry Shaw Cactus and Succulent Society and the University of Florida's Gardening Solutions were read by one reader, an AI agent, and 83 cards written. A second checked each row against its page: 49 stood, 27 were changed, 7 doubted and one more set aside. The reviewer ruled on those eight: five are kept, three left out. 80 stand.
- The eighty-first is the Wisley log's page already on *Massonia*, which is headed for *Massonia* and *Daubenya* both and gives one set of advice for the two.
- **A genus's guide on every species it names.** Each genus guide's page was read again by a program for the species it names, matched to Kew. *Othonna* 5, *Massonia* 3, *Daubenya* 8, *Dorstenia* 3 more, *Artemisia* 4 more, *Heliconia* 4 more (one under an older name), *Albuca* and *Echeveria* 1 more each. A bare mention is enough, since the card says it was written about the genus.
- **A page's wrong origin** does not stop a card where name, family and description agree (*Mirabilis jalapa*, *Clitoria ternatea*, *Euphorbia rossii*), unless its wild home would change the advice.
- **Where a page contradicts itself** the row is left out: the light of *Mammillaria bertholdii*, the humid air of *Cephalocereus senilis*.
- **A source's own warning against a plant stands second**, straight after "Poisonous" (`first` in the card's file): *Lantana strigocamara*, *Chlorophytum comosum*, and *Mammillaria bertholdii*, where the warning is of poached plants. It is not what the front page shows as an example.
- **A crop's name** (`crop`) stands between the source and the year, for a species grown as distinct crops. No card on the site has one yet.

121 cards on 138 species' pages, 14 of them to a genus.

## The region map by hand

The owner, on an iPhone: the map of regions zoomed by its two buttons alone, and could not be moved at all.

- Two fingers zoom it and move it; the spot between them stays between them (`movedFrame`, map-draw.ts). Once zoomed in, one finger or the mouse moves it.
- With the whole world shown there is nowhere to move it to, so one finger scrolls the page there, as it does beside the map.
- A press that moved ticks no region. A tap ticks one, as before.
- "+" zooms towards the region last reached only where it is in sight. Before, it would have pulled a map moved by hand back to a region left behind.
- On a touch screen the line under the map says what fingers do, in place of the keys.

## Checks


On the PC: svelte-check, no error; every unit test on the last text, 12,674 passed and 14 skipped. The plant's page 1,103 bytes under its script's ceiling: the pointer took it to 920, so the look of "Published guides" is a stylesheet of its own now (`published.css`), and a plant's page draws the server's HTML with no script for it.

In the browser, on the last build, 522 specs in Chromium, WebKit and a phone of each, none failed. In Firefox, 91, none failed.

On 97885db8 the three map tests fail: the frame stays at the whole world (360 degrees wide) as two fingers part, and a drag leaves it where it was. Real touches, which a browser may take for its own scrolling, can only be made by a test in Chromium; WebKit and Firefox are tested with pointer events.
